import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Layers,
  ListTodo,
  LogOut,
  Menu,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Target,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  ActivityCategory,
  ActivityPriority,
  DailyReviewEntry,
  HabitItem,
  PersonalGoal,
  ScheduleActivity,
  TaskItem,
  TaskStatus,
  WorkspaceData,
  WorkspaceSettings,
} from '../../types/productivity';
import { mapTaskCategoryToActivityCategory } from '../../utils/categoryTheme';
import {
  clearWorkspaceStorage,
  computeDailyOverview,
  computeGoalDashboardMetrics,
  computeWeeklySeries,
  createDefaultWorkspaceData,
  createEmptyWorkspaceData,
  createUuid,
  estimateWorkspaceStorageBytes,
  formatDisplayTime,
  formatLongDate,
  formatTimeRange,
  getGreetingForDate,
  getTodayIsoDate,
  isTaskOverdue,
  loadDismissedReminders,
  loadWorkspaceState,
  reconcileGoalMilestones,
  remapWorkspaceToFreshUuids,
  saveDismissedReminders,
  saveWorkspaceState,
  syncActiveWorkspaceFormatting,
  timeToMinutes,
  toggleHabitCompletionDate,
} from '../../utils/productivityStore';
import {
  BrowserNotificationStatus,
  getActiveInAppReminders,
  getBrowserNotificationStatus,
  playNotificationSound,
} from '../../utils/reminderEngine';
import { getNavLabel, QUICK_ACTION_LABELS } from '../../utils/workspaceI18n';
import { DayflowHorizontalLogo, DayflowSymbol } from '../brand/DayflowLogos';
import { BrandShowcaseView } from '../showcase/BrandShowcaseView';
import { AnalyticsView } from './AnalyticsView';
import { CalendarScheduleView } from './CalendarScheduleView';
import { DailyReviewJournalView } from './DailyReviewJournalView';
import { DashboardAnalyticsSnapshot } from './DashboardAnalyticsSnapshot';
import { DashboardReflectionWidget } from './DashboardReflectionWidget';
import {
  HabitOverviewPanel,
  PersonalGoalsPanel,
  ScheduleOverviewPanel,
  TaskOverviewPanel,
} from './DashboardSections';
import { GoalDetailModal } from './GoalDetailModal';
import { HabitTrackerView } from './HabitTrackerView';
import { PersonalGoalsView } from './PersonalGoalsView';
import {
  DailyReviewModal,
  GoalFormPayload,
  GoalModal,
  HabitFormPayload,
  HabitModal,
  ScheduleActivityModal,
  TaskModal,
} from './QuickActionModals';
import { SettingsView } from './SettingsView';
import { TaskDetailModal } from './TaskDetailModal';
import { TaskManagerView } from './TaskManagerView';
import { WeeklyProductivityChart } from './WeeklyProductivityChart';

type WorkspaceRoute =
  | 'dashboard'
  | 'schedule'
  | 'tasks'
  | 'habits'
  | 'goals'
  | 'analytics'
  | 'review'
  | 'brand'
  | 'settings';

type ActiveModal =
  | {
      type: 'schedule';
      item?: ScheduleActivity | null;
      defaultDate?: string;
      defaultStartTime?: string;
      defaultEndTime?: string;
      defaultTitle?: string;
      defaultDescription?: string;
      defaultCategory?: ActivityCategory;
      defaultPriority?: ActivityPriority;
    }
  | { type: 'task'; item?: TaskItem | null; defaultDueDate?: string }
  | { type: 'habit'; item?: HabitItem | null; preset?: Partial<HabitFormPayload> | null }
  | { type: 'goal'; item?: PersonalGoal | null }
  | { type: 'review' }
  | null;

interface DayflowWorkspaceProps {
  onResolvedThemeChange?: (theme: 'dark' | 'light') => void;
}

