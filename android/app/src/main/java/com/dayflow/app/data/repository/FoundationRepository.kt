package com.dayflow.app.data.repository

import com.dayflow.app.data.model.AccentColorPreference
import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.ActivityPriority
import com.dayflow.app.data.model.AnalyticsPeriod
import com.dayflow.app.data.model.AnalyticsPoint
import com.dayflow.app.data.model.AnalyticsSummary
import com.dayflow.app.data.model.AuthProvider
import com.dayflow.app.data.model.AuthSession
import com.dayflow.app.data.model.CategoryBreakdown
import com.dayflow.app.data.model.DailyOverviewMetrics
import com.dayflow.app.data.model.DailyReviewAnswers
import com.dayflow.app.data.model.GoalCategory
import com.dayflow.app.data.model.GoalMilestone
import com.dayflow.app.data.model.GoalPriority
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.model.HabitCategory
import com.dayflow.app.data.model.HabitFrequency
import com.dayflow.app.data.model.HabitItem
import com.dayflow.app.data.model.HabitStats
import com.dayflow.app.data.model.ImportedWorkspaceBundle
import com.dayflow.app.data.model.JournalCategory
import com.dayflow.app.data.model.JournalEntry
import com.dayflow.app.data.model.JournalMood
import com.dayflow.app.data.model.LayoutDensityPreference
import com.dayflow.app.data.model.NotificationPreferences
import com.dayflow.app.data.model.PersonalGoal
import com.dayflow.app.data.model.ScheduleActivity
import com.dayflow.app.data.model.SubtaskItem
import com.dayflow.app.data.model.TaskCategory
import com.dayflow.app.data.model.TaskItem
import com.dayflow.app.data.model.TaskPriority
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.data.model.ThemeModePreference
import com.dayflow.app.data.model.WeeklyProductivityPoint
import com.dayflow.app.data.model.WorkspaceHeaderSummary
import com.dayflow.app.data.model.WorkspaceSettings
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.time.temporal.TemporalAdjusters
import java.util.Locale
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Local-only repository for DAYFLOW Android Native.
 * All features compute directly from local application state with zero cloud/Supabase/Firebase services.
 */
interface FoundationRepository {
    fun getHeaderSummary(
        session: AuthSession?,
        settings: WorkspaceSettings?,
        nowTime: LocalTime = LocalTime.now(),
        today: LocalDate = LocalDate.now()
    ): WorkspaceHeaderSummary

    fun getInitialActivities(today: LocalDate = LocalDate.now()): List<ScheduleActivity>
    fun getInitialTasks(today: LocalDate = LocalDate.now()): List<TaskItem>
    fun getInitialHabits(today: LocalDate = LocalDate.now()): List<HabitItem>
    fun getInitialGoals(today: LocalDate = LocalDate.now()): List<PersonalGoal>
    fun getInitialJournalEntries(today: LocalDate = LocalDate.now()): List<JournalEntry>
    fun getInitialSettings(session: AuthSession?): WorkspaceSettings
}

class LocalFoundationRepository : FoundationRepository {

    override fun getHeaderSummary(
        session: AuthSession?,
        settings: WorkspaceSettings?,
        nowTime: LocalTime,
        today: LocalDate
    ): WorkspaceHeaderSummary {
        val greeting = when (nowTime.hour) {
            in 5..11 -> "Good Morning"
            in 12..16 -> "Good Afternoon"
            else -> "Good Evening"
        }
        val formattedDate = today.format(
            DateTimeFormatter.ofPattern("EEEE, MMM d, yyyy", Locale.ENGLISH)
        )
        val profileName = settings?.fullName?.takeIf { it.isNotBlank() }
            ?: session?.fullName
            ?: "DAYFLOW Workspace"
        val profileEmail = settings?.email?.takeIf { it.isNotBlank() }
            ?: session?.email
            ?: ""

        return WorkspaceHeaderSummary(
            profileName = profileName,
            email = profileEmail,
            greeting = greeting,
            formattedDate = formattedDate,
            isRegisteredAccount = session?.provider == AuthProvider.LOCAL_REGISTERED_ACCOUNT
        )
    }

