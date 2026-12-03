import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Edit3,
  List,
  Plus,
  Search,
  Target,
  Trash2,
} from 'lucide-react';
import { PersonalGoal, TaskCategory, TaskItem, TaskStatus } from '../../types/productivity';
import {
  getCategoryStyle,
  getTaskPriorityStyle,
  TASK_CATEGORIES,
} from '../../utils/categoryTheme';
import {
  formatDisplayTime,
  formatShortDate,
  getActiveFirstDayOfWeek,
  getMonthGridStartOffset,
  getTodayIsoDate,
  getWeekdayLabelsOrdered,
  isTaskOverdue,
  parseIsoDate,
  timeToMinutes,
  toIsoDate,
} from '../../utils/productivityStore';

export type TaskViewMode = 'list' | 'kanban' | 'calendar';
export type TaskFilterMode = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed';
export type TaskSortMode = 'dueDate' | 'priority' | 'createdAt';

interface TaskManagerViewProps {
  tasks: TaskItem[];
  goals?: PersonalGoal[];
  onAddTask: (defaultDueDate?: string) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (id: string) => void;
  onToggleTask: (id: string) => void;
  onChangeTaskStatus: (id: string, status: TaskStatus) => void;
  onSelectTask: (task: TaskItem) => void;
  onConvertToSchedule: (task: TaskItem) => void;
}

const KANBAN_COLUMNS: { id: TaskStatus; title: string; subtitle: string }[] = [
  { id: 'todo', title: 'To Do', subtitle: 'Queued items' },
  { id: 'in_progress', title: 'In Progress', subtitle: 'Active focus' },
  { id: 'completed', title: 'Completed', subtitle: 'Finished work' },
];

