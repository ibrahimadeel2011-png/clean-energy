import React, { useState } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { api } from '../api/client';

interface Props {
  open: boolean;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Why did it skip recent trades?',
  'Which timeframe and hour have the best win rate?',
  'Audit my slippage, fees, and execution quality',
  'What macro calendar events are coming up?',
  'Show live BTC order book & funding squeeze risk',
  'Summarize my current risk and open positions',
];

export const AiCopilotDrawer: React.FC<Props> = ({ open, onClose }) => {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Hi Ibrahim — I am your read-only AI Trade Co-Pilot wired directly to your live trades, scan logs, microstructure, slippage auditor, and macro calendar. Pick a quick prompt below or ask anything!',
    },
  ]);

  if (!open) return null;

  const ask = async (q: string) => {
    const clean = q.trim();
    if (!clean || busy) return;
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setInput('');
    setBusy(true);
    try {
      const res = await api.askCopilot(clean);
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer || 'No diagnostic data returned.' }]);
    } catch (e: any) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Diagnostic query failed: ${e.message}` }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[#232C3B] bg-[#0D1117] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#232C3B] bg-[#11161E] px-4 py-3">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">AI Trade Co-Pilot &amp; Diagnostics</h3>
              <p className="text-[11px] text-slate-400">Read-only database analyst • never modifies live rules automatically</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#232C3B] p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Prompts */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#1E2634] bg-[#0B0F15] p-3">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => ask(qp)}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-full border border-[#2A3649] bg-[#11161E] px-2.5 py-1 text-[11px] text-slate-300 hover:border-emerald-500/50 hover:text-white disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3 text-emerald-400" />
              {qp}
            </button>
          ))}
        </div>

        {/* Chat Log */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-xl p-3 whitespace-pre-wrap leading-relaxed ${
                m.role === 'user'
                  ? 'ml-10 border border-sky-500/30 bg-sky-500/10 text-sky-100'
                  : 'mr-6 border border-[#232C3B] bg-[#11161E] text-slate-200'
              }`}
            >
              {m.text}
            </div>
          ))}
          {busy && (
            <div className="mr-6 rounded-xl border border-[#232C3B] bg-[#11161E] p-3 text-slate-400 animate-pulse">
              Auditing your live trades, scan logs, microstructure &amp; macro calendar...
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex items-center gap-2 border-t border-[#232C3B] bg-[#11161E] p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about skipped trades, win rates, slippage, macro news..."
            className="flex-1 rounded-lg border border-[#2A3649] bg-[#0D1117] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> Ask
          </button>
        </form>
      </div>
    </div>
  );
};
