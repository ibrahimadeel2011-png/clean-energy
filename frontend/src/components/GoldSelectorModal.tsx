import React, { useEffect, useState } from 'react';
import { Check, Coins, Search, X } from 'lucide-react';
import { api } from '../api/client';
import { GoldInstrument } from '../types';

interface GoldSelectorModalProps {
  open: boolean;
  currentSymbol: string;
  onClose: () => void;
  onSelected: (symbol: string) => void;
}

export const GoldSelectorModal: React.FC<GoldSelectorModalProps> = ({
  open,
  currentSymbol,
  onClose,
  onSelected,
}) => {
  const [instruments, setInstruments] = useState<GoldInstrument[]>([]);
  const [customSymbol, setCustomSymbol] = useState('');
  const [loadingSymbol, setLoadingSymbol] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    api
      .goldInstruments()
      .then((res) => setInstruments(res.instruments || []))
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleSelect = async (sym: string) => {
    const clean = sym.trim().toUpperCase();
    if (!clean) return;
    setLoadingSymbol(clean);
    setError('');
    try {
      const res = await api.selectGoldInstrument(clean);
      onSelected(res.selected_symbol);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not validate symbol.');
    } finally {
      setLoadingSymbol(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-xl border border-[#232C3B] bg-[#11161E] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#232C3B] p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Select Alpaca-Supported Gold Instrument</h3>
              <p className="text-xs text-slate-400">
                The platform never assumes a Gold ticker. Choose the exact Gold ETF or symbol supported by your Alpaca account.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-[#171E29] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {/* Custom Alpaca Symbol Entry */}
          <div className="rounded-lg border border-[#232C3B] bg-[#0D1117] p-4">
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">
              Or Enter Custom Alpaca Symbol
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={customSymbol}
                  onChange={(e) => setCustomSymbol(e.target.value.toUpperCase())}
                  placeholder="e.g. GLD, IAU, GLDM, SGOL..."
                  className="w-full rounded-lg border border-[#232C3B] bg-[#11161E] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                  onKeyDown={(e) => e.key === 'Enter' && handleSelect(customSymbol)}
                />
              </div>
              <button
                onClick={() => handleSelect(customSymbol)}
                disabled={!customSymbol.trim() || loadingSymbol !== null}
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
              >
                {loadingSymbol === customSymbol.trim() ? 'Verifying...' : 'Verify & Select'}
              </button>
            </div>
            {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
          </div>

          {/* Curated Alpaca Gold ETFs */}
          <div>
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-400">
              Popular Alpaca-Supported Gold ETFs
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {instruments.map((inst) => {
                const isSelected = currentSymbol.toUpperCase() === inst.symbol.toUpperCase();
                const isBusy = loadingSymbol === inst.symbol;
                return (
                  <button
                    key={inst.symbol}
                    onClick={() => handleSelect(inst.symbol)}
                    disabled={loadingSymbol !== null}
                    className={`flex flex-col rounded-lg border p-3.5 text-left transition ${
                      isSelected
                        ? 'border-amber-500/60 bg-amber-500/10'
                        : 'border-[#232C3B] bg-[#151B24] hover:border-slate-500 hover:bg-[#1A222D]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white">{inst.symbol}</span>
                        <span className="rounded bg-[#0D1117] px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                          {inst.exchange}
                        </span>
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-amber-400" />}
                      {isBusy && <span className="text-[11px] text-amber-400">Loading...</span>}
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-200">{inst.name}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{inst.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
