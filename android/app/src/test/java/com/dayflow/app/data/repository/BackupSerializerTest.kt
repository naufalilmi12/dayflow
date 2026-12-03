package com.dayflow.app.data.repository

import com.dayflow.app.data.model.AccentColorPreference
import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.ActivityPriority
import com.dayflow.app.data.model.DailyReviewAnswers
import com.dayflow.app.data.model.GoalCategory
import com.dayflow.app.data.model.GoalMilestone
import com.dayflow.app.data.model.GoalPriority
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.model.HabitCategory
import com.dayflow.app.data.model.HabitFrequency
import com.dayflow.app.data.model.HabitItem
import com.dayflow.app.data.model.JournalCategory
import com.dayflow.app.data.model.JournalEntry
import com.dayflow.app.data.model.JournalMood
import com.dayflow.app.data.model.LayoutDensityPreference
import com.dayflow.app.data.model.NotificationPreferences
import com.dayflow.app.data.model.NotificationSoundPreference
import com.dayflow.app.data.model.PersonalGoal
import com.dayflow.app.data.model.ScheduleActivity
import com.dayflow.app.data.model.SessionLockTimeout
import com.dayflow.app.data.model.SubtaskItem
import com.dayflow.app.data.model.TaskCategory
import com.dayflow.app.data.model.TaskItem
import com.dayflow.app.data.model.TaskPriority
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.data.model.ThemeModePreference
import com.dayflow.app.data.model.WorkspaceSettings
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class BackupSerializerTest {

    @Test
    fun exportAndImport_roundtripPreservesAllModulesAndExcludesSecrets() {
        val today = LocalDate.of(2026, 12, 3)
        val activities = listOf(
            ScheduleActivity(
                id = "a1",
                title = "Deep Kotlin Work",
                description = "Implement Room entities",
                date = today,
                startMinutes = 9 * 60,
                endMinutes = 11 * 60,
                category = ActivityCategory.Programming,
                priority = ActivityPriority.High,
                completed = true
            )
        )
        val tasks = listOf(
            TaskItem(
                id = "t1",
                title = "Write backup tests",
                description = "Ensure roundtrip safety",
                dueDate = today,
                dueTimeMinutes = 16 * 60,
                priority = TaskPriority.Urgent,
                category = TaskCategory.Programming,
                status = TaskStatus.IN_PROGRESS,
                completed = false,
                subtasks = listOf(
                    SubtaskItem("s1", "Validate corrupted JSON", true),
                    SubtaskItem("s2", "Test schema mismatch", false)
                ),
                createdDate = today.minusDays(1)
            )
        )
        val habits = listOf(
            HabitItem(
                id = "h1",
                name = "Morning Run",
                description = "30 minutes cardio",
                category = HabitCategory.Fitness,
                frequency = HabitFrequency.SPECIFIC_DAYS,
                scheduledDays = setOf(0, 2, 4),
                targetDaysPerWeek = 3,
                notes = "Keep pace steady",
                completedDates = setOf(today, today.minusDays(2)),
                createdDate = today.minusDays(7)
            )
        )
        val goals = listOf(
            PersonalGoal(
                id = "g1",
                title = "Ship Local-First App",
                description = "Complete Stage 17 persistence",
                category = GoalCategory.PROGRAMMING,
                startDate = today.minusDays(5),
                targetDate = today.plusDays(10),
                priority = GoalPriority.High,
                status = GoalStatus.IN_PROGRESS,
                progressPct = 50,
                milestones = listOf(
                    GoalMilestone("m1", "Room DB", true),
                    GoalMilestone("m2", "Security tests", false)
                ),
                notes = "Zero cloud dependency"
            )
        )
        val journals = listOf(
            JournalEntry(
                id = "j1",
                date = today,
                title = "Architecture Milestone",
                content = "Room + DataStore + Keystore wired cleanly.",
                mood = JournalMood.EXCELLENT,
                category = JournalCategory.PROGRAMMING,
                tags = listOf("room", "security"),
                highlightOfDay = "Zero cloud dependencies achieved",
                incompleteTasksNote = "Verify final QA",
                reviewAnswers = DailyReviewAnswers(
                    accomplished = "Database layer",
                    wentWell = "Clean migrations",
                    challenges = "None blocking",
                    learned = "Atomic transactions",
                    improveTomorrow = "Earlier start",
                    gratefulFor = "Focused uninterrupted block"
                ),
                updatedAtLabel = "Dec 3 · 18:00"
            )
        )
        val settings = WorkspaceSettings(
            fullName = "Nadia Pratama",
            email = "nadia@example.com",
            bio = "Focused builder",
            dailyFocusTargetHours = 7.5f,
            themeMode = ThemeModePreference.DARK,
            accentColor = AccentColorPreference.CYAN,
            layoutDensity = LayoutDensityPreference.COMPACT,
            sessionLockTimeout = SessionLockTimeout.MIN_15,
            notifications = NotificationPreferences(
                scheduleReminder = true,
                taskReminder = true,
                habitReminder = false,
                goalReminder = true,
                dailyReviewReminder = true,
                reminderTimeMinutes = 21 * 60,
                soundPreference = NotificationSoundPreference.GENTLE
            )
        )

        val json = BackupSerializer.exportWorkspaceJson(
            activities = activities,
            tasks = tasks,
            habits = habits,
            goals = goals,
            journals = journals,
            settings = settings
        )

        // Sensitive auth/keystore material must never leak into backup exports
        assertFalse(json.contains("passwordHash"))
        assertFalse(json.contains("sessionToken"))
        assertFalse(json.contains("dayflow_master_aes_v1"))
        assertFalse(json.contains("pbkdf2_sha256"))

        val preview = BackupSerializer.validateAndPreviewBackup(json).getOrThrow()
        assertEquals(BackupSerializer.CURRENT_SCHEMA, preview.schema)
        assertEquals(1, preview.activitiesCount)
        assertEquals(1, preview.tasksCount)
        assertEquals(1, preview.habitsCount)
        assertEquals(1, preview.goalsCount)
        assertEquals(1, preview.journalsCount)
        assertTrue(preview.hasSettings)

        val bundle = BackupSerializer.parseAndValidate(json).getOrThrow()
        assertEquals(activities, bundle.activities)
        assertEquals(tasks, bundle.tasks)
        assertEquals(habits, bundle.habits)
        assertEquals(goals, bundle.goals)
        assertEquals(journals, bundle.journals)
        assertNotNull(bundle.settings)
        assertEquals(SessionLockTimeout.MIN_15, bundle.settings!!.sessionLockTimeout)
        assertEquals(LayoutDensityPreference.COMPACT, bundle.settings!!.layoutDensity)
    }

    @Test
    fun parseAndValidate_rejectsEmptyCorruptedAndIncompatiblePayloads() {
        assertTrue(BackupSerializer.parseAndValidate("").isFailure)
        assertTrue(BackupSerializer.parseAndValidate("   ").isFailure)
        assertTrue(BackupSerializer.parseAndValidate("{not valid json").isFailure)
        assertTrue(
            BackupSerializer.parseAndValidate(
                """{"schema":"unknown-app-v9","activities":[]}"""
            ).isFailure
        )
        assertTrue(
            BackupSerializer.parseAndValidate(
                """{"schema":"dayflow-local-backup-v2"}"""
            ).isFailure
        )
        assertTrue(
            BackupSerializer.parseAndValidate(
                """{"schema":"dayflow-local-backup-v2","tasks":[{"title":"Missing date"}]}"""
            ).isFailure
        )
        assertTrue(
            BackupSerializer.parseAndValidate(
                """{"schema":"dayflow-local-backup-v2","activities":[{"title":"Bad date","date":"99-99-2026"}]}"""
            ).isFailure
        )
    }

    @Test
    fun parseAndValidate_supportsLegacyV1SchemaBackups() {
        val v1Json = """
            {
              "schema": "dayflow-local-backup-v1",
              "exportedDate": "2026-12-01",
              "activities": [
                {
                  "id": "act_legacy",
                  "title": "Legacy Study Block",
                  "description": "Migrated from v1",
                  "date": "2026-12-01",
                  "startMinutes": 480,
                  "endMinutes": 540,
                  "category": "Study",
                  "priority": "Medium",
                  "completed": true
                }
              ],
              "tasks": [],
              "habits": [],
              "goals": [],
              "journals": []
            }
        """.trimIndent()

        val result = BackupSerializer.parseAndValidate(v1Json)
        assertTrue(result.isSuccess)
        val bundle = result.getOrThrow()
        assertEquals("dayflow-local-backup-v1", bundle.schema)
        assertEquals(1, bundle.activities.size)
        assertEquals("Legacy Study Block", bundle.activities.first().title)
    }
}
