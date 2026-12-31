import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Calendar,
  Coins,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Target,
  TrendingDown,
  TrendingUp,
  XCircle,
  Zap,
} from 'lucide-react';
import { api, formatMoney, formatSignedMoney, formatTime } from '../api/client';
import { ConfirmModal } from '../components/ConfirmModal';
import { GoldSelectorModal } from '../components/GoldSelectorModal';
import { InteractiveCandleChart } from '../components/InteractiveCandleChart';
import { QuickTradeModal } from '../components/QuickTradeModal';
import { useLiveStream } from '../hooks/useLiveStream';
import { AssetCard, DashboardSummary, NavTab } from '../types';

interface DashboardPageProps {
  summary: DashboardSummary | null;
  onRefresh: () => Promise<void>;
  onNavigate: (tab: NavTab, asset?: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ summary, onRefresh, onNavigate }) => {
  const liveStream = useLiveStream();
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [goldModalOpen, setGoldModalOpen] = useState(false);
  const [quickTradeOpen, setQuickTradeOpen] = useState(false);
  const [chartAsset, setChartAsset] = useState('BTC/USD');
  const [calendarExpanded, setCalendarExpanded] = useState(false);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [closeAllModalOpen, setCloseAllModalOpen] = useState(false);
  const [monitorExisting, setMonitorExisting] = useState(true);
  const [cancelPending, setCancelPending] = useState(true);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Configurable Daily Profit Target section state
  const [dpEditing, setDpEditing] = useState(false);
  const [dpEnabled, setDpEnabled] = useState(true);
  const [dpMode, setDpMode] = useState<'percent' | 'dollar'>('percent');
  const [dpPercent, setDpPercent] = useState(5.0);
  const [dpDollars, setDpDollars] = useState(100.0);
  const [dpAction, setDpAction] = useState<'pause_new_trades' | 'notify_only'>('pause_new_trades');
  const [dpSaving, setDpSaving] = useState(false);

  useEffect(() => {
    if (summary?.daily_profit && !dpEditing) {
      setDpEnabled(summary.daily_profit.enabled);
      setDpMode(summary.daily_profit.mode);
      setDpPercent(summary.daily_profit.target_percent);
      setDpDollars(summary.daily_profit.target_dollars);
      setDpAction(summary.daily_profit.action);
    }
  }, [summary?.daily_profit, dpEditing]);

  const handleSaveDailyProfit = async () => {
    setDpSaving(true);
    setBannerMsg(null);
    try {
      await api.updateDailyProfit({
        enabled: dpEnabled,
        mode: dpMode,
        target_percent: dpPercent,
        target_dollars: dpDollars,
        action: dpAction,
      });
      setDpEditing(false);
      await onRefresh();
      setBannerMsg({
        type: 'ok',
        text: dpEnabled
          ? `Daily Profit Target saved: ${dpMode === 'dollar' ? `$${dpDollars.toLocaleString()}` : `+${dpPercent}%`} (${
              dpAction === 'pause_new_trades' ? 'Locks profits & pauses new trades when hit' : 'Alerts when hit & keeps trading'
            }).`
          : 'Daily Profit Target disabled.',
      });
    } catch (e: any) {
      setBannerMsg({ type: 'err', text: e.message || 'Failed to save daily profit target.' });
    } finally {
      setDpSaving(false);
    }
  };

  if (!summary) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        Loading live AI trading dashboard...
      </div>
    );
  }

  const { account, assets, news_overview, open_positions, recent_trades } = summary;

  const handlePauseResume = async () => {
    setBusyAction('pause');
    setBannerMsg(null);
    try {
      if (summary.trading_paused || summary.emergency_stop) {
        await api.resumeTrading();
        setBannerMsg({ type: 'ok', text: 'AI trading engine resumed.' });
      } else {
        await api.pauseTrading();
        setBannerMsg({ type: 'ok', text: 'Trading paused. Market & position monitoring continue.' });
      }
      await onRefresh();
    } catch (e: any) {
      setBannerMsg({ type: 'err', text: e.message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleEmergencyStop = async () => {
    setBusyAction('emergency');
    try {
      await api.emergencyStop(monitorExisting, cancelPending);
      setEmergencyModalOpen(false);
      setBannerMsg({ type: 'err', text: 'EMERGENCY STOP activated. New entries halted immediately.' });
      await onRefresh();
    } catch (e: any) {
      setBannerMsg({ type: 'err', text: e.message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCloseAll = async () => {
    setBusyAction('close_all');
    try {
      const res = await api.closeAllPositions();
      setCloseAllModalOpen(false);
      setBannerMsg({ type: 'ok', text: `Closed ${res.closed_count} open position(s).` });
      await onRefresh();
    } catch (e: any) {
      setBannerMsg({ type: 'err', text: e.message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunCycle = async () => {
    setBusyAction('analyze');
    setBannerMsg(null);
    try {
      await api.runAnalysis(undefined, false);
      await onRefresh();
      setBannerMsg({ type: 'ok', text: 'Fresh multi-timeframe AI analysis cycle completed.' });
    } catch (e: any) {
      setBannerMsg({ type: 'err', text: e.message });
    } finally {
      setBusyAction(null);
    }
  };

  const renderAssetCard = (card: AssetCard, kind: 'btc' | 'gold' | 'watch') => {
    const liveTick = card.symbol ? liveStream.quotes[card.symbol] : undefined;
    const displayPrice = liveTick?.price ?? card.price;
    const displayChange = liveTick?.change_24h_pct ?? card.change_24h_pct;
    if (kind === 'gold' && !card.selected) {
      return (
        <div className="flex flex-col justify-between rounded-xl border border-dashed border-amber-500/40 bg-[#11161E] p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-amber-400" />
                <span className="text-sm font-bold tracking-wide text-white">GOLD INSTRUMENT</span>
              </div>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                USER SELECTION REQUIRED
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-300">
              No Gold instrument is assumed automatically. Select your preferred Alpaca-supported Gold ETF (such as{' '}
              <span className="font-mono text-amber-300">GLD</span>, <span className="font-mono text-amber-300">IAU</span>, or{' '}
              <span className="font-mono text-amber-300">GLDM</span>) to activate live multi-timeframe AI analysis and macro tracking.
            </p>
          </div>
          <div className="mt-5">
            <button
              onClick={() => setGoldModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              <Coins className="h-4 w-4" />
              Select Alpaca Gold Instrument
            </button>
          </div>
        </div>
      );
    }

    const trendColor =
      card.trend === 'BULLISH'
        ? 'text-emerald-400'
        : card.trend === 'BEARISH'
        ? 'text-red-400'
        : 'text-slate-300';

    const confColor =
      card.confidence >= 80
        ? 'bg-emerald-500'
        : card.confidence >= 70
        ? 'bg-sky-400'
        : card.confidence >= 60
        ? 'bg-amber-400'
        : 'bg-slate-600';

    const posBadge =
      card.position === 'LONG'
        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
        : card.position === 'SHORT'
        ? 'border-red-500/40 bg-red-500/15 text-red-400'
        : 'border-[#232C3B] bg-[#171E29] text-slate-400';

    return (
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 flex flex-col justify-between">
        <div>
          {/* Card Header */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-base font-bold text-white">{card.symbol}</span>
                <span className="rounded bg-[#171E29] px-2 py-0.5 text-[10px] font-medium text-slate-400">
                  {card.market_status}
                </span>
                {kind === 'gold' && (
                  <button
                    onClick={() => setGoldModalOpen(true)}
                    className="text-[11px] text-amber-400 hover:underline"
                  >
                    Change
                  </button>
                )}
              </div>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className="font-mono text-2xl font-bold text-white tabular-nums">
                  {formatMoney(displayPrice, (displayPrice || 0) < 10 ? 4 : 2)}
                </span>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    displayChange >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {displayChange >= 0 ? '+' : ''}
                  {displayChange.toFixed(2)}%
                </span>
                {liveTick && (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-400">
                    WS LIVE
                  </span>
                )}
              </div>
            </div>

            <div className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${posBadge}`}>
              POS: {card.position}
            </div>
          </div>

          {/* Key 5-Second Signals */}
          <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-lg border border-[#1E2634] bg-[#0D1117] p-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                Best TF ({(card.best_timeframe || '1h').toUpperCase()})
              </div>
              <div className={`mt-0.5 flex items-center gap-1 text-xs font-bold ${trendColor}`}>
                {card.trend === 'BULLISH' && <TrendingUp className="h-3.5 w-3.5" />}
                {card.trend === 'BEARISH' && <TrendingDown className="h-3.5 w-3.5" />}
                {card.trend}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Regime</div>
              <div className="mt-0.5 truncate text-xs font-semibold text-slate-200" title={card.market_regime}>
                {card.market_regime}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">AI Decision</div>
              <div
                className={`mt-0.5 text-xs font-bold ${
                  card.decision === 'LONG'
                    ? 'text-emerald-400'
                    : card.decision === 'SHORT'
                    ? 'text-red-400'
                    : 'text-slate-400'
                }`}
              >
                {card.decision.replace('_', ' ')}
              </div>
            </div>
          </div>

          {/* All-Timeframe Best-Trade Scanner (1m, 5m, 15m, 30m, 1h, 4h, 1d) */}
          {card.timeframe_rankings && card.timeframe_rankings.length > 0 && (
            <div className="mt-3 rounded-lg border border-[#1E2634] bg-[#0B0F15] p-2.5">
              <div className="flex items-center justify-between text-[10px] mb-1.5">
                <span className="uppercase tracking-wider font-semibold text-slate-400">
                  All-Timeframe Scanner (Auto-Picks Best)
                </span>
                <span className="rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 font-mono font-bold text-amber-300">
                  ★ BEST TF: {(card.best_timeframe || '1h').toUpperCase()}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {card.timeframe_rankings.map((tf) => {
                  const isBuy = tf.best_side === 'LONG';
                  const sideLabel = tf.direction === 'LONG' ? 'BUY' : tf.direction === 'SHORT' ? 'SELL' : isBuy ? 'B' : 'S';
                  return (
                    <div
                      key={tf.timeframe}
                      title={`${tf.timeframe.toUpperCase()} — Trend: ${tf.trend} | BUY ${tf.buy_score}% vs SELL ${tf.sell_score}% | Score ${tf.trade_score}% | R:R 1:${tf.risk_reward}`}
                      className={`rounded px-1 py-1 text-center font-mono transition ${
                        tf.is_best
                          ? 'border border-amber-400/70 bg-amber-500/15 ring-1 ring-amber-400/30'
                          : 'border border-[#1E2634] bg-[#11161E]'
                      }`}
                    >
                      <div className={`text-[9px] font-bold uppercase ${tf.is_best ? 'text-amber-300' : 'text-slate-400'}`}>
                        {tf.timeframe}
                      </div>
                      <div
                        className={`text-[10px] font-bold leading-tight ${
                          tf.direction === 'LONG'
                            ? 'text-emerald-400'
                            : tf.direction === 'SHORT'
                            ? 'text-red-400'
                            : isBuy
                            ? 'text-emerald-400/70'
                            : 'text-red-400/70'
                        }`}
                      >
                        {sideLabel}
                      </div>
                      <div className="text-[9px] text-slate-300 tabular-nums">{tf.trade_score}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bidirectional BUY vs SELL Pressure + Confidence Meter */}
          <div className="mt-4 space-y-2.5">
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-mono font-semibold text-emerald-400">
                  BUY EDGE: {card.buy_score ?? 0}%
                </span>
                <span className="text-[10px] uppercase tracking-wider text-slate-500">
                  {card.entry_quality ? card.entry_quality.replace('_', ' ') : 'BIDIRECTIONAL AI'}
                </span>
                <span className="font-mono font-semibold text-red-400">
                  SELL EDGE: {card.sell_score ?? 0}%
                </span>
              </div>
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#1B2330]">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{
                    width: `${Math.round(
                      ((card.buy_score ?? 50) / Math.max((card.buy_score ?? 50) + (card.sell_score ?? 50), 1)) * 100
                    )}%`,
                  }}
                />
                <div className="h-full flex-1 bg-red-500/80 transition-all" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-400">
                  AI Confidence Score <span className="text-[11px] text-slate-500">({card.confidence_tier.replace(/_/g, ' ')})</span>
                </span>
                <span className="font-mono font-bold text-white tabular-nums">{card.confidence} / 100</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#1B2330]">
                <div className={`h-full rounded-full transition-all ${confColor}`} style={{ width: `${card.confidence}%` }} />
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-400 line-clamp-2">{card.reason}</p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#1D2532] pt-3">
          <span className="text-[11px] text-slate-500">News Risk: {card.news_risk}/100</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate('markets', card.symbol)}
              className="text-xs font-medium text-slate-300 hover:text-white"
            >
              Chart
            </button>
            <button
              onClick={() => onNavigate('analysis', card.symbol)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Inspect AI <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {bannerMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between ${
            bannerMsg.type === 'err'
              ? 'border-red-500/40 bg-red-500/10 text-red-300'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          <span>{bannerMsg.text}</span>
          <button onClick={() => setBannerMsg(null)} className="text-slate-400 hover:text-white">
            ✕
          </button>
        </div>
      )}

      {/* Main Control Strip (Section 15 & Section 21) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              <span>24/7 Autonomous AI Trading System</span>
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
                ZERO-MAINTENANCE
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-white">
              <span>{account.source}</span>
              <span className="text-slate-600">•</span>
              <span className="text-xs font-normal text-slate-400">
                Auto-Execute: <strong className="text-emerald-400">ALWAYS ON</strong>
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs font-normal text-slate-400">
                Scanning: <strong className="text-sky-300">Every {summary.scheduler.scan_interval_seconds ?? 60}s</strong>
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs font-normal text-slate-400">
                News Feeds:{' '}
                <strong className="text-emerald-300">
                  {news_overview.sources_active ?? summary.scheduler.news_sources_active ?? 8} Live Sources
                </strong>
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs font-normal text-slate-400">
                Hourly Target: <strong className="text-emerald-400">≥1 Trade / Hr</strong>
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs font-normal text-slate-400">
                Cooldown:{' '}
                <strong className={summary.cooldown?.active ? 'text-amber-300' : 'text-emerald-400'}>
                  {summary.cooldown?.active
                    ? `${summary.cooldown.remaining_minutes}m Left`
                    : `${summary.cooldown?.minutes ?? 60}m Ready`}
                </strong>
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs font-normal text-slate-400">
                Stream:{' '}
                <strong className={liveStream.connected ? 'text-emerald-400' : 'text-slate-400'}>
                  {liveStream.connected ? 'WS Live' : 'HTTP Sync'}
                </strong>
              </span>
              {summary.session_info && (
                <>
                  <span className="text-slate-600">•</span>
                  <span className="text-xs font-normal text-slate-400" title={summary.session_info.reason}>
                    Session:{' '}
                    <strong className={summary.session_info.allowed ? 'text-sky-300' : 'text-amber-300'}>
                      {summary.session_info.label}
                    </strong>
                  </span>
                </>
              )}
              <span className="text-slate-600">•</span>
              <span className="text-xs font-normal text-slate-400">
                Brackets:{' '}
                <strong className="text-emerald-300">
                  {summary.native_broker_brackets_enabled !== false ? 'Broker OCO ON' : 'App Guard'}
                </strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setQuickTradeOpen(true)}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/60 bg-emerald-600/20 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-600/30 disabled:opacity-50"
          >
            <Zap className="h-3.5 w-3.5" /> Quick Trade
          </button>

          <button
            onClick={handleRunCycle}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-[#1E2736] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busyAction === 'analyze' ? 'animate-spin' : ''}`} />
            Run Analysis Now
          </button>

          <button
            onClick={handlePauseResume}
            disabled={busyAction !== null}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
              summary.trading_paused || summary.emergency_stop
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
            }`}
          >
            {summary.trading_paused || summary.emergency_stop ? (
              <>
                <PlayCircle className="h-4 w-4" /> RESUME TRADING
              </>
            ) : (
              <>
                <PauseCircle className="h-4 w-4" /> PAUSE TRADING
              </>
            )}
          </button>

          <button
            onClick={() => setEmergencyModalOpen(true)}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/60 bg-red-600/20 px-3.5 py-2 text-xs font-bold text-red-400 hover:bg-red-600/30 disabled:opacity-50"
          >
            <AlertOctagon className="h-4 w-4" /> EMERGENCY STOP
          </button>

          <button
            onClick={() => setCloseAllModalOpen(true)}
            disabled={busyAction !== null || open_positions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-2 text-xs font-semibold text-slate-300 hover:border-red-500/50 hover:text-red-300 disabled:opacity-40"
          >
            <XCircle className="h-3.5 w-3.5" /> CLOSE ALL ({open_positions.length})
          </button>
        </div>
      </div>

      {/* Phase 3 Cross-Asset Macro Radar (DXY, US10Y, QQQ, SPY) & Bayesian Kelly Telemetry */}
      {summary.cross_asset_macro?.available && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-500/25 bg-[#11161E] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-indigo-300">Cross-Asset Macro:</span>
            {(['DXY', 'US10Y', 'QQQ', 'SPY'] as const).map((k) => {
              const b = summary.cross_asset_macro?.benchmarks?.[k];
              if (!b?.available) return null;
              const chg = Number(b.day_change_pct || 0);
              return (
                <span key={k} className="font-mono text-[11px] text-slate-300">
                  <strong className="text-white">{k}</strong> {b.price}{' '}
                  <span className={chg >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                    ({chg >= 0 ? '+' : ''}
                    {chg.toFixed(2)}%)
                  </span>
                </span>
              );
            })}
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-indigo-300">
              {String(summary.cross_asset_macro.macro_regime || 'NEUTRAL').replace(/_/g, ' ')}
            </span>
            {summary.adaptive_calibration?.kelly && (
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                Kelly {summary.adaptive_calibration.kelly.kelly_size_multiplier}x
              </span>
            )}
          </div>
        </div>
      )}

      {/* Forward-Looking Economic Calendar & Pre-Event Macro Blackout Shield */}
      {summary.economic_calendar && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs space-y-2 ${
            summary.economic_calendar.blackout_active
              ? 'border-red-500/50 bg-red-950/30 text-red-200'
              : 'border-[#232C3B] bg-[#11161E] text-slate-300'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className={`h-4 w-4 shrink-0 ${summary.economic_calendar.blackout_active ? 'text-red-400' : 'text-amber-400'}`} />
              <span>
                <strong className={summary.economic_calendar.blackout_active ? 'text-red-300' : 'text-white'}>
                  Macro Calendar Shield ({summary.economic_calendar.enabled ? `${summary.economic_calendar.pre_minutes}m Pre / ${summary.economic_calendar.post_minutes}m Post` : 'Monitor Only'}):
                </strong>{' '}
                {summary.economic_calendar.reason}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCalendarExpanded((v) => !v)}
              className="rounded border border-[#2A3649] bg-[#0D1117] px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:text-white"
            >
              {calendarExpanded ? 'Hide Schedule' : `Upcoming (${(summary.economic_calendar.upcoming_events || []).length})`}
            </button>
          </div>

          {calendarExpanded && (
            <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[#1E2634] sm:grid-cols-2 lg:grid-cols-4">
              {(summary.economic_calendar.upcoming_events || []).slice(0, 8).map((ev: any) => (
                <div key={ev.id} className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        ev.impact === 'HIGH' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {ev.impact} USD
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">{ev.time_et}</span>
                  </div>
                  <div className="mt-1 font-semibold text-slate-200 truncate" title={ev.title}>{ev.title}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Interactive Multi-Timeframe Candlestick Chart + Live AI Overlays + Market Microstructure */}
      <InteractiveCandleChart
        asset={chartAsset}
        availableAssets={[
          assets.btc.symbol || 'BTC/USD',
          ...(assets.gold.symbol ? [assets.gold.symbol] : []),
          ...(summary.watchlist_cards || []).map((w) => w.symbol).filter(Boolean),
        ]}
        onChangeAsset={setChartAsset}
        initialTimeframe={assets.btc.best_timeframe || '1h'}
      />

      {/* Unified Multi-Broker Portfolio Aggregator Banner (when multiple brokers connected or Smart Routing ON) */}
      {summary.unified_portfolio && (summary.unified_portfolio.connected_brokers_count > 1 || summary.unified_portfolio.smart_routing_enabled) && (
        <div className="rounded-xl border border-sky-500/35 bg-sky-500/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-sky-300">
              Unified Multi-Broker Portfolio ({summary.unified_portfolio.connected_brokers_count} Connected):
            </span>{' '}
            <span className="font-mono font-bold text-white">
              Total Equity {formatMoney(summary.unified_portfolio.total_equity)}
            </span>{' '}
            • Buying Power {formatMoney(summary.unified_portfolio.total_buying_power)} • Open Positions:{' '}
            {summary.unified_portfolio.total_open_positions}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {summary.unified_portfolio.smart_routing_enabled && (
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                SMART ROUTING ON
              </span>
            )}
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-sky-400 hover:underline"
            >
              Configure Routing →
            </button>
          </div>
        </div>
      )}

      {/* Primary Asset Cards: BTC/USD + Gold */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {renderAssetCard(assets.btc, 'btc')}
        {renderAssetCard(assets.gold, 'gold')}
      </div>

      {/* Custom Multi-Asset Watchlist Cards (when configured in Settings) */}
      {(summary.watchlist_cards || []).length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Custom Multi-Asset Watchlist ({summary.watchlist_cards!.length}) — Correlation Guard Active
            </span>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-xs text-sky-400 hover:underline"
            >
              Manage Watchlist →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {summary.watchlist_cards!.map((wc) => (
              <React.Fragment key={wc.symbol}>{renderAssetCard(wc, 'watch')}</React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Account, Risk & System Telemetry (4 crisp cards) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Account Equity</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums">
            {formatMoney(account.equity)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <span>Buying Power</span>
            <span className="font-mono text-slate-200 tabular-nums">{formatMoney(account.buying_power)}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>Active Broker</span>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`font-medium hover:underline ${account.connected ? 'text-emerald-400' : 'text-sky-300'}`}
              title="Click to connect or change broker"
            >
              {summary.active_broker_name || 'Alpaca Markets'} {account.connected ? '✓' : '(Switch)'}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Today&apos;s P/L</div>
          <div
            className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
              account.daily_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {formatSignedMoney(account.daily_pnl)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <span>Daily Return</span>
            <span
              className={`font-mono font-semibold ${
                account.daily_pnl_pct >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {account.daily_pnl_pct >= 0 ? '+' : ''}
              {account.daily_pnl_pct.toFixed(2)}%
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>Unrealized P/L</span>
            <span
              className={`font-mono ${
                account.unrealized_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatSignedMoney(account.unrealized_pnl)}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Risk & Allocation</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              {account.daily_loss_used_pct.toFixed(1)}%
            </span>
            <span className="text-xs text-slate-400">/ {account.max_daily_loss_pct}% daily limit</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <span>Trade Spend Size</span>
            <span className="font-mono font-semibold text-sky-400">
              {account.position_sizing_mode === 'capital_allocation'
                ? `${account.trade_spend_percent}% per trade`
                : 'Risk-Based Mode'}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>Open Stop Risk / Exposure</span>
            <span className="font-mono text-slate-200">
              {account.risk_used_pct.toFixed(2)}% / {account.exposure_pct.toFixed(0)}%
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">System & News Risk</span>
            {news_overview.in_blackout ? (
              <ShieldAlert className="h-4 w-4 text-red-400" />
            ) : (
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
            )}
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span
              className={`font-mono text-2xl font-bold tabular-nums ${
                news_overview.news_risk_score >= 70
                  ? 'text-red-400'
                  : news_overview.news_risk_score >= 45
                  ? 'text-amber-300'
                  : 'text-emerald-400'
              }`}
            >
              {news_overview.news_risk_score}
            </span>
            <span className="text-xs text-slate-400">/ 100 News Risk</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <span>Live News Sources</span>
            <span className="font-mono text-emerald-400 font-medium">
              {news_overview.sources_active ?? 8} FEEDS ({news_overview.total_headlines_scanned ?? 0} headlines)
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>Macro Bias / Cycles</span>
            <span className="font-mono text-slate-200">
              {news_overview.macro_bias} • #{summary.scheduler.cycles_completed}
            </span>
          </div>
        </div>
      </div>

      {/* Configurable Daily Profit Target & Live Progress Section */}
      {(() => {
        const dp = summary.daily_profit;
        const targetDollars = dp?.effective_target_dollars ?? 100;
        const targetPct = dp?.effective_target_pct ?? 5.0;
        const dailyPnl = dp?.daily_pnl ?? account.daily_pnl;
        const dailyPnlPct = dp?.daily_pnl_pct ?? account.daily_pnl_pct;
        const realizedPnl = dp?.realized_pnl ?? 0;
        const unrealizedPnl = dp?.unrealized_pnl ?? account.unrealized_pnl;
        const progress = Math.min(100, Math.max(0, dp?.progress_pct ?? 0));
        const reached = !!dp?.reached;
        const locked = !!dp?.locked;
        const enabled = dp ? dp.enabled : true;

        return (
          <div
            className={`rounded-xl border p-4 space-y-3.5 ${
              reached
                ? 'border-emerald-500/50 bg-emerald-950/20'
                : 'border-[#232C3B] bg-[#11161E]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                  <Target className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-white">Daily Profit Target</h2>
                    {locked ? (
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                        TARGET HIT — PROFITS LOCKED ✓
                      </span>
                    ) : reached ? (
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                        TARGET HIT ✓ (KEEP TRADING)
                      </span>
                    ) : enabled ? (
                      <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                        ACTIVE GOAL: {dp?.mode === 'dollar' ? `+$${Number(dp.target_dollars).toLocaleString()}` : `+${dp?.target_percent ?? 5}%`}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                        DISABLED
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Configure your exact daily profit goal (% of equity or $ dollar target) and choose whether to auto-lock profits when reached.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDpEditing((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
              >
                <Sliders className="h-3.5 w-3.5" />
                {dpEditing ? 'Close Config' : 'Configure Daily Profit'}
              </button>
            </div>

            {/* Live Progress Bar & Daily Profit Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-lg border border-[#1E2634] bg-[#0D1117] p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Today&apos;s Total Profit</div>
                <div className={`mt-0.5 font-mono text-base font-bold tabular-nums ${dailyPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {formatSignedMoney(dailyPnl)}{' '}
                  <span className="text-xs font-medium">({dailyPnlPct >= 0 ? '+' : ''}{dailyPnlPct.toFixed(2)}%)</span>
                </div>
              </div>
              <div className="rounded-lg border border-[#1E2634] bg-[#0D1117] p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Configured Daily Goal</div>
                <div className="mt-0.5 font-mono text-base font-bold text-white tabular-nums">
                  +{formatMoney(targetDollars)}{' '}
                  <span className="text-xs font-normal text-emerald-400">(+{targetPct.toFixed(1)}%)</span>
                </div>
              </div>
              <div className="rounded-lg border border-[#1E2634] bg-[#0D1117] p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Realized / Unrealized</div>
                <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-200">
                  <span className={realizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>{formatSignedMoney(realizedPnl)}</span>
                  <span className="text-slate-600 mx-1">/</span>
                  <span className={unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>{formatSignedMoney(unrealizedPnl)}</span>
                </div>
              </div>
              <div className="rounded-lg border border-[#1E2634] bg-[#0D1117] p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Remaining To Goal</div>
                <div className="mt-0.5 font-mono text-base font-bold text-sky-300 tabular-nums">
                  {reached ? 'GOAL MET ✓' : formatMoney(dp?.remaining_dollars ?? Math.max(0, targetDollars - dailyPnl))}
                </div>
              </div>
            </div>

            {enabled && (
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-400">
                    Progress Toward Daily Profit Target ({dp?.action === 'pause_new_trades' ? 'Auto-locks profits when hit' : 'Notifies & keeps trading'})
                  </span>
                  <span className="font-mono font-bold text-emerald-400 tabular-nums">
                    {(dp?.progress_pct ?? 0).toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#1B2330]">
                  <div
                    className={`h-full rounded-full transition-all ${reached ? 'bg-emerald-400' : 'bg-emerald-500'}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Inline Daily Profit Configuration Panel */}
            {dpEditing && (
              <div className="rounded-lg border border-emerald-500/35 bg-[#0B0F15] p-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end text-xs">
                <label className="flex items-center gap-2 rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dpEnabled}
                    onChange={(e) => setDpEnabled(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-500"
                  />
                  <span className="font-semibold text-white">Enable Daily Target</span>
                </label>

                <div>
                  <label className="mb-1 block text-slate-400">Target Type</label>
                  <select
                    value={dpMode}
                    onChange={(e) => setDpMode(e.target.value as 'percent' | 'dollar')}
                    className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
                  >
                    <option value="percent">% of Account Equity</option>
                    <option value="dollar">$ Dollar Amount</option>
                  </select>
                </div>

                {dpMode === 'percent' ? (
                  <div>
                    <label className="mb-1 block text-emerald-300 font-medium">Daily Profit Goal (%)</label>
                    <input
                      type="number"
                      min={0.1}
                      max={500}
                      step={0.5}
                      value={dpPercent}
                      onChange={(e) => setDpPercent(Number(e.target.value))}
                      className="w-full rounded-lg border border-emerald-500/40 bg-[#0D1117] px-2.5 py-2 font-mono text-white"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-emerald-300 font-medium">Daily Profit Goal ($)</label>
                    <input
                      type="number"
                      min={1}
                      max={10000000}
                      step={10}
                      value={dpDollars}
                      onChange={(e) => setDpDollars(Number(e.target.value))}
                      className="w-full rounded-lg border border-emerald-500/40 bg-[#0D1117] px-2.5 py-2 font-mono text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-slate-400">When Target Is Reached</label>
                  <select
                    value={dpAction}
                    onChange={(e) => setDpAction(e.target.value as 'pause_new_trades' | 'notify_only')}
                    className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
                  >
                    <option value="pause_new_trades">Lock Profits (Pause New Trades Today)</option>
                    <option value="notify_only">Alert Only (Keep Trading)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSaveDailyProfit}
                  disabled={dpSaving}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {dpSaving ? 'Saving...' : 'Save Daily Target'}
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {/* Live Multi-Source News Intelligence Strip */}
      {news_overview.top_headlines && news_overview.top_headlines.length > 0 && (
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Live News & Macro Feed ({news_overview.sources_active} Active Sources: {(news_overview.sources_list || []).slice(0, 5).join(', ')}
                {(news_overview.sources_list || []).length > 5 ? ` +${(news_overview.sources_list || []).length - 5} more` : ''})
              </h2>
            </div>
            <button
              onClick={() => onNavigate('markets', 'BTC/USD')}
              className="text-xs font-medium text-emerald-400 hover:underline"
            >
              Full News & Macro →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {news_overview.top_headlines.slice(0, 4).map((hl, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-2 rounded-lg border border-[#1E2634] bg-[#0D1117] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="line-clamp-1 font-medium text-slate-200">{hl.title}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {hl.source} • Impact: {hl.impact}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    hl.sentiment === 'BULLISH'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : hl.sentiment === 'BEARISH'
                      ? 'bg-red-500/15 text-red-400'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {hl.sentiment}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Split: Current Open Positions + Recent Trades */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Current Positions */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Current Open Positions</h2>
            <button
              onClick={() => onNavigate('positions')}
              className="text-xs font-medium text-emerald-400 hover:underline"
            >
              Manage Positions →
            </button>
          </div>
          {open_positions.length === 0 ? (
            <div className="rounded-lg border border-[#1D2532] bg-[#0D1117] p-6 text-center text-xs text-slate-400">
              No open positions. The AI only enters when confidence ≥ threshold, R:R ≥ 1:2, and all 17 risk checks pass.
            </div>
          ) : (
            <div className="space-y-2.5">
              {open_positions.map((pos) => (
                <div
                  key={pos.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#232C3B] bg-[#0D1117] p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">{pos.asset}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          pos.direction === 'LONG' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                        }`}
                      >
                        {pos.direction}
                      </span>
                      <span className="text-slate-500">Conf {pos.confidence}%</span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-400">
                      Entry {formatMoney(pos.entry_price)} • SL {formatMoney(pos.stop_loss)} • TP2 {formatMoney(pos.take_profit_2)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`font-mono text-sm font-bold ${
                        pos.unrealized_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {formatSignedMoney(pos.unrealized_pnl)}
                    </div>
                    <div className="text-[11px] text-slate-500">{formatMoney(pos.notional_value)} notional</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Trades */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Recent Closed Trades</h2>
            <button
              onClick={() => onNavigate('trades')}
              className="text-xs font-medium text-emerald-400 hover:underline"
            >
              Full Trade History →
            </button>
          </div>
          {recent_trades.length === 0 ? (
            <div className="rounded-lg border border-[#1D2532] bg-[#0D1117] p-6 text-center text-xs text-slate-400">
              No closed {summary.mode.toLowerCase()} trades recorded yet. Inspect live setups under AI Analysis or run a
              historical Backtest.
            </div>
          ) : (
            <div className="divide-y divide-[#1D2532] rounded-lg border border-[#1D2532] bg-[#0D1117]">
              {recent_trades.slice(0, 5).map((t) => (
                <div key={t.id} className="flex items-center justify-between p-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">{t.asset}</span>
                      <span className={t.direction === 'LONG' ? 'text-emerald-400' : 'text-red-400'}>
                        {t.direction}
                      </span>
                      <span className="text-slate-500">{formatTime(t.closed_at)}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {t.strategy.replace(/_/g, ' ')} • {t.confidence}% conf
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className={`font-bold ${t.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {formatSignedMoney(t.pnl)}
                    </div>
                    <div className="text-[11px] text-slate-400">{t.r_multiple >= 0 ? '+' : ''}{t.r_multiple}R</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hybrid Manual Quick-Trade Modal (Auto-Risk Guarded) */}
      <QuickTradeModal
        open={quickTradeOpen}
        defaultAsset={chartAsset}
        availableAssets={[
          assets.btc.symbol || 'BTC/USD',
          ...(assets.gold.symbol ? [assets.gold.symbol] : ['GLD']),
          ...(summary.watchlist_cards || []).map((w) => w.symbol).filter(Boolean),
        ]}
        onClose={() => setQuickTradeOpen(false)}
        onExecuted={async () => {
          await onRefresh();
        }}
      />

      {/* Gold Instrument Picker Modal */}
      <GoldSelectorModal
        open={goldModalOpen}
        currentSymbol={assets.gold.symbol || ''}
        onClose={() => setGoldModalOpen(false)}
        onSelected={async (sym) => {
          setBannerMsg({ type: 'ok', text: `Gold instrument set to ${sym} and verified live.` });
          await onRefresh();
        }}
      />

      {/* Emergency Stop Confirmation Modal */}
      <ConfirmModal
        open={emergencyModalOpen}
        title="Confirm EMERGENCY STOP"
        description="This immediately halts all new automated trade entries, turns off automatic execution, and can cancel any pending orders."
        confirmLabel="ACTIVATE EMERGENCY STOP"
        danger
        loading={busyAction === 'emergency'}
        onCancel={() => setEmergencyModalOpen(false)}
        onConfirm={handleEmergencyStop}
      >
        <div className="space-y-2.5 rounded-lg border border-[#232C3B] bg-[#0D1117] p-3 text-xs text-slate-300">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={cancelPending}
              onChange={(e) => setCancelPending(e.target.checked)}
              className="rounded border-slate-600 bg-[#11161E] text-red-500"
            />
            Cancel all pending open broker orders where appropriate
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={monitorExisting}
              onChange={(e) => setMonitorExisting(e.target.checked)}
              className="rounded border-slate-600 bg-[#11161E] text-emerald-500"
            />
            Continue monitoring stop-loss protection on existing open positions
          </label>
        </div>
      </ConfirmModal>

      {/* Close All Positions Confirmation Modal */}
      <ConfirmModal
        open={closeAllModalOpen}
        title="Confirm CLOSE ALL POSITIONS"
        description={`You are about to immediately close all ${open_positions.length} open ${summary.mode} position(s) at current market prices. This cannot be undone.`}
        confirmLabel="CLOSE ALL POSITIONS"
        danger
        loading={busyAction === 'close_all'}
        onCancel={() => setCloseAllModalOpen(false)}
        onConfirm={handleCloseAll}
      />
    </div>
  );
};
