package com.dayflow.app.data.model

import java.time.LocalDate

/**
 * Navigation routes for all 8 core DAYFLOW Android modules.
 */
enum class DayflowRoute {
    Dashboard,
    Schedule,
    Tasks,
    Habits,
    Goals,
    Analytics,
    Journal,
    Settings
}

enum class AuthMode {
    LOGIN,
    REGISTER
}

enum class AuthProvider {
    LOCAL_REGISTERED_ACCOUNT,
    LOCAL_GUEST_WORKSPACE
}

data class LocalUserAccount(
    val id: String,
    val fullName: String,
    val email: String,
    val passwordHash: String,
    val isGuestWorkspace: Boolean = false
)

data class AuthSession(
    val userId: String,
    val fullName: String,
    val email: String,
    val provider: AuthProvider,
    val sessionTokenHash: String = "",
    val lastActiveEpochMs: Long = System.currentTimeMillis()
)

enum class ActivityCategory(val label: String) {
    Personal("Personal"),
    Study("Study"),
    Work("Work"),
    Programming("Programming"),
    Health("Health"),
    Worship("Worship"),
    Exercise("Exercise"),
    Rest("Rest"),
    Other("Other")
}

enum class ActivityPriority(val label: String) {
    High("High"),
    Medium("Medium"),
    Low("Low")
}

data class ScheduleActivity(
    val id: String,
    val title: String,
    val description: String,
    val date: LocalDate,
    val startMinutes: Int, // minutes from midnight (0..1439)
    val endMinutes: Int,
    val category: ActivityCategory,
    val priority: ActivityPriority,
    val completed: Boolean
)

enum class TaskCategory(val label: String) {
    Personal("Personal"),
    Study("Study"),
    Work("Work"),
    Programming("Programming"),
    Health("Health"),
    Finance("Finance"),
    Other("Other")
}

enum class TaskPriority(val label: String, val weight: Int) {
    Low("Low", 1),
    Medium("Medium", 2),
    High("High", 3),
    Urgent("Urgent", 4)
}

enum class TaskStatus(val label: String) {
    TODO("To Do"),
    IN_PROGRESS("In Progress"),
    COMPLETED("Completed")
}

data class SubtaskItem(
    val id: String,
    val title: String,
    val completed: Boolean
)

data class TaskItem(
    val id: String,
    val title: String,
    val description: String,
    val dueDate: LocalDate,
    val dueTimeMinutes: Int,
    val priority: TaskPriority,
    val category: TaskCategory,
    val status: TaskStatus,
    val completed: Boolean,
    val subtasks: List<SubtaskItem>,
    val createdDate: LocalDate
)

enum class HabitCategory(val label: String) {
    Personal("Personal"),
    Study("Study"),
    Programming("Programming"),
    Health("Health"),
    Fitness("Fitness"),
    Finance("Finance"),
    Worship("Worship"),
    Other("Other")
}

enum class HabitFrequency(val label: String) {
    DAILY("Daily"),
    SPECIFIC_DAYS("Specific Days"),
    WEEKLY("Weekly")
}

data class HabitItem(
    val id: String,
    val name: String,
    val description: String,
    val category: HabitCategory,
    val frequency: HabitFrequency,
    /** Weekday indices 0 (Mon) through 6 (Sun) */
    val scheduledDays: Set<Int>,
    val targetDaysPerWeek: Int,
    val notes: String,
    val completedDates: Set<LocalDate>,
    val createdDate: LocalDate
)

data class HabitStats(
    val currentStreak: Int,
    val bestStreak: Int,
    val completionRatePct: Int,
    val completedToday: Boolean,
    val scheduledToday: Boolean,
    val completedThisWeek: Int
)

enum class GoalCategory(val label: String) {
    PERSONAL_DEVELOPMENT("Personal Development"),
    EDUCATION("Education"),
    CAREER("Career"),
    PROGRAMMING("Programming"),
    FINANCE("Finance"),
    HEALTH_FITNESS("Health & Fitness"),
    LANGUAGE_LEARNING("Language Learning"),
    OTHER("Other")
}

