import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Database,
  Download,
  Lock,
  Plus,
  Send,
  Shield,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import { InstitutionalControlsPanel } from './InstitutionalControlsPanel';

interface Props {
  settings: any;
  onSettingsUpdated: () => Promise<void>;
  onBanner: (msg: { type: 'ok' | 'err'; text: string }) => void;
}

const ALL_TFS = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];
const QUICK_WATCHLIST = ['ETH/USD', 'SOL/USD', 'SPY', 'QQQ', 'SLV', 'EUR/USD'];

export const ProUpgradesSettingsPanel: React.FC<Props> = ({ settings, onSettingsUpdated, onBanner }) => {
  // --- 1. Timeframes, Brackets, Correlation Guard & Session Filter ---
  const [enabledTfs, setEnabledTfs] = useState<string[]>(settings?.enabled_timeframes || ALL_TFS);
  const [nativeBrackets, setNativeBrackets] = useState<boolean>(settings?.native_broker_brackets_enabled !== false);
  const [corrGuard, setCorrGuard] = useState<boolean>(settings?.correlation_guard_enabled !== false);
  const [corrMax, setCorrMax] = useState<number>(settings?.max_correlation_threshold ?? 0.78);
  const [sessionEnabled, setSessionEnabled] = useState<boolean>(Boolean(settings?.session_filter_enabled));
  const [sessionStart, setSessionStart] = useState<number>(settings?.session_start_hour_et ?? 8);
  const [sessionEnd, setSessionEnd] = useState<number>(settings?.session_end_hour_et ?? 17);
  const [skipNyOpen, setSkipNyOpen] = useState<number>(settings?.skip_ny_open_minutes ?? 15);
  const [skipWeekend, setSkipWeekend] = useState<boolean>(Boolean(settings?.skip_weekend_crypto));
  const [savingGuards, setSavingGuards] = useState(false);

  // --- 2. Watchlist ---
  const [watchlist, setWatchlist] = useState<string[]>(settings?.custom_watchlist || []);
  const [newSym, setNewSym] = useState('');
  const [wlBusy, setWlBusy] = useState(false);

  // --- 3. Phone Alerts ---
  const [alertTab, setAlertTab] = useState<'telegram' | 'sms' | 'discord' | 'email'>('telegram');
  const [channels, setChannels] = useState<Record<string, any>>({});
  const [tgToken, setTgToken] = useState('');
  const [tgChatId, setTgChatId] = useState('');
  const [tgEnabled, setTgEnabled] = useState(true);
  const [smsTo, setSmsTo] = useState('+16099609452');
  const [smsFrom, setSmsFrom] = useState('');
  const [smsSid, setSmsSid] = useState('');
  const [smsAuth, setSmsAuth] = useState('');
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [discordUrl, setDiscordUrl] = useState('');
  const [discordEnabled, setDiscordEnabled] = useState(true);
  const [emailTo, setEmailTo] = useState('ibrahimadeel2011@gmail.com');
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [alertBusy, setAlertBusy] = useState<string | null>(null);

  // --- 4. 2FA Authenticator ---
  const [twoFaEnabled, setTwoFaEnabled] = useState(false);
  const [twoFaSetupData, setTwoFaSetupData] = useState<{ secret: string; qr_data_url: string } | null>(null);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [twoFaBusy, setTwoFaBusy] = useState(false);

  // --- 5. Cloud DB & Backups ---
  const [dbInfo, setDbInfo] = useState<any>(null);
  const [localBackups, setLocalBackups] = useState<any[]>([]);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (settings) {
      setEnabledTfs(settings.enabled_timeframes || ALL_TFS);
      setNativeBrackets(settings.native_broker_brackets_enabled !== false);
      setCorrGuard(settings.correlation_guard_enabled !== false);
      setCorrMax(settings.max_correlation_threshold ?? 0.78);
      setSessionEnabled(Boolean(settings.session_filter_enabled));
      setSessionStart(settings.session_start_hour_et ?? 8);
      setSessionEnd(settings.session_end_hour_et ?? 17);
      setSkipNyOpen(settings.skip_ny_open_minutes ?? 15);
      setSkipWeekend(Boolean(settings.skip_weekend_crypto));
      setWatchlist(settings.custom_watchlist || []);
    }
  }, [settings]);

  const loadAuxData = async () => {
    try {
      const [pa, tfa, bk] = await Promise.all([
        api.phoneAlerts().catch(() => null),
        api.twoFaStatus().catch(() => null),
        api.backupStatus().catch(() => null),
      ]);
      if (pa?.channels) {
        setChannels(pa.channels);
        if (pa.channels.telegram?.fields?.chat_id) setTgChatId(pa.channels.telegram.fields.chat_id);
        setTgEnabled(pa.channels.telegram?.enabled ?? true);
        if (pa.channels.sms?.fields?.to_number) setSmsTo(pa.channels.sms.fields.to_number);
        if (pa.channels.sms?.fields?.from_number) setSmsFrom(pa.channels.sms.fields.from_number);
        setSmsEnabled(pa.channels.sms?.enabled ?? true);
        setDiscordEnabled(pa.channels.discord?.enabled ?? true);
        if (pa.channels.email?.fields?.to_email) setEmailTo(pa.channels.email.fields.to_email);
        if (pa.channels.email?.fields?.smtp_host) setSmtpHost(pa.channels.email.fields.smtp_host);
        if (pa.channels.email?.fields?.smtp_port) setSmtpPort(Number(pa.channels.email.fields.smtp_port) || 587);
        setEmailEnabled(pa.channels.email?.enabled ?? true);
      }
      if (tfa) setTwoFaEnabled(Boolean(tfa.enabled));
      if (bk) {
        setDbInfo(bk.database);
        setLocalBackups(bk.local_backups || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAuxData();
  }, []);

  const toggleTf = (tf: string) => {
    setEnabledTfs((prev) => {
      if (prev.includes(tf)) {
        if (prev.length <= 1) return prev; // Keep at least 1 timeframe active
        return prev.filter((t) => t !== tf);
      }
      return [...prev, tf];
    });
  };

  const handleSaveGuards = async () => {
    setSavingGuards(true);
    try {
      await api.updateSettings({
        enabled_timeframes: enabledTfs,
        native_broker_brackets_enabled: nativeBrackets,
        correlation_guard_enabled: corrGuard,
        max_correlation_threshold: corrMax,
        session_filter_enabled: sessionEnabled,
        session_start_hour_et: sessionStart,
        session_end_hour_et: sessionEnd,
        skip_ny_open_minutes: skipNyOpen,
        skip_weekend_crypto: skipWeekend,
      });
      await onSettingsUpdated();
      onBanner({
        type: 'ok',
        text: `Saved Timeframes (${enabledTfs.map((t) => t.toUpperCase()).join(', ')}), Native Broker Brackets (${nativeBrackets ? 'ON' : 'OFF'}), Correlation Guard (${corrGuard ? 'ON' : 'OFF'}), and Session Filter.`,
      });
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Failed to save strategy guard settings.' });
    } finally {
      setSavingGuards(false);
    }
  };

  const handleAddWatchlist = async (sym: string) => {
    const clean = sym.trim().toUpperCase();
    if (!clean) return;
    setWlBusy(true);
    try {
      const res = await api.addWatchlist(clean);
      setWatchlist(res.watchlist || []);
      setNewSym('');
      await onSettingsUpdated();
      onBanner({ type: 'ok', text: `Added ${clean} to Multi-Asset Watchlist (scanned every 60s with Correlation Guard).` });
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Could not add symbol.' });
    } finally {
      setWlBusy(false);
    }
  };

  const handleRemoveWatchlist = async (sym: string) => {
    setWlBusy(true);
    try {
      const res = await api.removeWatchlist(sym);
      setWatchlist(res.watchlist || []);
      await onSettingsUpdated();
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Could not remove symbol.' });
    } finally {
      setWlBusy(false);
    }
  };

  const handleSaveChannel = async (ch: 'telegram' | 'sms' | 'discord' | 'email') => {
    setAlertBusy(`save-${ch}`);
    try {
      let payload: any;
      if (ch === 'telegram') {
        payload = { enabled: tgEnabled, config: { bot_token: tgToken, chat_id: tgChatId } };
      } else if (ch === 'sms') {
        payload = {
          enabled: smsEnabled,
          config: { to_number: smsTo, from_number: smsFrom, account_sid: smsSid, auth_token: smsAuth },
        };
      } else if (ch === 'discord') {
        payload = { enabled: discordEnabled, config: { webhook_url: discordUrl } };
      } else {
        payload = {
          enabled: emailEnabled,
          config: { to_email: emailTo, smtp_host: smtpHost, smtp_port: smtpPort, smtp_user: smtpUser, smtp_pass: smtpPass },
        };
      }
      const res = await api.savePhoneAlert(ch, payload);
      if (res.channels) setChannels(res.channels);
      setTgToken('');
      setSmsSid('');
      setSmsAuth('');
      setDiscordUrl('');
      setSmtpPass('');
      onBanner({ type: 'ok', text: `${ch.toUpperCase()} phone alert credentials encrypted & saved.` });
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || `Failed to save ${ch} alert config.` });
    } finally {
      setAlertBusy(null);
    }
  };

  const handleTestChannel = async (ch: 'telegram' | 'sms' | 'discord' | 'email') => {
    setAlertBusy(`test-${ch}`);
    try {
      const res = await api.testPhoneAlert(ch);
      onBanner({
        type: res.ok ? 'ok' : 'err',
        text: res.ok ? res.detail || `Test ${ch.toUpperCase()} alert delivered!` : res.detail || 'Test failed.',
      });
      await loadAuxData();
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Alert test failed.' });
    } finally {
      setAlertBusy(null);
    }
  };

  const handleDetectTelegram = async () => {
    setAlertBusy('detect-tg');
    try {
      const res = await api.detectTelegramChat(tgToken);
      if (res.ok && res.chat_id) {
        setTgChatId(String(res.chat_id));
        onBanner({ type: 'ok', text: `Detected Telegram Chat ID ${res.chat_id} (${res.chat_name || 'Private Chat'}). Click Save & Test!` });
      } else {
        onBanner({ type: 'err', text: res.detail || 'Could not detect chat ID. Message your bot "hi" first!' });
      }
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Auto-detect failed.' });
    } finally {
      setAlertBusy(null);
    }
  };

  const handleStart2FA = async () => {
    setTwoFaBusy(true);
    try {
      const res = await api.twoFaSetup();
      setTwoFaSetupData({ secret: res.secret, qr_data_url: res.qr_data_url });
      setTwoFaCode('');
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Failed to generate 2FA QR code.' });
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleVerify2FA = async () => {
    setTwoFaBusy(true);
    try {
      await api.twoFaVerify(twoFaCode);
      setTwoFaEnabled(true);
      setTwoFaSetupData(null);
      setTwoFaCode('');
      onBanner({ type: 'ok', text: '2FA Authenticator enabled! Live Trading unlock is now protected by your 6-digit code.' });
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Invalid 6-digit code.' });
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleDisable2FA = async () => {
    setTwoFaBusy(true);
    try {
      await api.twoFaDisable(twoFaCode);
      setTwoFaEnabled(false);
      setTwoFaCode('');
      onBanner({ type: 'ok', text: '2FA Authenticator disabled.' });
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Invalid 6-digit code.' });
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleUploadBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api.restoreBackup(parsed);
      await onSettingsUpdated();
      onBanner({ type: 'ok', text: res.message || 'Settings restored from backup JSON.' });
    } catch (err: any) {
      onBanner({ type: 'err', text: err.message || 'Invalid backup JSON file.' });
    } finally {
      setRestoring(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. INSTANT PHONE ALERTS (Telegram, SMS +16099609452, Discord, Email) */}
      <div className="rounded-xl border border-emerald-500/35 bg-[#11161E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                Instant Phone Alerts (Telegram • SMS • Discord • Email)
              </h3>
              <p className="text-xs text-slate-400">
                Real-time notifications to your phone on every Trade Fill, Stop-Loss/TP Hit, Daily Profit Target, and Risk Halt.
                Your number <span className="font-mono text-emerald-300">+16099609452</span> is pre-configured below.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['telegram', 'sms', 'discord', 'email'] as const).map((ch) => {
              const info = channels[ch];
              const ready = info?.enabled && info?.configured;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setAlertTab(ch)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    alertTab === ch
                      ? 'border-emerald-500 bg-emerald-500/20 text-white'
                      : 'border-[#232C3B] bg-[#0D1117] text-slate-400 hover:text-white'
                  }`}
                >
                  {ch === 'telegram' ? 'Telegram (Free)' : ch === 'sms' ? 'SMS (+16099609452)' : ch === 'discord' ? 'Discord' : 'Email'}
                  {ready && <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-emerald-400" />}
                </button>
              );
            })}
          </div>
        </div>

        {alertTab === 'telegram' && (
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-slate-300">
                <strong className="text-emerald-300">Fastest Free Option (60s setup):</strong> Open Telegram → message{' '}
                <span className="font-mono text-sky-300">@BotFather</span> → send <span className="font-mono text-white">/newbot</span> → paste your Bot Token below → send <span className="font-mono text-white">hi</span> to your new bot → click <strong>Auto-Detect Chat ID</strong>.
              </div>
              <label className="flex items-center gap-2 text-slate-200">
                <input type="checkbox" checked={tgEnabled} onChange={(e) => setTgEnabled(e.target.checked)} className="accent-emerald-500" />
                Enabled
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-slate-400">
                  Telegram Bot Token {channels.telegram?.fields?.bot_token_set && <span className="text-emerald-400">(Saved ✓)</span>}
                </label>
                <input
                  type="password"
                  value={tgToken}
                  onChange={(e) => setTgToken(e.target.value)}
                  placeholder="1234567890:AAF... (encrypted server-side)"
                  className="w-full rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Telegram Chat ID</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={tgChatId}
                    onChange={(e) => setTgChatId(e.target.value)}
                    placeholder="e.g. 548291032"
                    className="w-full rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 font-mono text-white"
                  />
                  <button
                    type="button"
                    onClick={handleDetectTelegram}
                    disabled={alertBusy !== null}
                    className="shrink-0 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-2 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/25"
                  >
                    Auto-Detect
                  </button>
                </div>
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveChannel('telegram')}
                  disabled={alertBusy !== null}
                  className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-500"
                >
                  Save Telegram
                </button>
                <button
                  type="button"
                  onClick={() => handleTestChannel('telegram')}
                  disabled={alertBusy !== null}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-2 font-semibold text-slate-200 hover:text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Test
                </button>
              </div>
            </div>
          </div>
        )}

        {alertTab === 'sms' && (
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-slate-300">
                <strong className="text-sky-300">Direct SMS / Messages to Your Phone:</strong> Pre-filled with{' '}
                <span className="font-mono text-emerald-300">+16099609452</span>. Paste your Twilio Account SID, Auth Token, and Twilio From Number to activate live SMS delivery.
              </div>
              <label className="flex items-center gap-2 text-slate-200">
                <input type="checkbox" checked={smsEnabled} onChange={(e) => setSmsEnabled(e.target.checked)} className="accent-emerald-500" />
                Enabled
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="mb-1 block text-emerald-300">Your Phone Number (To)</label>
                <input
                  type="text"
                  value={smsTo}
                  onChange={(e) => setSmsTo(e.target.value)}
                  className="w-full rounded-lg border border-emerald-500/40 bg-[#11161E] px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Twilio From Number</label>
                <input
                  type="text"
                  value={smsFrom}
                  onChange={(e) => setSmsFrom(e.target.value)}
                  placeholder="+18005551234"
                  className="w-full rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">
                  Account SID {channels.sms?.fields?.account_sid_set && <span className="text-emerald-400">(Saved ✓)</span>}
                </label>
                <input
                  type="password"
                  value={smsSid}
                  onChange={(e) => setSmsSid(e.target.value)}
                  placeholder="ACxxxxxxxx..."
                  className="w-full rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">
                  Auth Token {channels.sms?.fields?.auth_token_set && <span className="text-emerald-400">(Saved ✓)</span>}
                </label>
                <input
                  type="password"
                  value={smsAuth}
                  onChange={(e) => setSmsAuth(e.target.value)}
                  placeholder="Encrypted server-side"
                  className="w-full rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 font-mono text-white"
                />
              </div>
              <div className="flex items-end gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSaveChannel('sms')}
                  disabled={alertBusy !== null}
                  className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-500"
                >
                  Save SMS
                </button>
                <button
                  type="button"
                  onClick={() => handleTestChannel('sms')}
                  disabled={alertBusy !== null}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-2 font-semibold text-slate-200 hover:text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Test
                </button>
              </div>
            </div>
          </div>
        )}

        {alertTab === 'discord' && (
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-300">
                Paste any private Discord Channel Webhook URL for instant rich alert cards on your phone & desktop.
              </span>
              <label className="flex items-center gap-2 text-slate-200">
                <input type="checkbox" checked={discordEnabled} onChange={(e) => setDiscordEnabled(e.target.checked)} className="accent-emerald-500" />
                Enabled
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                value={discordUrl}
                onChange={(e) => setDiscordUrl(e.target.value)}
                placeholder={channels.discord?.fields?.webhook_set ? 'Webhook saved (enter new URL to replace)' : 'https://discord.com/api/webhooks/...'}
                className="flex-1 min-w-[260px] rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 font-mono text-white"
              />
              <button
                type="button"
                onClick={() => handleSaveChannel('discord')}
                disabled={alertBusy !== null}
                className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-500"
              >
                Save Discord
              </button>
              <button
                type="button"
                onClick={() => handleTestChannel('discord')}
                disabled={alertBusy !== null}
                className="inline-flex items-center gap-1 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-2 font-semibold text-slate-200 hover:text-white"
              >
                <Send className="h-3.5 w-3.5" /> Test
              </button>
            </div>
          </div>
        )}

        {alertTab === 'email' && (
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-300">
                Receive instant SMTP email alerts (works with Gmail App Passwords or any SMTP server).
              </span>
              <label className="flex items-center gap-2 text-slate-200">
                <input type="checkbox" checked={emailEnabled} onChange={(e) => setEmailEnabled(e.target.checked)} className="accent-emerald-500" />
                Enabled
              </label>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="email"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="To Email"
                className="rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 text-white"
              />
              <input
                type="text"
                value={smtpHost}
                onChange={(e) => setSmtpHost(e.target.value)}
                placeholder="smtp.gmail.com"
                className="rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 font-mono text-white"
              />
              <input
                type="text"
                value={smtpUser}
                onChange={(e) => setSmtpUser(e.target.value)}
                placeholder="SMTP Username"
                className="rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 text-white"
              />
              <input
                type="password"
                value={smtpPass}
                onChange={(e) => setSmtpPass(e.target.value)}
                placeholder={channels.email?.fields?.smtp_pass_set ? 'Password Saved ✓' : 'App Password'}
                className="rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 text-white"
              />
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSaveChannel('email')}
                  disabled={alertBusy !== null}
                  className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-500"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => handleTestChannel('email')}
                  disabled={alertBusy !== null}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-2 font-semibold text-slate-200 hover:text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Test
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. TIMEFRAME TOGGLES, NATIVE BROKER BRACKETS, CORRELATION GUARD & SESSION FILTER */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-sky-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                Timeframe Controls, Native Broker Brackets, Correlation Guard & Session Filter
              </h3>
              <p className="text-xs text-slate-400">
                Fine-tune which timeframes the AI can trade, keep hard stops directly on your broker&apos;s server, block correlated double-risk, and avoid choppy sessions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveGuards}
            disabled={savingGuards}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {savingGuards ? 'Saving...' : 'Save Guard Controls'}
          </button>
        </div>

        {/* Timeframe Enable/Disable Pills */}
        <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">Active Trading Timeframes (Click to toggle ON/OFF)</span>
            <span className="text-slate-400">{enabledTfs.length} / 7 enabled</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_TFS.map((tf) => {
              const on = enabledTfs.includes(tf);
              return (
                <button
                  key={tf}
                  type="button"
                  onClick={() => toggleTf(tf)}
                  className={`rounded-lg border px-3.5 py-1.5 font-mono text-xs font-bold uppercase transition ${
                    on
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-[#232C3B] bg-[#11161E] text-slate-500 line-through hover:text-slate-300'
                  }`}
                >
                  {tf} {on ? '✓' : 'OFF'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Native Brackets + Correlation Guard + Session Filter Grid */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 text-xs">
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3.5 space-y-2">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Native Broker Bracket Orders
              </span>
              <input
                type="checkbox"
                checked={nativeBrackets}
                onChange={(e) => setNativeBrackets(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <p className="text-[11px] text-slate-400">
              Sends hard Stop-Loss &amp; Take-Profit orders directly to Alpaca, OANDA, Tradier, Kraken, or Binance so your position stays protected even if your server restarts.
            </p>
          </div>

          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3.5 space-y-2">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Bell className="h-4 w-4 text-sky-400" /> Portfolio Correlation Guard
              </span>
              <input
                type="checkbox"
                checked={corrGuard}
                onChange={(e) => setCorrGuard(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <p className="text-[11px] text-slate-400">
              Blocks opening two highly correlated same-direction trades simultaneously (e.g. BTC + ETH LONG at r ≥ {corrMax}).
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-slate-400">Max Pearson r:</span>
              <input
                type="number"
                min={0.5}
                max={0.95}
                step={0.02}
                value={corrMax}
                onChange={(e) => setCorrMax(Number(e.target.value))}
                className="w-20 rounded border border-[#232C3B] bg-[#11161E] px-2 py-1 font-mono text-white"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3.5 space-y-2">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-400" /> Trading Session Filter
              </span>
              <input
                type="checkbox"
                checked={sessionEnabled}
                onChange={(e) => setSessionEnabled(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div>
                <span className="block text-[10px] text-slate-500">Start ET</span>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={sessionStart}
                  onChange={(e) => setSessionStart(Number(e.target.value))}
                  className="w-full rounded border border-[#232C3B] bg-[#11161E] px-2 py-1 font-mono text-white"
                />
              </div>
              <div>
                <span className="block text-[10px] text-slate-500">End ET</span>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={sessionEnd}
                  onChange={(e) => setSessionEnd(Number(e.target.value))}
                  className="w-full rounded border border-[#232C3B] bg-[#11161E] px-2 py-1 font-mono text-white"
                />
              </div>
              <div>
                <span className="block text-[10px] text-slate-500">Skip Open</span>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={skipNyOpen}
                  onChange={(e) => setSkipNyOpen(Number(e.target.value))}
                  className="w-full rounded border border-[#232C3B] bg-[#11161E] px-2 py-1 font-mono text-white"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 pt-1 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={skipWeekend}
                onChange={(e) => setSkipWeekend(e.target.checked)}
                className="accent-amber-500"
              />
              Pause low-liquidity weekend crypto chop
            </label>
          </div>
        </div>
      </div>

      {/* 3. CUSTOM MULTI-ASSET WATCHLIST + 4. 2FA AUTHENTICATOR + 5. CLOUD DB & BACKUP */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Custom Multi-Asset Watchlist */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-white">Custom Multi-Asset Watchlist</h3>
          <p className="text-slate-400">
            Add up to 6 extra symbols alongside BTC/USD &amp; Gold. Every symbol is scanned every 60s across all active timeframes.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={newSym}
              onChange={(e) => setNewSym(e.target.value.toUpperCase())}
              placeholder="e.g. ETH/USD, SOL/USD, SPY"
              className="flex-1 rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 font-mono text-white"
            />
            <button
              type="button"
              onClick={() => handleAddWatchlist(newSym)}
              disabled={wlBusy || !newSym.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-2 font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_WATCHLIST.filter((s) => !watchlist.includes(s)).map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => handleAddWatchlist(sym)}
                disabled={wlBusy}
                className="rounded border border-[#2A3649] bg-[#0D1117] px-2 py-1 font-mono text-[11px] text-slate-300 hover:border-sky-500/50 hover:text-white"
              >
                + {sym}
              </button>
            ))}
          </div>
          <div className="space-y-1.5 pt-1">
            {watchlist.length === 0 ? (
              <div className="text-[11px] text-slate-500">No extra watchlist symbols yet (BTC/USD + Gold active).</div>
            ) : (
              watchlist.map((sym) => (
                <div
                  key={sym}
                  className="flex items-center justify-between rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2"
                >
                  <span className="font-mono font-bold text-white">{sym}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveWatchlist(sym)}
                    disabled={wlBusy}
                    className="text-slate-400 hover:text-red-400"
                    title="Remove symbol"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 2FA Authenticator App Gate */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-amber-400" /> 2FA Authenticator App
            </h3>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                twoFaEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                  : 'border-slate-600 bg-slate-800 text-slate-400'
              }`}
            >
              {twoFaEnabled ? 'ENABLED ✓' : 'OFF'}
            </span>
          </div>
          <p className="text-slate-400">
            Protect Live Trading activation with a 6-digit TOTP code from Google Authenticator, Authy, or Apple Passwords.
          </p>

          {!twoFaEnabled && !twoFaSetupData && (
            <button
              type="button"
              onClick={handleStart2FA}
              disabled={twoFaBusy}
              className="w-full rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 font-semibold text-amber-300 hover:bg-amber-500/25"
            >
              Set Up Authenticator App (QR Code)
            </button>
          )}

          {twoFaSetupData && (
            <div className="space-y-2.5 rounded-lg border border-amber-500/30 bg-[#0D1117] p-3">
              <div className="flex justify-center">
                <img src={twoFaSetupData.qr_data_url} alt="2FA QR Code" className="h-36 w-36 rounded bg-white p-1" />
              </div>
              <div className="text-center font-mono text-[11px] text-sky-300 break-all">
                Key: {twoFaSetupData.secret}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  className="flex-1 rounded-lg border border-[#232C3B] bg-[#11161E] px-2.5 py-2 font-mono text-center text-white"
                />
                <button
                  type="button"
                  onClick={handleVerify2FA}
                  disabled={twoFaBusy || twoFaCode.trim().length < 6}
                  className="rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  Verify
                </button>
              </div>
            </div>
          )}

          {twoFaEnabled && (
            <div className="space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
              <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                <CheckCircle2 className="h-4 w-4" /> Live Mode Unlock Protected by 2FA
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value)}
                  placeholder="6-digit code to disable"
                  maxLength={6}
                  className="flex-1 rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-1.5 font-mono text-white"
                />
                <button
                  type="button"
                  onClick={handleDisable2FA}
                  disabled={twoFaBusy || twoFaCode.trim().length < 6}
                  className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1.5 font-semibold text-red-300 hover:bg-red-500/25 disabled:opacity-50"
                >
                  Disable
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Cloud Database & Backup / Restore */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Database className="h-4 w-4 text-sky-400" /> Cloud DB &amp; Auto-Backups
            </h3>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                dbInfo?.persistent_cloud
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                  : 'border-sky-500/40 bg-sky-500/15 text-sky-300'
              }`}
            >
              {dbInfo?.engine === 'postgresql' ? 'POSTGRESQL' : 'SQLITE'}
            </span>
          </div>
          <p className="text-slate-400">
            {dbInfo?.label || 'Local SQLite database active.'} Set <span className="font-mono text-slate-200">DATABASE_URL</span> on Railway/Render/Fly.io to switch automatically to persistent Cloud PostgreSQL!
          </p>
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 text-[11px] text-slate-300">
            Daily Rotating Backups Saved: <strong className="text-emerald-300">{localBackups.length}</strong> (zero API keys exported)
          </div>
          <div className="flex flex-col gap-2">
            <a
              href={api.downloadBackupUrl()}
              download="ai-trading-intelligence-backup.json"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 font-semibold text-white hover:bg-sky-500"
            >
              <Download className="h-3.5 w-3.5" /> Download Full JSON Backup
            </a>
            <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-2 font-semibold text-slate-200 hover:text-white">
              <Upload className="h-3.5 w-3.5" />
              {restoring ? 'Restoring...' : 'Restore Settings from Backup JSON'}
              <input type="file" accept=".json" onChange={handleUploadBackup} className="hidden" />
            </label>
          </div>
        </div>
      </div>
      {/* Institutional Controls: Smart Exit Manager, Macro Shield, Microstructure, Multi-Broker Smart Routing, Two-Way Telegram Bot */}
      <InstitutionalControlsPanel
        settings={settings}
        onSettingsUpdated={onSettingsUpdated}
        onBanner={onBanner}
      />
    </div>
  );
};
