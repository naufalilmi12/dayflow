package com.dayflow.app.data.repository

import com.dayflow.app.data.model.AccentColorPreference
import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.ActivityPriority
import com.dayflow.app.data.model.AnalyticsPeriod
import com.dayflow.app.data.model.GoalCategory
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.model.HabitCategory
import com.dayflow.app.data.model.HabitFrequency
import com.dayflow.app.data.model.JournalCategory
import com.dayflow.app.data.model.JournalMood
import com.dayflow.app.data.model.LayoutDensityPreference
import com.dayflow.app.data.model.NotificationPreferences
import com.dayflow.app.data.model.NotificationSoundPreference
import com.dayflow.app.data.model.SessionLockTimeout
import com.dayflow.app.data.model.TaskCategory
import com.dayflow.app.data.model.TaskPriority
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.data.model.ThemeModePreference
import com.dayflow.app.data.model.WorkspaceSettings
import com.dayflow.app.security.PasswordHasher
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class Stage18RegressionTest {

    @Test
    fun emptyWorkspaceAnalytics_handlesZeroItemsWithoutDivisionErrorsAcrossAllPeriods() {
        val today = LocalDate.of(2026, 12, 3)
        val emptyOverview = LocalFoundationRepository.computeDailyOverview(
            activities = emptyList(),
            tasks = emptyList(),
            habits = emptyList(),
            goals = emptyList(),
            today = today
        )

        assertEquals(0, emptyOverview.totalTasks)
        assertEquals(0, emptyOverview.dailyProductivityPct)
        assertEquals(0f, emptyOverview.productiveHoursToday, 0.001f)

        AnalyticsPeriod.entries.forEach { period ->
            val summary = LocalFoundationRepository.computeAnalyticsSummary(
                activities = emptyList(),
                tasks = emptyList(),
                habits = emptyList(),
                goals = emptyList(),
                journalEntries = emptyList(),
                period = period,
                overview = emptyOverview,
                today = today
            )
            assertEquals(0, summary.overallProductivityScore)
            assertEquals(0, summary.taskCompletionRatePct)
            assertEquals(0, summary.habitCompletionRatePct)
            assertEquals(0, summary.avgGoalProgressPct)
            assertTrue(summary.activityDistribution.isEmpty())
            assertTrue(summary.dailySeries.isNotEmpty())
            assertTrue(summary.weeklySeries.isNotEmpty())
        }
    }

    @Test
    fun backupSerializer_clampsBoundsAndFallsBackSafelyOnUnknownEnumValues() {
        val backupJson = """
            {
              "schema": "dayflow-local-backup-v2",
              "exportedDate": "2026-12-03",
              "activities": [
                {
                  "title": "Midnight Boundary Check",
                  "date": "2026-12-03",
                  "startMinutes": -50,
                  "endMinutes": 9999,
                  "category": "UNSUPPORTED_CAT",
                  "priority": "EXTREME"
                }
              ],
              "tasks": [
                {
                  "title": "Early Morning Task",
                  "dueDate": "2026-12-03",
                  "dueTimeMinutes": -10,
                  "priority": "UNKNOWN_PRIO",
                  "category": "UNKNOWN_CAT",
                  "status": "UNKNOWN_STATUS"
                }
              ],
              "habits": [
                {
                  "name": "Bounded Habit",
                  "category": "NOPE",
                  "frequency": "UNKNOWN_FREQ",
                  "targetDaysPerWeek": 99
                }
              ],
              "goals": [
                {
                  "title": "Inverted Dates Clamped",
                  "category": "FUTURE_CAT",
                  "startDate": "2026-12-10",
                  "targetDate": "2026-12-01",
                  "priority": "NOPE",
                  "status": "NOPE"
                }
              ],
              "journals": [
                {
                  "date": "2026-12-03",
                  "title": "Resilient Reflection",
                  "mood": "MYSTIC",
                  "category": "VOID"
                }
              ],
              "settings": {
                "fullName": "Tester",
                "dailyFocusTargetHours": 99.0,
                "themeMode": "NEON",
                "accentColor": "GOLD",
                "layoutDensity": "ULTRA",
                "sessionLockTimeout": "CENTURY",
                "notifications": {
                  "reminderTimeMinutes": 5000,
                  "soundPreference": "AIRHORN"
                }
              }
            }
        """.trimIndent()

        val bundle = BackupSerializer.parseAndValidate(backupJson).getOrThrow()

        val act = bundle.activities.single()
        assertEquals(0, act.startMinutes)
        assertEquals(1439, act.endMinutes)
        assertEquals(ActivityCategory.Personal, act.category)
        assertEquals(ActivityPriority.Medium, act.priority)

        val task = bundle.tasks.single()
        assertEquals(0, task.dueTimeMinutes)
        assertEquals(TaskPriority.Medium, task.priority)
        assertEquals(TaskCategory.Personal, task.category)
        assertEquals(TaskStatus.TODO, task.status)

        val habit = bundle.habits.single()
        assertEquals(HabitCategory.Personal, habit.category)
        assertEquals(HabitFrequency.DAILY, habit.frequency)
        assertEquals(7, habit.targetDaysPerWeek)

        val goal = bundle.goals.single()
        assertEquals(goal.startDate, goal.targetDate)
        assertEquals(GoalCategory.PERSONAL_DEVELOPMENT, goal.category)
        assertEquals(GoalStatus.IN_PROGRESS, goal.status)

        val journal = bundle.journals.single()
        assertEquals(JournalMood.NORMAL, journal.mood)
        assertEquals(JournalCategory.PERSONAL, journal.category)

        val settings = bundle.settings!!
        assertEquals(16f, settings.dailyFocusTargetHours, 0.001f)
        assertEquals(ThemeModePreference.DARK, settings.themeMode)
        assertEquals(AccentColorPreference.ELECTRIC, settings.accentColor)
        assertEquals(LayoutDensityPreference.COMFORTABLE, settings.layoutDensity)
        assertEquals(SessionLockTimeout.MIN_5, settings.sessionLockTimeout)
        assertEquals(1439, settings.notifications.reminderTimeMinutes)
        assertEquals(NotificationSoundPreference.CHIME, settings.notifications.soundPreference)
    }

    @Test
    fun backupSerializer_rejectsPayloadsExceedingMaxLimit() {
        val hugePayload = "{" + "\"activities\":[]," + "\"pad\":\"" + "a".repeat(5 * 1024 * 1024 + 64) + "\"}"
        val result = BackupSerializer.parseAndValidate(hugePayload)
        assertTrue(result.isFailure)
        assertTrue(result.exceptionOrNull()?.message?.contains("5 MB") == true)
    }

    @Test
    fun passwordHasher_usesUniqueSaltsAndVerifiesCorrectly() {
        val secret = "DayflowSecure#2026"
        val hash1 = PasswordHasher.hashPassword(secret)
        val hash2 = PasswordHasher.hashPassword(secret)

        assertTrue(hash1.startsWith("pbkdf2_sha256$120000$"))
        assertNotEquals(hash1, hash2)
        assertFalse(hash1.contains(secret))

        assertTrue(PasswordHasher.verifyPassword(secret, hash1))
        assertTrue(PasswordHasher.verifyPassword(secret, hash2))
        assertFalse(PasswordHasher.verifyPassword("WrongPassword", hash1))
        assertFalse(PasswordHasher.verifyPassword("", hash1))
        assertFalse(PasswordHasher.verifyPassword(secret, "invalid-hash-format"))
        assertFalse(PasswordHasher.verifyPassword(secret, "pbkdf2_sha256$500$abc$def"))
    }

    @Test
    fun notificationAndWorkspaceSettingsDefaults_areConsistentWithStage18Specs() {
        val prefs = NotificationPreferences()
        assertEquals(20 * 60, prefs.reminderTimeMinutes)
        assertEquals(NotificationSoundPreference.CHIME, prefs.soundPreference)

        val settings = WorkspaceSettings(
            fullName = "Test User",
            email = "test@example.com",
            bio = "Local first"
        )
        assertEquals(SessionLockTimeout.MIN_5, settings.sessionLockTimeout)
        assertEquals(ThemeModePreference.DARK, settings.themeMode)
        assertEquals(LayoutDensityPreference.COMFORTABLE, settings.layoutDensity)
        assertEquals("00:00", LocalFoundationRepository.formatMinutes(0))
    }
}
