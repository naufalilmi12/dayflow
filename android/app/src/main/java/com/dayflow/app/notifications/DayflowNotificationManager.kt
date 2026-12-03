package com.dayflow.app.notifications

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.dayflow.app.MainActivity
import com.dayflow.app.R
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.model.HabitItem
import com.dayflow.app.data.model.NotificationPreferences
import com.dayflow.app.data.model.NotificationRecord
import com.dayflow.app.data.model.NotificationSoundPreference
import com.dayflow.app.data.model.NotificationStatusUi
import com.dayflow.app.data.model.PersonalGoal
import com.dayflow.app.data.model.ScheduleActivity
import com.dayflow.app.data.model.TaskItem
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.data.repository.LocalFoundationRepository
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

data class NotificationSyncResult(
    val status: NotificationStatusUi,
    val records: List<NotificationRecord>
)

object DayflowNotificationManager {

    const val CHANNEL_SCHEDULE = "dayflow_schedule_reminders"
    const val CHANNEL_TASKS = "dayflow_task_reminders"
    const val CHANNEL_HABITS = "dayflow_habit_reminders"
    const val CHANNEL_GOALS = "dayflow_goal_reminders"
    const val CHANNEL_JOURNAL = "dayflow_journal_reminders"
    const val CHANNEL_GENERAL = "dayflow_general_reminders"

