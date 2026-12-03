import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Edit3,
  LayoutGrid,
  ListFilter,
  Plus,
  Trash2,
} from 'lucide-react';
import { ActivityCategory, ScheduleActivity } from '../../types/productivity';
import { ACTIVITY_CATEGORIES, getCategoryStyle } from '../../utils/categoryTheme';
import {
  addDaysIso,
  findOverlappingActivities,
  formatDisplayTime,
  formatShortDate,
  formatTimeRange,
  getActiveFirstDayOfWeek,
  getActivityStatus,
  getMonthGridStartOffset,
  getWeekdayLabelsOrdered,
  getWeekStartDateIso,
  parseIsoDate,
  timeToMinutes,
  toIsoDate,
} from '../../utils/productivityStore';
import {
  BrowserNotificationStatus,
  requestBrowserNotificationPermission,
} from '../../utils/reminderEngine';

export type CalendarSubTab = 'daily' | 'timeblock' | 'weekly' | 'monthly';

interface CalendarScheduleViewProps {
  activities: ScheduleActivity[];
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  onAddActivity: (presetDate?: string, presetStart?: string, presetEnd?: string) => void;
  onEditActivity: (activity: ScheduleActivity) => void;
  onDeleteActivity: (id: string) => void;
  onToggleComplete: (id: string) => void;
  browserNotifStatus: BrowserNotificationStatus;
  onBrowserNotifChange: (next: BrowserNotificationStatus) => void;
}

const TIMELINE_START_HOUR = 5;
const TIMELINE_END_HOUR = 23;
const HOUR_HEIGHT_PX = 56;

