import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Coins,
  Copy,
  Check,
  Globe,
  Newspaper,
  RefreshCw,
  Webhook,
} from 'lucide-react';
import { api, formatMoney, formatTime } from '../api/client';
import { GoldSelectorModal } from '../components/GoldSelectorModal';
import { InteractiveCandleChart } from '../components/InteractiveCandleChart';
import { TradingViewChart } from '../components/TradingViewChart';
import { DashboardSummary } from '../types';

interface MarketsPageProps {
  summary: DashboardSummary | null;
  initialSymbol?: string;
  onRefreshDashboard: () => Promise<void>;
}

const TIMEFRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];
const TF_ROLES: Record<string, string> = {
  '1d': 'Macro Trend',
  '4h': 'Major Structure',
  '1h': 'Primary Setup',
  '30m': 'Intermediate',
  '15m': 'Confirmation',
  '5m': 'Entry Timing',
  '1m': 'Execution Check',
};

export const MarketsPage: React.FC<MarketsPageProps> = ({
  summary,
  initialSymbol,
  onRefreshDashboard,
}) => {
  const goldSym = summary?.assets.gold.symbol || '';
  const [selectedSymbol, setSelectedSymbol] = useState(initialSymbol || 'BTC/USD');
  const [timeframe, setTimeframe] = useState('1h');
  const [snapshot, setSnapshot] = useState<any>(null);
  const [newsData, setNewsData] = useState<any>(null);
  const [tvInfo, setTvInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [goldModalOpen, setGoldModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialSymbol) setSelectedSymbol(initialSymbol);
  }, [initialSymbol]);

  const loadMarketData = async (sym: string, tf: string) => {
    if (!sym) return;
    setLoading(true);
    try {
      const [snapRes, newsRes, tvRes] = await Promise.all([
        api.marketSnapshot(sym, tf),
        api.marketNews(sym),
        api.tvSignals(),
      ]);
      setSnapshot(snapRes);
      setNewsData(newsRes.news);
      setTvInfo(tvRes);
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarketData(selectedSymbol, timeframe);
  }, [selectedSymbol, timeframe]);

  const ta = snapshot?.technical_analysis;
  const quote = snapshot?.quote;
  const mtf = snapshot?.mtf_matrix || {};

  const webhookUrl = `${window.location.origin}/api/markets/tradingview-webhook`;
  const pinePayload = JSON.stringify(
    {
      token: tvInfo?.webhook_token || 'YOUR_TOKEN',
      symbol: selectedSymbol,
      action: '{{strategy.order.action}}',
      timeframe: '1h',
      price: '{{close}}',
      strategy_name: 'TradingView Structure Alert',
    },
    null,
    2
  );

  const copyPayload = () => {
    navigator.clipboard?.writeText(pinePayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Asset & Timeframe Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedSymbol('BTC/USD')}
            className={`rounded-lg px-3.5 py-2 font-mono text-xs font-bold transition ${
              selectedSymbol === 'BTC/USD'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                : 'bg-[#171E29] text-slate-300 border border-[#232C3B] hover:text-white'
            }`}
          >
            BTC/USD
          </button>

          {goldSym ? (
            <button
              onClick={() => setSelectedSymbol(goldSym)}
              className={`rounded-lg px-3.5 py-2 font-mono text-xs font-bold transition ${
                selectedSymbol === goldSym
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  : 'bg-[#171E29] text-slate-300 border border-[#232C3B] hover:text-white'
              }`}
            >
              GOLD ({goldSym})
            </button>
          ) : null}

          <button
            onClick={() => setGoldModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
          >
            <Coins className="h-3.5 w-3.5" />
            {goldSym ? 'Change Gold Symbol' : 'Select Gold Instrument'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
                timeframe === tf
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  : 'bg-[#0D1117] text-slate-400 border border-[#232C3B] hover:text-white'
              }`}
            >
              {tf.toUpperCase()}
            </button>
          ))}
          <button
            onClick={() => loadMarketData(selectedSymbol, timeframe)}
            className="ml-1 rounded-md border border-[#232C3B] bg-[#171E29] p-1.5 text-slate-300 hover:text-white"
            title="Refresh Market Data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Interactive AI Candlestick Chart + Live Market Microstructure */}
      <InteractiveCandleChart
        asset={selectedSymbol}
        availableAssets={[
          'BTC/USD',
          ...(goldSym ? [goldSym] : []),
          ...(summary?.watchlist_cards || []).map((w) => w.symbol).filter(Boolean),
        ]}
        onChangeAsset={setSelectedSymbol}
        initialTimeframe={timeframe}
      />

      {/* Live Quote Banner */}
      {quote && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">Live Price</div>
            <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
              {formatMoney(quote.price, (quote.price || 0) < 10 ? 4 : 2)}
            </div>
          </div>
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">24h Change</div>
            <div
              className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                (quote.change_24h_pct || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {(quote.change_24h_pct || 0) >= 0 ? '+' : ''}
              {Number(quote.change_24h_pct || 0).toFixed(2)}%
            </div>
          </div>
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">Spread</div>
            <div className="mt-1 font-mono text-sm font-semibold text-slate-200 tabular-nums">
              {quote.spread_percent !== null && quote.spread_percent !== undefined
                ? `${Number(quote.spread_percent).toFixed(4)}%`
                : '—'}
            </div>
          </div>
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">RSI (14)</div>
            <div className="mt-1 font-mono text-sm font-semibold text-slate-200 tabular-nums">
              {ta?.valid ? ta.indicators.rsi : '—'}
            </div>
          </div>
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">ADX / ATR%</div>
            <div className="mt-1 font-mono text-sm font-semibold text-slate-200 tabular-nums">
              {ta?.valid ? `${ta.trend.adx} / ${ta.indicators.atr_pct}%` : '—'}
            </div>
          </div>
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">Market Status</div>
            <div className="mt-1 truncate text-xs font-bold text-emerald-400">{quote.market_status}</div>
            <div className="truncate text-[10px] text-slate-500">{quote.source}</div>
          </div>
        </div>
      )}

      {/* Main Chart (AI Structure + Official TradingView Toggle) */}
      <TradingViewChart
        symbol={selectedSymbol}
        tradingviewSymbol={snapshot?.tradingview_symbol || 'COINBASE:BTCUSD'}
        timeframe={timeframe}
        bars={snapshot?.bars || []}
        technicalAnalysis={ta}
      />

      {/* 7-Timeframe Multi-Timeframe Alignment Matrix */}
      <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Multi-Timeframe Analysis Matrix (1H Primary Framework)</h2>
          <span className="text-xs text-slate-400">Higher timeframes outweigh low-timeframe noise</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {['1d', '4h', '1h', '30m', '15m', '5m', '1m'].map((tf) => {
            const d = mtf[tf];
            const isPrimary = tf === '1h';
            const dir = d?.trend || 'N/A';
            const badgeCls =
              dir === 'BULLISH'
                ? 'text-emerald-400'
                : dir === 'BEARISH'
                ? 'text-red-400'
                : 'text-slate-400';
            return (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`rounded-lg border p-3 text-left transition ${
                  isPrimary
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-[#232C3B] bg-[#0D1117] hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-white">{tf.toUpperCase()}</span>
                  {isPrimary && (
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                      PRIMARY
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-500">{TF_ROLES[tf]}</div>
                <div className={`mt-2 text-xs font-bold ${badgeCls}`}>{dir}</div>
                {d?.valid && (
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    RSI {d.rsi} • ADX {d.adx}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Market Structure & Indicators Breakdown */}
      {ta?.valid && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Market Structure & Price Action ({timeframe.toUpperCase()})</h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="text-slate-500">Break of Structure (BOS)</div>
                <div className="mt-0.5 font-mono font-semibold text-white">{ta.market_structure.bos}</div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="text-slate-500">Change of Character (CHOCH)</div>
                <div className="mt-0.5 font-mono font-semibold text-white">{ta.market_structure.choch}</div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="text-slate-500">Support / Demand Zone</div>
                <div className="mt-0.5 font-mono font-semibold text-emerald-400">
                  {formatMoney(ta.market_structure.support)}
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="text-slate-500">Resistance / Supply Zone</div>
                <div className="mt-0.5 font-mono font-semibold text-red-400">
                  {formatMoney(ta.market_structure.resistance)}
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="text-slate-500">Liquidity Sweep / Retest</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-200">
                  {ta.market_structure.liquidity_sweep} / {ta.market_structure.retest}
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="text-slate-500">Price Action Patterns</div>
                <div className="mt-0.5 font-mono font-semibold text-sky-300">
                  {ta.price_action.patterns.length ? ta.price_action.patterns.slice(0, 2).join(', ') : 'Neutral / None'}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Confirmation Indicators & Volume Profile</h3>
              <span className="text-[11px] text-slate-400">Confirmation only — never standalone</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="font-sans text-[10px] text-slate-500">EMA 20 / 50</div>
                <div className="mt-0.5 text-slate-200">
                  {Number(ta.trend.ema20).toFixed(1)} / {Number(ta.trend.ema50).toFixed(1)}
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="font-sans text-[10px] text-slate-500">EMA 100 / 200</div>
                <div className="mt-0.5 text-slate-200">
                  {Number(ta.trend.ema100).toFixed(1)} / {Number(ta.trend.ema200).toFixed(1)}
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="font-sans text-[10px] text-slate-500">VWAP / POC</div>
                <div className="mt-0.5 text-slate-200">
                  {Number(ta.trend.vwap).toFixed(1)} / {Number(ta.indicators.volume_profile.poc).toFixed(1)}
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="font-sans text-[10px] text-slate-500">MACD / Hist</div>
                <div className="mt-0.5 text-slate-200">
                  {ta.indicators.macd} ({ta.indicators.macd_hist >= 0 ? '+' : ''}{ta.indicators.macd_hist})
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="font-sans text-[10px] text-slate-500">Stoch RSI K/D</div>
                <div className="mt-0.5 text-slate-200">
                  {ta.indicators.stoch_rsi_k} / {ta.indicators.stoch_rsi_d}
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1117] p-2.5 border border-[#1E2634]">
                <div className="font-sans text-[10px] text-slate-500">Vol Ratio / BB%</div>
                <div className="mt-0.5 text-slate-200">
                  {ta.indicators.volume_ratio}x / {ta.indicators.bb_width_pct}%
                </div>
              </div>
            </div>
            {ta.indicators.conflicts?.length > 0 && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                <strong>Indicator Conflict Detected:</strong> {ta.indicators.conflicts.join(' • ')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Real-Time News, Macro Benchmarks (DXY / US10Y) & Scheduled Economic Calendar */}
      {newsData && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Newspaper className="h-4 w-4 text-sky-400" />
                <h3 className="text-sm font-semibold text-white">Real-Time News & Macro Intelligence ({selectedSymbol})</h3>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                  newsData.news_risk_score >= 70
                    ? 'bg-red-500/15 text-red-400'
                    : newsData.news_risk_score >= 45
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'bg-emerald-500/15 text-emerald-400'
                }`}
              >
                NEWS RISK: {newsData.news_risk_score}/100 ({newsData.macro_bias})
              </span>
            </div>

            {/* Live Macro Drivers */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(newsData.macro_factors || []).map((f: any, i: number) => (
                <div key={i} className="rounded-lg border border-[#1E2634] bg-[#0D1117] p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-300">{f.factor}</span>
                    <span
                      className={`text-[10px] font-bold ${
                        f.impact === 'BULLISH'
                          ? 'text-emerald-400'
                          : f.impact === 'BEARISH'
                          ? 'text-red-400'
                          : f.impact === 'CAUTION'
                          ? 'text-amber-300'
                          : 'text-slate-400'
                      }`}
                    >
                      {f.impact}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">{f.status}</div>
                </div>
              ))}
            </div>

            {/* Headlines Feed */}
            <div className="max-h-72 overflow-y-auto divide-y divide-[#1D2532] rounded-lg border border-[#1E2634] bg-[#0D1117]">
              {(newsData.headlines || []).map((h: any, idx: number) => (
                <div key={idx} className="p-3 text-xs flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <a
                      href={h.url || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-slate-200 hover:text-emerald-400 leading-snug block"
                    >
                      {h.title}
                    </a>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                      <span>{h.source}</span>
                      <span>•</span>
                      <span>{(h.categories || []).slice(0, 2).join(', ')}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        h.impact === 'HIGH'
                          ? 'bg-red-500/15 text-red-400'
                          : h.impact === 'MEDIUM'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {h.impact}
                    </span>
                    <span
                      className={`text-[10px] font-medium ${
                        h.sentiment === 'BULLISH'
                          ? 'text-emerald-400'
                          : h.sentiment === 'BEARISH'
                          ? 'text-red-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {h.sentiment}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Scheduled Economic Calendar + Official TradingView Webhook */}
          <div className="space-y-4">
            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">Macro Event Blackout Watch</h3>
              </div>
              <div className="space-y-2">
                {(newsData.economic_calendar || []).map((ev: any, idx: number) => (
                  <div key={idx} className="rounded-lg border border-[#1E2634] bg-[#0D1117] p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">{ev.event}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          ev.impact === 'HIGH' ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {ev.impact}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">{formatTime(ev.scheduled_at)}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Webhook className="h-4 w-4 text-sky-400" />
                  <h3 className="text-sm font-semibold text-white">TradingView Webhook</h3>
                </div>
                <button
                  onClick={copyPayload}
                  className="inline-flex items-center gap-1 rounded bg-[#171E29] px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy JSON'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Official TradingView alert webhook endpoint. Alerts add confluence only and never bypass AI confidence or risk checks.
              </p>
              <div className="rounded bg-[#0D1117] border border-[#1E2634] px-2.5 py-1.5 font-mono text-[10px] text-sky-300 break-all">
                POST {webhookUrl}
              </div>
              <pre className="overflow-x-auto rounded bg-[#0D1117] border border-[#1E2634] p-2.5 font-mono text-[10px] text-slate-300">
                {pinePayload}
              </pre>
            </div>
          </div>
        </div>
      )}

      <GoldSelectorModal
        open={goldModalOpen}
        currentSymbol={goldSym}
        onClose={() => setGoldModalOpen(false)}
        onSelected={async (sym) => {
          setSelectedSymbol(sym);
          await onRefreshDashboard();
        }}
      />
    </div>
  );
};
