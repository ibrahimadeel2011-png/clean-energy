const TOKEN_STORAGE_KEY = 'aiti_session_token';
let inMemoryToken: string | null = null;
let useQueryFallback = false;

export function getSessionToken(): string | null {
  if (inMemoryToken) return inMemoryToken;
  try {
    const s = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (s) {
      inMemoryToken = s;
      return s;
    }
  } catch {
    // ignore iframe storage restriction
  }
  try {
    const l = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (l) {
      inMemoryToken = l;
      return l;
    }
  } catch {
    // ignore iframe storage restriction
  }
  return null;
}

export function setSessionToken(token: string | null): void {
  inMemoryToken = token;
  if (!token) useQueryFallback = false;
  try {
    if (token) window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function appendSessionParam(path: string, token: string): string {
  const sep = path.includes('?') ? '&' : '?';
  return `${path}${sep}_session=${encodeURIComponent(token)}`;
}

async function rawFetch(path: string, options: RequestInit, token: string | null, withQueryParam: boolean): Promise<Response> {
  const authHeaders: Record<string, string> = token
    ? {
        'X-Session-Token': token,
        Authorization: `Bearer ${token}`,
      }
    : {};
  const finalUrl = token && withQueryParam ? appendSessionParam(path, token) : path;
  return fetch(finalUrl, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(options.headers || {}),
    },
    ...options,
  });
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getSessionToken();
  const isLoginEndpoint =
    path === '/api/auth/login' ||
    path === '/api/auth/personal-key-login' ||
    path === '/api/auth/register' ||
    path === '/api/auth/demo-login';

  let res = await rawFetch(path, options, token, useQueryFallback && !isLoginEndpoint);

  // If a reverse proxy stripped Cookie, Authorization, AND X-Session-Token headers, retry seamlessly
  if (res.status === 401 && token && !isLoginEndpoint && !useQueryFallback) {
    const retryRes = await rawFetch(path, options, token, true);
    if (retryRes.ok) {
      useQueryFallback = true;
      res = retryRes;
    } else {
      res = retryRes;
    }
  }

  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { detail: text || 'Unexpected response format' };
  }

  if (!res.ok) {
    if (res.status === 401 && !isLoginEndpoint) {
      setSessionToken(null);
    }
    const msg = data?.detail || data?.error || data?.message || `Request failed (${res.status})`;
    const err = new Error(msg) as Error & { status?: number; payload?: any };
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data as T;
}

