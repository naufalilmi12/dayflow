import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Flame,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import {
  HabitItem,
  PersonalGoal,
  ScheduleActivity,
  TaskItem,
} from '../../types/productivity';
import {
  getCategoryStyle,
  getGoalStatusStyle,
  getTaskPriorityStyle,
} from '../../utils/categoryTheme';
import {
  computeGoalDashboardMetrics,
  computeGoalProgress,
  computeHabitDashboardMetrics,
  computeHabitStats,
  computeLinkedTasksStats,
  findOverlappingActivities,
  formatDisplayTime,
  formatShortDate,
  formatTimeRange,
  getActivityStatus,
  isGoalOverdue,
  isTaskOverdue,
  timeToMinutes,
} from '../../utils/productivityStore';
import { GoalCategoryIcon } from './GoalCategoryIcon';

/* ---------------- TODAY'S SCHEDULE PANEL ---------------- */
export const ScheduleOverviewPanel: React.FC<{
  activities: ScheduleActivity[];
  onAdd: () => void;
  onEdit: (activity: ScheduleActivity) => void;
  onDelete: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onOpenCalendar?: () => void;
  compact?: boolean;
}> = ({
  activities,
  onAdd,
  onEdit,
  onDelete,
  onToggleComplete,
  onOpenCalendar,
  compact = false,
}) => {
  const sorted = [...activities].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
  );
  const now = new Date();

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md overflow-hidden">
      <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            Today&apos;s Schedule
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
            {sorted.length === 0
              ? 'No scheduled blocks yet'
              : `${sorted.filter((a) => a.completed).length} of ${sorted.length} blocks completed`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenCalendar && (
            <button
              type="button"
              onClick={onOpenCalendar}
              className="min-h-[38px] px-3 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Open Calendar</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAdd}
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Activity</span>
          </button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <Calendar className="w-8 h-8 text-[#94A3B8]/60 mx-auto" />
          <div>
            <p className="text-sm font-medium text-[#F8FAFC]">Your schedule is open today</p>
            <p className="text-xs text-[#94A3B8] mt-1">
              Add time blocks to organize your morning, focus hours, and evening routines.
            </p>
          </div>
          <button
            type="button"
            onClick={onAdd}
            className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add First Activity</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/10">
          {sorted.map((activity) => {
            const status = getActivityStatus(activity, now);
            const isInProgress = status === 'in_progress';
            const isCompleted = status === 'completed';
            const catStyle = getCategoryStyle(activity.category);
            const hasOverlap =
              findOverlappingActivities(
                sorted,
                activity.date,
                activity.startTime,
                activity.endTime,
                activity.id,
              ).length > 0;

            return (
              <div
                key={activity.id}
                className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isInProgress ? 'bg-[#2563EB]/[0.08]' : 'hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onToggleComplete(activity.id)}
                    aria-label={
                      isCompleted
                        ? `Mark ${activity.title} as pending`
                        : `Mark ${activity.title} as completed`
                    }
                    className="min-w-[36px] min-h-[36px] -ml-1.5 flex items-center justify-center rounded-lg hover:bg-white/5 shrink-0 cursor-pointer"
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-[#38BDF8]" />
                    ) : isInProgress ? (
                      <Clock className="w-5 h-5 text-[#2563EB]" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#94A3B8]" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span
                        className={`text-sm font-medium truncate ${
                          isCompleted ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {activity.title}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          isCompleted
                            ? 'text-[#38BDF8]'
                            : isInProgress
                              ? 'text-[#2563EB]'
                              : 'text-[#94A3B8]'
                        }`}
                      >
                        {isCompleted ? '· Completed' : isInProgress ? '· In Progress' : '· Upcoming'}
                      </span>
                      {hasOverlap && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                          <AlertTriangle className="w-3 h-3" />
                          Overlap
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94A3B8]">
                      <span className="font-mono tabular-nums text-[#F8FAFC]">
                        {formatTimeRange(activity.startTime, activity.endTime)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                        <span className={catStyle.textClass}>{activity.category}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activity.priority}</span>
                      {activity.reminderEnabled && (
                        <>
                          <span aria-hidden="true">·</span>
                          <Bell className="w-3 h-3 text-[#38BDF8]" aria-label="Reminder enabled" />
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  {!compact && (
                    <button
                      type="button"
                      onClick={() => onToggleComplete(activity.id)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      {isCompleted ? 'Undo' : 'Complete'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEdit(activity)}
                    aria-label={`Edit ${activity.title}`}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(activity.id)}
                    aria-label={`Delete ${activity.title}`}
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
  );
};

/* ---------------- TASK OVERVIEW PANEL ---------------- */
export const TaskOverviewPanel: React.FC<{
  tasks: TaskItem[];
  onToggleTask: (id: string) => void;
  onAddTask: () => void;
  onViewAllTasks: () => void;
  onSelectTask?: (task: TaskItem) => void;
  onConvertToSchedule?: (task: TaskItem) => void;
}> = ({
  tasks,
  onToggleTask,
  onAddTask,
  onViewAllTasks,
  onSelectTask,
  onConvertToSchedule,
}) => {
  const now = new Date();
  const sortedTasks = [...tasks].sort((a, b) => {
    const aDone = a.completed || a.status === 'completed';
    const bDone = b.completed || b.status === 'completed';
    if (aDone !== bDone) return aDone ? 1 : -1;
    if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    return getTaskPriorityStyle(b.priority).weight - getTaskPriorityStyle(a.priority).weight;
  });
  const previewTasks = sortedTasks.slice(0, 4);
  const completedCount = tasks.filter((t) => t.completed || t.status === 'completed').length;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            Task Overview
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
            {completedCount} of {tasks.length} completed
          </p>
        </div>

        <button
          type="button"
          onClick={onViewAllTasks}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1.5"
        >
          <span>View All Tasks</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {previewTasks.length === 0 ? (
        <div className="p-8 text-center space-y-3 my-auto">
          <p className="text-sm font-medium text-[#F8FAFC]">No tasks queued yet</p>
          <p className="text-xs text-[#94A3B8]">
            Capture action items with deadlines, priorities, and checklists.
          </p>
          <button
            type="button"
            onClick={onAddTask}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/10">
          {previewTasks.map((task) => {
            const priStyle = getTaskPriorityStyle(task.priority);
            const catStyle = getCategoryStyle(task.category);
            const overdue = isTaskOverdue(task, now);
            const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

            return (
              <div
                key={task.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors min-h-[58px]"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={
                      task.completed
                        ? `Mark ${task.title} incomplete`
                        : `Mark ${task.title} completed`
                    }
                    className="mt-0.5 min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md cursor-pointer shrink-0"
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

                  <button
                    type="button"
                    onClick={() => (onSelectTask ? onSelectTask(task) : onToggleTask(task.id))}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p
                      className={`text-sm font-medium truncate hover:text-[#38BDF8] transition-colors ${
                        task.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className={`font-medium ${priStyle.textClass}`}>
                        {task.priority}
                      </span>
                      <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${catStyle.dotClass}`} />
                        <span className={catStyle.textClass}>{task.category}</span>
                      </span>
                      <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                      <span
                        className={`font-mono tabular-nums ${
                          overdue ? 'text-rose-300' : 'text-[#94A3B8]'
                        }`}
                      >
                        {formatShortDate(task.dueDate)} {formatDisplayTime(task.dueTime)}
                      </span>
                      {task.subtasks.length > 0 && (
                        <>
                          <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[#38BDF8]">
                            {doneSubtasks}/{task.subtasks.length}
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                </div>

                {onConvertToSchedule && (
                  <button
                    type="button"
                    onClick={() => onConvertToSchedule(task)}
                    title="Convert to Schedule"
                    aria-label={`Schedule ${task.title}`}
                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#38BDF8] hover:bg-white/5 transition-colors shrink-0 cursor-pointer"
                  >
                    <CalendarPlus className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ---------------- HABIT OVERVIEW PANEL ---------------- */
export const HabitOverviewPanel: React.FC<{
  habits: HabitItem[];
  onToggleHabitToday: (id: string) => void;
  onAddHabit: () => void;
  onViewHabits: () => void;
}> = ({ habits, onToggleHabitToday, onAddHabit, onViewHabits }) => {
  const now = new Date();
  const metrics = computeHabitDashboardMetrics(habits, now);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            Daily Habits
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5 font-mono tabular-nums">
            {metrics.completedToday} done · {metrics.remainingToday} remaining ·{' '}
            {metrics.overallCompletionPct}% rate
          </p>
        </div>

        <button
          type="button"
          onClick={onViewHabits}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1.5"
        >
          <span>Manage Habits</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {habits.length > 0 && (
        <div className="grid grid-cols-3 divide-x divide-white/10 border-b border-white/10 bg-[#071426]/60 text-center">
          <div className="py-2.5 px-2">
            <p className="text-[10px] text-[#94A3B8]">Active</p>
            <p className="font-mono text-xs font-semibold tabular-nums text-[#F8FAFC]">
              {metrics.totalActive}
            </p>
          </div>
          <div className="py-2.5 px-2">
            <p className="text-[10px] text-[#94A3B8]">Current Streak</p>
            <p className="font-mono text-xs font-semibold tabular-nums text-[#38BDF8]">
              {metrics.currentStreak}d
            </p>
          </div>
          <div className="py-2.5 px-2">
            <p className="text-[10px] text-[#94A3B8]">Best Streak</p>
            <p className="font-mono text-xs font-semibold tabular-nums text-[#F8FAFC]">
              {metrics.bestStreak}d
            </p>
          </div>
        </div>
      )}

      {habits.length === 0 ? (
        <div className="p-8 text-center space-y-3 my-auto">
          <p className="text-sm font-medium text-[#F8FAFC]">No daily habits tracked</p>
          <p className="text-xs text-[#94A3B8]">
            Create a habit to build consistent weekly streaks.
          </p>
          <button
            type="button"
            onClick={onAddHabit}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Habit</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/10">
          {habits.map((habit) => {
            const stats = computeHabitStats(habit, now);
            const catStyle = getCategoryStyle(habit.category);

            return (
              <div key={habit.id} className="px-5 py-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleHabitToday(habit.id)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer min-h-[36px]"
                  >
                    {stats.completedToday ? (
                      <CheckCircle2 className="w-5 h-5 text-[#38BDF8] shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#94A3B8] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          stats.completedToday ? 'text-[#38BDF8]' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {habit.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94A3B8]">
                        <span className="inline-flex items-center gap-1">
                          <span className={`w-1.5 h-1.5 rounded-full ${catStyle.dotClass}`} />
                          <span className={catStyle.textClass}>{habit.category}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {stats.completedToday
                            ? 'Completed today'
                            : stats.scheduledToday
                              ? 'Pending today'
                              : 'Rest day'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{stats.completionRate}%</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 text-xs font-mono tabular-nums text-[#38BDF8] shrink-0">
                    <Flame className="w-3.5 h-3.5" />
                    <span>{stats.currentStreak}d</span>
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#071426] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] transition-all duration-300"
                    style={{ width: `${stats.completionRate}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ---------------- PERSONAL GOALS PANEL ---------------- */
export const PersonalGoalsPanel: React.FC<{
  goals: PersonalGoal[];
  tasks?: TaskItem[];
  onAddGoal: () => void;
  onSelectGoal: (goal: PersonalGoal) => void;
  onViewAllGoals?: () => void;
}> = ({ goals, tasks = [], onAddGoal, onSelectGoal, onViewAllGoals }) => {
  const now = new Date();
  const metrics = computeGoalDashboardMetrics(goals, now);

  const previewGoals = [...goals]
    .sort((a, b) => {
      const aDone = a.status === 'Completed';
      const bDone = b.status === 'Completed';
      if (aDone !== bDone) return aDone ? 1 : -1;
      return a.targetDate.localeCompare(b.targetDate);
    })
    .slice(0, 3);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            Personal Goals
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5 font-mono tabular-nums">
            {goals.length === 0
              ? 'Long-term milestones & target dates'
              : `${metrics.activeGoals} active · ${metrics.completedGoals} completed · ${metrics.overallProgress}% avg`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onViewAllGoals && (
            <button
              type="button"
              onClick={onViewAllGoals}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer py-1.5"
            >
              <span>Manage Goals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onAddGoal}
            aria-label="Add personal goal"
            className="min-h-[34px] px-2.5 py-1.5 rounded-xl border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add</span>
          </button>
        </div>
      </div>

      {previewGoals.length === 0 ? (
        <div className="py-6 text-center space-y-2">
          <Target className="w-7 h-7 text-[#94A3B8]/60 mx-auto" />
          <p className="text-sm font-medium text-[#F8FAFC]">No active personal goals</p>
          <p className="text-xs text-[#94A3B8]">
            Set a measurable target date and milestone checklist to track your progress.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {previewGoals.map((goal) => {
            const progress = computeGoalProgress(goal);
            const overdue = isGoalOverdue(goal, now);
            const statusStyle = getGoalStatusStyle(goal.status);
            const doneMilestones = goal.milestones.filter((m) => m.completed).length;
            const linkedStats = computeLinkedTasksStats(tasks, goal.id);

            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => onSelectGoal(goal)}
                className="w-full text-left rounded-xl bg-[#071426] border border-white/10 hover:border-[#38BDF8]/35 p-4 space-y-2.5 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <GoalCategoryIcon category={goal.category} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F8FAFC] truncate">{goal.title}</p>
                      <div className="text-xs text-[#94A3B8] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className={statusStyle.textClass}>{goal.status}</span>
                        {overdue && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-rose-300 font-medium">Overdue</span>
                          </>
                        )}
                        {goal.milestones.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {doneMilestones}/{goal.milestones.length} steps
                            </span>
                          </>
                        )}
                        {linkedStats.total > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-[#38BDF8]">
                              {linkedStats.completed}/{linkedStats.total} tasks
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#38BDF8] shrink-0">
                    {progress}%
                  </span>
                </div>

                <div className="h-2 w-full rounded-full bg-[#0D1B30] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
