import React, { useMemo } from 'react';
import { ArrowRight, BarChart3 } from 'lucide-react';
import { WorkspaceData } from '../../types/productivity';
import {
  computeAnalyticsOverview,
  computeProductivitySeries,
} from '../../utils/analyticsEngine';
import {
  addDaysIso,
  getActivityDurationHours,
  getMondayOfWeekIso,
  getTodayIsoDate,
} from '../../utils/productivityStore';

interface DashboardAnalyticsSnapshotProps {
  data: WorkspaceData;
  onOpenAnalytics: () => void;
}

export const DashboardAnalyticsSnapshot: React.FC<DashboardAnalyticsSnapshotProps> = ({
  data,
  onOpenAnalytics,
}) => {
  const now = new Date();
  const overview = useMemo(() => computeAnalyticsOverview(data, now), [data]);
  const prod7 = useMemo(
    () => computeProductivitySeries(data, 7, 'daily', now),
    [data],
  );

  const weeklyActivity = useMemo(() => {
    const todayIso = getTodayIsoDate(now);
    const monIso = getMondayOfWeekIso(todayIso);
    const sunIso = addDaysIso(monIso, 6);
    const weekActs = data.activities.filter(
      (a) => a.date >= monIso && a.date <= sunIso,
    );
    const completed = weekActs.filter((a) => a.completed);
    const hours = Number(
      completed.reduce((s, a) => s + getActivityDurationHours(a), 0).toFixed(1),
    );
    return {
      totalBlocks: weekActs.length,
      completedBlocks: completed.length,
      hours,
    };
  }, [data.activities]);

  return (
    <section
      aria-label="Analytics snapshot"
      className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-4 h-4 text-[#38BDF8]" />
          <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
            Analytics Snapshot
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#38BDF8]">
            · Score {overview.overallProductivityScore}%
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenAnalytics}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <span>Open Analytics</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* 1. Mini Productivity Chart */}
        <button
          type="button"
          onClick={onOpenAnalytics}
          className="rounded-xl bg-[#071426] border border-white/10 hover:border-[#38BDF8]/35 px-4 py-3 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">7-Day Productivity</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#38BDF8]">
              {prod7.averagePct}%
            </span>
          </div>
          <div className="h-8 flex items-end gap-1" aria-hidden="true">
            {prod7.points.map((pt) => {
              const h = pt.totalCount > 0 ? Math.max(14, pt.productivityPct) : 10;
              return (
                <div
                  key={pt.key}
                  className="flex-1 h-full flex items-end"
                >
                  <div
                    className={`w-full rounded-[2px] ${
                      pt.totalCount === 0
                        ? 'bg-white/10'
                        : pt.productivityPct >= 75
                          ? 'bg-[#38BDF8]'
                          : 'bg-[#2563EB]'
                    }`}
                    style={{ height: `${h}%` }}
                  />
                </div>
              );
            })}
          </div>
        </button>

        {/* 2. Task Completion Summary */}
        <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">Task Completion</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#38BDF8]">
              {overview.taskCompletionRate}%
            </span>
          </div>
          <div>
            <p className="font-mono text-base font-semibold tabular-nums text-[#F8FAFC]">
              {overview.completedTasks}/{overview.totalTasks}
            </p>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#0D1B30] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8]"
                style={{ width: `${overview.taskCompletionRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3. Habit Performance */}
        <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">Habit Performance</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#38BDF8]">
              {overview.habitCompletionRate}%
            </span>
          </div>
          <div>
            <p className="font-mono text-base font-semibold tabular-nums text-[#F8FAFC]">
              {overview.currentStreak}d streak
            </p>
            <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
              {overview.activeHabits} active · best {overview.bestStreak}d
            </p>
          </div>
        </div>

        {/* 4. Goal Progress */}
        <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">Goal Progress</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#38BDF8]">
              {overview.overallGoalProgress}%
            </span>
          </div>
          <div>
            <p className="font-mono text-base font-semibold tabular-nums text-[#F8FAFC]">
              {overview.completedGoals} done · {overview.activeGoals} active
            </p>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#0D1B30] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8]"
                style={{ width: `${overview.overallGoalProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* 5. Weekly Activity Overview */}
        <div className="sm:col-span-2 lg:col-span-1 rounded-xl bg-[#071426] border border-white/10 px-4 py-3 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">Weekly Activity</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#38BDF8]">
              {weeklyActivity.hours.toFixed(1)}h
            </span>
          </div>
          <div>
            <p className="font-mono text-base font-semibold tabular-nums text-[#F8FAFC]">
              {weeklyActivity.completedBlocks}/{weeklyActivity.totalBlocks} blocks
            </p>
            <p className="text-[11px] text-[#94A3B8]">Completed this week</p>
          </div>
        </div>
      </div>
    </section>
  );
};