    override fun getInitialActivities(today: LocalDate): List<ScheduleActivity> {
        val tomorrow = today.plusDays(1)
        val yesterday = today.minusDays(1)
        val twoDaysAgo = today.minusDays(2)
        return listOf(
            ScheduleActivity(
                id = "act_1",
                title = "Morning Prayer & Reflection",
                description = "Start the day calm and intentional before checking notifications.",
                date = today,
                startMinutes = 6 * 60,
                endMinutes = 6 * 60 + 30,
                category = ActivityCategory.Worship,
                priority = ActivityPriority.High,
                completed = true
            ),
            ScheduleActivity(
                id = "act_2",
                title = "Mobility Flow & Morning Run",
                description = "30-minute tempo run followed by core stretching.",
                date = today,
                startMinutes = 7 * 60,
                endMinutes = 8 * 60,
                category = ActivityCategory.Exercise,
                priority = ActivityPriority.Medium,
                completed = true
            ),
            ScheduleActivity(
                id = "act_3",
                title = "Kotlin Compose Architecture Sprint",
                description = "Migrate DAYFLOW screens, components, and ViewModel state.",
                date = today,
                startMinutes = 9 * 60,
                endMinutes = 11 * 60 + 30,
                category = ActivityCategory.Programming,
                priority = ActivityPriority.High,
                completed = true
            ),
            ScheduleActivity(
                id = "act_4",
                title = "Product Roadmap & Priorities Sync",
                description = "Review weekly milestones and unblock deliverables.",
                date = today,
                startMinutes = 13 * 60 + 30,
                endMinutes = 15 * 60,
                category = ActivityCategory.Work,
                priority = ActivityPriority.Medium,
                completed = false
            ),
            ScheduleActivity(
                id = "act_5",
                title = "System Design Reading Session",
                description = "Summarize local-first mobile storage and Room patterns.",
                date = today,
                startMinutes = 16 * 60 + 30,
                endMinutes = 18 * 60,
                category = ActivityCategory.Study,
                priority = ActivityPriority.Medium,
                completed = false
            ),
            ScheduleActivity(
                id = "act_6",
                title = "Evening Unwind & Rest",
                description = "Screen-free reading and sleep wind-down.",
                date = today,
                startMinutes = 21 * 60,
                endMinutes = 22 * 60,
                category = ActivityCategory.Rest,
                priority = ActivityPriority.Low,
                completed = false
            ),
            ScheduleActivity(
                id = "act_7",
                title = "UI Component Accessibility Pass",
                description = "Verify touch targets and contrast across mobile screens.",
                date = tomorrow,
                startMinutes = 10 * 60,
                endMinutes = 11 * 60 + 30,
                category = ActivityCategory.Programming,
                priority = ActivityPriority.High,
                completed = false
            ),
            ScheduleActivity(
                id = "act_8",
                title = "Weekly Planning & Reset",
                description = "Map focus blocks for the current week.",
                date = yesterday,
                startMinutes = 8 * 60 + 30,
                endMinutes = 10 * 60,
                category = ActivityCategory.Personal,
                priority = ActivityPriority.Medium,
                completed = true
            ),
            ScheduleActivity(
                id = "act_9",
                title = "Deep Code Review & Refactoring",
                description = "Clean up navigation routes and reusable UI tiles.",
                date = twoDaysAgo,
                startMinutes = 14 * 60,
                endMinutes = 16 * 60,
                category = ActivityCategory.Programming,
                priority = ActivityPriority.High,
                completed = true
            )
        )
    }

    override fun getInitialTasks(today: LocalDate): List<TaskItem> {
        return listOf(
            TaskItem(
                id = "tsk_1",
                title = "Finalize Q4 personal growth milestones",
                description = "Consolidate deep work targets, reading habits, and fitness schedule.",
                dueDate = today,
                dueTimeMinutes = 11 * 60,
                priority = TaskPriority.High,
                category = TaskCategory.Personal,
                status = TaskStatus.COMPLETED,
                completed = true,
                subtasks = listOf(
                    SubtaskItem("sub_1", "Audit November habit consistency", true),
                    SubtaskItem("sub_2", "Set weekly deep-work quota", true)
                ),
                createdDate = today.minusDays(3)
            ),
            TaskItem(
                id = "tsk_2",
                title = "Build Jetpack Compose Analytics & Journal modules",
                description = "Implement Canvas charts, reflection review fields, and Android notifications.",
                dueDate = today,
                dueTimeMinutes = 17 * 60,
                priority = TaskPriority.Urgent,
                category = TaskCategory.Programming,
                status = TaskStatus.IN_PROGRESS,
                completed = false,
                subtasks = listOf(
                    SubtaskItem("sub_3", "Design Canvas productivity charts", true),
                    SubtaskItem("sub_4", "Wire Daily Journal & Review editor", true),
                    SubtaskItem("sub_5", "Verify notification permissions & settings", false)
                ),
                createdDate = today.minusDays(1)
            ),
            TaskItem(
                id = "tsk_3",
                title = "Review monthly personal budget & savings",
                description = "Categorize recurring expenses and allocate emergency reserve.",
                dueDate = today.plusDays(1),
                dueTimeMinutes = 18 * 60,
                priority = TaskPriority.Medium,
                category = TaskCategory.Finance,
                status = TaskStatus.TODO,
                completed = false,
                subtasks = listOf(
                    SubtaskItem("sub_6", "Check monthly subscriptions", false),
                    SubtaskItem("sub_7", "Update savings ledger", false)
                ),
                createdDate = today.minusDays(2)
            ),
            TaskItem(
                id = "tsk_4",
                title = "Prepare architecture notes for mobile offline storage",
                description = "Compare Room relational tables vs DataStore preferences for Stage 17.",
                dueDate = today.minusDays(1),
                dueTimeMinutes = 15 * 60,
                priority = TaskPriority.High,
                category = TaskCategory.Study,
                status = TaskStatus.TODO,
                completed = false,
                subtasks = emptyList(),
                createdDate = today.minusDays(4)
            ),
            TaskItem(
                id = "tsk_5",
                title = "Schedule preventive dental & wellness check",
                description = "Book morning appointment slot before focus hours.",
                dueDate = today.plusDays(3),
                dueTimeMinutes = 10 * 60,
                priority = TaskPriority.Low,
                category = TaskCategory.Health,
                status = TaskStatus.TODO,
                completed = false,
                subtasks = emptyList(),
                createdDate = today
            )
        )
    }

