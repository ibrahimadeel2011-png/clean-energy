import React, { useEffect, useState } from 'react';
import { Calendar, GitBranch, Layers, SlidersHorizontal, SquareTerminal } from 'lucide-react';
import { api, formatMoney } from '../api/client';
import { Phase3SettingsAndSecurityPanel } from './Phase3SettingsAndSecurityPanel';

interface Props {
  settings: any;
  onSettingsUpdated: () => Promise<void>;
  onBanner: (msg: { type: 'ok' | 'err'; text: string }) => void;
}

const BROKER_OPTIONS = [
  { id: 'alpaca', label: 'Alpaca Markets' },
  { id: 'oanda', label: 'OANDA (FX & Gold)' },
  { id: 'kraken', label: 'Kraken Pro' },
  { id: 'coinbase', label: 'Coinbase Advanced' },
  { id: 'tradier', label: 'Tradier (Equities)' },
  { id: 'ibkr', label: 'Interactive Brokers' },
  { id: 'binance', label: 'Binance Futures' },
  { id: 'custom_webhook', label: 'Custom Webhook Bridge' },
];

export const InstitutionalControlsPanel: React.FC<Props> = ({ settings, onSettingsUpdated, onBanner }) => {
  // Multi-Tranche Smart Exit + Calendar Shield + Microstructure + Telegram Digest
  const [tp1ClosePct, setTp1ClosePct] = useState<number>(settings?.partial_tp1_close_percent ?? 50);
  const [trailMode, setTrailMode] = useState<string>(settings?.trailing_stop_mode || 'chandelier_atr');
  const [atrMult, setAtrMult] = useState<number>(settings?.chandelier_atr_multiplier ?? 2.2);
  const [calEnabled, setCalEnabled] = useState<boolean>(settings?.economic_calendar_blackout_enabled !== false);
  const [calPre, setCalPre] = useState<number>(settings?.economic_calendar_pre_minutes ?? 30);
  const [calPost, setCalPost] = useState<number>(settings?.economic_calendar_post_minutes ?? 15);
  const [microEnabled, setMicroEnabled] = useState<boolean>(settings?.microstructure_enabled !== false);
  const [tgRemote, setTgRemote] = useState<boolean>(settings?.telegram_remote_control_enabled !== false);
  const [digestEnabled, setDigestEnabled] = useState<boolean>(settings?.daily_digest_enabled !== false);
  const [digestHour, setDigestHour] = useState<number>(settings?.daily_digest_hour_et ?? 18);
  const [savingAdv, setSavingAdv] = useState(false);

  // Simultaneous Multi-Broker Smart Routing
  const [routingEnabled, setRoutingEnabled] = useState<boolean>(Boolean(settings?.smart_routing_enabled));
  const [rules, setRules] = useState<Record<string, string>>(
    settings?.smart_routing_rules || { crypto: 'alpaca', gold_fx: 'alpaca', equities: 'alpaca' }
  );
  const [unified, setUnified] = useState<any>(null);
  const [savingRouting, setSavingRouting] = useState(false);

  // Two-Way Telegram Bot Command Simulator
  const [botReply, setBotReply] = useState<string>('');
  const [botBusy, setBotBusy] = useState(false);

  useEffect(() => {
    if (settings) {
      setTp1ClosePct(settings.partial_tp1_close_percent ?? 50);
      setTrailMode(settings.trailing_stop_mode || 'chandelier_atr');
      setAtrMult(settings.chandelier_atr_multiplier ?? 2.2);
      setCalEnabled(settings.economic_calendar_blackout_enabled !== false);
      setCalPre(settings.economic_calendar_pre_minutes ?? 30);
      setCalPost(settings.economic_calendar_post_minutes ?? 15);
      setMicroEnabled(settings.microstructure_enabled !== false);
      setTgRemote(settings.telegram_remote_control_enabled !== false);
      setDigestEnabled(settings.daily_digest_enabled !== false);
      setDigestHour(settings.daily_digest_hour_et ?? 18);
      setRoutingEnabled(Boolean(settings.smart_routing_enabled));
      if (settings.smart_routing_rules) setRules(settings.smart_routing_rules);
    }
  }, [settings]);

  useEffect(() => {
    api.unifiedPortfolio().then(setUnified).catch(() => null);
  }, []);

  const handleSaveAdvanced = async () => {
    setSavingAdv(true);
    try {
      await api.updateSettings({
        partial_tp1_close_percent: tp1ClosePct,
        trailing_stop_mode: trailMode,
        chandelier_atr_multiplier: atrMult,
        economic_calendar_blackout_enabled: calEnabled,
        economic_calendar_pre_minutes: calPre,
        economic_calendar_post_minutes: calPost,
        microstructure_enabled: microEnabled,
        telegram_remote_control_enabled: tgRemote,
        daily_digest_enabled: digestEnabled,
        daily_digest_hour_et: digestHour,
      });
      await onSettingsUpdated();
      onBanner({ type: 'ok', text: 'Saved Smart Exit Manager, Macro Calendar Shield, Microstructure, and Evening Digest settings.' });
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Failed to save institutional settings.' });
    } finally {
      setSavingAdv(false);
    }
  };

  const handleSaveRouting = async () => {
    setSavingRouting(true);
    try {
      const res = await api.updateSmartRouting({
        smart_routing_enabled: routingEnabled,
        smart_routing_rules: rules,
      });
      setUnified(res);
      await onSettingsUpdated();
      onBanner({
        type: 'ok',
        text: `Multi-Broker Smart Routing ${routingEnabled ? 'ENABLED' : 'disabled'} (Crypto→${rules.crypto.toUpperCase()}, Gold/FX→${rules.gold_fx.toUpperCase()}, Equities→${rules.equities.toUpperCase()}).`,
      });
    } catch (e: any) {
      onBanner({ type: 'err', text: e.message || 'Failed to save smart routing rules.' });
    } finally {
      setSavingRouting(false);
    }
  };

  const runBotCommand = async (cmd: string) => {
    setBotBusy(true);
    try {
      const res = await api.simulateTelegramBot(cmd);
      setBotReply(res.reply || '');
    } catch (e: any) {
      setBotReply(`Error: ${e.message}`);
    } finally {
      setBotBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* A. Multi-Tranche Smart Exit Manager + Macro Calendar Shield + Microstructure */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                Smart Exit Manager (TP1 Scale-Out &amp; ATR Chandelier), Macro Calendar Shield &amp; Microstructure
              </h3>
              <p className="text-xs text-slate-400">
                Lock partial profit at TP1, tighten runners with Break-Even + ATR Chandelier Trailing, shield against FOMC/CPI/NFP whipsaws, and blend live L2 Order-Book &amp; Funding data.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveAdvanced}
            disabled={savingAdv}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {savingAdv ? 'Saving...' : 'Save Exit & Macro Controls'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 text-xs">
          {/* Smart Exit */}
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3.5 space-y-2.5">
            <div className="font-semibold text-white">Multi-Tranche Smart Exit Manager</div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="block text-[10px] text-slate-400">TP1 Scale-Out (%)</span>
                <input
                  type="number"
                  min={10}
                  max={80}
                  step={5}
                  value={tp1ClosePct}
                  onChange={(e) => setTp1ClosePct(Number(e.target.value))}
                  className="mt-0.5 w-full rounded border border-[#232C3B] bg-[#11161E] px-2 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <span className="block text-[10px] text-slate-400">Chandelier ATR ×</span>
                <input
                  type="number"
                  min={1.2}
                  max={4.0}
                  step={0.1}
                  value={atrMult}
                  onChange={(e) => setAtrMult(Number(e.target.value))}
                  className="mt-0.5 w-full rounded border border-[#232C3B] bg-[#11161E] px-2 py-1.5 font-mono text-white"
                />
              </div>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400">Trailing Stop Algorithm</span>
              <select
                value={trailMode}
                onChange={(e) => setTrailMode(e.target.value)}
                className="mt-0.5 w-full rounded border border-[#232C3B] bg-[#11161E] px-2 py-1.5 text-white"
              >
                <option value="chandelier_atr">ATR Chandelier Exit (Recommended)</option>
                <option value="swing_structure">Swing Structure Trailing</option>
              </select>
            </div>
          </div>

          {/* Forward-Looking Economic Calendar Shield */}
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3.5 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-amber-400" /> Economic Calendar Shield
              </span>
              <input
                type="checkbox"
                checked={calEnabled}
                onChange={(e) => setCalEnabled(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <p className="text-[11px] text-slate-400">
              Pauses new entries around scheduled HIGH-impact US releases (FOMC, CPI, NFP, Core PCE).
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="block text-[10px] text-slate-400">Pre-Event (min)</span>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={calPre}
                  onChange={(e) => setCalPre(Number(e.target.value))}
                  className="mt-0.5 w-full rounded border border-[#232C3B] bg-[#11161E] px-2 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <span className="block text-[10px] text-slate-400">Post-Event (min)</span>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={calPost}
                  onChange={(e) => setCalPost(Number(e.target.value))}
                  className="mt-0.5 w-full rounded border border-[#232C3B] bg-[#11161E] px-2 py-1.5 font-mono text-white"
                />
              </div>
            </div>
          </div>

          {/* Market Microstructure & Evening Digest */}
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3.5 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-sky-400" /> L2 Order-Book &amp; Funding AI
              </span>
              <input
                type="checkbox"
                checked={microEnabled}
                onChange={(e) => setMicroEnabled(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer pt-1">
              <span className="font-semibold text-white">Two-Way Telegram Remote Bot</span>
              <input
                type="checkbox"
                checked={tgRemote}
                onChange={(e) => setTgRemote(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={digestEnabled}
                  onChange={(e) => setDigestEnabled(e.target.checked)}
                  className="accent-emerald-500"
                />
                Evening Scorecard Digest
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={digestHour}
                  onChange={(e) => setDigestHour(Number(e.target.value))}
                  className="w-14 rounded border border-[#232C3B] bg-[#11161E] px-1.5 py-1 font-mono text-white text-center"
                />
                <span className="text-[10px] text-slate-400">:00 ET</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* B. Simultaneous Multi-Broker Smart Routing + C. Two-Way Telegram Pocket Command Tester */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Simultaneous Multi-Broker Smart Routing */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <GitBranch className="h-4 w-4 text-sky-400" /> Simultaneous Multi-Broker Smart Routing
            </h3>
            <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={routingEnabled}
                onChange={(e) => setRoutingEnabled(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              Enable Smart Routing
            </label>
          </div>
          <p className="text-slate-400">
            Route each asset class automatically to its best connected broker while sharing one unified equity &amp; daily-loss kill switch.
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {[
              { key: 'crypto', label: 'Crypto (BTC, ETH, SOL)' },
              { key: 'gold_fx', label: 'Gold & Forex (XAU, EUR)' },
              { key: 'equities', label: 'Stocks & ETFs (SPY, GLD)' },
            ].map((item) => (
              <div key={item.key}>
                <label className="mb-1 block text-[10px] uppercase text-slate-400">{item.label}</label>
                <select
                  value={rules[item.key] || 'alpaca'}
                  onChange={(e) => setRules((prev) => ({ ...prev, [item.key]: e.target.value }))}
                  className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
                >
                  {BROKER_OPTIONS.map((b) => (
                    <option key={b.id} value={b.id}>{b.label}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {unified && (
            <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 text-[11px] text-slate-300 flex flex-wrap justify-between gap-2">
              <span>Connected Brokers ({unified.environment?.toUpperCase()}): <strong className="text-sky-300">{unified.connected_brokers_count}</strong></span>
              <span>Unified Equity: <strong className="font-mono text-emerald-300">{formatMoney(unified.total_equity)}</strong></span>
            </div>
          )}
          <button
            type="button"
            onClick={handleSaveRouting}
            disabled={savingRouting}
            className="w-full rounded-lg bg-sky-600 px-3 py-2 font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {savingRouting ? 'Saving Routing...' : 'Save Multi-Broker Smart Routing'}
          </button>
        </div>

        {/* Two-Way Telegram Pocket Commands Preview & Tester */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <SquareTerminal className="h-4 w-4 text-emerald-400" /> Two-Way Telegram Pocket Controller
            </h3>
            <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              OWNER CHAT-ID LOCKED
            </span>
          </div>
          <p className="text-slate-400">
            Once your Telegram Bot is saved above, text commands from your phone anytime. Test any command right now:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {['/status', '/pnl', '/positions', '/digest', '/help'].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runBotCommand(cmd)}
                disabled={botBusy}
                className="rounded-lg border border-[#2A3649] bg-[#0D1117] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-300 hover:border-emerald-500/50 hover:text-white"
              >
                {cmd}
              </button>
            ))}
          </div>
          {botReply && (
            <pre className="rounded-lg border border-[#232C3B] bg-[#0A0E14] p-3 font-mono text-[11px] text-slate-200 whitespace-pre-wrap max-h-40 overflow-y-auto">
              {botReply}
            </pre>
          )}
        </div>
      </div>

      {/* Phase 3: Adaptive Intelligence, Dynamic Kelly, Smart Maker Execution & Account Security Center */}
      <Phase3SettingsAndSecurityPanel
        settings={settings}
        onUpdate={async (updates) => {
          await api.updateSettings(updates);
          await onSettingsUpdated();
          onBanner({ type: 'ok', text: 'Phase 3 Intelligence & Execution settings saved.' });
        }}
      />
    </div>
  );
};
