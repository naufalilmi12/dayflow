export type ActivityCategory =
  | 'Personal'
  | 'Study'
  | 'Work'
  | 'Programming'
  | 'Health'
  | 'Worship'
  | 'Exercise'
  | 'Rest'
  | 'Other';

export type TaskCategory =
  | 'Personal'
  | 'Study'
  | 'Work'
  | 'Programming'
  | 'Health'
  | 'Finance'
  | 'Other';

export type ActivityPriority = 'High' | 'Medium' | 'Low';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type ReminderTiming = 5 | 10 | 15 | 30 | 60;

export interface ScheduleActivity {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm (24h)
  endTime: string; // HH:mm (24h)
  category: ActivityCategory;
  priority: ActivityPriority;
  completed: boolean;
  reminderEnabled: boolean;
  reminderMinutesBefore: ReminderTiming;
}

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  notes: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm (24h)
  priority: TaskPriority;
  category: TaskCategory;
  status: TaskStatus;
  completed: boolean;
  subtasks: SubtaskItem[];
  createdAt: string; // ISO datetime
  linkedActivityId?: string;
  linkedGoalId?: string;
}

export type HabitCategory =
  | 'Personal'
  | 'Study'
  | 'Programming'
  | 'Health'
  | 'Fitness'
  | 'Finance'
  | 'Worship'
  | 'Other';

export type HabitFrequency = 'Daily' | 'Specific Days' | 'Weekly';

export interface HabitItem {
  id: string;
  name: string;
  description: string;
  category: HabitCategory;
  frequency: HabitFrequency;
  /** Weekday indices 0 (Mon) through 6 (Sun) when scheduled */
  scheduledDays: number[];
  targetDaysPerWeek: number;
  /** Optional preferred reminder time in HH:mm (24h) or empty string */
  reminderTime: string;
  notes: string;
  /** Deduplicated sorted YYYY-MM-DD dates when the habit was completed */
  completedDates: string[];
  /** Creation date YYYY-MM-DD */
  createdAt: string;
  /** 7 booleans representing Monday (0) through Sunday (6) for the current week */
  weekHistory: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
}

export type GoalCategory =
  | 'Personal Development'
  | 'Education'
  | 'Career'
  | 'Programming'
  | 'Finance'
  | 'Health & Fitness'
  | 'Language Learning'
  | 'Other';

export type GoalPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type GoalStatus = 'Not Started' | 'In Progress' | 'Completed' | 'On Hold';

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
  notes: string;
  targetDate: string; // YYYY-MM-DD or ''
}

export interface GoalActivityEntry {
  id: string;
  message: string;
  timestamp: string; // ISO datetime
}

export interface PersonalGoal {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  startDate: string; // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
  priority: GoalPriority;
  status: GoalStatus;
  progress: number; // 0..100
  milestones: GoalMilestone[];
  notes: string;
  activityLog: GoalActivityEntry[];
  createdAt: string; // ISO datetime
}

export type JournalMood = 'Excellent' | 'Good' | 'Normal' | 'Bad' | 'Terrible';

export type JournalCategory =
  | 'Personal'
  | 'Work'
  | 'Study'
  | 'Programming'
  | 'Health'
  | 'Gratitude'
  | 'Mindset'
  | 'Other';

export interface DailyReflectionFields {
  highlightOfTheDay: string;
  biggestAchievement: string;
  biggestChallenge: string;
  lessonLearned: string;
  tomorrowsFocus: string;
}

export interface DailyReviewAnswers {
  accomplished: string;
  wentWell: string;
  challenges: string;
  learned: string;
  improveTomorrow: string;
  gratefulFor: string;
}

export interface DailyReviewEntry {
  id: string;
  date: string; // YYYY-MM-DD (one primary journal/review per date)
  title: string;
  content: string;
  mood: JournalMood;
  category: JournalCategory;
  tags: string[];
  reflection: DailyReflectionFields;
  reviewAnswers: DailyReviewAnswers;
  savedAt: string;
}

export type ThemeModePreference = 'dark' | 'light' | 'system';
export type AccentColorPreference = 'electric' | 'cyan' | 'indigo' | 'emerald';
export type LayoutDensityPreference = 'comfortable' | 'compact';
export type LanguagePreference = 'en' | 'id';
export type DateFormatPreference = 'MMM d, yyyy' | 'dd/MM/yyyy' | 'MM/dd/yyyy' | 'yyyy-MM-dd';
export type TimeFormatPreference = '24h' | '12h';
export type FirstDayOfWeekPreference = 'monday' | 'sunday';
export type NotificationSoundPreference = 'none' | 'chime' | 'pulse';
export type DailyReminderSchedulePreference = 'daily' | 'weekdays' | 'weekends';
export type WorkspaceDefaultRoute =
  | 'dashboard'
  | 'schedule'
  | 'tasks'
  | 'habits'
  | 'goals'
  | 'analytics'
  | 'review';

export interface NotificationPreferences {
  taskReminder: boolean;
  scheduleReminder: boolean;
  habitReminder: boolean;
  goalDeadlineReminder: boolean;
  dailyReviewReminder: boolean;
  reminderTime: string; // HH:mm
  soundPreference: NotificationSoundPreference;
  dailyReminderSchedule: DailyReminderSchedulePreference;
}

export interface WorkspaceSettings {
  displayNameOverride: string;
  profileEmailOverride: string;
  profileBio: string;
  avatarDataUrl: string;
  dailyFocusTargetHours: number;
  themeMode: ThemeModePreference;
  accentColor: AccentColorPreference;
  layoutDensity: LayoutDensityPreference;
  notifications: NotificationPreferences;
  language: LanguagePreference;
  dateFormat: DateFormatPreference;
  timeFormat: TimeFormatPreference;
  firstDayOfWeek: FirstDayOfWeekPreference;
  defaultDashboardView: WorkspaceDefaultRoute;
}

export interface HistoricalDaySnapshot {
  completionPct: number;
  productiveHours: number;
}

export interface WorkspaceData {
  activities: ScheduleActivity[];
  tasks: TaskItem[];
  habits: HabitItem[];
  goals: PersonalGoal[];
  reviews: DailyReviewEntry[];
  /** Stored Mon..Sun baseline snapshots for past days lacking live activity records */
  weekBaseline: Record<number, HistoricalDaySnapshot>;
  settings: WorkspaceSettings;
}

export interface WeeklyDayPoint {
  dayIndex: number; // 0 = Mon .. 6 = Sun
  label: string;
  fullLabel: string;
  completionPct: number;
  productiveHours: number;
  isToday: boolean;
  isFuture: boolean;
}