export const CalendarScheduleView: React.FC<CalendarScheduleViewProps> = ({
  activities,
  selectedDate,
  onSelectDate,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onToggleComplete,
  browserNotifStatus,
  onBrowserNotifChange,
}) => {
  const firstDayOfWeek = getActiveFirstDayOfWeek();
  const weekdayLabels = getWeekdayLabelsOrdered(firstDayOfWeek);

  const [subTab, setSubTab] = useState<CalendarSubTab>('daily');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'upcoming' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ActivityCategory>('All');

  // Week anchor & Month anchor
  const [weekStartIso, setWeekStartIso] = useState<string>(() =>
    getWeekStartDateIso(selectedDate, firstDayOfWeek),
  );
  const [monthCursor, setMonthCursor] = useState<{ year: number; month: number }>(() => {
    const d = parseIsoDate(selectedDate);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const now = new Date();
  const todayIso = toIsoDate(now);

  const dayActivities = useMemo(
    () =>
      activities
        .filter((a) => a.date === selectedDate)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [activities, selectedDate],
  );

  const filteredDayActivities = useMemo(
    () =>
      dayActivities.filter((a) => {
        if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
        if (statusFilter === 'all') return true;
        return getActivityStatus(a, now) === statusFilter;
      }),
    [dayActivities, categoryFilter, statusFilter, now],
  );

  // Detect any overlapping pairs on the selected date
  const dayOverlaps = useMemo(() => {
    const ids = new Set<string>();
    for (const act of dayActivities) {
      const conflicts = findOverlappingActivities(
        dayActivities,
        act.date,
        act.startTime,
        act.endTime,
        act.id,
      );
      if (conflicts.length > 0) ids.add(act.id);
    }
    return ids;
  }, [dayActivities]);

  // Weekly dates respecting user first-day-of-week preference
  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysIso(weekStartIso, i)),
    [weekStartIso],
  );

  // Monthly calendar cells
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

  const activitiesByDate = useMemo(() => {
    const map = new Map<string, ScheduleActivity[]>();
    for (const act of activities) {
      const list = map.get(act.date) || [];
      list.push(act);
      map.set(act.date, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    }
    return map;
  }, [activities]);

  // Time-blocking lane placement for overlapping items
  const positionedBlocks = useMemo(() => {
    const minMinute = TIMELINE_START_HOUR * 60;
    const maxMinute = (TIMELINE_END_HOUR + 1) * 60;

    return dayActivities.map((act) => {
      const startM = Math.max(minMinute, timeToMinutes(act.startTime));
      const endM = Math.min(maxMinute, Math.max(startM + 30, timeToMinutes(act.endTime)));
      const topPx = ((startM - minMinute) / 60) * HOUR_HEIGHT_PX;
      const heightPx = Math.max(32, ((endM - startM) / 60) * HOUR_HEIGHT_PX);
      const hasConflict = dayOverlaps.has(act.id);

      // Compute horizontal lane among overlapping siblings for readable side-by-side layout
      const overlappingSiblings = dayActivities.filter(
        (other) =>
          timeToMinutes(other.startTime) < timeToMinutes(act.endTime) &&
          timeToMinutes(other.endTime) > timeToMinutes(act.startTime),
      );
      const laneCount = Math.max(1, overlappingSiblings.length);
      const laneIndex = Math.max(
        0,
        overlappingSiblings.findIndex((o) => o.id === act.id),
      );

      return {
        act,
        topPx,
        heightPx,
        hasConflict,
        laneCount,
        laneIndex,
      };
    });
  }, [dayActivities, dayOverlaps]);

  const handleEnableBrowserAlerts = async () => {
    const next = await requestBrowserNotificationPermission();
    onBrowserNotifChange(next);
  };

  const handleSelectAndSyncWeek = (iso: string) => {
    onSelectDate(iso);
    setWeekStartIso(getWeekStartDateIso(iso, firstDayOfWeek));
    const parsed = parseIsoDate(iso);
    setMonthCursor({ year: parsed.getFullYear(), month: parsed.getMonth() });
  };

  const currentMinutesNow = now.getHours() * 60 + now.getMinutes();
  const showNowMarker =
    selectedDate === todayIso &&
    currentMinutesNow >= TIMELINE_START_HOUR * 60 &&
    currentMinutesNow <= (TIMELINE_END_HOUR + 1) * 60;
  const nowMarkerTopPx = ((currentMinutesNow - TIMELINE_START_HOUR * 60) / 60) * HOUR_HEIGHT_PX;

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F8FAFC]">
            Schedule &amp; Calendar
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            Plan daily activities, visual time blocks, weekly schedules, and monthly milestones
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[#0D1B30] border border-white/10"
            role="tablist"
            aria-label="Calendar view mode"
          >
            {[
              { id: 'daily' as const, label: 'Daily', icon: ListFilter },
              { id: 'timeblock' as const, label: 'Time Blocks', icon: Clock },
              { id: 'weekly' as const, label: 'Weekly', icon: LayoutGrid },
              { id: 'monthly' as const, label: 'Monthly', icon: CalendarIcon },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={subTab === tab.id}
                  onClick={() => setSubTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    subTab === tab.id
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
            onClick={() => onAddActivity(selectedDate)}
            className="min-h-[38px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Activity</span>
          </button>
        </div>
      </div>

      {/* Honest Reminder Permission & Status Strip */}
      <div className="rounded-xl border border-white/10 bg-[#0D1B30]/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-[#94A3B8]">
          <Bell className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <span>
            In-app reminders are active for scheduled items.{' '}
            {browserNotifStatus === 'granted' && 'Browser notifications: Granted.'}
            {browserNotifStatus === 'default' && 'Browser notifications: Not enabled yet.'}
            {browserNotifStatus === 'denied' &&
              'Browser notifications: Blocked in browser settings (in-app alerts remain active).'}
            {browserNotifStatus === 'unsupported' &&
              'Browser notifications are not supported in this browser environment.'}
          </span>
        </div>

        {browserNotifStatus === 'default' && (
          <button
            type="button"
            onClick={handleEnableBrowserAlerts}
            className="px-3 py-1.5 rounded-lg border border-[#38BDF8]/40 text-xs font-medium text-[#38BDF8] hover:bg-[#38BDF8]/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            Enable Browser Alerts
          </button>
        )}
      </div>

      {/* ---------------- TAB 1: DAILY SCHEDULE ---------------- */}
      {subTab === 'daily' && (
        <div className="space-y-5">
          {/* Date Controls & Filters */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectAndSyncWeek(addDaysIso(selectedDate, -1))}
                aria-label="Previous day"
                className="min-w-[36px] min-h-[36px] rounded-lg border border-white/10 bg-[#071426] flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                aria-label="Selected schedule date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) handleSelectAndSyncWeek(e.target.value);
                }}
                className="min-h-[36px] px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              />
              <button
                type="button"
                onClick={() => handleSelectAndSyncWeek(addDaysIso(selectedDate, 1))}
                aria-label="Next day"
                className="min-w-[36px] min-h-[36px] rounded-lg border border-white/10 bg-[#071426] flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {selectedDate !== todayIso && (
                <button
                  type="button"
                  onClick={() => handleSelectAndSyncWeek(todayIso)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#38BDF8]/35 text-[#38BDF8] hover:bg-[#38BDF8]/10 cursor-pointer"
                >
                  Today
                </button>
              )}
              <span className="text-xs text-[#94A3B8] ml-1">
                {formatShortDate(selectedDate)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center p-1 rounded-xl bg-[#071426] border border-white/10">
                {[
                  { id: 'all' as const, label: 'All' },
                  { id: 'in_progress' as const, label: 'In Progress' },
                  { id: 'upcoming' as const, label: 'Upcoming' },
                  { id: 'completed' as const, label: 'Completed' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      statusFilter === f.id
                        ? 'bg-[#2563EB] text-[#F8FAFC]'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | ActivityCategory)}
                className="min-h-[36px] px-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              >
                <option value="All">All Categories</option>
                {ACTIVITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {dayOverlaps.size > 0 && (
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-200">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  {dayOverlaps.size} activities on {formatShortDate(selectedDate)} have overlapping times. Open Time Blocks or Edit to adjust.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('timeblock')}
                className="font-medium underline whitespace-nowrap cursor-pointer"
              >
                Inspect Time Blocks
              </button>
            </div>
          )}

          {/* Activities List */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 overflow-hidden">
            {filteredDayActivities.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <CalendarIcon className="w-8 h-8 text-[#94A3B8]/60 mx-auto" />
                <p className="text-sm font-medium text-[#F8FAFC]">
                  No activities match this date and filter
                </p>
                <p className="text-xs text-[#94A3B8]">
                  Add a scheduled activity for {formatShortDate(selectedDate)} or switch filters.
                </p>
                <button
                  type="button"
                  onClick={() => onAddActivity(selectedDate)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Activity</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {filteredDayActivities.map((act) => {
                  const status = getActivityStatus(act, now);
                  const catStyle = getCategoryStyle(act.category);
                  const hasOverlap = dayOverlaps.has(act.id);

                  return (
                    <div
                      key={act.id}
                      className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                        status === 'in_progress' ? 'bg-[#2563EB]/[0.08]' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(act.id)}
                          aria-label={
                            act.completed
                              ? `Mark ${act.title} as pending`
                              : `Mark ${act.title} as completed`
                          }
                          className="min-w-[36px] min-h-[36px] -ml-1 flex items-center justify-center rounded-lg hover:bg-white/5 shrink-0 cursor-pointer"
                        >
                          {status === 'completed' ? (
                            <CheckCircle2 className="w-5 h-5 text-[#38BDF8]" />
                          ) : status === 'in_progress' ? (
                            <Clock className="w-5 h-5 text-[#2563EB]" />
                          ) : (
                            <Circle className="w-5 h-5 text-[#94A3B8]" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <span
                              className={`text-sm font-medium ${
                                status === 'completed' ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                              }`}
                            >
                              {act.title}
                            </span>
                            <span
                              className={`text-[11px] font-medium ${
                                status === 'completed'
                                  ? 'text-[#38BDF8]'
                                  : status === 'in_progress'
                                    ? 'text-[#2563EB]'
                                    : 'text-[#94A3B8]'
                              }`}
                            >
                              {status === 'completed'
                                ? '· Completed'
                                : status === 'in_progress'
                                  ? '· In Progress'
                                  : '· Upcoming'}
                            </span>
                            {hasOverlap && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                                <AlertTriangle className="w-3 h-3" />
                                Overlap
                              </span>
                            )}
                          </div>

                          {act.description && (
                            <p className="text-xs text-[#94A3B8] leading-relaxed">
                              {act.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#94A3B8]">
                            <span className="font-mono tabular-nums text-[#F8FAFC]">
                              {formatTimeRange(act.startTime, act.endTime)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                              <span className={catStyle.textClass}>{act.category}</span>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{act.priority} Priority</span>
                            {act.reminderEnabled && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                                  <Bell className="w-3 h-3" />
                                  {act.reminderMinutesBefore}m before
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => onEditActivity(act)}
                          aria-label={`Edit ${act.title}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteActivity(act.id)}
                          aria-label={`Delete ${act.title}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-red-300 hover:bg-white/5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------- TAB 2: VISUAL TIME BLOCKING ---------------- */}
      {subTab === 'timeblock' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectAndSyncWeek(addDaysIso(selectedDate, -1))}
                aria-label="Previous day"
                className="min-w-[36px] min-h-[36px] rounded-lg border border-white/10 bg-[#071426] flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-medium text-[#F8FAFC] px-2">
                {formatShortDate(selectedDate)}
              </span>
              <button
                type="button"
                onClick={() => handleSelectAndSyncWeek(addDaysIso(selectedDate, 1))}
                aria-label="Next day"
                className="min-w-[36px] min-h-[36px] rounded-lg border border-white/10 bg-[#071426] flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#94A3B8]">
              Click any open hour slot to allocate a time block, or click an existing block to adjust
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4 sm:p-6 overflow-x-auto">
            <div
              className="relative min-w-[320px]"
              style={{ height: `${(TIMELINE_END_HOUR - TIMELINE_START_HOUR + 1) * HOUR_HEIGHT_PX}px` }}
            >
              {/* Hourly Slots */}
              {Array.from(
                { length: TIMELINE_END_HOUR - TIMELINE_START_HOUR + 1 },
                (_, idx) => TIMELINE_START_HOUR + idx,
              ).map((hour) => {
                const startLabel = `${String(hour).padStart(2, '0')}:00`;
                const endLabel = `${String(Math.min(23, hour + 1)).padStart(2, '0')}:00`;

                return (
                  <div
                    key={hour}
                    className="absolute left-0 right-0 flex items-start border-t border-white/10"
                    style={{
                      top: `${(hour - TIMELINE_START_HOUR) * HOUR_HEIGHT_PX}px`,
                      height: `${HOUR_HEIGHT_PX}px`,
                    }}
                  >
                    <span className="w-16 sm:w-20 pr-3 -mt-2 text-[11px] font-mono tabular-nums text-[#94A3B8] shrink-0">
                      {formatDisplayTime(startLabel)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddActivity(selectedDate, startLabel, endLabel)}
                      aria-label={`Allocate time block at ${formatDisplayTime(startLabel)}`}
                      className="flex-1 h-full hover:bg-white/[0.025] transition-colors text-left px-3 group cursor-pointer"
                    >
                      <span className="text-[11px] text-[#38BDF8] opacity-0 group-hover:opacity-100 transition-opacity">
                        + Allocate {formatTimeRange(startLabel, endLabel)}
                      </span>
                    </button>
                  </div>
                );
              })}

              {/* Current Time Line */}
              {showNowMarker && (
                <div
                  className="absolute left-14 sm:left-16 right-0 border-t-2 border-[#38BDF8] z-20 pointer-events-none"
                  style={{ top: `${nowMarkerTopPx}px` }}
                >
                  <span className="absolute -left-1.5 -top-1.5 w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
                </div>
              )}

              {/* Scheduled Blocks */}
              <div className="absolute top-0 bottom-0 left-14 sm:left-16 right-2 pointer-events-none">
                {positionedBlocks.map(({ act, topPx, heightPx, hasConflict, laneCount, laneIndex }) => {
                  const style = getCategoryStyle(act.category);
                  const widthPct = 100 / laneCount;
                  const leftPct = laneIndex * widthPct;

                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => onEditActivity(act)}
                      style={{
                        top: `${topPx + 2}px`,
                        height: `${heightPx - 4}px`,
                        left: `${leftPct}%`,
                        width: `calc(${widthPct}% - 4px)`,
                      }}
                      className={`pointer-events-auto absolute rounded-xl border px-3 py-1.5 text-left overflow-hidden flex flex-col justify-center transition-all hover:brightness-110 cursor-pointer ${
                        hasConflict
                          ? 'bg-amber-500/20 border-amber-400/70'
                          : `${style.blockBgClass} ${style.blockBorderClass}`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F8FAFC] truncate">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${style.dotClass}`} />
                          <span className={`truncate ${act.completed ? 'line-through opacity-75' : ''}`}>
                            {act.title}
                          </span>
                        </span>
                        {hasConflict && (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] font-mono tabular-nums text-[#F8FAFC]/80 truncate mt-0.5">
                        {formatTimeRange(act.startTime, act.endTime)} · {act.category}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- TAB 3: WEEKLY CALENDAR (MON - SUN) ---------------- */}
      {subTab === 'weekly' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekStartIso((w) => addDaysIso(w, -7))}
                aria-label="Previous week"
                className="min-w-[36px] min-h-[36px] rounded-lg border border-white/10 bg-[#071426] flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-medium text-[#F8FAFC] px-2 font-mono tabular-nums">
                {formatShortDate(weekDates[0])} – {formatShortDate(weekDates[6])}
              </span>
              <button
                type="button"
                onClick={() => setWeekStartIso((w) => addDaysIso(w, 7))}
                aria-label="Next week"
                className="min-w-[36px] min-h-[36px] rounded-lg border border-white/10 bg-[#071426] flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setWeekStartIso(getWeekStartDateIso(todayIso, firstDayOfWeek));
                onSelectDate(todayIso);
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#38BDF8]/35 text-[#38BDF8] hover:bg-[#38BDF8]/10 cursor-pointer"
            >
              This Week
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {weekDates.map((iso, idx) => {
              const dayList = activitiesByDate.get(iso) || [];
              const isToday = iso === todayIso;
              const isSelected = iso === selectedDate;
              const parsed = parseIsoDate(iso);

              return (
                <div
                  key={iso}
                  className={`rounded-2xl border p-3.5 flex flex-col gap-3 min-h-[240px] transition-colors ${
                    isToday
                      ? 'border-[#38BDF8]/60 bg-[#0D1B30]'
                      : isSelected
                        ? 'border-[#2563EB]/60 bg-[#0D1B30]/95'
                        : 'border-white/10 bg-[#0D1B30]/80'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectDate(iso)}
                    className="flex items-center justify-between pb-2.5 border-b border-white/10 text-left cursor-pointer"
                  >
                    <div>
                      <p className={`text-xs font-medium ${isToday ? 'text-[#38BDF8]' : 'text-[#94A3B8]'}`}>
                        {weekdayLabels[idx]}
                      </p>
                      <p className="font-mono text-base font-semibold tabular-nums text-[#F8FAFC]">
                        {parsed.getDate()}
                      </p>
                    </div>
                    {isToday && (
                      <span className="text-[10px] font-medium text-[#38BDF8]">Today</span>
                    )}
                  </button>

                  <div className="flex-1 space-y-2">
                    {dayList.length === 0 ? (
                      <p className="text-[11px] text-[#94A3B8]/70 py-2">No blocks</p>
                    ) : (
                      dayList.map((act) => {
                        const style = getCategoryStyle(act.category);
                        return (
                          <div
                            key={act.id}
                            className={`rounded-xl border p-2.5 space-y-1 ${style.blockBgClass} ${style.blockBorderClass}`}
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <button
                                type="button"
                                onClick={() => onEditActivity(act)}
                                className={`text-xs font-medium text-left leading-snug hover:underline cursor-pointer ${
                                  act.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                                }`}
                              >
                                {act.title}
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleComplete(act.id)}
                                aria-label={`Toggle ${act.title}`}
                                className="shrink-0 mt-0.5 cursor-pointer"
                              >
                                {act.completed ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                                ) : (
                                  <Circle className="w-3.5 h-3.5 text-[#94A3B8]" />
                                )}
                              </button>
                            </div>
                            <p className="text-[10px] font-mono tabular-nums text-[#F8FAFC]/80">
                              {formatTimeRange(act.startTime, act.endTime)}
                            </p>
                            <p className={`text-[10px] font-medium ${style.textClass}`}>
                              {act.category}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectDate(iso);
                      onAddActivity(iso);
                    }}
                    className="w-full py-1.5 rounded-lg border border-white/10 text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ---------------- TAB 4: MONTHLY CALENDAR ---------------- */}
      {subTab === 'monthly' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Calendar Grid */}
          <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-[#F8FAFC]">{monthLabel}</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setMonthCursor((c) =>
                      c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 },
                    )
                  }
                  aria-label="Previous month"
                  className="min-w-[36px] min-h-[36px] rounded-lg border border-white/10 bg-[#071426] flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = parseIsoDate(todayIso);
                    setMonthCursor({ year: d.getFullYear(), month: d.getMonth() });
                    onSelectDate(todayIso);
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#38BDF8]/35 text-[#38BDF8] hover:bg-[#38BDF8]/10 cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMonthCursor((c) =>
                      c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 },
                    )
                  }
                  aria-label="Next month"
                  className="min-w-[36px] min-h-[36px] rounded-lg border border-white/10 bg-[#071426] flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center">
              {weekdayLabels.map((w) => (
                <div key={w} className="py-1.5 text-[11px] font-medium text-[#94A3B8]">
                  {w}
                </div>
              ))}

              {monthGrid.map((cell) => {
                const list = activitiesByDate.get(cell.iso) || [];
                const isToday = cell.iso === todayIso;
                const isSelected = cell.iso === selectedDate;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => onSelectDate(cell.iso)}
                    className={`min-h-[62px] sm:min-h-[72px] p-2 rounded-xl border flex flex-col items-start justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#38BDF8] bg-[#2563EB]/20'
                        : isToday
                          ? 'border-[#2563EB]/70 bg-[#071426]'
                          : cell.inMonth
                            ? 'border-white/10 bg-[#071426]/80 hover:border-white/25'
                            : 'border-white/5 bg-[#071426]/30 opacity-45 hover:opacity-75'
                    }`}
                  >
                    <span
                      className={`text-xs font-mono tabular-nums font-medium ${
                        isToday ? 'text-[#38BDF8]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {cell.dayNum}
                    </span>

                    {list.length > 0 && (
                      <div className="w-full flex items-center justify-between gap-1 mt-1">
                        <div className="flex items-center gap-1 flex-wrap">
                          {list.slice(0, 3).map((act) => (
                            <span
                              key={act.id}
                              className={`w-1.5 h-1.5 rounded-full ${getCategoryStyle(act.category).dotClass}`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-mono tabular-nums text-[#94A3B8]">
                          {list.length}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Schedule Preview */}
          <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#0D1B30]/90 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  {formatShortDate(selectedDate)}
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                  {dayActivities.length} {dayActivities.length === 1 ? 'activity' : 'activities'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddActivity(selectedDate)}
                className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {dayActivities.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#F8FAFC]">Open day</p>
                <p className="text-xs text-[#94A3B8]">
                  No activities scheduled on {formatShortDate(selectedDate)}.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {dayActivities.map((act) => {
                  const style = getCategoryStyle(act.category);
                  return (
                    <div key={act.id} className="p-4 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(act.id)}
                          aria-label={`Toggle ${act.title}`}
                          className="mt-0.5 shrink-0 cursor-pointer"
                        >
                          {act.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#38BDF8]" />
                          ) : (
                            <Circle className="w-4 h-4 text-[#94A3B8]" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-medium truncate ${
                              act.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                            }`}
                          >
                            {act.title}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-[#94A3B8] mt-0.5">
                            {formatTimeRange(act.startTime, act.endTime)}
                          </p>
                          <p className={`text-[11px] mt-0.5 ${style.textClass}`}>
                            {act.category} · {act.priority}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditActivity(act)}
                          aria-label={`Edit ${act.title}`}
                          className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteActivity(act.id)}
                          aria-label={`Delete ${act.title}`}
                          className="p-1.5 rounded-lg text-[#94A3B8] hover:text-red-300 hover:bg-white/5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
