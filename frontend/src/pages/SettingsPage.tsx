import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  KeyRound,
  Link2,
  Lock,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { GoldSelectorModal } from '../components/GoldSelectorModal';
import { ProUpgradesSettingsPanel } from '../components/ProUpgradesSettingsPanel';
import { BrokerSummary } from '../types';

interface SettingsPageProps {
  onRefreshDashboard: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onRefreshDashboard }) => {
  const [settings, setSettings] = useState<any>(null);
  const [broker, setBroker] = useState<BrokerSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Universal Multi-Broker state (secrets cleared immediately after submit)
  const [providers, setProviders] = useState<any[]>([]);
  const [allConnections, setAllConnections] = useState<Record<string, any>>({});
  const [selectedBroker, setSelectedBroker] = useState<string>('alpaca');
  const [activeBroker, setActiveBroker] = useState<string>('alpaca');
  const [alpEnv, setAlpEnv] = useState<'paper' | 'live'>('paper');
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [accountId, setAccountId] = useState('');
  const [endpointUrl, setEndpointUrl] = useState('');
  const [connectBusy, setConnectBusy] = useState(false);
  const [connectStatus, setConnectStatus] = useState<{ ok: boolean; badge: string; detail: string } | null>(null);

  // Live trading typed confirmation + optional 2FA TOTP code
  const [livePhrase, setLivePhrase] = useState('');
  const [liveTotp, setLiveTotp] = useState('');
  const [liveBusy, setLiveBusy] = useState(false);

  const [goldModalOpen, setGoldModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Private Personal Access Link ("Just For Me")
  const [personalKey, setPersonalKey] = useState('');
  const [ownerOnlyLock, setOwnerOnlyLock] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [rotatingKey, setRotatingKey] = useState(false);

  const [switchingBroker, setSwitchingBroker] = useState(false);

  const loadSettings = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [res, paRes, provRes] = await Promise.all([
        api.settings(),
        api.getPersonalAccess(),
        api.brokerProviders(),
      ]);
      setSettings(res.settings);
      setBroker(res.broker);
      setPersonalKey(paRes.access_key || '');
      setOwnerOnlyLock(!!paRes.owner_only_mode);
      setProviders(provRes.providers || []);
      setAllConnections(provRes.connections || {});
      const act = provRes.active_broker || res.settings?.active_broker || 'alpaca';
      setActiveBroker(act);
      if (!silent) {
        setSelectedBroker(act);
      }
    } catch (e: any) {
      setFeedback({ type: 'err', text: e.message });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const personalUrl = personalKey ? `${window.location.origin}/?access=${personalKey}` : '';

  const handleCopyPersonalLink = () => {
    if (!personalUrl) return;
    navigator.clipboard?.writeText(personalUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleRotatePersonalKey = async () => {
    if (!window.confirm('Rotate your secret personal link? Your previous link will stop working immediately.')) return;
    setRotatingKey(true);
    try {
      const res = await api.rotatePersonalAccess();
      setPersonalKey(res.access_key);
      setFeedback({ type: 'ok', text: 'Generated a brand-new secret personal website link. Old link invalidated.' });
    } catch (e: any) {
      setFeedback({ type: 'err', text: e.message });
    } finally {
      setRotatingKey(false);
    }
  };

  const handleToggleOwnerLock = async (enabled: boolean) => {
    try {
      await api.toggleOwnerLock(enabled);
      setOwnerOnlyLock(enabled);
      setFeedback({
        type: 'ok',
        text: enabled
          ? 'Private Owner-Only Mode ENABLED — public signups and guest logins are blocked.'
          : 'Owner-Only lock relaxed.',
      });
    } catch (e: any) {
      setFeedback({ type: 'err', text: e.message });
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSelectActiveBroker = async (provId: string) => {
    if (!provId) return;
    setSelectedBroker(provId);
    setActiveBroker(provId);
    setSettings((prev: any) => (prev ? { ...prev, active_broker: provId } : prev));
    setConnectStatus(null);
    setApiKey('');
    setApiSecret('');
    setAccountId('');
    setEndpointUrl('');
    setSwitchingBroker(true);
    try {
      const res = await api.selectBroker(provId);
      const brokerLabel =
        res?.broker?.name ||
        providers.find((p) => p.id === provId)?.name ||
        provId.toUpperCase();
      setActiveBroker(provId);
      setSelectedBroker(provId);
      if (res?.settings) {
        setSettings(res.settings);
      }
      setFeedback({
        type: 'ok',
        text: `Active broker switched to ${brokerLabel} ✓ — enter credentials below to connect (or trade in Paper Sandbox).`,
      });
      await loadSettings(true);
      await onRefreshDashboard();
    } catch (e: any) {
      setFeedback({ type: 'err', text: `Could not switch broker: ${e.message}` });
      await loadSettings(true);
    } finally {
      setSwitchingBroker(false);
    }
  };

  const handleConnectBroker = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnectBusy(true);
    setConnectStatus(null);
    try {
      const res = await api.connectBroker({
        provider: selectedBroker,
        environment: alpEnv,
        api_key: apiKey,
        api_secret: apiSecret,
        account_id: accountId,
        endpoint_url: endpointUrl,
      });
      // Immediately wipe secret from React memory after server encrypts it
      setApiSecret('');
      if (res.ok) {
        setApiKey('');
        setAccountId('');
        setEndpointUrl('');
        setConnectStatus({
          ok: true,
          badge: 'CONNECTED ✓',
          detail: `Connected to ${res.broker_name || selectedBroker.toUpperCase()} (${alpEnv.toUpperCase()}). Equity: $${Number(
            res.account?.equity || 0
          ).toLocaleString()}.`,
        });
        await loadSettings(true);
        await onRefreshDashboard();
      } else {
        setConnectStatus({
          ok: false,
          badge: 'CONNECTION ERROR',
          detail: res.error || 'Authentication failed.',
        });
      }
    } catch (err: any) {
      setApiSecret('');
      setConnectStatus({
        ok: false,
        badge: 'CONNECTION ERROR',
        detail: err.message || 'Could not reach broker API.',
      });
    } finally {
      setConnectBusy(false);
    }
  };

  const handleDisconnect = async (prov: string, env: 'paper' | 'live') => {
    if (!window.confirm(`Disconnect and erase encrypted ${prov.toUpperCase()} (${env.toUpperCase()}) credentials?`)) return;
    await api.disconnectBroker(prov, env);
    await loadSettings(true);
    await onRefreshDashboard();
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      const payload = { ...settings, active_broker: activeBroker };
      delete payload.trading_mode; // Live switch uses explicit safety endpoint
      const res = await api.updateSettings(payload);
      setSettings(res.settings);
      setFeedback({ type: 'ok', text: 'Risk management, daily profit target, and strategy settings saved cleanly.' });
      await onRefreshDashboard();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleEnableLive = async () => {
    setLiveBusy(true);
    setFeedback(null);
    try {
      const res = await api.enableLiveMode(livePhrase, liveTotp);
      setSettings(res.settings);
      setLivePhrase('');
      setLiveTotp('');
      setFeedback({ type: 'ok', text: 'LIVE TRADING MODE ENABLED. Real broker orders are now active.' });
      await onRefreshDashboard();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setLiveBusy(false);
    }
  };

  const handleSwitchPaper = async () => {
    const res = await api.switchToPaper();
    setSettings(res.settings);
    setFeedback({ type: 'ok', text: 'Switched back to safe PAPER TRADING mode.' });
    await onRefreshDashboard();
  };

  const handleSyncBaseline = async () => {
    try {
      const res = await api.syncBrokerBaseline();
      setFeedback({
        type: 'ok',
        text: `Equity & drawdown baseline synced to current live Alpaca balance ($${Number(res.baseline?.peak_equity ?? 0).toLocaleString()}).`,
      });
      await onRefreshDashboard();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const handleResetPaper = async () => {
    if (!window.confirm('Reset local paper sandbox account to $100,000 and clear local paper trades?')) return;
    await api.resetPaperAccount(100000);
    setFeedback({ type: 'ok', text: 'Local Paper Sandbox reset to $100,000.' });
    await onRefreshDashboard();
  };

  if (loading || !settings) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading settings...</div>;
  }

  const checklist = settings.live_checklist || {};
  const setField = (k: string, v: any) => setSettings((prev: any) => ({ ...prev, [k]: v }));

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'err'
              ? 'border-red-500/40 bg-red-500/10 text-red-300'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 0. PRIVATE PERSONAL WEBSITE LINK (JUST FOR ME) */}
      <div className="rounded-xl border border-emerald-500/35 bg-[#11161E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link2 className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-semibold text-white">Private Personal Website Access (Just For Me)</h2>
              <p className="text-xs text-slate-400">
                Lock this terminal exclusively to your account and use your private auto-unlock link or owner password.
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-1.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={ownerOnlyLock}
              onChange={(e) => handleToggleOwnerLock(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600"
            />
            <span className={ownerOnlyLock ? 'font-semibold text-emerald-400' : 'text-slate-300'}>
              {ownerOnlyLock ? 'Owner-Only Lock: ON' : 'Owner-Only Lock: OFF'}
            </span>
          </label>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Your Private Direct Access Link (Do Not Share)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              readOnly
              value={personalUrl}
              className="flex-1 min-w-[240px] rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 font-mono text-xs text-emerald-300 select-all"
            />
            <button
              type="button"
              onClick={handleCopyPersonalLink}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedLink ? 'Copied!' : 'Copy Private Link'}
            </button>
            <button
              type="button"
              onClick={handleRotatePersonalKey}
              disabled={rotatingKey}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-2 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${rotatingKey ? 'animate-spin' : ''}`} />
              Rotate Key
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Opening this link signs directly into your private account and immediately clears the secret key from the browser address bar. For a permanent 24/7 private URL outside Arena, deploy the included <code className="text-slate-300">Dockerfile</code> / <code className="text-slate-300">render.yaml</code> to Render, Railway, or Fly.io.
          </p>
        </div>
      </div>

      {/* 1. UNIVERSAL MULTI-BROKER CONNECTION (CHOOSE ANY BROKER — ENCRYPTED SERVER-SIDE) */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-semibold text-white">Universal Broker Connection — Choose Any Broker</h2>
              <p className="text-xs text-slate-400">
                Select which broker to connect & execute on. Supports full BUY (LONG) & SELL (SHORT) on short-capable brokers. All credentials are encrypted server-side and never displayed after saving.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-[#0D1117] px-3 py-1.5 text-xs">
              <span className="text-slate-400 font-medium">Active Broker:</span>
              <select
                aria-label="Choose Active Broker"
                value={activeBroker}
                disabled={switchingBroker}
                onChange={(e) => handleSelectActiveBroker(e.target.value)}
                className="bg-transparent font-bold text-emerald-300 outline-none cursor-pointer"
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#0D1117] text-white">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 text-[11px] text-emerald-300">
              <Lock className="h-3 w-3" /> Encrypted Vault
            </span>
          </div>
        </div>

        {/* Broker Selector Grid */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {providers.map((p) => {
            const pConn = allConnections[p.id] || {};
            const isConnPaper = !!pConn.paper?.connected;
            const isConnLive = !!pConn.live?.connected;
            const isSelected = selectedBroker === p.id;
            const isActive = activeBroker === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={switchingBroker}
                onClick={() => handleSelectActiveBroker(p.id)}
                className={`text-left rounded-lg border p-3 transition cursor-pointer ${
                  isActive || isSelected
                    ? 'border-emerald-500/70 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                    : 'border-[#232C3B] bg-[#0D1117] hover:border-sky-500/50 hover:bg-[#131A24]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-white truncate">{p.name}</span>
                  {isActive ? (
                    <span className="shrink-0 rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                      ACTIVE ✓
                    </span>
                  ) : (
                    <span className="shrink-0 rounded bg-[#171E29] px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                      SWITCH
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[10px] text-slate-400 line-clamp-1">{p.category}</div>
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {(isConnPaper || isConnLive) && (
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-400">
                      CONNECTED ✓
                    </span>
                  )}
                  {p.supports_short_crypto ? (
                    <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[9px] text-sky-300">
                      BUY & SELL 24/7
                    </span>
                  ) : p.supports_short_gold ? (
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                      BUY & SHORT ETFs
                    </span>
                  ) : (
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                      SPOT BUY
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Broker Details + Connection Status */}
        {(() => {
          const activeMeta = providers.find((p) => p.id === selectedBroker) || providers[0];
          const pConn = allConnections[selectedBroker] || (selectedBroker === 'alpaca' ? broker : null) || {};
          if (!activeMeta) return null;
          return (
            <div className="rounded-lg border border-[#232C3B] bg-[#0B0F15] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">{activeMeta.name}</div>
                  <div className="text-[11px] text-slate-400">{activeMeta.description}</div>
                </div>
              </div>

              {/* Paper / Live Connection Badges for selected broker */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(['paper', 'live'] as const).map((env) => {
                  const info = pConn[env] || {};
                  return (
                    <div
                      key={env}
                      className="flex items-center justify-between rounded-lg border border-[#232C3B] bg-[#0D1117] p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold uppercase text-white">
                            {selectedBroker} {env}
                          </span>
                          {info.connected ? (
                            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-400">
                              CONNECTED ✓
                            </span>
                          ) : (
                            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                              DISCONNECTED
                            </span>
                          )}
                        </div>
                        {info.key_masked && (
                          <div className="mt-1 truncate font-mono text-[11px] text-slate-400">
                            ID/Key: {info.key_masked} • Secret: •••••••• (Hidden)
                          </div>
                        )}
                      </div>
                      {info.secret_stored && (
                        <div className="flex items-center gap-2 shrink-0">
                          {info.connected && activeBroker === selectedBroker && settings.trading_mode === env && (
                            <button
                              type="button"
                              onClick={handleSyncBaseline}
                              className="rounded border border-sky-500/30 px-2 py-1 text-[11px] text-sky-400 hover:bg-sky-500/10"
                              title="Reset peak/drawdown baseline to live equity"
                            >
                              Sync Baseline
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDisconnect(selectedBroker, env)}
                            className="rounded border border-red-500/30 px-2 py-1 text-[11px] text-red-400 hover:bg-red-500/10"
                          >
                            Disconnect
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Dynamic Broker Credential Form */}
              <form onSubmit={handleConnectBroker} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end text-xs">
                <div>
                  <label className="mb-1 block text-slate-400">Environment</label>
                  <select
                    value={alpEnv}
                    onChange={(e) => setAlpEnv(e.target.value as 'paper' | 'live')}
                    className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 text-white"
                  >
                    <option value="paper">Paper / Practice / Sandbox</option>
                    <option value="live">Live Trading (Real Capital)</option>
                  </select>
                </div>

                {(activeMeta.fields || []).map((f: any) => {
                  const val =
                    f.key === 'api_key'
                      ? apiKey
                      : f.key === 'api_secret'
                      ? apiSecret
                      : f.key === 'account_id'
                      ? accountId
                      : endpointUrl;
                  const setter =
                    f.key === 'api_key'
                      ? setApiKey
                      : f.key === 'api_secret'
                      ? setApiSecret
                      : f.key === 'account_id'
                      ? setAccountId
                      : setEndpointUrl;
                  return (
                    <div key={f.key}>
                      <label className="mb-1 block text-slate-400">{f.label}</label>
                      <input
                        type={f.secret ? 'password' : 'text'}
                        required={!!f.required}
                        autoComplete={f.secret ? 'new-password' : 'off'}
                        value={val}
                        onChange={(e) => setter(e.target.value)}
                        placeholder={f.placeholder}
                        className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 font-mono text-white"
                      />
                    </div>
                  );
                })}

                <button
                  type="submit"
                  disabled={connectBusy}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {connectBusy ? 'Verifying...' : `CONNECT ${selectedBroker.toUpperCase()}`}
                </button>
              </form>
            </div>
          );
        })()}

        {connectStatus && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs ${
              connectStatus.ok
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/40 bg-red-500/10 text-red-300'
            }`}
          >
            <strong className="font-mono mr-2">{connectStatus.badge}</strong>
            {connectStatus.detail}
          </div>
        )}
      </div>

      {/* 2. ASSETS & GOLD INSTRUMENT SELECTOR */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Coins className="h-5 w-5 text-amber-400" />
          <h2 className="text-sm font-semibold text-white">Trading Assets</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div className="flex items-center justify-between rounded-lg border border-[#232C3B] bg-[#0D1117] p-3.5">
            <div>
              <div className="font-mono font-bold text-white">BTC/USD</div>
              <div className="text-slate-400">Bitcoin 24/7 Spot Crypto Market</div>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={!!settings.btc_enabled}
                onChange={(e) => setField('btc_enabled', e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-[#11161E]"
              />
              <span className="font-medium text-slate-200">{settings.btc_enabled ? 'Enabled' : 'Disabled'}</span>
            </label>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#232C3B] bg-[#0D1117] p-3.5">
            <div>
              <div className="font-mono font-bold text-white">
                GOLD: {settings.gold_symbol ? settings.gold_symbol : 'UNSELECTED'}
              </div>
              <div className="text-slate-400">User-selected Alpaca-supported Gold instrument</div>
            </div>
            <button
              type="button"
              onClick={() => setGoldModalOpen(true)}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              {settings.gold_symbol ? 'Change Symbol' : 'Select Instrument'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. RISK MANAGEMENT, POSITION SIZING (10% DAILY LOSS & 40% SPEND/TRADE) & EXECUTION */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-semibold text-white">Risk Management, Position Sizing & Strategy Controls</h2>
              <p className="text-xs text-slate-400">
                Configured with your updated limits: <strong className="text-amber-300">10% Max Daily Loss</strong> and{' '}
                <strong className="text-sky-300">40% Capital Spend per Trade</strong> (fully editable anytime).
              </p>
            </div>
          </div>
          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save All Settings'}
          </button>
        </div>

        {/* High-Exposure Advisory */}
        {settings.position_sizing_mode === 'capital_allocation' && settings.trade_spend_percent >= 25 && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Active Position Sizing Profile:</strong> Allocating <strong>{settings.trade_spend_percent}%</strong>{' '}
              of equity per trade with a <strong>{settings.maximum_daily_loss_percent}%</strong> daily loss stop. Every
              trade still requires a predefined structural Stop Loss, minimum 1:{settings.minimum_risk_reward} R:R, and
              never exceeds your remaining daily loss allowance.
            </span>
          </div>
        )}

        {/* Master Toggles */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            { key: 'ai_trading_enabled', label: 'AI Analysis & Trading Engine', desc: 'Continuously scan markets & 8 live news feeds every 60s', locked: false },
            {
              key: 'automatic_execution',
              label: 'Automatic Order Execution',
              desc: `Locked ALWAYS ON — executes setups automatically, then enforces ${settings.trade_cooldown_minutes ?? 60}-min cooldown`,
              locked: true,
            },
            {
              key: 'hourly_trade_cadence_enabled',
              label: 'Hourly Autonomous Cadence',
              desc: 'Takes at least 1 risk-protected best-edge trade per hour when market & slot are open (predefined SL + 1:2 R:R)',
              locked: false,
            },
            { key: 'notifications_enabled', label: 'System & Trade Notifications', desc: 'Alerts for trades, setups, news & risk events', locked: false },
          ].map((item) => (
            <label
              key={item.key}
              className={`flex items-start justify-between gap-3 rounded-lg border p-3.5 ${
                item.locked
                  ? 'border-emerald-500/40 bg-emerald-500/5 cursor-default'
                  : 'border-[#232C3B] bg-[#0D1117] cursor-pointer'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{item.label}</span>
                  {item.locked && (
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                      ALWAYS ON
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={item.locked ? true : !!settings[item.key]}
                disabled={item.locked}
                onChange={(e) => !item.locked && setField(item.key, e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-600 accent-emerald-500"
              />
            </label>
          ))}
        </div>

        {/* Core Risk Inputs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 text-xs">
          <div>
            <label className="mb-1 block text-slate-400">Position Sizing Mode</label>
            <select
              value={settings.position_sizing_mode}
              onChange={(e) => setField('position_sizing_mode', e.target.value)}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
            >
              <option value="capital_allocation">Capital Allocation (Spend % / Trade)</option>
              <option value="risk_based">Risk-Based (% Equity Risk / Stop Dist)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sky-300 font-medium">Spend per Trade (%)</label>
            <input
              type="number"
              min={1}
              max={95}
              step={1}
              value={settings.trade_spend_percent}
              onChange={(e) => setField('trade_spend_percent', Number(e.target.value))}
              className="w-full rounded-lg border border-sky-500/40 bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-amber-300 font-medium">Max Daily Loss (%)</label>
            <input
              type="number"
              min={0.5}
              max={50}
              step={0.5}
              value={settings.maximum_daily_loss_percent}
              onChange={(e) => setField('maximum_daily_loss_percent', Number(e.target.value))}
              className="w-full rounded-lg border border-amber-500/40 bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Risk per Trade % (Risk-Based Mode)</label>
            <input
              type="number"
              min={0.1}
              max={10}
              step={0.1}
              value={settings.risk_per_trade_percent}
              onChange={(e) => setField('risk_per_trade_percent', Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Max Weekly Loss (%)</label>
            <input
              type="number"
              min={1}
              max={60}
              step={0.5}
              value={settings.maximum_weekly_loss_percent}
              onChange={(e) => setField('maximum_weekly_loss_percent', Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Max Drawdown Halt (%)</label>
            <input
              type="number"
              min={2}
              max={60}
              step={1}
              value={settings.maximum_drawdown_percent}
              onChange={(e) => setField('maximum_drawdown_percent', Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Min Confidence Score (0–100)</label>
            <input
              type="number"
              min={50}
              max={99}
              value={settings.minimum_confidence}
              onChange={(e) => setField('minimum_confidence', Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Min Risk / Reward (1:X)</label>
            <input
              type="number"
              min={1.0}
              max={10.0}
              step={0.1}
              value={settings.minimum_risk_reward}
              onChange={(e) => setField('minimum_risk_reward', Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Max Trades / Day</label>
            <input
              type="number"
              min={1}
              max={50}
              value={settings.maximum_trades_per_day}
              onChange={(e) => setField('maximum_trades_per_day', Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-emerald-300 font-medium">Post-Trade Cooldown (min)</label>
            <input
              type="number"
              min={1}
              max={1440}
              value={settings.trade_cooldown_minutes ?? 60}
              onChange={(e) => setField('trade_cooldown_minutes', Number(e.target.value))}
              className="w-full rounded-lg border border-emerald-500/40 bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Max Simultaneous Positions</label>
            <input
              type="number"
              min={1}
              max={10}
              value={settings.maximum_simultaneous_positions}
              onChange={(e) => setField('maximum_simultaneous_positions', Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Stop-Loss Method</label>
            <select
              value={settings.stop_loss_method}
              onChange={(e) => setField('stop_loss_method', e.target.value)}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
            >
              <option value="market_structure">Market Structure (Default)</option>
              <option value="ATR">ATR Volatility Stop</option>
              <option value="fixed_percentage">Fixed Percentage</option>
              <option value="user_defined">User Defined %</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Take-Profit Method</label>
            <select
              value={settings.take_profit_method}
              onChange={(e) => setField('take_profit_method', e.target.value)}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
            >
              <option value="risk_reward">Risk/Reward Multiples (TP1/TP2/TP3)</option>
              <option value="market_structure">Market Structure S/R</option>
              <option value="ATR">ATR Target</option>
              <option value="trailing_target">Trailing Target</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-slate-400">News Blackout Window (Min)</label>
            <select
              value={settings.news_blackout_minutes_before}
              onChange={(e) => {
                const v = Number(e.target.value);
                setField('news_blackout_minutes_before', v);
                setField('news_blackout_minutes_after', v);
              }}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
            >
              <option value={15}>± 15 Minutes around major events</option>
              <option value={30}>± 30 Minutes (Default)</option>
              <option value={60}>± 60 Minutes (Conservative)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Max Allowed News Risk (0–100)</label>
            <input
              type="number"
              min={20}
              max={100}
              value={settings.max_news_risk_score}
              onChange={(e) => setField('max_news_risk_score', Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Max Portfolio Exposure (%)</label>
            <input
              type="number"
              min={10}
              max={100}
              value={settings.maximum_portfolio_exposure_percent}
              onChange={(e) => setField('maximum_portfolio_exposure_percent', Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div className="flex flex-col justify-end">
            <label className="inline-flex items-center gap-2 rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={!!settings.reduce_size_high_volatility}
                onChange={(e) => setField('reduce_size_high_volatility', e.target.checked)}
              />
              <span className="text-slate-200">Reduce size in high volatility</span>
            </label>
          </div>
        </div>

        {/* Configurable Daily Profit Target Section */}
        <div className="rounded-lg border border-emerald-500/35 bg-[#0D1117] p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-emerald-300">Daily Profit Target Configuration</div>
              <div className="text-[11px] text-slate-400">
                Set your daily profit goal in % of equity or $ dollars, and choose whether to auto-lock profits when reached.
              </div>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.daily_profit_target_enabled !== false}
                onChange={(e) => setField('daily_profit_target_enabled', e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-500"
              />
              <span className="font-semibold text-white">
                {settings.daily_profit_target_enabled !== false ? 'Enabled' : 'Disabled'}
              </span>
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-slate-400">Target Mode</label>
              <select
                value={settings.daily_profit_target_mode || 'percent'}
                onChange={(e) => setField('daily_profit_target_mode', e.target.value)}
                className="w-full rounded-lg border border-[#232C3B] bg-[#11161E] px-2.5 py-2 text-white"
              >
                <option value="percent">% of Account Equity</option>
                <option value="dollar">$ Dollar Amount</option>
              </select>
            </div>
            {(settings.daily_profit_target_mode || 'percent') === 'percent' ? (
              <div>
                <label className="mb-1 block text-emerald-300 font-medium">Daily Profit Target (%)</label>
                <input
                  type="number"
                  min={0.1}
                  max={500}
                  step={0.5}
                  value={settings.daily_profit_target_percent ?? 5.0}
                  onChange={(e) => setField('daily_profit_target_percent', Number(e.target.value))}
                  className="w-full rounded-lg border border-emerald-500/40 bg-[#11161E] px-2.5 py-2 font-mono text-white"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-emerald-300 font-medium">Daily Profit Target ($)</label>
                <input
                  type="number"
                  min={1}
                  max={10000000}
                  step={10}
                  value={settings.daily_profit_target_dollars ?? 100.0}
                  onChange={(e) => setField('daily_profit_target_dollars', Number(e.target.value))}
                  className="w-full rounded-lg border border-emerald-500/40 bg-[#11161E] px-2.5 py-2 font-mono text-white"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-slate-400">When Daily Profit Target Is Hit</label>
              <select
                value={settings.daily_profit_action || 'pause_new_trades'}
                onChange={(e) => setField('daily_profit_action', e.target.value)}
                className="w-full rounded-lg border border-[#232C3B] bg-[#11161E] px-2.5 py-2 text-white"
              >
                <option value="pause_new_trades">Lock Profits (Pause New Trades Today)</option>
                <option value="notify_only">Alert Only (Keep Trading)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 4. PAPER TRADING FIRST & LIVE TRADING ACTIVATION CHECKLIST (SECTION 10) */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-400" />
            <div>
              <h2 className="text-sm font-semibold text-white">Paper / Live Trading Mode & Graduation Checklist</h2>
              <p className="text-xs text-slate-400">
                Paper Trading is strictly required before Live Trading. All 5 safety gates must be satisfied before activating Live capital.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetPaper}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-1.5 text-xs text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Paper Sandbox
            </button>
            {settings.trading_mode === 'live' && (
              <button
                onClick={handleSwitchPaper}
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Switch Back to PAPER Mode
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            {
              done: !!checklist.account_connected,
              title: '1. Alpaca LIVE Account Connected',
              action: null,
              hint: 'Connect verified Alpaca LIVE credentials above',
            },
            {
              done: !!checklist.paper_trading_test_completed,
              title: '2. Paper Trading Test Completed',
              action: async () => {
                const res = await api.completePaperCheck();
                setSettings(res.settings);
              },
              actionLabel: 'Mark Paper Test Complete',
            },
            {
              done: !!checklist.risk_settings_confirmed,
              title: '3. Risk Settings Confirmed',
              action: async () => {
                const res = await api.confirmRiskSettings();
                setSettings(res.settings);
              },
              actionLabel: 'Confirm Risk Limits',
            },
            {
              done: !!checklist.strategy_reviewed,
              title: '4. Strategy / Backtest Reviewed',
              action: null,
              hint: 'Run & review a Backtest in the Backtest tab',
            },
          ].map((g) => (
            <div
              key={g.title}
              className={`rounded-lg border p-3.5 flex flex-col justify-between gap-2 ${
                g.done ? 'border-emerald-500/35 bg-emerald-500/5' : 'border-[#232C3B] bg-[#0D1117]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-slate-200">{g.title}</span>
                {g.done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-slate-500 shrink-0" />
                )}
              </div>
              {!g.done && g.action ? (
                <button
                  onClick={g.action}
                  className="rounded border border-[#2A3649] bg-[#171E29] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:text-white"
                >
                  {g.actionLabel}
                </button>
              ) : !g.done && g.hint ? (
                <span className="text-[11px] text-slate-500">{g.hint}</span>
              ) : (
                <span className="text-[11px] text-emerald-400">Verified ✓</span>
              )}
            </div>
          ))}
        </div>

        {/* Step 5 Explicit Live Confirmation */}
        {settings.trading_mode !== 'live' && (
          <div className="rounded-lg border border-red-500/30 bg-red-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              <strong className="text-red-400">5. Explicit Live Trading Confirmation:</strong> Type{' '}
              <code className="rounded bg-[#0D1117] px-1.5 py-0.5 font-mono text-red-300">ENABLE LIVE TRADING</code> to
              activate real-money execution once steps 1–4 are complete.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={livePhrase}
                onChange={(e) => setLivePhrase(e.target.value)}
                placeholder="ENABLE LIVE TRADING"
                className="rounded-lg border border-red-500/40 bg-[#0D1117] px-3 py-1.5 font-mono text-xs text-white"
              />
              <input
                type="text"
                value={liveTotp}
                onChange={(e) => setLiveTotp(e.target.value)}
                placeholder="2FA Code (if enabled)"
                maxLength={6}
                className="w-36 rounded-lg border border-amber-500/40 bg-[#0D1117] px-2.5 py-1.5 font-mono text-xs text-white"
              />
              <button
                onClick={handleEnableLive}
                disabled={liveBusy}
                className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                {liveBusy ? 'Verifying...' : 'Activate LIVE Mode'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* All 9 Solidifying Upgrades: Phone Alerts, Timeframe Toggles, Broker Brackets, Correlation Guard, Session Filter, Watchlist, 2FA, Cloud DB & Backups */}
      <ProUpgradesSettingsPanel
        settings={settings}
        onSettingsUpdated={async () => {
          await loadSettings(true);
          await onRefreshDashboard();
        }}
        onBanner={(m) => setFeedback(m)}
      />

      <GoldSelectorModal
        open={goldModalOpen}
        currentSymbol={settings.gold_symbol || ''}
        onClose={() => setGoldModalOpen(false)}
        onSelected={async () => {
          await loadSettings();
          await onRefreshDashboard();
        }}
      />
    </div>
  );
};
