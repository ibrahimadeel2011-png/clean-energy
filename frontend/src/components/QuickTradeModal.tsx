import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck, X, Zap } from 'lucide-react';
import { api, formatMoney } from '../api/client';

interface Props {
  open: boolean;
  defaultAsset?: string;
  availableAssets?: string[];
  onClose: () => void;
  onExecuted: () => Promise<void>;
}

export const QuickTradeModal: React.FC<Props> = ({
  open,
  defaultAsset = 'BTC/USD',
  availableAssets = ['BTC/USD', 'GLD', 'ETH/USD'],
  onClose,
  onExecuted,
}) => {
  const [asset, setAsset] = useState(defaultAsset);
  const [direction, setDirection] = useState<'LONG' | 'SHORT'>('LONG');
  const [spendPct, setSpendPct] = useState(25);
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [timeframe, setTimeframe] = useState('1h');
  const [note, setNote] = useState('');

  const [preview, setPreview] = useState<any>(null);
  const [loadingPrev, setLoadingPrev] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const runPreview = async () => {
    setLoadingPrev(true);
    setError('');
    try {
      const res = await api.manualTradePreview({
        asset,
        direction,
        spend_percent: spendPct,
        stop_loss: stopLoss ? Number(stopLoss) : null,
        take_profit: takeProfit ? Number(takeProfit) : null,
        timeframe,
        note,
      });
      setPreview(res);
    } catch (e: any) {
      setPreview(null);
      setError(e.message || 'Unable to preview trade.');
    } finally {
      setLoadingPrev(false);
    }
  };

  useEffect(() => {
    if (open) {
      setSuccessMsg('');
      setError('');
      runPreview();
    }
  }, [open, asset, direction]);

  if (!open) return null;

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.manualTradeExecute({
        asset,
        direction,
        spend_percent: spendPct,
        stop_loss: stopLoss ? Number(stopLoss) : preview?.stop_loss,
        take_profit: takeProfit ? Number(takeProfit) : preview?.take_profit_2,
        timeframe,
        note,
      });
      setSuccessMsg(
        `Order ${res.status || 'EXECUTED'} (${direction} ${asset}) via ${res.routed_broker?.broker_name || 'Active Broker'} with mandatory Stop-Loss protection!`
      );
      await onExecuted();
    } catch (e: any) {
      setError(e.message || 'Trade blocked by risk guardrails.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xl rounded-2xl border border-[#2A3649] bg-[#11161E] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">Hybrid Quick-Trade Ticket (Auto-Risk Guarded)</h3>
              <p className="text-[11px] text-slate-400">
                Mandatory Stop-Loss, Smart Broker Routing, Native Broker Bracket &amp; 8-Point Risk Validation enforced.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-[#232C3B] p-1.5 text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Direction Toggle */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => { setDirection('LONG'); setStopLoss(''); setTakeProfit(''); }}
            className={`rounded-xl border py-2.5 text-xs font-bold transition ${
              direction === 'LONG'
                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                : 'border-[#232C3B] bg-[#0D1117] text-slate-400 hover:text-white'
            }`}
          >
            BUY / LONG
          </button>
          <button
            type="button"
            onClick={() => { setDirection('SHORT'); setStopLoss(''); setTakeProfit(''); }}
            className={`rounded-xl border py-2.5 text-xs font-bold transition ${
              direction === 'SHORT'
                ? 'border-red-500 bg-red-500/20 text-red-300'
                : 'border-[#232C3B] bg-[#0D1117] text-slate-400 hover:text-white'
            }`}
          >
            SELL / SHORT
          </button>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-xs">
          <div>
            <label className="mb-1 block text-slate-400">Asset Symbol</label>
            <input
              type="text"
              list="quick-trade-assets"
              value={asset}
              onChange={(e) => setAsset(e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
            <datalist id="quick-trade-assets">
              {availableAssets.map((a) => <option key={a} value={a} />)}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block text-slate-400">Capital Spend (%)</label>
            <input
              type="number"
              min={1}
              max={50}
              value={spendPct}
              onChange={(e) => setSpendPct(Number(e.target.value))}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-slate-400">Timeframe Tag</label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            >
              {['1m', '5m', '15m', '30m', '1h', '4h', '1d'].map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-red-300">Stop Loss (blank = auto 1.5%)</label>
            <input
              type="number"
              step="any"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              placeholder={preview ? String(preview.stop_loss) : 'Auto'}
              className="w-full rounded-lg border border-red-500/35 bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-emerald-300">Take Profit (blank = 1:2 R:R)</label>
            <input
              type="number"
              step="any"
              value={takeProfit}
              onChange={(e) => setTakeProfit(e.target.value)}
              placeholder={preview ? String(preview.take_profit_2) : 'Auto'}
              className="w-full rounded-lg border border-emerald-500/35 bg-[#0D1117] px-2.5 py-2 font-mono text-white"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={runPreview}
              disabled={loadingPrev}
              className="w-full rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-2 font-semibold text-sky-300 hover:bg-sky-500/25"
            >
              {loadingPrev ? 'Checking...' : 'Recalculate Risk'}
            </button>
          </div>
        </div>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional trade thesis note (logged in your journal)..."
          className="w-full rounded-lg border border-[#232C3B] bg-[#0D1117] px-3 py-2 text-xs text-white placeholder-slate-500"
        />

        {/* Live Guardrail Preview */}
        {preview && (
          <div className="rounded-xl border border-[#232C3B] bg-[#0D1117] p-3.5 space-y-2.5 text-xs">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono">
              <div>
                <div className="text-[10px] text-slate-500">LIVE ENTRY</div>
                <div className="font-bold text-white">{formatMoney(preview.entry)}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">QTY / NOTIONAL</div>
                <div className="font-bold text-sky-300">{preview.sizing?.quantity} ({formatMoney(preview.sizing?.notional_value)})</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">SL / TP2 (R:R)</div>
                <div className="font-bold text-emerald-300">1:{preview.risk_reward}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">ROUTED BROKER</div>
                <div className="font-bold text-amber-300 truncate">{preview.routed_broker?.broker_name}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 pt-1 border-t border-[#1E2634]">
              {(preview.guardrails || []).map((g: any) => (
                <div key={g.name} className="flex items-center gap-1.5 text-[11px]">
                  {g.passed ? (
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5 text-red-400 shrink-0" />
                  )}
                  <span className={g.passed ? 'text-slate-300' : 'text-red-300 font-semibold'}>
                    {g.name}: {g.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</div>
        )}
        {successMsg && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {successMsg}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#232C3B] px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !preview?.approved}
            className={`rounded-lg px-5 py-2 text-xs font-bold text-white disabled:opacity-40 ${
              direction === 'LONG' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
            }`}
          >
            {submitting ? 'Submitting...' : `Execute Guarded ${direction} (${asset})`}
          </button>
        </div>
      </div>
    </div>
  );
};
