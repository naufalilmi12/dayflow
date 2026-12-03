package com.dayflow.app.data.local

import androidx.room.Embedded
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import androidx.room.Relation

/**
 * 1. User Profile Entity
 */
@Entity(
    tableName = "user_profiles",
    indices = [Index(value = ["email"], unique = true)]
)
data class UserProfileEntity(
    @PrimaryKey val userId: String,
    val fullName: String,
    val email: String,
    val bioEncrypted: String,
    val dailyFocusTargetHours: Float,
    val passwordHash: String,
    val isGuestWorkspace: Boolean,
    val createdAtEpochMs: Long,
    val updatedAtEpochMs: Long
)

/**
 * 2. Tasks Entity
 */
@Entity(
    tableName = "tasks",
    foreignKeys = [
        ForeignKey(
            entity = UserProfileEntity::class,
            parentColumns = ["userId"],
            childColumns = ["ownerUserId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["ownerUserId"]), Index(value = ["dueDateEpochDay"])]
)
data class TaskEntity(
    @PrimaryKey val id: String,
    val ownerUserId: String,
    val title: String,
    val description: String,
    val dueDateEpochDay: Long,
    val dueTimeMinutes: Int,
    val priority: String,
    val category: String,
    val status: String,
    val completed: Boolean,
    val createdDateEpochDay: Long
)

/**
 * 3. Subtasks Entity
 */
@Entity(
    tableName = "subtasks",
    foreignKeys = [
        ForeignKey(
            entity = TaskEntity::class,
            parentColumns = ["id"],
            childColumns = ["taskId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["taskId"])]
)
data class SubtaskEntity(
    @PrimaryKey val id: String,
    val taskId: String,
    val title: String,
    val completed: Boolean
)

data class TaskWithSubtasks(
    @Embedded val task: TaskEntity,
    @Relation(
        parentColumn = "id",
        entityColumn = "taskId"
    )
    val subtasks: List<SubtaskEntity>
)

/**
 * 4. Schedules Entity
 */
@Entity(
    tableName = "schedules",
    foreignKeys = [
        ForeignKey(
            entity = UserProfileEntity::class,
            parentColumns = ["userId"],
            childColumns = ["ownerUserId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["ownerUserId"]), Index(value = ["dateEpochDay"])]
)
data class ScheduleEntity(
    @PrimaryKey val id: String,
    val ownerUserId: String,
    val title: String,
    val description: String,
    val dateEpochDay: Long,
    val startMinutes: Int,
    val endMinutes: Int,
    val category: String,
    val priority: String,
    val completed: Boolean
)

/**
 * 5. Habits Entity
 */
@Entity(
    tableName = "habits",
    foreignKeys = [
        ForeignKey(
            entity = UserProfileEntity::class,
            parentColumns = ["userId"],
            childColumns = ["ownerUserId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["ownerUserId"])]
)
data class HabitEntity(
    @PrimaryKey val id: String,
    val ownerUserId: String,
    val name: String,
    val description: String,
    val category: String,
    val frequency: String,
    val scheduledDaysCsv: String,
    val targetDaysPerWeek: Int,
    val notes: String,
    val createdDateEpochDay: Long
)

/**
 * 6. Habit Completion Entity
 */
@Entity(
    tableName = "habit_completions",
    foreignKeys = [
        ForeignKey(
            entity = HabitEntity::class,
            parentColumns = ["id"],
            childColumns = ["habitId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [
        Index(value = ["habitId"]),
        Index(value = ["habitId", "completedDateEpochDay"], unique = true)
    ]
)
data class HabitCompletionEntity(
    @PrimaryKey(autoGenerate = true) val rowId: Long = 0,
    val habitId: String,
    val completedDateEpochDay: Long
)

data class HabitWithCompletions(
    @Embedded val habit: HabitEntity,
    @Relation(
        parentColumn = "id",
        entityColumn = "habitId"
    )
    val completions: List<HabitCompletionEntity>
)

/**
 * 7. Goals Entity (+ relational Milestones)
 */
@Entity(
    tableName = "goals",
    foreignKeys = [
        ForeignKey(
            entity = UserProfileEntity::class,
            parentColumns = ["userId"],
            childColumns = ["ownerUserId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["ownerUserId"])]
)
data class GoalEntity(
    @PrimaryKey val id: String,
    val ownerUserId: String,
    val title: String,
    val description: String,
    val category: String,
    val startDateEpochDay: Long,
    val targetDateEpochDay: Long,
    val priority: String,
    val status: String,
    val progressPct: Int,
    val notes: String
)

@Entity(
    tableName = "goal_milestones",
    foreignKeys = [
        ForeignKey(
            entity = GoalEntity::class,
            parentColumns = ["id"],
            childColumns = ["goalId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["goalId"])]
)
data class GoalMilestoneEntity(
    @PrimaryKey val id: String,
    val goalId: String,
    val title: String,
    val completed: Boolean
)

data class GoalWithMilestones(
    @Embedded val goal: GoalEntity,
    @Relation(
        parentColumn = "id",
        entityColumn = "goalId"
    )
    val milestones: List<GoalMilestoneEntity>
)

/**
 * 8. Journal Entries Entity (sensitive body/highlight/review encrypted at rest via Android Keystore)
 */
@Entity(
    tableName = "journal_entries",
    foreignKeys = [
        ForeignKey(
            entity = UserProfileEntity::class,
            parentColumns = ["userId"],
            childColumns = ["ownerUserId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["ownerUserId"]), Index(value = ["dateEpochDay"])]
)
data class JournalEntity(
    @PrimaryKey val id: String,
    val ownerUserId: String,
    val dateEpochDay: Long,
    val title: String,
    val contentEncrypted: String,
    val mood: String,
    val category: String,
    val tagsCsv: String,
    val highlightEncrypted: String,
    val incompleteTasksNoteEncrypted: String,
    val reviewAnswersJsonEncrypted: String,
    val updatedAtLabel: String
)

/**
 * 9. Notifications Entity
 */
@Entity(
    tableName = "notifications",
    foreignKeys = [
        ForeignKey(
            entity = UserProfileEntity::class,
            parentColumns = ["userId"],
            childColumns = ["ownerUserId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["ownerUserId"])]
)
data class NotificationRecordEntity(
    @PrimaryKey val id: String,
    val ownerUserId: String,
    val category: String,
    val channelId: String,
    val title: String,
    val message: String,
    val scheduledAtEpochMs: Long,
    val enabled: Boolean,
    val lastSyncedEpochMs: Long
)

/**
 * 10. Application Preferences Entity (paired with Jetpack DataStore Preferences)
 */
@Entity(
    tableName = "application_preferences",
    foreignKeys = [
        ForeignKey(
            entity = UserProfileEntity::class,
            parentColumns = ["userId"],
            childColumns = ["ownerUserId"],
            onDelete = ForeignKey.CASCADE
        )
    ]
)
data class AppPreferenceEntity(
    @PrimaryKey val ownerUserId: String,
    val themeMode: String,
    val accentColor: String,
    val layoutDensity: String,
    val scheduleReminder: Boolean,
    val taskReminder: Boolean,
    val habitReminder: Boolean,
    val goalReminder: Boolean,
    val dailyReviewReminder: Boolean,
    val reminderTimeMinutes: Int,
    val soundPreference: String,
    val sessionLockTimeout: String
)
