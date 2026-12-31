import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Layers, RefreshCw, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { api, formatMoney } from '../api/client';

interface Candle {
  t: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
  ema20: number | null;
  ema50: number | null;
  ema200: number | null;
  vwap?: number | null;
}

interface ChartProps {
  asset: string;
  availableAssets?: string[];
  onChangeAsset?: (asset: string) => void;
  initialTimeframe?: string;
  height?: number;
}

const TFS = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];

export const InteractiveCandleChart: React.FC<ChartProps> = ({
  asset,
  availableAssets = ['BTC/USD'],
  onChangeAsset,
  initialTimeframe = '1h',
  height = 350,
}) => {
  const [tf, setTf] = useState(initialTimeframe);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Overlays
  const [showEmas, setShowEmas] = useState(true);
  const [showZones, setShowZones] = useState(true);
  const [showLevels, setShowLevels] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);

  // Pan / zoom state
  const [visibleCount, setVisibleCount] = useState(80);
  const [panOffset, setPanOffset] = useState(0); // 0 = pinned to newest candle
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const dragStartRef = useRef<{ x: number; startOffset: number } | null>(null);

  const loadChart = async (sym: string, timeframe: string) => {
    setLoading(true);
    try {
      const res = await api.chartData(sym, timeframe, 180);
      setData(res);
      setPanOffset(0);
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (asset) loadChart(asset, tf);
  }, [asset, tf]);

  const candles: Candle[] = data?.candles || [];
  const viewCandles = useMemo(() => {
    if (!candles.length) return [];
    const count = Math.min(candles.length, Math.max(20, visibleCount));
    const maxOffset = Math.max(0, candles.length - count);
    const clampedOffset = Math.min(maxOffset, Math.max(0, panOffset));
    const endIdx = candles.length - clampedOffset;
    const startIdx = Math.max(0, endIdx - count);
    return candles.slice(startIdx, endIdx);
  }, [candles, visibleCount, panOffset]);

  const W = 960;
  const H = height;
  const padL = 12;
  const padR = 78;
  const padT = 18;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const { minP, maxP } = useMemo(() => {
    if (!viewCandles.length) return { minP: 0, maxP: 1 };
    let lo = Infinity;
    let hi = -Infinity;
    for (const c of viewCandles) {
      if (c.l < lo) lo = c.l;
      if (c.h > hi) hi = c.h;
      if (showEmas) {
        if (c.ema20 && c.ema20 < lo) lo = c.ema20;
        if (c.ema20 && c.ema20 > hi) hi = c.ema20;
        if (c.ema50 && c.ema50 < lo) lo = c.ema50;
        if (c.ema50 && c.ema50 > hi) hi = c.ema50;
      }
    }
    if (showLevels && data?.levels) {
      for (const lv of [data.levels.entry, data.levels.stop_loss, data.levels.tp1, data.levels.tp2]) {
        if (typeof lv === 'number' && lv > 0 && Math.abs(lv - viewCandles[viewCandles.length - 1].c) / viewCandles[viewCandles.length - 1].c < 0.15) {
          lo = Math.min(lo, lv);
          hi = Math.max(hi, lv);
        }
      }
    }
    const span = Math.max(hi - lo, hi * 0.002, 0.0001);
    return { minP: lo - span * 0.08, maxP: hi + span * 0.08 };
  }, [viewCandles, showEmas, showLevels, data?.levels]);

  const yOf = (price: number) => padT + ((maxP - price) / Math.max(maxP - minP, 1e-9)) * plotH;
  const xStep = viewCandles.length > 0 ? plotW / viewCandles.length : 1;
  const xOf = (i: number) => padL + i * xStep + xStep / 2;

  const buildEmaPath = (key: 'ema20' | 'ema50' | 'ema200' | 'vwap') => {
    let d = '';
    viewCandles.forEach((c, i) => {
      const val = c[key];
      if (val !== null && val !== undefined) {
        const y = yOf(val);
        if (y >= padT - 40 && y <= H - padB + 40) {
          d += `${d ? ' L' : 'M'} ${xOf(i).toFixed(1)} ${y.toFixed(1)}`;
        }
      }
    });
    return d;
  };

  const hovered = hoverIdx !== null && viewCandles[hoverIdx] ? viewCandles[hoverIdx] : viewCandles[viewCandles.length - 1];
  const micro = data?.microstructure;
  const ob = micro?.order_book;
  const dv = micro?.derivatives;

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setVisibleCount((prev) => Math.max(24, Math.min(180, prev + (e.deltaY > 0 ? 12 : -12))));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    dragStartRef.current = { x: e.clientX, startOffset: panOffset };
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const idx = Math.floor((relX - padL) / Math.max(xStep, 0.01));
    if (idx >= 0 && idx < viewCandles.length) setHoverIdx(idx);
    else setHoverIdx(null);

    if (dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const barShift = Math.round(dx / 8);
      setPanOffset(Math.max(0, Math.min(Math.max(0, candles.length - 20), dragStartRef.current.startOffset + barShift)));
    }
  };

  const handleMouseUp = () => {
    dragStartRef.current = null;
  };

  const decimals = (hovered?.c || 0) < 10 ? 4 : 2;

  return (
    <div className="rounded-xl border border-[#232C3B] bg-[#11161E] p-4 space-y-3">
      {/* Chart Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Activity className="h-4 w-4 text-emerald-400" />
          <span className="text-sm font-bold text-white">Interactive Candlestick Chart &amp; AI Overlays</span>
          {onChangeAsset && availableAssets.length > 1 ? (
            <select
              value={asset}
              onChange={(e) => onChangeAsset(e.target.value)}
              className="rounded-lg border border-[#2A3649] bg-[#0D1117] px-2.5 py-1 font-mono text-xs font-bold text-emerald-300"
            >
              {availableAssets.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          ) : (
            <span className="rounded bg-[#171E29] px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">{asset}</span>
          )}

          {/* Timeframe Selector */}
          <div className="flex rounded-lg border border-[#232C3B] bg-[#0D1117] p-0.5">
            {TFS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTf(t)}
                className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold uppercase transition ${
                  tf === t ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Overlay Toggles + Zoom Controls */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setShowEmas((v) => !v)}
            className={`rounded border px-2 py-1 font-semibold ${showEmas ? 'border-sky-500/50 bg-sky-500/15 text-sky-300' : 'border-[#232C3B] text-slate-500'}`}
          >
            EMAs
          </button>
          <button
            type="button"
            onClick={() => setShowZones((v) => !v)}
            className={`rounded border px-2 py-1 font-semibold ${showZones ? 'border-amber-500/50 bg-amber-500/15 text-amber-300' : 'border-[#232C3B] text-slate-500'}`}
          >
            S/R Zones
          </button>
          <button
            type="button"
            onClick={() => setShowLevels((v) => !v)}
            className={`rounded border px-2 py-1 font-semibold ${showLevels ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300' : 'border-[#232C3B] text-slate-500'}`}
          >
            Entry/SL/TP
          </button>
          <button
            type="button"
            onClick={() => setShowMarkers((v) => !v)}
            className={`rounded border px-2 py-1 font-semibold ${showMarkers ? 'border-purple-500/50 bg-purple-500/15 text-purple-300' : 'border-[#232C3B] text-slate-500'}`}
          >
            Trades
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount((v) => Math.max(24, v - 16))}
            className="rounded border border-[#232C3B] bg-[#0D1117] p-1 text-slate-300 hover:text-white"
            title="Zoom In"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount((v) => Math.min(180, v + 16))}
            className="rounded border border-[#232C3B] bg-[#0D1117] p-1 text-slate-300 hover:text-white"
            title="Zoom Out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => { setVisibleCount(80); setPanOffset(0); }}
            className="rounded border border-[#232C3B] bg-[#0D1117] p-1 text-slate-300 hover:text-white"
            title="Reset Zoom/Pan"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => loadChart(asset, tf)}
            className="rounded border border-[#232C3B] bg-[#0D1117] p-1 text-slate-300 hover:text-white"
            title="Refresh Candles"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Live OHLCV + EMA Readout Bar */}
      {hovered && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-[#1E2634] bg-[#0D1117] px-3 py-1.5 font-mono text-[11px] text-slate-300">
          <span className="text-slate-400">{hovered.t?.slice(0, 16).replace('T', ' ')}</span>
          <span>O <strong className="text-white">{formatMoney(hovered.o, decimals)}</strong></span>
          <span>H <strong className="text-emerald-400">{formatMoney(hovered.h, decimals)}</strong></span>
          <span>L <strong className="text-red-400">{formatMoney(hovered.l, decimals)}</strong></span>
          <span>C <strong className={hovered.c >= hovered.o ? 'text-emerald-400' : 'text-red-400'}>{formatMoney(hovered.c, decimals)}</strong></span>
          {showEmas && hovered.ema20 && <span className="text-sky-400">EMA20 {formatMoney(hovered.ema20, decimals)}</span>}
          {showEmas && hovered.ema50 && <span className="text-amber-400">EMA50 {formatMoney(hovered.ema50, decimals)}</span>}
          {showEmas && hovered.ema200 && <span className="text-purple-400">EMA200 {formatMoney(hovered.ema200, decimals)}</span>}
        </div>
      )}

      {/* Interactive SVG Candlestick Viewport */}
      <div className="relative overflow-hidden rounded-lg border border-[#1E2634] bg-[#0A0E14] select-none">
        {viewCandles.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-xs text-slate-500">
            {loading ? `Loading ${asset} ${tf.toUpperCase()} candles...` : 'No candle bars available for this timeframe.'}
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto cursor-crosshair"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={() => { handleMouseUp(); setHoverIdx(null); }}
          >
            {/* Horizontal Price Grid */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const p = maxP - frac * (maxP - minP);
              const y = padT + frac * plotH;
              return (
                <g key={frac}>
                  <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#1B2330" strokeWidth="1" />
                  <text x={W - padR + 6} y={y + 3} fill="#64748B" fontSize="10" fontFamily="monospace">
                    {formatMoney(p, decimals)}
                  </text>
                </g>
              );
            })}

            {/* Support / Resistance Liquidity Zones */}
            {showZones && (data?.zones || []).map((z: any, i: number) => {
              const y = yOf(z.price);
              if (y < padT || y > H - padB) return null;
              const col = z.type === 'RESISTANCE' ? '#F87171' : z.type === 'SUPPORT' ? '#34D399' : '#FBBF24';
              return (
                <g key={`z-${i}`}>
                  <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={col} strokeWidth="1" strokeDasharray="3 4" opacity="0.55" />
                  <text x={padL + 4} y={y - 3} fill={col} fontSize="9" fontFamily="monospace" opacity="0.85">
                    {z.type}: {formatMoney(z.price, decimals)}
                  </text>
                </g>
              );
            })}

            {/* Active Position or Latest AI Setup Entry / SL / TP1 / TP2 Lines */}
            {showLevels && data?.levels && [
              { key: 'TP2', val: data.levels.tp2, col: '#10B981' },
              { key: 'TP1', val: data.levels.tp1, col: '#34D399' },
              { key: `${data.levels.direction} ENTRY`, val: data.levels.entry, col: '#38BDF8' },
              { key: 'STOP LOSS', val: data.levels.stop_loss, col: '#EF4444' },
            ].map((lv) => {
              if (!lv.val) return null;
              const y = yOf(lv.val);
              if (y < padT - 4 || y > H - padB + 4) return null;
              return (
                <g key={lv.key}>
                  <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={lv.col} strokeWidth="1.4" strokeDasharray="6 3" />
                  <rect x={W - padR + 2} y={y - 7} width="74" height="14" rx="3" fill={lv.col} opacity="0.9" />
                  <text x={W - padR + 5} y={y + 3} fill="#0A0E14" fontSize="9" fontWeight="bold" fontFamily="monospace">
                    {lv.key.slice(0, 9)}
                  </text>
                </g>
              );
            })}

            {/* EMA 20 / 50 / 200 + Institutional Session VWAP Line */}
            {showEmas && (
              <>
                <path d={buildEmaPath('ema200')} fill="none" stroke="#C084FC" strokeWidth="1.4" opacity="0.85" />
                <path d={buildEmaPath('ema50')} fill="none" stroke="#FBBF24" strokeWidth="1.3" opacity="0.9" />
                <path d={buildEmaPath('ema20')} fill="none" stroke="#38BDF8" strokeWidth="1.3" opacity="0.95" />
                <path d={buildEmaPath('vwap')} fill="none" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="5 3" opacity="0.95" />
              </>
            )}

            {/* Candlesticks */}
            {viewCandles.map((c, i) => {
              const cx = xOf(i);
              const bw = Math.max(2, Math.min(10, xStep * 0.68));
              const up = c.c >= c.o;
              const col = up ? '#10B981' : '#EF4444';
              const yH = yOf(c.h);
              const yL = yOf(c.l);
              const yO = yOf(c.o);
              const yC = yOf(c.c);
              const bodyTop = Math.min(yO, yC);
              const bodyH = Math.max(1.2, Math.abs(yO - yC));
              return (
                <g key={c.t + i}>
                  <line x1={cx} y1={yH} x2={cx} y2={yL} stroke={col} strokeWidth="1.1" />
                  <rect x={cx - bw / 2} y={bodyTop} width={bw} height={bodyH} fill={col} rx="0.8" />
                </g>
              );
            })}

            {/* Historical BUY (▲) / SELL (▼) Trade Markers */}
            {showMarkers && (data?.markers || []).map((m: any) => {
              const idx = viewCandles.findIndex((c) => c.t.slice(0, 13) === String(m.timestamp || '').slice(0, 13));
              if (idx < 0) return null;
              const cx = xOf(idx);
              const isBuy = m.direction === 'LONG';
              const cy = isBuy ? yOf(viewCandles[idx].l) + 11 : yOf(viewCandles[idx].h) - 11;
              return (
                <text
                  key={`mk-${m.id}`}
                  x={cx}
                  y={Math.max(padT + 10, Math.min(H - padB - 4, cy))}
                  textAnchor="middle"
                  fill={isBuy ? '#34D399' : '#F87171'}
                  fontSize="11"
                  fontWeight="bold"
                >
                  {isBuy ? '▲' : '▼'}
                </text>
              );
            })}

            {/* Hover Crosshair */}
            {hoverIdx !== null && viewCandles[hoverIdx] && (
              <g pointerEvents="none">
                <line x1={xOf(hoverIdx)} y1={padT} x2={xOf(hoverIdx)} y2={H - padB} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
                <line x1={padL} y1={yOf(viewCandles[hoverIdx].c)} x2={W - padR} y2={yOf(viewCandles[hoverIdx].c)} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
              </g>
            )}

            {/* X-Axis Timestamps */}
            {[0, Math.floor(viewCandles.length * 0.25), Math.floor(viewCandles.length * 0.5), Math.floor(viewCandles.length * 0.75), viewCandles.length - 1]
              .filter((idx, pos, arr) => idx >= 0 && idx < viewCandles.length && arr.indexOf(idx) === pos)
              .map((idx) => (
                <text key={`xt-${idx}`} x={xOf(idx)} y={H - 8} textAnchor="middle" fill="#64748B" fontSize="9.5" fontFamily="monospace">
                  {viewCandles[idx].t.slice(5, 16).replace('T', ' ')}
                </text>
              ))}
          </svg>
        )}
      </div>

      {/* Live Market Microstructure Strip (L2 Order Book + Perpetual Funding & Open Interest) */}
      {micro?.available && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 rounded-lg border border-[#232C3B] bg-[#0D1117] p-3 text-xs">
          {ob?.available && (
            <>
              <div>
                <div className="flex items-center gap-1 text-[10px] uppercase text-slate-400">
                  <Layers className="h-3 w-3 text-sky-400" /> Order-Book Imbalance ({ob.source.split(' ')[0]})
                </div>
                <div className={`mt-0.5 font-mono text-sm font-bold ${ob.imbalance_pct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {ob.imbalance_pct >= 0 ? '+' : ''}{ob.imbalance_pct}% ({ob.pressure.replace(/_/g, ' ')})
                </div>
                <div className="text-[10px] text-slate-500">Spread: {ob.spread_bps} bps</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400">Top Bid / Ask Walls</div>
                <div className="mt-0.5 font-mono text-[11px] text-emerald-300">
                  BID {formatMoney(ob.bid_wall.price)} (${Math.round(ob.bid_wall.notional_usd / 1000)}k)
                </div>
                <div className="font-mono text-[11px] text-red-300">
                  ASK {formatMoney(ob.ask_wall.price)} (${Math.round(ob.ask_wall.notional_usd / 1000)}k)
                </div>
              </div>
            </>
          )}
          {dv?.available && (
            <>
              <div>
                <div className="text-[10px] uppercase text-slate-400">Perpetual Funding ({dv.source})</div>
                <div className={`mt-0.5 font-mono text-sm font-bold ${dv.funding_rate_pct > 0.03 ? 'text-amber-300' : dv.funding_rate_pct < -0.01 ? 'text-emerald-300' : 'text-white'}`}>
                  {dv.funding_rate_pct >= 0 ? '+' : ''}{dv.funding_rate_pct}% ({dv.funding_annualized_pct >= 0 ? '+' : ''}{dv.funding_annualized_pct}% ann.)
                </div>
                <div className="text-[10px] text-slate-500">OI: {dv.open_interest_base.toLocaleString()} base</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400">Squeeze &amp; AI Confluence</div>
                <div className="mt-0.5 font-mono text-xs font-bold text-sky-300">
                  {dv.crowding.replace(/_/g, ' ')} • BUY {micro.buy_modifier >= 0 ? '+' : ''}{micro.buy_modifier} / SELL {micro.sell_modifier >= 0 ? '+' : ''}{micro.sell_modifier}
                </div>
                <div className="truncate text-[10px] text-slate-400" title={dv.squeeze_note}>{dv.squeeze_note}</div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
