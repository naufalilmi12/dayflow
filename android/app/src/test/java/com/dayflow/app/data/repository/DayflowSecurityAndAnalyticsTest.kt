package com.dayflow.app.data.repository

import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.ActivityPriority
import com.dayflow.app.data.model.AnalyticsPeriod
import com.dayflow.app.data.model.GoalCategory
import com.dayflow.app.data.model.GoalMilestone
import com.dayflow.app.data.model.GoalPriority
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.model.HabitCategory
import com.dayflow.app.data.model.HabitFrequency
import com.dayflow.app.data.model.HabitItem
import com.dayflow.app.data.model.PersonalGoal
import com.dayflow.app.data.model.ScheduleActivity
import com.dayflow.app.data.model.TaskCategory
import com.dayflow.app.data.model.TaskItem
import com.dayflow.app.data.model.TaskPriority
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.security.SessionTokenGenerator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.LocalTime

class DayflowSecurityAndAnalyticsTest {

    @Test
    fun sessionTokenGenerator_producesUniqueTokensAndDeterministicSha256Hash() {
        val tokenA = SessionTokenGenerator.newSessionToken()
        val tokenB = SessionTokenGenerator.newSessionToken()

        assertTrue(tokenA.length >= 32)
        assertNotEquals(tokenA, tokenB)

        val hashA1 = SessionTokenGenerator.hashToken(tokenA)
        val hashA2 = SessionTokenGenerator.hashToken(tokenA)
        val hashB = SessionTokenGenerator.hashToken(tokenB)

        assertEquals(64, hashA1.length)
        assertEquals(hashA1, hashA2)
        assertNotEquals(hashA1, hashB)
        assertFalse(hashA1.contains(tokenA))
    }

    @Test
    fun computeHabitStats_calculatesCurrentStreakBestStreakAndCompletionRateFromRealDates() {
        val today = LocalDate.of(2026, 12, 3)
        val habit = HabitItem(
            id = "h_test",
            name = "Daily Reading",
            description = "Read 20 pages",
            category = HabitCategory.Study,
            frequency = HabitFrequency.DAILY,
            scheduledDays = setOf(0, 1, 2, 3, 4, 5, 6),
            targetDaysPerWeek = 7,
            notes = "",
            completedDates = setOf(
                today,
                today.minusDays(1),
                today.minusDays(2)
            ),
            createdDate = today.minusDays(4)
        )

        val stats = LocalFoundationRepository.computeHabitStats(habit, today)
        assertTrue(stats.completedToday)
        assertEquals(3, stats.currentStreak)
        assertEquals(3, stats.bestStreak)
        assertEquals(60, stats.completionRatePct) // 3 completed out of 5 days (day-4..today)
    }

    @Test
    fun reconcileGoalMilestones_updatesProgressAndCompletionStatusAccurately() {
        val today = LocalDate.of(2026, 12, 3)
        val goal = PersonalGoal(
            id = "g_test",
            title = "Master Jetpack Compose",
            description = "Complete core screens",
            category = GoalCategory.PROGRAMMING,
            startDate = today.minusDays(5),
            targetDate = today.plusDays(15),
            priority = GoalPriority.High,
            status = GoalStatus.NOT_STARTED,
            progressPct = 0,
            milestones = emptyList(),
            notes = ""
        )

        val partial = LocalFoundationRepository.reconcileGoalMilestones(
            goal,
            listOf(
                GoalMilestone("m1", "State management", true),
                GoalMilestone("m2", "Room persistence", false)
            )
        )
        assertEquals(50, partial.progressPct)
        assertEquals(GoalStatus.IN_PROGRESS, partial.status)

        val completed = LocalFoundationRepository.reconcileGoalMilestones(
            partial,
            listOf(
                GoalMilestone("m1", "State management", true),
                GoalMilestone("m2", "Room persistence", true)
            )
        )
        assertEquals(100, completed.progressPct)
        assertEquals(GoalStatus.COMPLETED, completed.status)
    }

    @Test
    fun scheduleOverlapAndTaskOverdueChecks_handleBoundariesCorrectly() {
        val today = LocalDate.of(2026, 12, 3)
        val activities = listOf(
            ScheduleActivity(
                id = "a1",
                title = "Focus Block",
                description = "",
                date = today,
                startMinutes = 9 * 60,
                endMinutes = 11 * 60,
                category = ActivityCategory.Work,
                priority = ActivityPriority.High,
                completed = false
            )
        )

        val overlaps = LocalFoundationRepository.findOverlappingActivities(
            activities = activities,
            date = today,
            startMinutes = 10 * 60,
            endMinutes = 12 * 60
        )
        assertEquals(1, overlaps.size)

        val adjacentNoOverlap = LocalFoundationRepository.findOverlappingActivities(
            activities = activities,
            date = today,
            startMinutes = 11 * 60,
            endMinutes = 12 * 60
        )
        assertTrue(adjacentNoOverlap.isEmpty())

        val overdueTask = TaskItem(
            id = "t_overdue",
            title = "Yesterday task",
            description = "",
            dueDate = today.minusDays(1),
            dueTimeMinutes = 10 * 60,
            priority = TaskPriority.High,
            category = TaskCategory.Work,
            status = TaskStatus.TODO,
            completed = false,
            subtasks = emptyList(),
            createdDate = today.minusDays(2)
        )
        val completedYesterdayTask = overdueTask.copy(completed = true, status = TaskStatus.COMPLETED)

        assertTrue(LocalFoundationRepository.isTaskOverdue(overdueTask, today, LocalTime.of(9, 0)))
        assertFalse(LocalFoundationRepository.isTaskOverdue(completedYesterdayTask, today, LocalTime.of(9, 0)))
    }

    @Test
    fun computeAnalyticsSummary_derivesMetricsStrictlyFromSuppliedData() {
        val today = LocalDate.of(2026, 12, 3)
        val repo = LocalFoundationRepository()
        val acts = repo.getInitialActivities(today)
        val tasks = repo.getInitialTasks(today)
        val habits = repo.getInitialHabits(today)
        val goals = repo.getInitialGoals(today)
        val journals = repo.getInitialJournalEntries(today)

        val overview = LocalFoundationRepository.computeDailyOverview(acts, tasks, habits, goals, today)
        val summary = LocalFoundationRepository.computeAnalyticsSummary(
            activities = acts,
            tasks = tasks,
            habits = habits,
            goals = goals,
            journalEntries = journals,
            period = AnalyticsPeriod.DAYS_7,
            overview = overview,
            today = today
        )

        assertEquals(tasks.size, summary.totalTasks)
        assertEquals(habits.size, summary.totalHabits)
        assertEquals(goals.size, summary.totalGoals)
        assertEquals(journals.size, summary.journalEntriesCount)
        assertEquals(7, summary.dailySeries.size)
        assertTrue(summary.overallProductivityScore in 0..100)
    }
}
