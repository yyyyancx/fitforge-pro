import React from 'react';
import type { GroupVolumeStat } from '../engine/algorithms';

interface GlowingRingSvgProps {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  variant?: 'protein' | 'completion' | 'nutrition';
  centerTop: string;
  centerBottom?: string;
}

/**
 * 高透液态玻璃发光环形进度条（蛋白质环 / 训练完成率 92% / 暖食双色蛋白环）
 */
export const GlowingRingSvg: React.FC<GlowingRingSvgProps> = ({
  value,
  max,
  size = 112,
  strokeWidth = 9,
  variant = 'protein',
  centerTop,
  centerBottom,
}) => {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const offset = circumference * (1 - ratio);
  const gradId = `ringGrad_${variant}_${size}`;

  const colors =
    variant === 'nutrition'
      ? ['#22d3ee', '#fb923c', '#fb7185']
      : variant === 'completion'
        ? ['#67e8f9', '#38bdf8', '#60a5fa']
        : ['#2dd4bf', '#60a5fa', '#a78bfa'];

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors[0]} />
            <stop offset="55%" stopColor={colors[1]} />
            <stop offset="100%" stopColor={colors[2]} />
          </linearGradient>
          <filter id={`${gradId}_glow`} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor={colors[0]} floodOpacity="0.6" />
          </filter>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          filter={`url(#${gradId}_glow)`}
          className="transition-all duration-500"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="tabular-nums text-[22px] font-bold leading-none tracking-tight text-white">
          {centerTop}
        </span>
        {centerBottom && (
          <span className="tabular-nums mt-1 text-[11px] font-medium text-slate-300/85">
            {centerBottom}
          </span>
        )}
      </div>
    </div>
  );
};

