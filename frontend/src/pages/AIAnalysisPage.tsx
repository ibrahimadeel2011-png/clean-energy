import React, { useEffect, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  ClipboardList,
  Coins,
  Lightbulb,
  Play,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { api, formatMoney, formatSignedMoney, formatTime } from '../api/client';
import { GoldSelectorModal } from '../components/GoldSelectorModal';
import { Phase3IntelligencePanel } from '../components/Phase3IntelligencePanel';
import { DashboardSummary } from '../types';

interface AIAnalysisPageProps {
  summary: DashboardSummary | null;
  initialSymbol?: string;
  onRefreshDashboard: () => Promise<void>;
}

const SCORE_LABELS: Record<string, string> = {
  technical_trend: 'Technical Trend',
  market_structure: 'Market Structure',
  price_action: 'Price Action',
  momentum: 'Momentum',
  volume: 'Volume & Profile',
  multi_timeframe_alignment: 'Multi-Timeframe Agreement',
  news_macro: 'News / Macro Environment',
  volatility_risk: 'Volatility & Risk/Reward',
};

const PROPOSAL_NEXT: Record<string, string | null> = {
  PROPOSED: 'BACKTESTED',
  BACKTESTED: 'PAPER_TESTED',
  PAPER_TESTED: 'REVIEWED',
  REVIEWED: 'APPROVED',
  APPROVED: null,
  REJECTED: null,
};

export const AIAnalysisPage: React.FC<AIAnalysisPageProps> = ({
  summary,
  initialSymbol,
  onRefreshDashboard,
}) => {
  const goldSym = summary?.assets.gold.symbol || '';
  const [subTab, setSubTab] = useState<'pipeline' | 'learning' | 'logs'>('pipeline');
  const [asset, setAsset] = useState(initialSymbol || 'BTC/USD');
  const [pipeline, setPipeline] = useState<any>(null);
  const [learning, setLearning] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [logDecisionFilter, setLogDecisionFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [execLoading, setExecLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [goldModalOpen, setGoldModalOpen] = useState(false);

  useEffect(() => {
    if (initialSymbol) setAsset(initialSymbol);
  }, [initialSymbol]);

  const loadPipeline = async (sym: string, refresh = false) => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await api.latestAnalysis(sym, refresh);
      setPipeline(res.pipeline);
      if (refresh) await onRefreshDashboard();
    } catch (e: any) {
      setMessage({ type: 'err', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const loadLearning = async () => {
    try {
      const res = await api.learning();
      setLearning(res.learning);
    } catch {
      // ignore
    }
  };

  const loadLogs = async () => {
    try {
      const res = await api.logs('ALL', logDecisionFilter, 40);
      setLogs(res.logs || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (subTab === 'pipeline') loadPipeline(asset, false);
    if (subTab === 'learning') loadLearning();
    if (subTab === 'logs') loadLogs();
  }, [subTab, asset, logDecisionFilter]);

  const handleExecuteApproved = async () => {
    setExecLoading(true);
    setMessage(null);
    try {
      const res = await api.executeApproved(asset);
      if (res.executed) {
        setMessage({ type: 'ok', text: res.message || 'Trade executed and confirmed.' });
        await onRefreshDashboard();
      } else {
        setMessage({ type: 'err', text: res.message || 'Trade rejected by risk confirmation.' });
      }
      if (res.pipeline) setPipeline(res.pipeline);
    } catch (e: any) {
      setMessage({ type: 'err', text: e.message });
    } finally {
      setExecLoading(false);
    }
  };

  const handleAdvanceProposal = async (id: number, nextStatus: string) => {
    try {
      await api.advanceProposal(id, nextStatus);
      await loadLearning();
    } catch (e: any) {
      setMessage({ type: 'err', text: e.message });
    }
  };

  const exp = pipeline?.explanation;
  const rv = pipeline?.risk_validation;

  return (
    <div className="space-y-5">
      {/* Sub-navigation & Asset Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#232C3B] bg-[#0D1117] p-1 text-xs font-semibold">
          <button
            onClick={() => setSubTab('pipeline')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
              subTab === 'pipeline' ? 'bg-[#171E29] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Brain className="h-3.5 w-3.5 text-emerald-400" />
            14-Step AI Decision Engine
          </button>
          <button
            onClick={() => setSubTab('learning')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
              subTab === 'learning' ? 'bg-[#171E29] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
            AI Strategy Learning
          </button>
          <button
            onClick={() => setSubTab('logs')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
              subTab === 'logs' ? 'bg-[#171E29] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5 text-sky-400" />
            Technical System Logs
          </button>
        </div>

        {subTab === 'pipeline' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setAsset('BTC/USD')}
              className={`rounded-lg px-3 py-1.5 font-mono text-xs font-bold ${
                asset === 'BTC/USD'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                  : 'bg-[#171E29] text-slate-400 border border-[#232C3B]'
              }`}
            >
              BTC/USD
            </button>
            {goldSym ? (
              <button
                onClick={() => setAsset(goldSym)}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-bold ${
                  asset === goldSym
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                    : 'bg-[#171E29] text-slate-400 border border-[#232C3B]'
                }`}
              >
                {goldSym}
              </button>
            ) : (
              <button
                onClick={() => setGoldModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-300"
              >
                <Coins className="h-3.5 w-3.5" /> Select Gold
              </button>
            )}

            <button
              onClick={() => loadPipeline(asset, true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E2736] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Run Fresh 1H Analysis
            </button>
          </div>
        )}
      </div>

      {/* Phase 3 Institutional Intelligence Engine (Meta-Labeling ML, Cross-Asset Macro, VWAP/POC, Sweeps, Playbook, Bayesian Calibration & Watchdog) */}
      {subTab === 'pipeline' && <Phase3IntelligencePanel asset={asset} />}

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            message.type === 'err'
              ? 'border-red-500/40 bg-red-500/10 text-red-300'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* SUB-TAB 1: LIVE 14-STEP PIPELINE */}
      {subTab === 'pipeline' && pipeline && exp && (
        <div className="space-y-5">
          {/* Top Decision & Human-Readable Explanation Card (Section 14) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-lg font-bold text-white">{pipeline.asset}</span>
                    <span
                      className={`rounded-lg px-3 py-1 font-mono text-xs font-bold ${
                        pipeline.decision === 'LONG'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : pipeline.decision === 'SHORT'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                          : 'bg-slate-800 text-slate-300 border border-slate-700'
                      }`}
                    >
                      DECISION: {pipeline.decision.replace('_', ' ')}
                    </span>
                    <span className="rounded bg-[#171E29] px-2 py-1 text-xs text-slate-300">
                      {pipeline.regime.label}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{exp.reason}</p>
                </div>

                <div className="text-right">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">Confidence</div>
                  <div
                    className={`font-mono text-3xl font-bold tabular-nums ${
                      pipeline.confidence >= 80
                        ? 'text-emerald-400'
                        : pipeline.confidence >= 70
                        ? 'text-sky-400'
                        : pipeline.confidence >= 60
                        ? 'text-amber-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {pipeline.confidence}%
                  </div>
                  <div className="text-[10px] font-semibold text-slate-400">
                    {pipeline.confidence_tier.replace(/_/g, ' ')}
                  </div>
                </div>
              </div>

              {/* Supporting & Blocking Reasons */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3.5">
                  <div className="mb-2 text-xs font-semibold text-emerald-400">Supporting Factors</div>
                  {exp.positives?.length ? (
                    <ul className="space-y-1.5 text-xs text-slate-200">
                      {exp.positives.map((p: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">No strong confirming signals on 1H right now.</p>
                  )}
                </div>

                <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3.5">
                  <div className="mb-2 text-xs font-semibold text-red-400">
                    Rejection / Caution Factors
                  </div>
                  {exp.negatives?.length ? (
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {exp.negatives.slice(0, 7).map((n: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <XCircle className="h-3.5 w-3.5 text-red-400 shrink-0 mt-0.5" />
                          <span>{n}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-emerald-400">All confirmation checks passed cleanly.</p>
                  )}
                </div>
              </div>

              {/* Execution Action */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2634] pt-3">
                <div className="text-xs text-slate-400">
                  Evaluated at {formatTime(pipeline.timestamp)} • Strategy:{' '}
                  <strong className="text-slate-200">{exp.strategy.replace(/_/g, ' ')}</strong>
                </div>
                <button
                  onClick={handleExecuteApproved}
                  disabled={execLoading || pipeline.decision === 'NO_TRADE'}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                >
                  <Play className="h-3.5 w-3.5" />
                  {execLoading
                    ? 'Verifying & Submitting...'
                    : pipeline.decision === 'NO_TRADE'
                    ? 'Execution Locked (NO TRADE)'
                    : `Execute Approved ${pipeline.decision}`}
                </button>
              </div>
            </div>

            {/* Trade Parameters & Sizing Preview */}
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">Calculated Trade Plan</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#1D2532]">
                  <span className="text-slate-400">Candidate Direction</span>
                  <span className="font-mono font-bold text-white">{pipeline.candidate_direction}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#1D2532]">
                  <span className="text-slate-400">Entry Price</span>
                  <span className="font-mono text-white">{formatMoney(exp.entry)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#1D2532]">
                  <span className="text-slate-400">Stop Loss (Required)</span>
                  <span className="font-mono text-red-400">{formatMoney(exp.stop_loss)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#1D2532]">
                  <span className="text-slate-400">TP1 (1R Partial / BE)</span>
                  <span className="font-mono text-emerald-300">{formatMoney(exp.take_profit_1)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#1D2532]">
                  <span className="text-slate-400">TP2 (Primary Target)</span>
                  <span className="font-mono text-emerald-400">{formatMoney(exp.take_profit_2)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#1D2532]">
                  <span className="text-slate-400">Risk / Reward Ratio</span>
                  <span className="font-mono font-bold text-sky-300">
                    {exp.risk_reward ? `1 : ${exp.risk_reward}` : '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#1D2532]">
                  <span className="text-slate-400">Position Size / Spend</span>
                  <span className="font-mono text-white">
                    {exp.position_size || 0} ({formatMoney(exp.notional_value)} / {exp.spend_percent}%)
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-400">Implied Stop Risk</span>
                  <span className="font-mono font-semibold text-amber-300">{exp.risk_percent}% of equity</span>
                </div>
              </div>
              {pipeline.sizing?.notes?.length > 0 && (
                <div className="rounded-lg bg-[#0D1117] border border-[#1E2634] p-2.5 text-[11px] text-slate-400">
                  {pipeline.sizing.notes.join(' ')}
                </div>
              )}
            </div>
          </div>

          {/* 8-Factor Weighted Scoring Breakdown + 14-Step Pipeline */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">8-Factor Weighted AI Scoring (0–100)</h3>
                <span className="font-mono text-xs text-slate-400">Total: {pipeline.confidence}/100</span>
              </div>
              <div className="space-y-3">
                {Object.entries(pipeline.score_breakdown || {}).map(([key, val]: [string, any]) => {
                  const pct = Math.min(100, (val.score / val.max) * 100);
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-slate-200">{SCORE_LABELS[key] || key}</span>
                        <span className="font-mono text-slate-300">
                          {val.score} / {val.max}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#1B2330] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-sky-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{val.detail}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 14-Step Core Decision Pipeline Flow */}
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">14-Step Core Decision Pipeline</h3>
              <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                {(pipeline.pipeline_steps || []).map((st: any) => {
                  const pill =
                    st.status === 'PASS' || st.status === 'EXECUTE'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : st.status === 'BLOCK' || st.status === 'FAIL'
                      ? 'bg-red-500/15 text-red-400'
                      : st.status === 'WARN'
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-slate-800 text-slate-300';
                  return (
                    <div
                      key={st.step}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#1E2634] bg-[#0D1117] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] text-slate-500 mr-2">
                          {String(st.step).padStart(2, '0')}
                        </span>
                        <span className="font-mono font-semibold text-slate-200">{st.name}</span>
                        <div className="truncate text-[11px] text-slate-400 pl-6">{st.summary}</div>
                      </div>
                      <span className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-bold ${pill}`}>
                        {st.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 17-Point Pre-Trade Risk Validation Checklist */}
          {rv && (
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold text-white">
                    Mandatory 17-Point Trade Confirmation & Risk Validation
                  </h3>
                </div>
                <span
                  className={`rounded-full px-3 py-0.5 font-mono text-xs font-bold ${
                    rv.approved ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                  }`}
                >
                  {rv.passed_count} / {rv.total_checks} PASSED
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {(rv.checks || []).map((c: any) => (
                  <div
                    key={c.key}
                    className={`rounded-lg border p-2.5 text-xs ${
                      c.passed
                        ? 'border-emerald-500/20 bg-[#0D1117]'
                        : 'border-red-500/35 bg-red-500/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">{c.label}</span>
                      {c.passed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-400 shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{c.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: AI STRATEGY LEARNING */}
      {subTab === 'learning' && learning && (
        <div className="space-y-5">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
            <strong>Validation Governance Rule:</strong> {learning.policy_notice}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
              <h3 className="mb-2.5 text-sm font-semibold text-emerald-400">Winning Conditions</h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {(learning.winning_conditions || []).map((w: string, i: number) => (
                  <li key={i} className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">{w}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
              <h3 className="mb-2.5 text-sm font-semibold text-red-400">Underperforming Conditions</h3>
              {learning.losing_conditions?.length ? (
                <ul className="space-y-2 text-xs text-slate-300">
                  {learning.losing_conditions.map((l: string, i: number) => (
                    <li key={i} className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">{l}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No deteriorating conditions detected in current sample.</p>
              )}
            </div>
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
              <h3 className="mb-2.5 text-sm font-semibold text-sky-400">Drawdown Patterns</h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {(learning.drawdown_patterns || []).map((d: string, i: number) => (
                  <li key={i} className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">{d}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Performance Breakdown Tables */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {[
              { title: 'Market Regime Performance', rows: learning.market_regime_performance },
              { title: 'Strategy Performance', rows: learning.strategy_performance },
              { title: 'Time-of-Day Performance (UTC)', rows: learning.time_of_day_performance },
              { title: 'Asset Performance', rows: learning.asset_performance },
            ].map((tbl) => (
              <div key={tbl.title} className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
                <h3 className="mb-3 text-sm font-semibold text-white">{tbl.title}</h3>
                {!tbl.rows?.length ? (
                  <p className="text-xs text-slate-500">Run a backtest or complete paper trades to populate analytics.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#232C3B] text-[10px] uppercase text-slate-500">
                        <tr>
                          <th className="py-2">Bucket</th>
                          <th className="py-2 text-right">Trades</th>
                          <th className="py-2 text-right">Win Rate</th>
                          <th className="py-2 text-right">Avg R</th>
                          <th className="py-2 text-right">Net P/L</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1D2532] font-mono">
                        {tbl.rows.map((r: any) => (
                          <tr key={r.bucket}>
                            <td className="py-2 font-sans text-slate-200">{r.bucket}</td>
                            <td className="py-2 text-right text-slate-300">{r.trades}</td>
                            <td className="py-2 text-right text-slate-300">{r.win_rate}%</td>
                            <td className="py-2 text-right text-slate-300">{r.average_R >= 0 ? '+' : ''}{r.average_R}R</td>
                            <td className={`py-2 text-right font-semibold ${r.net_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                              {formatSignedMoney(r.net_pnl)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Validation-Gated Strategy Modification Proposals */}
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5">
            <h3 className="mb-3 text-sm font-semibold text-white">
              Strategy Improvement Proposals (BACKTESTED → PAPER TRADED → REVIEWED → APPROVED)
            </h3>
            {!learning.proposals?.length ? (
              <p className="text-xs text-slate-500">
                No pending strategy refinement proposals. Proposals appear automatically after backtest or paper trade diagnostics identify statistically weaker regimes.
              </p>
            ) : (
              <div className="space-y-3">
                {learning.proposals.map((p: any) => {
                  const next = PROPOSAL_NEXT[p.status];
                  return (
                    <div key={p.id} className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-4 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-white">{p.title}</span>
                        <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                          STAGE: {p.status}
                        </span>
                      </div>
                      <p className="text-slate-400">{p.observation}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {next && (
                          <button
                            onClick={() => handleAdvanceProposal(p.id, next)}
                            className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                          >
                            Mark as {next.replace('_', ' ')}
                          </button>
                        )}
                        {p.status !== 'REJECTED' && p.status !== 'APPROVED' && (
                          <button
                            onClick={() => handleAdvanceProposal(p.id, 'REJECTED')}
                            className="rounded-md border border-red-500/40 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10"
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SYSTEM TECHNICAL LOGS (All 14 audit fields) */}
      {subTab === 'logs' && (
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">AI Analysis Audit Log (Every Evaluation Cycle)</h3>
            <div className="flex items-center gap-2 text-xs">
              <select
                value={logDecisionFilter}
                onChange={(e) => setLogDecisionFilter(e.target.value)}
                className="rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-1.5 text-slate-200"
              >
                <option value="ALL">All Decisions</option>
                <option value="LONG">LONG</option>
                <option value="SHORT">SHORT</option>
                <option value="NO_TRADE">NO_TRADE</option>
              </select>
              <button
                onClick={loadLogs}
                className="rounded-lg border border-[#232C3B] bg-[#171E29] px-3 py-1.5 text-slate-200 hover:text-white"
              >
                Refresh
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#232C3B] text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2.5 pr-3">Timestamp</th>
                  <th className="py-2.5 pr-3">Asset</th>
                  <th className="py-2.5 pr-3">Regime / Trend</th>
                  <th className="py-2.5 pr-3">Indicators (RSI/ADX/ATR%)</th>
                  <th className="py-2.5 pr-3">News</th>
                  <th className="py-2.5 pr-3">Conf</th>
                  <th className="py-2.5 pr-3">Decision</th>
                  <th className="py-2.5">Reason & Execution Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2532]">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-[#151C26]">
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {formatTime(l.timestamp)}
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-bold text-white whitespace-nowrap">{l.asset}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <div className="text-slate-200">{l.market_regime}</div>
                      <div className="text-[10px] text-slate-500">{l.trend}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                      RSI {l.indicators?.rsi ?? '-'} | ADX {l.indicators?.adx ?? '-'} | {l.volatility}%
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-slate-300">{l.news_score}</td>
                    <td className="py-2.5 pr-3 font-mono font-bold text-white">{l.confidence}%</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                          l.decision === 'LONG'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : l.decision === 'SHORT'
                            ? 'bg-red-500/15 text-red-400'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {l.decision}
                      </span>
                    </td>
                    <td className="py-2.5 text-[11px] text-slate-300 max-w-md">
                      <div>{l.reason}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{l.execution_result}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <GoldSelectorModal
        open={goldModalOpen}
        currentSymbol={goldSym}
        onClose={() => setGoldModalOpen(false)}
        onSelected={async (sym) => {
          setAsset(sym);
          await onRefreshDashboard();
        }}
      />
    </div>
  );
};
