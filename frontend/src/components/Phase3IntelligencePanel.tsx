import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Brain,
  Compass,
  Cpu,
  Gauge,
  Globe2,
  HeartPulse,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { api } from '../api/client';

interface Phase3IntelligencePanelProps {
  asset: string;
}

export const Phase3IntelligencePanel: React.FC<Phase3IntelligencePanelProps> = ({ asset }) => {
  const [tf, setTf] = useState('1h');
  const [dir, setDir] = useState<'LONG' | 'SHORT'>('LONG');
  const [intel, setIntel] = useState<any>(null);
  const [calib, setCalib] = useState<any>(null);
  const [watchdog, setWatchdog] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, cRes, wRes] = await Promise.all([
        api.metaModelIntelligence(asset, tf, dir),
        api.adaptiveCalibration('ALL'),
        api.watchdogStatus(),
      ]);
      setIntel(mRes);
      setCalib(cRes);
      setWatchdog(wRes);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [asset, tf, dir]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const meta = intel?.meta_model;
  const vp = intel?.vwap_volume_profile;
  const sw = intel?.liquidity_sweep;
  const pb = intel?.regime_playbook;
  const macro = intel?.cross_asset_macro;
  const benchmarks = macro?.benchmarks || {};

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="rounded-xl border border-indigo-500/30 bg-[#11161E] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              Institutional Intelligence Engine — {asset}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Walk-Forward ML Meta-Labeling, Cross-Asset Macro (DXY/US10Y/QQQ/SPY), Session VWAP &amp; Volume Profile POC, Liquidity Sweep Detection, Regime Playbooks &amp; Bayesian Calibration.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={tf}
              onChange={(e) => setTf(e.target.value)}
              className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-1.5 text-xs text-white"
            >
              {['5m', '15m', '30m', '1h', '4h', '1d'].map((t) => (
                <option key={t} value={t}>
                  {t.toUpperCase()}
                </option>
              ))}
            </select>
            <div className="flex rounded-lg border border-[#232C3B] bg-[#0D1117] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setDir('LONG')}
                className={`rounded px-2.5 py-1 font-semibold ${dir === 'LONG' ? 'bg-emerald-600/30 text-emerald-300' : 'text-slate-400'}`}
              >
                LONG
              </button>
              <button
                type="button"
                onClick={() => setDir('SHORT')}
                className={`rounded px-2.5 py-1 font-semibold ${dir === 'SHORT' ? 'bg-red-600/30 text-red-300' : 'text-slate-400'}`}
              >
                SHORT
              </button>
            </div>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/40 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Top 3 Intelligence Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 1. Walk-Forward ML Meta-Labeling Classifier */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-300">
              <Cpu className="h-4 w-4" /> Walk-Forward ML Meta-Model
            </span>
            {meta?.available && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  meta.passed
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                {meta.passed ? 'FILTER PASSED' : 'BELOW HURDLE'}
              </span>
            )}
          </div>
          {meta?.available ? (
            <>
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-2xl font-bold font-mono text-white">{meta.probability_pct}%</div>
                  <div className="text-[11px] text-slate-400">Calibrated P(TP before SL)</div>
                </div>
                <div className="text-right text-xs">
                  <div className="text-slate-300 font-mono">OOS Acc: {meta.oos_accuracy_pct}%</div>
                  <div className="text-slate-500 font-mono">Brier: {meta.brier_score} · n={meta.sample_size}</div>
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#0D1117]">
                <div
                  className={`h-full transition-all ${meta.passed ? 'bg-emerald-500' : 'bg-amber-500'}`}
                  style={{ width: `${Math.min(100, Math.max(5, meta.probability_pct))}%` }}
                />
              </div>
              <div className="space-y-1">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Top Model Drivers</div>
                {(meta.top_drivers || []).map((d: any) => (
                  <div key={d.feature} className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300">{d.feature.replace(/_/g, ' ')}</span>
                    <span className={`font-mono ${d.impact >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {d.impact >= 0 ? '+' : ''}
                      {d.impact}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400">{meta?.summary || 'Loading walk-forward classifier...'}</p>
          )}
        </div>

        {/* 2. Active Regime Playbook & Liquidity Sweep */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <Compass className="h-4 w-4" /> Regime Playbook &amp; Sweeps
            </span>
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
              {pb?.playbook?.replace(/_/g, ' ') || 'SCANNING'}
            </span>
          </div>
          {pb && (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-[#0D1117] p-2">
                  <div className="text-[10px] text-slate-500">Size Scale</div>
                  <div className="font-mono font-bold text-white">{pb.size_multiplier}x</div>
                </div>
                <div className="rounded-lg bg-[#0D1117] p-2">
                  <div className="text-[10px] text-slate-500">ATR Stop</div>
                  <div className="font-mono font-bold text-white">{pb.stop_atr_multiplier}x</div>
                </div>
                <div className="rounded-lg bg-[#0D1117] p-2">
                  <div className="text-[10px] text-slate-500">Target R:R</div>
                  <div className="font-mono font-bold text-emerald-400">1:{pb.recommended_rr}</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-400">{pb.guidance}</p>
            </div>
          )}
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-2.5 text-[11px]">
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-slate-200">Liquidity Sweep (Stop-Hunt)</span>
              <span
                className={`font-mono font-bold ${
                  sw?.type === 'BULLISH_SWEEP'
                    ? 'text-emerald-400'
                    : sw?.type === 'BEARISH_SWEEP'
                    ? 'text-red-400'
                    : 'text-slate-400'
                }`}
              >
                {sw?.type || 'NONE'}
              </span>
            </div>
            <div className="text-slate-400">{sw?.summary || 'Scanning recent swing liquidity...'}</div>
          </div>
        </div>

        {/* 3. Session VWAP (±2σ) & Volume Profile POC */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Activity className="h-4 w-4" /> VWAP &amp; Volume Profile (POC)
            </span>
            {vp?.available && (
              <span className="font-mono text-[11px] font-semibold text-cyan-300">
                z = {vp.vwap_zscore >= 0 ? '+' : ''}
                {vp.vwap_zscore}σ
              </span>
            )}
          </div>
          {vp?.available ? (
            <>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-[#0D1117] p-2">
                  <div className="text-[10px] text-slate-500">Session VWAP</div>
                  <div className="font-mono font-bold text-cyan-300">${Number(vp.vwap).toLocaleString()}</div>
                </div>
                <div className="rounded-lg bg-[#0D1117] p-2">
                  <div className="text-[10px] text-slate-500">Point of Control (POC)</div>
                  <div className="font-mono font-bold text-amber-300">${Number(vp.poc).toLocaleString()}</div>
                </div>
                <div className="rounded-lg bg-[#0D1117] p-2">
                  <div className="text-[10px] text-slate-500">Value Area High (VAH)</div>
                  <div className="font-mono text-slate-200">${Number(vp.vah).toLocaleString()}</div>
                </div>
                <div className="rounded-lg bg-[#0D1117] p-2">
                  <div className="text-[10px] text-slate-500">Value Area Low (VAL)</div>
                  <div className="font-mono text-slate-200">${Number(vp.val).toLocaleString()}</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-400">{vp.summary}</div>
            </>
          ) : (
            <p className="text-xs text-slate-400">Computing institutional value area...</p>
          )}
        </div>
      </div>

      {/* Cross-Asset Macro Radar (DXY, US10Y, QQQ, SPY) */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
            <Globe2 className="h-4 w-4" /> Live Cross-Asset Macro Correlation Filter
          </span>
          {macro?.available && (
            <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
              {macro.macro_regime?.replace(/_/g, ' ')} · {dir} Modifier:{' '}
              {macro.confidence_modifier >= 0 ? '+' : ''}
              {macro.confidence_modifier} pts
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {(['DXY', 'US10Y', 'QQQ', 'SPY'] as const).map((k) => {
            const b = benchmarks[k];
            const chg = Number(b?.day_change_pct || 0);
            return (
              <div key={k} className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{k}</span>
                  {chg >= 0 ? (
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5 text-red-400" />
                  )}
                </div>
                <div className="text-[10px] text-slate-500 truncate">{b?.label || k}</div>
                <div className="mt-1 flex items-baseline justify-between font-mono">
                  <span className="text-sm font-semibold text-slate-200">{b?.available ? b.price : '—'}</span>
                  <span className={`text-xs font-bold ${chg >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {b?.available ? `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%` : 'N/A'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom 2 Panels: Self-Learning Bayesian Calibration + Live Feed & Broker Watchdog */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Bayesian Self-Learning & Dynamic Kelly / Equity-Curve Throttle */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <Brain className="h-4 w-4" /> Self-Learning Bayesian Calibration &amp; Kelly Sizing
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {calib?.sample_size ?? 0} Closed Trades
            </span>
          </div>
          {calib && (
            <>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg bg-[#0D1117] p-2.5">
                  <div className="text-[10px] text-slate-500">Bayesian WR</div>
                  <div className="font-mono font-bold text-white">{calib.overall?.bayesian_win_rate}%</div>
                </div>
                <div className="rounded-lg bg-[#0D1117] p-2.5">
                  <div className="text-[10px] text-slate-500">0.25x Kelly Scale</div>
                  <div className="font-mono font-bold text-emerald-400">{calib.kelly?.kelly_size_multiplier}x</div>
                </div>
                <div className="rounded-lg bg-[#0D1117] p-2.5">
                  <div className="text-[10px] text-slate-500">Equity Throttle</div>
                  <div
                    className={`font-mono font-bold ${
                      calib.equity_curve?.consecutive_losses >= 2 || calib.equity_curve?.below_10_trade_sma
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {calib.equity_curve?.consecutive_losses >= 2 || calib.equity_curve?.below_10_trade_sma
                      ? '0.50x DEFENSIVE'
                      : '1.00x NORMAL'}
                  </div>
                </div>
              </div>
              {calib.pruned_buckets?.length > 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  Auto-Pruned Losing Setups: {calib.pruned_buckets.join(', ')}
                </div>
              ) : (
                <div className="text-[11px] text-slate-400">
                  Bayesian shrinkage prior (m={calib.prior_weight}) prevents small-sample overfitting while automatically down-weighting losing timeframes/regimes.
                </div>
              )}
            </>
          )}
        </div>

        {/* Auto-Reconnect Broker & Live Feed Health Watchdog */}
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-300">
              <HeartPulse className="h-4 w-4" /> Broker &amp; Feed Health Watchdog
            </span>
            {watchdog && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  watchdog.overall_status === 'HEALTHY'
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                {watchdog.overall_status} ({watchdog.healthy_count}/{watchdog.total_checks})
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            {(watchdog?.checks || []).map((c: any) => (
              <div
                key={c.service}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#0D1117] px-2.5 py-1.5 text-[11px]"
              >
                <div className="truncate">
                  <span className="font-semibold text-slate-200">{c.service}</span>
                  <span className="ml-2 text-slate-500">{c.detail}</span>
                </div>
                <span
                  className={`shrink-0 font-mono font-bold ${
                    c.status === 'HEALTHY' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
