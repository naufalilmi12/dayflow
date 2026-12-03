import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Edit3,
  Flame,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { HabitCategory, HabitItem } from '../../types/productivity';
import { getCategoryStyle, HABIT_CATEGORIES } from '../../utils/categoryTheme';
import {
  addDaysIso,
  computeHabitDashboardMetrics,
  computeHabitStats,
  formatDisplayTime,
  formatShortDate,
  getActiveFirstDayOfWeek,
  getHabitStatusOnDate,
  getMonthGridStartOffset,
  getTodayIsoDate,
  getWeekdayLabelsOrdered,
  getWeekStartDateIso,
  HABIT_SUGGESTIONS,
  HabitCalendarDayStatus,
  HabitSuggestionTemplate,
  parseIsoDate,
  toIsoDate,
} from '../../utils/productivityStore';
import { HabitFormPayload } from './QuickActionModals';

interface HabitTrackerViewProps {
  habits: HabitItem[];
  onAddHabit: (preset?: Partial<HabitFormPayload>) => void;
  onQuickCreateHabit: (payload: HabitFormPayload) => void;
  onEditHabit: (habit: HabitItem) => void;
  onDeleteHabit: (id: string) => void;
  onToggleHabitDate: (habitId: string, isoDate: string) => void;
}

type HabitSectionTab = 'habits' | 'calendar' | 'suggestions';
type HabitCalendarMode = 'weekly' | 'monthly';

const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const STATUS_META: Record<
  HabitCalendarDayStatus,
  { label: string; dotClass: string; textClass: string; cellClass: string }
> = {
  completed: {
    label: 'Completed',
    dotClass: 'bg-[#38BDF8]',
    textClass: 'text-[#38BDF8]',
    cellClass: 'bg-[#2563EB]/25 border-[#38BDF8]/60 text-[#F8FAFC]',
  },
  missed: {
    label: 'Missed',
    dotClass: 'bg-rose-400',
    textClass: 'text-rose-300',
    cellClass: 'bg-rose-500/12 border-rose-400/40 text-rose-200',
  },
  pending: {
    label: 'Pending',
    dotClass: 'bg-[#94A3B8]',
    textClass: 'text-[#94A3B8]',
    cellClass: 'bg-[#071426] border-white/20 text-[#94A3B8]',
  },
  not_scheduled: {
    label: 'Not scheduled',
    dotClass: 'bg-white/20',
    textClass: 'text-[#94A3B8]/65',
    cellClass: 'bg-[#071426]/40 border-white/5 text-[#94A3B8]/50',
  },
};

function formatHabitScheduleLabel(habit: HabitItem): string {
  if (habit.frequency === 'Daily') return 'Daily';
  if (habit.frequency === 'Weekly') return `${habit.targetDaysPerWeek}x / week`;
  const labels = habit.scheduledDays.map((idx) => WEEKDAY_NAMES[idx]).filter(Boolean);
  return labels.length > 0 ? labels.join(', ') : 'Specific Days';
}

