package com.dayflow.app.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Dao
interface UserProfileDao {
    @Query("SELECT * FROM user_profiles WHERE userId = :userId LIMIT 1")
    fun observeProfile(userId: String): Flow<UserProfileEntity?>

    @Query("SELECT * FROM user_profiles WHERE userId = :userId LIMIT 1")
    suspend fun findById(userId: String): UserProfileEntity?

    @Query("SELECT * FROM user_profiles WHERE LOWER(email) = LOWER(:email) LIMIT 1")
    suspend fun findByEmail(email: String): UserProfileEntity?

    @Query("SELECT COUNT(*) FROM user_profiles")
    suspend fun countProfiles(): Int

    @Upsert
    suspend fun upsert(profile: UserProfileEntity)

    @Query("DELETE FROM user_profiles WHERE userId = :userId")
    suspend fun deleteById(userId: String)
}

@Dao
interface TaskDao {
    @Transaction
    @Query("SELECT * FROM tasks WHERE ownerUserId = :userId ORDER BY dueDateEpochDay ASC, dueTimeMinutes ASC")
    fun observeTasksWithSubtasks(userId: String): Flow<List<TaskWithSubtasks>>

    @Transaction
    @Query("SELECT * FROM tasks WHERE ownerUserId = :userId")
    suspend fun getTasksWithSubtasks(userId: String): List<TaskWithSubtasks>

    @Query("SELECT * FROM tasks WHERE id = :taskId LIMIT 1")
    suspend fun findTaskById(taskId: String): TaskEntity?

    @Upsert
    suspend fun upsertTask(task: TaskEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSubtasks(subtasks: List<SubtaskEntity>)

    @Upsert
    suspend fun upsertSubtask(subtask: SubtaskEntity)

    @Query("DELETE FROM tasks WHERE id = :taskId AND ownerUserId = :userId")
    suspend fun deleteTaskById(taskId: String, userId: String)

    @Query("DELETE FROM tasks WHERE ownerUserId = :userId")
    suspend fun deleteAllForUser(userId: String)
}

@Dao
interface SubtaskDao {
    @Query("SELECT * FROM subtasks WHERE taskId = :taskId")
    suspend fun getForTask(taskId: String): List<SubtaskEntity>

    @Upsert
    suspend fun upsert(subtask: SubtaskEntity)

    @Query("UPDATE subtasks SET completed = NOT completed WHERE id = :subtaskId AND taskId = :taskId")
    suspend fun toggleCompleted(taskId: String, subtaskId: String)

    @Query("DELETE FROM subtasks WHERE id = :subtaskId AND taskId = :taskId")
    suspend fun deleteById(taskId: String, subtaskId: String)
}

@Dao
interface ScheduleDao {
    @Query("SELECT * FROM schedules WHERE ownerUserId = :userId ORDER BY dateEpochDay ASC, startMinutes ASC")
    fun observeSchedules(userId: String): Flow<List<ScheduleEntity>>

    @Query("SELECT * FROM schedules WHERE ownerUserId = :userId")
    suspend fun getSchedules(userId: String): List<ScheduleEntity>

    @Query("SELECT * FROM schedules WHERE id = :activityId LIMIT 1")
    suspend fun findById(activityId: String): ScheduleEntity?

    @Upsert
    suspend fun upsert(activity: ScheduleEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(activities: List<ScheduleEntity>)

    @Query("DELETE FROM schedules WHERE id = :activityId AND ownerUserId = :userId")
    suspend fun deleteById(activityId: String, userId: String)

    @Query("DELETE FROM schedules WHERE ownerUserId = :userId")
    suspend fun deleteAllForUser(userId: String)
}

@Dao
interface HabitDao {
    @Transaction
    @Query("SELECT * FROM habits WHERE ownerUserId = :userId ORDER BY createdDateEpochDay ASC")
    fun observeHabitsWithCompletions(userId: String): Flow<List<HabitWithCompletions>>

    @Transaction
    @Query("SELECT * FROM habits WHERE ownerUserId = :userId")
    suspend fun getHabitsWithCompletions(userId: String): List<HabitWithCompletions>

    @Query("SELECT * FROM habits WHERE id = :habitId LIMIT 1")
    suspend fun findById(habitId: String): HabitEntity?

