import {
  ActivityCategory,
  GoalCategory,
  PersonalGoal,
  ScheduleActivity,
  TaskCategory,
  TaskItem,
  TaskPriority,
  WorkspaceData,
} from '../types/productivity';
import { getCategoryStyle, TASK_CATEGORIES } from './categoryTheme';
import {
  addDaysIso,
  computeGoalDashboardMetrics,
  computeGoalProgress,
  computeHabitDashboardMetrics,
  computeHabitStats,
  computeLinkedTasksStats,
  formatShortDate,
  getActivityDurationHours,
  getMondayOfWeekIso,
  getTodayWeekdayIndex,
  isGoalOverdue,
  isHabitScheduledOnDate,
  isTaskOverdue,
  parseIsoDate,
  toIsoDate,
} from './productivityStore';

export type AnalyticsPeriodDays = 7 | 30 | 90;
export type ProductivityGranularity = 'daily' | 'weekly' | 'monthly';
export type TimeDistributionMode = 'all' | 'completed';

export interface AnalyticsOverview {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  taskCompletionRate: number;
  activeHabits: number;
  habitCompletionRate: number;
  currentStreak: number;
  bestStreak: number;
  activeGoals: number;
  completedGoals: number;
  onHoldGoals: number;
  totalGoals: number;
  overallGoalProgress: number;
  totalActivities: number;
  completedActivities: number;
  activityCompletionRate: number;
  overallProductivityScore: number;
}

export interface ProductivityPoint {
  key: string;
  label: string;
  fullLabel: string;
  productivityPct: number;
  completedActivities: number;
  totalActivities: number;
  completedTasks: number;
  totalTasks: number;
  completedCount: number;
  totalCount: number;
  hours: number;
}

export interface ProductivitySeriesResult {
  points: ProductivityPoint[];
  hasData: boolean;
  averagePct: number;
  totalCompleted: number;
  totalTracked: number;
  totalHours: number;
}

export interface TaskAnalyticsResult {
  total: number;
  statusCounts: {
    completed: number;
    pending: number;
    inProgress: number;
    overdue: number;
  };
  dailyCompletions: {
    iso: string;
    label: string;
    fullLabel: string;
    completed: number;
    totalDue: number;
  }[];
  categoryDistribution: {
    category: TaskCategory;
    count: number;
    completed: number;
    pct: number;
    hex: string;
  }[];
  priorityStats: {
    priority: TaskPriority;
    total: number;
    completed: number;
    pending: number;
    completionRate: number;
    hex: string;
  }[];
}

export interface HabitHeatmapCell {
  iso: string;
  label: string;
  completedCount: number;
  scheduledCount: number;
  ratePct: number;
  /** -1 = not scheduled / before start, 0 = 0%, 1..4 = intensity */
  level: -1 | 0 | 1 | 2 | 3 | 4;
}

export interface HabitAnalyticsResult {
  totalActive: number;
  overallCompletionRate: number;
  currentStreak: number;
  bestStreak: number;
  weeklyPerformance: {
    iso: string;
    label: string;
    fullLabel: string;
    completed: number;
    scheduled: number;
    ratePct: number;
    isToday: boolean;
    isFuture: boolean;
  }[];
  heatmapCells: HabitHeatmapCell[];
  perHabitComparison: {
    id: string;
    name: string;
    category: string;
    hex: string;
    completionRate: number;
    currentStreak: number;
    bestStreak: number;
    totalCompletions: number;
  }[];
}

export interface GoalTimelineItem {
  id: string;
  goalId: string;
  goalTitle: string;
  category: GoalCategory;
  hex: string;
  message: string;
  timestamp: string;
  dateLabel: string;
}

export interface GoalAnalyticsResult {
  totalGoals: number;
  activeGoals: number;
  completedGoals: number;
  onHoldGoals: number;
  notStartedGoals: number;
  inProgressGoals: number;
  overdueGoals: number;
  overallProgress: number;
  totalMilestones: number;
  completedMilestones: number;
  milestoneCompletionRate: number;
  goalItems: {
    id: string;
    title: string;
    category: GoalCategory;
    hex: string;
    status: PersonalGoal['status'];
    priority: PersonalGoal['priority'];
    progress: number;
    overdue: boolean;
    targetDate: string;
    milestonesDone: number;
    milestonesTotal: number;
    linkedTasksCompleted: number;
    linkedTasksTotal: number;
  }[];
  timeline: GoalTimelineItem[];
}