export const DayflowWorkspace: React.FC<DayflowWorkspaceProps> = ({
  onResolvedThemeChange,
}) => {
  const {
    session,
    signOut,
    updatePassword,
    modeLabel,
  } = useAuth();
  const isLocalAccount = session?.provider === 'local_account';
  const userKey = session?.user.email || 'local@dayflow.app';
  const accountName = session?.user.fullName || 'DAYFLOW Member';

  const initialLoadRef = useRef<ReturnType<typeof loadWorkspaceState> | null>(null);
  if (!initialLoadRef.current) {
    initialLoadRef.current = loadWorkspaceState(userKey);
  }

  const [data, setData] = useState<WorkspaceData>(() => initialLoadRef.current!.data);
  const [route, setRoute] = useState<WorkspaceRoute>(
    () => initialLoadRef.current!.data.settings.defaultDashboardView || 'dashboard',
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayIsoDate());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [detailGoalId, setDetailGoalId] = useState<string | null>(null);
  const [reviewTargetDate, setReviewTargetDate] = useState<string | null>(null);
  const [convertingTaskId, setConvertingTaskId] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string>(
    () => initialLoadRef.current!.warning || '',
  );
  const dataRef = useRef<WorkspaceData>(data);
  dataRef.current = data;

  // System color scheme listener for "System Default" theme option
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    data.settings.themeMode === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : data.settings.themeMode;

  useEffect(() => {
    onResolvedThemeChange?.(route === 'brand' ? 'dark' : resolvedTheme);
  }, [resolvedTheme, route, onResolvedThemeChange]);

  // Synchronize global date/time/language/first-day preferences before rendering child views
  syncActiveWorkspaceFormatting(data.settings);

  // Reminder & notification states
  const [browserNotifStatus, setBrowserNotifStatus] = useState<BrowserNotificationStatus>(() =>
    getBrowserNotificationStatus(),
  );
  const [dismissedReminderIds, setDismissedReminderIds] = useState<Set<string>>(() =>
    loadDismissedReminders(userKey),
  );
  const [reminderTick, setReminderTick] = useState(0);
  const firedBrowserNotifsRef = useRef<Set<string>>(new Set());
  const playedSoundIdsRef = useRef<Set<string>>(new Set());

  // Header popovers & mobile drawer
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const loadedUserKeyRef = useRef<string>(userKey);

  // Reload workspace when active user profile changes
  useEffect(() => {
    if (loadedUserKeyRef.current === userKey) return;
    loadedUserKeyRef.current = userKey;
    const loaded = loadWorkspaceState(userKey);
    setData(loaded.data);
    setRoute(loaded.data.settings.defaultDashboardView || 'dashboard');
    setDismissedReminderIds(loadDismissedReminders(userKey));
    setStorageWarning(loaded.warning || '');
  }, [userKey]);

  // Persist workspace changes to browser localStorage
  useEffect(() => {
    const res = saveWorkspaceState(userKey, data);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
    }
  }, [userKey, data]);

  // Periodic reminder evaluation (every 20 seconds)
  useEffect(() => {
    const id = window.setInterval(() => setReminderTick((t) => t + 1), 20000);
    return () => window.clearInterval(id);
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const now = new Date();
  const lang = data.settings.language;
  const uiLabels = QUICK_ACTION_LABELS[lang];
  const greeting = getGreetingForDate(now, lang);
  const formattedDate = formatLongDate(now);
  const todayIso = getTodayIsoDate(now);
  const displayName = data.settings.displayNameOverride.trim() || accountName;
  const displayEmail = data.settings.profileEmailOverride.trim() || session?.user.email || '';
  const avatarDataUrl = data.settings.avatarDataUrl;
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  const todayActivities = useMemo(
    () =>
      data.activities
        .filter((a) => a.date === todayIso)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [data.activities, todayIso],
  );

  const overview = useMemo(() => computeDailyOverview(data), [data]);
  const goalMetrics = useMemo(() => computeGoalDashboardMetrics(data.goals), [data.goals]);
  const weekly = useMemo(() => computeWeeklySeries(data), [data]);
  const existingTodayReview = data.reviews.find((r) => r.date === todayIso);

  const activeReminders = useMemo(() => {
    void reminderTick;
    return getActiveInAppReminders(data, dismissedReminderIds, new Date(), data.settings.notifications);
  }, [data, dismissedReminderIds, reminderTick]);

  // Trigger native browser notification ONLY if user explicitly granted permission,
  // and play configured sound preference once per new alert when possible.
  useEffect(() => {
    if (activeReminders.length === 0) return;
    let shouldPlaySound = false;
    for (const alert of activeReminders) {
      if (!playedSoundIdsRef.current.has(alert.activityId)) {
        playedSoundIdsRef.current.add(alert.activityId);
        shouldPlaySound = true;
      }
      if (
        browserNotifStatus === 'granted' &&
        typeof Notification !== 'undefined' &&
        !firedBrowserNotifsRef.current.has(alert.activityId)
      ) {
        firedBrowserNotifsRef.current.add(alert.activityId);
        try {
          new Notification(`DAYFLOW: ${alert.title}`, {
            body: alert.meta,
          });
        } catch {
          // Ignore browser notification construction restrictions
        }
      }
    }
    if (shouldPlaySound && data.settings.notifications.soundPreference !== 'none') {
      playNotificationSound(data.settings.notifications.soundPreference);
    }
  }, [activeReminders, browserNotifStatus, data.settings.notifications.soundPreference]);

  const pendingNotifications = useMemo(() => {
    const upcomingActs = todayActivities
      .filter((a) => !a.completed)
      .slice(0, 3)
      .map((a) => ({
        id: a.id,
        title: a.title,
        meta: `Today · ${formatTimeRange(a.startTime, a.endTime)} · ${a.category}`,
        targetRoute: 'schedule' as const,
      }));
    const urgentTasks = data.tasks
      .filter(
        (t) =>
          !t.completed &&
          (t.priority === 'Urgent' || t.priority === 'High' || isTaskOverdue(t)),
      )
      .slice(0, 3)
      .map((t) => ({
        id: t.id,
        title: t.title,
        meta: `${isTaskOverdue(t) ? 'Overdue' : `${t.priority} Priority`} · Due ${t.dueDate} ${formatDisplayTime(t.dueTime)}`,
        targetRoute: 'tasks' as const,
      }));
    return [...upcomingActs, ...urgentTasks];
  }, [todayActivities, data.tasks]);

  const detailTask = useMemo(
    () => (detailTaskId ? data.tasks.find((t) => t.id === detailTaskId) || null : null),
    [data.tasks, detailTaskId],
  );

  const detailGoal = useMemo(
    () => (detailGoalId ? data.goals.find((g) => g.id === detailGoalId) || null : null),
    [data.goals, detailGoalId],
  );

  /* ---------------- CRUD HANDLERS ---------------- */
  const handleSaveActivity = (payload: Omit<ScheduleActivity, 'id'>, existingId?: string) => {
    const targetConvertingId = !existingId ? convertingTaskId : null;
    const activityId = existingId || createUuid();
    const savedActivity: ScheduleActivity = { ...payload, id: activityId };

    setData((prev) => {
      if (existingId) {
        return {
          ...prev,
          activities: prev.activities.map((a) => (a.id === existingId ? savedActivity : a)),
        };
      }
      return {
        ...prev,
        activities: [...prev.activities, savedActivity],
        tasks: targetConvertingId
          ? prev.tasks.map((t) =>
              t.id === targetConvertingId ? { ...t, linkedActivityId: activityId } : t,
            )
          : prev.tasks,
      };
    });
    setConvertingTaskId(null);
  };

  const handleToggleActivity = (id: string) => {
    setData((prev) => ({
      ...prev,
      activities: prev.activities.map((a) =>
        a.id === id ? { ...a, completed: !a.completed } : a,
      ),
    }));
  };

  const handleDeleteActivity = (id: string) => {
    setData((prev) => ({
      ...prev,
      activities: prev.activities.filter((a) => a.id !== id),
    }));
  };

  const handleSaveTask = (payload: Omit<TaskItem, 'id'>, existingId?: string) => {
    const taskId = existingId || createUuid();
    const savedTask: TaskItem = { ...payload, id: taskId };

    setData((prev) => {
      if (existingId) {
        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === existingId ? savedTask : t)),
        };
      }
      return {
        ...prev,
        tasks: [savedTask, ...prev.tasks],
      };
    });
  };

  const handleUpdateTask = (updated: TaskItem) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === updated.id ? updated : t)),
    }));
  };

  const handleToggleTask = (id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const nextCompleted = !t.completed;
        return {
          ...t,
          completed: nextCompleted,
          status: nextCompleted
            ? 'completed'
            : t.status === 'completed'
              ? 'todo'
              : t.status,
        };
      }),
    }));
  };

  const handleChangeTaskStatus = (id: string, status: TaskStatus) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, status, completed: status === 'completed' } : t,
      ),
    }));
  };

  const handleDeleteTask = (id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    if (detailTaskId === id) setDetailTaskId(null);
  };

  const handleConvertTaskToSchedule = (task: TaskItem) => {
    const dueMins = timeToMinutes(task.dueTime || '10:00');
    const startMins = Math.min(22 * 60, Math.max(6 * 60, dueMins - 60));
    const endMins = Math.min(23 * 60, startMins + 60);
    const fmt = (m: number) =>
      `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

    const mappedPriority: ActivityPriority =
      task.priority === 'Urgent' ? 'High' : task.priority;

    setDetailTaskId(null);
    setConvertingTaskId(task.id);
    setActiveModal({
      type: 'schedule',
      defaultDate: task.dueDate,
      defaultStartTime: fmt(startMins),
      defaultEndTime: fmt(endMins),
      defaultTitle: task.title,
      defaultDescription: task.description || task.notes,
      defaultCategory: mapTaskCategoryToActivityCategory(task.category),
      defaultPriority: mappedPriority,
    });
  };

  const handleSaveHabit = (payload: HabitFormPayload, existingId?: string) => {
    const today = getTodayIsoDate();
    if (existingId) {
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === existingId ? { ...h, ...payload } : h)),
      }));
      return;
    }

    const savedHabit: HabitItem = {
      id: createUuid(),
      ...payload,
      completedDates: [],
      createdAt: today,
      weekHistory: [false, false, false, false, false, false, false],
    };
    setData((prev) => ({
      ...prev,
      habits: [...prev.habits, savedHabit],
    }));
  };

  const handleToggleHabitDate = (habitId: string, isoDate: string) => {
    const currentNow = new Date();
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId ? toggleHabitCompletionDate(h, isoDate, currentNow) : h,
      ),
    }));
  };

  const handleToggleHabitToday = (habitId: string) => {
    handleToggleHabitDate(habitId, getTodayIsoDate());
  };

  const handleDeleteHabit = (id: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  };

  const handleSaveGoal = (payload: GoalFormPayload, existingId?: string) => {
    const timestamp = new Date().toISOString();
    if (existingId) {
      const existing = dataRef.current.goals.find((g) => g.id === existingId);
      if (!existing) return;
      const entry = {
        id: createUuid(),
        message: 'Updated goal details',
        timestamp,
      };
      const savedGoal: PersonalGoal = {
        ...existing,
        ...payload,
        activityLog: [entry, ...(existing.activityLog || [])].slice(0, 25),
      };
      setData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === existingId ? savedGoal : g)),
      }));
      return;
    }

    const savedGoal: PersonalGoal = {
      ...payload,
      id: createUuid(),
      createdAt: timestamp,
      activityLog: [
        {
          id: createUuid(),
          message: 'Created goal',
          timestamp,
        },
      ],
    };
    setData((prev) => ({
      ...prev,
      goals: [savedGoal, ...prev.goals],
    }));
  };

  const handleUpdateGoal = (updated: PersonalGoal) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === updated.id ? updated : g)),
    }));
  };

  const handleToggleGoalMilestone = (goal: PersonalGoal, milestoneId: string) => {
    const target = goal.milestones.find((m) => m.id === milestoneId);
    if (!target) return;
    const nextDone = !target.completed;
    const nextMilestones = goal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: nextDone } : m,
    );
    const updated = reconcileGoalMilestones(
      goal,
      nextMilestones,
      nextDone
        ? `Completed milestone "${target.title}"`
        : `Reopened milestone "${target.title}"`,
    );
    handleUpdateGoal(updated);
  };

  const handleAssignTaskToGoal = (taskId: string, goalId: string | undefined) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, linkedGoalId: goalId } : t)),
    }));
  };

  const handleDeleteGoal = (id: string) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
      tasks: prev.tasks.map((t) =>
        t.linkedGoalId === id ? { ...t, linkedGoalId: undefined } : t,
      ),
    }));
    if (detailGoalId === id) setDetailGoalId(null);
  };

  const handleSaveReview = (entry: Omit<DailyReviewEntry, 'id' | 'savedAt'>) => {
    const existingForDate = dataRef.current.reviews.find((r) => r.date === entry.date);
    const updatedEntry: DailyReviewEntry = {
      ...entry,
      id: existingForDate?.id || createUuid(),
      savedAt: new Date().toISOString(),
    };

    setData((prev) => {
      const filtered = prev.reviews.filter((r) => r.date !== entry.date);
      return {
        ...prev,
        reviews: [updatedEntry, ...filtered].sort((a, b) => b.date.localeCompare(a.date)),
      };
    });
  };

  const handleDeleteReview = (id: string) => {
    setData((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((r) => r.id !== id),
    }));
  };

  const handleUpdateSettings = (next: WorkspaceSettings) => {
    setData((prev) => ({ ...prev, settings: next }));
  };

  const handleImportWorkspace = (imported: WorkspaceData) => {
    const uuidReady = remapWorkspaceToFreshUuids(imported, true);
    const res = saveWorkspaceState(userKey, uuidReady);
    if (!res.ok && res.error) {
      throw new Error(res.error);
    }
    setStorageWarning('');
    setData(uuidReady);
  };

  const handleResetSampleData = () => {
    const sample = remapWorkspaceToFreshUuids(createDefaultWorkspaceData(), true);
    const res = saveWorkspaceState(userKey, sample);
    if (!res.ok && res.error) {
      throw new Error(res.error);
    }
    setStorageWarning('');
    setData(sample);
  };

  const handleClearAllData = () => {
    const empty = createEmptyWorkspaceData();
    clearWorkspaceStorage(userKey);
    const res = saveWorkspaceState(userKey, empty);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
    } else {
      setStorageWarning('');
    }
    setData(empty);
    setDismissedReminderIds(new Set());
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await signOut();
  };

  const NAV_ITEMS: { id: WorkspaceRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: getNavLabel('dashboard', lang), icon: Compass },
    { id: 'schedule', label: getNavLabel('schedule', lang), icon: Calendar },
    { id: 'tasks', label: getNavLabel('tasks', lang), icon: ListTodo },
    { id: 'habits', label: getNavLabel('habits', lang), icon: Layers },
    { id: 'goals', label: getNavLabel('goals', lang), icon: Target },
    { id: 'analytics', label: getNavLabel('analytics', lang), icon: BarChart3 },
    { id: 'review', label: getNavLabel('review', lang), icon: BookOpen },
    { id: 'brand', label: getNavLabel('brand', lang), icon: Palette },
    { id: 'settings', label: getNavLabel('settings', lang), icon: Settings },
  ];

  const signOutText = loggingOut
    ? uiLabels.signingOut
    : isLocalAccount
      ? uiLabels.signOut
      : uiLabels.exitDemo;

  return (
    <motion.div
      key="dayflow-workspace"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      data-df-theme={route === 'brand' ? 'dark' : resolvedTheme}
      data-df-accent={data.settings.accentColor}
      data-df-density={data.settings.layoutDensity}
      className="df-workspace-shell relative z-10 min-h-screen flex flex-col md:flex-row text-[#F8FAFC]"
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col justify-between bg-[#071426]/95 backdrop-blur-md border-r border-white/10 transition-all duration-200 shrink-0 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
            {sidebarCollapsed ? (
              <div className="mx-auto">
                <DayflowSymbol
                  size={30}
                  polarity={route === 'brand' || resolvedTheme === 'dark' ? 'dark' : 'light'}
                />
              </div>
            ) : (
              <DayflowHorizontalLogo
                polarity={route === 'brand' || resolvedTheme === 'dark' ? 'dark' : 'light'}
                size="sm"
              />
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          <nav className="p-3 space-y-1 overflow-y-auto flex-1" aria-label="Primary sidebar navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0D1B30] text-[#F8FAFC] border border-white/10'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 border border-transparent'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#38BDF8]' : ''}`} />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3 shrink-0">
          <div className={`flex items-center gap-3 ${sidebarCollapsed ? 'justify-center' : ''}`}>
            {avatarDataUrl ? (
              <img
                src={avatarDataUrl}
                alt={displayName}
                className="w-9 h-9 rounded-xl object-cover border border-[#38BDF8]/30 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-[#2563EB]/20 border border-[#38BDF8]/30 flex items-center justify-center text-xs font-semibold text-[#38BDF8] shrink-0">
                {initials || 'DF'}
              </div>
            )}
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F8FAFC] truncate">{displayName}</p>
                <p className="text-[11px] text-[#94A3B8] truncate">{displayEmail}</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className={`w-full min-h-[40px] flex items-center gap-2.5 px-3 py-2 rounded-xl border border-white/10 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 transition-colors cursor-pointer ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>{signOutText}</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-8">
        {/* Dashboard Top Header */}
        <header className="sticky top-0 z-30 bg-[#071426]/90 backdrop-blur-md border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="md:hidden shrink-0">
                <DayflowSymbol
                  size={26}
                  polarity={route === 'brand' || resolvedTheme === 'dark' ? 'dark' : 'light'}
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-display font-semibold text-[#F8FAFC] truncate">
                  {greeting}, {displayName}
                </p>
                <p className="text-xs text-[#94A3B8] truncate">{formattedDate}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Notifications */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative min-w-[40px] min-h-[40px] rounded-xl border border-white/10 bg-[#0D1B30] hover:border-white/20 flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {(pendingNotifications.length > 0 || activeReminders.length > 0) && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#38BDF8]" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-[#0D1B30] p-4 shadow-2xl shadow-black/60 z-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-[#F8FAFC]">
                        {uiLabels.reminders}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#38BDF8]">
                        {pendingNotifications.length + activeReminders.length} active
                      </span>
                    </div>

                    {activeReminders.length > 0 && (
                      <div className="space-y-1.5 pb-2 border-b border-white/10 max-h-48 overflow-y-auto">
                        {activeReminders.map((rem) => (
                          <button
                            key={rem.activityId}
                            type="button"
                            onClick={() => {
                              setRoute(rem.targetRoute);
                              setNotifOpen(false);
                            }}
                            className="w-full text-left rounded-xl bg-[#2563EB]/15 border border-[#38BDF8]/35 px-3 py-2 text-xs hover:bg-[#2563EB]/25 transition-colors cursor-pointer"
                          >
                            <p className="font-medium text-[#F8FAFC] truncate">{rem.title}</p>
                            <p className="text-[11px] font-mono text-[#38BDF8] mt-0.5 truncate">
                              {rem.meta}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}

                    {pendingNotifications.length === 0 && activeReminders.length === 0 ? (
                      <div className="py-4 text-center space-y-1">
                        <CheckCircle2 className="w-5 h-5 text-[#38BDF8] mx-auto" />
                        <p className="text-xs text-[#94A3B8]">All scheduled items are completed.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-white/10">
                        {pendingNotifications.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setRoute(item.targetRoute);
                              setNotifOpen(false);
                            }}
                            className="w-full py-2.5 text-left hover:bg-white/[0.03] rounded-lg px-2 transition-colors cursor-pointer"
                          >
                            <p className="text-xs font-medium text-[#F8FAFC] truncate">{item.title}</p>
                            <p className="text-[11px] font-mono text-[#94A3B8] mt-0.5">{item.meta}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Access to Settings */}
              <button
                type="button"
                onClick={() => setRoute('settings')}
                aria-label="Open settings"
                className={`min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  route === 'settings'
                    ? 'border-[#38BDF8]/50 bg-[#2563EB]/20 text-[#38BDF8]'
                    : 'border-white/10 bg-[#0D1B30] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/20'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>

              {/* Profile Avatar Dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  aria-label="Account menu"
                  className="min-w-[40px] min-h-[40px] px-2 rounded-xl border border-white/10 bg-[#0D1B30] hover:border-[#38BDF8]/40 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  {avatarDataUrl ? (
                    <img
                      src={avatarDataUrl}
                      alt={displayName}
                      className="w-7 h-7 rounded-lg object-cover border border-[#38BDF8]/35"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-lg bg-[#2563EB]/25 border border-[#38BDF8]/35 flex items-center justify-center text-xs font-semibold text-[#38BDF8]">
                      {initials || 'DF'}
                    </span>
                  )}
                  <span className="hidden sm:inline text-xs font-medium text-[#F8FAFC] max-w-[120px] truncate">
                    {displayName}
                  </span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-white/15 bg-[#0D1B30] p-2 shadow-2xl shadow-black/60 z-50 space-y-1">
                    <div className="px-3 py-2 border-b border-white/10 mb-1">
                      <p className="text-xs font-medium text-[#F8FAFC] truncate">{displayName}</p>
                      <p className="text-[11px] text-[#94A3B8] truncate">{displayEmail}</p>
                      <p className="text-[10px] text-[#38BDF8] mt-0.5">{modeLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRoute('settings');
                        setProfileOpen(false);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs text-[#F8FAFC] hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#94A3B8]" />
                      <span>{uiLabels.settings}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRoute('brand');
                        setProfileOpen(false);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs text-[#F8FAFC] hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5 text-[#94A3B8]" />
                      <span>{uiLabels.brandKit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs text-red-200 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{signOutText}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Active In-App Reminder Banner */}
        {activeReminders.length > 0 && (
          <div className="bg-[#2563EB]/15 border-b border-[#38BDF8]/30 px-4 sm:px-8 py-2.5">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-[#F8FAFC]">
                <Bell className="w-4 h-4 text-[#38BDF8] shrink-0" />
                <span>
                  Reminder: <strong>{activeReminders[0].title}</strong> ({activeReminders[0].meta})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRoute(activeReminders[0].targetRoute)}
                  className="text-[#38BDF8] font-medium hover:underline cursor-pointer"
                >
                  Open
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = activeReminders[0];
                    setDismissedReminderIds((prev) => {
                      const next = new Set(prev);
                      next.add(target.activityId);
                      const saveRes = saveDismissedReminders(userKey, next);
                      if (!saveRes.ok && saveRes.error) {
                        setStorageWarning(saveRes.error);
                      }
                      return next;
                    });
                  }}
                  className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Local Storage Warning / Recovery Banner */}
        {storageWarning && (
          <div
            role="status"
            className="border-b px-4 sm:px-8 py-2.5 text-xs bg-amber-500/15 border-amber-400/30 text-amber-100"
          >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="leading-snug">{storageWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => setStorageWarning('')}
                aria-label="Dismiss storage notice"
                className="p-1 rounded-lg text-amber-200 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace Body */}
        {route === 'brand' ? (
          <div className="flex-1">
            <BrandShowcaseView embedded />
          </div>
        ) : (
          <main className="df-main-container flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
            {route === 'dashboard' && (
              <>
                {/* Quick Actions Toolbar */}
                <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2.5">
                  {[
                    {
                      label: uiLabels.addSchedule,
                      icon: Plus,
                      action: () => setActiveModal({ type: 'schedule', defaultDate: todayIso }),
                      primary: true,
                    },
                    {
                      label: uiLabels.addTask,
                      icon: ListTodo,
                      action: () => setActiveModal({ type: 'task' }),
                    },
                    {
                      label: uiLabels.addHabit,
                      icon: Layers,
                      action: () => setActiveModal({ type: 'habit' }),
                    },
                    {
                      label: uiLabels.addGoal,
                      icon: Target,
                      action: () => setActiveModal({ type: 'goal' }),
                    },
                    {
                      label: uiLabels.dailyReview,
                      icon: BookOpen,
                      action: () => setActiveModal({ type: 'review' }),
                    },
                  ].map((btn) => {
                    const Icon = btn.icon;
                    return (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={btn.action}
                        className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                          btn.primary
                            ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-[#F8FAFC]'
                            : 'bg-[#0D1B30]/90 border border-white/10 hover:border-[#38BDF8]/40 text-[#F8FAFC]'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 ${btn.primary ? '' : 'text-[#38BDF8]'}`} />
                        <span>{btn.label}</span>
                      </button>
                    );
                  })}
                </section>

                {/* Daily Overview Summary Cards */}
                <section aria-label="Daily overview" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5">
                    <p className="text-xs text-[#94A3B8]">Total Activities</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-2">
                      {overview.totalActivities}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-1">Scheduled today</p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5">
                    <p className="text-xs text-[#94A3B8]">Completed</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-2">
                      {overview.completedActivities}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-1">Finished blocks</p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5">
                    <p className="text-xs text-[#94A3B8]">Pending</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-2">
                      {overview.pendingActivities}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-1">Remaining today</p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5">
                    <p className="text-xs text-[#94A3B8]">Daily Productivity</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#38BDF8] mt-2">
                      {overview.productivityPct}%
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-1">All daily items</p>
                  </div>

                  <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5">
                    <p className="text-xs text-[#94A3B8]">Productive Hours</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#F8FAFC] mt-2">
                      {overview.productiveHours.toFixed(1)}h
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-1 tabular-nums">
                      Target {data.settings.dailyFocusTargetHours}h / day
                    </p>
                  </div>
                </section>

                {/* Task Manager Summary Strip */}
                <section
                  aria-label="Task metrics overview"
                  className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                    <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
                      Task Progress Summary
                    </h2>
                    <button
                      type="button"
                      onClick={() => setRoute('tasks')}
                      className="text-xs font-medium text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      Open Task Manager
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                      <p className="text-[11px] text-[#94A3B8]">Total Tasks</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
                        {overview.totalTasks}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                      <p className="text-[11px] text-[#94A3B8]">Completed Tasks</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#38BDF8] mt-0.5">
                        {overview.completedTasks}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                      <p className="text-[11px] text-[#94A3B8]">Pending Tasks</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
                        {overview.pendingTasks}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                      <p className="text-[11px] text-[#94A3B8]">Overdue Tasks</p>
                      <p
                        className={`font-mono text-lg font-semibold tabular-nums mt-0.5 ${
                          overview.overdueTasks > 0 ? 'text-rose-300' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {overview.overdueTasks}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                      <p className="text-[11px] text-[#94A3B8]">Task Completion</p>
                      <p className="font-mono text-lg font-semibold tabular-nums text-[#38BDF8] mt-0.5">
                        {overview.taskCompletionPct}%
                      </p>
                    </div>
                  </div>
                </section>

                {/* Compact Analytics Summary */}
                <DashboardAnalyticsSnapshot
                  data={data}
                  onOpenAnalytics={() => setRoute('analytics')}
                />

                {/* Primary Dashboard Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-6">
                    <ScheduleOverviewPanel
                      activities={todayActivities}
                      onAdd={() => setActiveModal({ type: 'schedule', defaultDate: todayIso })}
                      onEdit={(item) => setActiveModal({ type: 'schedule', item })}
                      onDelete={handleDeleteActivity}
                      onToggleComplete={handleToggleActivity}
                      onOpenCalendar={() => setRoute('schedule')}
                    />

                    <WeeklyProductivityChart
                      days={weekly.days}
                      averagePct={weekly.averagePct}
                      totalHours={weekly.totalHours}
                    />
                  </div>

                  <div className="lg:col-span-5 space-y-6">
                    <TaskOverviewPanel
                      tasks={data.tasks}
                      onToggleTask={handleToggleTask}
                      onAddTask={() => setActiveModal({ type: 'task' })}
                      onViewAllTasks={() => setRoute('tasks')}
                      onSelectTask={(task) => setDetailTaskId(task.id)}
                      onConvertToSchedule={handleConvertTaskToSchedule}
                    />

                    <HabitOverviewPanel
                      habits={data.habits}
                      onToggleHabitToday={handleToggleHabitToday}
                      onAddHabit={() => setActiveModal({ type: 'habit' })}
                      onViewHabits={() => setRoute('habits')}
                    />

                    <PersonalGoalsPanel
                      goals={data.goals}
                      tasks={data.tasks}
                      onAddGoal={() => setActiveModal({ type: 'goal' })}
                      onSelectGoal={(goal) => setDetailGoalId(goal.id)}
                      onViewAllGoals={() => setRoute('goals')}
                    />
                  </div>
                </div>

                {/* Compact Daily Reflection & Journal Summary */}
                <DashboardReflectionWidget
                  reviews={data.reviews}
                  onOpenJournal={(targetDate) => {
                    setReviewTargetDate(targetDate || todayIso);
                    setRoute('review');
                  }}
                />
              </>
            )}

            {route === 'schedule' && (
              <CalendarScheduleView
                activities={data.activities}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onAddActivity={(presetDate, presetStart, presetEnd) =>
                  setActiveModal({
                    type: 'schedule',
                    defaultDate: presetDate || selectedDate,
                    defaultStartTime: presetStart,
                    defaultEndTime: presetEnd,
                  })
                }
                onEditActivity={(item) => setActiveModal({ type: 'schedule', item })}
                onDeleteActivity={handleDeleteActivity}
                onToggleComplete={handleToggleActivity}
                browserNotifStatus={browserNotifStatus}
                onBrowserNotifChange={setBrowserNotifStatus}
              />
            )}

            {route === 'tasks' && (
              <TaskManagerView
                tasks={data.tasks}
                goals={data.goals}
                onAddTask={(defaultDueDate) =>
                  setActiveModal({ type: 'task', defaultDueDate })
                }
                onEditTask={(item) => setActiveModal({ type: 'task', item })}
                onDeleteTask={handleDeleteTask}
                onToggleTask={handleToggleTask}
                onChangeTaskStatus={handleChangeTaskStatus}
                onSelectTask={(task) => setDetailTaskId(task.id)}
                onConvertToSchedule={handleConvertTaskToSchedule}
              />
            )}

            {route === 'habits' && (
              <HabitTrackerView
                habits={data.habits}
                onAddHabit={(preset) => setActiveModal({ type: 'habit', preset })}
                onQuickCreateHabit={(payload) => handleSaveHabit(payload)}
                onEditHabit={(item) => setActiveModal({ type: 'habit', item })}
                onDeleteHabit={handleDeleteHabit}
                onToggleHabitDate={handleToggleHabitDate}
              />
            )}

            {route === 'goals' && (
              <PersonalGoalsView
                goals={data.goals}
                tasks={data.tasks}
                onAddGoal={() => setActiveModal({ type: 'goal' })}
                onEditGoal={(item) => setActiveModal({ type: 'goal', item })}
                onDeleteGoal={handleDeleteGoal}
                onSelectGoal={(goal) => setDetailGoalId(goal.id)}
                onToggleMilestone={handleToggleGoalMilestone}
              />
            )}

            {route === 'analytics' && (
              <AnalyticsView
                data={data}
                onNavigate={(target) => setRoute(target)}
              />
            )}

            {route === 'review' && (
              <DailyReviewJournalView
                data={data}
                initialDate={reviewTargetDate}
                onSaveReview={handleSaveReview}
                onDeleteReview={handleDeleteReview}
              />
            )}

            {route === 'settings' && (
              <SettingsView
                data={data}
                userEmail={session?.user.email || ''}
                accountName={accountName}
                accountCreatedAt={session?.user.createdAt}
                modeLabel={modeLabel}
                isLocalAccount={isLocalAccount}
                storageBytes={estimateWorkspaceStorageBytes(userKey)}
                browserNotifStatus={browserNotifStatus}
                onBrowserNotifChange={setBrowserNotifStatus}
                onUpdateSettings={handleUpdateSettings}
                onImportWorkspace={handleImportWorkspace}
                onResetSampleData={handleResetSampleData}
                onClearAllData={handleClearAllData}
                onUpdatePassword={isLocalAccount ? updatePassword : undefined}
                onSignOut={handleLogout}
              />
            )}
          </main>
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#071426]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 items-center px-1"
      >
        {[
          { id: 'dashboard' as const, label: 'Overview', icon: Compass },
          { id: 'schedule' as const, label: 'Calendar', icon: Calendar },
          { id: 'tasks' as const, label: 'Tasks', icon: ListTodo },
          { id: 'habits' as const, label: 'Habits', icon: Layers },
        ].map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setRoute(item.id);
                setMobileDrawerOpen(false);
              }}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-lg transition-colors cursor-pointer ${
                active ? 'text-[#38BDF8]' : 'text-[#94A3B8]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileDrawerOpen((o) => !o)}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-lg transition-colors cursor-pointer ${
            mobileDrawerOpen || ['goals', 'analytics', 'review', 'brand', 'settings'].includes(route)
              ? 'text-[#38BDF8]'
              : 'text-[#94A3B8]'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-medium">More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileDrawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div className="w-full rounded-t-3xl border-t border-white/15 bg-[#0D1B30] p-6 pb-8 space-y-4">
            <div className="flex items-center justify-between">
              <DayflowHorizontalLogo polarity="dark" size="sm" />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'goals' as const, label: getNavLabel('goals', lang), icon: Target },
                { id: 'analytics' as const, label: getNavLabel('analytics', lang), icon: BarChart3 },
                { id: 'review' as const, label: getNavLabel('review', lang), icon: BookOpen },
                { id: 'brand' as const, label: getNavLabel('brand', lang), icon: Palette },
                { id: 'settings' as const, label: getNavLabel('settings', lang), icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setRoute(item.id);
                      setMobileDrawerOpen(false);
                    }}
                    className={`min-h-[48px] px-4 py-3 rounded-xl border text-left text-xs font-medium flex items-center gap-2.5 cursor-pointer ${
                      route === item.id
                        ? 'bg-[#2563EB]/20 border-[#38BDF8]/40 text-[#F8FAFC]'
                        : 'bg-[#071426] border-white/10 text-[#94A3B8]'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#38BDF8] shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full min-h-[46px] rounded-xl border border-red-400/30 bg-red-500/10 text-xs font-medium text-red-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{signOutText}</span>
            </button>
          </div>
        </div>
      )}

      {/* Active CRUD & Quick Action Modals */}
      {activeModal?.type === 'schedule' && (
        <ScheduleActivityModal
          initial={activeModal.item}
          defaultDate={activeModal.defaultDate}
          defaultStartTime={activeModal.defaultStartTime}
          defaultEndTime={activeModal.defaultEndTime}
          defaultTitle={activeModal.defaultTitle}
          defaultDescription={activeModal.defaultDescription}
          defaultCategory={activeModal.defaultCategory}
          defaultPriority={activeModal.defaultPriority}
          existingActivities={data.activities}
          onClose={() => {
            setActiveModal(null);
            setConvertingTaskId(null);
          }}
          onSave={handleSaveActivity}
        />
      )}

      {activeModal?.type === 'task' && (
        <TaskModal
          initial={activeModal.item}
          defaultDueDate={activeModal.defaultDueDate}
          goals={data.goals}
          onClose={() => setActiveModal(null)}
          onSave={handleSaveTask}
        />
      )}

      {detailTask && (
        <TaskDetailModal
          task={detailTask}
          goals={data.goals}
          onClose={() => setDetailTaskId(null)}
          onEdit={(task) => setActiveModal({ type: 'task', item: task })}
          onDelete={handleDeleteTask}
          onUpdateTask={handleUpdateTask}
          onConvertToSchedule={handleConvertTaskToSchedule}
        />
      )}

      {activeModal?.type === 'habit' && (
        <HabitModal
          initial={activeModal.item}
          preset={activeModal.preset}
          onClose={() => setActiveModal(null)}
          onSave={handleSaveHabit}
        />
      )}

      {activeModal?.type === 'goal' && (
        <GoalModal
          initial={activeModal.item}
          onClose={() => setActiveModal(null)}
          onSave={handleSaveGoal}
        />
      )}

      {detailGoal && (
        <GoalDetailModal
          goal={detailGoal}
          tasks={data.tasks}
          onClose={() => setDetailGoalId(null)}
          onEdit={(goal) => setActiveModal({ type: 'goal', item: goal })}
          onDelete={handleDeleteGoal}
          onUpdateGoal={handleUpdateGoal}
          onToggleTask={handleToggleTask}
          onAssignTaskToGoal={handleAssignTaskToGoal}
        />
      )}

      {activeModal?.type === 'review' && (
        <DailyReviewModal
          summary={{
            ...overview,
            activeGoalsProgressPct: goalMetrics.overallProgress,
          }}
          existingToday={existingTodayReview}
          onClose={() => setActiveModal(null)}
          onOpenFullJournal={() => {
            setReviewTargetDate(todayIso);
            setRoute('review');
          }}
          onSave={handleSaveReview}
        />
      )}

    </motion.div>
  );
};