    private const val REQ_SCHEDULE = 1001
    private const val REQ_TASKS = 1002
    private const val REQ_HABITS = 1003
    private const val REQ_GOALS = 1004
    private const val REQ_JOURNAL = 1005
    private const val REQ_TEST = 1099

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val channels = listOf(
            NotificationChannel(
                CHANNEL_SCHEDULE,
                "Schedule Reminders",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Alerts before your scheduled time blocks start."
            },
            NotificationChannel(
                CHANNEL_TASKS,
                "Task Reminders",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Reminders for pending and due tasks."
            },
            NotificationChannel(
                CHANNEL_HABITS,
                "Habit Reminders",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Daily check-in prompts for active habits."
            },
            NotificationChannel(
                CHANNEL_GOALS,
                "Goal Deadline Reminders",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Progress checks for personal goals and milestones."
            },
            NotificationChannel(
                CHANNEL_JOURNAL,
                "Daily Review & Journal",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Evening prompts for daily reflection and review."
            },
            NotificationChannel(
                CHANNEL_GENERAL,
                "DAYFLOW General",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "General local workspace notifications."
            }
        )
        nm.createNotificationChannels(channels)
    }

    fun hasNotificationPermission(context: Context): Boolean {
        val osEnabled = NotificationManagerCompat.from(context).areNotificationsEnabled()
        if (!osEnabled) return false
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    fun syncReminders(
        context: Context,
        prefs: NotificationPreferences,
        activities: List<ScheduleActivity>,
        tasks: List<TaskItem>,
        habits: List<HabitItem>,
        goals: List<PersonalGoal>,
        today: LocalDate = LocalDate.now()
    ): NotificationSyncResult {
        ensureChannels(context)
        cancelAllReminders(context)

        val nowEpoch = System.currentTimeMillis()
        val granted = hasNotificationPermission(context)
        if (!granted) {
            return NotificationSyncResult(
                status = NotificationStatusUi(
                    permissionGranted = false,
                    scheduledCount = 0,
                    statusMessage = "Notifications are inactive. Grant Android notification permission first before reminders can trigger."
                ),
                records = emptyList()
            )
        }

        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val now = LocalDateTime.now()
        val zone = ZoneId.systemDefault()
        val configuredHour = (prefs.reminderTimeMinutes / 60).coerceIn(0, 23)
        val configuredMin = (prefs.reminderTimeMinutes % 60).coerceIn(0, 59)
        val configuredTime = LocalTime.of(configuredHour, configuredMin)

        var scheduledCount = 0
        val scheduledSummary = mutableListOf<String>()
        val syncedRecords = mutableListOf<NotificationRecord>()

        fun nextTriggerMillisForTime(targetDate: LocalDate, targetTime: LocalTime): Long {
            var dt = LocalDateTime.of(targetDate, targetTime)
            if (!dt.isAfter(now.plusSeconds(15))) {
                dt = dt.plusDays(1)
            }
            return dt.atZone(zone).toInstant().toEpochMilli()
        }

        fun scheduleOne(
            requestCode: Int,
            category: String,
            channelId: String,
            title: String,
            message: String,
            triggerMillis: Long
        ) {
            val intent = Intent(context, DayflowReminderReceiver::class.java).apply {
                putExtra(DayflowReminderReceiver.EXTRA_NOTIFICATION_ID, requestCode)
                putExtra(DayflowReminderReceiver.EXTRA_CHANNEL_ID, channelId)
                putExtra(DayflowReminderReceiver.EXTRA_TITLE, title)
                putExtra(DayflowReminderReceiver.EXTRA_MESSAGE, message)
                putExtra(
                    DayflowReminderReceiver.EXTRA_SILENT,
                    prefs.soundPreference == NotificationSoundPreference.SILENT
                )
            }
            val pendingIntent = PendingIntent.getBroadcast(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            runCatching {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerMillis, pendingIntent)
            }
            scheduledCount++
            syncedRecords.add(
                NotificationRecord(
                    id = "notif_$category",
                    category = category,
                    channelId = channelId,
                    title = title,
                    message = message,
                    scheduledAtEpochMs = triggerMillis,
                    enabled = true,
                    lastSyncedEpochMs = nowEpoch
                )
            )
        }

        // 1. Schedule Reminder from actual upcoming activity
        if (prefs.scheduleReminder) {
            val nextActivity = activities
                .filter { !it.completed && !it.date.isBefore(today) }
                .sortedWith(compareBy<ScheduleActivity> { it.date }.thenBy { it.startMinutes })
                .firstOrNull { act ->
                    val startDt = LocalDateTime.of(
                        act.date,
                        LocalTime.of((act.startMinutes / 60).coerceIn(0, 23), act.startMinutes % 60)
                    )
                    startDt.isAfter(now)
                }

            val triggerAt = if (nextActivity != null) {
                val leadMins = (nextActivity.startMinutes - 15).coerceAtLeast(0)
                val leadTime = LocalTime.of((leadMins / 60).coerceIn(0, 23), leadMins % 60)
                val candidate = LocalDateTime.of(nextActivity.date, leadTime)
                if (candidate.isAfter(now.plusSeconds(15))) {
                    candidate.atZone(zone).toInstant().toEpochMilli()
                } else {
                    nextTriggerMillisForTime(today, configuredTime)
                }
            } else {
                nextTriggerMillisForTime(today, configuredTime)
            }

            val msg = if (nextActivity != null) {
                "Upcoming: ${nextActivity.title} at ${LocalFoundationRepository.formatMinutes(nextActivity.startMinutes)}"
            } else {
                "Review today's time blocks and plan tomorrow's schedule."
            }
            scheduleOne(REQ_SCHEDULE, "Schedule", CHANNEL_SCHEDULE, "Schedule Reminder", msg, triggerAt)
            scheduledSummary.add("Schedule")
        }

        // 2. Task Reminder from actual open/overdue tasks
        if (prefs.taskReminder) {
            val openTasks = tasks.filter { !it.completed && it.status != TaskStatus.COMPLETED }
            val nextTask = openTasks.sortedWith(compareBy<TaskItem> { it.dueDate }.thenByDescending { it.priority.weight }).firstOrNull()
            val triggerAt = nextTriggerMillisForTime(today, configuredTime)
            val msg = if (nextTask != null) {
                "${openTasks.size} pending task(s). Top focus: ${nextTask.title}"
            } else {
                "All tasks completed! Add next priorities when ready."
            }
            scheduleOne(REQ_TASKS, "Tasks", CHANNEL_TASKS, "Task Reminder", msg, triggerAt)
            scheduledSummary.add("Tasks")
        }

        // 3. Habit Reminder from actual uncompleted today habits
        if (prefs.habitReminder) {
            val remainingHabits = habits.filter {
                LocalFoundationRepository.isHabitScheduledOnDate(it, today) && !it.completedDates.contains(today)
            }
            val triggerAt = nextTriggerMillisForTime(today, configuredTime)
            val msg = if (remainingHabits.isNotEmpty()) {
                "${remainingHabits.size} habit(s) left today: ${remainingHabits.first().name}"
            } else {
                "Keep your habit streak going with a quick check-in."
            }
            scheduleOne(REQ_HABITS, "Habits", CHANNEL_HABITS, "Habit Check-In", msg, triggerAt)
            scheduledSummary.add("Habits")
        }

        // 4. Goal Reminder from active goals
        if (prefs.goalReminder) {
            val activeGoals = goals.filter { it.status != GoalStatus.COMPLETED && it.status != GoalStatus.ON_HOLD }
                .sortedBy { it.targetDate }
            val topGoal = activeGoals.firstOrNull()
            val triggerAt = nextTriggerMillisForTime(today, configuredTime)
            val msg = if (topGoal != null) {
                "${topGoal.title} (${topGoal.progressPct}%) · Target ${topGoal.targetDate}"
            } else {
                "Check in on your personal goals and milestones."
            }
            scheduleOne(REQ_GOALS, "Goals", CHANNEL_GOALS, "Goal Milestone Reminder", msg, triggerAt)
            scheduledSummary.add("Goals")
        }

        // 5. Daily Review Reminder
        if (prefs.dailyReviewReminder) {
            val triggerAt = nextTriggerMillisForTime(today, configuredTime)
            scheduleOne(
                REQ_JOURNAL,
                "Journal",
                CHANNEL_JOURNAL,
                "Daily Review & Journal",
                "Take 5 minutes to record today's wins, challenges, and tomorrow's improvement.",
                triggerAt
            )
            scheduledSummary.add("Journal")
        }

        val timeLabel = LocalFoundationRepository.formatMinutes(prefs.reminderTimeMinutes)
        val statusMsg = if (scheduledCount == 0) {
            "Permission granted, all reminder categories are currently turned off."
        } else {
            "$scheduledCount Android alarm(s) active (${scheduledSummary.joinToString(", ")}) around $timeLabel."
        }

        return NotificationSyncResult(
            status = NotificationStatusUi(
                permissionGranted = true,
                scheduledCount = scheduledCount,
                statusMessage = statusMsg
            ),
            records = syncedRecords
        )
    }

    fun sendTestNotification(
        context: Context,
        soundPreference: NotificationSoundPreference,
        activitiesCount: Int,
        pendingTasksCount: Int
    ): Boolean {
        if (!hasNotificationPermission(context)) return false
        ensureChannels(context)

        val openAppIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val contentPendingIntent = PendingIntent.getActivity(
            context,
            REQ_TEST,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(context, CHANNEL_GENERAL)
            .setSmallIcon(R.drawable.ic_dayflow_brand_mark)
            .setContentTitle("DAYFLOW Reminder Active")
            .setContentText("Tracking $activitiesCount activity block(s) and $pendingTasksCount pending task(s).")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setContentIntent(contentPendingIntent)
            .setAutoCancel(true)

        if (soundPreference == NotificationSoundPreference.SILENT) {
            builder.setSilent(true)
        }

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(REQ_TEST, builder.build())
        return true
    }

    private fun cancelAllReminders(context: Context) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        listOf(REQ_SCHEDULE, REQ_TASKS, REQ_HABITS, REQ_GOALS, REQ_JOURNAL).forEach { reqCode ->
            val intent = Intent(context, DayflowReminderReceiver::class.java)
            val pi = PendingIntent.getBroadcast(
                context,
                reqCode,
                intent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (pi != null) {
                alarmManager.cancel(pi)
                pi.cancel()
            }
        }
    }
}
