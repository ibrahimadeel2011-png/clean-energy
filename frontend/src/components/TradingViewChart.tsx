import React, { useMemo, useState } from 'react';
import { BarChart3, ExternalLink } from 'lucide-react';
import { CandleBar } from '../types';

interface TradingViewChartProps {
  symbol: string;
  tradingviewSymbol: string;
  timeframe: string;
  bars: CandleBar[];
  technicalAnalysis?: any;
}

const TV_INTERVAL_MAP: Record<string, string> = {
  '1m': '1',
  '5m': '5',
  '15m': '15',
  '30m': '30',
  '1h': '60',
  '4h': '240',
  '1d': 'D',
};

function calcEmaSeries(closes: number[], span: number): number[] {
  if (!closes.length) return [];
  const k = 2 / (span + 1);
  const out = [closes[0]];
  for (let i = 1; i < closes.length; i++) {
    out.push(closes[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

export const TradingViewChart: React.FC<TradingViewChartProps> = ({
  symbol,
  tradingviewSymbol,
  timeframe,
  bars,
  technicalAnalysis,
}) => {
  const [chartMode, setChartMode] = useState<'native' | 'tradingview'>('native');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const visibleBars = useMemo(() => bars.slice(-90), [bars]);

  const chartData = useMemo(() => {
    if (!visibleBars.length) return null;
    const closes = visibleBars.map((b) => b.close);
    const ema20 = calcEmaSeries(closes, 20);
    const ema50 = calcEmaSeries(closes, 50);
    const highs = visibleBars.map((b) => b.high);
    const lows = visibleBars.map((b) => b.low);
    const vols = visibleBars.map((b) => b.volume || 0);

    const support = technicalAnalysis?.market_structure?.support;
    const resistance = technicalAnalysis?.market_structure?.resistance;
    const vwap = technicalAnalysis?.trend?.vwap;

    let minP = Math.min(...lows);
    let maxP = Math.max(...highs);
    if (support && support > minP * 0.94 && support < maxP * 1.06) minP = Math.min(minP, support);
    if (resistance && resistance > minP * 0.94 && resistance < maxP * 1.06) maxP = Math.max(maxP, resistance);
    const pad = (maxP - minP) * 0.08 || minP * 0.01;
    minP -= pad;
    maxP += pad;

    return {
      ema20,
      ema50,
      minP,
      maxP,
      maxVol: Math.max(...vols, 1),
      support,
      resistance,
      vwap,
    };
  }, [visibleBars, technicalAnalysis]);

  const tvUrl = useMemo(() => {
    const interval = TV_INTERVAL_MAP[timeframe] || '60';
    const params = new URLSearchParams({
      frameElementId: 'tradingview_widget',
      symbol: tradingviewSymbol,
      interval,
      hidesidetoolbar: '0',
      symboledit: '0',
      saveimage: '0',
      toolbarbg: '#0D1117',
      studies: '[]',
      theme: 'dark',
      style: '1',
      timezone: 'Etc/UTC',
      withdateranges: '1',
      allow_symbol_change: '0',
    });
    return `https://s3.tradingview.com/widgetembed/?${params.toString()}`;
  }, [tradingviewSymbol, timeframe]);

  const activeBar = hoverIdx !== null && visibleBars[hoverIdx] ? visibleBars[hoverIdx] : visibleBars[visibleBars.length - 1];

  return (
    <div className="rounded-xl border border-[#232C3B] bg-[#11161E] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232C3B] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4 text-emerald-400" />
            <span className="font-mono text-sm font-semibold text-white">{symbol}</span>
            <span className="rounded bg-[#171E29] px-1.5 py-0.5 font-mono text-xs text-slate-300">
              {timeframe.toUpperCase()}
            </span>
          </div>
          {activeBar && chartMode === 'native' && (
            <div className="hidden md:flex items-center gap-3 font-mono text-xs text-slate-400 tabular-nums">
              <span>O <strong className="text-slate-200">{activeBar.open.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></span>
              <span>H <strong className="text-emerald-400">{activeBar.high.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></span>
              <span>L <strong className="text-red-400">{activeBar.low.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></span>
              <span>C <strong className="text-white">{activeBar.close.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-[#232C3B] bg-[#0D1117] p-0.5 text-xs">
            <button
              onClick={() => setChartMode('native')}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                chartMode === 'native' ? 'bg-[#1D2736] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              AI Structure Chart
            </button>
            <button
              onClick={() => setChartMode('tradingview')}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                chartMode === 'tradingview' ? 'bg-[#1D2736] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              TradingView Official
            </button>
          </div>
          <a
            href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tradingviewSymbol)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-[#232C3B] bg-[#171E29] px-2.5 py-1 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
            title="Open in TradingView"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">TV</span>
          </a>
        </div>
      </div>

      {chartMode === 'tradingview' ? (
        <div className="h-[430px] w-full bg-[#090C10]">
          <iframe
            title={`TradingView ${tradingviewSymbol}`}
            src={tvUrl}
            className="h-full w-full border-0"
            allowFullScreen
          />
        </div>
      ) : !chartData ? (
        <div className="flex h-[430px] items-center justify-center text-sm text-slate-400">
          Loading live candle data...
        </div>
      ) : (
        <div className="relative bg-[#0B0F15] p-3">
          {/* Legend */}
          <div className="mb-2 flex flex-wrap items-center gap-4 px-2 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-sky-400 inline-block" /> EMA 20</span>
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-amber-400 inline-block" /> EMA 50</span>
            {chartData.vwap && <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-purple-400 inline-block" /> VWAP</span>}
            {chartData.resistance && (
              <span className="flex items-center gap-1.5 text-red-400">
                <span className="h-0.5 w-3 border-t border-dashed border-red-400 inline-block" /> Resistance ${Number(chartData.resistance).toLocaleString()}
              </span>
            )}
            {chartData.support && (
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="h-0.5 w-3 border-t border-dashed border-emerald-400 inline-block" /> Support ${Number(chartData.support).toLocaleString()}
              </span>
            )}
          </div>

          <svg
            viewBox="0 0 920 385"
            className="h-[385px] w-full select-none"
            onMouseLeave={() => setHoverIdx(null)}
          >
            {(() => {
              const W = 920;
              const H = 385;
              const padLeft = 10;
              const padRight = 76;
              const padTop = 14;
              const priceH = 290;
              const volTop = 315;
              const volH = 52;
              const plotW = W - padLeft - padRight;
              const n = visibleBars.length;
              const step = plotW / Math.max(n, 1);
              const candleW = Math.max(2.5, Math.min(8, step * 0.65));
              const yPrice = (p: number) =>
                padTop + ((chartData.maxP - p) / Math.max(chartData.maxP - chartData.minP, 1e-9)) * priceH;

              const gridPrices = Array.from({ length: 5 }, (_, i) => {
                return chartData.maxP - ((chartData.maxP - chartData.minP) * i) / 4;
              });

              const linePath = (series: number[]) =>
                series
                  .map((v, i) => `${i === 0 ? 'M' : 'L'} ${(padLeft + i * step + step / 2).toFixed(1)} ${yPrice(v).toFixed(1)}`)
                  .join(' ');

              return (
                <>
                  {/* Horizontal Grid & Right Axis */}
                  {gridPrices.map((gp, idx) => {
                    const y = yPrice(gp);
                    return (
                      <g key={idx}>
                        <line x1={padLeft} y1={y} x2={W - padRight} y2={y} stroke="#1B2330" strokeWidth="1" />
                        <text x={W - padRight + 6} y={y + 4} fill="#8B949E" fontSize="10.5" fontFamily="monospace">
                          {gp >= 1000 ? gp.toLocaleString(undefined, { maximumFractionDigits: 0 }) : gp.toFixed(2)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Support & Resistance Structural Levels */}
                  {chartData.resistance && chartData.resistance <= chartData.maxP && chartData.resistance >= chartData.minP && (
                    <line
                      x1={padLeft}
                      y1={yPrice(chartData.resistance)}
                      x2={W - padRight}
                      y2={yPrice(chartData.resistance)}
                      stroke="#EF4444"
                      strokeOpacity="0.65"
                      strokeDasharray="5 4"
                      strokeWidth="1.2"
                    />
                  )}
                  {chartData.support && chartData.support <= chartData.maxP && chartData.support >= chartData.minP && (
                    <line
                      x1={padLeft}
                      y1={yPrice(chartData.support)}
                      x2={W - padRight}
                      y2={yPrice(chartData.support)}
                      stroke="#10B981"
                      strokeOpacity="0.65"
                      strokeDasharray="5 4"
                      strokeWidth="1.2"
                    />
                  )}
                  {chartData.vwap && chartData.vwap <= chartData.maxP && chartData.vwap >= chartData.minP && (
                    <line
                      x1={padLeft}
                      y1={yPrice(chartData.vwap)}
                      x2={W - padRight}
                      y2={yPrice(chartData.vwap)}
                      stroke="#A855F7"
                      strokeOpacity="0.55"
                      strokeDasharray="2 3"
                      strokeWidth="1.2"
                    />
                  )}

                  {/* EMA 20 & EMA 50 */}
                  <path d={linePath(chartData.ema50)} fill="none" stroke="#F59E0B" strokeWidth="1.5" strokeOpacity="0.85" />
                  <path d={linePath(chartData.ema20)} fill="none" stroke="#38BDF8" strokeWidth="1.5" strokeOpacity="0.9" />

                  {/* Candles & Volume */}
                  {visibleBars.map((b, i) => {
                    const cx = padLeft + i * step + step / 2;
                    const up = b.close >= b.open;
                    const color = up ? '#10B981' : '#EF4444';
                    const yHigh = yPrice(b.high);
                    const yLow = yPrice(b.low);
                    const yOpen = yPrice(b.open);
                    const yClose = yPrice(b.close);
                    const bodyTop = Math.min(yOpen, yClose);
                    const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
                    const vH = ((b.volume || 0) / chartData.maxVol) * volH;

                    return (
                      <g key={i} onMouseEnter={() => setHoverIdx(i)}>
                        <rect
                          x={padLeft + i * step}
                          y={padTop}
                          width={step}
                          height={H - padTop}
                          fill="transparent"
                        />
                        {hoverIdx === i && (
                          <line x1={cx} y1={padTop} x2={cx} y2={volTop + volH} stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
                        )}
                        <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth="1.15" />
                        <rect
                          x={cx - candleW / 2}
                          y={bodyTop}
                          width={candleW}
                          height={bodyH}
                          fill={color}
                          rx="0.8"
                        />
                        <rect
                          x={cx - candleW / 2}
                          y={volTop + volH - vH}
                          width={candleW}
                          height={Math.max(1, vH)}
                          fill={color}
                          fillOpacity="0.28"
                        />
                      </g>
                    );
                  })}

                  {/* Last Price Tag */}
                  {(() => {
                    const last = visibleBars[visibleBars.length - 1];
                    const y = yPrice(last.close);
                    const up = last.close >= last.open;
                    return (
                      <g>
                        <rect x={W - padRight + 2} y={y - 9} width={70} height={18} rx="4" fill={up ? '#059669' : '#DC2626'} />
                        <text x={W - padRight + 7} y={y + 3.5} fill="#FFFFFF" fontSize="10" fontWeight="600" fontFamily="monospace">
                          {last.close >= 1000 ? last.close.toFixed(0) : last.close.toFixed(2)}
                        </text>
                      </g>
                    );
                  })()}
                </>
              );
            })()}
          </svg>
        </div>
      )}
    </div>
  );
};
