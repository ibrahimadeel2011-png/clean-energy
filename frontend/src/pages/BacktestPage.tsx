import React, { useEffect, useState } from 'react';
import { AlertTriangle, FlaskConical, Play } from 'lucide-react';
import { api, formatMoney, formatSignedMoney, formatTime } from '../api/client';
import { EquityChart } from '../components/EquityChart';
import { DashboardSummary } from '../types';

interface BacktestPageProps {
  summary: DashboardSummary | null;
}

export const BacktestPage: React.FC<BacktestPageProps> = ({ summary }) => {
  const goldSym = summary?.assets.gold.symbol || '';

  const [asset, setAsset] = useState('BTC/USD');
  const [timeframe, setTimeframe] = useState('1h');
  const [startingCapital, setStartingCapital] = useState(100000);
  const [sizingMode, setSizingMode] = useState<'capital_allocation' | 'risk_based'>('capital_allocation');
  const [tradeSpendPct, setTradeSpendPct] = useState(40);
  const [riskPerTradePct, setRiskPerTradePct] = useState(0.5);
  const [maxDailyLossPct, setMaxDailyLossPct] = useState(10);
  const [minConfidence, setMinConfidence] = useState(80);
  const [minRR, setMinRR] = useState(2.0);
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [feeBps, setFeeBps] = useState(10);
  const [spreadBps, setSpreadBps] = useState(5);
  const [slippageBps, setSlippageBps] = useState(4);

  const [running, setRunning] = useState(false);
  const [runningAllTf, setRunningAllTf] = useState(false);
  const [allTfResult, setAllTfResult] = useState<any>(null);
  const [mcBusy, setMcBusy] = useState(false);
  const [mcResult, setMcResult] = useState<any>(null);
  const [hmBusy, setHmBusy] = useState(false);
  const [hmResult, setHmResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleRunMonteCarlo = async () => {
    setMcBusy(true);
    setError('');
    try {
      const res = await api.runMonteCarlo({
        asset,
        timeframe,
        starting_capital: startingCapital,
        runs: 1000,
        ruin_drawdown_pct: 20.0,
        minimum_confidence: minConfidence,
        minimum_risk_reward: minRR,
      });
      if (!res.ok) setError(res.error || 'Monte Carlo simulation failed.');
      else setMcResult(res);
    } catch (err: any) {
      setError(err.message || 'Monte Carlo simulation failed.');
    } finally {
      setMcBusy(false);
    }
  };

  const handleRunHeatmap = async () => {
    setHmBusy(true);
    setError('');
    try {
      const res = await api.runParameterHeatmap({
        asset,
        timeframe,
        starting_capital: startingCapital,
      });
      setHmResult(res);
    } catch (err: any) {
      setError(err.message || 'Parameter stability heatmap failed.');
    } finally {
      setHmBusy(false);
    }
  };
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const handleRunAllTimeframes = async () => {
    setRunningAllTf(true);
    setError('');
    try {
      const res = await api.runAllTimeframeBacktest({
        asset,
        starting_capital: startingCapital,
        position_sizing_mode: sizingMode,
        trade_spend_percent: tradeSpendPct,
        minimum_confidence: minConfidence,
        minimum_risk_reward: minRR,
      });
      setAllTfResult(res);
    } catch (err: any) {
      setError(err.message || 'All-timeframe walk-forward backtest failed.');
    } finally {
      setRunningAllTf(false);
    }
  };

  const loadHistory = async () => {
    try {
      const res = await api.backtestHistory();
      setHistory(res.backtests || []);
      if (!result && res.backtests?.length) {
        setResult(res.backtests[0]);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setError('');
    try {
      const res = await api.runBacktest({
        asset,
        timeframe,
        date_start: dateStart || null,
        date_end: dateEnd || null,
        starting_capital: startingCapital,
        position_sizing_mode: sizingMode,
        trade_spend_percent: tradeSpendPct,
        risk_per_trade_percent: riskPerTradePct,
        maximum_daily_loss_percent: maxDailyLossPct,
        minimum_confidence: minConfidence,
        minimum_risk_reward: minRR,
        fee_bps: feeBps,
        spread_bps: spreadBps,
        slippage_bps: slippageBps,
        execution_delay_bars: 1,
      });
      setResult(res);
      await loadHistory();
    } catch (err: any) {
      setError(err.message || 'Backtest execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const m = result?.metrics;

  return (
    <div className="space-y-5">
      {/* Configuration Form */}
      <form onSubmit={handleRun} className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="text-sm font-semibold text-white">Zero-Lookahead Historical Backtester</h2>
              <p className="text-xs text-slate-400">
                Uses the exact live 1H AI decision engine with next-bar execution delay, trading fees, spread, and slippage.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunAllTimeframes}
              disabled={running || runningAllTf}
              className="inline-flex items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 disabled:opacity-50"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              {runningAllTf ? 'Testing All TFs...' : 'Compare ALL Timeframes (70/30 Walk-Forward)'}
            </button>
            <button
              type="submit"
              disabled={running || runningAllTf}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? 'Simulating Bars...' : 'Run Single Backtest'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
          <div>
            <label className="mb-1 block text-slate-400">Asset</label>
            <select
              value={asset}
              onChange={(e) => setAsset(e.target.value)}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
            >
              <option value="BTC/USD">BTC/USD</option>
              {goldSym && <option value={goldSym}>GOLD ({goldSym})</option>}
              {!goldSym && <option value="GLD">GLD (Gold ETF Test)</option>}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Timeframe</label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
            >
              <option value="1h">1H (Primary)</option>
              <option value="4h">4H</option>
              <option value="1d">1D</option>
              <option value="30m">30M</option>
              <option value="15m">15M</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Starting Capital ($)</label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={startingCapital}
              onChange={(e) => setStartingCapital(Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Sizing Mode</label>
            <select
              value={sizingMode}
              onChange={(e) => setSizingMode(e.target.value as any)}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
            >
              <option value="capital_allocation">Spend % / Trade</option>
              <option value="risk_based">Risk-Based %</option>
            </select>
          </div>

          {sizingMode === 'capital_allocation' ? (
            <div>
              <label className="mb-1 block text-slate-400">Spend / Trade (%)</label>
              <input
                type="number"
                min={5}
                max={95}
                step={1}
                value={tradeSpendPct}
                onChange={(e) => setTradeSpendPct(Number(e.target.value))}
                className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
              />
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-slate-400">Risk / Trade (%)</label>
              <input
                type="number"
                min={0.1}
                max={5}
                step={0.1}
                value={riskPerTradePct}
                onChange={(e) => setRiskPerTradePct(Number(e.target.value))}
                className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-slate-400">Max Daily Loss (%)</label>
            <input
              type="number"
              min={0.5}
              max={30}
              step={0.5}
              value={maxDailyLossPct}
              onChange={(e) => setMaxDailyLossPct(Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Min Confidence</label>
            <input
              type="number"
              min={55}
              max={95}
              value={minConfidence}
              onChange={(e) => setMinConfidence(Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Min Risk / Reward</label>
            <input
              type="number"
              min={1.2}
              max={5}
              step={0.1}
              value={minRR}
              onChange={(e) => setMinRR(Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Date From (opt.)</label>
            <input
              type="date"
              value={dateStart}
              onChange={(e) => setDateStart(e.target.value)}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Date To (opt.)</label>
            <input
              type="date"
              value={dateEnd}
              onChange={(e) => setDateEnd(e.target.value)}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Fees / Spread (bps)</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                min={0}
                max={50}
                value={feeBps}
                onChange={(e) => setFeeBps(Number(e.target.value))}
                className="w-1/2 rounded-lg border border-[#232C3B] bg-[#0D1117] px-2 py-2 font-mono text-white"
                title="Fee bps"
              />
              <input
                type="number"
                min={0}
                max={50}
                value={spreadBps}
                onChange={(e) => setSpreadBps(Number(e.target.value))}
                className="w-1/2 rounded-lg border border-[#232C3B] bg-[#0D1117] px-2 py-2 font-mono text-white"
                title="Spread bps"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-slate-400">Slippage (bps)</label>
            <input
              type="number"
              min={0}
              max={50}
              value={slippageBps}
              onChange={(e) => setSlippageBps(Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}
      </form>

      {/* All-Timeframe 70/30 Walk-Forward Comparison Table */}
      {allTfResult && (
        <div className="rounded-xl border border-sky-500/35 bg-[#11161E] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Walk-Forward All-Timeframe Comparison ({allTfResult.asset})
              </h3>
              <p className="text-xs text-slate-400">
                70% In-Sample vs 30% Out-of-Sample unbiased validation across every timeframe.
                {allTfResult.best_timeframe && (
                  <>
                    {' '}Top Ranked TF:{' '}
                    <strong className="text-emerald-400 uppercase">{allTfResult.best_timeframe}</strong>
                  </>
                )}
              </p>
            </div>
            <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-sky-300">
              OUT-OF-SAMPLE TESTED
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#232C3B] text-[10px] uppercase text-slate-400">
                  <th className="py-2 pr-2">Timeframe</th>
                  <th className="py-2 px-2">Trades (BUY / SELL)</th>
                  <th className="py-2 px-2">Win Rate</th>
                  <th className="py-2 px-2">Profit Factor</th>
                  <th className="py-2 px-2">Max DD</th>
                  <th className="py-2 px-2">OOS Win % (30%)</th>
                  <th className="py-2 px-2">OOS P/L</th>
                  <th className="py-2 pl-2 text-right">Total Return</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2432] font-mono">
                {(allTfResult.results || []).map((row: any) => (
                  <tr key={row.timeframe} className={row.timeframe === allTfResult.best_timeframe ? 'bg-emerald-500/5' : ''}>
                    <td className="py-2 pr-2 font-bold uppercase text-white">
                      {row.timeframe === allTfResult.best_timeframe ? `★ ${row.timeframe}` : row.timeframe}
                    </td>
                    <td className="py-2 px-2 text-slate-300">
                      {row.error ? (
                        <span className="text-amber-400">{row.error}</span>
                      ) : (
                        `${row.total_trades} (${row.buy_trades}B / ${row.sell_trades}S)`
                      )}
                    </td>
                    <td className="py-2 px-2 text-white">{row.win_rate ?? 0}%</td>
                    <td className="py-2 px-2 text-sky-300">{row.profit_factor ?? 0}</td>
                    <td className="py-2 px-2 text-red-400">-{row.max_drawdown ?? 0}%</td>
                    <td className="py-2 px-2 text-emerald-300">
                      {row.oos_trades ? `${row.oos_win_rate}% (${row.oos_trades})` : '—'}
                    </td>
                    <td className={`py-2 px-2 ${(row.oos_net_pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {row.oos_trades ? formatSignedMoney(row.oos_net_pnl) : '—'}
                    </td>
                    <td className={`py-2 pl-2 text-right font-bold ${(row.return_percent || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {(row.return_percent || 0) >= 0 ? '+' : ''}
                      {row.return_percent ?? 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-amber-300/90">
            Past backtest performance does not guarantee future live trading results. Use these metrics to disable noisy timeframes in Settings.
          </p>
        </div>
      )}

      {/* Backtest Results */}
      {m && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              <strong>BACKTEST RESULT ({result.asset} • {result.timeframe} • {m.date_start} to {m.date_end}):</strong>{' '}
              {m.warning}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
              <div className="text-[10px] uppercase text-slate-500">Return</div>
              <div className={`mt-1 font-mono text-lg font-bold ${m.return_percent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {m.return_percent >= 0 ? '+' : ''}{m.return_percent}%
              </div>
            </div>
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
              <div className="text-[10px] uppercase text-slate-500">Win Rate</div>
              <div className="mt-1 font-mono text-lg font-bold text-white">{m.win_rate}%</div>
            </div>
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
              <div className="text-[10px] uppercase text-slate-500">Profit Factor</div>
              <div className="mt-1 font-mono text-lg font-bold text-sky-400">{m.profit_factor}</div>
            </div>
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
              <div className="text-[10px] uppercase text-slate-500">Max DD</div>
              <div className="mt-1 font-mono text-lg font-bold text-red-400">-{m.maximum_drawdown}%</div>
            </div>
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
              <div className="text-[10px] uppercase text-slate-500">Trades</div>
              <div className="mt-1 font-mono text-lg font-bold text-white">{m.number_of_trades}</div>
            </div>
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
              <div className="text-[10px] uppercase text-slate-500">Avg R</div>
              <div className="mt-1 font-mono text-lg font-bold text-white">{m.average_R >= 0 ? '+' : ''}{m.average_R}R</div>
            </div>
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
              <div className="text-[10px] uppercase text-slate-500">Win Streak</div>
              <div className="mt-1 font-mono text-lg font-bold text-emerald-400">{m.maximum_winning_streak}</div>
            </div>
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
              <div className="text-[10px] uppercase text-slate-500">Loss Streak</div>
              <div className="mt-1 font-mono text-lg font-bold text-red-400">{m.maximum_losing_streak}</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-white">Simulated Equity Curve ({m.bars_tested} bars evaluated)</span>
              <span className="font-mono text-slate-400">
                {formatMoney(m.starting_capital)} → {formatMoney(m.ending_capital)} ({formatSignedMoney(m.net_profit)})
              </span>
            </div>
            <EquityChart points={result.equity_curve || []} startingCapital={m.starting_capital} height={240} />
          </div>

          {/* Simulated Trades Table */}
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
            <h3 className="mb-3 text-sm font-semibold text-white">
              Simulated Backtest Trades ({result.trades?.length || 0})
            </h3>
            {!result.trades?.length ? (
              <p className="text-xs text-slate-400">
                Zero setups met the strict confidence ({m.assumptions.minimum_confidence}+) and risk/reward (1:{m.assumptions.minimum_risk_reward}) threshold in this window — proving the AI refuses to force low-quality trades. Try lowering minimum confidence to 70–75 in backtest exploration if desired.
              </p>
            ) : (
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#232C3B] text-[10px] uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Entry Time</th>
                      <th className="py-2 pr-3">Dir</th>
                      <th className="py-2 pr-3 text-right">Entry → Exit</th>
                      <th className="py-2 pr-3 text-right">Spend% / Risk%</th>
                      <th className="py-2 pr-3 text-right">Conf</th>
                      <th className="py-2 pr-3 text-right">P/L (R)</th>
                      <th className="py-2">Strategy / Exit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D2532] font-mono">
                    {result.trades.map((t: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-2 pr-3 font-sans text-slate-400 whitespace-nowrap">{formatTime(t.timestamp)}</td>
                        <td className={`py-2 pr-3 font-bold ${t.direction === 'LONG' ? 'text-emerald-400' : 'text-red-400'}`}>
                          {t.direction}
                        </td>
                        <td className="py-2 pr-3 text-right text-slate-200 whitespace-nowrap">
                          {formatMoney(t.entry)} → {formatMoney(t.exit)}
                        </td>
                        <td className="py-2 pr-3 text-right text-slate-400">
                          {t.spend_percent}% / {t.risk_percent}%
                        </td>
                        <td className="py-2 pr-3 text-right text-white">{t.confidence}%</td>
                        <td className={`py-2 pr-3 text-right font-bold whitespace-nowrap ${t.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {formatSignedMoney(t.pnl)} ({t.r_multiple >= 0 ? '+' : ''}{t.r_multiple}R)
                        </td>
                        <td className="py-2 font-sans text-[11px] text-slate-400">{t.strategy_reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quant Strategy Lab: 1,000-Run Monte Carlo Simulator & 2D Parameter Stability Heatmap */}
      <div className="rounded-xl border border-purple-500/35 bg-[#11161E] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">
              Quant Strategy Lab — 1,000-Run Monte Carlo Stress Test &amp; 2D Parameter Heatmap
            </h3>
            <p className="text-xs text-slate-400">
              Stress-test tail drawdowns &amp; risk-of-ruin before deploying live capital, and spot wide robust parameter clusters instead of overfitted spikes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRunMonteCarlo}
              disabled={mcBusy || hmBusy}
              className="rounded-lg border border-purple-500/50 bg-purple-500/15 px-3.5 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 disabled:opacity-50"
            >
              {mcBusy ? 'Simulating 1,000 Paths...' : 'Run 1,000-Path Monte Carlo'}
            </button>
            <button
              type="button"
              onClick={handleRunHeatmap}
              disabled={mcBusy || hmBusy}
              className="rounded-lg border border-amber-500/50 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
            >
              {hmBusy ? 'Scanning 20 Param Cells...' : 'Run 2D Parameter Heatmap'}
            </button>
          </div>
        </div>

        {/* Monte Carlo Results */}
        {mcResult?.ok && (
          <div className="space-y-3 rounded-xl border border-[#232C3B] bg-[#0D1117] p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-purple-300">
                Monte Carlo Results ({mcResult.asset} {mcResult.timeframe.toUpperCase()} • {mcResult.runs} bootstrap paths × {mcResult.trades_per_path} trades)
              </strong>
              <span className="text-[11px] text-slate-400">Ruin Threshold: -{mcResult.ruin_threshold_pct}% DD</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 font-mono">
              <div className="rounded-lg border border-[#1E2634] bg-[#11161E] p-2.5">
                <div className="text-[10px] text-slate-500">PROB. OF PROFIT</div>
                <div className="mt-0.5 text-base font-bold text-emerald-400">{mcResult.probability_of_profit_pct}%</div>
              </div>
              <div className="rounded-lg border border-[#1E2634] bg-[#11161E] p-2.5">
                <div className="text-[10px] text-slate-500">RISK OF RUIN</div>
                <div className={`mt-0.5 text-base font-bold ${mcResult.risk_of_ruin_pct <= 5 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {mcResult.risk_of_ruin_pct}%
                </div>
              </div>
              <div className="rounded-lg border border-[#1E2634] bg-[#11161E] p-2.5">
                <div className="text-[10px] text-slate-500">5th PCTL (WORST)</div>
                <div className="mt-0.5 text-sm font-bold text-amber-300">{formatMoney(mcResult.terminal_equity.p5_worst)}</div>
              </div>
              <div className="rounded-lg border border-[#1E2634] bg-[#11161E] p-2.5">
                <div className="text-[10px] text-slate-500">MEDIAN (50th)</div>
                <div className="mt-0.5 text-sm font-bold text-white">{formatMoney(mcResult.terminal_equity.p50_median)}</div>
              </div>
              <div className="rounded-lg border border-[#1E2634] bg-[#11161E] p-2.5">
                <div className="text-[10px] text-slate-500">95th PCTL (BEST)</div>
                <div className="mt-0.5 text-sm font-bold text-emerald-300">{formatMoney(mcResult.terminal_equity.p95_best)}</div>
              </div>
              <div className="rounded-lg border border-[#1E2634] bg-[#11161E] p-2.5">
                <div className="text-[10px] text-slate-500">95th MAX DD</div>
                <div className="mt-0.5 text-sm font-bold text-red-400">-{mcResult.max_drawdown_pct.p95_worst_case}%</div>
              </div>
            </div>
            {/* Sample Equity Fan Paths SVG */}
            {(mcResult.sample_paths || []).length > 0 && (() => {
              const paths: number[][] = mcResult.sample_paths;
              const allVals = paths.flat();
              const lo = Math.min(...allVals) * 0.99;
              const hi = Math.max(...allVals) * 1.01;
              const span = Math.max(hi - lo, 1);
              const W = 720, H = 140;
              return (
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36 rounded bg-[#080B10] border border-[#1E2634]">
                  {paths.map((p, pi) => {
                    const d = p
                      .map((v, idx) => {
                        const x = 10 + (idx / Math.max(1, p.length - 1)) * (W - 20);
                        const y = H - 10 - ((v - lo) / span) * (H - 20);
                        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                      })
                      .join(' ');
                    const win = p[p.length - 1] >= mcResult.starting_capital;
                    return <path key={pi} d={d} fill="none" stroke={win ? '#10B981' : '#EF4444'} strokeWidth="1.2" opacity="0.55" />;
                  })}
                </svg>
              );
            })()}
            <div className="text-[11px] text-amber-300/90">{mcResult.warning}</div>
          </div>
        )}

        {/* 2D Parameter Stability Heatmap */}
        {hmResult?.ok && (
          <div className="space-y-3 rounded-xl border border-[#232C3B] bg-[#0D1117] p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-amber-300">
                2D Parameter Stability Heatmap ({hmResult.asset} {hmResult.timeframe.toUpperCase()} — Min Confidence × Risk:Reward)
              </strong>
              {hmResult.best_cell && (
                <span className="font-mono text-emerald-300">
                  Best Cell: Conf {hmResult.best_cell.confidence}% × 1:{hmResult.best_cell.risk_reward} (PF {hmResult.best_cell.profit_factor}, {hmResult.best_cell.return_percent >= 0 ? '+' : ''}{hmResult.best_cell.return_percent}%)
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-center font-mono text-[11px]">
                <thead>
                  <tr className="text-slate-400">
                    <th className="py-1.5 text-left">Conf \ R:R</th>
                    {(hmResult.risk_rewards || []).map((rr: number) => (
                      <th key={rr} className="py-1.5">1:{rr}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2634]">
                  {(hmResult.confidences || []).map((cf: number) => (
                    <tr key={cf}>
                      <td className="py-2 text-left font-bold text-slate-300">{cf}%</td>
                      {(hmResult.risk_rewards || []).map((rr: number) => {
                        const cell = (hmResult.cells || []).find((c: any) => c.confidence === cf && c.risk_reward === rr);
                        const pf = cell?.profit_factor || 0;
                        const bg =
                          !cell || cell.trades === 0
                            ? 'bg-slate-900/60 text-slate-500'
                            : pf >= 1.5
                            ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/40'
                            : pf >= 1.0
                            ? 'bg-sky-500/15 text-sky-200 border border-sky-500/30'
                            : 'bg-red-500/15 text-red-300 border border-red-500/30';
                        return (
                          <td key={`${cf}-${rr}`} className="p-1">
                            <div className={`rounded-lg px-2 py-1.5 ${bg}`}>
                              <div className="font-bold">PF {pf}</div>
                              <div className="text-[10px]">
                                {cell ? `${cell.return_percent >= 0 ? '+' : ''}${cell.return_percent}% (${cell.trades}t)` : '—'}
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-[11px] text-amber-300/90">{hmResult.warning}</div>
          </div>
        )}
      </div>

      {/* Saved Backtest History */}
      {history.length > 0 && (
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
          <h3 className="mb-3 text-sm font-semibold text-white">Saved Backtest Runs</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {history.slice(0, 6).map((h) => (
              <button
                key={h.id}
                onClick={() => setResult(h)}
                className={`rounded-lg border p-3 text-left text-xs transition ${
                  result?.id === h.id
                    ? 'border-emerald-500/50 bg-emerald-500/5'
                    : 'border-[#232C3B] bg-[#0D1117] hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-white">
                    {h.asset} ({h.timeframe})
                  </span>
                  <span className={`font-mono font-bold ${h.metrics.return_percent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {h.metrics.return_percent >= 0 ? '+' : ''}{h.metrics.return_percent}%
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {h.metrics.number_of_trades} trades • WR {h.metrics.win_rate}% • PF {h.metrics.profit_factor}
                </div>
                <div className="mt-0.5 text-[10px] text-slate-500">{formatTime(h.created_at)}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