export interface TimeCategoryEntry {
  category: ActivityCategory;
  hours: number;
  pct: number;
  activityCount: number;
  hex: string;
}

export interface TimeDistributionResult {
  totalHours: number;
  activityCount: number;
  studyHours: number;
  workHours: number;
  programmingHours: number;
  healthHours: number;
  personalHours: number;
  categories: TimeCategoryEntry[];
}

export function computeAnalyticsOverview(
  data: WorkspaceData,
  now: Date = new Date(),
): AnalyticsOverview {
  const totalTasks = data.tasks.length;
  const completedTasks = data.tasks.filter(
    (t) => t.completed || t.status === 'completed',
  ).length;
  const pendingTasks = totalTasks - completedTasks;
  const taskCompletionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const habitMetrics = computeHabitDashboardMetrics(data.habits, now);
  const goalMetrics = computeGoalDashboardMetrics(data.goals, now);

  const totalActivities = data.activities.length;
  const completedActivities = data.activities.filter((a) => a.completed).length;
  const activityCompletionRate =
    totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0;

  const domainRates: number[] = [];
  if (totalTasks > 0) domainRates.push(taskCompletionRate);
  if (habitMetrics.totalActive > 0) domainRates.push(habitMetrics.overallCompletionPct);
  if (goalMetrics.totalGoals > 0) domainRates.push(goalMetrics.overallProgress);
  if (totalActivities > 0) domainRates.push(activityCompletionRate);

  const overallProductivityScore =
    domainRates.length > 0
      ? Math.round(domainRates.reduce((sum, v) => sum + v, 0) / domainRates.length)
      : 0;

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    taskCompletionRate,
    activeHabits: habitMetrics.totalActive,
    habitCompletionRate: habitMetrics.overallCompletionPct,
    currentStreak: habitMetrics.currentStreak,
    bestStreak: habitMetrics.bestStreak,
    activeGoals: goalMetrics.activeGoals,
    completedGoals: goalMetrics.completedGoals,
    onHoldGoals: goalMetrics.onHoldGoals,
    totalGoals: goalMetrics.totalGoals,
    overallGoalProgress: goalMetrics.overallProgress,
    totalActivities,
    completedActivities,
    activityCompletionRate,
    overallProductivityScore,
  };
}

