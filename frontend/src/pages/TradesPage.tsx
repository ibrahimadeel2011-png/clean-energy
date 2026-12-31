import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Download, FileSpreadsheet, Filter, History } from 'lucide-react';
import { api, formatMoney, formatSignedMoney, formatTime } from '../api/client';
import { TradeRecord } from '../types';

export const TradesPage: React.FC = () => {
  const [trades, setTrades] = useState<TradeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // All 5 required filters + mode
  const [mode, setMode] = useState('ALL');
  const [asset, setAsset] = useState('ALL');
  const [result, setResult] = useState('ALL');
  const [strategy, setStrategy] = useState('ALL');
  const [minConf, setMinConf] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const loadTrades = async () => {
    setLoading(true);
    try {
      const res = await api.trades({
        mode,
        asset,
        result,
        strategy,
        min_confidence: minConf ? Number(minConf) : undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      setTrades(res.trades || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrades();
  }, [mode, asset, result, strategy, minConf, dateFrom, dateTo]);

  return (
    <div className="space-y-5">
      {/* Filters Bar */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">Trade History & Audit Filters</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">{trades.length} trade(s) matched</span>
            <a
              href={api.exportTradesUrl('csv', mode)}
              download="ai-trading-journal.csv"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-500/50 hover:text-white"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" /> Export CSV
            </a>
            <a
              href={api.exportTradesUrl('xlsx', mode)}
              download="ai-trading-journal.xlsx"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel (.xlsx)
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-7 text-xs">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-slate-200"
          >
            <option value="ALL">All Modes</option>
            <option value="PAPER_TRADING">PAPER TRADING</option>
            <option value="LIVE_TRADING">LIVE TRADING</option>
          </select>

          <input
            type="text"
            value={asset === 'ALL' ? '' : asset}
            onChange={(e) => setAsset(e.target.value.trim().toUpperCase() || 'ALL')}
            placeholder="Asset (e.g. BTC/USD)"
            className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-slate-200 placeholder-slate-500"
          />

          <select
            value={result}
            onChange={(e) => setResult(e.target.value)}
            className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-slate-200"
          >
            <option value="ALL">Win & Loss</option>
            <option value="WIN">Wins Only</option>
            <option value="LOSS">Losses Only</option>
            <option value="BREAKEVEN">Breakeven</option>
          </select>

          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-slate-200"
          >
            <option value="ALL">All Strategies</option>
            <option value="trend_following">Trend Following</option>
            <option value="breakout_retest">Breakout / Retest</option>
            <option value="mean_reversion">Mean Reversion</option>
            <option value="structure_reversal">Structure Reversal</option>
            <option value="pullback_continuation">Pullback Continuation</option>
          </select>

          <input
            type="number"
            min={0}
            max={100}
            value={minConf}
            onChange={(e) => setMinConf(e.target.value)}
            placeholder="Min Conf %"
            className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-slate-200 placeholder-slate-500"
          />

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-slate-200"
            title="From Date"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 text-slate-200"
            title="To Date"
          />
        </div>
      </div>

      {/* Trades Table */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">Loading trade history...</div>
        ) : trades.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <History className="mx-auto h-8 w-8 text-slate-600" />
            <div className="text-sm font-semibold text-slate-300">No Closed Trades Match Filters</div>
            <p className="text-xs text-slate-500">
              Completed Paper and Live trades appear here with full entry/exit telemetry, R-multiple, news backdrop, and AI rationale.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#232C3B] bg-[#0D1117] text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-3">Date/Time</th>
                  <th className="px-3 py-3">Mode</th>
                  <th className="px-3 py-3">Asset</th>
                  <th className="px-3 py-3">Side</th>
                  <th className="px-3 py-3 text-right">Entry → Exit</th>
                  <th className="px-3 py-3 text-right">Stop / Target</th>
                  <th className="px-3 py-3 text-right">Size / Risk%</th>
                  <th className="px-3 py-3 text-right">Conf</th>
                  <th className="px-3 py-3 text-right">P/L (R)</th>
                  <th className="px-3 py-3">Result</th>
                  <th className="px-3 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2532]">
                {trades.map((t) => {
                  const open = expandedId === t.id;
                  return (
                    <React.Fragment key={t.id}>
                      <tr
                        onClick={() => setExpandedId(open ? null : t.id)}
                        className="cursor-pointer hover:bg-[#151C26]"
                      >
                        <td className="px-3 py-3 whitespace-nowrap text-slate-400">{formatTime(t.closed_at)}</td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              t.mode === 'LIVE_TRADING'
                                ? 'bg-red-500/15 text-red-400'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {t.mode === 'LIVE_TRADING' ? 'LIVE' : 'PAPER'}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono font-bold text-white">{t.asset}</td>
                        <td
                          className={`px-3 py-3 font-mono font-bold ${
                            t.direction === 'LONG' ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {t.direction}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-slate-200 whitespace-nowrap">
                          {formatMoney(t.entry)} → {formatMoney(t.exit)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-slate-400 whitespace-nowrap">
                          {formatMoney(t.stop_loss)} / {formatMoney(t.take_profit)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-slate-300 whitespace-nowrap">
                          {t.position_size} ({t.risk_percent}%)
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold text-white">{t.confidence}%</td>
                        <td
                          className={`px-3 py-3 text-right font-mono font-bold whitespace-nowrap ${
                            t.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {formatSignedMoney(t.pnl)}{' '}
                          <span className="text-[10px] opacity-80">({t.r_multiple >= 0 ? '+' : ''}{t.r_multiple}R)</span>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                              t.result === 'WIN'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : t.result === 'LOSS'
                                ? 'bg-red-500/15 text-red-400'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {t.result}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-slate-500">
                          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </td>
                      </tr>
                      {open && (
                        <tr className="bg-[#0D1117]">
                          <td colSpan={11} className="p-4 text-xs space-y-2">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                              <div>
                                <div className="text-[10px] uppercase text-slate-500">Strategy & Regime</div>
                                <div className="mt-0.5 text-slate-200">
                                  {t.strategy.replace(/_/g, ' ')} • {t.market_regime}
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] uppercase text-slate-500">News Conditions</div>
                                <div className="mt-0.5 text-slate-300">{t.news_conditions || 'Standard'}</div>
                              </div>
                              <div>
                                <div className="text-[10px] uppercase text-slate-500">Allocation & Fees</div>
                                <div className="mt-0.5 font-mono text-slate-300">
                                  {formatMoney(t.notional_value)} ({t.spend_percent}% spend) • Fees {formatMoney(t.fees || 0)}
                                </div>
                              </div>
                            </div>
                            <div className="rounded-lg border border-[#1E2634] bg-[#11161E] p-3 text-slate-300">
                              <strong className="text-white">AI Trade Rationale:</strong> {t.strategy_reason}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
