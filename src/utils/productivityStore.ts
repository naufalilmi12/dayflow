import {
  AccentColorPreference,
  ActivityCategory,
  ActivityPriority,
  DailyReflectionFields,
  DailyReminderSchedulePreference,
  DailyReviewAnswers,
  DailyReviewEntry,
  DateFormatPreference,
  FirstDayOfWeekPreference,
  GoalActivityEntry,
  GoalCategory,
  GoalMilestone,
  GoalPriority,
  GoalStatus,
  HabitCategory,
  HabitFrequency,
  HabitItem,
  JournalCategory,
  JournalMood,
  LanguagePreference,
  LayoutDensityPreference,
  NotificationPreferences,
  NotificationSoundPreference,
  PersonalGoal,
  ReminderTiming,
  ScheduleActivity,
  SubtaskItem,
  TaskCategory,
  TaskItem,
  TaskPriority,
  TaskStatus,
  ThemeModePreference,
  TimeFormatPreference,
  WeeklyDayPoint,
  WorkspaceData,
  WorkspaceDefaultRoute,
  WorkspaceSettings,
} from '../types/productivity';
import {
  ACTIVITY_CATEGORIES,
  GOAL_CATEGORIES,
  GOAL_PRIORITIES,
  GOAL_STATUSES,
  HABIT_CATEGORIES,
  HABIT_FREQUENCIES,
  JOURNAL_CATEGORIES,
  JOURNAL_MOODS,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
} from './categoryTheme';

const STORAGE_PREFIX = 'dayflow_workspace_v1_';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function createUuid(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const WEEKDAY_LABELS = [
  { short: 'Mon', full: 'Monday' },
  { short: 'Tue', full: 'Tuesday' },
  { short: 'Wed', full: 'Wednesday' },
  { short: 'Thu', full: 'Thursday' },
  { short: 'Fri', full: 'Friday' },
  { short: 'Sat', full: 'Saturday' },
  { short: 'Sun', full: 'Sunday' },
];

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + deltaDays);
  return toIsoDate(d);
}

export function getMondayOfWeekIso(referenceIso: string): string {
  const d = parseIsoDate(referenceIso);
  const idx = getTodayWeekdayIndex(d);
  d.setDate(d.getDate() - idx);
  return toIsoDate(d);
}

export function getTodayWeekdayIndex(now: Date = new Date()): number {
  const day = now.getDay();
  return day === 0 ? 6 : day - 1;
}

interface ActiveFormattingPrefs {
  language: LanguagePreference;
  dateFormat: DateFormatPreference;
  timeFormat: TimeFormatPreference;
  firstDayOfWeek: FirstDayOfWeekPreference;
}

let activeFormattingPrefs: ActiveFormattingPrefs = {
  language: 'en',
  dateFormat: 'MMM d, yyyy',
  timeFormat: '24h',
  firstDayOfWeek: 'monday',
};

export function syncActiveWorkspaceFormatting(
  settings: Pick<
    WorkspaceSettings,
    'language' | 'dateFormat' | 'timeFormat' | 'firstDayOfWeek'
  >,
): void {
  activeFormattingPrefs = {
    language: settings.language === 'id' ? 'id' : 'en',
    dateFormat: settings.dateFormat || 'MMM d, yyyy',
    timeFormat: settings.timeFormat === '12h' ? '12h' : '24h',
    firstDayOfWeek: settings.firstDayOfWeek === 'sunday' ? 'sunday' : 'monday',
  };
}

export function getActiveFirstDayOfWeek(): FirstDayOfWeekPreference {
  return activeFormattingPrefs.firstDayOfWeek;
}

export function getWeekdayLabelsOrdered(
  firstDay: FirstDayOfWeekPreference = activeFormattingPrefs.firstDayOfWeek,
): string[] {
  return firstDay === 'sunday'
    ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
}

export function getMonthGridStartOffset(
  year: number,
  month: number,
  firstDay: FirstDayOfWeekPreference = activeFormattingPrefs.firstDayOfWeek,
): number {
  const jsDay = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
  return firstDay === 'sunday' ? jsDay : (jsDay + 6) % 7;
}

export function getWeekStartDateIso(
  referenceIso: string,
  firstDay: FirstDayOfWeekPreference = activeFormattingPrefs.firstDayOfWeek,
): string {
  const d = parseIsoDate(referenceIso);
  const jsDay = d.getDay();
  const offset = firstDay === 'sunday' ? jsDay : (jsDay + 6) % 7;
  d.setDate(d.getDate() - offset);
  return toIsoDate(d);
}

