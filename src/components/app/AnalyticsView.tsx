import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Clock,
  Flame,
  Layers,
  ListTodo,
  Target,
  TrendingUp,
} from 'lucide-react';
import { WorkspaceData } from '../../types/productivity';
import {
  AnalyticsPeriodDays,
  computeAnalyticsOverview,
  computeGoalAnalytics,
  computeHabitAnalytics,
  computeProductivitySeries,
  computeTaskAnalytics,
  computeTimeDistribution,
  ProductivityGranularity,
  TimeDistributionMode,
} from '../../utils/analyticsEngine';
import { getGoalStatusStyle } from '../../utils/categoryTheme';
import { formatShortDate } from '../../utils/productivityStore';
import {
  DonutChart,
  HabitConsistencyHeatmap,
  InteractiveBarChart,
  InteractiveLineChart,
} from './AnalyticsCharts';

interface AnalyticsViewProps {
  data: WorkspaceData;
  onNavigate: (route: 'schedule' | 'tasks' | 'habits' | 'goals') => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ data, onNavigate }) => {
  const [periodDays, setPeriodDays] = useState<AnalyticsPeriodDays>(30);
  const [granularity, setGranularity] = useState<ProductivityGranularity>('daily');
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const [timeMode, setTimeMode] = useState<TimeDistributionMode>('all');

  const now = new Date();

  const overview = useMemo(() => computeAnalyticsOverview(data, now), [data]);
  const prodSeries = useMemo(
    () => computeProductivitySeries(data, periodDays, granularity, now),
    [data, periodDays, granularity],
  );
  const taskAnalytics = useMemo(
    () => computeTaskAnalytics(data.tasks, periodDays, now),
    [data.tasks, periodDays],
  );
  const habitAnalytics = useMemo(
    () => computeHabitAnalytics(data.habits, periodDays, now),
    [data.habits, periodDays],
  );
  const goalAnalytics = useMemo(
    () => computeGoalAnalytics(data.goals, data.tasks, now),
    [data.goals, data.tasks],
  );
  const timeDist = useMemo(
    () => computeTimeDistribution(data.activities, periodDays, timeMode, now),
    [data.activities, periodDays, timeMode],
  );

  const prodBars = useMemo(
    () =>
      prodSeries.points.map((p) => ({
        key: p.key,
        label: p.label,
        value: p.productivityPct,
        displayValue: `${p.productivityPct}%`,
        tooltipTitle: p.fullLabel,
        tooltipDetail: `${p.completedCount}/${p.totalCount} items · ${p.hours.toFixed(1)}h`,
        highlight: p.productivityPct >= 80,
      })),
    [prodSeries.points],
  );

  const prodLines = useMemo(
    () =>
      prodSeries.points.map((p) => ({
        key: p.key,
        label: p.label,
        value: p.productivityPct,
        displayValue: `${p.productivityPct}%`,
        tooltipTitle: p.fullLabel,
        tooltipDetail: `${p.completedActivities}/${p.totalActivities} act · ${p.completedTasks}/${p.totalTasks} tasks`,
      })),
    [prodSeries.points],
  );

  const taskDailyBars = useMemo(
    () =>
      taskAnalytics.dailyCompletions.map((d) => ({
        key: d.iso,
        label: d.label,
        value: d.completed,
        displayValue: String(d.completed),
        tooltipTitle: d.fullLabel,
        tooltipDetail: `${d.completed} completed of ${d.totalDue} due`,
        highlight: d.completed > 0 && d.completed === d.totalDue,
      })),
    [taskAnalytics.dailyCompletions],
  );

  const habitWeeklyBars = useMemo(
    () =>
      habitAnalytics.weeklyPerformance.map((d) => ({
        key: d.iso,
        label: d.label,
        value: d.isFuture ? 0 : d.ratePct,
        displayValue: d.isFuture ? '0%' : `${d.ratePct}%`,
        tooltipTitle: d.fullLabel,
        tooltipDetail: d.isFuture
          ? 'Upcoming day'
          : `${d.completed}/${d.scheduled} habits completed`,
        highlight: d.isToday,
      })),
    [habitAnalytics.weeklyPerformance],
  );

  return (
    <div className="space-y-8">
      {/* Header & Global Period Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F8FAFC]">
            Analytics &amp; Statistics
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            Live productivity metrics calculated directly from your tasks, habits, goals, and
            schedule
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-[#0D1B30] border border-white/10 self-start"
          role="group"
          aria-label="Analytics time range"
        >
          {(
            [
              { days: 7 as const, label: '7 Days' },
              { days: 30 as const, label: '30 Days' },
              { days: 90 as const, label: '90 Days' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.days}
              type="button"
              onClick={() => setPeriodDays(opt.days)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                periodDays === opt.days
                  ? 'bg-[#2563EB] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* ---------------- 1. ANALYTICS OVERVIEW (8 METRICS) ---------------- */}
      <section aria-label="Analytics overview" className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Total Tasks</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-2">
            {overview.totalTasks}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1 font-mono tabular-nums">
            {overview.pendingTasks} pending
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Completed Tasks</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-2">
            {overview.completedTasks}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Finished deliverables</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Task Completion Rate</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-2">
            {overview.taskCompletionRate}%
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1 font-mono tabular-nums">
            {overview.completedTasks}/{overview.totalTasks} completed
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Overall Productivity Score</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-2">
            {overview.overallProductivityScore}%
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Across active modules</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Active Habits</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-2">
            {overview.activeHabits}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1 font-mono tabular-nums">
            Best streak {overview.bestStreak}d
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Habit Completion Rate</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-2">
            {overview.habitCompletionRate}%
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1 font-mono tabular-nums">
            Current streak {overview.currentStreak}d
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Active Goals</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-2">
            {overview.activeGoals}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1 font-mono tabular-nums">
            {overview.overallGoalProgress}% avg progress
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Completed Goals</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-2">
            {overview.completedGoals}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1 font-mono tabular-nums">
            {overview.totalGoals} total goals
          </p>
        </div>
      </section>

      {/* ---------------- 2. PRODUCTIVITY CHART ---------------- */}
      <section
        aria-label="Productivity trends"
        className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#38BDF8]" />
              <span>Productivity Performance ({periodDays} Days)</span>
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              Completion rate based on scheduled activities and task deadlines
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center p-1 rounded-xl bg-[#071426] border border-white/10">
              {(
                [
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGranularity(g.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    granularity === g.id
                      ? 'bg-[#2563EB] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center p-1 rounded-xl bg-[#071426] border border-white/10">
              {(
                [
                  { id: 'bar', label: 'Bar' },
                  { id: 'line', label: 'Line' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setChartType(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    chartType === t.id
                      ? 'bg-[#2563EB] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
            <p className="text-[11px] text-[#94A3B8]">Period Average</p>
            <p className="font-mono text-base sm:text-lg font-semibold tabular-nums text-[#38BDF8] mt-0.5">
              {prodSeries.averagePct}%
            </p>
          </div>
          <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
            <p className="text-[11px] text-[#94A3B8]">Completed Items</p>
            <p className="font-mono text-base sm:text-lg font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
              {prodSeries.totalCompleted} / {prodSeries.totalTracked}
            </p>
          </div>
          <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
            <p className="text-[11px] text-[#94A3B8]">Completed Hours</p>
            <p className="font-mono text-base sm:text-lg font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
              {prodSeries.totalHours.toFixed(1)}h
            </p>
          </div>
        </div>

        {!prodSeries.hasData ? (
          <div className="py-10 text-center space-y-3 rounded-xl bg-[#071426] border border-white/10">
            <BarChart3 className="w-7 h-7 text-[#94A3B8]/60 mx-auto" />
            <div>
              <p className="text-sm font-medium text-[#F8FAFC]">
                No activity or task records in the last {periodDays} days
              </p>
              <p className="text-xs text-[#94A3B8] mt-1">
                Schedule activities or add tasks with deadlines to visualize productivity trends.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] cursor-pointer"
              >
                Open Schedule
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="px-3.5 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
              >
                Open Tasks
              </button>
            </div>
          </div>
        ) : chartType === 'bar' ? (
          <InteractiveBarChart bars={prodBars} maxValue={100} height={190} />
        ) : (
          <InteractiveLineChart points={prodLines} maxValue={100} />
        )}
      </section>

      {/* ---------------- 3. TASK ANALYTICS ---------------- */}
      <section aria-label="Task analytics" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
            <ListTodo className="w-4 h-4 text-[#38BDF8]" />
            <span>Task Analytics</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="text-xs font-medium text-[#38BDF8] hover:underline cursor-pointer"
          >
            Open Task Manager
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Status Donut */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Task Status Breakdown
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Completed, pending, in progress, and overdue tasks
              </p>
            </div>
            <DonutChart
              centerValue={String(taskAnalytics.total)}
              centerLabel="Total Tasks"
              emptyMessage="Create tasks to inspect status distribution."
              segments={[
                {
                  id: 'completed',
                  label: 'Completed',
                  value: taskAnalytics.statusCounts.completed,
                  color: '#38BDF8',
                },
                {
                  id: 'in_progress',
                  label: 'In Progress',
                  value: taskAnalytics.statusCounts.inProgress,
                  color: '#2563EB',
                },
                {
                  id: 'pending',
                  label: 'Pending',
                  value: taskAnalytics.statusCounts.pending,
                  color: '#94A3B8',
                },
                {
                  id: 'overdue',
                  label: 'Overdue',
                  value: taskAnalytics.statusCounts.overdue,
                  color: '#FB7185',
                },
              ]}
            />
          </div>

          {/* Daily Task Completion Bar Chart */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Daily Task Completion
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Completed tasks grouped by due date ({taskDailyBars.length} days)
              </p>
            </div>
            <InteractiveBarChart
              bars={taskDailyBars}
              height={176}
              emptyMessage="No completed tasks recorded in this date range yet."
            />
          </div>

          {/* Category Distribution Donut */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Tasks by Category
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Workload distribution across life &amp; study domains
              </p>
            </div>
            <DonutChart
              centerValue={String(taskAnalytics.categoryDistribution.length)}
              centerLabel="Categories"
              emptyMessage="Add tasks to view category distribution."
              segments={taskAnalytics.categoryDistribution.map((c) => ({
                id: c.category,
                label: c.category,
                value: c.count,
                color: c.hex,
              }))}
            />
          </div>

          {/* Priority Statistics */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                Priority Statistics
              </h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Task volume and completion rate by urgency level
              </p>
            </div>

            {taskAnalytics.total === 0 ? (
              <p className="text-xs text-[#94A3B8] py-8 text-center">
                No tasks available to compute priority breakdown.
              </p>
            ) : (
              <div className="space-y-3.5 pt-1">
                {taskAnalytics.priorityStats.map((stat) => (
                  <div key={stat.priority} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-[#F8FAFC]">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: stat.hex }}
                        />
                        <span>{stat.priority}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#94A3B8]">
                        <strong className="text-[#F8FAFC] font-medium">
                          {stat.completed}/{stat.total}
                        </strong>{' '}
                        done · {stat.completionRate}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#071426] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${stat.total > 0 ? stat.completionRate : 0}%`,
                          backgroundColor: stat.hex,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------------- 4. HABIT ANALYTICS ---------------- */}
      <section aria-label="Habit analytics" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#38BDF8]" />
            <span>Habit Analytics</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('habits')}
            className="text-xs font-medium text-[#38BDF8] hover:underline cursor-pointer"
          >
            Open Habit Tracker
          </button>
        </div>

        {habitAnalytics.totalActive === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-10 text-center space-y-3">
            <Flame className="w-7 h-7 text-[#94A3B8]/60 mx-auto" />
            <p className="text-sm font-medium text-[#F8FAFC]">No habits tracked yet</p>
            <p className="text-xs text-[#94A3B8]">
              Create daily or weekly habits to unlock consistency heatmaps and streak insights.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] cursor-pointer"
            >
              Add Habit
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Weekly Habit Performance */}
            <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                    Weekly Habit Performance
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Monday through Sunday completion rate across scheduled habits
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums text-xs">
                  <p className="text-[#38BDF8] font-semibold">
                    {habitAnalytics.overallCompletionRate}% rate
                  </p>
                  <p className="text-[#94A3B8]">
                    {habitAnalytics.currentStreak}d cur · {habitAnalytics.bestStreak}d best
                  </p>
                </div>
              </div>
              <InteractiveBarChart bars={habitWeeklyBars} maxValue={100} height={176} />
            </div>

            {/* Consistency Heatmap */}
            <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  Habit Consistency Heatmap ({periodDays} Days)
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Daily completion intensity across your scheduled routine
                </p>
              </div>
              <HabitConsistencyHeatmap cells={habitAnalytics.heatmapCells} />
            </div>

            {/* Per-Habit Performance Comparison */}
            <div className="lg:col-span-12 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                    Per-Habit Performance Comparison
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Completion rate, active streak, best streak, and total check-ins
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                    <Flame className="w-3.5 h-3.5" />
                    Current Peak: {habitAnalytics.currentStreak}d
                  </span>
                  <span className="text-[#94A3B8]">
                    Best Peak: {habitAnalytics.bestStreak}d
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {habitAnalytics.perHabitComparison.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F8FAFC] truncate">{h.name}</p>
                        <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums mt-0.5">
                          {h.category} · {h.currentStreak}d streak · {h.bestStreak}d best ·{' '}
                          {h.totalCompletions} total
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#38BDF8] shrink-0">
                        {h.completionRate}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#0D1B30] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${h.completionRate}%`, backgroundColor: h.hex }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ---------------- 5. GOAL ANALYTICS ---------------- */}
      <section aria-label="Goal analytics" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
            <Target className="w-4 h-4 text-[#38BDF8]" />
            <span>Goal Analytics</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="text-xs font-medium text-[#38BDF8] hover:underline cursor-pointer"
          >
            Open Personal Goals
          </button>
        </div>

        {goalAnalytics.totalGoals === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-10 text-center space-y-3">
            <Target className="w-7 h-7 text-[#94A3B8]/60 mx-auto" />
            <p className="text-sm font-medium text-[#F8FAFC]">No personal goals created yet</p>
            <p className="text-xs text-[#94A3B8]">
              Create goals and milestones to track overall progress and completion timelines.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] cursor-pointer"
            >
              Add Personal Goal
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Completed vs Active Goals Donut + Milestone Completion Rate */}
            <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-5">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  Completed vs Active Goals
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Status breakdown and aggregate milestone completion
                </p>
              </div>

              <DonutChart
                centerValue={`${goalAnalytics.overallProgress}%`}
                centerLabel="Avg Progress"
                size={160}
                segments={[
                  {
                    id: 'completed',
                    label: 'Completed',
                    value: goalAnalytics.completedGoals,
                    color: '#38BDF8',
                  },
                  {
                    id: 'in_progress',
                    label: 'In Progress',
                    value: goalAnalytics.inProgressGoals,
                    color: '#2563EB',
                  },
                  {
                    id: 'not_started',
                    label: 'Not Started',
                    value: goalAnalytics.notStartedGoals,
                    color: '#94A3B8',
                  },
                  {
                    id: 'on_hold',
                    label: 'On Hold',
                    value: goalAnalytics.onHoldGoals,
                    color: '#FBBF24',
                  },
                ]}
              />

              <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F8FAFC]">Milestone Completion Rate</span>
                  <span className="font-mono tabular-nums text-[#38BDF8]">
                    {goalAnalytics.completedMilestones}/{goalAnalytics.totalMilestones} (
                    {goalAnalytics.milestoneCompletionRate}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#0D1B30] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] transition-all duration-300"
                    style={{ width: `${goalAnalytics.milestoneCompletionRate}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Progress per Goal */}
            <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  Goal Progress Overview
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Individual milestone and linked task completion across each goal
                </p>
              </div>

              <div className="space-y-3.5">
                {goalAnalytics.goalItems.map((g) => {
                  const stStyle = getGoalStatusStyle(g.status);
                  return (
                    <div
                      key={g.id}
                      className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F8FAFC] truncate">{g.title}</p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#94A3B8]">
                            <span style={{ color: g.hex }}>{g.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className={stStyle.textClass}>{g.status}</span>
                            {g.overdue && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-rose-300 font-medium">Overdue</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {g.milestonesDone}/{g.milestonesTotal} steps
                            </span>
                            {g.linkedTasksTotal > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums text-[#38BDF8]">
                                  {g.linkedTasksCompleted}/{g.linkedTasksTotal} tasks
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              Due {formatShortDate(g.targetDate)}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#38BDF8] shrink-0">
                          {g.progress}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#0D1B30] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${g.progress}%`, backgroundColor: g.hex }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Goal Progress Timeline (real historical activity log) */}
            <div className="lg:col-span-12 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  Goal Progress Timeline
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Chronological history of recorded milestone completions and goal updates
                </p>
              </div>

              {goalAnalytics.timeline.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-4">
                  No historical goal activity logged yet. Complete milestones or update goal status
                  to record timeline events.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {goalAnalytics.timeline.map((entry) => (
                    <div
                      key={entry.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: entry.hex }}
                        />
                        <span className="font-medium text-[#F8FAFC] truncate">
                          {entry.message}
                        </span>
                        <span className="text-[#94A3B8] hidden sm:inline" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#94A3B8] truncate">{entry.goalTitle}</span>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-[#38BDF8] shrink-0">
                        {entry.dateLabel}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ---------------- 6. TIME DISTRIBUTION ---------------- */}
      <section
        aria-label="Time distribution"
        className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#38BDF8]" />
              <span>Time Distribution ({periodDays} Days)</span>
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              Actual duration calculated from your Schedule &amp; Calendar time blocks
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-[#071426] border border-white/10 self-start">
            {(
              [
                { id: 'all', label: 'All Scheduled' },
                { id: 'completed', label: 'Completed Only' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTimeMode(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  timeMode === opt.id
                    ? 'bg-[#2563EB] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Core Category Hours Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Activity Time', hours: timeDist.totalHours, accent: true },
            { label: 'Study', hours: timeDist.studyHours },
            { label: 'Work', hours: timeDist.workHours },
            { label: 'Programming', hours: timeDist.programmingHours },
            { label: 'Health', hours: timeDist.healthHours },
            { label: 'Personal', hours: timeDist.personalHours },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3"
            >
              <p className="text-[11px] text-[#94A3B8] truncate">{item.label}</p>
              <p
                className={`font-mono text-lg font-semibold tabular-nums mt-0.5 ${
                  item.accent ? 'text-[#38BDF8]' : 'text-[#F8FAFC]'
                }`}
              >
                {item.hours.toFixed(1)}h
              </p>
            </div>
          ))}
        </div>

        {timeDist.totalHours <= 0 ? (
          <div className="py-10 text-center space-y-3 rounded-xl bg-[#071426] border border-white/10">
            <Calendar className="w-7 h-7 text-[#94A3B8]/60 mx-auto" />
            <div>
              <p className="text-sm font-medium text-[#F8FAFC]">
                No activity duration recorded in this period
              </p>
              <p className="text-xs text-[#94A3B8] mt-1">
                {timeMode === 'completed'
                  ? 'Mark scheduled blocks as completed or switch to "All Scheduled" to inspect planned hours.'
                  : 'Add activities with start and end times in Schedule & Calendar to track time distribution.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] cursor-pointer"
            >
              Open Schedule &amp; Calendar
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-1">
            <div className="lg:col-span-7">
              <DonutChart
                centerValue={`${timeDist.totalHours.toFixed(1)}h`}
                centerLabel={`${timeDist.activityCount} blocks`}
                size={190}
                segments={timeDist.categories.map((cat) => ({
                  id: cat.category,
                  label: cat.category,
                  value: cat.hours,
                  formattedValue: `${cat.hours.toFixed(1)}h`,
                  color: cat.hex,
                }))}
              />
            </div>

            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-medium text-[#F8FAFC]">Category Hours Breakdown</p>
              <div className="space-y-2.5">
                {timeDist.categories.map((cat) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#F8FAFC]">{cat.category}</span>
                      <span className="font-mono tabular-nums text-[#94A3B8]">
                        {cat.hours.toFixed(1)}h · {cat.pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#071426] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${cat.pct}%`, backgroundColor: cat.hex }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
