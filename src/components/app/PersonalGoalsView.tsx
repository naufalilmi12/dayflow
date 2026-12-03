import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Edit3,
  Link2,
  Plus,
  Search,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  GoalCategory,
  GoalStatus,
  PersonalGoal,
  TaskItem,
} from '../../types/productivity';
import {
  getCategoryStyle,
  getGoalStatusStyle,
  getTaskPriorityStyle,
  GOAL_CATEGORIES,
} from '../../utils/categoryTheme';
import {
  computeGoalDashboardMetrics,
  computeGoalProgress,
  computeLinkedTasksStats,
  formatShortDate,
  isGoalOverdue,
} from '../../utils/productivityStore';
import { GoalCategoryIcon } from './GoalCategoryIcon';

type GoalFilterMode = 'all' | GoalStatus | 'Overdue';

interface PersonalGoalsViewProps {
  goals: PersonalGoal[];
  tasks: TaskItem[];
  onAddGoal: () => void;
  onEditGoal: (goal: PersonalGoal) => void;
  onDeleteGoal: (id: string) => void;
  onSelectGoal: (goal: PersonalGoal) => void;
  onToggleMilestone: (goal: PersonalGoal, milestoneId: string) => void;
}

export const PersonalGoalsView: React.FC<PersonalGoalsViewProps> = ({
  goals,
  tasks,
  onAddGoal,
  onEditGoal,
  onDeleteGoal,
  onSelectGoal,
  onToggleMilestone,
}) => {
  const [filterMode, setFilterMode] = useState<GoalFilterMode>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | GoalCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingDeleteGoal, setPendingDeleteGoal] = useState<PersonalGoal | null>(null);

  useEffect(() => {
    if (!pendingDeleteGoal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingDeleteGoal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingDeleteGoal]);

  const now = new Date();
  const metrics = useMemo(() => computeGoalDashboardMetrics(goals, now), [goals]);

  const statusCounts = useMemo(() => {
    return {
      all: goals.length,
      'In Progress': goals.filter((g) => g.status === 'In Progress').length,
      'Not Started': goals.filter((g) => g.status === 'Not Started').length,
      Completed: metrics.completedGoals,
      'On Hold': metrics.onHoldGoals,
      Overdue: metrics.overdueGoals,
    };
  }, [goals, metrics]);

  const filteredGoals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...goals]
      .filter((g) => {
        if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
        if (filterMode === 'Overdue') {
          if (!isGoalOverdue(g, now)) return false;
        } else if (filterMode !== 'all' && g.status !== filterMode) {
          return false;
        }
        if (!q) return true;
        return (
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.notes.toLowerCase().includes(q) ||
          g.milestones.some((m) => m.title.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const aDone = a.status === 'Completed';
        const bDone = b.status === 'Completed';
        if (aDone !== bDone) return aDone ? 1 : -1;
        return a.targetDate.localeCompare(b.targetDate);
      });
  }, [goals, categoryFilter, filterMode, searchQuery]);

  const resetFilters = () => {
    setFilterMode('all');
    setCategoryFilter('All');
    setSearchQuery('');
  };

  const hasActiveFilters =
    filterMode !== 'all' || categoryFilter !== 'All' || searchQuery.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F8FAFC]">Personal Goals</h1>
          <p className="text-xs text-[#94A3B8] mt-1 font-mono tabular-nums">
            {metrics.activeGoals} active · {metrics.completedGoals} completed ·{' '}
            {metrics.overdueGoals} overdue
          </p>
        </div>

        <button
          type="button"
          onClick={onAddGoal}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Goal</span>
        </button>
      </div>

      {/* Goal Dashboard Summary KPIs */}
      <section
        aria-label="Goal dashboard summary"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"
      >
        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Total Goals</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-2">
            {metrics.totalGoals}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Tracked objectives</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Active Goals</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-2">
            {metrics.activeGoals}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">In progress &amp; queued</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Completed Goals</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-2">
            {metrics.completedGoals}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Milestones achieved</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Goals On Hold</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-amber-300 mt-2">
            {metrics.onHoldGoals}
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Paused temporarily</p>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5">
          <p className="text-xs text-[#94A3B8]">Overall Progress</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-2">
            {metrics.overallProgress}%
          </p>
          <p className="text-[11px] text-[#94A3B8] mt-1">Average completion</p>
        </div>
      </section>

      {/* Spotlight Insights: Nearest Deadlines, Highest Progress, Recent Activities */}
      {goals.length > 0 && (
        <section
          aria-label="Goal insights"
          className="grid grid-cols-1 lg:grid-cols-3 gap-4"
        >
          {/* Nearest Deadlines */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#38BDF8]" />
                <span>Nearest Deadlines</span>
              </h2>
              <span className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                Upcoming
              </span>
            </div>

            {metrics.nearestDeadlines.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-3">
                All active goals have been completed.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {metrics.nearestDeadlines.map((g) => {
                  const overdue = isGoalOverdue(g, now);
                  const prog = computeGoalProgress(g);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onSelectGoal(g)}
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] rounded-lg px-1 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F8FAFC] truncate">{g.title}</p>
                        <p
                          className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                            overdue ? 'text-rose-300' : 'text-[#94A3B8]'
                          }`}
                        >
                          {overdue ? 'Overdue · ' : ''}
                          {formatShortDate(g.targetDate)}
                        </p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#38BDF8] shrink-0">
                        {prog}%
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Highest Progress */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#38BDF8]" />
                <span>Highest Progress</span>
              </h2>
              <span className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                Top momentum
              </span>
            </div>

            <div className="space-y-3">
              {metrics.highestProgress.map((g) => {
                const prog = computeGoalProgress(g);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSelectGoal(g)}
                    className="w-full text-left space-y-1.5 hover:bg-white/[0.02] rounded-lg p-1 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#F8FAFC] truncate">{g.title}</span>
                      <span className="font-mono tabular-nums text-[#38BDF8] shrink-0">
                        {prog}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#071426] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8]"
                        style={{ width: `${prog}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Goal Activities */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#38BDF8]" />
                <span>Recent Goal Activity</span>
              </h2>
              <span className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                Timeline
              </span>
            </div>

            {metrics.recentActivities.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-3">
                Complete milestones or update goal statuses to see activity here.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {metrics.recentActivities.slice(0, 4).map((item) => {
                  const targetGoal = goals.find((g) => g.id === item.goalId);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => targetGoal && onSelectGoal(targetGoal)}
                      className="w-full py-2 text-left hover:bg-white/[0.02] rounded-lg px-1 transition-colors cursor-pointer"
                    >
                      <p className="text-xs text-[#F8FAFC] truncate">{item.message}</p>
                      <p className="text-[11px] text-[#94A3B8] truncate mt-0.5">
                        {item.goalTitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#071426] border border-white/10">
            {(
              [
                { id: 'all', label: 'All Goals', count: statusCounts.all },
                { id: 'In Progress', label: 'In Progress', count: statusCounts['In Progress'] },
                { id: 'Not Started', label: 'Not Started', count: statusCounts['Not Started'] },
                { id: 'Completed', label: 'Completed', count: statusCounts.Completed },
                { id: 'On Hold', label: 'On Hold', count: statusCounts['On Hold'] },
                { id: 'Overdue', label: 'Overdue', count: statusCounts.Overdue },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-[#2563EB] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    filterMode === tab.id
                      ? 'text-[#F8FAFC]/85'
                      : tab.id === 'Overdue' && tab.count > 0
                        ? 'text-rose-300'
                        : 'text-[#94A3B8]/80'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search goals"
                placeholder="Search goals or milestones..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder:text-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
              />
            </div>

            <select
              aria-label="Filter goals by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | GoalCategory)}
              className="min-h-[38px] px-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              <option value="All">All Categories</option>
              {GOAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 p-12 text-center space-y-3">
          <Target className="w-8 h-8 text-[#94A3B8]/60 mx-auto" />
          <div>
            <p className="text-sm font-medium text-[#F8FAFC]">
              {goals.length === 0 ? 'No personal goals yet' : 'No goals match this filter'}
            </p>
            <p className="text-xs text-[#94A3B8] mt-1">
              {goals.length === 0
                ? 'Set a short-term or long-term goal with actionable milestones.'
                : 'Adjust your status tab, category, or search terms.'}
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
              onClick={onAddGoal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Goal</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGoals.map((goal) => {
            const catStyle = getCategoryStyle(goal.category);
            const priStyle = getTaskPriorityStyle(goal.priority);
            const statusStyle = getGoalStatusStyle(goal.status);
            const overdue = isGoalOverdue(goal, now);
            const progress = computeGoalProgress(goal);
            const doneMilestones = goal.milestones.filter((m) => m.completed).length;
            const linkedStats = computeLinkedTasksStats(tasks, goal.id);

            return (
              <article
                key={goal.id}
                className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 hover:border-[#38BDF8]/30 transition-colors p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <GoalCategoryIcon category={goal.category} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                          <span className={catStyle.textClass}>{goal.category}</span>
                          <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                          <span className={`font-medium ${priStyle.textClass}`}>
                            {goal.priority}
                          </span>
                          {overdue && (
                            <>
                              <span className="text-[#94A3B8]" aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-rose-300 font-medium">
                                <AlertTriangle className="w-3 h-3" />
                                Overdue
                              </span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectGoal(goal)}
                          className="mt-1 text-left font-display text-base font-semibold text-[#F8FAFC] hover:text-[#38BDF8] transition-colors cursor-pointer block"
                        >
                          {goal.title}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditGoal(goal)}
                        aria-label={`Edit ${goal.title}`}
                        className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteGoal(goal)}
                        aria-label={`Delete ${goal.title}`}
                        className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-red-300 hover:bg-white/5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {goal.description && (
                    <p className="text-xs text-[#94A3B8] line-clamp-2 leading-relaxed">
                      {goal.description}
                    </p>
                  )}

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${statusStyle.dotClass}`} />
                        <span className={`font-medium ${statusStyle.textClass}`}>
                          {goal.status}
                        </span>
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-[#38BDF8]">
                        {progress}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#071426] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8] transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Quick Milestone Checklist Preview */}
                  {goal.milestones.length > 0 && (
                    <div className="rounded-xl bg-[#071426] border border-white/10 p-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                        <span>Milestones</span>
                        <span className="font-mono tabular-nums text-[#38BDF8]">
                          {doneMilestones}/{goal.milestones.length} done
                        </span>
                      </div>
                      <div className="space-y-1 pt-0.5">
                        {goal.milestones.slice(0, 3).map((ms) => (
                          <button
                            key={ms.id}
                            type="button"
                            onClick={() => onToggleMilestone(goal, ms.id)}
                            className="w-full flex items-center gap-2 py-1 text-left text-xs hover:text-[#38BDF8] transition-colors cursor-pointer"
                          >
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                ms.completed
                                  ? 'bg-[#2563EB] border-[#2563EB] text-[#F8FAFC]'
                                  : 'border-white/25 text-transparent'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                            </span>
                            <span
                              className={`truncate ${
                                ms.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'
                              }`}
                            >
                              {ms.title}
                            </span>
                          </button>
                        ))}
                        {goal.milestones.length > 3 && (
                          <button
                            type="button"
                            onClick={() => onSelectGoal(goal)}
                            className="text-[11px] text-[#38BDF8] hover:underline pt-0.5 cursor-pointer"
                          >
                            +{goal.milestones.length - 3} more steps
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Footer Metadata & Open Detail */}
                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#94A3B8] font-mono tabular-nums text-[11px]">
                    <span className={overdue ? 'text-rose-300' : ''}>
                      Due {formatShortDate(goal.targetDate)}
                    </span>
                    {linkedStats.total > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                          <Link2 className="w-3 h-3" />
                          {linkedStats.completed}/{linkedStats.total} tasks
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectGoal(goal)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    <span>Open Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {pendingDeleteGoal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingDeleteGoal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0D1B30] p-6 space-y-4 shadow-2xl shadow-black/60">
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-semibold text-[#F8FAFC]">
                Delete Personal Goal
              </h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Are you sure you want to delete{' '}
                <strong className="text-[#F8FAFC]">{pendingDeleteGoal.title}</strong>? All
                milestones and goal history will be removed, while any linked tasks will remain
                safe in your Task Manager.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPendingDeleteGoal(null)}
                className="min-h-[38px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteGoal(pendingDeleteGoal.id);
                  setPendingDeleteGoal(null);
                }}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-red-500/80 hover:bg-red-500 text-xs font-medium text-white cursor-pointer"
              >
                Delete Goal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
