package com.dayflow.app.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [
        UserProfileEntity::class,
        TaskEntity::class,
        SubtaskEntity::class,
        ScheduleEntity::class,
        HabitEntity::class,
        HabitCompletionEntity::class,
        GoalEntity::class,
        GoalMilestoneEntity::class,
        JournalEntity::class,
        NotificationRecordEntity::class,
        AppPreferenceEntity::class
    ],
    version = 2,
    exportSchema = true
)
abstract class DayflowDatabase : RoomDatabase() {

    abstract fun userProfileDao(): UserProfileDao
    abstract fun taskDao(): TaskDao
    abstract fun subtaskDao(): SubtaskDao
    abstract fun scheduleDao(): ScheduleDao
    abstract fun habitDao(): HabitDao
    abstract fun habitCompletionDao(): HabitCompletionDao
    abstract fun goalDao(): GoalDao
    abstract fun journalDao(): JournalDao
    abstract fun notificationRecordDao(): NotificationRecordDao
    abstract fun appPreferenceDao(): AppPreferenceDao

    companion object {
        private const val DATABASE_NAME = "dayflow_local.db"

        @Volatile
        private var INSTANCE: DayflowDatabase? = null

        /**
         * Non-destructive migration from v1 to v2 preserving all existing user records.
         */
        val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    "ALTER TABLE application_preferences ADD COLUMN sessionLockTimeout TEXT NOT NULL DEFAULT 'MIN_5'"
                )
                db.execSQL(
                    "ALTER TABLE notifications ADD COLUMN lastSyncedEpochMs INTEGER NOT NULL DEFAULT 0"
                )
            }
        }

        fun getInstance(context: Context): DayflowDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    DayflowDatabase::class.java,
                    DATABASE_NAME
                )
                    .addMigrations(MIGRATION_1_2)
                    .build()
                    .also { INSTANCE = it }
            }
        }
    }
}