    @Upsert
    suspend fun upsertHabit(habit: HabitEntity)

    @Query("DELETE FROM habits WHERE id = :habitId AND ownerUserId = :userId")
    suspend fun deleteById(habitId: String, userId: String)

    @Query("DELETE FROM habits WHERE ownerUserId = :userId")
    suspend fun deleteAllForUser(userId: String)
}

@Dao
interface HabitCompletionDao {
    @Query("SELECT * FROM habit_completions WHERE habitId = :habitId")
    suspend fun getForHabit(habitId: String): List<HabitCompletionEntity>

    @Query("SELECT COUNT(*) FROM habit_completions WHERE habitId = :habitId AND completedDateEpochDay = :epochDay")
    suspend fun countOnDate(habitId: String, epochDay: Long): Int

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insert(completion: HabitCompletionEntity)

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertAll(completions: List<HabitCompletionEntity>)

    @Query("DELETE FROM habit_completions WHERE habitId = :habitId AND completedDateEpochDay = :epochDay")
    suspend fun deleteOnDate(habitId: String, epochDay: Long)
}

@Dao
interface GoalDao {
    @Transaction
    @Query("SELECT * FROM goals WHERE ownerUserId = :userId ORDER BY targetDateEpochDay ASC")
    fun observeGoalsWithMilestones(userId: String): Flow<List<GoalWithMilestones>>

    @Transaction
    @Query("SELECT * FROM goals WHERE ownerUserId = :userId")
    suspend fun getGoalsWithMilestones(userId: String): List<GoalWithMilestones>

    @Query("SELECT * FROM goals WHERE id = :goalId LIMIT 1")
    suspend fun findById(goalId: String): GoalEntity?

    @Upsert
    suspend fun upsertGoal(goal: GoalEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMilestones(milestones: List<GoalMilestoneEntity>)

    @Upsert
    suspend fun upsertMilestone(milestone: GoalMilestoneEntity)

    @Query("DELETE FROM goal_milestones WHERE id = :milestoneId AND goalId = :goalId")
    suspend fun deleteMilestone(goalId: String, milestoneId: String)

    @Query("DELETE FROM goals WHERE id = :goalId AND ownerUserId = :userId")
    suspend fun deleteById(goalId: String, userId: String)

    @Query("DELETE FROM goals WHERE ownerUserId = :userId")
    suspend fun deleteAllForUser(userId: String)
}

@Dao
interface JournalDao {
    @Query("SELECT * FROM journal_entries WHERE ownerUserId = :userId ORDER BY dateEpochDay DESC")
    fun observeJournalEntries(userId: String): Flow<List<JournalEntity>>

    @Query("SELECT * FROM journal_entries WHERE ownerUserId = :userId")
    suspend fun getJournalEntries(userId: String): List<JournalEntity>

    @Upsert
    suspend fun upsert(entry: JournalEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(entries: List<JournalEntity>)

    @Query("DELETE FROM journal_entries WHERE id = :entryId AND ownerUserId = :userId")
    suspend fun deleteById(entryId: String, userId: String)

    @Query("DELETE FROM journal_entries WHERE ownerUserId = :userId")
    suspend fun deleteAllForUser(userId: String)
}

@Dao
interface NotificationRecordDao {
    @Query("SELECT * FROM notifications WHERE ownerUserId = :userId ORDER BY scheduledAtEpochMs ASC")
    fun observeNotifications(userId: String): Flow<List<NotificationRecordEntity>>

    @Query("SELECT * FROM notifications WHERE ownerUserId = :userId ORDER BY scheduledAtEpochMs ASC")
    suspend fun getNotifications(userId: String): List<NotificationRecordEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(records: List<NotificationRecordEntity>)

    @Query("DELETE FROM notifications WHERE ownerUserId = :userId")
    suspend fun deleteAllForUser(userId: String)
}

@Dao
interface AppPreferenceDao {
    @Query("SELECT * FROM application_preferences WHERE ownerUserId = :userId LIMIT 1")
    fun observePreferences(userId: String): Flow<AppPreferenceEntity?>

    @Query("SELECT * FROM application_preferences WHERE ownerUserId = :userId LIMIT 1")
    suspend fun getPreferences(userId: String): AppPreferenceEntity?

    @Upsert
    suspend fun upsert(pref: AppPreferenceEntity)
}