    override fun getInitialHabits(today: LocalDate): List<HabitItem> {
        return listOf(
            HabitItem(
                id = "hab_1",
                name = "Wake Up Early",
                description = "Start the morning ahead of schedule with quiet focus and hydration.",
                category = HabitCategory.Personal,
                frequency = HabitFrequency.DAILY,
                scheduledDays = setOf(0, 1, 2, 3, 4, 5, 6),
                targetDaysPerWeek = 7,
                notes = "Keep phone outside bedroom.",
                completedDates = setOf(
                    today,
                    today.minusDays(1),
                    today.minusDays(2),
                    today.minusDays(3),
                    today.minusDays(4),
                    today.minusDays(5)
                ),
                createdDate = today.minusDays(10)
            ),
            HabitItem(
                id = "hab_2",
                name = "Study Programming",
                description = "Daily Kotlin, Compose architecture, and clean code practice.",
                category = HabitCategory.Programming,
                frequency = HabitFrequency.DAILY,
                scheduledDays = setOf(0, 1, 2, 3, 4, 5, 6),
                targetDaysPerWeek = 7,
                notes = "Focus on building real modules.",
                completedDates = setOf(
                    today,
                    today.minusDays(1),
                    today.minusDays(2),
                    today.minusDays(4)
                ),
                createdDate = today.minusDays(8)
            ),
            HabitItem(
                id = "hab_3",
                name = "Strength & Mobility Workout",
                description = "4x weekly resistance training or tempo cardio session.",
                category = HabitCategory.Fitness,
                frequency = HabitFrequency.SPECIFIC_DAYS,
                scheduledDays = setOf(0, 2, 4, 5),
                targetDaysPerWeek = 4,
                notes = "Focus on posture & recovery.",
                completedDates = setOf(
                    today.minusDays(1),
                    today.minusDays(3),
                    today.minusDays(5)
                ),
                createdDate = today.minusDays(9)
            ),
            HabitItem(
                id = "hab_4",
                name = "Evening Reflection & Reading",
                description = "Read 20 pages and log daily gratitude.",
                category = HabitCategory.Study,
                frequency = HabitFrequency.WEEKLY,
                scheduledDays = setOf(0, 1, 2, 3, 4, 5, 6),
                targetDaysPerWeek = 5,
                notes = "Capture 2 key takeaways.",
                completedDates = setOf(
                    today.minusDays(1),
                    today.minusDays(2),
                    today.minusDays(4)
                ),
                createdDate = today.minusDays(7)
            )
        )
    }

    override fun getInitialGoals(today: LocalDate): List<PersonalGoal> {
        val m1 = listOf(
            GoalMilestone("ms_1", "Audit React web components & Brand Kit", true),
            GoalMilestone("ms_2", "Establish Kotlin Compose foundation & navigation", true),
            GoalMilestone("ms_3", "Migrate Dashboard, Schedule, Tasks, Habits, Goals UI", true),
            GoalMilestone("ms_4", "Implement Analytics, Journal, Settings & Notifications", true),
            GoalMilestone("ms_5", "Finalize permanent Room persistence & release QA", false)
        )
        val m2 = listOf(
            GoalMilestone("ms_6", "Run 15 km cumulative tempo per week", true),
            GoalMilestone("ms_7", "Complete 12 mobility & strength sessions", false),
            GoalMilestone("ms_8", "Maintain 7.5h average sleep schedule", false)
        )
        val m3 = listOf(
            GoalMilestone("ms_9", "Build 6-month emergency savings buffer", true),
            GoalMilestone("ms_10", "Automate monthly index allocation", true),
            GoalMilestone("ms_11", "Eliminate unused recurring subscriptions", true)
        )
        return listOf(
            PersonalGoal(
                id = "goal_1",
                title = "Launch DAYFLOW Android Native App",
                description = "Migrate full personal productivity workspace to Kotlin + Jetpack Compose with local-first architecture.",
                category = GoalCategory.PROGRAMMING,
                startDate = today.minusDays(14),
                targetDate = today.plusDays(21),
                priority = GoalPriority.Urgent,
                status = GoalStatus.IN_PROGRESS,
                progressPct = computeMilestoneProgress(m1),
                milestones = m1,
                notes = "Keep Brand Kit navy & cyan palette consistent across all screens."
            ),
            PersonalGoal(
                id = "goal_2",
                title = "Build Consistent Athletic Endurance",
                description = "Sustain four structured workouts per week and clean sleep hygiene.",
                category = GoalCategory.HEALTH_FITNESS,
                startDate = today.minusDays(10),
                targetDate = today.plusDays(35),
                priority = GoalPriority.High,
                status = GoalStatus.IN_PROGRESS,
                progressPct = computeMilestoneProgress(m2),
                milestones = m2,
                notes = "Prioritize consistency over peak intensity."
            ),
            PersonalGoal(
                id = "goal_3",
                title = "Q4 Personal Finance Clarity",
                description = "Zero untracked subscriptions and structured savings milestone.",
                category = GoalCategory.FINANCE,
                startDate = today.minusDays(30),
                targetDate = today.minusDays(1),
                priority = GoalPriority.Medium,
                status = GoalStatus.COMPLETED,
                progressPct = computeMilestoneProgress(m3),
                milestones = m3,
                notes = "Completed ahead of year-end review."
            )
        )
    }