export function computeProductivitySeries(
  data: WorkspaceData,
  periodDays: AnalyticsPeriodDays,
  granularity: ProductivityGranularity,
  now: Date = new Date(),
): ProductivitySeriesResult {
  const endIso = toIsoDate(now);
  const startIso = addDaysIso(endIso, -(periodDays - 1));

  interface DailyAccum {
    iso: string;
    completedActivities: number;
    totalActivities: number;
    completedTasks: number;
    totalTasks: number;
    hours: number;
  }

  const dailyRecords: DailyAccum[] = [];
  for (let i = 0; i < periodDays; i++) {
    const iso = addDaysIso(startIso, i);
    const dayActs = data.activities.filter((a) => a.date === iso);
    const doneActs = dayActs.filter((a) => a.completed);
    const dayTasks = data.tasks.filter((t) => t.dueDate === iso);
    const doneTasks = dayTasks.filter((t) => t.completed || t.status === 'completed');
    const hours = doneActs.reduce((sum, a) => sum + getActivityDurationHours(a), 0);

    dailyRecords.push({
      iso,
      completedActivities: doneActs.length,
      totalActivities: dayActs.length,
      completedTasks: doneTasks.length,
      totalTasks: dayTasks.length,
      hours,
    });
  }

  const bucketMap = new Map<
    string,
    {
      key: string;
      label: string;
      fullLabel: string;
      completedActivities: number;
      totalActivities: number;
      completedTasks: number;
      totalTasks: number;
      hours: number;
    }
  >();

  for (const rec of dailyRecords) {
    const d = parseIsoDate(rec.iso);
    let key = rec.iso;
    let label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    let fullLabel = formatShortDate(rec.iso);

    if (granularity === 'weekly') {
      const monIso = getMondayOfWeekIso(rec.iso);
      const monDate = parseIsoDate(monIso);
      key = monIso;
      label = monDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      fullLabel = `Week of ${label}`;
    } else if (granularity === 'monthly') {
      key = rec.iso.slice(0, 7);
      label = d.toLocaleDateString('en-US', { month: 'short' });
      fullLabel = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }

    const existing = bucketMap.get(key) || {
      key,
      label,
      fullLabel,
      completedActivities: 0,
      totalActivities: 0,
      completedTasks: 0,
      totalTasks: 0,
      hours: 0,
    };

    existing.completedActivities += rec.completedActivities;
    existing.totalActivities += rec.totalActivities;
    existing.completedTasks += rec.completedTasks;
    existing.totalTasks += rec.totalTasks;
    existing.hours += rec.hours;
    bucketMap.set(key, existing);
  }

  const points: ProductivityPoint[] = Array.from(bucketMap.values()).map((b) => {
    const totalCount = b.totalActivities + b.totalTasks;
    const completedCount = b.completedActivities + b.completedTasks;
    const productivityPct =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return {
      key: b.key,
      label: b.label,
      fullLabel: b.fullLabel,
      productivityPct,
      completedActivities: b.completedActivities,
      totalActivities: b.totalActivities,
      completedTasks: b.completedTasks,
      totalTasks: b.totalTasks,
      completedCount,
      totalCount,
      hours: Number(b.hours.toFixed(1)),
    };
  });

  const activeBuckets = points.filter((p) => p.totalCount > 0);
  const totalTracked = points.reduce((s, p) => s + p.totalCount, 0);
  const totalCompleted = points.reduce((s, p) => s + p.completedCount, 0);
  const totalHours = Number(points.reduce((s, p) => s + p.hours, 0).toFixed(1));
  const averagePct =
    activeBuckets.length > 0
      ? Math.round(
          activeBuckets.reduce((s, p) => s + p.productivityPct, 0) / activeBuckets.length,
        )
      : 0;

  return {
    points,
    hasData: totalTracked > 0,
    averagePct,
    totalCompleted,
    totalTracked,
    totalHours,
  };
}

export function computeTaskAnalytics(
  tasks: TaskItem[],
  periodDays: AnalyticsPeriodDays,
  now: Date = new Date(),
): TaskAnalyticsResult {
  let completed = 0;
  let overdue = 0;
  let inProgress = 0;
  let pending = 0;

  for (const t of tasks) {
    const isDone = t.completed || t.status === 'completed';
    if (isDone) {
      completed += 1;
    } else if (isTaskOverdue(t, now)) {
      overdue += 1;
    } else if (t.status === 'in_progress') {
      inProgress += 1;
    } else {
      pending += 1;
    }
  }

  const endIso = toIsoDate(now);
  const barDays = periodDays === 7 ? 7 : periodDays === 30 ? 14 : 30;
  const startIso = addDaysIso(endIso, -(barDays - 1));

  const dailyCompletions = [];
  for (let i = 0; i < barDays; i++) {
    const iso = addDaysIso(startIso, i);
    const d = parseIsoDate(iso);
    const dueOnDay = tasks.filter((t) => t.dueDate === iso);
    const doneOnDay = dueOnDay.filter((t) => t.completed || t.status === 'completed');
    dailyCompletions.push({
      iso,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      fullLabel: formatShortDate(iso),
      completed: doneOnDay.length,
      totalDue: dueOnDay.length,
    });
  }

  const total = tasks.length;
  const categoryDistribution = TASK_CATEGORIES.map((category) => {
    const matching = tasks.filter((t) => t.category === category);
    const count = matching.length;
    const done = matching.filter((t) => t.completed || t.status === 'completed').length;
    return {
      category,
      count,
      completed: done,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
      hex: getCategoryStyle(category).hex,
    };
  })
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);

  const priorityMeta: { priority: TaskPriority; hex: string }[] = [
    { priority: 'Urgent', hex: '#FB7185' },
    { priority: 'High', hex: '#FBBF24' },
    { priority: 'Medium', hex: '#38BDF8' },
    { priority: 'Low', hex: '#94A3B8' },
  ];

  const priorityStats = priorityMeta.map(({ priority, hex }) => {
    const matching = tasks.filter((t) => t.priority === priority);
    const done = matching.filter((t) => t.completed || t.status === 'completed').length;
    return {
      priority,
      total: matching.length,
      completed: done,
      pending: matching.length - done,
      completionRate: matching.length > 0 ? Math.round((done / matching.length) * 100) : 0,
      hex,
    };
  });

  return {
    total,
    statusCounts: {
      completed,
      pending,
      inProgress,
      overdue,
    },
    dailyCompletions,
    categoryDistribution,
    priorityStats,
  };
}