enum class GoalPriority(val label: String) {
    Low("Low"),
    Medium("Medium"),
    High("High"),
    Urgent("Urgent")
}

enum class GoalStatus(val label: String) {
    NOT_STARTED("Not Started"),
    IN_PROGRESS("In Progress"),
    COMPLETED("Completed"),
    ON_HOLD("On Hold")
}

data class GoalMilestone(
    val id: String,
    val title: String,
    val completed: Boolean
)

data class PersonalGoal(
    val id: String,
    val title: String,
    val description: String,
    val category: GoalCategory,
    val startDate: LocalDate,
    val targetDate: LocalDate,
    val priority: GoalPriority,
    val status: GoalStatus,
    val progressPct: Int,
    val milestones: List<GoalMilestone>,
    val notes: String
)

data class WeeklyProductivityPoint(
    val dayIndex: Int, // 0 = Mon .. 6 = Sun
    val shortLabel: String,
    val completionPct: Int,
    val productiveHours: Float,
    val isToday: Boolean,
    val isFuture: Boolean
)

data class DailyOverviewMetrics(
    val totalActivitiesToday: Int,
    val completedActivitiesToday: Int,
    val totalTasks: Int,
    val completedTasks: Int,
    val pendingTasks: Int,
    val overdueTasks: Int,
    val completedHabitsToday: Int,
    val scheduledHabitsToday: Int,
    val activeGoalsCount: Int,
    val avgGoalProgressPct: Int,
    val dailyProductivityPct: Int,
    val productiveHoursToday: Float
)

data class WorkspaceHeaderSummary(
    val profileName: String,
    val email: String,
    val greeting: String,
    val formattedDate: String,
    val isRegisteredAccount: Boolean
)

// ---------------- STAGE 16: ANALYTICS ----------------
enum class AnalyticsPeriod(val label: String, val days: Int) {
    DAYS_7("7 Days", 7),
    DAYS_30("30 Days", 30),
    DAYS_90("90 Days", 90)
}

data class AnalyticsPoint(
    val label: String,
    val completionPct: Int,
    val productiveHours: Float,
    val completedCount: Int,
    val isToday: Boolean
)

data class CategoryBreakdown(
    val label: String,
    val count: Int,
    val minutes: Int,
    val percentage: Int
)

data class AnalyticsSummary(
    val period: AnalyticsPeriod,
    val overallProductivityScore: Int,
    val dailyProductivityPct: Int,
    val weeklyAvgProductivityPct: Int,
    val totalTasks: Int,
    val completedTasks: Int,
    val inProgressTasks: Int,
    val todoTasks: Int,
    val overdueTasks: Int,
    val taskCompletionRatePct: Int,
    val totalHabits: Int,
    val activeHabitsTodayDone: Int,
    val activeHabitsTodayTotal: Int,
    val habitCompletionRatePct: Int,
    val bestHabitStreak: Int,
    val totalGoals: Int,
    val activeGoals: Int,
    val completedGoals: Int,
    val avgGoalProgressPct: Int,
    val totalScheduledMinutes: Int,
    val completedScheduledMinutes: Int,
    val journalEntriesCount: Int,
    val dailySeries: List<AnalyticsPoint>,
    val weeklySeries: List<AnalyticsPoint>,
    val activityDistribution: List<CategoryBreakdown>,
    val taskCategoryDistribution: List<CategoryBreakdown>,
    val performanceInsight: String
)

// ---------------- STAGE 16: DAILY JOURNAL & REVIEW ----------------
enum class JournalMood(val label: String, val score: Int) {
    EXCELLENT("Excellent", 5),
    GOOD("Good", 4),
    NORMAL("Normal", 3),
    BAD("Bad", 2),
    TERRIBLE("Terrible", 1)
}

