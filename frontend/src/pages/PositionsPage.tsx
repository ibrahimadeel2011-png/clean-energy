import React, { useEffect, useState } from 'react';
import { Briefcase, RefreshCw, Shield, Sliders, XCircle } from 'lucide-react';
import { api, formatMoney, formatSignedMoney, formatTime } from '../api/client';
import { OpenPosition, OrderRecord } from '../types';

interface PositionsPageProps {
  onRefreshDashboard: () => Promise<void>;
}

export const PositionsPage: React.FC<PositionsPageProps> = ({ onRefreshDashboard }) => {
  const [positions, setPositions] = useState<OpenPosition[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [modeLabel, setModeLabel] = useState('PAPER_TRADING');
  const [loading, setLoading] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [newStop, setNewStop] = useState('');
  const [stopReason, setStopReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.positions();
      setPositions(res.positions || []);
      setOrders(res.orders || []);
      setModeLabel(res.mode_label || 'PAPER_TRADING');
    } catch (e: any) {
      setFeedback({ type: 'err', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveStop = async (posId: number) => {
    setFeedback(null);
    const val = parseFloat(newStop);
    if (Number.isNaN(val) || val <= 0) {
      setFeedback({ type: 'err', text: 'Enter a valid positive stop-loss price.' });
      return;
    }
    try {
      await api.modifyStop(posId, val, stopReason);
      setEditId(null);
      setNewStop('');
      setStopReason('');
      setFeedback({ type: 'ok', text: 'Stop-loss updated and logged with reason.' });
      await load();
      await onRefreshDashboard();
    } catch (e: any) {
      setFeedback({ type: 'err', text: e.message });
    }
  };

  const handleClosePosition = async (posId: number, asset: string) => {
    if (!window.confirm(`Close open ${asset} position at current market price?`)) return;
    setFeedback(null);
    try {
      const res = await api.closePosition(posId, 'Manual close from Positions page');
      setFeedback({
        type: 'ok',
        text: `Closed ${asset} at ${formatMoney(res.exit_price)} | P/L ${formatSignedMoney(res.pnl)} (${res.r_multiple}R).`,
      });
      await load();
      await onRefreshDashboard();
    } catch (e: any) {
      setFeedback({ type: 'err', text: e.message });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
        <div className="flex items-center gap-2.5">
          <Briefcase className="h-5 w-5 text-emerald-400" />
          <div>
            <h2 className="text-sm font-semibold text-white">Active Position Management ({modeLabel.replace('_', ' ')})</h2>
            <p className="text-xs text-slate-400">
              Continuous protection: automatic Break-Even at TP1, partial profits, conservative trailing stop & structure invalidation checks.
            </p>
          </div>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E2736]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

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

      {/* Open Positions */}
      {positions.length === 0 ? (
        <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-10 text-center space-y-2">
          <Shield className="mx-auto h-8 w-8 text-slate-600" />
          <div className="text-sm font-semibold text-slate-300">No Open Positions</div>
          <p className="mx-auto max-w-md text-xs text-slate-500">
            Capital is preserved in cash. New positions are only opened when the 1H AI Decision Engine passes all 17 confirmation & risk checks.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {positions.map((pos) => (
            <div key={pos.id} className="rounded-xl border border-[#232C3B] bg-[#11161E] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-lg font-bold text-white">{pos.asset}</span>
                    <span
                      className={`rounded px-2.5 py-0.5 font-mono text-xs font-bold ${
                        pos.direction === 'LONG' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {pos.direction}
                    </span>
                    <span className="rounded bg-[#171E29] px-2 py-0.5 text-xs text-slate-300">
                      Conf {pos.confidence}%
                    </span>
                    <span className="rounded bg-[#171E29] px-2 py-0.5 text-xs text-slate-400">
                      {pos.strategy.replace(/_/g, ' ')}
                    </span>
                    {pos.break_even_moved ? (
                      <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                        BREAK-EVEN LOCKED
                      </span>
                    ) : null}
                    {pos.trailing_active ? (
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        TRAILING ACTIVE
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">{pos.reason}</div>
                </div>

                <div className="text-right">
                  <div
                    className={`font-mono text-2xl font-bold tabular-nums ${
                      pos.unrealized_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {formatSignedMoney(pos.unrealized_pnl)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Unrealized P/L • Qty {pos.remaining_quantity} ({formatMoney(pos.notional_value)} / {pos.spend_percent}% spend)
                  </div>
                </div>
              </div>

              {/* Price Levels Grid */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6 rounded-lg border border-[#1E2634] bg-[#0D1117] p-3 font-mono text-xs">
                <div>
                  <div className="font-sans text-[10px] text-slate-500">Entry</div>
                  <div className="mt-0.5 text-white">{formatMoney(pos.entry_price)}</div>
                </div>
                <div>
                  <div className="font-sans text-[10px] text-slate-500">Current</div>
                  <div className="mt-0.5 text-sky-300">{formatMoney(pos.current_price)}</div>
                </div>
                <div>
                  <div className="font-sans text-[10px] text-slate-500">Active Stop Loss</div>
                  <div className="mt-0.5 font-bold text-red-400">{formatMoney(pos.stop_loss)}</div>
                </div>
                <div>
                  <div className="font-sans text-[10px] text-slate-500">TP1 (1R Partial)</div>
                  <div className="mt-0.5 text-emerald-300">
                    {formatMoney(pos.take_profit_1)} {pos.tp1_hit ? '✓' : ''}
                  </div>
                </div>
                <div>
                  <div className="font-sans text-[10px] text-slate-500">TP2 (Target)</div>
                  <div className="mt-0.5 text-emerald-400">{formatMoney(pos.take_profit_2)}</div>
                </div>
                <div>
                  <div className="font-sans text-[10px] text-slate-500">Stop Risk %</div>
                  <div className="mt-0.5 text-amber-300">{pos.risk_percent}%</div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  Opened {formatTime(pos.opened_at)} • Order ID: {pos.broker_order_id || pos.client_order_id}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditId(editId === pos.id ? null : pos.id);
                      setNewStop(String(pos.stop_loss));
                      setStopReason('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3649] bg-[#171E29] px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white"
                  >
                    <Sliders className="h-3.5 w-3.5" /> Adjust Stop Loss
                  </button>
                  <button
                    onClick={() => handleClosePosition(pos.id, pos.asset)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Close Position
                  </button>
                </div>
              </div>

              {/* Modify Stop Loss Form (Mandatory Logged Reason) */}
              {editId === pos.id && (
                <div className="rounded-lg border border-[#2A3649] bg-[#0D1117] p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-white">
                    Modify Stop Loss (Cannot remove or widen beyond initial SL {formatMoney(pos.initial_stop_loss)})
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="number"
                      step="any"
                      value={newStop}
                      onChange={(e) => setNewStop(e.target.value)}
                      placeholder="New stop price"
                      className="rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 font-mono text-xs text-white"
                    />
                    <input
                      type="text"
                      value={stopReason}
                      onChange={(e) => setStopReason(e.target.value)}
                      placeholder="Required reason (e.g. Lock profit below new 1H higher low)"
                      className="sm:col-span-2 rounded-lg border border-[#232C3B] bg-[#11161E] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditId(null)}
                      className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSaveStop(pos.id)}
                      className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Save & Log Modification
                    </button>
                  </div>
                </div>
              )}

              {/* Stop Modification Audit History */}
              {pos.stop_modifications && pos.stop_modifications.length > 0 && (
                <div className="rounded-lg border border-[#1E2634] bg-[#0D1117] p-3">
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Recorded Stop-Loss Modifications
                  </div>
                  <div className="space-y-1 text-xs">
                    {pos.stop_modifications.map((m, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
                        <span>
                          <span className="font-mono text-slate-400">{formatMoney(m.old_stop)}</span> →{' '}
                          <span className="font-mono text-emerald-400">{formatMoney(m.new_stop)}</span> — {m.reason}
                        </span>
                        <span className="text-[10px] text-slate-500">{formatTime(m.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Broker & Paper Orders Table */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
        <h3 className="mb-3 text-sm font-semibold text-white">Order Execution Audit Log (Idempotent Client Order IDs)</h3>
        {orders.length === 0 ? (
          <p className="text-xs text-slate-500">No orders submitted in this mode yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#232C3B] text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Asset</th>
                  <th className="py-2 pr-3">Side</th>
                  <th className="py-2 pr-3 text-right">Qty</th>
                  <th className="py-2 pr-3 text-right">Fill Price</th>
                  <th className="py-2 pr-3 text-right">Notional</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Client Order ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2532] font-mono">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2 pr-3 font-sans text-slate-400">{formatTime(o.created_at)}</td>
                    <td className="py-2 pr-3 font-bold text-white">{o.asset}</td>
                    <td className={`py-2 pr-3 uppercase ${o.side === 'buy' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {o.side}
                    </td>
                    <td className="py-2 pr-3 text-right text-slate-200">{o.quantity}</td>
                    <td className="py-2 pr-3 text-right text-slate-200">{formatMoney(o.filled_price)}</td>
                    <td className="py-2 pr-3 text-right text-slate-200">{formatMoney(o.notional_value)}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          o.status === 'FILLED' || o.status === 'ACCEPTED'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : o.status === 'REJECTED'
                            ? 'bg-red-500/15 text-red-400'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="py-2 text-[10px] text-slate-500">{o.client_order_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