export const api = {
  // Auth
  me: () => request('/api/auth/me'),
  authInfo: () => request('/api/auth/info'),
  demoLogin: async () => {
    const res = await request('/api/auth/demo-login', { method: 'POST' });
    if (res?.token) setSessionToken(res.token);
    return res;
  },
  login: async (email: string, password: string, totp_code: string = '') => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, totp_code }),
    });
    if (res?.token) setSessionToken(res.token);
    return res;
  },
  register: async (email: string, name: string, password: string) => {
    const res = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, name, password }),
    });
    if (res?.token) setSessionToken(res.token);
    return res;
  },
  personalKeyLogin: async (access_key: string) => {
    const res = await request('/api/auth/personal-key-login', {
      method: 'POST',
      body: JSON.stringify({ access_key }),
    });
    if (res?.token) setSessionToken(res.token);
    return res;
  },
  getPersonalAccess: () => request('/api/auth/personal-access'),
  rotatePersonalAccess: () => request('/api/auth/personal-access/rotate', { method: 'POST' }),
  toggleOwnerLock: (enabled: boolean) =>
    request('/api/auth/personal-access/toggle-lock', {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),
  logout: async () => {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      setSessionToken(null);
    }
  },

  // Dashboard & Emergency Controls
  dashboardSummary: () => request('/api/dashboard/summary'),
  updateDailyProfit: (payload: {
    enabled: boolean;
    mode: 'percent' | 'dollar';
    target_percent: number;
    target_dollars: number;
    action: 'pause_new_trades' | 'notify_only';
  }) =>
    request('/api/dashboard/daily-profit', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  pauseTrading: () => request('/api/dashboard/pause', { method: 'POST' }),
  resumeTrading: () => request('/api/dashboard/resume', { method: 'POST' }),
  emergencyStop: (monitorExisting: boolean, cancelPending: boolean) =>
    request('/api/dashboard/emergency-stop', {
      method: 'POST',
      body: JSON.stringify({
        confirm: true,
        monitor_existing_positions: monitorExisting,
        cancel_pending_orders: cancelPending,
      }),
    }),
  closeAllPositions: () =>
    request('/api/dashboard/close-all-positions', {
      method: 'POST',
      body: JSON.stringify({ confirm: true }),
    }),

  // Universal Multi-Broker & Gold Instruments
  brokerStatus: () => request('/api/broker/status'),
  brokerProviders: () => request('/api/broker/providers'),
  selectBroker: (provider: string) =>
    request('/api/broker/select', {
      method: 'POST',
      body: JSON.stringify({ provider }),
    }),
  connectBroker: (payload: {
    provider: string;
    environment: 'paper' | 'live';
    api_key?: string;
    api_secret?: string;
    account_id?: string;
    endpoint_url?: string;
  }) =>
    request('/api/broker/connect', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  connectAlpaca: (api_key: string, api_secret: string, environment: 'paper' | 'live') =>
    request('/api/broker/connect', {
      method: 'POST',
      body: JSON.stringify({ provider: 'alpaca', api_key, api_secret, environment }),
    }),
  syncBrokerBaseline: () => request('/api/broker/sync-baseline', { method: 'POST' }),
  disconnectBroker: (provider: string, environment: 'paper' | 'live') =>
    request('/api/broker/disconnect', {
      method: 'POST',
      body: JSON.stringify({ provider, environment }),
    }),
  disconnectAlpaca: (environment: 'paper' | 'live') =>
    request('/api/broker/disconnect', {
      method: 'POST',
      body: JSON.stringify({ provider: 'alpaca', environment }),
    }),
  goldInstruments: () => request('/api/broker/gold-instruments'),
  selectGoldInstrument: (symbol: string) =>
    request('/api/broker/gold-instruments/select', {
      method: 'POST',
      body: JSON.stringify({ symbol }),
    }),

  // Markets & News & TradingView
  marketSnapshot: (symbol: string, timeframe = '1h') =>
    request(`/api/markets/snapshot?symbol=${encodeURIComponent(symbol)}&timeframe=${encodeURIComponent(timeframe)}`),
  marketNews: (symbol: string) =>
    request(`/api/markets/news?symbol=${encodeURIComponent(symbol)}`),
  tvSignals: () => request('/api/markets/tradingview-signals'),

  // AI Analysis, Positions, Trades, Logs, Alerts
  latestAnalysis: (asset: string, refresh = false) =>
    request(`/api/trading/analysis/latest?asset=${encodeURIComponent(asset)}&refresh=${refresh}`),
  runAnalysis: (asset?: string, allow_auto_execute = true) =>
    request('/api/trading/analysis/run', {
      method: 'POST',
      body: JSON.stringify({ asset: asset || null, allow_auto_execute }),
    }),
  executeApproved: (asset: string) =>
    request('/api/trading/execute-approved', {
      method: 'POST',
      body: JSON.stringify({ asset }),
    }),
  positions: () => request('/api/trading/positions'),
  modifyStop: (positionId: number, new_stop: number, reason: string) =>
    request(`/api/trading/positions/${positionId}/modify-stop`, {
      method: 'POST',
      body: JSON.stringify({ new_stop, reason }),
    }),
  closePosition: (positionId: number, reason = 'Manual exit by trader') =>
    request(`/api/trading/positions/${positionId}/close`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  trades: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'ALL') qs.set(k, String(v));
    });
    return request(`/api/trading/trades?${qs.toString()}`);
  },
  logs: (asset?: string, decision?: string, limit = 40) => {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (asset && asset !== 'ALL') qs.set('asset', asset);
    if (decision && decision !== 'ALL') qs.set('decision', decision);
    return request(`/api/trading/logs?${qs.toString()}`);
  },
  alerts: (limit = 50) => request(`/api/trading/alerts?limit=${limit}`),
  markAlertsRead: (alert_id?: number) =>
    request('/api/trading/alerts/read', {
      method: 'POST',
      body: JSON.stringify({ alert_id: alert_id ?? null }),
    }),

  // Performance, Backtest, Learning, Settings
  performance: (mode: 'PAPER_TRADING' | 'BACKTEST' | 'LIVE_TRADING') =>
    request(`/api/analytics/performance?mode=${mode}`),
  runBacktest: (payload: Record<string, any>) =>
    request('/api/analytics/backtest/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  runAllTimeframeBacktest: (payload: Record<string, any>) =>
    request('/api/analytics/backtest/all-timeframes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  backtestHistory: () => request('/api/analytics/backtest/history'),
  learning: () => request('/api/analytics/learning'),
  advanceProposal: (id: number, status: string) =>
    request(`/api/analytics/learning/proposals/${id}/advance`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),
  settings: () => request('/api/analytics/settings'),
  updateSettings: (updates: Record<string, any>) =>
    request('/api/analytics/settings', {
      method: 'PUT',
      body: JSON.stringify({ updates }),
    }),
  confirmRiskSettings: () => request('/api/analytics/settings/confirm-risk', { method: 'POST' }),
  completePaperCheck: () => request('/api/analytics/settings/complete-paper-check', { method: 'POST' }),
  enableLiveMode: (confirmation_phrase: string, totp_code = '') =>
    request('/api/analytics/settings/enable-live', {
      method: 'POST',
      body: JSON.stringify({ confirmation_phrase, totp_code }),
    }),
  switchToPaper: () => request('/api/analytics/settings/switch-paper', { method: 'POST' }),
  resetPaperAccount: (starting_capital = 100000) =>
    request('/api/analytics/paper-account/reset', {
      method: 'POST',
      body: JSON.stringify({ starting_capital }),
    }),

  // Phone Alerts (Telegram, SMS/Twilio, Discord, Email)
  phoneAlerts: () => request('/api/auth/phone-alerts'),
  savePhoneAlert: (channel: string, payload: { enabled: boolean; config: Record<string, any>; events?: Record<string, boolean> }) =>
    request(`/api/auth/phone-alerts/${channel}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  testPhoneAlert: (channel: string) =>
    request(`/api/auth/phone-alerts/${channel}/test`, { method: 'POST' }),
  detectTelegramChat: (bot_token: string) =>
    request('/api/auth/phone-alerts/telegram/detect', {
      method: 'POST',
      body: JSON.stringify({ bot_token }),
    }),

  // 2FA Authenticator App (TOTP)
  twoFaStatus: () => request('/api/auth/2fa/status'),
  twoFaSetup: () => request('/api/auth/2fa/setup', { method: 'POST' }),
  twoFaVerify: (code: string) =>
    request('/api/auth/2fa/verify', { method: 'POST', body: JSON.stringify({ code }) }),
  twoFaDisable: (code: string) =>
    request('/api/auth/2fa/disable', { method: 'POST', body: JSON.stringify({ code }) }),

  // Custom Multi-Asset Watchlist
  addWatchlist: (symbol: string) =>
    request('/api/broker/watchlist/add', { method: 'POST', body: JSON.stringify({ symbol }) }),
  removeWatchlist: (symbol: string) =>
    request('/api/broker/watchlist/remove', { method: 'POST', body: JSON.stringify({ symbol }) }),

  // Trade Journal Exports & Cloud DB Backups
  backupStatus: () => request('/api/analytics/backup/status'),
  restoreBackup: (backup: Record<string, any>) =>
    request('/api/analytics/backup/restore', { method: 'POST', body: JSON.stringify({ backup }) }),
  exportTradesUrl: (format: 'csv' | 'xlsx', mode = 'ALL') => {
    const tok = getSessionToken();
    const qs = new URLSearchParams({ format, mode });
    if (tok) qs.set('_session', tok);
    return `/api/analytics/trades/export?${qs.toString()}`;
  },
  downloadBackupUrl: () => {
    const tok = getSessionToken();
    return tok ? `/api/analytics/backup/download?_session=${encodeURIComponent(tok)}` : '/api/analytics/backup/download';
  },

  // 10 Institutional Upgrades API helpers
  chartData: (asset: string, timeframe = '1h', limit = 140) =>
    request(`/api/markets/chart/${encodeURIComponent(asset)}?timeframe=${encodeURIComponent(timeframe)}&limit=${limit}`),
  microstructure: (asset: string) =>
    request(`/api/markets/microstructure/${encodeURIComponent(asset)}`),
  economicCalendar: () => request('/api/markets/economic-calendar'),
  manualTradePreview: (payload: Record<string, any>) =>
    request('/api/trading/manual-preview', { method: 'POST', body: JSON.stringify(payload) }),
  manualTradeExecute: (payload: Record<string, any>) =>
    request('/api/trading/manual-order', { method: 'POST', body: JSON.stringify(payload) }),
  unifiedPortfolio: () => request('/api/broker/portfolio/unified'),
  updateSmartRouting: (payload: { smart_routing_enabled: boolean; smart_routing_rules: Record<string, string> }) =>
    request('/api/broker/routing', { method: 'PUT', body: JSON.stringify(payload) }),
  askCopilot: (question: string) =>
    request('/api/analytics/copilot/ask', { method: 'POST', body: JSON.stringify({ question }) }),
  runMonteCarlo: (payload: Record<string, any>) =>
    request('/api/analytics/quant/monte-carlo', { method: 'POST', body: JSON.stringify(payload) }),
  runParameterHeatmap: (payload: Record<string, any>) =>
    request('/api/analytics/quant/heatmap', { method: 'POST', body: JSON.stringify(payload) }),
  executionAudit: (mode = 'ALL') =>
    request(`/api/analytics/execution-audit?mode=${encodeURIComponent(mode)}`),
  simulateTelegramBot: (command: string) =>
    request('/api/auth/telegram-bot/simulate', { method: 'POST', body: JSON.stringify({ command }) }),

  // Phase 3: Cross-Asset Macro, Adaptive Bayesian Calibration, Walk-Forward Meta-Labeling ML, Watchdog & Account Security
  crossAssetMacro: (asset = 'BTC/USD') =>
    request(`/api/markets/cross-asset-macro?asset=${encodeURIComponent(asset)}`),
  adaptiveCalibration: (mode = 'ALL') =>
    request(`/api/analytics/intelligence/calibration?mode=${encodeURIComponent(mode)}`),
  metaModelIntelligence: (asset = 'BTC/USD', timeframe = '1h', direction = 'LONG') =>
    request(
      `/api/analytics/intelligence/meta-model/${encodeURIComponent(asset)}?timeframe=${encodeURIComponent(timeframe)}&direction=${encodeURIComponent(direction)}`
    ),
  watchdogStatus: () => request('/api/analytics/watchdog/status'),
  changePassword: (current_password: string, new_password: string, revoke_other_sessions = true) =>
    request('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password, revoke_other_sessions }),
    }),
  listSessions: () => request('/api/auth/sessions'),
  revokeSession: (sessionId: number) =>
    request(`/api/auth/sessions/${sessionId}`, { method: 'DELETE' }),
  revokeOtherSessions: () =>
    request('/api/auth/sessions/revoke-others', { method: 'POST' }),
};

export function formatMoney(val: number | null | undefined, decimals = 2): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const sign = val < 0 ? '-' : '';
  return `${sign}$${Math.abs(val).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatSignedMoney(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const sign = val > 0 ? '+' : val < 0 ? '-' : '';
  return `${sign}$${Math.abs(val).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
