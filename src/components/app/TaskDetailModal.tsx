import React, { useEffect, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { PersonalGoal, TaskItem, TaskStatus } from '../../types/productivity';
import { getCategoryStyle, getTaskPriorityStyle } from '../../utils/categoryTheme';
import {
  createUuid,
  formatDisplayTime,
  formatShortDate,
  isTaskOverdue,
} from '../../utils/productivityStore';

interface TaskDetailModalProps {
  task: TaskItem;
  goals?: PersonalGoal[];
  onClose: () => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => void;
  onUpdateTask: (updated: TaskItem) => void;
  onConvertToSchedule: (task: TaskItem) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  goals = [],
  onClose,
  onEdit,
  onDelete,
  onUpdateTask,
  onConvertToSchedule,
}) => {
  const [newSubtask, setNewSubtask] = useState('');
  const [notesDraft, setNotesDraft] = useState(task.notes);

  useEffect(() => {
    setNotesDraft(task.notes);
  }, [task.id, task.notes]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const catStyle = getCategoryStyle(task.category);
  const priStyle = getTaskPriorityStyle(task.priority);
  const overdue = isTaskOverdue(task);

  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const subtaskPct =
    task.subtasks.length > 0
      ? Math.round((completedSubtasks / task.subtasks.length) * 100)
      : task.completed
        ? 100
        : 0;

  const handleStatusChange = (nextStatus: TaskStatus) => {
    onUpdateTask({
      ...task,
      status: nextStatus,
      completed: nextStatus === 'completed',
    });
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    onUpdateTask({
      ...task,
      subtasks: [
        ...task.subtasks,
        { id: createUuid(), title: trimmed, completed: false },
      ],
    });
    setNewSubtask('');
  };

  const handleToggleSubtask = (subId: string) => {
    onUpdateTask({
      ...task,
      subtasks: task.subtasks.map((s) =>
        s.id === subId ? { ...s, completed: !s.completed } : s,
      ),
    });
  };

  const handleDeleteSubtask = (subId: string) => {
    onUpdateTask({
      ...task,
      subtasks: task.subtasks.filter((s) => s.id !== subId),
    });
  };

  const handleSaveNotes = () => {
    if (notesDraft === task.notes) return;
    onUpdateTask({ ...task, notes: notesDraft });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-end"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg h-full bg-[#0D1B30] border-l border-white/15 p-6 sm:p-8 overflow-y-auto flex flex-col justify-between gap-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                  <span className={catStyle.textClass}>{task.category}</span>
                </span>
                <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                <span className={`font-medium ${priStyle.textClass}`}>{task.priority} Priority</span>
                {overdue && (
                  <>
                    <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                    <span className="text-rose-300 font-medium">Overdue</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
                {task.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close task details"
              className="min-w-[36px] min-h-[36px] rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Description & Dates */}
          <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-3">
            {task.description ? (
              <p className="text-sm text-[#F8FAFC]/90 leading-relaxed">{task.description}</p>
            ) : (
              <p className="text-xs text-[#94A3B8]">No description added yet.</p>
            )}
            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#94A3B8] font-mono tabular-nums">
              <span>Due: {formatShortDate(task.dueDate)} · {formatDisplayTime(task.dueTime)}</span>
              <span>Created: {task.createdAt.slice(0, 10)}</span>
            </div>
          </div>

          {/* Status Selector */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#94A3B8]">Workflow Status</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#071426] border border-white/10">
              {[
                { id: 'todo' as const, label: 'To Do' },
                { id: 'in_progress' as const, label: 'In Progress' },
                { id: 'completed' as const, label: 'Completed' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleStatusChange(st.id)}
                  className={`py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    task.status === st.id
                      ? 'bg-[#2563EB] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {goals.length > 0 && (
            <div className="space-y-1.5">
              <label htmlFor="detail-goal-link" className="block text-xs font-medium text-[#94A3B8]">
                Linked Personal Goal
              </label>
              <select
                id="detail-goal-link"
                value={task.linkedGoalId || ''}
                onChange={(e) =>
                  onUpdateTask({
                    ...task,
                    linkedGoalId: e.target.value || undefined,
                  })
                }
                className="w-full min-h-[40px] px-3 py-2 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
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

          {/* Subtasks & Completion Progress */}
          <div className="space-y-3 rounded-xl bg-[#071426] border border-white/10 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#F8FAFC]">Subtasks &amp; Checklist</span>
              <span className="font-mono tabular-nums text-[#38BDF8]">
                {task.subtasks.length > 0
                  ? `${completedSubtasks}/${task.subtasks.length} (${subtaskPct}%)`
                  : `${subtaskPct}%`}
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[#0D1B30] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] transition-all duration-300"
                style={{ width: `${subtaskPct}%` }}
              />
            </div>

            <form onSubmit={handleAddSubtask} className="flex gap-2 pt-1">
              <input
                type="text"
                placeholder="Add a subtask..."
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                className="flex-1 min-h-[38px] px-3 py-1.5 text-xs rounded-lg bg-[#0D1B30] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>

            {task.subtasks.length > 0 && (
              <div className="divide-y divide-white/10 pt-1">
                {task.subtasks.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSubtask(st.id)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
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
                      <span
                        className={`text-xs truncate ${
                          st.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {st.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubtask(st.id)}
                      aria-label={`Remove ${st.title}`}
                      className="p-1 text-[#94A3B8] hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="detail-notes" className="text-xs font-medium text-[#F8FAFC]">
                Notes
              </label>
              {notesDraft !== task.notes && (
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="text-xs font-medium text-[#38BDF8] hover:underline cursor-pointer"
                >
                  Save Notes
                </button>
              )}
            </div>
            <textarea
              id="detail-notes"
              rows={4}
              placeholder="Write detailed notes for this task..."
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={handleSaveNotes}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onConvertToSchedule(task)}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-[#38BDF8]/40 text-xs font-medium text-[#38BDF8] hover:bg-[#38BDF8]/10 inline-flex items-center gap-2 cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>{task.linkedActivityId ? 'Schedule Another Block' : 'Convert to Schedule'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(task);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onDelete(task.id);
                onClose();
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-red-400/30 bg-red-500/10 text-xs font-medium text-red-200 hover:bg-red-500/20 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