    override fun getInitialJournalEntries(today: LocalDate): List<JournalEntry> {
        return listOf(
            JournalEntry(
                id = "jrn_1",
                date = today,
                title = "Focused Compose Migration & Energy Check",
                content = "Kept the morning screen-free before 07:00 and completed the deep work sprint cleanly. Having a single local workspace for schedule, tasks, and habits noticeably lowered context switching.",
                mood = JournalMood.GOOD,
                category = JournalCategory.PROGRAMMING,
                tags = listOf("deep-work", "compose", "momentum"),
                highlightOfDay = "Finished the morning Kotlin sprint before noon with zero distractions.",
                incompleteTasksNote = "Still wrapping up Stage 16 Analytics, Journal & Notification polish plus overdue offline storage notes.",
                reviewAnswers = DailyReviewAnswers(
                    accomplished = "Completed morning run, architecture sprint, and finalized Q4 milestones.",
                    wentWell = "Protected the 09:00–11:30 focus block and checked off both morning habits.",
                    challenges = "Afternoon context switches delayed reading the offline storage summary.",
                    learned = "Keeping state transformations pure in ViewModel makes Analytics charts automatically reactive.",
                    improveTomorrow = "Tackle the oldest overdue task during the very first 45 minutes after breakfast.",
                    gratefulFor = "Consistent health, steady energy, and uninterrupted morning quiet."
                ),
                updatedAtLabel = "Today · 18:45"
            ),
            JournalEntry(
                id = "jrn_2",
                date = today.minusDays(1),
                title = "Weekly Planning & Habit Reset",
                content = "Mapped out key priorities for the week and trimmed low-impact commitments so deep focus sessions stay protected.",
                mood = JournalMood.EXCELLENT,
                category = JournalCategory.MINDSET,
                tags = listOf("planning", "clarity"),
                highlightOfDay = "Aligned weekly habits with realistic morning energy windows.",
                incompleteTasksNote = "Deferred budget audit to tomorrow evening.",
                reviewAnswers = DailyReviewAnswers(
                    accomplished = "Organized weekly schedule blocks and cleared inbox backlog.",
                    wentWell = "Workout and evening reading both completed on time.",
                    challenges = "Overestimated afternoon energy after lunch.",
                    learned = "Scheduling creative tasks before noon raises completion rates significantly.",
                    improveTomorrow = "Keep lunch light and take a 15-minute walk before 13:30 sync.",
                    gratefulFor = "Supportive routines and peaceful evening downtime."
                ),
                updatedAtLabel = "Yesterday · 21:10"
            ),
            JournalEntry(
                id = "jrn_3",
                date = today.minusDays(3),
                title = "Midweek Review & Recovery",
                content = "Felt slightly stretched midweek after back-to-back sessions, so intentionally shifted evening blocks toward rest and hydration.",
                mood = JournalMood.NORMAL,
                category = JournalCategory.HEALTH,
                tags = listOf("recovery", "balance"),
                highlightOfDay = "Recognized fatigue early and protected 8 hours of sleep.",
                incompleteTasksNote = "Moved system design notes to the weekend study block.",
                reviewAnswers = DailyReviewAnswers(
                    accomplished = "Completed core code refactoring and maintained Wake Up Early streak.",
                    wentWell = "Paused non-urgent tasks instead of forcing late-night work.",
                    challenges = "Fatigue around 16:00 slowed down technical reading.",
                    learned = "Recovery blocks are productivity multipliers, not wasted time.",
                    improveTomorrow = "Keep buffer gaps of 15 minutes between afternoon sessions.",
                    gratefulFor = "Flexibility to adjust pace when energy dips."
                ),
                updatedAtLabel = "${today.minusDays(3)} · 20:30"
            )
        )
    }

    override fun getInitialSettings(session: AuthSession?): WorkspaceSettings {
        return WorkspaceSettings(
            fullName = session?.fullName ?: "DAYFLOW User",
            email = session?.email ?: "",
            bio = "Building intentional daily focus, steady habits, and meaningful long-term milestones.",
            dailyFocusTargetHours = 6.0f,
            themeMode = ThemeModePreference.DARK,
            accentColor = AccentColorPreference.ELECTRIC,
            layoutDensity = LayoutDensityPreference.COMFORTABLE,
            notifications = NotificationPreferences()
        )
    }

