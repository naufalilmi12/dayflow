import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Link2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  GoalMilestone,
  GoalStatus,
  PersonalGoal,
  TaskItem,
} from '../../types/productivity';
import {
  getCategoryStyle,
  getGoalStatusStyle,
  getTaskPriorityStyle,
  GOAL_STATUSES,
} from '../../utils/categoryTheme';
import {
  appendGoalActivity,
  computeGoalProgress,
  computeLinkedTasksStats,
  createUuid,
  formatShortDate,
  isGoalOverdue,
  reconcileGoalMilestones,
} from '../../utils/productivityStore';
import { GoalCategoryIcon } from './GoalCategoryIcon';

interface GoalDetailModalProps {
  goal: PersonalGoal;
  tasks: TaskItem[];
  onClose: () => void;
  onEdit: (goal: PersonalGoal) => void;
  onDelete: (id: string) => void;
  onUpdateGoal: (updated: PersonalGoal) => void;
  onToggleTask: (taskId: string) => void;
  onAssignTaskToGoal?: (taskId: string, goalId: string | undefined) => void;
}

function formatActivityTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const GoalDetailModal: React.FC<GoalDetailModalProps> = ({
  goal,
  tasks,
  onClose,
  onEdit,
  onDelete,
  onUpdateGoal,
  onToggleTask,
  onAssignTaskToGoal,
}) => {
  const [newMsTitle, setNewMsTitle] = useState('');
  const [newMsTargetDate, setNewMsTargetDate] = useState('');
  const [newMsNotes, setNewMsNotes] = useState('');
  const [msError, setMsError] = useState('');

  const [editingMsId, setEditingMsId] = useState<string | null>(null);
  const [editMsTitle, setEditMsTitle] = useState('');
  const [editMsTargetDate, setEditMsTargetDate] = useState('');
  const [editMsNotes, setEditMsNotes] = useState('');
  const [editMsError, setEditMsError] = useState('');

  const [notesDraft, setNotesDraft] = useState(goal.notes);
  const [taskToLinkId, setTaskToLinkId] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    setNotesDraft(goal.notes);
    setConfirmDeleteOpen(false);
    setEditingMsId(null);
  }, [goal.id, goal.notes]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const catStyle = getCategoryStyle(goal.category);
  const priStyle = getTaskPriorityStyle(goal.priority);
  const statusStyle = getGoalStatusStyle(goal.status);
  const overdue = isGoalOverdue(goal);
  const progress = computeGoalProgress(goal);
  const completedMsCount = goal.milestones.filter((m) => m.completed).length;
  const linkedStats = computeLinkedTasksStats(tasks, goal.id);
  const availableTasksToLink = tasks.filter((t) => t.linkedGoalId !== goal.id);

  const handleStatusChange = (nextStatus: GoalStatus) => {
    if (nextStatus === goal.status) return;
    const nextProgress =
      goal.milestones.length === 0 && nextStatus === 'Completed'
        ? 100
        : goal.milestones.length === 0 && goal.status === 'Completed' && goal.progress === 100
          ? 75
          : progress;

    const updated = appendGoalActivity(
      {
        ...goal,
        status: nextStatus,
        progress: nextProgress,
      },
      `Status changed to "${nextStatus}"`,
    );
    onUpdateGoal(updated);
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMsTitle.trim();
    if (trimmed.length < 2) {
      setMsError('Milestone title must be at least 2 characters.');
      return;
    }
    const isDuplicate = goal.milestones.some(
      (m) => m.title.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (isDuplicate) {
      setMsError('A milestone with this title already exists.');
      return;
    }

    const nextMilestones: GoalMilestone[] = [
      ...goal.milestones,
      {
        id: createUuid(),
        title: trimmed,
        completed: false,
        notes: newMsNotes.trim(),
        targetDate: newMsTargetDate,
      },
    ];
    onUpdateGoal(
      reconcileGoalMilestones(goal, nextMilestones, `Added milestone "${trimmed}"`),
    );
    setNewMsTitle('');
    setNewMsTargetDate('');
    setNewMsNotes('');
    setMsError('');
  };

  const handleToggleMilestone = (msId: string) => {
    const target = goal.milestones.find((m) => m.id === msId);
    if (!target) return;
    const nextDone = !target.completed;
    const nextMilestones = goal.milestones.map((m) =>
      m.id === msId ? { ...m, completed: nextDone } : m,
    );
    onUpdateGoal(
      reconcileGoalMilestones(
        goal,
        nextMilestones,
        nextDone
          ? `Completed milestone "${target.title}"`
          : `Reopened milestone "${target.title}"`,
      ),
    );
  };

  const startEditMilestone = (ms: GoalMilestone) => {
    setEditingMsId(ms.id);
    setEditMsTitle(ms.title);
    setEditMsTargetDate(ms.targetDate);
    setEditMsNotes(ms.notes);
    setEditMsError('');
  };

  const handleSaveMilestoneEdit = (msId: string) => {
    const trimmed = editMsTitle.trim();
    if (trimmed.length < 2) {
      setEditMsError('Milestone title must be at least 2 characters.');
      return;
    }
    const isDuplicate = goal.milestones.some(
      (m) => m.id !== msId && m.title.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (isDuplicate) {
      setEditMsError('Another milestone already uses this title.');
      return;
    }

    const nextMilestones = goal.milestones.map((m) =>
      m.id === msId
        ? {
            ...m,
            title: trimmed,
            targetDate: editMsTargetDate,
            notes: editMsNotes.trim(),
          }
        : m,
    );
    onUpdateGoal(
      reconcileGoalMilestones(goal, nextMilestones, `Updated milestone "${trimmed}"`),
    );
    setEditingMsId(null);
    setEditMsError('');
  };

  const handleDeleteMilestone = (msId: string) => {
    const target = goal.milestones.find((m) => m.id === msId);
    const nextMilestones = goal.milestones.filter((m) => m.id !== msId);
    const updated = reconcileGoalMilestones(
      goal,
      nextMilestones,
      target ? `Removed milestone "${target.title}"` : undefined,
    );
    onUpdateGoal(updated);
    if (editingMsId === msId) setEditingMsId(null);
  };

  const handleSaveNotes = () => {
    if (notesDraft === goal.notes) return;
    onUpdateGoal(
      appendGoalActivity({ ...goal, notes: notesDraft }, 'Updated development notes'),
    );
  };

  const handleLinkTask = () => {
    if (!taskToLinkId || !onAssignTaskToGoal) return;
    const task = tasks.find((t) => t.id === taskToLinkId);
    onAssignTaskToGoal(taskToLinkId, goal.id);
    if (task) {
      onUpdateGoal(appendGoalActivity(goal, `Linked task "${task.title}"`));
    }
    setTaskToLinkId('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Goal details: ${goal.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl h-full bg-[#0D1B30] border-l border-white/15 p-6 sm:p-8 overflow-y-auto flex flex-col justify-between gap-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <GoalCategoryIcon category={goal.category} size="lg" />
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${catStyle.dotClass}`} />
                    <span className={catStyle.textClass}>{goal.category}</span>
                  </span>
                  <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                  <span className={`font-medium ${priStyle.textClass}`}>
                    {goal.priority} Priority
                  </span>
                  {overdue && (
                    <>
                      <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-rose-300 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Overdue
                      </span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-xl font-semibold text-[#F8FAFC] leading-snug">
                  {goal.title}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close goal details"
              className="min-w-[36px] min-h-[36px] rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Description, Timeline & Progress */}
          <div className="rounded-xl bg-[#071426] border border-white/10 p-4 space-y-4">
            {goal.description ? (
              <p className="text-sm text-[#F8FAFC]/90 leading-relaxed">{goal.description}</p>
            ) : (
              <p className="text-xs text-[#94A3B8]">No goal description provided.</p>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
                  <span className={`w-2 h-2 rounded-full ${statusStyle.dotClass}`} />
                  <span className={`font-medium ${statusStyle.textClass}`}>{goal.status}</span>
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#38BDF8]">
                  {progress}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#0D1B30] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#94A3B8] font-mono tabular-nums">
              <span>Start: {formatShortDate(goal.startDate)}</span>
              <span className={overdue ? 'text-rose-300 font-medium' : ''}>
                Target: {formatShortDate(goal.targetDate)}
              </span>
            </div>
          </div>

          {/* Status Switcher */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#94A3B8]">Goal Status</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#071426] border border-white/10">
              {GOAL_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStatusChange(st)}
                  className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    goal.status === st
                      ? 'bg-[#2563EB] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Milestones & Action Steps */}
          <div className="space-y-3 rounded-xl bg-[#071426] border border-white/10 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#F8FAFC]">Milestones &amp; Action Steps</span>
              <span className="font-mono tabular-nums text-[#38BDF8]">
                {goal.milestones.length > 0
                  ? `${completedMsCount}/${goal.milestones.length} (${progress}%)`
                  : '0 milestones'}
              </span>
            </div>

            <form onSubmit={handleAddMilestone} className="space-y-2 pt-1">
              {msError && <p className="text-[11px] text-rose-300">{msError}</p>}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add milestone or action step..."
                  value={newMsTitle}
                  onChange={(e) => {
                    setNewMsTitle(e.target.value);
                    if (msError) setMsError('');
                  }}
                  className="flex-1 min-h-[38px] px-3 py-1.5 text-xs rounded-lg bg-[#0D1B30] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="date"
                  aria-label="New milestone target date"
                  value={newMsTargetDate}
                  onChange={(e) => setNewMsTargetDate(e.target.value)}
                  className="min-h-[34px] px-2.5 py-1 text-[11px] font-mono tabular-nums rounded-lg bg-[#0D1B30] border border-white/10 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="text"
                  aria-label="New milestone notes"
                  placeholder="Optional step note..."
                  value={newMsNotes}
                  onChange={(e) => setNewMsNotes(e.target.value)}
                  className="min-h-[34px] px-2.5 py-1 text-[11px] rounded-lg bg-[#0D1B30] border border-white/10 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            </form>

            {goal.milestones.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-2">
                Add concrete milestones above to track automatic completion progress.
              </p>
            ) : (
              <div className="divide-y divide-white/10 pt-1">
                {goal.milestones.map((ms) => {
                  const isEditing = editingMsId === ms.id;
                  if (isEditing) {
                    return (
                      <div key={ms.id} className="py-3 space-y-2">
                        {editMsError && (
                          <p className="text-[11px] text-rose-300">{editMsError}</p>
                        )}
                        <input
                          type="text"
                          value={editMsTitle}
                          onChange={(e) => {
                            setEditMsTitle(e.target.value);
                            if (editMsError) setEditMsError('');
                          }}
                          className="w-full min-h-[36px] px-3 py-1.5 text-xs rounded-lg bg-[#0D1B30] border border-white/20 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="date"
                            value={editMsTargetDate}
                            onChange={(e) => setEditMsTargetDate(e.target.value)}
                            className="min-h-[34px] px-2.5 py-1 text-[11px] font-mono tabular-nums rounded-lg bg-[#0D1B30] border border-white/10 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                          />
                          <input
                            type="text"
                            placeholder="Milestone notes..."
                            value={editMsNotes}
                            onChange={(e) => setEditMsNotes(e.target.value)}
                            className="min-h-[34px] px-2.5 py-1 text-[11px] rounded-lg bg-[#0D1B30] border border-white/10 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMsId(null)}
                            className="px-3 py-1 text-[11px] rounded-lg border border-white/15 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveMilestoneEdit(ms.id)}
                            className="px-3 py-1 text-[11px] rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] cursor-pointer"
                          >
                            Save Step
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={ms.id} className="py-2.5 flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleMilestone(ms.id)}
                        className="flex items-start gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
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
                            className={`text-xs font-medium block ${
                              ms.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                            }`}
                          >
                            {ms.title}
                          </span>
                          {(ms.targetDate || ms.notes) && (
                            <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-relaxed">
                              {ms.targetDate && (
                                <span className="font-mono tabular-nums text-[#38BDF8]/90">
                                  Target {ms.targetDate}
                                </span>
                              )}
                              {ms.targetDate && ms.notes ? ' · ' : ''}
                              {ms.notes}
                            </p>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditMilestone(ms)}
                          aria-label={`Edit milestone ${ms.title}`}
                          className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMilestone(ms.id)}
                          aria-label={`Delete milestone ${ms.title}`}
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

          {/* Linked Tasks Progress */}
          <div className="space-y-3 rounded-xl bg-[#071426] border border-white/10 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#F8FAFC]">
                <Link2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Linked Tasks Progress</span>
              </span>
              <span className="font-mono tabular-nums text-[#38BDF8]">
                {linkedStats.total > 0
                  ? `${linkedStats.completed}/${linkedStats.total} (${linkedStats.progressPct}%)`
                  : '0 linked'}
              </span>
            </div>

            {linkedStats.total > 0 && (
              <div className="h-1.5 w-full rounded-full bg-[#0D1B30] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] transition-all duration-300"
                  style={{ width: `${linkedStats.progressPct}%` }}
                />
              </div>
            )}

            {linkedStats.linkedTasks.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">
                Link tasks from Task Manager or below to track execution alongside milestones.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {linkedStats.linkedTasks.map((t) => (
                  <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleTask(t.id)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-white/25 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-xs truncate ${
                            t.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                          }`}
                        >
                          {t.title}
                        </p>
                        <p className="text-[10px] font-mono tabular-nums text-[#94A3B8]">
                          {t.priority} · Due {formatShortDate(t.dueDate)}
                        </p>
                      </div>
                    </button>
                    {onAssignTaskToGoal && (
                      <button
                        type="button"
                        onClick={() => onAssignTaskToGoal(t.id, undefined)}
                        aria-label={`Unlink ${t.title}`}
                        className="text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] px-2 py-1 rounded hover:bg-white/5 cursor-pointer shrink-0"
                      >
                        Unlink
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {onAssignTaskToGoal && availableTasksToLink.length > 0 && (
              <div className="flex gap-2 pt-1">
                <select
                  aria-label="Select task to link to goal"
                  value={taskToLinkId}
                  onChange={(e) => setTaskToLinkId(e.target.value)}
                  className="flex-1 min-h-[36px] px-2.5 py-1 text-xs rounded-lg bg-[#0D1B30] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                >
                  <option value="">Attach an existing task...</option>
                  {availableTasksToLink.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!taskToLinkId}
                  onClick={handleLinkTask}
                  className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 disabled:opacity-40 cursor-pointer"
                >
                  Link
                </button>
              </div>
            )}
          </div>

          {/* Development Notes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="goal-detail-notes" className="text-xs font-medium text-[#F8FAFC]">
                Development Notes
              </label>
              {notesDraft !== goal.notes && (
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
              id="goal-detail-notes"
              rows={3}
              placeholder="Write strategy, resources, or progress notes..."
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={handleSaveNotes}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
            />
          </div>

          {/* Goal Activity History */}
          {goal.activityLog && goal.activityLog.length > 0 && (
            <div className="space-y-2.5 rounded-xl bg-[#071426] border border-white/10 p-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F8FAFC]">
                <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Goal Activity History</span>
              </span>
              <div className="divide-y divide-white/10 max-h-40 overflow-y-auto">
                {goal.activityLog.slice(0, 8).map((entry) => (
                  <div key={entry.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#F8FAFC]/90 truncate">{entry.message}</span>
                    <span className="text-[10px] font-mono tabular-nums text-[#94A3B8] shrink-0">
                      {formatActivityTimestamp(entry.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          {confirmDeleteOpen ? (
            <div className="rounded-xl border border-red-400/30 bg-red-500/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-red-100">
                Delete this goal? Linked tasks will remain safe and intact.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(goal.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-500/80 hover:bg-red-500 text-xs font-medium text-white cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(goal);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#F8FAFC] hover:bg-white/5 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Goal</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-red-400/30 bg-red-500/10 text-xs font-medium text-red-200 hover:bg-red-500/20 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Goal</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