interface SparklineCurveSvgProps {
  values: number[];
  colorStart?: string;
  colorEnd?: string;
  height?: number;
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const SparklineCurveSvg: React.FC<SparklineCurveSvgProps> = ({
  values,
  colorStart = '#818cf8',
  colorEnd = '#2dd4bf',
  height = 66,
}) => {
  const safeVals = values.length >= 2 ? values : [values[0] ?? 80, values[0] ?? 80];
  const min = Math.min(...safeVals);
  const max = Math.max(...safeVals);
  const span = Math.max(0.5, max - min);
  const w = 150;
  const h = height;
  const padX = 8;
  const padY = 10;

  const pts = safeVals.map((v, idx) => ({
    x: padX + (idx / (safeVals.length - 1)) * (w - padX * 2),
    y: h - padY - ((v - min) / span) * (h - padY * 2),
  }));

  const linePath = buildSmoothPath(pts);
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${h} L ${pts[0].x} ${h} Z`;
  const last = pts[pts.length - 1];
  const id = `spark_${colorStart.replace('#', '')}_${colorEnd.replace('#', '')}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible" style={{ height }}>
      <defs>
        <linearGradient id={`${id}_line`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={colorStart} />
          <stop offset="100%" stopColor={colorEnd} />
        </linearGradient>
        <linearGradient id={`${id}_fill`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={colorEnd} stopOpacity="0.34" />
          <stop offset="100%" stopColor={colorEnd} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${id}_fill)`} />
      <path
        d={linePath}
        fill="none"
        stroke={`url(#${id}_line)`}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx={last.x} cy={last.y} r="4.5" fill="#ffffff" stroke={colorEnd} strokeWidth="2.5" />
    </svg>
  );
};

interface MultiE1rmChartSvgProps {
  labels: string[];
  bench: number[];
  squat: number[];
  pullup: number[];
}

export const MultiE1rmChartSvg: React.FC<MultiE1rmChartSvgProps> = ({
  labels,
  bench,
  squat,
  pullup,
}) => {
  const w = 320;
  const h = 136;
  const padX = 16;
  const padTop = 14;
  const padBottom = 24;
  const chartH = h - padTop - padBottom;

  const normalize = (arr: number[], bandOffset: number) => {
    const safe = arr.length >= 2 ? arr : [arr[0] ?? 80, arr[0] ?? 80];
    const min = Math.min(...safe);
    const max = Math.max(...safe);
    const span = Math.max(1, max - min);
    return safe.map((v, i) => ({
      x: padX + (i / (safe.length - 1)) * (w - padX * 2),
      y: padTop + bandOffset + (1 - (v - min) / span) * (chartH * 0.42),
    }));
  };

  const benchPts = normalize(bench, 4);
  const squatPts = normalize(squat, 22);
  const pullPts = normalize(pullup, 44);

  const series = [
    { key: 'bench', pts: benchPts, color: '#60a5fa', glow: '#3b82f6' },
    { key: 'squat', pts: squatPts, color: '#fb7185', glow: '#f97316' },
    { key: 'pull', pts: pullPts, color: '#4ade80', glow: '#22c55e' },
  ];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-36 w-full">
      <defs>
        {series.map((s) => (
          <filter key={s.key} id={`glow_${s.key}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor={s.glow} floodOpacity="0.8" />
          </filter>
        ))}
      </defs>
      {/* Subtle horizontal glass gridlines */}
      {[0, 1, 2, 3].map((row) => {
        const y = padTop + (row / 3) * chartH;
        return (
          <line
            key={row}
            x1={padX}
            y1={y}
            x2={w - padX}
            y2={y}
            stroke="rgba(255,255,255,0.10)"
            strokeWidth="1"
          />
        );
      })}

      {series.map((s) => {
        const path = buildSmoothPath(s.pts);
        return (
          <g key={s.key} filter={`url(#glow_${s.key})`}>
            <path d={path} fill="none" stroke={s.color} strokeWidth="2.8" strokeLinecap="round" />
            {s.pts.map((p, idx) => (
              <circle
                key={idx}
                cx={p.x}
                cy={p.y}
                r={idx === s.pts.length - 1 ? 4.2 : 3.2}
                fill="#ffffff"
                stroke={s.color}
                strokeWidth="2"
              />
            ))}
          </g>
        );
      })}

      {/* X axis date ticks */}
      {labels.map((lb, idx) => {
        const x =
          labels.length === 1
            ? padX
            : padX + (idx / (labels.length - 1)) * (w - padX * 2);
        return (
          <text
            key={`${lb}_${idx}`}
            x={x}
            y={h - 5}
            textAnchor={idx === 0 ? 'start' : idx === labels.length - 1 ? 'end' : 'middle'}
            fill="rgba(226,232,240,0.68)"
            fontSize="10"
            className="tabular-nums"
          >
            {lb}
          </text>
        );
      })}
    </svg>
  );
};

export const PlateRackMiniSvg: React.FC = () => (
  <svg viewBox="0 0 110 72" className="h-16 w-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]" aria-hidden="true">
    <defs>
      <linearGradient id="plateBlue" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#60a5fa" />
        <stop offset="100%" stopColor="#1d4ed8" />
      </linearGradient>
      <linearGradient id="plateRed" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fb7185" />
        <stop offset="100%" stopColor="#dc2626" />
      </linearGradient>
    </defs>
    {/* Large red + blue standing plates */}
    <ellipse cx="44" cy="36" rx="20" ry="26" fill="url(#plateRed)" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
    <ellipse cx="36" cy="37" rx="20" ry="26" fill="url(#plateBlue)" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" />
    <ellipse cx="36" cy="37" rx="13" ry="17" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
    <ellipse cx="36" cy="37" rx="5.5" ry="7.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.4" />
    {/* Flat fractional micro-plates */}
    <ellipse cx="76" cy="57" rx="16" ry="7" fill="url(#plateBlue)" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
    <ellipse cx="76" cy="55" rx="5" ry="2.2" fill="#0f172a" />
    <ellipse cx="90" cy="48" rx="14" ry="6" fill="url(#plateRed)" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
    <ellipse cx="90" cy="46.5" rx="4.2" ry="1.8" fill="#0f172a" />
  </svg>
);

export const VolumeBarsSvg: React.FC<{ stats: GroupVolumeStat[] }> = ({ stats }) => {
  const zoneColor = (zone: GroupVolumeStat['zone']) => {
    switch (zone) {
      case 'below_mev':
        return 'from-amber-400 to-amber-500';
      case 'optimal':
        return 'from-emerald-400 to-cyan-400';
      case 'near_mrv':
        return 'from-sky-400 to-violet-400';
      case 'over_mrv':
        return 'from-rose-500 to-red-600';
    }
  };

  const zoneBadge = (zone: GroupVolumeStat['zone']) => {
    switch (zone) {
      case 'below_mev':
        return { text: '练少了·可加组', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/35' };
      case 'optimal':
        return { text: '刚刚好·黄金区', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35' };
      case 'near_mrv':
        return { text: '快到上限', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/35' };
      case 'over_mrv':
        return { text: '练超量·宜减组', cls: 'bg-rose-500/25 text-rose-200 border-rose-400/40' };
    }
  };

  return (
    <div className="space-y-3.5">
      {stats.map((s) => {
        const pct = Math.min(100, Math.round((s.effectiveSets / s.mrv) * 100));
        const mevPct = Math.round((s.mev / s.mrv) * 100);
        const mavPct = Math.round((s.mavMax / s.mrv) * 100);
        const badge = zoneBadge(s.zone);
        return (
          <div key={s.group} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-baseline gap-2">
                <span className="whitespace-nowrap text-[13px] font-bold text-white">
                  {s.nameZh}
                </span>
                <span className="tabular-nums whitespace-nowrap text-xs font-semibold text-cyan-200">
                  本周 {s.effectiveSets.toFixed(1)} 组
                </span>
              </div>
              <span
                className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
              >
                {badge.text}
              </span>
            </div>

            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${zoneColor(s.zone)} transition-all duration-500`}
                style={{ width: `${pct}%` }}
              />
              <div
                className="absolute top-0 h-full w-[1.5px] bg-white/55"
                style={{ left: `${mevPct}%` }}
              />
              <div
                className="absolute top-0 h-full w-[1.5px] bg-amber-300/75"
                style={{ left: `${mavPct}%` }}
              />
            </div>

            <div className="tabular-nums flex items-center justify-between text-[10px] text-slate-300/80">
              <span>最低有效 {s.mev} 组</span>
              <span>最佳区间 {s.mavMin}~{s.mavMax} 组</span>
              <span>上限 {s.mrv} 组</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