enum class JournalCategory(val label: String) {
    PERSONAL("Personal"),
    WORK("Work"),
    STUDY("Study"),
    PROGRAMMING("Programming"),
    HEALTH("Health"),
    GRATITUDE("Gratitude"),
    MINDSET("Mindset"),
    OTHER("Other")
}

data class DailyReviewAnswers(
    val accomplished: String,
    val wentWell: String,
    val challenges: String,
    val learned: String,
    val improveTomorrow: String,
    val gratefulFor: String
)

data class JournalEntry(
    val id: String,
    val date: LocalDate,
    val title: String,
    val content: String,
    val mood: JournalMood,
    val category: JournalCategory,
    val tags: List<String>,
    val highlightOfDay: String,
    val incompleteTasksNote: String,
    val reviewAnswers: DailyReviewAnswers,
    val updatedAtLabel: String
)

// ---------------- STAGE 16: SETTINGS & NOTIFICATIONS ----------------
enum class ThemeModePreference(val label: String) {
    DARK("Dark Mode"),
    LIGHT("Light Mode"),
    SYSTEM("System Default")
}

enum class AccentColorPreference(val label: String) {
    ELECTRIC("Electric Blue"),
    CYAN("Cyan Accent"),
    INDIGO("Indigo"),
    EMERALD("Emerald")
}

enum class LayoutDensityPreference(val label: String) {
    COMFORTABLE("Comfortable"),
    COMPACT("Compact")
}

enum class NotificationSoundPreference(val label: String) {
    CHIME("Chime"),
    PULSE("Pulse"),
    SILENT("Silent")
}

enum class SessionLockTimeout(val label: String, val minutes: Int) {
    IMMEDIATE("Immediate", 0),
    MIN_5("5 Minutes", 5),
    MIN_15("15 Minutes", 15),
    OFF("Off", -1)
}

data class NotificationPreferences(
    val scheduleReminder: Boolean = true,
    val taskReminder: Boolean = true,
    val habitReminder: Boolean = true,
    val goalReminder: Boolean = true,
    val dailyReviewReminder: Boolean = false,
    val reminderTimeMinutes: Int = 20 * 60,
    val soundPreference: NotificationSoundPreference = NotificationSoundPreference.CHIME
)

data class WorkspaceSettings(
    val fullName: String,
    val email: String,
    val bio: String,
    val dailyFocusTargetHours: Float = 6.0f,
    val themeMode: ThemeModePreference = ThemeModePreference.DARK,
    val accentColor: AccentColorPreference = AccentColorPreference.ELECTRIC,
    val layoutDensity: LayoutDensityPreference = LayoutDensityPreference.COMFORTABLE,
    val sessionLockTimeout: SessionLockTimeout = SessionLockTimeout.MIN_5,
    val notifications: NotificationPreferences = NotificationPreferences()
)

data class NotificationStatusUi(
    val permissionGranted: Boolean = false,
    val scheduledCount: Int = 0,
    val statusMessage: String = "Checking Android notification permission..."
)

data class NotificationRecord(
    val id: String,
    val category: String,
    val channelId: String,
    val title: String,
    val message: String,
    val scheduledAtEpochMs: Long,
    val enabled: Boolean,
    val lastSyncedEpochMs: Long
)

data class ImportedWorkspaceBundle(
    val activities: List<ScheduleActivity>,
    val tasks: List<TaskItem>,
    val habits: List<HabitItem>,
    val goals: List<PersonalGoal>,
    val journals: List<JournalEntry>,
    val settings: WorkspaceSettings?,
    val schema: String = "dayflow-local-backup-v2",
    val exportedDate: String = LocalDate.now().toString()
)

data class BackupPreviewSummary(
    val schema: String,
    val exportedDate: String,
    val activitiesCount: Int,
    val tasksCount: Int,
    val habitsCount: Int,
    val goalsCount: Int,
    val journalsCount: Int,
    val hasSettings: Boolean,
    val rawJson: String
)