export const TaskManagerView: React.FC<TaskManagerViewProps> = ({
  tasks,
  goals = [],
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleTask,
  onChangeTaskStatus,
  onSelectTask,
  onConvertToSchedule,
}) => {
  const [viewMode, setViewMode] = useState<TaskViewMode>('list');
  const [filterMode, setFilterMode] = useState<TaskFilterMode>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | TaskCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<TaskSortMode>('dueDate');

  // Kanban drag-and-drop state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const firstDayOfWeek = getActiveFirstDayOfWeek();
  const weekdayLabels = getWeekdayLabelsOrdered(firstDayOfWeek);

  // Calendar view state
  const now = new Date();
  const todayIso = getTodayIsoDate(now);
  const [selectedCalDate, setSelectedCalDate] = useState<string>(todayIso);
  const [monthCursor, setMonthCursor] = useState<{ year: number; month: number }>(() => ({
    year: now.getFullYear(),
    month: now.getMonth(),
  }));

  const goalTitleMap = useMemo(
    () => new Map(goals.map((g) => [g.id, g.title])),
    [goals],
  );

  const counts = useMemo(() => {
    let today = 0;
    let upcoming = 0;
    let overdue = 0;
    let completed = 0;
    for (const t of tasks) {
      const done = t.completed || t.status === 'completed';
      if (done) completed += 1;
      if (t.dueDate === todayIso) today += 1;
      if (t.dueDate > todayIso && !done) upcoming += 1;
      if (isTaskOverdue(t, now)) overdue += 1;
    }
    return {
      all: tasks.length,
      today,
      upcoming,
      overdue,
      completed,
      pending: tasks.length - completed,
    };
  }, [tasks, todayIso, now]);

  const sortComparator = useMemo(() => {
    return (a: TaskItem, b: TaskItem) => {
      if (sortBy === 'priority') {
        const diff =
          getTaskPriorityStyle(b.priority).weight - getTaskPriorityStyle(a.priority).weight;
        if (diff !== 0) return diff;
      } else if (sortBy === 'createdAt') {
        const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (diff !== 0) return diff;
      }
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      return timeToMinutes(a.dueTime) - timeToMinutes(b.dueTime);
    };
  }, [sortBy]);

  const searchAndCategoryTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q) ||
          t.subtasks.some((st) => st.title.toLowerCase().includes(q))
        );
      })
      .sort(sortComparator);
  }, [tasks, categoryFilter, searchQuery, sortComparator]);

  const filteredTasks = useMemo(() => {
    return searchAndCategoryTasks.filter((t) => {
      const done = t.completed || t.status === 'completed';
      if (filterMode === 'today') return t.dueDate === todayIso;
      if (filterMode === 'upcoming') return t.dueDate > todayIso && !done;
      if (filterMode === 'overdue') return isTaskOverdue(t, now);
      if (filterMode === 'completed') return done;
      return true;
    });
  }, [searchAndCategoryTasks, filterMode, todayIso, now]);

  // Monthly grid for Task Calendar View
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

  // In Calendar view, respect Search/Category/Filter when non-date filters are active,
  // or show tasks mapped by their deadline date across the whole month.
  const calendarTasksByDate = useMemo(() => {
    const source = filterMode === 'completed' || filterMode === 'overdue' ? filteredTasks : searchAndCategoryTasks;
    const map = new Map<string, TaskItem[]>();
    for (const t of source) {
      const list = map.get(t.dueDate) || [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return map;
  }, [filterMode, filteredTasks, searchAndCategoryTasks]);

  const selectedDateTasks = calendarTasksByDate.get(selectedCalDate) || [];

  const resetFilters = () => {
    setFilterMode('all');
    setCategoryFilter('All');
    setSearchQuery('');
  };

  const hasActiveFilters =
    filterMode !== 'all' || categoryFilter !== 'All' || searchQuery.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* Top Header & View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F8FAFC]">Task Manager</h1>
          <p className="text-xs text-[#94A3B8] mt-1 font-mono tabular-nums">
            {counts.pending} pending · {counts.completed} completed · {counts.overdue} overdue
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[#0D1B30] border border-white/10"
            role="tablist"
            aria-label="Task view mode"
          >
            {[
              { id: 'list' as const, label: 'List View', icon: List },
              { id: 'kanban' as const, label: 'Kanban Board', icon: Columns3 },
              { id: 'calendar' as const, label: 'Calendar View', icon: CalendarIcon },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={viewMode === tab.id}
                  onClick={() => setViewMode(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === tab.id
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
            onClick={() => onAddTask(viewMode === 'calendar' ? selectedCalDate : undefined)}
            className="min-h-[38px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Filters, Search, Category & Sort Controls */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Status / Deadline Filters */}
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#071426] border border-white/10">
            {[
              { id: 'all' as const, label: 'All Tasks', count: counts.all },
              { id: 'today' as const, label: 'Today', count: counts.today },
              { id: 'upcoming' as const, label: 'Upcoming', count: counts.upcoming },
              { id: 'overdue' as const, label: 'Overdue', count: counts.overdue },
              { id: 'completed' as const, label: 'Completed', count: counts.completed },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                  filterMode === f.id
                    ? 'bg-[#2563EB] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    filterMode === f.id
                      ? 'text-[#F8FAFC]/85'
                      : f.id === 'overdue' && f.count > 0
                        ? 'text-rose-300'
                        : 'text-[#94A3B8]/80'
                  }`}
                >
                  {f.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search, Category & Sort */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search tasks"
                placeholder="Search tasks or subtasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | TaskCategory)}
              className="min-h-[38px] px-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              <option value="All">All Categories</option>
              {TASK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as TaskSortMode)}
              className="min-h-[38px] px-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              <option value="dueDate">Sort: Due Date</option>
              <option value="priority">Sort: Priority</option>
              <option value="createdAt">Sort: Creation Date</option>
            </select>
          </div>
        </div>
      </div>

      {/* ---------------- VIEW 1: LIST VIEW ---------------- */}
      {viewMode === 'list' && (
        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 overflow-hidden">
          {filteredTasks.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <CheckSquare className="w-8 h-8 text-[#94A3B8]/60 mx-auto" />
              <div>
                <p className="text-sm font-medium text-[#F8FAFC]">No tasks match this view</p>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Create a new task or adjust your active filters and search query.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onAddTask()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Task</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {filteredTasks.map((task) => {
                const catStyle = getCategoryStyle(task.category);
                const priStyle = getTaskPriorityStyle(task.priority);
                const overdue = isTaskOverdue(task, now);
                const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

                return (
                  <div
                    key={task.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-label={
                          task.completed
                            ? `Mark ${task.title} incomplete`
                            : `Mark ${task.title} completed`
                        }
                        className="mt-0.5 min-w-[32px] min-h-[32px] -ml-1 flex items-center justify-center rounded-lg hover:bg-white/5 shrink-0 cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                            task.completed
                              ? 'bg-[#2563EB] border-[#2563EB] text-[#F8FAFC]'
                              : 'bg-[#071426] border-white/25 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <button
                            type="button"
                            onClick={() => onSelectTask(task)}
                            className={`text-sm font-medium text-left hover:text-[#38BDF8] transition-colors cursor-pointer truncate max-w-full ${
                              task.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                            }`}
                          >
                            {task.title}
                          </button>

                          {overdue && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-300">
                              <AlertTriangle className="w-3 h-3" />
                              Overdue
                            </span>
                          )}

                          {task.linkedActivityId && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#38BDF8]">
                              <CalendarIcon className="w-3 h-3" />
                              Scheduled
                            </span>
                          )}
                        </div>

                        {task.description && (
                          <p className="text-xs text-[#94A3B8] mt-0.5 line-clamp-1">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#94A3B8]">
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${priStyle.dotClass}`} />
                            <span className={`font-medium ${priStyle.textClass}`}>
                              {task.priority}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                            <span className={catStyle.textClass}>{task.category}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-mono tabular-nums ${
                              overdue ? 'text-rose-300' : 'text-[#94A3B8]'
                            }`}
                          >
                            Due {formatShortDate(task.dueDate)} · {formatDisplayTime(task.dueTime)}
                          </span>
                          {task.subtasks.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-[#38BDF8]">
                                {doneSubtasks}/{task.subtasks.length} subtasks
                              </span>
                            </>
                          )}
                          {task.linkedGoalId && goalTitleMap.get(task.linkedGoalId) && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-[#38BDF8] truncate max-w-[200px]">
                                <Target className="w-3 h-3 shrink-0" />
                                <span className="truncate">{goalTitleMap.get(task.linkedGoalId)}</span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <select
                        aria-label={`Change status for ${task.title}`}
                        value={task.status}
                        onChange={(e) => onChangeTaskStatus(task.id, e.target.value as TaskStatus)}
                        className="min-h-[34px] px-2.5 py-1 text-xs rounded-lg bg-[#071426] border border-white/10 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8] cursor-pointer"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => onConvertToSchedule(task)}
                        title="Convert task to scheduled activity"
                        aria-label={`Schedule ${task.title}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#38BDF8] hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <CalendarPlus className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        aria-label={`Edit ${task.title}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-red-300 hover:bg-white/5 transition-colors cursor-pointer"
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
      )}

      {/* ---------------- VIEW 2: KANBAN BOARD ---------------- */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {KANBAN_COLUMNS.map((col, colIdx) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const isDropTarget = dragOverColumn === col.id;

            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverColumn !== col.id) setDragOverColumn(col.id);
                }}
                onDragLeave={() => {
                  if (dragOverColumn === col.id) setDragOverColumn(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                  if (taskId) {
                    onChangeTaskStatus(taskId, col.id);
                  }
                  setDraggedTaskId(null);
                  setDragOverColumn(null);
                }}
                className={`rounded-2xl border p-4 space-y-3.5 min-h-[320px] transition-colors ${
                  isDropTarget
                    ? 'border-[#38BDF8] bg-[#2563EB]/10'
                    : 'border-white/10 bg-[#0D1B30]/90'
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
                        {col.title}
                      </h2>
                      <span className="font-mono text-xs tabular-nums text-[#38BDF8]">
                        {colTasks.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">{col.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddTask()}
                    aria-label={`Add task to ${col.title}`}
                    className="min-w-[32px] min-h-[32px] rounded-lg border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {colTasks.length === 0 ? (
                  <div className="py-10 px-4 text-center rounded-xl border border-dashed border-white/10">
                    <p className="text-xs text-[#94A3B8]">
                      {isDropTarget ? 'Drop task here' : `No tasks in ${col.title}`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {colTasks.map((task) => {
                      const catStyle = getCategoryStyle(task.category);
                      const priStyle = getTaskPriorityStyle(task.priority);
                      const overdue = isTaskOverdue(task, now);
                      const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedTaskId(task.id);
                            e.dataTransfer.setData('text/plain', task.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverColumn(null);
                          }}
                          className={`rounded-xl border bg-[#071426] p-3.5 space-y-2.5 transition-colors cursor-grab active:cursor-grabbing ${
                            draggedTaskId === task.id
                              ? 'border-[#38BDF8]/50 opacity-60'
                              : 'border-white/10 hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                              <span className={catStyle.textClass}>{task.category}</span>
                            </span>
                            <span className={`font-medium ${priStyle.textClass}`}>
                              {task.priority}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectTask(task)}
                            className={`block w-full text-left text-sm font-medium hover:text-[#38BDF8] transition-colors cursor-pointer ${
                              task.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                            }`}
                          >
                            {task.title}
                          </button>

                          {task.description && (
                            <p className="text-xs text-[#94A3B8] line-clamp-2">
                              {task.description}
                            </p>
                          )}

                          {task.linkedGoalId && goalTitleMap.get(task.linkedGoalId) && (
                            <p className="inline-flex items-center gap-1.5 text-[11px] text-[#38BDF8] truncate max-w-full">
                              <Target className="w-3 h-3 shrink-0" />
                              <span className="truncate">{goalTitleMap.get(task.linkedGoalId)}</span>
                            </p>
                          )}

                          {task.subtasks.length > 0 && (
                            <div className="space-y-1 pt-0.5">
                              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#94A3B8]">
                                <span>Checklist</span>
                                <span className="text-[#38BDF8]">
                                  {doneSubtasks}/{task.subtasks.length}
                                </span>
                              </div>
                              <div className="h-1 w-full rounded-full bg-[#0D1B30] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8]"
                                  style={{
                                    width: `${Math.round((doneSubtasks / task.subtasks.length) * 100)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          )}

                          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                            <span
                              className={`text-[11px] font-mono tabular-nums ${
                                overdue ? 'text-rose-300' : 'text-[#94A3B8]'
                              }`}
                            >
                              {formatShortDate(task.dueDate)} · {formatDisplayTime(task.dueTime)}
                            </span>

                            <div className="flex items-center gap-1">
                              {colIdx > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChangeTaskStatus(task.id, KANBAN_COLUMNS[colIdx - 1].id)
                                  }
                                  title={`Move to ${KANBAN_COLUMNS[colIdx - 1].title}`}
                                  aria-label={`Move ${task.title} to ${KANBAN_COLUMNS[colIdx - 1].title}`}
                                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {colIdx < KANBAN_COLUMNS.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChangeTaskStatus(task.id, KANBAN_COLUMNS[colIdx + 1].id)
                                  }
                                  title={`Move to ${KANBAN_COLUMNS[colIdx + 1].title}`}
                                  aria-label={`Move ${task.title} to ${KANBAN_COLUMNS[colIdx + 1].title}`}
                                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                                >
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onConvertToSchedule(task)}
                                title="Convert to Schedule"
                                aria-label={`Schedule ${task.title}`}
                                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#38BDF8] hover:bg-white/5 cursor-pointer"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditTask(task)}
                                aria-label={`Edit ${task.title}`}
                                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ---------------- VIEW 3: CALENDAR VIEW ---------------- */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Monthly Deadline Grid */}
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
                  onClick={() => {
                    setSelectedCalDate(todayIso);
                    const d = parseIsoDate(todayIso);
                    setMonthCursor({ year: d.getFullYear(), month: d.getMonth() });
                  }}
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
                const dayTasks = calendarTasksByDate.get(cell.iso) || [];
                const isSelected = cell.iso === selectedCalDate;
                const isToday = cell.iso === todayIso;
                const hasOverdue = dayTasks.some((t) => isTaskOverdue(t, now));

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => {
                      setSelectedCalDate(cell.iso);
                      const d = parseIsoDate(cell.iso);
                      setMonthCursor({ year: d.getFullYear(), month: d.getMonth() });
                    }}
                    className={`min-h-[70px] rounded-xl border p-2 flex flex-col items-start justify-between text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#38BDF8] bg-[#2563EB]/20'
                        : isToday
                          ? 'border-[#38BDF8]/40 bg-[#071426]'
                          : 'border-white/10 bg-[#071426]/80 hover:border-white/25'
                    } ${!cell.inMonth ? 'opacity-45' : ''}`}
                  >
                    <div className="w-full flex items-center justify-between">
                      <span
                        className={`text-xs font-mono tabular-nums font-medium ${
                          isToday ? 'text-[#38BDF8]' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {dayTasks.length > 0 && (
                        <span
                          className={`text-[10px] font-mono tabular-nums ${
                            hasOverdue ? 'text-rose-300' : 'text-[#94A3B8]'
                          }`}
                        >
                          {dayTasks.length}
                        </span>
                      )}
                    </div>

                    {dayTasks.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        {dayTasks.slice(0, 4).map((t) => (
                          <span
                            key={t.id}
                            className={`w-1.5 h-1.5 rounded-full ${
                              t.completed
                                ? 'bg-[#38BDF8]/50'
                                : getTaskPriorityStyle(t.priority).dotClass
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Deadlines Preview */}
          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1B30]/90 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  {formatShortDate(selectedCalDate)}
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5 font-mono tabular-nums">
                  {selectedDateTasks.length}{' '}
                  {selectedDateTasks.length === 1 ? 'task due' : 'tasks due'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onAddTask(selectedCalDate)}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </button>
            </div>

            {selectedDateTasks.length === 0 ? (
              <div className="p-10 text-center space-y-2.5">
                <CalendarIcon className="w-7 h-7 text-[#94A3B8]/60 mx-auto" />
                <p className="text-sm font-medium text-[#F8FAFC]">No deadlines on this date</p>
                <p className="text-xs text-[#94A3B8]">
                  Add a task with a due date of {formatShortDate(selectedCalDate)}.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {selectedDateTasks.map((task) => {
                  const catStyle = getCategoryStyle(task.category);
                  const priStyle = getTaskPriorityStyle(task.priority);
                  const overdue = isTaskOverdue(task, now);

                  return (
                    <div
                      key={task.id}
                      className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-white/[0.02]"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          aria-label={
                            task.completed
                              ? `Mark ${task.title} incomplete`
                              : `Mark ${task.title} completed`
                          }
                          className="mt-0.5 shrink-0 cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                              task.completed
                                ? 'bg-[#2563EB] border-[#2563EB] text-[#F8FAFC]'
                                : 'bg-[#071426] border-white/25 text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </span>
                        </button>

                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectTask(task)}
                            className={`text-sm font-medium text-left hover:text-[#38BDF8] transition-colors cursor-pointer ${
                              task.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                            }`}
                          >
                            {task.title}
                          </button>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94A3B8]">
                            <span className={priStyle.textClass}>{task.priority}</span>
                            <span aria-hidden="true">·</span>
                            <span className={catStyle.textClass}>{task.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{formatDisplayTime(task.dueTime)}</span>
                            {overdue && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-rose-300">Overdue</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onConvertToSchedule(task)}
                        title="Convert to Schedule"
                        aria-label={`Schedule ${task.title}`}
                        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#38BDF8] hover:bg-white/5 shrink-0 cursor-pointer"
                      >
                        <CalendarPlus className="w-4 h-4" />
                      </button>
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
