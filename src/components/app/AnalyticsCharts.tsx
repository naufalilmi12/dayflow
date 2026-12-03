import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { HabitHeatmapCell } from '../../utils/analyticsEngine';

/* ---------------- 1. INTERACTIVE DONUT CHART ---------------- */
export interface DonutSegment {
  id: string;
  label: string;
  value: number;
  formattedValue?: string;
  color: string;
}

export const DonutChart: React.FC<{
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
  emptyMessage?: string;
  size?: number;
}> = ({
  segments,
  centerValue,
  centerLabel,
  emptyMessage = 'No data available yet.',
  size = 176,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  const nonZero = useMemo(
    () => segments.filter((s) => s.value > 0),
    [segments],
  );
  const total = useMemo(
    () => nonZero.reduce((sum, s) => sum + s.value, 0),
    [nonZero],
  );

  if (total <= 0) {
    return (
      <div className="py-8 flex flex-col items-center justify-center text-center gap-3">
        <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 120 120" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r="44"
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="14"
          />
        </svg>
        <p className="text-xs text-[#94A3B8] max-w-[240px]">{emptyMessage}</p>
      </div>
    );
  }

  const radius = 58;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const arcs = nonZero.map((seg) => {
    const pct = (seg.value / total) * 100;
    const segLength = (seg.value / total) * circumference;
    const offset = cumulativeOffset;
    cumulativeOffset += segLength;
    return {
      ...seg,
      pct: Math.round(pct),
      segLength,
      offset,
    };
  });

  const activeArc = activeId ? arcs.find((a) => a.id === activeId) || null : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox="0 0 160 160"
          className="-rotate-90"
          role="img"
          aria-label={`${centerLabel}: ${centerValue}`}
        >
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth={strokeWidth}
          />
          {arcs.map((arc) => {
            const isHovered = activeId === arc.id;
            const isDimmed = activeId !== null && !isHovered;
            return (
              <motion.circle
                key={arc.id}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${Math.max(0, arc.segLength - 1.5)} ${circumference}`}
                strokeDashoffset={-arc.offset}
                strokeLinecap="butt"
                initial={{ opacity: 0 }}
                animate={{ opacity: isDimmed ? 0.35 : 1 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="cursor-pointer transition-[stroke-width] duration-150"
                onMouseEnter={() => setActiveId(arc.id)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() => setActiveId((prev) => (prev === arc.id ? null : arc.id))}
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="font-mono text-xl font-semibold tabular-nums text-[#F8FAFC]">
            {activeArc ? activeArc.formattedValue || activeArc.value : centerValue}
          </span>
          <span className="text-[11px] text-[#94A3B8] truncate max-w-[100px]">
            {activeArc ? `${activeArc.label} (${activeArc.pct}%)` : centerLabel}
          </span>
        </div>
      </div>

      {/* Interactive Legend */}
      <div className="w-full flex-1 space-y-2 min-w-0">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          const isHovered = activeId === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              onMouseEnter={() => seg.value > 0 && setActiveId(seg.id)}
              onMouseLeave={() => setActiveId(null)}
              onFocus={() => seg.value > 0 && setActiveId(seg.id)}
              onBlur={() => setActiveId(null)}
              onClick={() =>
                seg.value > 0 && setActiveId((prev) => (prev === seg.id ? null : seg.id))
              }
              className={`w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                isHovered ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-[#F8FAFC] truncate">{seg.label}</span>
              </span>
              <span className="font-mono tabular-nums text-[#94A3B8] shrink-0">
                <strong className="text-[#F8FAFC] font-medium">
                  {seg.formattedValue || seg.value}
                </strong>{' '}
                <span>({pct}%)</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 2. INTERACTIVE BAR CHART ---------------- */
export interface BarDatum {
  key: string;
  label: string;
  value: number;
  displayValue: string;
  tooltipTitle: string;
  tooltipDetail: string;
  highlight?: boolean;
}

export const InteractiveBarChart: React.FC<{
  bars: BarDatum[];
  maxValue?: number;
  height?: number;
  emptyMessage?: string;
}> = ({
  bars,
  maxValue,
  height = 176,
  emptyMessage = 'No data recorded in this period.',
}) => {
  const [selectedKey, setSelectedKey] = useState<string | null>(
    bars[bars.length - 1]?.key || null,
  );

  const computedMax = useMemo(() => {
    if (typeof maxValue === 'number' && maxValue > 0) return maxValue;
    const peak = Math.max(0, ...bars.map((b) => b.value));
    return peak > 0 ? peak : 1;
  }, [bars, maxValue]);

  const activeBar = bars.find((b) => b.key === selectedKey) || bars[bars.length - 1] || null;
  const labelStep = bars.length > 24 ? Math.ceil(bars.length / 8) : bars.length > 12 ? 2 : 1;

  if (bars.length === 0 || bars.every((b) => b.value === 0 && b.tooltipDetail === '0 items')) {
    return (
      <div className="py-10 text-center text-xs text-[#94A3B8]">{emptyMessage}</div>
    );
  }

  return (
    <div className="space-y-3">
      {activeBar && (
        <div className="rounded-xl bg-[#071426] border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F8FAFC]">{activeBar.tooltipTitle}</span>
          <span className="font-mono tabular-nums text-[#38BDF8]">
            {activeBar.displayValue} · {activeBar.tooltipDetail}
          </span>
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <div
          className="flex items-end gap-1 sm:gap-1.5 min-w-full"
          style={{ height: `${height}px` }}
        >
          {bars.map((bar, idx) => {
            const isSelected = activeBar?.key === bar.key;
            const ratioPct = Math.min(100, Math.round((bar.value / computedMax) * 100));
            const visualPct = bar.value > 0 ? Math.max(6, ratioPct) : 3;
            const showLabel = idx % labelStep === 0 || idx === bars.length - 1;

            return (
              <button
                key={bar.key}
                type="button"
                onMouseEnter={() => setSelectedKey(bar.key)}
                onFocus={() => setSelectedKey(bar.key)}
                onClick={() => setSelectedKey(bar.key)}
                aria-label={`${bar.tooltipTitle}: ${bar.displayValue}, ${bar.tooltipDetail}`}
                className="flex-1 min-w-[10px] h-full flex flex-col items-center justify-end gap-1.5 group cursor-pointer focus:outline-none"
              >
                {bars.length <= 14 && (
                  <span
                    className={`text-[10px] font-mono tabular-nums transition-colors ${
                      isSelected ? 'text-[#F8FAFC]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {bar.value > 0 ? bar.displayValue : '—'}
                  </span>
                )}

                <div className="w-full max-w-[30px] flex-1 rounded-md bg-[#071426] border border-white/10 p-0.5 flex items-end overflow-hidden">
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    style={{ height: `${visualPct}%`, transformOrigin: 'bottom' }}
                    className={`w-full rounded-[4px] transition-colors ${
                      bar.value === 0
                        ? 'bg-white/5'
                        : bar.highlight || isSelected
                          ? 'bg-gradient-to-t from-[#2563EB] to-[#38BDF8]'
                          : 'bg-[#2563EB]/65 group-hover:bg-[#2563EB]'
                    }`}
                  />
                </div>

                <span
                  className={`text-[10px] font-mono tabular-nums whitespace-nowrap ${
                    showLabel
                      ? isSelected
                        ? 'text-[#38BDF8]'
                        : 'text-[#94A3B8]'
                      : 'opacity-0 select-none'
                  }`}
                >
                  {showLabel ? bar.label : '.'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. INTERACTIVE LINE / AREA CHART ---------------- */
export interface LineDatum {
  key: string;
  label: string;
  value: number;
  displayValue: string;
  tooltipTitle: string;
  tooltipDetail: string;
}

export const InteractiveLineChart: React.FC<{
  points: LineDatum[];
  maxValue?: number;
  emptyMessage?: string;
}> = ({
  points,
  maxValue = 100,
  emptyMessage = 'No data recorded in this period.',
}) => {
  const [activeIdx, setActiveIdx] = useState<number>(Math.max(0, points.length - 1));

  const safeIdx = Math.min(activeIdx, Math.max(0, points.length - 1));
  const activePoint = points[safeIdx] || null;

  if (points.length === 0) {
    return <div className="py-10 text-center text-xs text-[#94A3B8]">{emptyMessage}</div>;
  }

  const width = 640;
  const height = 180;
  const padX = 18;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const ceiling = maxValue > 0 ? maxValue : 100;

  const coords = points.map((pt, i) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (i / (points.length - 1)) * innerW;
    const clamped = Math.max(0, Math.min(ceiling, pt.value));
    const y = padY + innerH - (clamped / ceiling) * innerH;
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : '';

  const labelStep = points.length > 24 ? Math.ceil(points.length / 7) : points.length > 10 ? 2 : 1;
  const activeCoord = coords[safeIdx];

  return (
    <div className="space-y-3">
      {activePoint && (
        <div className="rounded-xl bg-[#071426] border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F8FAFC]">{activePoint.tooltipTitle}</span>
          <span className="font-mono tabular-nums text-[#38BDF8]">
            {activePoint.displayValue} · {activePoint.tooltipDetail}
          </span>
        </div>
      )}

      <div className="relative rounded-xl bg-[#071426] border border-white/10 p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[170px] overflow-visible"
          role="img"
          aria-label="Productivity trend line chart"
        >
          <defs>
            <linearGradient id="dfLineFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal reference lines */}
          {[0, 50, 100].map((pct) => {
            const y = padY + innerH - (pct / 100) * innerH;
            return (
              <line
                key={pct}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="rgba(148,163,184,0.22)"
                strokeDasharray="4 4"
              />
            );
          })}

          {areaPath && (
            <motion.path
              d={areaPath}
              fill="url(#dfLineFill)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45 }}
            />
          )}

          {linePath && (
            <motion.path
              d={linePath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            />
          )}

          {activeCoord && (
            <line
              x1={activeCoord.x}
              y1={padY}
              x2={activeCoord.x}
              y2={padY + innerH}
              stroke="rgba(56,189,248,0.35)"
              strokeDasharray="3 3"
            />
          )}

          {coords.map((c, idx) => {
            const isActive = idx === safeIdx;
            const colWidth = coords.length > 1 ? innerW / coords.length : innerW;
            return (
              <g key={c.pt.key}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isActive ? 5 : points.length > 20 ? 2.2 : 3.2}
                  fill={isActive ? '#38BDF8' : '#2563EB'}
                  stroke="#071426"
                  strokeWidth="1.5"
                />
                <rect
                  x={c.x - colWidth / 2}
                  y={0}
                  width={Math.max(10, colWidth)}
                  height={height}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                />
              </g>
            );
          })}
        </svg>

        <div
          className={`flex items-center pt-1.5 px-1 text-[10px] font-mono tabular-nums text-[#94A3B8] ${
            points.length === 1 ? 'justify-center' : 'justify-between'
          }`}
        >
          {points.map((pt, idx) => {
            const show = idx % labelStep === 0 || idx === points.length - 1;
            if (!show) return null;
            return (
              <span
                key={pt.key}
                className={idx === safeIdx ? 'text-[#38BDF8]' : ''}
              >
                {pt.label}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. HABIT CONSISTENCY HEATMAP ---------------- */
export const HabitConsistencyHeatmap: React.FC<{
  cells: HabitHeatmapCell[];
}> = ({ cells }) => {
  const [selectedIso, setSelectedIso] = useState<string>(
    cells[cells.length - 1]?.iso || '',
  );

  const selectedCell =
    cells.find((c) => c.iso === selectedIso) || cells[cells.length - 1] || null;

  const getCellStyle = (level: HabitHeatmapCell['level'], isSelected: boolean): string => {
    const ring = isSelected ? 'ring-1 ring-[#F8FAFC]' : '';
    switch (level) {
      case 4:
        return `bg-[#38BDF8] border-[#38BDF8] ${ring}`;
      case 3:
        return `bg-[#38BDF8]/65 border-[#38BDF8]/70 ${ring}`;
      case 2:
        return `bg-[#2563EB]/75 border-[#2563EB] ${ring}`;
      case 1:
        return `bg-[#2563EB]/35 border-[#2563EB]/50 ${ring}`;
      case 0:
        return `bg-[#071426] border-white/15 ${ring}`;
      case -1:
      default:
        return `bg-[#071426]/45 border-white/5 ${ring}`;
    }
  };

  return (
    <div className="space-y-3">
      {selectedCell && (
        <div className="rounded-xl bg-[#071426] border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F8FAFC]">{selectedCell.label}</span>
          <span className="font-mono tabular-nums text-[#38BDF8]">
            {selectedCell.scheduledCount === 0
              ? 'No habits scheduled'
              : `${selectedCell.completedCount}/${selectedCell.scheduledCount} completed (${selectedCell.ratePct}%)`}
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {cells.map((cell) => {
          const isSelected = selectedCell?.iso === cell.iso;
          return (
            <button
              key={cell.iso}
              type="button"
              onMouseEnter={() => setSelectedIso(cell.iso)}
              onFocus={() => setSelectedIso(cell.iso)}
              onClick={() => setSelectedIso(cell.iso)}
              aria-label={`${cell.label}: ${
                cell.scheduledCount === 0
                  ? 'No habits scheduled'
                  : `${cell.completedCount} of ${cell.scheduledCount} habits completed (${cell.ratePct}%)`
              }`}
              className={`w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-[4px] border transition-transform hover:scale-110 cursor-pointer ${getCellStyle(
                cell.level,
                isSelected,
              )}`}
            />
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#94A3B8]">
        <span className="font-mono tabular-nums">
          {cells.length} days tracked
        </span>
        <div className="flex items-center gap-1.5">
          <span>Rest</span>
          <span className="w-3 h-3 rounded-[3px] bg-[#071426]/45 border border-white/5" />
          <span className="ml-1">0%</span>
          <span className="w-3 h-3 rounded-[3px] bg-[#071426] border border-white/15" />
          <span className="w-3 h-3 rounded-[3px] bg-[#2563EB]/35 border border-[#2563EB]/50" />
          <span className="w-3 h-3 rounded-[3px] bg-[#2563EB]/75 border border-[#2563EB]" />
          <span className="w-3 h-3 rounded-[3px] bg-[#38BDF8]/65 border border-[#38BDF8]/70" />
          <span className="w-3 h-3 rounded-[3px] bg-[#38BDF8] border border-[#38BDF8]" />
          <span>100%</span>
        </div>
      </div>
    </div>
  );
};