    companion object {
        fun weekdayIndex(date: LocalDate): Int = date.dayOfWeek.value - 1

        fun startOfWeekMonday(date: LocalDate): LocalDate =
            date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))

        fun isTaskOverdue(
            task: TaskItem,
            today: LocalDate = LocalDate.now(),
            nowTime: LocalTime = LocalTime.now()
        ): Boolean {
            if (task.completed || task.status == TaskStatus.COMPLETED) return false
            if (task.dueDate.isBefore(today)) return true
            if (task.dueDate.isAfter(today)) return false
            val nowMins = nowTime.hour * 60 + nowTime.minute
            return task.dueTimeMinutes < nowMins
        }

        fun isHabitScheduledOnDate(habit: HabitItem, date: LocalDate): Boolean {
            return when (habit.frequency) {
                HabitFrequency.DAILY, HabitFrequency.WEEKLY -> true
                HabitFrequency.SPECIFIC_DAYS -> habit.scheduledDays.contains(weekdayIndex(date))
            }
        }

        fun computeHabitStats(habit: HabitItem, today: LocalDate = LocalDate.now()): HabitStats {
            val completedToday = habit.completedDates.contains(today)
            val scheduledToday = isHabitScheduledOnDate(habit, today)
            val start = listOfNotNull(habit.createdDate, habit.completedDates.minOrNull()).minOrNull()
                ?.let { if (it.isAfter(today)) today else it } ?: today

            var runningStreak = 0
            var bestStreak = 0
            var scheduledTotal = 0
            var scheduledDone = 0

            val currentWeekMon = startOfWeekMonday(today)
            var cursor = start
            var safety = 0
            while (!cursor.isAfter(today) && safety < 1100) {
                safety++
                val isDone = habit.completedDates.contains(cursor)
                if (habit.frequency == HabitFrequency.WEEKLY) {
                    if (isDone) {
                        runningStreak++
                        if (runningStreak > bestStreak) bestStreak = runningStreak
                    } else {
                        val cMon = startOfWeekMonday(cursor)
                        val weekDone = habit.completedDates.count { !it.isBefore(cMon) && !it.isAfter(cMon.plusDays(6)) }
                        if (cMon.isBefore(currentWeekMon) && weekDone < habit.targetDaysPerWeek) {
                            runningStreak = 0
                        }
                    }
                } else {
                    val scheduled = isHabitScheduledOnDate(habit, cursor)
                    if (isDone) {
                        runningStreak++
                        if (runningStreak > bestStreak) bestStreak = runningStreak
                        scheduledTotal++
                        scheduledDone++
                    } else if (scheduled) {
                        scheduledTotal++
                        if (cursor.isBefore(today)) {
                            runningStreak = 0
                        }
                    }
                }
                cursor = cursor.plusDays(1)
            }

            val ratePct = if (habit.frequency == HabitFrequency.WEEKLY) {
                var expected = 0
                var mCursor = startOfWeekMonday(start)
                var weekSafety = 0
                while (!mCursor.isAfter(currentWeekMon) && weekSafety < 160) {
                    weekSafety++
                    val rStart = if (mCursor.isBefore(start)) start else mCursor
                    val wEnd = mCursor.plusDays(6)
                    val rEnd = if (wEnd.isAfter(today)) today else wEnd
                    val daysInScope = (rEnd.toEpochDay() - rStart.toEpochDay() + 1).toInt().coerceIn(0, 7)
                    expected += min(habit.targetDaysPerWeek, daysInScope)
                    mCursor = mCursor.plusDays(7)
                }
                val doneUpToToday = habit.completedDates.count { !it.isAfter(today) }
                if (expected > 0) min(100, ((doneUpToToday.toFloat() / expected) * 100f).roundToInt()) else 0
            } else {
                if (scheduledTotal > 0) min(100, ((scheduledDone.toFloat() / scheduledTotal) * 100f).roundToInt()) else 0
            }

            val weekEnd = currentWeekMon.plusDays(6)
            val completedThisWeek = habit.completedDates.count { !it.isBefore(currentWeekMon) && !it.isAfter(weekEnd) }

            return HabitStats(
                currentStreak = runningStreak,
                bestStreak = bestStreak,
                completionRatePct = ratePct,
                completedToday = completedToday,
                scheduledToday = scheduledToday,
                completedThisWeek = completedThisWeek
            )
        }

        fun computeMilestoneProgress(milestones: List<GoalMilestone>, fallback: Int = 0): Int {
            if (milestones.isEmpty()) return fallback.coerceIn(0, 100)
            val done = milestones.count { it.completed }
            return ((done.toFloat() / milestones.size) * 100f).roundToInt()
        }

        fun reconcileGoalMilestones(goal: PersonalGoal, nextMilestones: List<GoalMilestone>): PersonalGoal {
            val nextProgress = computeMilestoneProgress(nextMilestones, goal.progressPct)
            val nextStatus = when {
                nextMilestones.isNotEmpty() && nextMilestones.all { it.completed } -> GoalStatus.COMPLETED
                goal.status == GoalStatus.COMPLETED && nextMilestones.any { !it.completed } -> GoalStatus.IN_PROGRESS
                goal.status == GoalStatus.NOT_STARTED && nextMilestones.any { it.completed } -> GoalStatus.IN_PROGRESS
                else -> goal.status
            }
            return goal.copy(
                milestones = nextMilestones,
                progressPct = nextProgress,
                status = nextStatus
            )
        }

        fun findOverlappingActivities(
            activities: List<ScheduleActivity>,
            date: LocalDate,
            startMinutes: Int,
            endMinutes: Int,
            excludeId: String? = null
        ): List<ScheduleActivity> {
            if (endMinutes <= startMinutes) return emptyList()
            return activities.filter { item ->
                item.id != excludeId &&
                    item.date == date &&
                    startMinutes < item.endMinutes &&
                    endMinutes > item.startMinutes
            }
        }

        fun computeDailyOverview(
            activities: List<ScheduleActivity>,
            tasks: List<TaskItem>,
            habits: List<HabitItem>,
            goals: List<PersonalGoal>,
            today: LocalDate = LocalDate.now()
        ): DailyOverviewMetrics {
            val todayActs = activities.filter { it.date == today }
            val completedActs = todayActs.filter { it.completed }
            val todayAndPastTasks = tasks.filter { !it.dueDate.isAfter(today) }
            val completedTodayTasks = todayAndPastTasks.count { it.completed || it.status == TaskStatus.COMPLETED }
            val scheduledHabits = habits.filter { isHabitScheduledOnDate(it, today) }
            val completedHabitsToday = scheduledHabits.count { it.completedDates.contains(today) }

            val trackedTotal = todayActs.size + todayAndPastTasks.size + scheduledHabits.size
            val trackedDone = completedActs.size + completedTodayTasks + completedHabitsToday
            val dailyProductivityPct = if (trackedTotal > 0) ((trackedDone.toFloat() / trackedTotal) * 100f).roundToInt() else 0

            val productiveHours = completedActs.sumOf {
                ((it.endMinutes - it.startMinutes).coerceAtLeast(0)) / 60.0
            }.toFloat()

            val activeGoals = goals.filter { it.status != GoalStatus.COMPLETED && it.status != GoalStatus.ON_HOLD }
            val avgGoalProgress = if (goals.isNotEmpty()) {
                goals.map { it.progressPct }.average().roundToInt()
            } else 0

            return DailyOverviewMetrics(
                totalActivitiesToday = todayActs.size,
                completedActivitiesToday = completedActs.size,
                totalTasks = tasks.size,
                completedTasks = tasks.count { it.completed || it.status == TaskStatus.COMPLETED },
                pendingTasks = tasks.count { !it.completed && it.status != TaskStatus.COMPLETED },
                overdueTasks = tasks.count { isTaskOverdue(it, today) },
                completedHabitsToday = completedHabitsToday,
                scheduledHabitsToday = scheduledHabits.size,
                activeGoalsCount = activeGoals.size,
                avgGoalProgressPct = avgGoalProgress,
                dailyProductivityPct = dailyProductivityPct,
                productiveHoursToday = (productiveHours * 10f).roundToInt() / 10f
            )
        }

        fun computeWeeklyPoints(
            activities: List<ScheduleActivity>,
            overview: DailyOverviewMetrics,
            today: LocalDate = LocalDate.now()
        ): List<WeeklyProductivityPoint> {
            val labels = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
            val monday = startOfWeekMonday(today)
            val todayIdx = weekdayIndex(today)

            return labels.mapIndexed { idx, label ->
                when {
                    idx == todayIdx -> WeeklyProductivityPoint(
                        dayIndex = idx,
                        shortLabel = label,
                        completionPct = overview.dailyProductivityPct,
                        productiveHours = overview.productiveHoursToday,
                        isToday = true,
                        isFuture = false
                    )
                    idx > todayIdx -> WeeklyProductivityPoint(
                        dayIndex = idx,
                        shortLabel = label,
                        completionPct = 0,
                        productiveHours = 0f,
                        isToday = false,
                        isFuture = true
                    )
                    else -> {
                        val dayDate = monday.plusDays(idx.toLong())
                        val dayActs = activities.filter { it.date == dayDate }
                        val done = dayActs.filter { it.completed }
                        val pct = if (dayActs.isNotEmpty()) ((done.size.toFloat() / dayActs.size) * 100f).roundToInt() else 0
                        val hrs = done.sumOf { ((it.endMinutes - it.startMinutes).coerceAtLeast(0)) / 60.0 }.toFloat()
                        WeeklyProductivityPoint(idx, label, pct, (hrs * 10f).roundToInt() / 10f, false, false)
                    }
                }
            }
        }

        /**
         * Derives every Stage 16 Analytics metric directly from real application data.
         */
        fun computeAnalyticsSummary(
            activities: List<ScheduleActivity>,
            tasks: List<TaskItem>,
            habits: List<HabitItem>,
            goals: List<PersonalGoal>,
            journalEntries: List<JournalEntry>,
            period: AnalyticsPeriod,
            overview: DailyOverviewMetrics,
            today: LocalDate = LocalDate.now()
        ): AnalyticsSummary {
            val startDate = today.minusDays((period.days - 1).toLong())
            val periodActivities = activities.filter { !it.date.isBefore(startDate) && !it.date.isAfter(today) }

            val completedTasks = tasks.count { it.completed || it.status == TaskStatus.COMPLETED }
            val inProgressTasks = tasks.count { !it.completed && it.status == TaskStatus.IN_PROGRESS }
            val overdueTasks = tasks.count { isTaskOverdue(it, today) }
            val todoTasks = tasks.count { !it.completed && it.status == TaskStatus.TODO && !isTaskOverdue(it, today) }
            val taskRate = if (tasks.isNotEmpty()) ((completedTasks.toFloat() / tasks.size) * 100f).roundToInt() else 0

            val habitStatsList = habits.map { computeHabitStats(it, today) }
            val habitRate = if (habitStatsList.isNotEmpty()) {
                habitStatsList.map { it.completionRatePct }.average().roundToInt()
            } else 0
            val bestHabitStreak = habitStatsList.maxOfOrNull { it.bestStreak } ?: 0

            val activeGoals = goals.count { it.status != GoalStatus.COMPLETED && it.status != GoalStatus.ON_HOLD }
            val completedGoals = goals.count { it.status == GoalStatus.COMPLETED }
            val avgGoalProgress = if (goals.isNotEmpty()) goals.map { it.progressPct }.average().roundToInt() else 0

            val totalSchedMins = periodActivities.sumOf { (it.endMinutes - it.startMinutes).coerceAtLeast(0) }
            val doneSchedMins = periodActivities.filter { it.completed }
                .sumOf { (it.endMinutes - it.startMinutes).coerceAtLeast(0) }
            val scheduleRate = if (periodActivities.isNotEmpty()) {
                ((periodActivities.count { it.completed }.toFloat() / periodActivities.size) * 100f).roundToInt()
            } else 0

            // Overall Productivity Score weighted across real Tasks, Habits, Goals, and Schedule completion
            val overallScore = ((taskRate * 0.30f) + (habitRate * 0.25f) + (avgGoalProgress * 0.20f) + (scheduleRate * 0.25f))
                .roundToInt()
                .coerceIn(0, 100)

            // Daily productivity series across the selected period (for 7d exact days; for 30d/90d grouped evenly into 7-10 readable points)
            val dailyPoints = buildDailyAnalyticsSeries(
                activities = activities,
                tasks = tasks,
                habits = habits,
                period = period,
                today = today
            )

            // Weekly productivity series (last 4 weeks for 7d/30d, last 8 weeks for 90d)
            val weekCount = if (period == AnalyticsPeriod.DAYS_90) 8 else 4
            val currentMonday = startOfWeekMonday(today)
            val weeklyPoints = (weekCount - 1 downTo 0).map { weeksAgo ->
                val wStart = currentMonday.minusWeeks(weeksAgo.toLong())
                val wEnd = minDate(wStart.plusDays(6), today)
                val wActs = activities.filter { !it.date.isBefore(wStart) && !it.date.isAfter(wEnd) }
                val wTasks = tasks.filter { !it.dueDate.isBefore(wStart) && !it.dueDate.isAfter(wEnd) }
                val wHabitDone = habits.sumOf { h ->
                    h.completedDates.count { !it.isBefore(wStart) && !it.isAfter(wEnd) }
                }
                val wHabitExpected = habits.sumOf { h ->
                    var exp = 0
                    var d = wStart
                    while (!d.isAfter(wEnd)) {
                        if (isHabitScheduledOnDate(h, d)) exp++
                        d = d.plusDays(1)
                    }
                    exp
                }
                val totalItems = wActs.size + wTasks.size + wHabitExpected
                val doneItems = wActs.count { it.completed } +
                    wTasks.count { it.completed || it.status == TaskStatus.COMPLETED } +
                    wHabitDone
                val pct = if (totalItems > 0) ((doneItems.toFloat() / totalItems) * 100f).roundToInt().coerceIn(0, 100) else 0
                val hrs = wActs.filter { it.completed }.sumOf { (it.endMinutes - it.startMinutes).coerceAtLeast(0) / 60.0 }.toFloat()
                val label = if (weeksAgo == 0) "This Wk" else wStart.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))
                AnalyticsPoint(
                    label = label,
                    completionPct = pct,
                    productiveHours = (hrs * 10f).roundToInt() / 10f,
                    completedCount = doneItems,
                    isToday = weeksAgo == 0
                )
            }

            val weeklyAvg = if (weeklyPoints.isNotEmpty()) {
                weeklyPoints.map { it.completionPct }.average().roundToInt()
            } else overview.dailyProductivityPct

            // Activity Time Distribution across ActivityCategory
            val allActivitySource = if (periodActivities.isNotEmpty()) periodActivities else activities
            val grandMinutes = allActivitySource.sumOf { (it.endMinutes - it.startMinutes).coerceAtLeast(0) }
            val activityDist = allActivitySource
                .groupBy { it.category }
                .map { (cat, list) ->
                    val mins = list.sumOf { (it.endMinutes - it.startMinutes).coerceAtLeast(0) }
                    val pct = if (grandMinutes > 0) ((mins.toFloat() / grandMinutes) * 100f).roundToInt() else 0
                    CategoryBreakdown(
                        label = cat.label,
                        count = list.size,
                        minutes = mins,
                        percentage = pct
                    )
                }
                .sortedByDescending { it.minutes }

            // Task Category Distribution
            val taskDist = tasks
                .groupBy { it.category }
                .map { (cat, list) ->
                    val pct = if (tasks.isNotEmpty()) ((list.size.toFloat() / tasks.size) * 100f).roundToInt() else 0
                    CategoryBreakdown(
                        label = cat.label,
                        count = list.size,
                        minutes = 0,
                        percentage = pct
                    )
                }
                .sortedByDescending { it.count }

            val topCategoryLabel = activityDist.firstOrNull()?.label ?: "Schedule"
            val insight = when {
                overdueTasks > 0 ->
                    "You have $overdueTasks overdue task(s) lowering task completion ($taskRate%). Clearing overdue items boosts your overall score ($overallScore%)."
                overallScore >= 75 ->
                    "Strong momentum at $overallScore%! Your top time allocation is $topCategoryLabel with a $bestHabitStreak-day best habit streak."
                else ->
                    "Task completion is $taskRate% and habit consistency is $habitRate%. Completing today's scheduled blocks will lift weekly productivity."
            }

            return AnalyticsSummary(
                period = period,
                overallProductivityScore = overallScore,
                dailyProductivityPct = overview.dailyProductivityPct,
                weeklyAvgProductivityPct = weeklyAvg,
                totalTasks = tasks.size,
                completedTasks = completedTasks,
                inProgressTasks = inProgressTasks,
                todoTasks = todoTasks,
                overdueTasks = overdueTasks,
                taskCompletionRatePct = taskRate,
                totalHabits = habits.size,
                activeHabitsTodayDone = overview.completedHabitsToday,
                activeHabitsTodayTotal = overview.scheduledHabitsToday,
                habitCompletionRatePct = habitRate,
                bestHabitStreak = bestHabitStreak,
                totalGoals = goals.size,
                activeGoals = activeGoals,
                completedGoals = completedGoals,
                avgGoalProgressPct = avgGoalProgress,
                totalScheduledMinutes = totalSchedMins,
                completedScheduledMinutes = doneSchedMins,
                journalEntriesCount = journalEntries.size,
                dailySeries = dailyPoints,
                weeklySeries = weeklyPoints,
                activityDistribution = activityDist,
                taskCategoryDistribution = taskDist,
                performanceInsight = insight
            )
        }

        private fun buildDailyAnalyticsSeries(
            activities: List<ScheduleActivity>,
            tasks: List<TaskItem>,
            habits: List<HabitItem>,
            period: AnalyticsPeriod,
            today: LocalDate
        ): List<AnalyticsPoint> {
            return if (period == AnalyticsPeriod.DAYS_7) {
                (6 downTo 0).map { offset ->
                    val d = today.minusDays(offset.toLong())
                    val dayActs = activities.filter { it.date == d }
                    val dayTasks = tasks.filter { it.dueDate == d }
                    val dayHabitScheduled = habits.filter { isHabitScheduledOnDate(it, d) }
                    val doneHabit = dayHabitScheduled.count { it.completedDates.contains(d) }
                    val total = dayActs.size + dayTasks.size + dayHabitScheduled.size
                    val done = dayActs.count { it.completed } +
                        dayTasks.count { it.completed || it.status == TaskStatus.COMPLETED } +
                        doneHabit
                    val pct = if (total > 0) ((done.toFloat() / total) * 100f).roundToInt() else 0
                    val hrs = dayActs.filter { it.completed }.sumOf { (it.endMinutes - it.startMinutes).coerceAtLeast(0) / 60.0 }.toFloat()
                    AnalyticsPoint(
                        label = d.format(DateTimeFormatter.ofPattern("EEE", Locale.ENGLISH)),
                        completionPct = pct,
                        productiveHours = (hrs * 10f).roundToInt() / 10f,
                        completedCount = done,
                        isToday = d == today
                    )
                }
            } else {
                val bucketDays = if (period == AnalyticsPeriod.DAYS_30) 3 else 10
                val buckets = period.days / bucketDays
                (buckets - 1 downTo 0).map { idx ->
                    val bEnd = today.minusDays((idx * bucketDays).toLong())
                    val bStart = bEnd.minusDays((bucketDays - 1).toLong())
                    val bActs = activities.filter { !it.date.isBefore(bStart) && !it.date.isAfter(bEnd) }
                    val bTasks = tasks.filter { !it.dueDate.isBefore(bStart) && !it.dueDate.isAfter(bEnd) }
                    var bHabTotal = 0
                    var bHabDone = 0
                    var cursor = bStart
                    while (!cursor.isAfter(bEnd)) {
                        habits.forEach { h ->
                            if (isHabitScheduledOnDate(h, cursor)) {
                                bHabTotal++
                                if (h.completedDates.contains(cursor)) bHabDone++
                            }
                        }
                        cursor = cursor.plusDays(1)
                    }
                    val total = bActs.size + bTasks.size + bHabTotal
                    val done = bActs.count { it.completed } +
                        bTasks.count { it.completed || it.status == TaskStatus.COMPLETED } +
                        bHabDone
                    val pct = if (total > 0) ((done.toFloat() / total) * 100f).roundToInt() else 0
                    val hrs = bActs.filter { it.completed }.sumOf { (it.endMinutes - it.startMinutes).coerceAtLeast(0) / 60.0 }.toFloat()
                    AnalyticsPoint(
                        label = bEnd.format(DateTimeFormatter.ofPattern("M/d", Locale.ENGLISH)),
                        completionPct = pct,
                        productiveHours = (hrs * 10f).roundToInt() / 10f,
                        completedCount = done,
                        isToday = idx == 0
                    )
                }
            }
        }

        private fun minDate(a: LocalDate, b: LocalDate): LocalDate = if (a.isBefore(b)) a else b

        fun formatMinutes(minutes: Int): String {
            val clamped = minutes.coerceIn(0, 23 * 60 + 59)
            return "%02d:%02d".format(clamped / 60, clamped % 60)
        }

        fun formatDurationHoursMinutes(minutes: Int): String {
            val safe = minutes.coerceAtLeast(0)
            val h = safe / 60
            val m = safe % 60
            return when {
                h > 0 && m > 0 -> "${h}h ${m}m"
                h > 0 -> "${h}h"
                else -> "${m}m"
            }
        }

        // ---------------- JSON EXPORT / IMPORT (DELEGATED TO BACKUP SERIALIZER) ----------------
        fun exportWorkspaceJson(
            activities: List<ScheduleActivity>,
            tasks: List<TaskItem>,
            habits: List<HabitItem>,
            goals: List<PersonalGoal>,
            journals: List<JournalEntry>,
            settings: WorkspaceSettings
        ): String = BackupSerializer.exportWorkspaceJson(
            activities = activities,
            tasks = tasks,
            habits = habits,
            goals = goals,
            journals = journals,
            settings = settings
        )

        fun importWorkspaceJson(rawJson: String): Result<ImportedWorkspaceBundle> =
            BackupSerializer.parseAndValidate(rawJson)
    }
}
