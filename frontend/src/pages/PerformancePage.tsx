import React, { useEffect, useState } from 'react';
import { AlertTriangle, BarChart2, FileSpreadsheet } from 'lucide-react';
import { api, formatMoney, formatSignedMoney } from '../api/client';
import { EquityChart } from '../components/EquityChart';

type PerfMode = 'PAPER_TRADING' | 'BACKTEST' | 'LIVE_TRADING';

export const PerformancePage: React.FC = () => {
  const [mode, setMode] = useState<PerfMode>('PAPER_TRADING');
  const [perf, setPerf] = useState<any>(null);
  const [execAudit, setExecAudit] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.performance(mode).catch(() => null),
      api.executionAudit(mode).catch(() => null),
    ])
      .then(([pRes, eRes]) => {
        setPerf(pRes?.performance || null);
        setExecAudit(eRes || null);
      })
      .finally(() => setLoading(false));
  }, [mode]);

  const badgeStyle =
    mode === 'LIVE_TRADING'
      ? 'border-red-500/40 bg-red-500/15 text-red-400'
      : mode === 'PAPER_TRADING'
      ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
      : 'border-sky-500/40 bg-sky-500/15 text-sky-300';

  return (
    <div className="space-y-5">
      {/* Segregated Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
        <div className="flex items-center gap-2.5">
          <BarChart2 className="h-5 w-5 text-emerald-400" />
          <div>
            <h2 className="text-sm font-semibold text-white">Performance Analytics</h2>
            <p className="text-xs text-slate-400">
              Strictly segregated by execution environment — Backtest, Paper Trading, and Live Trading are never mixed.
            </p>
          </div>
        </div>

        <div className="flex rounded-lg border border-[#232C3B] bg-[#0D1117] p-1 text-xs font-semibold">
          {(
            [
              { id: 'PAPER_TRADING', label: 'PAPER TRADING' },
              { id: 'BACKTEST', label: 'BACKTEST' },
              { id: 'LIVE_TRADING', label: 'LIVE TRADING' },
            ] as { id: PerfMode; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setMode(t.id)}
              className={`rounded-md px-3 py-1.5 transition ${
                mode === t.id ? 'bg-[#171E29] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Past Performance Disclaimer */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
          <span>
            <strong>Important Disclosure:</strong> Past performance does not guarantee future results.{' '}
            {mode === 'BACKTEST'
              ? 'Backtested results are hypothetical simulations and cannot replicate every live market condition.'
              : mode === 'PAPER_TRADING'
              ? 'Paper trading reflects simulated fills without emotional slippage.'
              : 'Live trading metrics reflect real realized broker executions.'}
          </span>
        </div>
        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${badgeStyle}`}>
          {mode.replace('_', ' ')}
        </span>
      </div>

      {loading || !perf ? (
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-12 text-center text-xs text-slate-400">
          Loading {mode.replace('_', ' ')} metrics...
        </div>
      ) : (
        <>
          {/* Primary Metrics Grid (All 14 required metrics) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Total Return</div>
              <div
                className={`mt-1 font-mono text-2xl font-bold ${
                  perf.total_return >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {perf.total_return >= 0 ? '+' : ''}
                {perf.total_return}%
              </div>
              <div className="mt-1 font-mono text-xs text-slate-400">{formatSignedMoney(perf.net_pnl)}</div>
            </div>

            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Win Rate</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white">{perf.win_rate}%</div>
              <div className="mt-1 text-xs text-slate-400">
                {perf.winning_trades}W / {perf.losing_trades}L ({perf.total_trades} total)
              </div>
            </div>

            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Profit Factor</div>
              <div className="mt-1 font-mono text-2xl font-bold text-sky-400">{perf.profit_factor}</div>
              <div className="mt-1 text-xs text-slate-400">Avg R: {perf.average_R >= 0 ? '+' : ''}{perf.average_R}R</div>
            </div>

            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Max Drawdown</div>
              <div className="mt-1 font-mono text-2xl font-bold text-red-400">-{perf.maximum_drawdown}%</div>
              <div className="mt-1 text-xs text-slate-400">
                Sharpe: {perf.sharpe_ratio !== null ? perf.sharpe_ratio : 'N/A (<5 trades)'}
              </div>
            </div>

            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Avg Win / Avg Loss</div>
              <div className="mt-1 font-mono text-sm font-bold text-emerald-400">
                {formatSignedMoney(perf.average_win)}
              </div>
              <div className="font-mono text-sm font-bold text-red-400">
                {formatSignedMoney(perf.average_loss)}
              </div>
            </div>
          </div>

          {/* Return Periods Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Daily Return', val: perf.daily_return },
              { label: 'Weekly Return', val: perf.weekly_return },
              { label: 'Monthly Return', val: perf.monthly_return },
              { label: 'Current Equity', raw: formatMoney(perf.current_equity) },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">{item.label}</div>
                {'raw' in item ? (
                  <div className="mt-1 font-mono text-lg font-bold text-white">{item.raw}</div>
                ) : (
                  <div
                    className={`mt-1 font-mono text-lg font-bold ${
                      (item.val || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {(item.val || 0) >= 0 ? '+' : ''}
                    {item.val}%
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Equity Curve */}
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">
                {mode.replace('_', ' ')} Equity Curve
                {perf.asset ? ` (${perf.asset} ${perf.timeframe})` : ''}
              </h3>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-slate-400">
                  Start {formatMoney(perf.starting_capital)} → End {formatMoney(perf.current_equity)}
                </span>
                <a
                  href={api.exportTradesUrl('xlsx', mode)}
                  download="ai-trading-journal.xlsx"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Export Scorecard (.xlsx)
                </a>
              </div>
            </div>
            <EquityChart points={perf.equity_curve || []} startingCapital={perf.starting_capital || 100000} height={260} />
          </div>

          {/* BUY (LONG) vs SELL (SHORT) Breakdown */}
          {perf.by_direction && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(['LONG', 'SHORT'] as const).map((dir) => {
                const d = perf.by_direction[dir] || { trades: 0, wins: 0, losses: 0, win_rate: 0, net_pnl: 0, avg_r: 0, profit_factor: 0 };
                const isBuy = dir === 'LONG';
                return (
                  <div
                    key={dir}
                    className={`rounded-xl border p-4 ${
                      isBuy ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-red-500/25 bg-red-500/5'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${isBuy ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isBuy ? 'BUY (LONG) Trades' : 'SELL (SHORT) Trades'}
                      </span>
                      <span className="font-mono text-xs text-slate-400">
                        {d.trades} trades ({d.wins}W / {d.losses}L)
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-4 gap-2 text-xs">
                      <div>
                        <div className="text-[10px] text-slate-500">WIN RATE</div>
                        <div className="font-mono font-bold text-white">{d.win_rate}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">NET P/L</div>
                        <div className={`font-mono font-bold ${d.net_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {formatSignedMoney(d.net_pnl)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">AVG R</div>
                        <div className="font-mono font-bold text-sky-300">{d.avg_r}R</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">PROFIT FACTOR</div>
                        <div className="font-mono font-bold text-white">{d.profit_factor}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Per-Timeframe Performance Table + Daily Scorecard */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Performance by Timeframe (1m – 1d)</h3>
                <span className="text-[11px] text-slate-400">Shows which TFs perform best</span>
              </div>
              {(perf.by_timeframe || []).length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Per-timeframe analytics appear here as trades close.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#232C3B] text-[10px] uppercase text-slate-400">
                        <th className="py-2 pr-2">TF</th>
                        <th className="py-2 px-2">Trades</th>
                        <th className="py-2 px-2">Win %</th>
                        <th className="py-2 px-2">PF</th>
                        <th className="py-2 px-2">Avg R</th>
                        <th className="py-2 pl-2 text-right">Net P/L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C2432] font-mono">
                      {perf.by_timeframe.map((row: any) => (
                        <tr key={row.timeframe}>
                          <td className="py-2 pr-2 font-bold text-sky-300 uppercase">{row.timeframe}</td>
                          <td className="py-2 px-2 text-slate-300">{row.trades} ({row.wins}W)</td>
                          <td className="py-2 px-2 text-white">{row.win_rate}%</td>
                          <td className="py-2 px-2 text-slate-200">{row.profit_factor}</td>
                          <td className="py-2 px-2 text-slate-200">{row.avg_r}R</td>
                          <td className={`py-2 pl-2 text-right font-semibold ${row.net_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {formatSignedMoney(row.net_pnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Daily Scorecard (Last 30 Days)</h3>
                <span className="text-[11px] text-slate-400">Realized daily P/L log</span>
              </div>
              {(perf.daily_scorecard || []).length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Daily scorecard populates automatically after closed trades.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-60 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#232C3B] text-[10px] uppercase text-slate-400">
                        <th className="py-2 pr-2">Date</th>
                        <th className="py-2 px-2">Trades</th>
                        <th className="py-2 px-2">Win %</th>
                        <th className="py-2 px-2">Avg R</th>
                        <th className="py-2 pl-2 text-right">Daily P/L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C2432] font-mono">
                      {perf.daily_scorecard.map((day: any) => (
                        <tr key={day.date}>
                          <td className="py-2 pr-2 text-slate-300">{day.date}</td>
                          <td className="py-2 px-2 text-slate-300">{day.trades} ({day.wins}W)</td>
                          <td className="py-2 px-2 text-white">{day.win_rate}%</td>
                          <td className="py-2 px-2 text-slate-300">{day.avg_r}R</td>
                          <td className={`py-2 pl-2 text-right font-semibold ${day.net_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {formatSignedMoney(day.net_pnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Execution Quality, Slippage & Fee-Drag Auditor */}
          {execAudit && (
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Execution Quality, Slippage &amp; Fee-Drag Auditor
                  </h3>
                  <p className="text-xs text-slate-400">
                    Compares expected signal prices vs actual broker fills across venues and timeframes.
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                    execAudit.health_grade === 'EXCELLENT'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : execAudit.health_grade === 'GOOD'
                      ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                      : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  }`}
                >
                  GRADE: {execAudit.health_grade}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3">
                  <div className="text-[10px] uppercase text-slate-500">Avg Slippage</div>
                  <div className="mt-1 font-mono text-base font-bold text-white">{execAudit.avg_slippage_bps} bps</div>
                </div>
                <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3">
                  <div className="text-[10px] uppercase text-slate-500">Avg Order Latency</div>
                  <div className="mt-1 font-mono text-base font-bold text-sky-300">{execAudit.avg_latency_ms} ms</div>
                </div>
                <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3">
                  <div className="text-[10px] uppercase text-slate-500">Total Fees Paid</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-300">{formatMoney(execAudit.total_fees_usd)}</div>
                </div>
                <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-3">
                  <div className="text-[10px] uppercase text-slate-500">Fee Drag % of Wins</div>
                  <div className="mt-1 font-mono text-base font-bold text-white">{execAudit.fee_drag_pct_of_gross_wins}%</div>
                </div>
              </div>

              {(execAudit.warnings || []).length > 0 && (
                <div className="space-y-1">
                  {execAudit.warnings.map((w: string, i: number) => (
                    <div key={i} className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
                      {w}
                    </div>
                  ))}
                </div>
              )}

              {(execAudit.by_broker || []).length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#232C3B] text-[10px] uppercase text-slate-400">
                        <th className="py-1.5 pr-2">Broker Venue</th>
                        <th className="py-1.5 px-2">Trades</th>
                        <th className="py-1.5 px-2">Avg Slippage</th>
                        <th className="py-1.5 px-2">Avg Latency</th>
                        <th className="py-1.5 px-2">Total Fees</th>
                        <th className="py-1.5 pl-2 text-right">Net P/L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C2432] font-mono">
                      {execAudit.by_broker.map((b: any) => (
                        <tr key={b.broker}>
                          <td className="py-1.5 pr-2 font-semibold text-white">{b.broker}</td>
                          <td className="py-1.5 px-2 text-slate-300">{b.trades}</td>
                          <td className="py-1.5 px-2 text-slate-200">{b.avg_slippage_bps} bps</td>
                          <td className="py-1.5 px-2 text-sky-300">{b.avg_latency_ms} ms</td>
                          <td className="py-1.5 px-2 text-amber-300">{formatMoney(b.total_fees)}</td>
                          <td className={`py-1.5 pl-2 text-right font-semibold ${b.net_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {formatSignedMoney(b.net_pnl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
