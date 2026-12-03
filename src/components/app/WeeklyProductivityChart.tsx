import React, { useState } from 'react';
import { WeeklyDayPoint } from '../../types/productivity';

interface WeeklyProductivityChartProps {
  days: WeeklyDayPoint[];
  averagePct: number;
  totalHours: number;
}

export const WeeklyProductivityChart: React.FC<WeeklyProductivityChartProps> = ({
  days,
  averagePct,
  totalHours,
}) => {
  const todayPoint = days.find((d) => d.isToday) || days[0];
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(todayPoint?.dayIndex ?? 0);

  const activeDay = days.find((d) => d.dayIndex === selectedDayIdx) || todayPoint;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-6 flex flex-col justify-between gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            Weekly Productivity
          </h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            Monday through Sunday completion rate &amp; productive hours
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div>
            <p className="text-[11px] text-[#94A3B8]">Weekly Average</p>
            <p className="font-mono text-lg font-semibold tabular-nums text-[#38BDF8]">
              {averagePct}%
            </p>
          </div>
          <div className="h-8 w-px bg-white/10" aria-hidden="true" />
          <div>
            <p className="text-[11px] text-[#94A3B8]">Total Hours</p>
            <p className="font-mono text-lg font-semibold tabular-nums text-[#F8FAFC]">
              {totalHours.toFixed(1)}h
            </p>
          </div>
        </div>
      </div>

      {/* Selected Day Detail Readout */}
      {activeDay && (
        <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-[#F8FAFC]">{activeDay.fullLabel}</span>
            {activeDay.isToday && (
              <span className="text-[#38BDF8] font-medium">· Today (Live)</span>
            )}
            {activeDay.isFuture && (
              <span className="text-[#94A3B8]">· Upcoming</span>
            )}
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <span className="text-[#38BDF8]">{activeDay.completionPct}% completed</span>
            <span className="text-[#94A3B8]" aria-hidden="true">/</span>
            <span className="text-[#F8FAFC]">{activeDay.productiveHours.toFixed(1)} hrs</span>
          </div>
        </div>
      )}

      {/* Bar Chart Area */}
      <div className="relative pt-4 pb-1">
        {/* Average Reference Line */}
        <div
          className="absolute left-0 right-0 border-t border-dashed border-[#38BDF8]/40 pointer-events-none transition-all duration-300"
          style={{
            bottom: `${Math.max(36, Math.min(180, 36 + (averagePct / 100) * 144))}px`,
          }}
        >
          <span className="absolute -top-4 right-0 text-[10px] font-mono tabular-nums text-[#38BDF8]">
            Avg {averagePct}%
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-[180px]">
          {days.map((day) => {
            const isSelected = day.dayIndex === selectedDayIdx;
            const barHeightPct = day.isFuture ? 4 : Math.max(6, day.completionPct);

            return (
              <button
                key={day.dayIndex}
                type="button"
                onClick={() => setSelectedDayIdx(day.dayIndex)}
                onMouseEnter={() => setSelectedDayIdx(day.dayIndex)}
                className="group h-full flex flex-col items-center justify-end gap-2 cursor-pointer focus:outline-none"
                aria-label={`${day.fullLabel}: ${day.completionPct}% completion, ${day.productiveHours.toFixed(1)} hours`}
              >
                <span
                  className={`text-[10px] font-mono tabular-nums transition-colors ${
                    day.isToday || isSelected ? 'text-[#F8FAFC]' : 'text-[#94A3B8]'
                  }`}
                >
                  {day.isFuture ? '—' : `${day.completionPct}%`}
                </span>

                <div className="w-full max-w-[34px] h-[120px] rounded-lg bg-[#071426] border border-white/10 p-1 flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-md transition-all duration-300 ${
                      day.isFuture
                        ? 'bg-white/5'
                        : day.isToday
                          ? 'bg-gradient-to-t from-[#2563EB] to-[#38BDF8]'
                          : isSelected
                            ? 'bg-[#2563EB]'
                            : 'bg-[#2563EB]/60 group-hover:bg-[#2563EB]/85'
                    }`}
                    style={{ height: `${barHeightPct}%` }}
                  />
                </div>

                <div className="flex flex-col items-center leading-tight">
                  <span
                    className={`text-xs font-medium ${
                      day.isToday
                        ? 'text-[#38BDF8]'
                        : isSelected
                          ? 'text-[#F8FAFC]'
                          : 'text-[#94A3B8]'
                    }`}
                  >
                    {day.label}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-[#94A3B8]">
                    {day.isFuture ? '0.0h' : `${day.productiveHours.toFixed(1)}h`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