export function computeHabitAnalytics(
  habits: WorkspaceData['habits'],
  periodDays: AnalyticsPeriodDays,
  now: Date = new Date(),
): HabitAnalyticsResult {
  const metrics = computeHabitDashboardMetrics(habits, now);
  const todayIso = toIsoDate(now);
  const todayIdx = getTodayWeekdayIndex(now);
  const mondayIso = getMondayOfWeekIso(todayIso);

  const weeklyPerformance = [];
  for (let i = 0; i < 7; i++) {
    const iso = addDaysIso(mondayIso, i);
    const d = parseIsoDate(iso);
    const isFuture = i > todayIdx;
    let scheduled = 0;
    let completed = 0;

    if (!isFuture) {
      for (const h of habits) {
        const earliest = h.completedDates[0];
        const effectiveStart = earliest && earliest < h.createdAt ? earliest : h.createdAt;
        if (iso < effectiveStart && !h.completedDates.includes(iso)) continue;
        if (isHabitScheduledOnDate(h, iso) || h.completedDates.includes(iso)) {
          scheduled += 1;
          if (h.completedDates.includes(iso)) completed += 1;
        }
      }
    }

    weeklyPerformance.push({
      iso,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      fullLabel: formatShortDate(iso),
      completed,
      scheduled,
      ratePct: scheduled > 0 ? Math.round((completed / scheduled) * 100) : 0,
      isToday: i === todayIdx,
      isFuture,
    });
  }

  // Consistency heatmap over periodDays (aligned neatly by days)
  const heatmapStartIso = addDaysIso(todayIso, -(periodDays - 1));
  const heatmapCells: HabitHeatmapCell[] = [];
  for (let i = 0; i < periodDays; i++) {
    const iso = addDaysIso(heatmapStartIso, i);
    let scheduledCount = 0;
    let completedCount = 0;

    for (const h of habits) {
      const earliest = h.completedDates[0];
      const effectiveStart = earliest && earliest < h.createdAt ? earliest : h.createdAt;
      const done = h.completedDates.includes(iso);
      if (iso < effectiveStart && !done) continue;
      if (isHabitScheduledOnDate(h, iso) || done) {
        scheduledCount += 1;
        if (done) completedCount += 1;
      }
    }

    const ratePct =
      scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0;
    let level: HabitHeatmapCell['level'] = -1;
    if (scheduledCount > 0) {
      if (completedCount === 0) level = 0;
      else if (ratePct < 40) level = 1;
      else if (ratePct < 75) level = 2;
      else if (ratePct < 100) level = 3;
      else level = 4;
    }

    heatmapCells.push({
      iso,
      label: formatShortDate(iso),
      completedCount,
      scheduledCount,
      ratePct,
      level,
    });
  }

  const perHabitComparison = habits
    .map((h) => {
      const stats = computeHabitStats(h, now);
      return {
        id: h.id,
        name: h.name,
        category: h.category,
        hex: getCategoryStyle(h.category).hex,
        completionRate: stats.completionRate,
        currentStreak: stats.currentStreak,
        bestStreak: stats.bestStreak,
        totalCompletions: stats.totalCompletions,
      };
    })
    .sort((a, b) => b.completionRate - a.completionRate);

  return {
    totalActive: metrics.totalActive,
    overallCompletionRate: metrics.overallCompletionPct,
    currentStreak: metrics.currentStreak,
    bestStreak: metrics.bestStreak,
    weeklyPerformance,
    heatmapCells,
    perHabitComparison,
  };
}

