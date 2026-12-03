import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, Bell, Check, CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import {
  ActivityCategory,
  ActivityPriority,
  DailyReviewEntry,
  GoalCategory,
  GoalMilestone,
  GoalPriority,
  GoalStatus,
  HabitCategory,
  HabitFrequency,
  HabitItem,
  JournalMood,
  PersonalGoal,
  ReminderTiming,
  ScheduleActivity,
  SubtaskItem,
  TaskCategory,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '../../types/productivity';
import {
  ACTIVITY_CATEGORIES,
  getCategoryStyle,
  getJournalMoodStyle,
  GOAL_CATEGORIES,
  GOAL_PRIORITIES,
  GOAL_STATUSES,
  HABIT_CATEGORIES,
  HABIT_FREQUENCIES,
  JOURNAL_MOODS,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
} from '../../utils/categoryTheme';
import {
  addDaysIso,
  computeGoalProgress,
  createUuid,
  findOverlappingActivities,
  getTodayIsoDate,
  timeToMinutes,
} from '../../utils/productivityStore';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({ title, subtitle, onClose, children }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0D1B30] p-6 space-y-5 shadow-2xl shadow-black/50 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">{title}</h3>
            {subtitle && <p className="text-xs text-[#94A3B8] mt-1">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

/* ---------------- 1. SCHEDULE ACTIVITY MODAL ---------------- */
export const ScheduleActivityModal: React.FC<{
  initial?: ScheduleActivity | null;
  defaultDate?: string;
  defaultStartTime?: string;
  defaultEndTime?: string;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultCategory?: ActivityCategory;
  defaultPriority?: ActivityPriority;
  existingActivities: ScheduleActivity[];
  onClose: () => void;
  onSave: (payload: Omit<ScheduleActivity, 'id'>, existingId?: string) => void;
}> = ({
  initial,
  defaultDate,
  defaultStartTime,
  defaultEndTime,
  defaultTitle,
  defaultDescription,
  defaultCategory,
  defaultPriority,
  existingActivities,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(initial?.title || defaultTitle || '');
  const [description, setDescription] = useState(initial?.description || defaultDescription || '');
  const [date, setDate] = useState(initial?.date || defaultDate || getTodayIsoDate());
  const [startTime, setStartTime] = useState(initial?.startTime || defaultStartTime || '09:00');
  const [endTime, setEndTime] = useState(initial?.endTime || defaultEndTime || '10:00');
  const [category, setCategory] = useState<ActivityCategory>(
    initial?.category || defaultCategory || 'Work',
  );
  const [priority, setPriority] = useState<ActivityPriority>(
    initial?.priority || defaultPriority || 'Medium',
  );
  const [completed, setCompleted] = useState(initial?.completed ?? false);
  const [reminderEnabled, setReminderEnabled] = useState(initial?.reminderEnabled ?? false);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState<ReminderTiming>(
    initial?.reminderMinutesBefore ?? 15,
  );
  const [error, setError] = useState('');

  const overlappingActivities = useMemo(
    () => findOverlappingActivities(existingActivities, date, startTime, endTime, initial?.id),
    [existingActivities, date, startTime, endTime, initial?.id],
  );

  const catStyle = getCategoryStyle(category);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('Enter an activity title (at least 2 characters).');
      return;
    }
    if (!date) {
      setError('Select a valid date for this activity.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError('End time must be strictly after start time.');
      return;
    }
    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        date,
        startTime,
        endTime,
        category,
        priority,
        completed,
        reminderEnabled,
        reminderMinutesBefore,
      },
      initial?.id,
    );
    onClose();
  };

  return (
    <ModalShell
      title={initial ? 'Edit Schedule Activity' : 'Add Schedule Activity'}
      subtitle="Configure date, time block, category, priority, and reminder."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {overlappingActivities.length > 0 && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <div>
              <p className="font-medium">Overlapping schedule detected</p>
              <p className="mt-0.5 text-amber-200/85">
                Conflicts with {overlappingActivities[0].title} ({overlappingActivities[0].startTime} –{' '}
                {overlappingActivities[0].endTime})
                {overlappingActivities.length > 1
                  ? ` and ${overlappingActivities.length - 1} more`
                  : ''}
                . You can adjust the time below or keep both.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="sched-title" className="block text-xs font-medium text-[#F8FAFC]">
            Activity title
          </label>
          <input
            id="sched-title"
            type="text"
            placeholder="e.g., Focused TypeScript Sprint"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="sched-desc" className="block text-xs font-medium text-[#F8FAFC]">
            Description
          </label>
          <textarea
            id="sched-desc"
            rows={2}
            placeholder="Optional notes, agenda, or focus outcome..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="sched-date" className="block text-xs font-medium text-[#F8FAFC]">
              Date
            </label>
            <input
              id="sched-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (error) setError('');
              }}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="sched-start" className="block text-xs font-medium text-[#F8FAFC]">
              Start time
            </label>
            <input
              id="sched-start"
              type="time"
              value={startTime}
              onChange={(e) => {
                setStartTime(e.target.value);
                if (error) setError('');
              }}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="sched-end" className="block text-xs font-medium text-[#F8FAFC]">
              End time
            </label>
            <input
              id="sched-end"
              type="time"
              value={endTime}
              onChange={(e) => {
                setEndTime(e.target.value);
                if (error) setError('');
              }}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="sched-cat" className="block text-xs font-medium text-[#F8FAFC]">
                Category
              </label>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                <span>{category}</span>
              </span>
            </div>
            <select
              id="sched-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ActivityCategory)}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              {ACTIVITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#F8FAFC]">Priority</span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#071426] border border-white/15 min-h-[42px]">
              {(['High', 'Medium', 'Low'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    priority === p
                      ? 'bg-[#2563EB] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Reminder Configuration */}
        <div className="rounded-xl bg-[#071426] border border-white/10 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="rounded border-white/25 bg-[#0D1B30]"
              />
              <Bell className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Enable activity reminder</span>
            </label>

            {reminderEnabled && (
              <select
                aria-label="Reminder timing"
                value={reminderMinutesBefore}
                onChange={(e) => setReminderMinutesBefore(Number(e.target.value) as ReminderTiming)}
                className="px-2.5 py-1.5 text-xs rounded-lg bg-[#0D1B30] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              >
                <option value={5}>5 min before</option>
                <option value={10}>10 min before</option>
                <option value={15}>15 min before</option>
                <option value={30}>30 min before</option>
                <option value={60}>1 hour before</option>
              </select>
            )}
          </div>
        </div>

        {initial && (
          <label className="flex items-center gap-2.5 text-xs text-[#94A3B8] cursor-pointer">
            <input
              type="checkbox"
              checked={completed}
              onChange={(e) => setCompleted(e.target.checked)}
              className="rounded border-white/25 bg-[#071426]"
            />
            <span>Mark activity as completed</span>
          </label>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] px-5 py-2 text-xs font-medium rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] cursor-pointer"
          >
            {initial ? 'Save Changes' : 'Add Activity'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 2. TASK MODAL ---------------- */
export const TaskModal: React.FC<{
  initial?: TaskItem | null;
  defaultDueDate?: string;
  goals?: PersonalGoal[];
  onClose: () => void;
  onSave: (payload: Omit<TaskItem, 'id'>, existingId?: string) => void;
}> = ({ initial, defaultDueDate, goals = [], onClose, onSave }) => {
  const [title, setTitle] = useState(initial?.title || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [dueDate, setDueDate] = useState(initial?.dueDate || defaultDueDate || getTodayIsoDate());
  const [dueTime, setDueTime] = useState(initial?.dueTime || '17:00');
  const [priority, setPriority] = useState<TaskPriority>(initial?.priority || 'Medium');
  const [category, setCategory] = useState<TaskCategory>(initial?.category || 'Personal');
  const [status, setStatus] = useState<TaskStatus>(initial?.status || 'todo');
  const [linkedGoalId, setLinkedGoalId] = useState<string>(initial?.linkedGoalId || '');
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>(initial?.subtasks || []);
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [error, setError] = useState('');

  const catStyle = getCategoryStyle(category);

  const handleAddSubtask = () => {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: createUuid(), title: trimmed, completed: false },
    ]);
    setSubtaskDraft('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('Enter a task title (at least 2 characters).');
      return;
    }
    if (!dueDate) {
      setError('Select a due date for this task.');
      return;
    }
    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        notes: notes.trim(),
        dueDate,
        dueTime,
        priority,
        category,
        status,
        completed: status === 'completed',
        subtasks,
        createdAt: initial?.createdAt || new Date().toISOString(),
        linkedActivityId: initial?.linkedActivityId,
        linkedGoalId: linkedGoalId || undefined,
      },
      initial?.id,
    );
    onClose();
  };

  return (
    <ModalShell
      title={initial ? 'Edit Task' : 'Add Task'}
      subtitle="Set deadline, priority, category, checklist subtasks, and notes."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="task-title" className="block text-xs font-medium text-[#F8FAFC]">
            Task title
          </label>
          <input
            id="task-title"
            type="text"
            placeholder="e.g., Prepare sprint review outline"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="task-desc" className="block text-xs font-medium text-[#F8FAFC]">
            Description
          </label>
          <textarea
            id="task-desc"
            rows={2}
            placeholder="Context, deliverables, or acceptance criteria..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="task-due-date" className="block text-xs font-medium text-[#F8FAFC]">
              Due date
            </label>
            <input
              id="task-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (error) setError('');
              }}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-due-time" className="block text-xs font-medium text-[#F8FAFC]">
              Due time
            </label>
            <input
              id="task-due-time"
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[#F8FAFC]">Priority</span>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#071426] border border-white/15">
            {TASK_PRIORITIES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  priority === p
                    ? 'bg-[#2563EB] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="task-cat" className="block text-xs font-medium text-[#F8FAFC]">
                Category
              </label>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                <span>{category}</span>
              </span>
            </div>
            <select
              id="task-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-status" className="block text-xs font-medium text-[#F8FAFC]">
              Status
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        {goals.length > 0 && (
          <div className="space-y-1.5">
            <label htmlFor="task-goal-link" className="block text-xs font-medium text-[#F8FAFC]">
              Linked personal goal <span className="text-[#94A3B8]">(optional)</span>
            </label>
            <select
              id="task-goal-link"
              value={linkedGoalId}
              onChange={(e) => setLinkedGoalId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              <option value="">No linked goal</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({g.status})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Subtasks Checklist */}
        <div className="space-y-2 rounded-xl bg-[#071426] border border-white/10 p-3.5">
          <span className="block text-xs font-medium text-[#F8FAFC]">Subtasks / Checklist</span>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add a subtask step..."
              value={subtaskDraft}
              onChange={(e) => setSubtaskDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubtask();
                }
              }}
              className="flex-1 min-h-[36px] px-3 py-1.5 text-xs rounded-lg bg-[#0D1B30] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
            <button
              type="button"
              onClick={handleAddSubtask}
              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          {subtasks.length > 0 && (
            <div className="space-y-1.5 pt-1 max-h-32 overflow-y-auto">
              {subtasks.map((st) => (
                <div key={st.id} className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks((prev) =>
                        prev.map((item) =>
                          item.id === st.id ? { ...item, completed: !item.completed } : item,
                        ),
                      )
                    }
                    className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        st.completed
                          ? 'bg-[#2563EB] border-[#2563EB] text-[#F8FAFC]'
                          : 'border-white/25 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                    <span className={`truncate ${st.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'}`}>
                      {st.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubtasks((prev) => prev.filter((item) => item.id !== st.id))}
                    aria-label="Remove subtask"
                    className="text-[#94A3B8] hover:text-red-300 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="task-notes" className="block text-xs font-medium text-[#F8FAFC]">
            Notes
          </label>
          <textarea
            id="task-notes"
            rows={2}
            placeholder="Additional links, reminders, or scratch notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] px-5 py-2 text-xs font-medium rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] cursor-pointer"
          >
            {initial ? 'Save Task' : 'Add Task'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 3. HABIT MODAL ---------------- */
export interface HabitFormPayload {
  name: string;
  description: string;
  category: HabitCategory;
  frequency: HabitFrequency;
  scheduledDays: number[];
  targetDaysPerWeek: number;
  reminderTime: string;
  notes: string;
}

const WEEKDAY_PILLS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const HabitModal: React.FC<{
  initial?: HabitItem | null;
  preset?: Partial<HabitFormPayload> | null;
  onClose: () => void;
  onSave: (payload: HabitFormPayload, existingId?: string) => void;
}> = ({ initial, preset, onClose, onSave }) => {
  const [name, setName] = useState(initial?.name || preset?.name || '');
  const [description, setDescription] = useState(
    initial?.description || preset?.description || '',
  );
  const [category, setCategory] = useState<HabitCategory>(
    initial?.category || preset?.category || 'Personal',
  );
  const [frequency, setFrequency] = useState<HabitFrequency>(
    initial?.frequency || preset?.frequency || 'Daily',
  );
  const [scheduledDays, setScheduledDays] = useState<number[]>(
    initial?.scheduledDays || preset?.scheduledDays || [0, 1, 2, 3, 4, 5, 6],
  );
  const [target, setTarget] = useState<number>(
    initial?.targetDaysPerWeek ?? preset?.targetDaysPerWeek ?? 5,
  );
  const [reminderTime, setReminderTime] = useState<string>(
    initial?.reminderTime || preset?.reminderTime || '',
  );
  const [notes, setNotes] = useState<string>(initial?.notes || preset?.notes || '');
  const [error, setError] = useState('');

  const catStyle = getCategoryStyle(category);

  const toggleDay = (idx: number) => {
    setScheduledDays((prev) => {
      const next = prev.includes(idx)
        ? prev.filter((d) => d !== idx)
        : [...prev, idx].sort((a, b) => a - b);
      if (next.length > 0) {
        setTarget(next.length);
      }
      return next;
    });
    if (error) setError('');
  };

  const handleFrequencyChange = (nextFreq: HabitFrequency) => {
    setFrequency(nextFreq);
    if (nextFreq === 'Daily') {
      setScheduledDays([0, 1, 2, 3, 4, 5, 6]);
      setTarget(7);
    } else if (nextFreq === 'Specific Days') {
      const activeDays =
        scheduledDays.length > 0 && scheduledDays.length < 7 ? scheduledDays : [0, 2, 4];
      setScheduledDays(activeDays);
      setTarget(activeDays.length);
    } else {
      setScheduledDays([0, 1, 2, 3, 4, 5, 6]);
      setTarget((prev) => Math.max(1, Math.min(7, prev === 7 ? 5 : prev)));
    }
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Enter a habit name (at least 2 characters).');
      return;
    }
    if (frequency === 'Specific Days' && scheduledDays.length === 0) {
      setError('Select at least one scheduled day of the week.');
      return;
    }

    const finalDays =
      frequency === 'Specific Days' ? [...scheduledDays].sort((a, b) => a - b) : [0, 1, 2, 3, 4, 5, 6];
    const finalTarget =
      frequency === 'Daily'
        ? 7
        : frequency === 'Specific Days'
          ? Math.max(1, Math.min(finalDays.length, target))
          : Math.max(1, Math.min(7, target));

    onSave(
      {
        name: trimmedName,
        description: description.trim(),
        category,
        frequency,
        scheduledDays: finalDays,
        targetDaysPerWeek: finalTarget,
        reminderTime: reminderTime.trim(),
        notes: notes.trim(),
      },
      initial?.id,
    );
    onClose();
  };

  return (
    <ModalShell
      title={initial ? 'Edit Habit' : 'Add Habit'}
      subtitle="Define category, schedule frequency, weekly target, and reminder preference."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="habit-name" className="block text-xs font-medium text-[#F8FAFC]">
            Habit name
          </label>
          <input
            id="habit-name"
            type="text"
            placeholder="e.g., Study Programming"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="habit-desc" className="block text-xs font-medium text-[#F8FAFC]">
            Description
          </label>
          <textarea
            id="habit-desc"
            rows={2}
            placeholder="What does completing this habit look like?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="habit-category" className="block text-xs font-medium text-[#F8FAFC]">
                Category
              </label>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                <span>{category}</span>
              </span>
            </div>
            <select
              id="habit-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as HabitCategory)}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              {HABIT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="habit-reminder" className="block text-xs font-medium text-[#F8FAFC]">
                Reminder preference
              </label>
              {reminderTime && (
                <button
                  type="button"
                  onClick={() => setReminderTime('')}
                  className="text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <input
              id="habit-reminder"
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#F8FAFC]">Frequency</span>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#071426] border border-white/15">
            {HABIT_FREQUENCIES.map((freq) => (
              <button
                key={freq}
                type="button"
                onClick={() => handleFrequencyChange(freq)}
                className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  frequency === freq
                    ? 'bg-[#2563EB] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {freq}
              </button>
            ))}
          </div>
        </div>

        {frequency === 'Specific Days' && (
          <div className="space-y-2 rounded-xl bg-[#071426] border border-white/10 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#F8FAFC]">Scheduled days</span>
              <span className="font-mono tabular-nums text-[#38BDF8]">
                {scheduledDays.length} {scheduledDays.length === 1 ? 'day' : 'days'} selected
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAY_PILLS.map((label, idx) => {
                const selected = scheduledDays.includes(idx);
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleDay(idx)}
                    className={`min-h-[38px] rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#2563EB]/25 border-[#38BDF8] text-[#F8FAFC]'
                        : 'bg-[#0D1B30] border-white/10 text-[#94A3B8] hover:border-white/25'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {frequency !== 'Daily' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="habit-target" className="text-xs font-medium text-[#F8FAFC]">
                Weekly target
              </label>
              <span className="text-xs font-mono tabular-nums text-[#38BDF8]">
                {Math.min(
                  target,
                  frequency === 'Specific Days' ? Math.max(1, scheduledDays.length) : 7,
                )}{' '}
                days / week
              </span>
            </div>
            <input
              id="habit-target"
              type="range"
              min={1}
              max={frequency === 'Specific Days' ? Math.max(1, scheduledDays.length) : 7}
              value={Math.min(
                target,
                frequency === 'Specific Days' ? Math.max(1, scheduledDays.length) : 7,
              )}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="w-full accent-[#2563EB] cursor-pointer"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="habit-notes" className="block text-xs font-medium text-[#F8FAFC]">
            Short notes
          </label>
          <textarea
            id="habit-notes"
            rows={2}
            placeholder="Triggers, cues, or helpful reminders..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] px-5 py-2 text-xs font-medium rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] cursor-pointer"
          >
            {initial ? 'Save Habit' : 'Add Habit'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 4. PERSONAL GOAL MODAL ---------------- */
export type GoalFormPayload = Omit<PersonalGoal, 'id' | 'activityLog' | 'createdAt'>;

export const GoalModal: React.FC<{
  initial?: PersonalGoal | null;
  onClose: () => void;
  onSave: (payload: GoalFormPayload, existingId?: string) => void;
}> = ({ initial, onClose, onSave }) => {
  const todayIso = getTodayIsoDate();
  const [title, setTitle] = useState(initial?.title || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [category, setCategory] = useState<GoalCategory>(
    initial?.category || 'Personal Development',
  );
  const [priority, setPriority] = useState<GoalPriority>(initial?.priority || 'Medium');
  const [status, setStatus] = useState<GoalStatus>(initial?.status || 'Not Started');
  const [startDate, setStartDate] = useState(initial?.startDate || todayIso);
  const [targetDate, setTargetDate] = useState(
    initial?.targetDate || addDaysIso(todayIso, 30),
  );
  const [manualProgress, setManualProgress] = useState(initial?.progress ?? 0);
  const [milestones, setMilestones] = useState<GoalMilestone[]>(initial?.milestones || []);
  const [msTitle, setMsTitle] = useState('');
  const [msTargetDate, setMsTargetDate] = useState('');
  const [msNotes, setMsNotes] = useState('');
  const [msError, setMsError] = useState('');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [error, setError] = useState('');

  const catStyle = getCategoryStyle(category);

  const computedProgress = useMemo(
    () => computeGoalProgress({ milestones, progress: manualProgress }),
    [milestones, manualProgress],
  );

  const handleAddMilestone = () => {
    const trimmed = msTitle.trim();
    if (trimmed.length < 2) {
      setMsError('Milestone title must be at least 2 characters.');
      return;
    }
    const isDuplicate = milestones.some(
      (m) => m.title.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (isDuplicate) {
      setMsError('A milestone with this title already exists.');
      return;
    }

    const nextMilestones: GoalMilestone[] = [
      ...milestones,
      {
        id: createUuid(),
        title: trimmed,
        completed: false,
        notes: msNotes.trim(),
        targetDate: msTargetDate,
      },
    ];
    setMilestones(nextMilestones);
    if (status === 'Completed') {
      setStatus('In Progress');
    }
    setMsTitle('');
    setMsTargetDate('');
    setMsNotes('');
    setMsError('');
  };

  const handleToggleMilestone = (msId: string) => {
    const nextMilestones = milestones.map((m) =>
      m.id === msId ? { ...m, completed: !m.completed } : m,
    );
    setMilestones(nextMilestones);
    const doneCount = nextMilestones.filter((m) => m.completed).length;
    if (nextMilestones.length > 0) {
      if (doneCount === nextMilestones.length) {
        setStatus('Completed');
      } else if (status === 'Completed') {
        setStatus('In Progress');
      } else if (status === 'Not Started' && doneCount > 0) {
        setStatus('In Progress');
      }
    }
  };

  const handleDeleteMilestone = (msId: string) => {
    const nextMilestones = milestones.filter((m) => m.id !== msId);
    setMilestones(nextMilestones);
    if (nextMilestones.length > 0) {
      const doneCount = nextMilestones.filter((m) => m.completed).length;
      if (doneCount === nextMilestones.length) {
        setStatus('Completed');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('Enter a goal title (at least 2 characters).');
      return;
    }
    if (!startDate || !targetDate) {
      setError('Select both a start date and a target completion date.');
      return;
    }
    if (targetDate < startDate) {
      setError('Target completion date must be on or after the start date.');
      return;
    }

    let finalStatus = status;
    let finalProgress = computedProgress;
    if (milestones.length > 0) {
      const doneCount = milestones.filter((m) => m.completed).length;
      finalProgress = Math.round((doneCount / milestones.length) * 100);
      if (doneCount === milestones.length) {
        finalStatus = 'Completed';
      } else if (finalStatus === 'Completed') {
        finalStatus = 'In Progress';
      }
    } else if (finalStatus === 'Completed') {
      finalProgress = 100;
    }

    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        category,
        startDate,
        targetDate,
        priority,
        status: finalStatus,
        progress: finalProgress,
        milestones,
        notes: notes.trim(),
      },
      initial?.id,
    );
    onClose();
  };

  return (
    <ModalShell
      title={initial ? 'Edit Personal Goal' : 'Create Personal Goal'}
      subtitle="Define timeline, priority, actionable milestones, and progress notes."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="goal-title" className="block text-xs font-medium text-[#F8FAFC]">
            Goal title
          </label>
          <input
            id="goal-title"
            type="text"
            placeholder="e.g., Become a Professional Web Developer"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="goal-desc" className="block text-xs font-medium text-[#F8FAFC]">
            Description
          </label>
          <textarea
            id="goal-desc"
            rows={2}
            placeholder="Why this goal matters and what success looks like..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="goal-cat" className="block text-xs font-medium text-[#F8FAFC]">
                Category
              </label>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                <span className="truncate max-w-[110px]">{category}</span>
              </span>
            </div>
            <select
              id="goal-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as GoalCategory)}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              {GOAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="goal-status" className="block text-xs font-medium text-[#F8FAFC]">
              Status
            </label>
            <select
              id="goal-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as GoalStatus)}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              {GOAL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-[#F8FAFC]">Priority</span>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#071426] border border-white/15">
            {GOAL_PRIORITIES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  priority === p
                    ? 'bg-[#2563EB] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="goal-start-date" className="block text-xs font-medium text-[#F8FAFC]">
              Start date
            </label>
            <input
              id="goal-start-date"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (error) setError('');
              }}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="goal-target-date" className="block text-xs font-medium text-[#F8FAFC]">
              Target completion
            </label>
            <input
              id="goal-target-date"
              type="date"
              value={targetDate}
              onChange={(e) => {
                setTargetDate(e.target.value);
                if (error) setError('');
              }}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>

        {/* Milestones & Action Steps */}
        <div className="space-y-2.5 rounded-xl bg-[#071426] border border-white/10 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#F8FAFC]">Milestones &amp; Action Steps</span>
            <span className="text-xs font-mono tabular-nums text-[#38BDF8]">
              {milestones.length > 0
                ? `${milestones.filter((m) => m.completed).length}/${milestones.length} (${computedProgress}%)`
                : 'Auto-calculates progress'}
            </span>
          </div>

          {msError && (
            <p className="text-[11px] text-rose-300">{msError}</p>
          )}

          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add milestone step..."
                value={msTitle}
                onChange={(e) => {
                  setMsTitle(e.target.value);
                  if (msError) setMsError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMilestone();
                  }
                }}
                className="flex-1 min-h-[36px] px-3 py-1.5 text-xs rounded-lg bg-[#0D1B30] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              />
              <button
                type="button"
                onClick={handleAddMilestone}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="date"
                aria-label="Milestone target date"
                value={msTargetDate}
                onChange={(e) => setMsTargetDate(e.target.value)}
                className="min-h-[34px] px-2.5 py-1 text-[11px] font-mono tabular-nums rounded-lg bg-[#0D1B30] border border-white/10 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              />
              <input
                type="text"
                aria-label="Milestone note"
                placeholder="Optional milestone note..."
                value={msNotes}
                onChange={(e) => setMsNotes(e.target.value)}
                className="min-h-[34px] px-2.5 py-1 text-[11px] rounded-lg bg-[#0D1B30] border border-white/10 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
          </div>

          {milestones.length > 0 && (
            <div className="space-y-1.5 pt-1 max-h-40 overflow-y-auto">
              {milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="flex items-start justify-between gap-2 rounded-lg bg-[#0D1B30]/70 px-2.5 py-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleMilestone(ms.id)}
                    className="flex items-start gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        ms.completed
                          ? 'bg-[#2563EB] border-[#2563EB] text-[#F8FAFC]'
                          : 'border-white/25 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                    <div className="min-w-0">
                      <span
                        className={`block truncate ${
                          ms.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {ms.title}
                      </span>
                      {(ms.targetDate || ms.notes) && (
                        <span className="block text-[10px] text-[#94A3B8] truncate">
                          {ms.targetDate ? `Target ${ms.targetDate}` : ''}
                          {ms.targetDate && ms.notes ? ' · ' : ''}
                          {ms.notes}
                        </span>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMilestone(ms.id)}
                    aria-label={`Remove milestone ${ms.title}`}
                    className="text-[#94A3B8] hover:text-red-300 p-1 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {milestones.length === 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="goal-progress" className="text-xs font-medium text-[#F8FAFC]">
                Manual progress
              </label>
              <span className="text-xs font-mono tabular-nums text-[#38BDF8]">
                {manualProgress}%
              </span>
            </div>
            <input
              id="goal-progress"
              type="range"
              min={0}
              max={100}
              value={manualProgress}
              onChange={(e) => setManualProgress(Number(e.target.value))}
              className="w-full accent-[#2563EB] cursor-pointer"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="goal-notes" className="block text-xs font-medium text-[#F8FAFC]">
            Development notes
          </label>
          <textarea
            id="goal-notes"
            rows={2}
            placeholder="Key resources, habits, or reflections supporting this goal..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[40px] px-5 py-2 text-xs font-medium rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] cursor-pointer"
          >
            {initial ? 'Save Goal' : 'Create Goal'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------------- 5. DAILY REVIEW MODAL ---------------- */
export const DailyReviewModal: React.FC<{
  summary: {
    completedActivities: number;
    totalActivities: number;
    completedTasks: number;
    totalTasks: number;
    completedHabits: number;
    totalHabits: number;
    productivityPct: number;
    productiveHours: number;
    activeGoalsProgressPct?: number;
  };
  existingToday?: DailyReviewEntry;
  onClose: () => void;
  onOpenFullJournal?: () => void;
  onSave: (entry: Omit<DailyReviewEntry, 'id' | 'savedAt'>) => void;
}> = ({ summary, existingToday, onClose, onOpenFullJournal, onSave }) => {
  const [title, setTitle] = useState(existingToday?.title || '');
  const [mood, setMood] = useState<JournalMood>(existingToday?.mood || 'Good');
  const [highlight, setHighlight] = useState(
    existingToday?.reflection.highlightOfTheDay || '',
  );
  const [tomorrowPriority, setTomorrowPriority] = useState(
    existingToday?.reflection.tomorrowsFocus || '',
  );
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHighlight = highlight.trim();
    if (cleanHighlight.length < 3) {
      setError('Write a brief highlight from today.');
      return;
    }
    const todayIso = getTodayIsoDate();
    const cleanTitle =
      title.trim() || existingToday?.title || cleanHighlight.slice(0, 56);

    onSave({
      date: todayIso,
      title: cleanTitle,
      content: existingToday?.content || cleanHighlight,
      mood,
      category: existingToday?.category || 'Personal',
      tags: existingToday?.tags || [],
      reflection: {
        highlightOfTheDay: cleanHighlight,
        biggestAchievement: existingToday?.reflection.biggestAchievement || '',
        biggestChallenge: existingToday?.reflection.biggestChallenge || '',
        lessonLearned: existingToday?.reflection.lessonLearned || '',
        tomorrowsFocus: tomorrowPriority.trim(),
      },
      reviewAnswers: existingToday?.reviewAnswers || {
        accomplished: '',
        wentWell: '',
        challenges: '',
        learned: '',
        improveTomorrow: '',
        gratefulFor: '',
      },
    });
    setSaved(true);
    setTimeout(() => onClose(), 800);
  };

  return (
    <ModalShell
      title="Quick Daily Review"
      subtitle="Capture today's mood, highlight, and tomorrow's focus — or open the full journal."
      onClose={onClose}
    >
      <div className="rounded-xl bg-[#071426] border border-white/10 p-4 grid grid-cols-2 gap-3 text-xs">
        <div>
          <span className="text-[#94A3B8]">Productivity</span>
          <p className="font-mono text-base font-semibold tabular-nums text-[#38BDF8] mt-0.5">
            {summary.productivityPct}%
          </p>
        </div>
        <div>
          <span className="text-[#94A3B8]">Productive Hours</span>
          <p className="font-mono text-base font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
            {summary.productiveHours.toFixed(1)} hrs
          </p>
        </div>
        <div className="col-span-2 pt-2 border-t border-white/10 text-[#94A3B8] font-mono tabular-nums">
          {summary.completedActivities}/{summary.totalActivities} schedule ·{' '}
          {summary.completedTasks}/{summary.totalTasks} tasks ·{' '}
          {summary.completedHabits}/{summary.totalHabits} habits
          {typeof summary.activeGoalsProgressPct === 'number'
            ? ` · ${summary.activeGoalsProgressPct}% goals`
            : ''}
        </div>
      </div>

      {saved ? (
        <div className="py-6 flex flex-col items-center gap-2 text-center">
          <CheckCircle2 className="w-8 h-8 text-[#38BDF8]" />
          <p className="text-sm font-medium text-[#F8FAFC]">Daily review saved</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="rev-title" className="block text-xs font-medium text-[#F8FAFC]">
              Journal Headline (optional)
            </label>
            <input
              id="rev-title"
              type="text"
              placeholder="e.g. Steady progress on core milestones"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#F8FAFC]">Today&apos;s Mood</span>
            <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#071426] border border-white/15">
              {JOURNAL_MOODS.map((m) => {
                const st = getJournalMoodStyle(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`py-1.5 px-1 text-[11px] font-medium rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                      mood === m
                        ? `${st.accentBgClass} text-[#F8FAFC]`
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${st.dotClass}`} />
                    <span className="truncate">{m}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rev-highlight" className="block text-xs font-medium text-[#F8FAFC]">
              Highlight of the Day
            </label>
            <textarea
              id="rev-highlight"
              rows={3}
              placeholder="What moved forward today?"
              value={highlight}
              onChange={(e) => {
                setHighlight(e.target.value);
                if (error) setError('');
              }}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rev-tomorrow" className="block text-xs font-medium text-[#F8FAFC]">
              Tomorrow&apos;s Focus
            </label>
            <input
              id="rev-tomorrow"
              type="text"
              placeholder="Optional next focus block"
              value={tomorrowPriority}
              onChange={(e) => setTomorrowPriority(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {onOpenFullJournal ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullJournal();
                }}
                className="text-xs font-medium text-[#38BDF8] hover:underline cursor-pointer"
              >
                Open Full Journal &amp; 6-Step Review
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl border border-white/15 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-5 py-2 text-xs font-medium rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] cursor-pointer"
              >
                Save Review
              </button>
            </div>
          </div>
        </form>
      )}
    </ModalShell>
  );
};