export function getGreetingForDate(
  now: Date = new Date(),
  language: LanguagePreference = activeFormattingPrefs.language,
): string {
  const hour = now.getHours();
  if (language === 'id') {
    if (hour >= 5 && hour < 11) return 'Selamat Pagi';
    if (hour >= 11 && hour < 15) return 'Selamat Siang';
    if (hour >= 15 && hour < 19) return 'Selamat Sore';
    return 'Selamat Malam';
  }
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function formatLongDate(now: Date = new Date()): string {
  const locale = activeFormattingPrefs.language === 'id' ? 'id-ID' : 'en-US';
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const weekday = now.toLocaleDateString(locale, { weekday: 'long' });

  if (activeFormattingPrefs.dateFormat === 'dd/MM/yyyy') {
    return `${weekday}, ${d}/${m}/${y}`;
  }
  if (activeFormattingPrefs.dateFormat === 'MM/dd/yyyy') {
    return `${weekday}, ${m}/${d}/${y}`;
  }
  if (activeFormattingPrefs.dateFormat === 'yyyy-MM-dd') {
    return `${weekday}, ${y}-${m}-${d}`;
  }
  return now.toLocaleDateString(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(iso: string): string {
  const dateObj = parseIsoDate(iso);
  const locale = activeFormattingPrefs.language === 'id' ? 'id-ID' : 'en-US';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');

  if (activeFormattingPrefs.dateFormat === 'dd/MM/yyyy') {
    return `${d}/${m}/${y}`;
  }
  if (activeFormattingPrefs.dateFormat === 'MM/dd/yyyy') {
    return `${m}/${d}/${y}`;
  }
  if (activeFormattingPrefs.dateFormat === 'yyyy-MM-dd') {
    return `${y}-${m}-${d}`;
  }
  return dateObj.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDisplayTime(
  hhmm: string,
  timeFormat: TimeFormatPreference = activeFormattingPrefs.timeFormat,
): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const paddedM = String(m).padStart(2, '0');
  if (timeFormat === '12h') {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:${paddedM} ${suffix}`;
  }
  return `${String(h).padStart(2, '0')}:${paddedM}`;
}

export function formatTimeRange(
  startHhmm: string,
  endHhmm: string,
  timeFormat: TimeFormatPreference = activeFormattingPrefs.timeFormat,
): string {
  return `${formatDisplayTime(startHhmm, timeFormat)} – ${formatDisplayTime(endHhmm, timeFormat)}`;
}

export function getTodayIsoDate(now: Date = new Date()): string {
  return toIsoDate(now);
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function getActivityDurationHours(activity: ScheduleActivity): number {
  const start = timeToMinutes(activity.startTime);
  const end = timeToMinutes(activity.endTime);
  if (end <= start) return 0;
  return (end - start) / 60;
}

export type ActivityTimelineStatus = 'completed' | 'in_progress' | 'upcoming';

export function getActivityStatus(
  activity: ScheduleActivity,
  now: Date = new Date(),
): ActivityTimelineStatus {
  if (activity.completed) return 'completed';
  const todayIso = toIsoDate(now);
  if (activity.date < todayIso) {
    return 'upcoming';
  }
  if (activity.date === todayIso) {
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const startMins = timeToMinutes(activity.startTime);
    const endMins = timeToMinutes(activity.endTime);
    if (currentMins >= startMins && currentMins < endMins) {
      return 'in_progress';
    }
  }
  return 'upcoming';
}

export function isTaskOverdue(task: TaskItem, now: Date = new Date()): boolean {
  if (task.completed || task.status === 'completed') return false;
  const todayIso = toIsoDate(now);
  if (task.dueDate < todayIso) return true;
  if (task.dueDate > todayIso) return false;
  const currentMins = now.getHours() * 60 + now.getMinutes();
  return timeToMinutes(task.dueTime) < currentMins;
}

/**
 * Finds all activities on the same date whose time range overlaps [startTime, endTime).
 */
export function findOverlappingActivities(
  activities: ScheduleActivity[],
  date: string,
  startTime: string,
  endTime: string,
  excludeId?: string,
): ScheduleActivity[] {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (end <= start) return [];

  return activities.filter((item) => {
    if (excludeId && item.id === excludeId) return false;
    if (item.date !== date) return false;
    const itemStart = timeToMinutes(item.startTime);
    const itemEnd = timeToMinutes(item.endTime);
    return start < itemEnd && end > itemStart;
  });
}

export function computeDailyOverview(data: WorkspaceData, now: Date = new Date()) {
  const todayIso = toIsoDate(now);
  const todayActivities = data.activities.filter((a) => a.date === todayIso);

  const totalActivities = todayActivities.length;
  const completedActivities = todayActivities.filter((a) => a.completed).length;
  const pendingActivities = totalActivities - completedActivities;

  const totalTasks = data.tasks.length;
  const completedTasks = data.tasks.filter((t) => t.completed || t.status === 'completed').length;
  const pendingTasks = totalTasks - completedTasks;
  const overdueTasks = data.tasks.filter((t) => isTaskOverdue(t, now)).length;
  const taskCompletionPct =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const habitMetrics = computeHabitDashboardMetrics(data.habits, now);
  const scheduledTodayHabits = data.habits.filter((h) => isHabitScheduledOnDate(h, todayIso));
  const totalHabits = scheduledTodayHabits.length;
  const completedHabits = scheduledTodayHabits.filter((h) =>
    h.completedDates.includes(todayIso),
  ).length;

  const todayAndOverdueTasks = data.tasks.filter(
    (t) => t.dueDate <= todayIso,
  );
  const completedTodayTasks = todayAndOverdueTasks.filter((t) => t.completed).length;

  const totalTrackedItems = totalActivities + todayAndOverdueTasks.length + totalHabits;
  const completedTrackedItems = completedActivities + completedTodayTasks + completedHabits;

  const productivityPct =
    totalTrackedItems > 0 ? Math.round((completedTrackedItems / totalTrackedItems) * 100) : 0;

  const productiveHours = Number(
    todayActivities
      .filter((a) => a.completed)
      .reduce((sum, a) => sum + getActivityDurationHours(a), 0)
      .toFixed(1),
  );

  return {
    totalActivities,
    completedActivities,
    pendingActivities,
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    taskCompletionPct,
    totalHabits,
    completedHabits,
    habitMetrics,
    productivityPct,
    productiveHours,
  };
}

export function computeWeeklySeries(
  data: WorkspaceData,
  now: Date = new Date(),
): { days: WeeklyDayPoint[]; averagePct: number; totalHours: number } {
  const todayIso = toIsoDate(now);
  const todayIdx = getTodayWeekdayIndex(now);
  const mondayIso = getMondayOfWeekIso(todayIso);
  const overview = computeDailyOverview(data, now);

  const days: WeeklyDayPoint[] = WEEKDAY_LABELS.map((meta, idx) => {
    if (idx === todayIdx) {
      return {
        dayIndex: idx,
        label: meta.short,
        fullLabel: meta.full,
        completionPct: overview.productivityPct,
        productiveHours: overview.productiveHours,
        isToday: true,
        isFuture: false,
      };
    }

    if (idx > todayIdx) {
      return {
        dayIndex: idx,
        label: meta.short,
        fullLabel: meta.full,
        completionPct: 0,
        productiveHours: 0,
        isToday: false,
        isFuture: true,
      };
    }

    const dayIso = addDaysIso(mondayIso, idx);
    const dayActs = data.activities.filter((a) => a.date === dayIso);
    if (dayActs.length > 0) {
      const done = dayActs.filter((a) => a.completed);
      const pct = Math.round((done.length / dayActs.length) * 100);
      const hrs = Number(
        done.reduce((s, a) => s + getActivityDurationHours(a), 0).toFixed(1),
      );
      return {
        dayIndex: idx,
        label: meta.short,
        fullLabel: meta.full,
        completionPct: pct,
        productiveHours: hrs,
        isToday: false,
        isFuture: false,
      };
    }

    const snap = data.weekBaseline[idx] || { completionPct: 0, productiveHours: 0 };
    return {
      dayIndex: idx,
      label: meta.short,
      fullLabel: meta.full,
      completionPct: snap.completionPct,
      productiveHours: snap.productiveHours,
      isToday: false,
      isFuture: false,
    };
  });

  const elapsedDays = days.filter((d) => !d.isFuture);
  const averagePct =
    elapsedDays.length > 0
      ? Math.round(elapsedDays.reduce((s, d) => s + d.completionPct, 0) / elapsedDays.length)
      : 0;
  const totalHours = Number(
    elapsedDays.reduce((s, d) => s + d.productiveHours, 0).toFixed(1),
  );

  return { days, averagePct, totalHours };
}

export type HabitCalendarDayStatus = 'completed' | 'missed' | 'pending' | 'not_scheduled';

export interface HabitStats {
  currentStreak: number;
  bestStreak: number;
  totalCompletions: number;
  completionRate: number;
  completedToday: boolean;
  scheduledToday: boolean;
}

export interface HabitDashboardMetrics {
  totalActive: number;
  completedToday: number;
  remainingToday: number;
  overallCompletionPct: number;
  currentStreak: number;
  bestStreak: number;
}

export interface HabitSuggestionTemplate {
  name: string;
  description: string;
  category: HabitCategory;
  frequency: HabitFrequency;
  scheduledDays: number[];
  targetDaysPerWeek: number;
  reminderTime: string;
  notes: string;
}

export const HABIT_SUGGESTIONS: HabitSuggestionTemplate[] = [
  {
    name: 'Wake Up Early',
    description: 'Start the morning ahead of schedule with calm focus and hydration.',
    category: 'Personal',
    frequency: 'Daily',
    scheduledDays: [0, 1, 2, 3, 4, 5, 6],
    targetDaysPerWeek: 7,
    reminderTime: '05:30',
    notes: 'Keep phone outside the bedroom and open curtains immediately.',
  },
  {
    name: 'Study Programming',
    description: 'Practice coding, TypeScript patterns, or system architecture daily.',
    category: 'Programming',
    frequency: 'Daily',
    scheduledDays: [0, 1, 2, 3, 4, 5, 6],
    targetDaysPerWeek: 7,
    reminderTime: '19:00',
    notes: 'Focus on building real modules rather than passive watching.',
  },
  {
    name: 'Learn Japanese',
    description: 'Review vocabulary, kanji flashcards, and active listening practice.',
    category: 'Study',
    frequency: 'Specific Days',
    scheduledDays: [0, 1, 2, 3, 4],
    targetDaysPerWeek: 5,
    reminderTime: '20:00',
    notes: '20 minutes SRS review + 10 minutes reading or shadowing.',
  },
  {
    name: 'Daily Exercise',
    description: 'Complete structured strength, cardio, or mobility training.',
    category: 'Fitness',
    frequency: 'Specific Days',
    scheduledDays: [0, 2, 4, 5],
    targetDaysPerWeek: 4,
    reminderTime: '07:00',
    notes: 'Prioritize consistency over intensity on low-energy days.',
  },
  {
    name: 'Read a Book',
    description: 'Read at least 20 pages of non-fiction, biography, or technical literature.',
    category: 'Study',
    frequency: 'Daily',
    scheduledDays: [0, 1, 2, 3, 4, 5, 6],
    targetDaysPerWeek: 7,
    reminderTime: '21:30',
    notes: 'Capture 2 key takeaways after finishing each chapter.',
  },
  {
    name: 'Drink Enough Water',
    description: 'Stay hydrated with at least 2.5L of water spread across focus blocks.',
    category: 'Health',
    frequency: 'Daily',
    scheduledDays: [0, 1, 2, 3, 4, 5, 6],
    targetDaysPerWeek: 7,
    reminderTime: '09:00',
    notes: 'Keep a full water bottle next to the desk.',
  },
  {
    name: 'Daily Reflection',
    description: 'Journal wins, lessons learned, and top priority for tomorrow.',
    category: 'Personal',
    frequency: 'Daily',
    scheduledDays: [0, 1, 2, 3, 4, 5, 6],
    targetDaysPerWeek: 7,
    reminderTime: '21:00',
    notes: 'Keep it concise: 3 sentences on progress and clarity.',
  },
];

export function syncWeekHistoryFromDates(
  completedDates: string[],
  now: Date = new Date(),
): [boolean, boolean, boolean, boolean, boolean, boolean, boolean] {
  const mondayIso = getMondayOfWeekIso(toIsoDate(now));
  const set = new Set(completedDates);
  const arr: [boolean, boolean, boolean, boolean, boolean, boolean, boolean] = [
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ];
  for (let i = 0; i < 7; i++) {
    arr[i] = set.has(addDaysIso(mondayIso, i));
  }
  return arr;
}

export function isHabitScheduledOnDate(habit: HabitItem, isoDate: string): boolean {
  if (habit.frequency === 'Daily' || habit.frequency === 'Weekly') return true;
  const idx = getTodayWeekdayIndex(parseIsoDate(isoDate));
  return habit.scheduledDays.includes(idx);
}

export function toggleHabitCompletionDate(
  habit: HabitItem,
  isoDate: string,
  now: Date = new Date(),
): HabitItem {
  const set = new Set(habit.completedDates);
  if (set.has(isoDate)) {
    set.delete(isoDate);
  } else {
    set.add(isoDate);
  }
  const nextDates = Array.from(set).sort();
  return {
    ...habit,
    completedDates: nextDates,
    weekHistory: syncWeekHistoryFromDates(nextDates, now),
  };
}

export function getHabitStatusOnDate(
  habit: HabitItem,
  isoDate: string,
  now: Date = new Date(),
): HabitCalendarDayStatus {
  const todayIso = toIsoDate(now);
  const completedSet = new Set(habit.completedDates);
  if (completedSet.has(isoDate)) return 'completed';

  const earliestCompleted = habit.completedDates[0];
  const effectiveStart =
    earliestCompleted && earliestCompleted < habit.createdAt
      ? earliestCompleted
      : habit.createdAt;

  if (isoDate < effectiveStart) return 'not_scheduled';

  if (habit.frequency === 'Specific Days') {
    const idx = getTodayWeekdayIndex(parseIsoDate(isoDate));
    if (!habit.scheduledDays.includes(idx)) return 'not_scheduled';
    return isoDate < todayIso ? 'missed' : 'pending';
  }

  if (habit.frequency === 'Weekly') {
    const mon = getMondayOfWeekIso(isoDate);
    const sun = addDaysIso(mon, 6);
    const weekCompletions = habit.completedDates.filter((d) => d >= mon && d <= sun).length;
    if (weekCompletions >= habit.targetDaysPerWeek) return 'not_scheduled';
    const currentMon = getMondayOfWeekIso(todayIso);
    if (mon < currentMon && isoDate < todayIso) return 'missed';
    return isoDate >= todayIso ? 'pending' : 'not_scheduled';
  }

  // Daily
  return isoDate < todayIso ? 'missed' : 'pending';
}

export function computeHabitStats(habit: HabitItem, now: Date = new Date()): HabitStats {
  const todayIso = toIsoDate(now);
  const sortedUniqueDates = Array.from(new Set(habit.completedDates)).sort();
  const completedSet = new Set(sortedUniqueDates);
  const totalCompletions = sortedUniqueDates.length;
  const completedToday = completedSet.has(todayIso);
  const scheduledToday = isHabitScheduledOnDate(habit, todayIso);

  const earliestCompleted = sortedUniqueDates[0];
  let startIso =
    earliestCompleted && earliestCompleted < habit.createdAt
      ? earliestCompleted
      : habit.createdAt;
  if (startIso > todayIso) startIso = todayIso;

  // Guard against unreasonably old dates (> 3 years)
  const minGuardIso = addDaysIso(todayIso, -1095);
  if (startIso < minGuardIso) startIso = minGuardIso;

  const weekCountMap = new Map<string, number>();
  for (const d of sortedUniqueDates) {
    if (d <= todayIso) {
      const mon = getMondayOfWeekIso(d);
      weekCountMap.set(mon, (weekCountMap.get(mon) || 0) + 1);
    }
  }
  const currentWeekMon = getMondayOfWeekIso(todayIso);

  let runningStreak = 0;
  let bestStreak = 0;
  let scheduledTotal = 0;
  let scheduledCompleted = 0;

  let cursor = startIso;
  let safety = 0;
  while (cursor <= todayIso && safety < 1100) {
    safety += 1;
    const isDone = completedSet.has(cursor);

    if (habit.frequency === 'Weekly') {
      if (isDone) {
        runningStreak += 1;
        if (runningStreak > bestStreak) bestStreak = runningStreak;
      } else {
        const cursorMon = getMondayOfWeekIso(cursor);
        const weekDone = weekCountMap.get(cursorMon) || 0;
        if (cursorMon < currentWeekMon && weekDone < habit.targetDaysPerWeek) {
          runningStreak = 0;
        }
      }
    } else {
      const scheduled = isHabitScheduledOnDate(habit, cursor);
      if (isDone) {
        runningStreak += 1;
        if (runningStreak > bestStreak) bestStreak = runningStreak;
        scheduledTotal += 1;
        scheduledCompleted += 1;
      } else if (scheduled) {
        scheduledTotal += 1;
        if (cursor < todayIso) {
          runningStreak = 0;
        }
      }
    }

    cursor = addDaysIso(cursor, 1);
  }

  let completionRate = 0;
  if (habit.frequency === 'Weekly') {
    let expectedTotal = 0;
    let monCursor = getMondayOfWeekIso(startIso);
    let weekSafety = 0;
    while (monCursor <= currentWeekMon && weekSafety < 200) {
      weekSafety += 1;
      const sun = addDaysIso(monCursor, 6);
      const rangeStart = monCursor < startIso ? startIso : monCursor;
      const rangeEnd = sun > todayIso ? todayIso : sun;
      // Count days between rangeStart and rangeEnd inclusive
      let daysInScope = 0;
      let dCursor = rangeStart;
      while (dCursor <= rangeEnd && daysInScope < 7) {
        daysInScope += 1;
        dCursor = addDaysIso(dCursor, 1);
      }
      expectedTotal += Math.min(habit.targetDaysPerWeek, daysInScope);
      monCursor = addDaysIso(monCursor, 7);
    }
    const completionsUpToToday = sortedUniqueDates.filter((d) => d <= todayIso).length;
    completionRate =
      expectedTotal > 0 ? Math.min(100, Math.round((completionsUpToToday / expectedTotal) * 100)) : 0;
  } else {
    completionRate =
      scheduledTotal > 0 ? Math.min(100, Math.round((scheduledCompleted / scheduledTotal) * 100)) : 0;
  }

  return {
    currentStreak: runningStreak,
    bestStreak,
    totalCompletions,
    completionRate,
    completedToday,
    scheduledToday,
  };
}

export function computeHabitDashboardMetrics(
  habits: HabitItem[],
  now: Date = new Date(),
): HabitDashboardMetrics {
  const todayIso = toIsoDate(now);
  const totalActive = habits.length;
  if (totalActive === 0) {
    return {
      totalActive: 0,
      completedToday: 0,
      remainingToday: 0,
      overallCompletionPct: 0,
      currentStreak: 0,
      bestStreak: 0,
    };
  }

  let completedToday = 0;
  let remainingToday = 0;
  let rateSum = 0;
  let maxCurrentStreak = 0;
  let maxBestStreak = 0;

  for (const h of habits) {
    const stats = computeHabitStats(h, now);
    if (stats.completedToday) completedToday += 1;
    if (stats.scheduledToday && !stats.completedToday) remainingToday += 1;
    rateSum += stats.completionRate;
    if (stats.currentStreak > maxCurrentStreak) maxCurrentStreak = stats.currentStreak;
    if (stats.bestStreak > maxBestStreak) maxBestStreak = stats.bestStreak;
  }

  return {
    totalActive,
    completedToday,
    remainingToday,
    overallCompletionPct: Math.round(rateSum / totalActive),
    currentStreak: maxCurrentStreak,
    bestStreak: maxBestStreak,
  };
}

export function getHabitStreak(habit: HabitItem | { weekHistory: boolean[] }, todayIdx: number): number {
  if ('completedDates' in habit) {
    return computeHabitStats(habit).currentStreak;
  }
  let streak = 0;
  let cursor = habit.weekHistory[todayIdx] ? todayIdx : todayIdx - 1;
  while (cursor >= 0 && habit.weekHistory[cursor]) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

export function computeGoalProgress(
  goal: Pick<PersonalGoal, 'milestones' | 'progress'>,
): number {
  if (goal.milestones.length > 0) {
    const completedCount = goal.milestones.filter((m) => m.completed).length;
    return Math.round((completedCount / goal.milestones.length) * 100);
  }
  return Math.max(0, Math.min(100, Math.round(goal.progress || 0)));
}

export function isGoalOverdue(goal: PersonalGoal, now: Date = new Date()): boolean {
  if (goal.status === 'Completed') return false;
  if (!goal.targetDate) return false;
  return goal.targetDate < toIsoDate(now);
}

export function appendGoalActivity(
  goal: PersonalGoal,
  message: string,
  now: Date = new Date(),
): PersonalGoal {
  const trimmed = message.trim();
  if (!trimmed) return goal;
  const entry: GoalActivityEntry = {
    id: createUuid(),
    message: trimmed,
    timestamp: now.toISOString(),
  };
  return {
    ...goal,
    activityLog: [entry, ...(goal.activityLog || [])].slice(0, 25),
  };
}

export function reconcileGoalMilestones(
  goal: PersonalGoal,
  nextMilestones: GoalMilestone[],
  logMessage?: string,
  now: Date = new Date(),
): PersonalGoal {
  let nextProgress = goal.progress;
  let nextStatus = goal.status;

  if (nextMilestones.length > 0) {
    const doneCount = nextMilestones.filter((m) => m.completed).length;
    nextProgress = Math.round((doneCount / nextMilestones.length) * 100);
    if (doneCount === nextMilestones.length) {
      nextStatus = 'Completed';
    } else if (goal.status === 'Completed') {
      nextStatus = 'In Progress';
    } else if (goal.status === 'Not Started' && doneCount > 0) {
      nextStatus = 'In Progress';
    }
  }

  const updated: PersonalGoal = {
    ...goal,
    milestones: nextMilestones,
    progress: nextProgress,
    status: nextStatus,
  };

  return logMessage ? appendGoalActivity(updated, logMessage, now) : updated;
}

export interface GoalActivityFeedItem {
  id: string;
  goalId: string;
  goalTitle: string;
  category: GoalCategory;
  message: string;
  timestamp: string;
}

export interface GoalDashboardMetrics {
  totalGoals: number;
  activeGoals: number;
  completedGoals: number;
  onHoldGoals: number;
  overdueGoals: number;
  overallProgress: number;
  nearestDeadlines: PersonalGoal[];
  highestProgress: PersonalGoal[];
  recentActivities: GoalActivityFeedItem[];
}

export function computeGoalDashboardMetrics(
  goals: PersonalGoal[],
  now: Date = new Date(),
): GoalDashboardMetrics {
  const totalGoals = goals.length;
  const completedGoals = goals.filter((g) => g.status === 'Completed').length;
  const onHoldGoals = goals.filter((g) => g.status === 'On Hold').length;
  const activeGoals = goals.filter(
    (g) => g.status !== 'Completed' && g.status !== 'On Hold',
  ).length;
  const overdueGoals = goals.filter((g) => isGoalOverdue(g, now)).length;
  const overallProgress =
    totalGoals > 0
      ? Math.round(goals.reduce((sum, g) => sum + computeGoalProgress(g), 0) / totalGoals)
      : 0;

  const nonCompleted = goals.filter((g) => g.status !== 'Completed');
  const nearestDeadlines = [...nonCompleted]
    .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
    .slice(0, 3);

  const highestProgress = [...(nonCompleted.length > 0 ? nonCompleted : goals)]
    .sort((a, b) => {
      const diff = computeGoalProgress(b) - computeGoalProgress(a);
      if (diff !== 0) return diff;
      return a.targetDate.localeCompare(b.targetDate);
    })
    .slice(0, 3);

  const recentActivities: GoalActivityFeedItem[] = goals
    .flatMap((g) =>
      (g.activityLog || []).map((entry) => ({
        id: entry.id,
        goalId: g.id,
        goalTitle: g.title,
        category: g.category,
        message: entry.message,
        timestamp: entry.timestamp,
      })),
    )
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 6);

  return {
    totalGoals,
    activeGoals,
    completedGoals,
    onHoldGoals,
    overdueGoals,
    overallProgress,
    nearestDeadlines,
    highestProgress,
    recentActivities,
  };
}

export function computeLinkedTasksStats(
  tasks: TaskItem[],
  goalId: string,
): {
  linkedTasks: TaskItem[];
  total: number;
  completed: number;
  progressPct: number;
} {
  const linkedTasks = tasks.filter((t) => t.linkedGoalId === goalId);
  const total = linkedTasks.length;
  const completed = linkedTasks.filter((t) => t.completed || t.status === 'completed').length;
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { linkedTasks, total, completed, progressPct };
}

function normalizeCategory(raw: string): ActivityCategory {
  if ((ACTIVITY_CATEGORIES as string[]).includes(raw)) {
    return raw as ActivityCategory;
  }
  if (raw === 'Deep Work' || raw === 'Planning') return 'Work';
  if (raw === 'Routine') return 'Personal';
  if (raw === 'Wellness') return 'Health';
  return 'Other';
}

function normalizeActivity(raw: Partial<ScheduleActivity>, fallbackDate: string): ScheduleActivity {
  const validPriorities: ActivityPriority[] = ['High', 'Medium', 'Low'];
  const validTimings: ReminderTiming[] = [5, 10, 15, 30, 60];
  const timing = Number(raw.reminderMinutesBefore) as ReminderTiming;

  return {
    id: String(raw.id || createUuid()),
    title: String(raw.title || 'Untitled Activity'),
    description: String(raw.description || ''),
    date: typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : fallbackDate,
    startTime: String(raw.startTime || '09:00'),
    endTime: String(raw.endTime || '10:00'),
    category: normalizeCategory(String(raw.category || 'Personal')),
    priority: validPriorities.includes(raw.priority as ActivityPriority)
      ? (raw.priority as ActivityPriority)
      : 'Medium',
    completed: Boolean(raw.completed),
    reminderEnabled: Boolean(raw.reminderEnabled),
    reminderMinutesBefore: validTimings.includes(timing) ? timing : 15,
  };
}

function normalizeHabit(raw: Partial<HabitItem>, fallbackDate: string): HabitItem {
  const category = HABIT_CATEGORIES.includes(raw.category as HabitCategory)
    ? (raw.category as HabitCategory)
    : 'Personal';
  const frequency = HABIT_FREQUENCIES.includes(raw.frequency as HabitFrequency)
    ? (raw.frequency as HabitFrequency)
    : 'Daily';

  const rawDays = Array.isArray(raw.scheduledDays)
    ? raw.scheduledDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    : [];
  const scheduledDays =
    frequency === 'Specific Days' && rawDays.length > 0
      ? Array.from(new Set(rawDays)).sort((a, b) => a - b)
      : [0, 1, 2, 3, 4, 5, 6];

  const targetDaysPerWeek =
    frequency === 'Daily'
      ? 7
      : frequency === 'Specific Days'
        ? Math.max(1, Math.min(7, Number(raw.targetDaysPerWeek) || scheduledDays.length))
        : Math.max(1, Math.min(7, Number(raw.targetDaysPerWeek) || 5));

  let completedDates: string[] = [];
  if (Array.isArray(raw.completedDates)) {
    completedDates = raw.completedDates.filter(
      (d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d),
    );
  } else if (Array.isArray(raw.weekHistory)) {
    const mon = getMondayOfWeekIso(fallbackDate);
    raw.weekHistory.forEach((done, idx) => {
      if (done && idx >= 0 && idx < 7) {
        completedDates.push(addDaysIso(mon, idx));
      }
    });
  }

  completedDates = Array.from(new Set(completedDates)).sort();
  const createdAt =
    typeof raw.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.createdAt)
      ? raw.createdAt
      : completedDates[0] && completedDates[0] < fallbackDate
        ? completedDates[0]
        : addDaysIso(fallbackDate, -7);

  return {
    id: String(raw.id || createUuid()),
    name: String(raw.name || 'Untitled Habit'),
    description: String(raw.description || ''),
    category,
    frequency,
    scheduledDays,
    targetDaysPerWeek,
    reminderTime: typeof raw.reminderTime === 'string' ? raw.reminderTime : '',
    notes: String(raw.notes || ''),
    completedDates,
    createdAt,
    weekHistory: syncWeekHistoryFromDates(completedDates, parseIsoDate(fallbackDate)),
  };
}

function normalizeTask(raw: Partial<TaskItem>, fallbackDate: string): TaskItem {
  const priority = TASK_PRIORITIES.includes(raw.priority as TaskPriority)
    ? (raw.priority as TaskPriority)
    : 'Medium';
  const category = TASK_CATEGORIES.includes(raw.category as TaskCategory)
    ? (raw.category as TaskCategory)
    : 'Personal';
  const completed = Boolean(raw.completed) || raw.status === 'completed';
  const status: TaskStatus = completed
    ? 'completed'
    : raw.status === 'in_progress'
      ? 'in_progress'
      : 'todo';

  const subtasks: SubtaskItem[] = Array.isArray(raw.subtasks)
    ? raw.subtasks.map((st) => ({
        id: String(st?.id || createUuid()),
        title: String(st?.title || 'Subtask'),
        completed: Boolean(st?.completed),
      }))
    : [];

  return {
    id: String(raw.id || createUuid()),
    title: String(raw.title || 'Untitled Task'),
    description: String(raw.description || ''),
    notes: String(raw.notes || ''),
    dueDate:
      typeof raw.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dueDate)
        ? raw.dueDate
        : fallbackDate,
    dueTime: String(raw.dueTime || '17:00'),
    priority,
    category,
    status,
    completed,
    subtasks,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    linkedActivityId: typeof raw.linkedActivityId === 'string' ? raw.linkedActivityId : undefined,
    linkedGoalId:
      typeof raw.linkedGoalId === 'string' && raw.linkedGoalId.trim()
        ? raw.linkedGoalId
        : undefined,
  };
}

function normalizeGoalCategory(raw: string): GoalCategory {
  if ((GOAL_CATEGORIES as string[]).includes(raw)) {
    return raw as GoalCategory;
  }
  if (raw === 'Work' || raw === 'Deep Work') return 'Career';
  if (raw === 'Study') return 'Education';
  if (raw === 'Personal') return 'Personal Development';
  if (raw === 'Health' || raw === 'Fitness') return 'Health & Fitness';
  return 'Other';
}

function normalizeGoal(raw: Partial<PersonalGoal>, fallbackDate: string): PersonalGoal {
  const category = normalizeGoalCategory(String(raw.category || 'Personal Development'));
  const priority = GOAL_PRIORITIES.includes(raw.priority as GoalPriority)
    ? (raw.priority as GoalPriority)
    : 'Medium';

  const targetDate =
    typeof raw.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.targetDate)
      ? raw.targetDate
      : addDaysIso(fallbackDate, 30);

  let startDate =
    typeof raw.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate)
      ? raw.startDate
      : addDaysIso(fallbackDate, -14);
  if (startDate > targetDate) {
    startDate = targetDate;
  }

  const milestones: GoalMilestone[] = Array.isArray(raw.milestones)
    ? raw.milestones.map((m) => ({
        id: String(m?.id || createUuid()),
        title: String(m?.title || 'Milestone'),
        completed: Boolean(m?.completed),
        notes: String(m?.notes || ''),
        targetDate:
          typeof m?.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.targetDate)
            ? m.targetDate
            : '',
      }))
    : [];

  const rawProgress = Math.max(0, Math.min(100, Math.round(Number(raw.progress) || 0)));
  const progress =
    milestones.length > 0
      ? Math.round((milestones.filter((m) => m.completed).length / milestones.length) * 100)
      : rawProgress;

  let status: GoalStatus = GOAL_STATUSES.includes(raw.status as GoalStatus)
    ? (raw.status as GoalStatus)
    : progress === 100
      ? 'Completed'
      : progress > 0
        ? 'In Progress'
        : 'Not Started';

  if (milestones.length > 0) {
    const doneCount = milestones.filter((m) => m.completed).length;
    if (doneCount === milestones.length) {
      status = 'Completed';
    } else if (status === 'Completed') {
      status = 'In Progress';
    }
  }

  const createdAt =
    typeof raw.createdAt === 'string' && raw.createdAt
      ? raw.createdAt
      : new Date().toISOString();

  const activityLog: GoalActivityEntry[] =
    Array.isArray(raw.activityLog) && raw.activityLog.length > 0
      ? raw.activityLog.slice(0, 25).map((entry) => ({
          id: String(entry?.id || createUuid()),
          message: String(entry?.message || 'Goal updated'),
          timestamp: String(entry?.timestamp || createdAt),
        }))
      : [
          {
            id: createUuid(),
            message: 'Goal initialized',
            timestamp: createdAt,
          },
        ];

  return {
    id: String(raw.id || createUuid()),
    title: String(raw.title || 'Untitled Goal'),
    description: String(raw.description || ''),
    category,
    startDate,
    targetDate,
    priority,
    status,
    progress,
    milestones,
    notes: String(raw.notes || ''),
    activityLog,
    createdAt,
  };
}

export interface DailyReviewLiveSummary {
  date: string;
  tasksCompleted: number;
  tasksRemaining: number;
  habitsCompleted: number;
  habitsScheduled: number;
  activeGoalsCount: number;
  completedGoalsCount: number;
  activeGoalsProgressPct: number;
  activitiesCompleted: number;
  activitiesTotal: number;
  productiveHours: number;
}

export function computeDailyReviewSummaryForDate(
  data: WorkspaceData,
  targetIso: string,
): DailyReviewLiveSummary {
  const tasksCompleted = data.tasks.filter(
    (t) => t.completed || t.status === 'completed',
  ).length;
  const tasksRemaining = data.tasks.length - tasksCompleted;

  const scheduledHabits = data.habits.filter((h) => isHabitScheduledOnDate(h, targetIso));
  const habitsCompleted = scheduledHabits.filter((h) =>
    h.completedDates.includes(targetIso),
  ).length;

  const activeGoals = data.goals.filter(
    (g) => g.status !== 'Completed' && g.status !== 'On Hold',
  );
  const completedGoalsCount = data.goals.filter((g) => g.status === 'Completed').length;
  const goalsForProgress = activeGoals.length > 0 ? activeGoals : data.goals;
  const activeGoalsProgressPct =
    goalsForProgress.length > 0
      ? Math.round(
          goalsForProgress.reduce((sum, g) => sum + computeGoalProgress(g), 0) /
            goalsForProgress.length,
        )
      : 0;

  const dayActivities = data.activities.filter((a) => a.date === targetIso);
  const activitiesTotal = dayActivities.length;
  const completedActs = dayActivities.filter((a) => a.completed);
  const activitiesCompleted = completedActs.length;
  const productiveHours = Number(
    completedActs.reduce((sum, a) => sum + getActivityDurationHours(a), 0).toFixed(1),
  );

  return {
    date: targetIso,
    tasksCompleted,
    tasksRemaining,
    habitsCompleted,
    habitsScheduled: scheduledHabits.length,
    activeGoalsCount: activeGoals.length,
    completedGoalsCount,
    activeGoalsProgressPct,
    activitiesCompleted,
    activitiesTotal,
    productiveHours,
  };
}

export interface WeeklyReflectionDay {
  dayIndex: number;
  label: string;
  dateIso: string;
  hasEntry: boolean;
  mood: JournalMood | null;
  isToday: boolean;
  isFuture: boolean;
}

export interface WeeklyReflectionActivity {
  days: WeeklyReflectionDay[];
  completedThisWeek: number;
  todayEntry: DailyReviewEntry | undefined;
  latestEntry: DailyReviewEntry | undefined;
  totalEntries: number;
}

export function computeWeeklyReflectionActivity(
  reviews: DailyReviewEntry[],
  now: Date = new Date(),
): WeeklyReflectionActivity {
  const todayIso = toIsoDate(now);
  const mondayIso = getMondayOfWeekIso(todayIso);
  const byDate = new Map<string, DailyReviewEntry>();
  for (const r of reviews) {
    if (!byDate.has(r.date)) {
      byDate.set(r.date, r);
    }
  }

  const days: WeeklyReflectionDay[] = WEEKDAY_LABELS.map((meta, idx) => {
    const dateIso = addDaysIso(mondayIso, idx);
    const entry = byDate.get(dateIso);
    return {
      dayIndex: idx,
      label: meta.short,
      dateIso,
      hasEntry: Boolean(entry),
      mood: entry ? entry.mood : null,
      isToday: dateIso === todayIso,
      isFuture: dateIso > todayIso,
    };
  });

  const sorted = [...reviews].sort((a, b) => {
    const d = b.date.localeCompare(a.date);
    if (d !== 0) return d;
    return b.savedAt.localeCompare(a.savedAt);
  });

  return {
    days,
    completedThisWeek: days.filter((d) => d.hasEntry).length,
    todayEntry: byDate.get(todayIso),
    latestEntry: sorted[0],
    totalEntries: reviews.length,
  };
}

function normalizeJournalMood(rawMood: unknown): JournalMood {
  if (typeof rawMood === 'string' && JOURNAL_MOODS.includes(rawMood as JournalMood)) {
    return rawMood as JournalMood;
  }
  if (rawMood === 'Focused') return 'Excellent';
  if (rawMood === 'Balanced') return 'Good';
  if (rawMood === 'Tired') return 'Normal';
  return 'Good';
}

function normalizeJournalCategory(rawCategory: unknown): JournalCategory {
  if (
    typeof rawCategory === 'string' &&
    JOURNAL_CATEGORIES.includes(rawCategory as JournalCategory)
  ) {
    return rawCategory as JournalCategory;
  }
  return 'Personal';
}

function normalizeReview(
  raw: Partial<DailyReviewEntry> & {
    highlight?: string;
    tomorrowPriority?: string;
  },
  fallbackDate: string,
): DailyReviewEntry {
  const date =
    typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
      ? raw.date
      : fallbackDate;

  const legacyHighlight = typeof raw.highlight === 'string' ? raw.highlight.trim() : '';
  const legacyTomorrow =
    typeof raw.tomorrowPriority === 'string' ? raw.tomorrowPriority.trim() : '';

  const rawReflection = (raw.reflection || {}) as Partial<DailyReflectionFields>;
  const reflection: DailyReflectionFields = {
    highlightOfTheDay: String(rawReflection.highlightOfTheDay ?? legacyHighlight),
    biggestAchievement: String(rawReflection.biggestAchievement ?? ''),
    biggestChallenge: String(rawReflection.biggestChallenge ?? ''),
    lessonLearned: String(rawReflection.lessonLearned ?? ''),
    tomorrowsFocus: String(rawReflection.tomorrowsFocus ?? legacyTomorrow),
  };

  const rawAnswers = (raw.reviewAnswers || {}) as Partial<DailyReviewAnswers>;
  const reviewAnswers: DailyReviewAnswers = {
    accomplished: String(rawAnswers.accomplished ?? ''),
    wentWell: String(rawAnswers.wentWell ?? ''),
    challenges: String(rawAnswers.challenges ?? ''),
    learned: String(rawAnswers.learned ?? ''),
    improveTomorrow: String(rawAnswers.improveTomorrow ?? ''),
    gratefulFor: String(rawAnswers.gratefulFor ?? ''),
  };

  const rawTags = Array.isArray(raw.tags)
    ? raw.tags
        .map((t) => String(t).trim().replace(/^#/, ''))
        .filter((t) => t.length > 0)
    : [];
  const tags = Array.from(new Set(rawTags)).slice(0, 12);

  const fallbackTitle =
    reflection.highlightOfTheDay.slice(0, 60) || `Daily Reflection — ${date}`;

  return {
    id: String(raw.id || createUuid()),
    date,
    title: String(raw.title || fallbackTitle).trim() || `Daily Reflection — ${date}`,
    content: String(raw.content ?? legacyHighlight),
    mood: normalizeJournalMood(raw.mood),
    category: normalizeJournalCategory(raw.category),
    tags,
    reflection,
    reviewAnswers,
    savedAt: typeof raw.savedAt === 'string' && raw.savedAt ? raw.savedAt : new Date().toISOString(),
  };
}

function dedupeReviewsByDate(reviews: DailyReviewEntry[]): DailyReviewEntry[] {
  const byDate = new Map<string, DailyReviewEntry>();
  const sorted = [...reviews].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  for (const entry of sorted) {
    if (!byDate.has(entry.date)) {
      byDate.set(entry.date, entry);
    }
  }
  return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
}

export function createDefaultWorkspaceData(now: Date = new Date()): WorkspaceData {
  const todayIso = toIsoDate(now);
  const todayIdx = getTodayWeekdayIndex(now);
  const mondayIso = getMondayOfWeekIso(todayIso);

  const buildCompletedDates = (offsetsBack: number[], includeToday: boolean): string[] => {
    const dates = offsetsBack.map((d) => addDaysIso(todayIso, -d));
    if (includeToday) dates.push(todayIso);
    return Array.from(new Set(dates)).sort();
  };

  const hab1Dates = buildCompletedDates([1, 2, 3, 4, 5, 6, 8, 9, 10], true);
  const hab2Dates = buildCompletedDates([1, 2, 3, 4, 6, 7], true);
  const hab3Dates = buildCompletedDates([1, 3, 5, 7, 9], false);
  const hab4Dates = buildCompletedDates([1, 2, 4, 5, 6], false);

  const baselineDefaults: Record<number, { completionPct: number; productiveHours: number }> = {
    0: { completionPct: 82, productiveHours: 5.5 },
    1: { completionPct: 75, productiveHours: 4.5 },
    2: { completionPct: 90, productiveHours: 6.0 },
    3: { completionPct: 68, productiveHours: 4.0 },
    4: { completionPct: 85, productiveHours: 5.5 },
    5: { completionPct: 60, productiveHours: 3.0 },
  };

  const weekBaseline: WorkspaceData['weekBaseline'] = {};
  for (let i = 0; i < todayIdx; i++) {
    weekBaseline[i] = baselineDefaults[i] || { completionPct: 70, productiveHours: 4.0 };
  }

  const tomorrowIso = addDaysIso(todayIso, 1);
  const dayAfterIso = addDaysIso(todayIso, 2);
  const yesterdayIso = addDaysIso(todayIso, -1);
  const prevWeekDayIso = todayIdx > 0 ? mondayIso : yesterdayIso;

  return {
    activities: [
      {
        id: 'act_1',
        title: 'Morning Prayer & Quiet Reflection',
        description: 'Begin the morning grounded before checking messages.',
        date: todayIso,
        startTime: '06:00',
        endTime: '06:30',
        category: 'Worship',
        priority: 'High',
        completed: true,
        reminderEnabled: true,
        reminderMinutesBefore: 10,
      },
      {
        id: 'act_2',
        title: 'Strength Mobility & Morning Run',
        description: 'Outdoor tempo run and core mobility flow.',
        date: todayIso,
        startTime: '07:00',
        endTime: '08:00',
        category: 'Exercise',
        priority: 'Medium',
        completed: true,
        reminderEnabled: false,
        reminderMinutesBefore: 15,
      },
      {
        id: 'act_3',
        title: 'TypeScript Architecture & API Sprint',
        description: 'Build modular scheduling engine and state persistence.',
        date: todayIso,
        startTime: '09:00',
        endTime: '11:30',
        category: 'Programming',
        priority: 'High',
        completed: true,
        reminderEnabled: true,
        reminderMinutesBefore: 15,
      },
      {
        id: 'act_4',
        title: 'Product Roadmap & Team Sync',
        description: 'Align weekly priorities and unblock upcoming milestones.',
        date: todayIso,
        startTime: '13:00',
        endTime: '14:30',
        category: 'Work',
        priority: 'Medium',
        completed: false,
        reminderEnabled: true,
        reminderMinutesBefore: 15,
      },
      {
        id: 'act_5',
        title: 'System Design Reading & Notes',
        description: 'Read chapter 4 and summarize key trade-offs.',
        date: todayIso,
        startTime: '16:00',
        endTime: '17:30',
        category: 'Study',
        priority: 'Medium',
        completed: false,
        reminderEnabled: false,
        reminderMinutesBefore: 15,
      },
      {
        id: 'act_6',
        title: 'Evening Unwind & Rest',
        description: 'Screen-free reading and sleep preparation.',
        date: todayIso,
        startTime: '21:00',
        endTime: '22:00',
        category: 'Rest',
        priority: 'Low',
        completed: false,
        reminderEnabled: true,
        reminderMinutesBefore: 30,
      },
      {
        id: 'act_7',
        title: 'Frontend Testing & Refactoring',
        description: 'Audit accessibility and responsive breakpoints.',
        date: tomorrowIso,
        startTime: '09:30',
        endTime: '11:30',
        category: 'Programming',
        priority: 'High',
        completed: false,
        reminderEnabled: true,
        reminderMinutesBefore: 15,
      },
      {
        id: 'act_8',
        title: 'Annual Health Checkup & Walk',
        description: 'Preventive wellness appointment followed by recovery walk.',
        date: dayAfterIso,
        startTime: '10:00',
        endTime: '11:30',
        category: 'Health',
        priority: 'High',
        completed: false,
        reminderEnabled: true,
        reminderMinutesBefore: 30,
      },
      {
        id: 'act_9',
        title: 'Weekly Planning & Review',
        description: 'Map out core objectives for the week.',
        date: prevWeekDayIso,
        startTime: '08:30',
        endTime: '10:00',
        category: 'Personal',
        priority: 'Medium',
        completed: true,
        reminderEnabled: false,
        reminderMinutesBefore: 15,
      },
    ],
    tasks: [
      {
        id: 'tsk_1',
        title: 'Finalize Q4 personal growth milestones',
        description: 'Consolidate focus hours, reading goals, and wellness targets for December.',
        notes: 'Keep milestones realistic around holiday travel.',
        dueDate: todayIso,
        dueTime: '11:00',
        priority: 'High',
        category: 'Personal',
        status: 'completed',
        completed: true,
        subtasks: [
          { id: 'st_1', title: 'Review November completion metrics', completed: true },
          { id: 'st_2', title: 'Define top 3 monthly goals', completed: true },
        ],
        createdAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
      },
      {
        id: 'tsk_2',
        title: 'Audit monthly budget and recurring subscriptions',
        description: 'Review all active SaaS tools and monthly savings transfer.',
        notes: 'Check annual renewal dates before billing cycle closes.',
        dueDate: todayIso,
        dueTime: '16:30',
        priority: 'Urgent',
        category: 'Finance',
        status: 'in_progress',
        completed: false,
        subtasks: [
          { id: 'st_3', title: 'Export November bank statement', completed: true },
          { id: 'st_4', title: 'Cancel unused trial subscriptions', completed: false },
          { id: 'st_5', title: 'Confirm automated index transfer', completed: false },
        ],
        createdAt: new Date(now.getTime() - 86400000).toISOString(),
        linkedGoalId: 'gol_2',
      },
      {
        id: 'tsk_3',
        title: 'Refactor task filtering hooks & unit tests',
        description: 'Ensure Kanban column transitions preserve creation timestamps.',
        notes: '',
        dueDate: tomorrowIso,
        dueTime: '14:00',
        priority: 'High',
        category: 'Programming',
        status: 'in_progress',
        completed: false,
        subtasks: [
          { id: 'st_6', title: 'Extract filter predicate helper', completed: true },
          { id: 'st_7', title: 'Verify overdue boundary edge cases', completed: false },
        ],
        createdAt: new Date(now.getTime() - 3600000 * 5).toISOString(),
        linkedGoalId: 'gol_1',
      },
      {
        id: 'tsk_4',
        title: 'Summarize distributed systems lecture notes',
        description: 'Distill consensus protocols into flashcard review bullets.',
        notes: 'Focus on Raft leader election invariants.',
        dueDate: dayAfterIso,
        dueTime: '19:00',
        priority: 'Medium',
        category: 'Study',
        status: 'todo',
        completed: false,
        subtasks: [],
        createdAt: new Date(now.getTime() - 3600000 * 3).toISOString(),
        linkedGoalId: 'gol_1',
      },
      {
        id: 'tsk_5',
        title: 'Book dental checkup appointment',
        description: 'Routine 6-month preventive cleaning.',
        notes: '',
        dueDate: yesterdayIso,
        dueTime: '17:00',
        priority: 'Low',
        category: 'Health',
        status: 'todo',
        completed: false,
        subtasks: [],
        createdAt: new Date(now.getTime() - 86400000 * 3).toISOString(),
      },
    ],
    habits: [
      {
        id: 'hab_1',
        name: 'Wake Up Early',
        description: 'Rise at 05:30 with immediate sunlight and morning hydration.',
        category: 'Personal',
        frequency: 'Daily',
        scheduledDays: [0, 1, 2, 3, 4, 5, 6],
        targetDaysPerWeek: 7,
        reminderTime: '05:30',
        notes: 'Prep clothes and workspace desk the night before.',
        completedDates: hab1Dates,
        createdAt: addDaysIso(todayIso, -10),
        weekHistory: syncWeekHistoryFromDates(hab1Dates, now),
      },
      {
        id: 'hab_2',
        name: 'Study Programming',
        description: '90-minute distraction-free coding and architecture practice.',
        category: 'Programming',
        frequency: 'Daily',
        scheduledDays: [0, 1, 2, 3, 4, 5, 6],
        targetDaysPerWeek: 7,
        reminderTime: '09:00',
        notes: 'Work on one concrete feature or algorithm problem.',
        completedDates: hab2Dates,
        createdAt: addDaysIso(todayIso, -8),
        weekHistory: syncWeekHistoryFromDates(hab2Dates, now),
      },
      {
        id: 'hab_3',
        name: 'Daily Exercise',
        description: 'Strength conditioning, tempo running, or mobility flow.',
        category: 'Fitness',
        frequency: 'Specific Days',
        scheduledDays: [0, 2, 4, 5],
        targetDaysPerWeek: 4,
        reminderTime: '07:00',
        notes: 'Alternate upper/lower focus with recovery walks.',
        completedDates: hab3Dates,
        createdAt: addDaysIso(todayIso, -10),
        weekHistory: syncWeekHistoryFromDates(hab3Dates, now),
      },
      {
        id: 'hab_4',
        name: 'Daily Reflection',
        description: 'Evening review of progress, habits, and tomorrow priority.',
        category: 'Personal',
        frequency: 'Weekly',
        scheduledDays: [0, 1, 2, 3, 4, 5, 6],
        targetDaysPerWeek: 5,
        reminderTime: '21:00',
        notes: 'Write 3 clear bullets before shutting down.',
        completedDates: hab4Dates,
        createdAt: addDaysIso(todayIso, -7),
        weekHistory: syncWeekHistoryFromDates(hab4Dates, now),
      },
    ],
    goals: [
      {
        id: 'gol_1',
        title: 'Become a Professional Web Developer',
        description:
          'Master modern frontend and backend engineering to ship production apps and land a full-time engineering role.',
        category: 'Programming',
        startDate: addDaysIso(todayIso, -21),
        targetDate: addDaysIso(todayIso, 45),
        priority: 'High',
        status: 'In Progress',
        progress: 40,
        milestones: [
          {
            id: 'ms_1',
            title: 'Master HTML, CSS, and JavaScript',
            completed: true,
            notes: 'Completed semantic layouts, Flexbox/Grid, and async TypeScript drills.',
            targetDate: addDaysIso(todayIso, -7),
          },
          {
            id: 'ms_2',
            title: 'Learn React',
            completed: true,
            notes: 'Built modular hooks, state stores, and accessible UI components.',
            targetDate: addDaysIso(todayIso, 5),
          },
          {
            id: 'ms_3',
            title: 'Learn Backend Development',
            completed: false,
            notes: 'Focus on REST APIs, authentication, and PostgreSQL schema design.',
            targetDate: addDaysIso(todayIso, 20),
          },
          {
            id: 'ms_4',
            title: 'Build 3 Portfolio Projects',
            completed: false,
            notes: 'Deploy full-stack projects with clean documentation and tests.',
            targetDate: addDaysIso(todayIso, 35),
          },
          {
            id: 'ms_5',
            title: 'Apply for Developer Jobs',
            completed: false,
            notes: 'Refine technical resume and practice system design interviews.',
            targetDate: addDaysIso(todayIso, 45),
          },
        ],
        notes: 'Dedicate morning deep-work blocks to coding projects and architecture reading.',
        activityLog: [
          {
            id: 'gact_1',
            message: 'Completed milestone "Learn React"',
            timestamp: new Date(now.getTime() - 3600000 * 6).toISOString(),
          },
          {
            id: 'gact_2',
            message: 'Completed milestone "Master HTML, CSS, and JavaScript"',
            timestamp: new Date(now.getTime() - 86400000 * 5).toISOString(),
          },
        ],
        createdAt: new Date(now.getTime() - 86400000 * 21).toISOString(),
      },
      {
        id: 'gol_2',
        title: 'Build 6-Month Emergency & Index Fund',
        description:
          'Automate monthly transfers, eliminate unused subscriptions, and establish a resilient cash buffer.',
        category: 'Finance',
        startDate: addDaysIso(todayIso, -30),
        targetDate: addDaysIso(todayIso, 60),
        priority: 'High',
        status: 'In Progress',
        progress: 50,
        milestones: [
          {
            id: 'ms_6',
            title: 'Map monthly fixed & variable expenses',
            completed: true,
            notes: 'Categorized last 90 days of statements.',
            targetDate: addDaysIso(todayIso, -15),
          },
          {
            id: 'ms_7',
            title: 'Open dedicated high-yield reserve account',
            completed: true,
            notes: 'Configured automatic payday split.',
            targetDate: addDaysIso(todayIso, -3),
          },
          {
            id: 'ms_8',
            title: 'Audit recurring SaaS & memberships',
            completed: false,
            notes: 'Target saving at least $85/month.',
            targetDate: addDaysIso(todayIso, 10),
          },
          {
            id: 'ms_9',
            title: 'Reach full 6-month target reserve',
            completed: false,
            notes: 'Final milestone check at quarter close.',
            targetDate: addDaysIso(todayIso, 60),
          },
        ],
        notes: 'Review net savings rate on the 1st of every month.',
        activityLog: [
          {
            id: 'gact_3',
            message: 'Completed milestone "Open dedicated high-yield reserve account"',
            timestamp: new Date(now.getTime() - 86400000 * 2).toISOString(),
          },
        ],
        createdAt: new Date(now.getTime() - 86400000 * 30).toISOString(),
      },
      {
        id: 'gol_3',
        title: 'Achieve Conversational Japanese (JLPT N4)',
        description:
          'Build consistent kanji retention, grammar fluency, and everyday listening comprehension.',
        category: 'Language Learning',
        startDate: addDaysIso(todayIso, -14),
        targetDate: addDaysIso(todayIso, 90),
        priority: 'Medium',
        status: 'In Progress',
        progress: 25,
        milestones: [
          {
            id: 'ms_10',
            title: 'Complete N5 core vocabulary & kana speed drill',
            completed: true,
            notes: '95% accuracy in spaced repetition deck.',
            targetDate: addDaysIso(todayIso, -2),
          },
          {
            id: 'ms_11',
            title: 'Master 300 essential JLPT N4 kanji',
            completed: false,
            notes: '15 new kanji per week with stroke order review.',
            targetDate: addDaysIso(todayIso, 30),
          },
          {
            id: 'ms_12',
            title: 'Finish Genki II grammar workbook',
            completed: false,
            notes: 'Two chapters per week plus shadowing audio.',
            targetDate: addDaysIso(todayIso, 60),
          },
          {
            id: 'ms_13',
            title: 'Pass two timed JLPT N4 mock exams',
            completed: false,
            notes: 'Aim for >= 80% score before registration.',
            targetDate: addDaysIso(todayIso, 90),
          },
        ],
        notes: 'Pair evening flashcards with 15 minutes of Japanese podcast shadowing.',
        activityLog: [
          {
            id: 'gact_4',
            message: 'Completed milestone "Complete N5 core vocabulary & kana speed drill"',
            timestamp: new Date(now.getTime() - 86400000).toISOString(),
          },
        ],
        createdAt: new Date(now.getTime() - 86400000 * 14).toISOString(),
      },
    ],
    reviews: [
      {
        id: 'rev_sample_1',
        date: yesterdayIso,
        title: 'Consistent Deep Work & React Architecture Flow',
        content:
          '## Morning Momentum\nStarted early without checking notifications first. Completing the morning run set a steady rhythm for the **TypeScript architecture sprint**.\n\n- Finished N5 kanji flashcards in 20 minutes\n- Shipped two React milestones ahead of evening shutdown\n- Protected 30 minutes of screen-free reading before sleep',
        mood: 'Excellent',
        category: 'Programming',
        tags: ['deep-work', 'react', 'consistency'],
        reflection: {
          highlightOfTheDay: 'Wrapping up the React module cleanly before dinner with zero context-switching.',
          biggestAchievement: 'Maintained 90 minutes of uninterrupted coding focus and completed all scheduled morning blocks.',
          biggestChallenge: 'Afternoon energy dipped slightly after lunch before switching to lighter documentation tasks.',
          lessonLearned: 'Batching code reviews after high-focus build blocks preserves creative momentum.',
          tomorrowsFocus: 'Finalize budget audit tasks and tackle TypeScript API sprint first thing at 09:00.',
        },
        reviewAnswers: {
          accomplished: 'Completed React component refactoring milestone and updated weekly study notes.',
          wentWell: 'Morning routine and distraction-free desk setup kept focus high through midday.',
          challenges: 'Minor fatigue around 14:30 slowed down documentation review.',
          learned: 'Short 10-minute hydration walks reset attention faster than pushing through tired.',
          improveTomorrow: 'Block 15 minutes right after lunch for a brisk walk before the team sync.',
          gratefulFor: 'Quiet morning hours, steady health, and visible progress on personal goals.',
        },
        savedAt: new Date(now.getTime() - 86400000).toISOString(),
      },
      {
        id: 'rev_sample_2',
        date: addDaysIso(todayIso, -2),
        title: 'Financial Reset & Study Rhythm Check-in',
        content:
          'Took time in the evening to map recurring expenses and calibrate weekly study targets.\n\n> Clarity comes from putting real numbers and commitments on paper rather than keeping them in your head.',
        mood: 'Good',
        category: 'Mindset',
        tags: ['finance', 'planning', 'clarity'],
        reflection: {
          highlightOfTheDay: 'Setting up automated savings split and clearing out old trial subscriptions.',
          biggestAchievement: 'Mapped 90 days of expense statements and hit daily habit streak.',
          biggestChallenge: 'Balancing technical reading time with administrative errands.',
          lessonLearned: 'Scheduling admin blocks in 30-minute boxes stops them from spilling into deep work.',
          tomorrowsFocus: 'Stay locked onto morning exercise and React practice.',
        },
        reviewAnswers: {
          accomplished: 'Mapped fixed and variable expenses and finished kana speed drill.',
          wentWell: 'Kept evening wind-down routine consistent and slept on time.',
          challenges: 'Almost skipped afternoon exercise when rain started.',
          learned: 'Having an indoor mobility fallback removes excuses on rainy days.',
          improveTomorrow: 'Prepare workout gear the night before.',
          gratefulFor: 'Peace of mind from organizing monthly finances cleanly.',
        },
        savedAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
      },
    ],
    weekBaseline,
    settings: createDefaultWorkspaceSettings(),
  };
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  taskReminder: true,
  scheduleReminder: true,
  habitReminder: true,
  goalDeadlineReminder: true,
  dailyReviewReminder: true,
  reminderTime: '09:00',
  soundPreference: 'chime',
  dailyReminderSchedule: 'daily',
};

export function createDefaultWorkspaceSettings(): WorkspaceSettings {
  return {
    displayNameOverride: '',
    profileEmailOverride: '',
    profileBio: '',
    avatarDataUrl: '',
    dailyFocusTargetHours: 5,
    themeMode: 'dark',
    accentColor: 'electric',
    layoutDensity: 'comfortable',
    notifications: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    language: 'en',
    dateFormat: 'MMM d, yyyy',
    timeFormat: '24h',
    firstDayOfWeek: 'monday',
    defaultDashboardView: 'dashboard',
  };
}

export function normalizeWorkspaceSettings(raw?: Partial<WorkspaceSettings>): WorkspaceSettings {
  const defaults = createDefaultWorkspaceSettings();
  if (!raw || typeof raw !== 'object') return defaults;

  const validThemes: ThemeModePreference[] = ['dark', 'light', 'system'];
  const validAccents: AccentColorPreference[] = ['electric', 'cyan', 'indigo', 'emerald'];
  const validDensities: LayoutDensityPreference[] = ['comfortable', 'compact'];
  const validLanguages: LanguagePreference[] = ['en', 'id'];
  const validDateFormats: DateFormatPreference[] = [
    'MMM d, yyyy',
    'dd/MM/yyyy',
    'MM/dd/yyyy',
    'yyyy-MM-dd',
  ];
  const validTimeFormats: TimeFormatPreference[] = ['24h', '12h'];
  const validFirstDays: FirstDayOfWeekPreference[] = ['monday', 'sunday'];
  const validSounds: NotificationSoundPreference[] = ['none', 'chime', 'pulse'];
  const validSchedules: DailyReminderSchedulePreference[] = ['daily', 'weekdays', 'weekends'];
  const validDefaultViews: WorkspaceDefaultRoute[] = [
    'dashboard',
    'schedule',
    'tasks',
    'habits',
    'goals',
    'analytics',
    'review',
  ];

  const rawNotif = (raw.notifications || {}) as Partial<NotificationPreferences>;
  const reminderTime =
    typeof rawNotif.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(rawNotif.reminderTime)
      ? rawNotif.reminderTime
      : defaults.notifications.reminderTime;

  const avatarDataUrl =
    typeof raw.avatarDataUrl === 'string' && raw.avatarDataUrl.startsWith('data:image/')
      ? raw.avatarDataUrl
      : '';

  return {
    displayNameOverride:
      typeof raw.displayNameOverride === 'string' ? raw.displayNameOverride.slice(0, 80) : '',
    profileEmailOverride:
      typeof raw.profileEmailOverride === 'string' ? raw.profileEmailOverride.slice(0, 120) : '',
    profileBio: typeof raw.profileBio === 'string' ? raw.profileBio.slice(0, 280) : '',
    avatarDataUrl,
    dailyFocusTargetHours: Math.max(
      1,
      Math.min(12, Number(raw.dailyFocusTargetHours) || defaults.dailyFocusTargetHours),
    ),
    themeMode: validThemes.includes(raw.themeMode as ThemeModePreference)
      ? (raw.themeMode as ThemeModePreference)
      : defaults.themeMode,
    accentColor: validAccents.includes(raw.accentColor as AccentColorPreference)
      ? (raw.accentColor as AccentColorPreference)
      : defaults.accentColor,
    layoutDensity: validDensities.includes(raw.layoutDensity as LayoutDensityPreference)
      ? (raw.layoutDensity as LayoutDensityPreference)
      : defaults.layoutDensity,
    notifications: {
      taskReminder:
        typeof rawNotif.taskReminder === 'boolean'
          ? rawNotif.taskReminder
          : defaults.notifications.taskReminder,
      scheduleReminder:
        typeof rawNotif.scheduleReminder === 'boolean'
          ? rawNotif.scheduleReminder
          : defaults.notifications.scheduleReminder,
      habitReminder:
        typeof rawNotif.habitReminder === 'boolean'
          ? rawNotif.habitReminder
          : defaults.notifications.habitReminder,
      goalDeadlineReminder:
        typeof rawNotif.goalDeadlineReminder === 'boolean'
          ? rawNotif.goalDeadlineReminder
          : defaults.notifications.goalDeadlineReminder,
      dailyReviewReminder:
        typeof rawNotif.dailyReviewReminder === 'boolean'
          ? rawNotif.dailyReviewReminder
          : defaults.notifications.dailyReviewReminder,
      reminderTime,
      soundPreference: validSounds.includes(rawNotif.soundPreference as NotificationSoundPreference)
        ? (rawNotif.soundPreference as NotificationSoundPreference)
        : defaults.notifications.soundPreference,
      dailyReminderSchedule: validSchedules.includes(
        rawNotif.dailyReminderSchedule as DailyReminderSchedulePreference,
      )
        ? (rawNotif.dailyReminderSchedule as DailyReminderSchedulePreference)
        : defaults.notifications.dailyReminderSchedule,
    },
    language: validLanguages.includes(raw.language as LanguagePreference)
      ? (raw.language as LanguagePreference)
      : defaults.language,
    dateFormat: validDateFormats.includes(raw.dateFormat as DateFormatPreference)
      ? (raw.dateFormat as DateFormatPreference)
      : defaults.dateFormat,
    timeFormat: validTimeFormats.includes(raw.timeFormat as TimeFormatPreference)
      ? (raw.timeFormat as TimeFormatPreference)
      : defaults.timeFormat,
    firstDayOfWeek: validFirstDays.includes(raw.firstDayOfWeek as FirstDayOfWeekPreference)
      ? (raw.firstDayOfWeek as FirstDayOfWeekPreference)
      : defaults.firstDayOfWeek,
    defaultDashboardView: validDefaultViews.includes(
      raw.defaultDashboardView as WorkspaceDefaultRoute,
    )
      ? (raw.defaultDashboardView as WorkspaceDefaultRoute)
      : defaults.defaultDashboardView,
  };
}

export interface WorkspaceExportEnvelope {
  app: 'DAYFLOW';
  schemaVersion: 1;
  exportedAt: string;
  accountScope: string;
  data: WorkspaceData;
}

export function buildWorkspaceExportPayload(
  data: WorkspaceData,
  accountScope: string,
): WorkspaceExportEnvelope {
  return {
    app: 'DAYFLOW',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    accountScope,
    data,
  };
}

export interface ImportedWorkspacePreview {
  data: WorkspaceData;
  counts: {
    activities: number;
    tasks: number;
    habits: number;
    goals: number;
    reviews: number;
  };
}

export function parseAndValidateWorkspaceImport(rawJson: string): ImportedWorkspacePreview {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file. Please select a valid DAYFLOW JSON backup.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup file must contain a valid DAYFLOW workspace object.');
  }

  const record = parsed as Record<string, unknown>;
  const candidate =
    record.app === 'DAYFLOW' && record.data && typeof record.data === 'object'
      ? (record.data as Partial<WorkspaceData>)
      : (record as Partial<WorkspaceData>);

  const hasValidShape =
    Array.isArray(candidate.activities) &&
    Array.isArray(candidate.tasks) &&
    Array.isArray(candidate.habits) &&
    Array.isArray(candidate.goals) &&
    Array.isArray(candidate.reviews);

  if (!hasValidShape) {
    throw new Error(
      'File structure mismatch: missing required activities, tasks, habits, goals, or reviews arrays.',
    );
  }

  const todayIso = toIsoDate(new Date());
  const normalizedData = normalizeWorkspacePayload(candidate, todayIso, createEmptyWorkspaceData());

  return {
    data: normalizedData,
    counts: {
      activities: normalizedData.activities.length,
      tasks: normalizedData.tasks.length,
      habits: normalizedData.habits.length,
      goals: normalizedData.goals.length,
      reviews: normalizedData.reviews.length,
    },
  };
}

function normalizeWorkspacePayload(
  parsed: Partial<WorkspaceData>,
  todayIso: string,
  fallback: WorkspaceData,
): WorkspaceData {
  const seenActIds = new Set<string>();
  const activities: ScheduleActivity[] = Array.isArray(parsed.activities)
    ? parsed.activities
        .map((a) => normalizeActivity(a, todayIso))
        .filter((a) => {
          if (seenActIds.has(a.id)) return false;
          seenActIds.add(a.id);
          return true;
        })
    : fallback.activities;

  const seenTaskIds = new Set<string>();
  const tasks: TaskItem[] = Array.isArray(parsed.tasks)
    ? parsed.tasks
        .map((t) => normalizeTask(t, todayIso))
        .filter((t) => {
          if (seenTaskIds.has(t.id)) return false;
          seenTaskIds.add(t.id);
          return true;
        })
    : fallback.tasks;

  const seenHabitIds = new Set<string>();
  const habits: HabitItem[] = Array.isArray(parsed.habits)
    ? parsed.habits
        .map((h) => normalizeHabit(h, todayIso))
        .filter((h) => {
          if (seenHabitIds.has(h.id)) return false;
          seenHabitIds.add(h.id);
          return true;
        })
    : fallback.habits;

  const seenGoalIds = new Set<string>();
  const goals: PersonalGoal[] = Array.isArray(parsed.goals)
    ? parsed.goals
        .map((g) => normalizeGoal(g, todayIso))
        .filter((g) => {
          if (seenGoalIds.has(g.id)) return false;
          seenGoalIds.add(g.id);
          return true;
        })
    : fallback.goals;

  const reviews: DailyReviewEntry[] = Array.isArray(parsed.reviews)
    ? dedupeReviewsByDate(parsed.reviews.map((r) => normalizeReview(r, todayIso)))
    : fallback.reviews;

  return {
    activities,
    tasks,
    habits,
    goals,
    reviews,
    weekBaseline:
      parsed.weekBaseline && typeof parsed.weekBaseline === 'object'
        ? parsed.weekBaseline
        : fallback.weekBaseline,
    settings: normalizeWorkspaceSettings(parsed.settings),
  };
}

export function createEmptyWorkspaceData(): WorkspaceData {
  return {
    activities: [],
    tasks: [],
    habits: [],
    goals: [],
    reviews: [],
    weekBaseline: {},
    settings: createDefaultWorkspaceSettings(),
  };
}

export function remapWorkspaceToFreshUuids(
  data: WorkspaceData,
  forceFreshUuids = false,
): WorkspaceData {
  const activityIdMap = new Map<string, string>();
  const goalIdMap = new Map<string, string>();

  const resolveUuid = (id: string | undefined, map?: Map<string, string>): string => {
    const raw = id?.trim() || '';
    if (raw && !forceFreshUuids && isUuid(raw)) {
      if (map) map.set(raw, raw);
      return raw;
    }
    if (raw && map && map.has(raw)) {
      return map.get(raw)!;
    }
    const next = createUuid();
    if (raw && map) map.set(raw, next);
    return next;
  };

  const activities = data.activities.map((a) => ({
    ...a,
    id: resolveUuid(a.id, activityIdMap),
  }));

  const goals = data.goals.map((g) => ({
    ...g,
    id: resolveUuid(g.id, goalIdMap),
    milestones: g.milestones.map((m) => ({
      ...m,
      id: resolveUuid(m.id),
    })),
    activityLog: (g.activityLog || []).map((entry) => ({
      ...entry,
      id: resolveUuid(entry.id),
    })),
  }));

  const tasks = data.tasks.map((t) => ({
    ...t,
    id: resolveUuid(t.id),
    linkedActivityId: t.linkedActivityId
      ? activityIdMap.get(t.linkedActivityId) || (isUuid(t.linkedActivityId) ? t.linkedActivityId : undefined)
      : undefined,
    linkedGoalId: t.linkedGoalId
      ? goalIdMap.get(t.linkedGoalId) || (isUuid(t.linkedGoalId) ? t.linkedGoalId : undefined)
      : undefined,
    subtasks: t.subtasks.map((s) => ({
      ...s,
      id: resolveUuid(s.id),
    })),
  }));

  const habits = data.habits.map((h) => ({
    ...h,
    id: resolveUuid(h.id),
  }));

  const reviews = data.reviews.map((r) => ({
    ...r,
    id: resolveUuid(r.id),
  }));

  return {
    ...data,
    activities,
    goals,
    tasks,
    habits,
    reviews,
  };
}

const DISMISSED_REMINDERS_PREFIX = 'dayflow_dismissed_reminders_v1_';
const CORRUPT_BACKUP_SUFFIX = '_corrupt_backup';

export type StorageLoadStatus = 'ok' | 'initialized' | 'recovered_corrupt' | 'storage_unavailable';

export interface WorkspaceLoadResult {
  data: WorkspaceData;
  status: StorageLoadStatus;
  warning?: string;
}

export interface StorageSaveResult {
  ok: boolean;
  error?: string;
}

export function getWorkspaceStorageKey(userKey: string): string {
  return `${STORAGE_PREFIX}${userKey.trim().toLowerCase() || 'default'}`;
}

export function getDismissedRemindersStorageKey(userKey: string): string {
  return `${DISMISSED_REMINDERS_PREFIX}${userKey.trim().toLowerCase() || 'default'}`;
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { name?: string; code?: number };
  return (
    record.name === 'QuotaExceededError' ||
    record.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    record.code === 22 ||
    record.code === 1014
  );
}

function formatStorageWriteError(err: unknown): string {
  if (isQuotaExceededError(err)) {
    return 'Browser local storage limit reached. Export a JSON backup and remove large profile images or old entries so new changes can save.';
  }
  return 'Browser local storage is unavailable or restricted in this session. Export a JSON backup to preserve your changes.';
}

export function loadWorkspaceState(userKey: string): WorkspaceLoadResult {
  const storageKey = getWorkspaceStorageKey(userKey);
  const todayIso = toIsoDate(new Date());

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      const initial = createDefaultWorkspaceData();
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(initial));
      } catch (writeErr) {
        return {
          data: initial,
          status: 'storage_unavailable',
          warning: formatStorageWriteError(writeErr),
        };
      }
      return { data: initial, status: 'initialized' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      try {
        window.localStorage.setItem(`${storageKey}${CORRUPT_BACKUP_SUFFIX}`, raw);
      } catch {
        // Best-effort quarantine only
      }
      const recovered = createDefaultWorkspaceData();
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(recovered));
      } catch {
        // Ignore secondary write error
      }
      return {
        data: recovered,
        status: 'recovered_corrupt',
        warning:
          'Corrupted local workspace data was detected and safely reset to starter data. A raw copy was quarantined in browser storage.',
      };
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      try {
        window.localStorage.setItem(`${storageKey}${CORRUPT_BACKUP_SUFFIX}`, raw);
      } catch {
        // Best-effort quarantine only
      }
      const recovered = createDefaultWorkspaceData();
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(recovered));
      } catch {
        // Ignore secondary write error
      }
      return {
        data: recovered,
        status: 'recovered_corrupt',
        warning:
          'Invalid local workspace format was detected and safely restored to a valid structure.',
      };
    }

    const normalized = normalizeWorkspacePayload(
      parsed as Partial<WorkspaceData>,
      todayIso,
      createEmptyWorkspaceData(),
    );
    return { data: normalized, status: 'ok' };
  } catch (err) {
    return {
      data: createDefaultWorkspaceData(),
      status: 'storage_unavailable',
      warning: formatStorageWriteError(err),
    };
  }
}

export function saveWorkspaceState(userKey: string, data: WorkspaceData): StorageSaveResult {
  const storageKey = getWorkspaceStorageKey(userKey);
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: formatStorageWriteError(err),
    };
  }
}

export function loadWorkspaceData(userKey: string): WorkspaceData {
  return loadWorkspaceState(userKey).data;
}

export function saveWorkspaceData(userKey: string, data: WorkspaceData): void {
  saveWorkspaceState(userKey, data);
}

export function loadDismissedReminders(userKey: string): Set<string> {
  const key = getDismissedRemindersStorageKey(userKey);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

export function saveDismissedReminders(userKey: string, ids: Set<string>): StorageSaveResult {
  const key = getDismissedRemindersStorageKey(userKey);
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(ids).slice(-200)));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: formatStorageWriteError(err),
    };
  }
}

export function clearWorkspaceStorage(userKey: string): void {
  const storageKey = getWorkspaceStorageKey(userKey);
  const remindersKey = getDismissedRemindersStorageKey(userKey);
  try {
    window.localStorage.removeItem(storageKey);
    window.localStorage.removeItem(remindersKey);
  } catch {
    // Ignore storage access errors
  }
}

export function estimateWorkspaceStorageBytes(userKey: string): number {
  const storageKey = getWorkspaceStorageKey(userKey);
  const remindersKey = getDismissedRemindersStorageKey(userKey);
  try {
    const rawWorkspace = window.localStorage.getItem(storageKey) || '';
    const rawReminders = window.localStorage.getItem(remindersKey) || '';
    return (rawWorkspace.length + rawReminders.length) * 2;
  } catch {
    return 0;
  }
}