export function computeGoalAnalytics(
  goals: PersonalGoal[],
  tasks: TaskItem[],
  now: Date = new Date(),
): GoalAnalyticsResult {
  const metrics = computeGoalDashboardMetrics(goals, now);

  const notStartedGoals = goals.filter((g) => g.status === 'Not Started').length;
  const inProgressGoals = goals.filter((g) => g.status === 'In Progress').length;

  let totalMilestones = 0;
  let completedMilestones = 0;
  for (const g of goals) {
    totalMilestones += g.milestones.length;
    completedMilestones += g.milestones.filter((m) => m.completed).length;
  }
  const milestoneCompletionRate =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const goalItems = goals
    .map((g) => {
      const linked = computeLinkedTasksStats(tasks, g.id);
      return {
        id: g.id,
        title: g.title,
        category: g.category,
        hex: getCategoryStyle(g.category).hex,
        status: g.status,
        priority: g.priority,
        progress: computeGoalProgress(g),
        overdue: isGoalOverdue(g, now),
        targetDate: g.targetDate,
        milestonesDone: g.milestones.filter((m) => m.completed).length,
        milestonesTotal: g.milestones.length,
        linkedTasksCompleted: linked.completed,
        linkedTasksTotal: linked.total,
      };
    })
    .sort((a, b) => b.progress - a.progress);

  const timeline: GoalTimelineItem[] = goals
    .flatMap((g) =>
      (g.activityLog || []).map((entry) => {
        const d = new Date(entry.timestamp);
        const dateLabel = Number.isNaN(d.getTime())
          ? entry.timestamp.slice(0, 10)
          : d.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
        return {
          id: entry.id,
          goalId: g.id,
          goalTitle: g.title,
          category: g.category,
          hex: getCategoryStyle(g.category).hex,
          message: entry.message,
          timestamp: entry.timestamp,
          dateLabel,
        };
      }),
    )
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 10);

  return {
    totalGoals: metrics.totalGoals,
    activeGoals: metrics.activeGoals,
    completedGoals: metrics.completedGoals,
    onHoldGoals: metrics.onHoldGoals,
    notStartedGoals,
    inProgressGoals,
    overdueGoals: metrics.overdueGoals,
    overallProgress: metrics.overallProgress,
    totalMilestones,
    completedMilestones,
    milestoneCompletionRate,
    goalItems,
    timeline,
  };
}

export function computeTimeDistribution(
  activities: ScheduleActivity[],
  periodDays: AnalyticsPeriodDays,
  mode: TimeDistributionMode,
  now: Date = new Date(),
): TimeDistributionResult {
  const endIso = toIsoDate(now);
  const startIso = addDaysIso(endIso, -(periodDays - 1));

  const scoped = activities.filter((a) => {
    if (a.date < startIso || a.date > endIso) return false;
    if (mode === 'completed' && !a.completed) return false;
    return getActivityDurationHours(a) > 0;
  });

  const map = new Map<ActivityCategory, { hours: number; count: number }>();
  let totalHoursRaw = 0;

  for (const act of scoped) {
    const hrs = getActivityDurationHours(act);
    totalHoursRaw += hrs;
    const prev = map.get(act.category) || { hours: 0, count: 0 };
    map.set(act.category, { hours: prev.hours + hrs, count: prev.count + 1 });
  }

  const totalHours = Number(totalHoursRaw.toFixed(1));

  const categories: TimeCategoryEntry[] = Array.from(map.entries())
    .map(([category, info]) => {
      const hours = Number(info.hours.toFixed(1));
      const pct = totalHoursRaw > 0 ? Math.round((info.hours / totalHoursRaw) * 100) : 0;
      return {
        category,
        hours,
        pct,
        activityCount: info.count,
        hex: getCategoryStyle(category).hex,
      };
    })
    .sort((a, b) => b.hours - a.hours);

  const getCatHours = (cat: ActivityCategory): number =>
    Number((map.get(cat)?.hours || 0).toFixed(1));

  return {
    totalHours,
    activityCount: scoped.length,
    studyHours: getCatHours('Study'),
    workHours: getCatHours('Work'),
    programmingHours: getCatHours('Programming'),
    healthHours: getCatHours('Health'),
    personalHours: getCatHours('Personal'),
    categories,
  };
}