export const HabitTrackerView: React.FC<HabitTrackerViewProps> = ({
  habits,
  onAddHabit,
  onQuickCreateHabit,
  onEditHabit,
  onDeleteHabit,
  onToggleHabitDate,
}) => {
  const now = new Date();
  const todayIso = getTodayIsoDate(now);
  const firstDayOfWeek = getActiveFirstDayOfWeek();
  const weekdayLabels = getWeekdayLabelsOrdered(firstDayOfWeek);

  const [activeTab, setActiveTab] = useState<HabitSectionTab>('habits');
  const [categoryFilter, setCategoryFilter] = useState<'All' | HabitCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Calendar state
  const [calendarMode, setCalendarMode] = useState<HabitCalendarMode>('weekly');
  const [selectedHabitId, setSelectedHabitId] = useState<'all' | string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [weekStartIso, setWeekStartIso] = useState<string>(() =>
    getWeekStartDateIso(todayIso, firstDayOfWeek),
  );
  const [monthCursor, setMonthCursor] = useState<{ year: number; month: number }>(() => ({
    year: now.getFullYear(),
    month: now.getMonth(),
  }));

  // Delete confirmation modal state
  const [pendingDeleteHabit, setPendingDeleteHabit] = useState<HabitItem | null>(null);

  const metrics = useMemo(() => computeHabitDashboardMetrics(habits, now), [habits, now]);

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return habits.filter((h) => {
      if (categoryFilter !== 'All' && h.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        h.name.toLowerCase().includes(q) ||
        h.description.toLowerCase().includes(q) ||
        h.notes.toLowerCase().includes(q)
      );
    });
  }, [habits, categoryFilter, searchQuery]);

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysIso(weekStartIso, i)),
    [weekStartIso],
  );

  const monthGrid = useMemo(() => {
    const startOffset = getMonthGridStartOffset(monthCursor.year, monthCursor.month, firstDayOfWeek);
    const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const cells: { iso: string; dayNum: number; inMonth: boolean }[] = [];
    for (let i = 0; i < totalCells; i++) {
      const d = new Date(monthCursor.year, monthCursor.month, 1 - startOffset + i);
      cells.push({
        iso: toIsoDate(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === monthCursor.month,
      });
    }
    return cells;
  }, [monthCursor, firstDayOfWeek]);

  const monthLabel = new Date(monthCursor.year, monthCursor.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const existingNamesSet = useMemo(
    () => new Set(habits.map((h) => h.name.trim().toLowerCase())),
    [habits],
  );

  const calendarHabits = useMemo(() => {
    if (selectedHabitId === 'all') return habits;
    const found = habits.find((h) => h.id === selectedHabitId);
    return found ? [found] : habits;
  }, [habits, selectedHabitId]);

  const handleSelectDate = (iso: string) => {
    setSelectedDate(iso);
    setWeekStartIso(getWeekStartDateIso(iso, firstDayOfWeek));
    const parsed = parseIsoDate(iso);
    setMonthCursor({ year: parsed.getFullYear(), month: parsed.getMonth() });
  };

  const handleQuickAddSuggestion = (tpl: HabitSuggestionTemplate) => {
    if (existingNamesSet.has(tpl.name.trim().toLowerCase())) return;
    onQuickCreateHabit({
      name: tpl.name,
      description: tpl.description,
      category: tpl.category,
      frequency: tpl.frequency,
      scheduledDays: tpl.scheduledDays,
      targetDaysPerWeek: tpl.targetDaysPerWeek,
      reminderTime: tpl.reminderTime,
      notes: tpl.notes,
    });
  };

  const renderStatusIcon = (status: HabitCalendarDayStatus, size = 'w-3.5 h-3.5') => {
    if (status === 'completed') return <Check className={`${size} text-[#38BDF8] stroke-[2.5]`} />;
    if (status === 'missed') return <X className={`${size} text-rose-300`} />;
    if (status === 'pending') return <Circle className={`${size} text-[#94A3B8]`} />;
    return <Minus className={`${size} text-[#94A3B8]/40`} />;
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Section Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F8FAFC]">Habit Tracker</h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            Track daily consistency, schedule-aware streaks, and monthly habit history
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[#0D1B30] border border-white/10"
            role="tablist"
            aria-label="Habit tracker views"
          >
            {[
              { id: 'habits' as const, label: 'Habits & Streaks', icon: Flame },
              { id: 'calendar' as const, label: 'Habit Calendar', icon: CalendarIcon },
              { id: 'suggestions' as const, label: 'Suggestions', icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#2563EB] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onAddHabit()}
            className="min-h-[38px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Habit</span>
          </button>
        </div>
      </div>

      {/* Habit Dashboard (6 KPI Cards) */}
      <section
        aria-label="Habit dashboard summary"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5"
      >
        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4">
          <p className="text-[11px] text-[#94A3B8]">Total Active</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-1.5">
            {metrics.totalActive}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Tracked habits</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4">
          <p className="text-[11px] text-[#94A3B8]">Completed Today</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-1.5">
            {metrics.completedToday}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Checked off</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4">
          <p className="text-[11px] text-[#94A3B8]">Remaining Today</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-1.5">
            {metrics.remainingToday}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Scheduled today</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4">
          <p className="text-[11px] text-[#94A3B8]">Completion Rate</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-1.5">
            {metrics.overallCompletionPct}%
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Overall adherence</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4">
          <p className="text-[11px] text-[#94A3B8]">Current Streak</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-1.5">
            {metrics.currentStreak}d
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Top active run</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4">
          <p className="text-[11px] text-[#94A3B8]">Best Streak</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-1.5">
            {metrics.bestStreak}d
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">All-time record</p>
        </div>
      </section>

      {/* ---------------- TAB 1: HABITS & STREAKS ---------------- */}
      {activeTab === 'habits' && (
        <div className="space-y-5">
          {/* Filter & Search Bar */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search habits"
                placeholder="Search habits or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter habits by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | HabitCategory)}
                className="min-h-[38px] px-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              >
                <option value="All">All Categories</option>
                {HABIT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setActiveTab('suggestions')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/15 text-xs font-medium text-[#38BDF8] hover:bg-white/5 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Habit Suggestions</span>
              </button>
            </div>
          </div>

          {habits.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-12 text-center space-y-4">
              <Flame className="w-8 h-8 text-[#38BDF8]/70 mx-auto" />
              <div>
                <p className="text-sm font-medium text-[#F8FAFC]">No habits tracked yet</p>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Create a custom habit or choose from our curated daily routine suggestions.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onAddHabit()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Habit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('suggestions')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Explore Suggestions</span>
                </button>
              </div>
            </div>
          ) : filteredHabits.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-10 text-center space-y-3">
              <p className="text-sm font-medium text-[#F8FAFC]">No habits match your filter</p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHabits.map((habit) => {
                const stats = computeHabitStats(habit, now);
                const catStyle = getCategoryStyle(habit.category);
                const currentWeekStart = getWeekStartDateIso(todayIso, firstDayOfWeek);
                const currentWeekDates = Array.from({ length: 7 }, (_, i) =>
                  addDaysIso(currentWeekStart, i),
                );
                const weekDoneCount = currentWeekDates.filter((d) =>
                  habit.completedDates.includes(d),
                ).length;

                return (
                  <div
                    key={habit.id}
                    className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5 space-y-4 transition-colors hover:border-white/20"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onToggleHabitDate(habit.id, todayIso)}
                          aria-label={
                            stats.completedToday
                              ? `Unmark ${habit.name} for today`
                              : `Complete ${habit.name} for today`
                          }
                          className={`mt-0.5 min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-150 active:scale-95 cursor-pointer ${
                            stats.completedToday
                              ? 'bg-[#2563EB] border-[#38BDF8] text-[#F8FAFC]'
                              : 'bg-[#071426] border-white/20 text-[#94A3B8] hover:border-[#38BDF8]/60 hover:text-[#F8FAFC]'
                          }`}
                        >
                          {stats.completedToday ? (
                            <Check className="w-5 h-5 stroke-[2.5]" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                              {habit.name}
                            </h2>
                            {!stats.scheduledToday && (
                              <span className="text-[11px] text-[#94A3B8]">
                                · Rest day today
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#94A3B8]">
                            <span className="inline-flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                              <span className={catStyle.textClass}>{habit.category}</span>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatHabitScheduleLabel(habit)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {weekDoneCount}/{habit.targetDaysPerWeek} this week
                            </span>
                            {habit.reminderTime && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#38BDF8]">
                                  <Bell className="w-3 h-3" />
                                  {formatDisplayTime(habit.reminderTime)}
                                </span>
                              </>
                            )}
                          </div>

                          {habit.description && (
                            <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                              {habit.description}
                            </p>
                          )}

                          {habit.notes && (
                            <p className="text-xs text-[#F8FAFC]/80 mt-2 pt-2 border-t border-white/10">
                              Note: <span className="text-[#94A3B8]">{habit.notes}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                        <button
                          type="button"
                          onClick={() => onEditHabit(habit)}
                          aria-label={`Edit ${habit.name}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteHabit(habit)}
                          aria-label={`Delete ${habit.name}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-red-300 hover:bg-white/5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Per-habit Streak & Consistency Readout */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 border-t border-white/10">
                      <div className="pt-2">
                        <p className="text-[11px] text-[#94A3B8]">Current Streak</p>
                        <p className="font-mono text-sm font-semibold tabular-nums text-[#38BDF8] mt-0.5">
                          {stats.currentStreak}d
                        </p>
                      </div>
                      <div className="pt-2">
                        <p className="text-[11px] text-[#94A3B8]">Best Streak</p>
                        <p className="font-mono text-sm font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
                          {stats.bestStreak}d
                        </p>
                      </div>
                      <div className="pt-2">
                        <p className="text-[11px] text-[#94A3B8]">Total Completions</p>
                        <p className="font-mono text-sm font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
                          {stats.totalCompletions}
                        </p>
                      </div>
                      <div className="pt-2">
                        <p className="text-[11px] text-[#94A3B8]">Completion Rate</p>
                        <p className="font-mono text-sm font-semibold tabular-nums text-[#38BDF8] mt-0.5">
                          {stats.completionRate}%
                        </p>
                      </div>
                    </div>

                    {/* Current Week Mon-Sun Interactive Grid */}
                    <div className="grid grid-cols-7 gap-2">
                      {currentWeekDates.map((dayIso, idx) => {
                        const status = getHabitStatusOnDate(habit, dayIso, now);
                        const isToday = dayIso === todayIso;
                        const isFuture = dayIso > todayIso;
                        const meta = STATUS_META[status];

                        return (
                          <button
                            key={dayIso}
                            type="button"
                            disabled={isFuture}
                            onClick={() => onToggleHabitDate(habit.id, dayIso)}
                            title={`${weekdayLabels[idx]} (${dayIso}): ${meta.label}`}
                            aria-label={`${habit.name} on ${weekdayLabels[idx]}: ${meta.label}`}
                            className={`min-h-[54px] rounded-xl border flex flex-col items-center justify-center gap-1 transition-all duration-150 ${
                              isFuture
                                ? 'opacity-45 cursor-not-allowed'
                                : 'cursor-pointer active:scale-95 hover:border-[#38BDF8]/60'
                            } ${meta.cellClass} ${isToday ? 'ring-1 ring-[#38BDF8]/60' : ''}`}
                          >
                            <span
                              className={`text-[11px] font-medium ${
                                isToday ? 'text-[#38BDF8]' : ''
                              }`}
                            >
                              {weekdayLabels[idx]}
                            </span>
                            {renderStatusIcon(status, 'w-4 h-4')}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---------------- TAB 2: HABIT CALENDAR (WEEKLY & MONTHLY) ---------------- */}
      {activeTab === 'calendar' && (
        <div className="space-y-5">
          {/* Calendar Controls & Legend */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center p-1 rounded-xl bg-[#071426] border border-white/10">
                {[
                  { id: 'weekly' as const, label: 'Weekly Calendar' },
                  { id: 'monthly' as const, label: 'Monthly Calendar' },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setCalendarMode(mode.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      calendarMode === mode.id
                        ? 'bg-[#2563EB] text-[#F8FAFC]'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter calendar by habit"
                value={selectedHabitId}
                onChange={(e) => setSelectedHabitId(e.target.value)}
                className="min-h-[38px] px-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              >
                <option value="all">All Habits ({habits.length})</option>
                {habits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Visual Status Legend */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#94A3B8]">
              {(['completed', 'missed', 'pending', 'not_scheduled'] as const).map((statusKey) => (
                <span key={statusKey} className="inline-flex items-center gap-1.5">
                  {renderStatusIcon(statusKey, 'w-3.5 h-3.5')}
                  <span>{STATUS_META[statusKey].label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Weekly Calendar Matrix */}
          {calendarMode === 'weekly' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 xl:col-span-8 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                      Week of {formatShortDate(weekStartIso)}
                    </h2>
                    <p className="text-xs text-[#94A3B8] mt-0.5">
                      Select any date column or toggle completion directly
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWeekStartIso((w) => addDaysIso(w, -7))}
                      aria-label="Previous week"
                      className="min-w-[34px] min-h-[34px] rounded-lg border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectDate(todayIso)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-white/10 text-[#38BDF8] hover:bg-white/5 cursor-pointer"
                    >
                      This Week
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeekStartIso((w) => addDaysIso(w, 7))}
                      aria-label="Next week"
                      className="min-w-[34px] min-h-[34px] rounded-lg border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {calendarHabits.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#94A3B8]">
                    Add habits to view your weekly completion matrix.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <div className="min-w-[540px] space-y-2">
                      {/* Header Row */}
                      <div className="grid grid-cols-[180px_repeat(7,minmax(0,1fr))] gap-2 items-center pb-2 border-b border-white/10">
                        <span className="text-xs font-medium text-[#94A3B8]">Habit</span>
                        {weekDates.map((iso, idx) => {
                          const d = parseIsoDate(iso);
                          const isSelected = iso === selectedDate;
                          const isToday = iso === todayIso;
                          return (
                            <button
                              key={iso}
                              type="button"
                              onClick={() => setSelectedDate(iso)}
                              className={`py-1.5 rounded-lg text-center transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#2563EB]/25 text-[#F8FAFC] border border-[#38BDF8]/50'
                                  : 'hover:bg-white/5 text-[#94A3B8]'
                              }`}
                            >
                              <div className={`text-[11px] font-medium ${isToday ? 'text-[#38BDF8]' : ''}`}>
                                {weekdayLabels[idx]}
                              </div>
                              <div className="text-xs font-mono tabular-nums text-[#F8FAFC]">
                                {d.getDate()}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Habit Matrix Rows */}
                      {calendarHabits.map((habit) => {
                        const catStyle = getCategoryStyle(habit.category);
                        return (
                          <div
                            key={habit.id}
                            className="grid grid-cols-[180px_repeat(7,minmax(0,1fr))] gap-2 items-center py-1"
                          >
                            <div className="min-w-0 pr-2">
                              <div className="flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full shrink-0 ${catStyle.dotClass}`} />
                                <span className="text-xs font-medium text-[#F8FAFC] truncate">
                                  {habit.name}
                                </span>
                              </div>
                            </div>

                            {weekDates.map((iso) => {
                              const status = getHabitStatusOnDate(habit, iso, now);
                              const meta = STATUS_META[status];
                              const isFuture = iso > todayIso;
                              return (
                                <button
                                  key={iso}
                                  type="button"
                                  disabled={isFuture}
                                  onClick={() => {
                                    setSelectedDate(iso);
                                    onToggleHabitDate(habit.id, iso);
                                  }}
                                  title={`${habit.name} · ${iso}: ${meta.label}`}
                                  aria-label={`${habit.name} on ${iso}: ${meta.label}`}
                                  className={`h-10 rounded-xl border flex items-center justify-center transition-all ${
                                    isFuture
                                      ? 'opacity-45 cursor-not-allowed'
                                      : 'cursor-pointer hover:border-[#38BDF8]/60 active:scale-95'
                                  } ${meta.cellClass} ${
                                    iso === selectedDate ? 'ring-1 ring-[#38BDF8]/50' : ''
                                  }`}
                                >
                                  {renderStatusIcon(status, 'w-4 h-4')}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Selected Date Detail Panel */}
              <SelectedDateHabitPanel
                selectedDate={selectedDate}
                todayIso={todayIso}
                habits={habits}
                now={now}
                onToggleHabitDate={onToggleHabitDate}
                renderStatusIcon={renderStatusIcon}
              />
            </div>
          )}

          {/* Monthly Calendar Grid */}
          {calendarMode === 'monthly' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                    {monthLabel}
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setMonthCursor((prev) =>
                          prev.month === 0
                            ? { year: prev.year - 1, month: 11 }
                            : { year: prev.year, month: prev.month - 1 },
                        )
                      }
                      aria-label="Previous month"
                      className="min-w-[34px] min-h-[34px] rounded-lg border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectDate(todayIso)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-white/10 text-[#38BDF8] hover:bg-white/5 cursor-pointer"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMonthCursor((prev) =>
                          prev.month === 11
                            ? { year: prev.year + 1, month: 0 }
                            : { year: prev.year, month: prev.month + 1 },
                        )
                      }
                      aria-label="Next month"
                      className="min-w-[34px] min-h-[34px] rounded-lg border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {weekdayLabels.map((day) => (
                    <div key={day} className="py-1 text-[11px] font-medium text-[#94A3B8]">
                      {day}
                    </div>
                  ))}

                  {monthGrid.map((cell) => {
                    const isSelected = cell.iso === selectedDate;
                    const isToday = cell.iso === todayIso;
                    const statuses = calendarHabits.map((h) =>
                      getHabitStatusOnDate(h, cell.iso, now),
                    );
                    const completedCount = statuses.filter((s) => s === 'completed').length;
                    const missedCount = statuses.filter((s) => s === 'missed').length;
                    const scheduledCount = statuses.filter((s) => s !== 'not_scheduled').length;

                    // Single habit mode uses exact status cell styling
                    const singleStatus =
                      calendarHabits.length === 1 ? statuses[0] : null;

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => handleSelectDate(cell.iso)}
                        className={`min-h-[68px] rounded-xl border p-2 flex flex-col items-start justify-between text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#38BDF8] bg-[#2563EB]/20'
                            : singleStatus
                              ? STATUS_META[singleStatus].cellClass
                              : isToday
                                ? 'border-[#38BDF8]/45 bg-[#071426]'
                                : 'border-white/10 bg-[#071426]/80 hover:border-white/25'
                        } ${!cell.inMonth ? 'opacity-40' : ''}`}
                      >
                        <div className="w-full flex items-center justify-between">
                          <span
                            className={`text-xs font-mono tabular-nums font-medium ${
                              isToday ? 'text-[#38BDF8]' : 'text-[#F8FAFC]'
                            }`}
                          >
                            {cell.dayNum}
                          </span>

                          {singleStatus ? (
                            renderStatusIcon(singleStatus, 'w-3.5 h-3.5')
                          ) : scheduledCount > 0 ? (
                            <span
                              className={`text-[10px] font-mono tabular-nums ${
                                missedCount > 0 && completedCount === 0
                                  ? 'text-rose-300'
                                  : completedCount === scheduledCount
                                    ? 'text-[#38BDF8]'
                                    : 'text-[#94A3B8]'
                              }`}
                            >
                              {completedCount}/{scheduledCount}
                            </span>
                          ) : null}
                        </div>

                        {!singleStatus && statuses.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 pt-1">
                            {statuses.slice(0, 5).map((st, idx) => (
                              <span
                                key={idx}
                                className={`w-1.5 h-1.5 rounded-full ${STATUS_META[st].dotClass}`}
                              />
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <SelectedDateHabitPanel
                selectedDate={selectedDate}
                todayIso={todayIso}
                habits={habits}
                now={now}
                onToggleHabitDate={onToggleHabitDate}
                renderStatusIcon={renderStatusIcon}
              />
            </div>
          )}
        </div>
      )}

      {/* ---------------- TAB 3: HABIT SUGGESTIONS ---------------- */}
      {activeTab === 'suggestions' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Recommended Habit Templates
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Add proven daily or weekday routines in one click, or customize their schedule
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAddHabit()}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 inline-flex items-center gap-1.5 self-start cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Custom Habit</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {HABIT_SUGGESTIONS.map((tpl) => {
              const alreadyAdded = existingNamesSet.has(tpl.name.trim().toLowerCase());
              const catStyle = getCategoryStyle(tpl.category);

              return (
                <div
                  key={tpl.name}
                  className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                        <span className={catStyle.textClass}>{tpl.category}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#94A3B8]">
                        {tpl.frequency === 'Daily'
                          ? 'Daily'
                          : `${tpl.scheduledDays.length}d / wk`}{' '}
                        · {formatDisplayTime(tpl.reminderTime)}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                      {tpl.name}
                    </h3>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{tpl.description}</p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    {alreadyAdded ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8]">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Already in your habits</span>
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleQuickAddSuggestion(tpl)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Habit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddHabit(tpl)}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl border border-white/15 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                        >
                          Customize
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {pendingDeleteHabit && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingDeleteHabit(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0D1B30] p-6 space-y-4 shadow-2xl shadow-black/50">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-400/30 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 text-red-300" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Delete habit?
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                  Are you sure you want to delete{' '}
                  <span className="text-[#F8FAFC] font-medium">{pendingDeleteHabit.name}</span>?
                  Its completion history and streak records will be removed permanently.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteHabit(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteHabit(pendingDeleteHabit.id);
                  setPendingDeleteHabit(null);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-red-400/40 bg-red-500/20 hover:bg-red-500/30 text-xs font-medium text-red-100 cursor-pointer"
              >
                Delete Habit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- SELECTED DATE HABIT STATUS PANEL ---------------- */
const SelectedDateHabitPanel: React.FC<{
  selectedDate: string;
  todayIso: string;
  habits: HabitItem[];
  now: Date;
  onToggleHabitDate: (habitId: string, isoDate: string) => void;
  renderStatusIcon: (status: HabitCalendarDayStatus, size?: string) => React.ReactNode;
}> = ({ selectedDate, todayIso, habits, now, onToggleHabitDate, renderStatusIcon }) => {
  const isFuture = selectedDate > todayIso;

  return (
    <div className="lg:col-span-5 xl:col-span-4 rounded-2xl border border-white/10 bg-[#0D1B30]/90 overflow-hidden">
      <div className="px-5 py-4 border-b border-white/10">
        <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
          {formatShortDate(selectedDate)}
        </h3>
        <p className="text-xs text-[#94A3B8] mt-0.5 font-mono tabular-nums">
          {selectedDate === todayIso
            ? 'Today · Click any habit to update status'
            : isFuture
              ? 'Upcoming schedule preview'
              : 'Historical status · Click to toggle log'}
        </p>
      </div>

      {habits.length === 0 ? (
        <div className="p-8 text-center text-xs text-[#94A3B8]">
          No active habits to display for this date.
        </div>
      ) : (
        <div className="divide-y divide-white/10">
          {habits.map((habit) => {
            const status = getHabitStatusOnDate(habit, selectedDate, now);
            const meta = STATUS_META[status];
            const catStyle = getCategoryStyle(habit.category);

            return (
              <div
                key={habit.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.02]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F8FAFC] truncate">{habit.name}</p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${catStyle.dotClass}`} />
                      <span className={catStyle.textClass}>{habit.category}</span>
                    </span>
                    <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                    <span className={meta.textClass}>{meta.label}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isFuture}
                  onClick={() => onToggleHabitDate(habit.id, selectedDate)}
                  aria-label={`Toggle ${habit.name} on ${selectedDate}`}
                  className={`min-w-[36px] min-h-[36px] rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                    isFuture
                      ? 'opacity-45 cursor-not-allowed'
                      : 'cursor-pointer hover:border-[#38BDF8]/60 active:scale-95'
                  } ${meta.cellClass}`}
                >
                  {renderStatusIcon(status, 'w-4 h-4')}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
