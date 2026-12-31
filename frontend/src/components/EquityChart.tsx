import React from 'react';
import { formatMoney } from '../api/client';

interface EquityPoint {
  timestamp: string;
  equity: number;
}

interface EquityChartProps {
  points: EquityPoint[];
  startingCapital: number;
  height?: number;
}

export const EquityChart: React.FC<EquityChartProps> = ({
  points,
  startingCapital,
  height = 240,
}) => {
  if (!points || points.length < 2) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-[#232C3B] bg-[#0B0F15] text-sm text-slate-500"
        style={{ height }}
      >
        Not enough equity data points yet — run a backtest or complete trades to plot curve.
      </div>
    );
  }

  const values = points.map((p) => p.equity);
  const minVal = Math.min(...values, startingCapital);
  const maxVal = Math.max(...values, startingCapital);
  const span = Math.max(maxVal - minVal, startingCapital * 0.01);
  const padMin = minVal - span * 0.1;
  const padMax = maxVal + span * 0.1;

  const W = 820;
  const H = 220;
  const padL = 10;
  const padR = 78;
  const padT = 16;
  const padB = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const x = (i: number) => padL + (i / Math.max(points.length - 1, 1)) * plotW;
  const y = (v: number) => padT + ((padMax - v) / Math.max(padMax - padMin, 1)) * plotH;

  const lineD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p.equity).toFixed(1)}`).join(' ');
  const areaD = `${lineD} L ${x(points.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${x(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const lastEquity = values[values.length - 1];
  const isUp = lastEquity >= startingCapital;
  const stroke = isUp ? '#10B981' : '#EF4444';
  const baseY = y(startingCapital);

  const ticks = [padMax, (padMax + padMin) / 2, padMin];

  return (
    <div className="rounded-xl border border-[#232C3B] bg-[#0B0F15] p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }}>
        <defs>
          <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((t, idx) => (
          <g key={idx}>
            <line x1={padL} y1={y(t)} x2={W - padR} y2={y(t)} stroke="#1B2330" strokeWidth="1" />
            <text x={W - padR + 6} y={y(t) + 4} fill="#8B949E" fontSize="10.5" fontFamily="monospace">
              {formatMoney(t, 0)}
            </text>
          </g>
        ))}

        {/* Starting capital baseline */}
        <line
          x1={padL}
          y1={baseY}
          x2={W - padR}
          y2={baseY}
          stroke="#475569"
          strokeDasharray="4 4"
          strokeWidth="1"
        />

        <path d={areaD} fill="url(#eqGrad)" />
        <path d={lineD} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />

        <circle cx={x(points.length - 1)} cy={y(lastEquity)} r="4" fill={stroke} />
      </svg>
    </div>
  );
};
