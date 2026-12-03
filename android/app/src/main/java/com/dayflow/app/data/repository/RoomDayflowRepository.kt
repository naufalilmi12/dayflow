package com.dayflow.app.data.repository

import androidx.room.withTransaction
import com.dayflow.app.data.local.AppPreferenceEntity
import com.dayflow.app.data.local.DayflowDatabase
import com.dayflow.app.data.local.DayflowPreferencesDataStore
import com.dayflow.app.data.local.GoalEntity
import com.dayflow.app.data.local.GoalMilestoneEntity
import com.dayflow.app.data.local.HabitCompletionEntity
import com.dayflow.app.data.local.HabitEntity
import com.dayflow.app.data.local.JournalEntity
import com.dayflow.app.data.local.NotificationRecordEntity
import com.dayflow.app.data.local.ScheduleEntity
import com.dayflow.app.data.local.StoredAppPreferences
import com.dayflow.app.data.local.SubtaskEntity
import com.dayflow.app.data.local.TaskEntity
import com.dayflow.app.data.local.UserProfileEntity
import com.dayflow.app.data.model.AccentColorPreference
import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.ActivityPriority
import com.dayflow.app.data.model.AuthProvider
import com.dayflow.app.data.model.AuthSession
import com.dayflow.app.data.model.BackupPreviewSummary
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
import com.dayflow.app.data.model.NotificationRecord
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
import com.dayflow.app.security.DayflowEncryptor
import com.dayflow.app.security.PasswordHasher
import com.dayflow.app.security.SessionTokenGenerator
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.util.Locale
import java.util.UUID

data class PersistedWorkspaceSnapshot(
    val profile: UserProfileEntity?,
    val activities: List<ScheduleActivity>,
    val tasks: List<TaskItem>,
    val habits: List<HabitItem>,
    val goals: List<PersonalGoal>,
    val journals: List<JournalEntry>,
    val notifications: List<NotificationRecord>,
    val settings: WorkspaceSettings
)

/**
 * Persistent local Repository Pattern bridging Room Database, Jetpack DataStore,
 * PBKDF2 local authentication, and Android Keystore field encryption.
 */
class RoomDayflowRepository(
    private val database: DayflowDatabase,
    private val dataStore: DayflowPreferencesDataStore,
    private val encryptor: DayflowEncryptor,
    private val starterDataProvider: FoundationRepository = LocalFoundationRepository()
) {
    private val profileDao = database.userProfileDao()
    private val scheduleDao = database.scheduleDao()
    private val taskDao = database.taskDao()
    private val subtaskDao = database.subtaskDao()
    private val habitDao = database.habitDao()
    private val habitCompletionDao = database.habitCompletionDao()
    private val goalDao = database.goalDao()
    private val journalDao = database.journalDao()
    private val notificationDao = database.notificationRecordDao()
    private val preferenceDao = database.appPreferenceDao()

    val storedPreferencesFlow: Flow<StoredAppPreferences> = dataStore.preferencesFlow

    suspend fun loadInitialSessionState(): Pair<AuthSession?, Boolean> {
        val session = dataStore.readSession() ?: return null to false
        val profile = profileDao.findById(session.userId)
        if (profile == null) {
            dataStore.clearSession()
            return null to false
        }
        val prefs = dataStore.preferencesFlow.first()
        val shouldLock = if (prefs.isSessionLocked) {
            true
        } else {
            shouldAutoLock(
                session = session,
                timeout = prefs.sessionLockTimeout,
                lastBackgroundMs = prefs.lastBackgroundEpochMs
            )
        }
        if (shouldLock && !prefs.isSessionLocked) {
            dataStore.setSessionLocked(true)
        }
        return session to shouldLock
    }

    suspend fun evaluateAutoLockOnResume(session: AuthSession?): Boolean {
        if (session == null) return false
        val prefs = dataStore.preferencesFlow.first()
        val shouldLock = prefs.isSessionLocked || shouldAutoLock(
            session = session,
            timeout = prefs.sessionLockTimeout,
            lastBackgroundMs = prefs.lastBackgroundEpochMs
        )
        if (shouldLock && !prefs.isSessionLocked) {
            dataStore.setSessionLocked(true)
        }
        return shouldLock
    }

    suspend fun recordBackgroundEvent() {
        dataStore.recordBackgroundTimestamp(System.currentTimeMillis())
    }

    private fun shouldAutoLock(
        session: AuthSession,
        timeout: SessionLockTimeout,
        lastBackgroundMs: Long
    ): Boolean {
        if (session.provider == AuthProvider.LOCAL_GUEST_WORKSPACE) return false
        if (timeout == SessionLockTimeout.OFF) return false
        if (lastBackgroundMs <= 0L) return false
        val elapsedMs = System.currentTimeMillis() - lastBackgroundMs
        return if (timeout == SessionLockTimeout.IMMEDIATE) {
            elapsedMs >= 1_000L
        } else {
            elapsedMs >= timeout.minutes * 60_000L
        }
    }

    // ---------------- LOCAL AUTHENTICATION ----------------

    suspend fun registerLocalAccount(
        fullName: String,
        email: String,
        password: String,
        includeStarterTemplates: Boolean
    ): Result<AuthSession> = runCatching {
        val cleanName = fullName.trim()
        val cleanEmail = email.trim().lowercase(Locale.ROOT)
        require(cleanName.length >= 2) { "Full name must be at least 2 characters." }
        require(EMAIL_REGEX.matches(cleanEmail)) { "Enter a valid email address." }
        require(password.length >= 8) { "Password must be at least 8 characters." }

        val existing = profileDao.findByEmail(cleanEmail)
        if (existing != null) {
            throw IllegalArgumentException("An account with this email already exists on this device.")
        }

        val now = System.currentTimeMillis()
        val userId = UUID.randomUUID().toString()
        val passwordHash = withContext(Dispatchers.Default) {
            PasswordHasher.hashPassword(password)
        }
        val bioEncrypted = withContext(Dispatchers.Default) {
            encryptor.encrypt("Focused daily planning on this device.")
        }
        val currentPrefs = dataStore.preferencesFlow.first()

        database.withTransaction {
            profileDao.upsert(
                UserProfileEntity(
                    userId = userId,
                    fullName = cleanName,
                    email = cleanEmail,
                    bioEncrypted = bioEncrypted,
                    dailyFocusTargetHours = currentPrefs.dailyFocusTargetHours,
                    passwordHash = passwordHash,
                    isGuestWorkspace = false,
                    createdAtEpochMs = now,
                    updatedAtEpochMs = now
                )
            )
            preferenceDao.upsert(
                AppPreferenceEntity(
                    ownerUserId = userId,
                    themeMode = currentPrefs.themeMode.name,
                    accentColor = currentPrefs.accentColor.name,
                    layoutDensity = currentPrefs.layoutDensity.name,
                    scheduleReminder = currentPrefs.notifications.scheduleReminder,
                    taskReminder = currentPrefs.notifications.taskReminder,
                    habitReminder = currentPrefs.notifications.habitReminder,
                    goalReminder = currentPrefs.notifications.goalReminder,
                    dailyReviewReminder = currentPrefs.notifications.dailyReviewReminder,
                    reminderTimeMinutes = currentPrefs.notifications.reminderTimeMinutes,
                    soundPreference = currentPrefs.notifications.soundPreference.name,
                    sessionLockTimeout = currentPrefs.sessionLockTimeout.name
                )
            )
            if (includeStarterTemplates) {
                seedStarterWorkspaceInTransaction(userId, LocalDate.now())
            }
        }

        val tokenHash = SessionTokenGenerator.hashToken(SessionTokenGenerator.newSessionToken())
        val session = AuthSession(
            userId = userId,
            fullName = cleanName,
            email = cleanEmail,
            provider = AuthProvider.LOCAL_REGISTERED_ACCOUNT,
            sessionTokenHash = tokenHash,
            lastActiveEpochMs = now
        )
        dataStore.saveSession(session)
        session
    }

    suspend fun signInLocalAccount(email: String, password: String): Result<AuthSession> = runCatching {
        val cleanEmail = email.trim().lowercase(Locale.ROOT)
        require(EMAIL_REGEX.matches(cleanEmail)) { "Enter a valid email address." }
        require(password.isNotEmpty()) { "Password is required." }

        val profile = profileDao.findByEmail(cleanEmail)
            ?: throw IllegalArgumentException("No local account found for $cleanEmail on this device.")
        if (profile.isGuestWorkspace) {
            throw IllegalArgumentException("Guest workspace does not use password login.")
        }
        val verified = withContext(Dispatchers.Default) {
            PasswordHasher.verifyPassword(password, profile.passwordHash)
        }
        if (!verified) {
            throw IllegalArgumentException("Incorrect email or password.")
        }

        val now = System.currentTimeMillis()
        val tokenHash = SessionTokenGenerator.hashToken(SessionTokenGenerator.newSessionToken())
        val session = AuthSession(
            userId = profile.userId,
            fullName = profile.fullName,
            email = profile.email,
            provider = AuthProvider.LOCAL_REGISTERED_ACCOUNT,
            sessionTokenHash = tokenHash,
            lastActiveEpochMs = now
        )

        val storedPref = preferenceDao.getPreferences(profile.userId)
        if (storedPref != null) {
            dataStore.saveAppearance(
                themeMode = enumOrDefault(storedPref.themeMode, ThemeModePreference.DARK),
                accentColor = enumOrDefault(storedPref.accentColor, AccentColorPreference.ELECTRIC),
                layoutDensity = enumOrDefault(storedPref.layoutDensity, LayoutDensityPreference.COMFORTABLE),
                sessionLockTimeout = enumOrDefault(storedPref.sessionLockTimeout, SessionLockTimeout.MIN_5)
            )
            dataStore.saveDailyFocusTargetHours(profile.dailyFocusTargetHours)
            dataStore.saveNotificationPreferences(
                NotificationPreferences(
                    scheduleReminder = storedPref.scheduleReminder,
                    taskReminder = storedPref.taskReminder,
                    habitReminder = storedPref.habitReminder,
                    goalReminder = storedPref.goalReminder,
                    dailyReviewReminder = storedPref.dailyReviewReminder,
                    reminderTimeMinutes = storedPref.reminderTimeMinutes,
                    soundPreference = enumOrDefault(storedPref.soundPreference, NotificationSoundPreference.CHIME)
                )
            )
        }
        dataStore.saveSession(session)
        session
    }

    /**
     * Explicit user-consented local guest workspace (never pre-seeded permanently without consent).
     */
    suspend fun enterConsentedGuestWorkspace(): Result<AuthSession> = runCatching {
        val guestId = LOCAL_GUEST_USER_ID
        val now = System.currentTimeMillis()
        val currentPrefs = dataStore.preferencesFlow.first()

        database.withTransaction {
            val existing = profileDao.findById(guestId)
            if (existing == null) {
                profileDao.upsert(
                    UserProfileEntity(
                        userId = guestId,
                        fullName = "Guest Workspace",
                        email = "guest@local.device",
                        bioEncrypted = encryptor.encrypt("Local temporary guest workspace on this device."),
                        dailyFocusTargetHours = currentPrefs.dailyFocusTargetHours,
                        passwordHash = "",
                        isGuestWorkspace = true,
                        createdAtEpochMs = now,
                        updatedAtEpochMs = now
                    )
                )
                preferenceDao.upsert(
                    AppPreferenceEntity(
                        ownerUserId = guestId,
                        themeMode = currentPrefs.themeMode.name,
                        accentColor = currentPrefs.accentColor.name,
                        layoutDensity = currentPrefs.layoutDensity.name,
                        scheduleReminder = currentPrefs.notifications.scheduleReminder,
                        taskReminder = currentPrefs.notifications.taskReminder,
                        habitReminder = currentPrefs.notifications.habitReminder,
                        goalReminder = currentPrefs.notifications.goalReminder,
                        dailyReviewReminder = currentPrefs.notifications.dailyReviewReminder,
                        reminderTimeMinutes = currentPrefs.notifications.reminderTimeMinutes,
                        soundPreference = currentPrefs.notifications.soundPreference.name,
                        sessionLockTimeout = SessionLockTimeout.OFF.name
                    )
                )
                seedStarterWorkspaceInTransaction(guestId, LocalDate.now())
            }
        }

        val tokenHash = SessionTokenGenerator.hashToken(SessionTokenGenerator.newSessionToken())
        val session = AuthSession(
            userId = guestId,
            fullName = profileDao.findById(guestId)?.fullName ?: "Guest Workspace",
            email = profileDao.findById(guestId)?.email ?: "guest@local.device",
            provider = AuthProvider.LOCAL_GUEST_WORKSPACE,
            sessionTokenHash = tokenHash,
            lastActiveEpochMs = now
        )
        dataStore.saveSession(session)
        session
    }

    suspend fun verifyUnlockPassword(userId: String, password: String): Result<Unit> = runCatching {
        val profile = profileDao.findById(userId)
            ?: throw IllegalStateException("Local account no longer exists.")
        if (profile.isGuestWorkspace) {
            dataStore.setSessionLocked(false)
            return@runCatching
        }
        require(password.isNotEmpty()) { "Enter your password to unlock." }
        val verified = withContext(Dispatchers.Default) {
            PasswordHasher.verifyPassword(password, profile.passwordHash)
        }
        if (!verified) {
            throw IllegalArgumentException("Incorrect password. Session remains locked.")
        }
        dataStore.setSessionLocked(false)
    }

    suspend fun lockSession(): Result<Unit> = runCatching {
        dataStore.setSessionLocked(true)
    }

    suspend fun logoutSession(): Result<Unit> = runCatching {
        dataStore.clearSession()
    }

    // ---------------- REACTIVE WORKSPACE OBSERVATION ----------------

    fun observeWorkspaceForUser(userId: String): Flow<PersistedWorkspaceSnapshot> {
        val coreFlow = combine(
            profileDao.observeProfile(userId),
            scheduleDao.observeSchedules(userId),
            taskDao.observeTasksWithSubtasks(userId),
            habitDao.observeHabitsWithCompletions(userId),
            goalDao.observeGoalsWithMilestones(userId)
        ) { profile, schedules, tasks, habits, goals ->
            CoreTablesBundle(profile, schedules, tasks, habits, goals)
        }

        return combine(
            coreFlow,
            journalDao.observeJournalEntries(userId),
            notificationDao.observeNotifications(userId),
            preferenceDao.observePreferences(userId),
            dataStore.preferencesFlow
        ) { core, journals, notifEntities, roomPref, dsPref ->
            val settings = WorkspaceSettings(
                fullName = core.profile?.fullName ?: "DAYFLOW User",
                email = core.profile?.email ?: "",
                bio = core.profile?.bioEncrypted?.let { encryptor.decrypt(it) }.orEmpty(),
                dailyFocusTargetHours = core.profile?.dailyFocusTargetHours ?: dsPref.dailyFocusTargetHours,
                themeMode = enumOrDefault(roomPref?.themeMode, dsPref.themeMode),
                accentColor = enumOrDefault(roomPref?.accentColor, dsPref.accentColor),
                layoutDensity = enumOrDefault(roomPref?.layoutDensity, dsPref.layoutDensity),
                sessionLockTimeout = enumOrDefault(roomPref?.sessionLockTimeout, dsPref.sessionLockTimeout),
                notifications = if (roomPref != null) {
                    NotificationPreferences(
                        scheduleReminder = roomPref.scheduleReminder,
                        taskReminder = roomPref.taskReminder,
                        habitReminder = roomPref.habitReminder,
                        goalReminder = roomPref.goalReminder,
                        dailyReviewReminder = roomPref.dailyReviewReminder,
                        reminderTimeMinutes = roomPref.reminderTimeMinutes,
                        soundPreference = enumOrDefault(roomPref.soundPreference, NotificationSoundPreference.CHIME)
                    )
                } else {
                    dsPref.notifications
                }
            )

            PersistedWorkspaceSnapshot(
                profile = core.profile,
                activities = core.schedules.map { it.toDomain() },
                tasks = core.tasks.map { it.toDomain() },
                habits = core.habits.map { it.toDomain() },
                goals = core.goals.map { it.toDomain() },
                journals = journals.map { it.toDomain(encryptor) },
                notifications = notifEntities.map { it.toDomain() },
                settings = settings
            )
        }
    }

    // ---------------- SCHEDULE CRUD ----------------

    suspend fun saveActivity(
        userId: String,
        existingId: String?,
        title: String,
        description: String,
        date: LocalDate,
        startMinutes: Int,
        endMinutes: Int,
        category: ActivityCategory,
        priority: ActivityPriority,
        completed: Boolean
    ): Result<Unit> = runCatching {
        val cleanTitle = title.trim().ifEmpty { "Untitled Activity" }
        val boundedStart = startMinutes.coerceIn(0, 1438)
        val boundedEnd = endMinutes.coerceIn(boundedStart + 1, 1439)
        scheduleDao.upsert(
            ScheduleEntity(
                id = existingId ?: UUID.randomUUID().toString(),
                ownerUserId = userId,
                title = cleanTitle,
                description = description.trim(),
                dateEpochDay = date.toEpochDay(),
                startMinutes = boundedStart,
                endMinutes = boundedEnd,
                category = category.name,
                priority = priority.name,
                completed = completed
            )
        )
    }

    suspend fun toggleActivityComplete(userId: String, activityId: String): Result<Unit> = runCatching {
        val existing = scheduleDao.findById(activityId)
            ?: throw IllegalStateException("Schedule item not found.")
        if (existing.ownerUserId != userId) throw SecurityException("Access denied.")
        scheduleDao.upsert(existing.copy(completed = !existing.completed))
    }

    suspend fun deleteActivity(userId: String, activityId: String): Result<Unit> = runCatching {
        scheduleDao.deleteById(activityId, userId)
    }

    // ---------------- TASK & SUBTASK CRUD ----------------

    suspend fun saveTask(
        userId: String,
        existingId: String?,
        title: String,
        description: String,
        dueDate: LocalDate,
        dueTimeMinutes: Int,
        priority: TaskPriority,
        category: TaskCategory,
        status: TaskStatus,
        today: LocalDate
    ): Result<Unit> = runCatching {
        val cleanTitle = title.trim().ifEmpty { "Untitled Task" }
        val existing = existingId?.let { taskDao.findTaskById(it) }
        if (existing != null && existing.ownerUserId != userId) throw SecurityException("Access denied.")
        taskDao.upsertTask(
            TaskEntity(
                id = existingId ?: UUID.randomUUID().toString(),
                ownerUserId = userId,
                title = cleanTitle,
                description = description.trim(),
                dueDateEpochDay = dueDate.toEpochDay(),
                dueTimeMinutes = dueTimeMinutes.coerceIn(0, 1439),
                priority = priority.name,
                category = category.name,
                status = status.name,
                completed = status == TaskStatus.COMPLETED,
                createdDateEpochDay = existing?.createdDateEpochDay ?: today.toEpochDay()
            )
        )
    }

    suspend fun toggleTaskComplete(userId: String, taskId: String): Result<Unit> = runCatching {
        val task = taskDao.findTaskById(taskId) ?: throw IllegalStateException("Task not found.")
        if (task.ownerUserId != userId) throw SecurityException("Access denied.")
        val nextDone = !task.completed
        val currentStatus = enumOrDefault(task.status, TaskStatus.TODO)
        val nextStatus = when {
            nextDone -> TaskStatus.COMPLETED
            currentStatus == TaskStatus.COMPLETED -> TaskStatus.TODO
            else -> currentStatus
        }
        taskDao.upsertTask(task.copy(completed = nextDone, status = nextStatus.name))
    }

    suspend fun updateTaskStatus(userId: String, taskId: String, nextStatus: TaskStatus): Result<Unit> = runCatching {
        val task = taskDao.findTaskById(taskId) ?: throw IllegalStateException("Task not found.")
        if (task.ownerUserId != userId) throw SecurityException("Access denied.")
        taskDao.upsertTask(
            task.copy(
                status = nextStatus.name,
                completed = nextStatus == TaskStatus.COMPLETED
            )
        )
    }

    suspend fun deleteTask(userId: String, taskId: String): Result<Unit> = runCatching {
        taskDao.deleteTaskById(taskId, userId)
    }

    suspend fun addSubtask(userId: String, taskId: String, title: String): Result<Unit> = runCatching {
        val clean = title.trim()
        require(clean.isNotEmpty()) { "Subtask title cannot be empty." }
        val task = taskDao.findTaskById(taskId) ?: throw IllegalStateException("Task not found.")
        if (task.ownerUserId != userId) throw SecurityException("Access denied.")
        subtaskDao.upsert(
            SubtaskEntity(
                id = UUID.randomUUID().toString(),
                taskId = taskId,
                title = clean,
                completed = false
            )
        )
    }

    suspend fun toggleSubtask(userId: String, taskId: String, subtaskId: String): Result<Unit> = runCatching {
        val task = taskDao.findTaskById(taskId) ?: throw IllegalStateException("Task not found.")
        if (task.ownerUserId != userId) throw SecurityException("Access denied.")
        subtaskDao.toggleCompleted(taskId, subtaskId)
    }

    suspend fun deleteSubtask(userId: String, taskId: String, subtaskId: String): Result<Unit> = runCatching {
        val task = taskDao.findTaskById(taskId) ?: throw IllegalStateException("Task not found.")
        if (task.ownerUserId != userId) throw SecurityException("Access denied.")
        subtaskDao.deleteById(taskId, subtaskId)
    }

    // ---------------- HABIT & COMPLETION CRUD ----------------

    suspend fun saveHabit(
        userId: String,
        existingId: String?,
        name: String,
        description: String,
        category: HabitCategory,
        frequency: HabitFrequency,
        scheduledDays: Set<Int>,
        targetDaysPerWeek: Int,
        notes: String,
        today: LocalDate
    ): Result<Unit> = runCatching {
        val cleanName = name.trim().ifEmpty { "Untitled Habit" }
        val normalizedDays = if (frequency == HabitFrequency.SPECIFIC_DAYS && scheduledDays.isNotEmpty()) {
            scheduledDays.filter { it in 0..6 }.toSet().ifEmpty { setOf(0, 1, 2, 3, 4) }
        } else {
            setOf(0, 1, 2, 3, 4, 5, 6)
        }
        val normalizedTarget = when (frequency) {
            HabitFrequency.DAILY -> 7
            HabitFrequency.SPECIFIC_DAYS -> normalizedDays.size
            HabitFrequency.WEEKLY -> targetDaysPerWeek.coerceIn(1, 7)
        }
        val existing = existingId?.let { habitDao.findById(it) }
        if (existing != null && existing.ownerUserId != userId) throw SecurityException("Access denied.")

        habitDao.upsertHabit(
            HabitEntity(
                id = existingId ?: UUID.randomUUID().toString(),
                ownerUserId = userId,
                name = cleanName,
                description = description.trim(),
                category = category.name,
                frequency = frequency.name,
                scheduledDaysCsv = normalizedDays.sorted().joinToString(","),
                targetDaysPerWeek = normalizedTarget,
                notes = notes.trim(),
                createdDateEpochDay = existing?.createdDateEpochDay ?: today.toEpochDay()
            )
        )
    }

    suspend fun toggleHabitDate(userId: String, habitId: String, date: LocalDate): Result<Unit> = runCatching {
        val habit = habitDao.findById(habitId) ?: throw IllegalStateException("Habit not found.")
        if (habit.ownerUserId != userId) throw SecurityException("Access denied.")
        val epoch = date.toEpochDay()
        database.withTransaction {
            val count = habitCompletionDao.countOnDate(habitId, epoch)
            if (count > 0) {
                habitCompletionDao.deleteOnDate(habitId, epoch)
            } else {
                habitCompletionDao.insert(HabitCompletionEntity(habitId = habitId, completedDateEpochDay = epoch))
            }
        }
    }

    suspend fun deleteHabit(userId: String, habitId: String): Result<Unit> = runCatching {
        habitDao.deleteById(habitId, userId)
    }

    // ---------------- GOAL & MILESTONE CRUD ----------------

    suspend fun saveGoal(
        userId: String,
        existingId: String?,
        title: String,
        description: String,
        category: GoalCategory,
        startDate: LocalDate,
        targetDate: LocalDate,
        priority: GoalPriority,
        status: GoalStatus,
        notes: String
    ): Result<Unit> = runCatching {
        val cleanTitle = title.trim().ifEmpty { "Untitled Goal" }
        val safeTarget = if (targetDate.isBefore(startDate)) startDate else targetDate
        val existing = existingId?.let { goalDao.findById(it) }
        if (existing != null && existing.ownerUserId != userId) throw SecurityException("Access denied.")

        val nextProgress = existing?.progressPct ?: if (status == GoalStatus.COMPLETED) 100 else 0
        goalDao.upsertGoal(
            GoalEntity(
                id = existingId ?: UUID.randomUUID().toString(),
                ownerUserId = userId,
                title = cleanTitle,
                description = description.trim(),
                category = category.name,
                startDateEpochDay = startDate.toEpochDay(),
                targetDateEpochDay = safeTarget.toEpochDay(),
                priority = priority.name,
                status = status.name,
                progressPct = nextProgress,
                notes = notes.trim()
            )
        )
    }

    suspend fun updateGoalStatus(userId: String, goalId: String, status: GoalStatus): Result<Unit> = runCatching {
        val withMilestones = goalDao.getGoalsWithMilestones(userId).find { it.goal.id == goalId }
            ?: throw IllegalStateException("Goal not found.")
        val nextPct = if (status == GoalStatus.COMPLETED && withMilestones.milestones.isEmpty()) {
            100
        } else {
            withMilestones.goal.progressPct
        }
        goalDao.upsertGoal(withMilestones.goal.copy(status = status.name, progressPct = nextPct))
    }

    suspend fun deleteGoal(userId: String, goalId: String): Result<Unit> = runCatching {
        goalDao.deleteById(goalId, userId)
    }

    suspend fun addMilestone(userId: String, goalId: String, title: String): Result<Unit> = runCatching {
        val clean = title.trim()
        require(clean.isNotEmpty()) { "Milestone title cannot be empty." }
        database.withTransaction {
            val current = goalDao.getGoalsWithMilestones(userId).find { it.goal.id == goalId }
                ?: throw IllegalStateException("Goal not found.")
            val newMs = GoalMilestoneEntity(
                id = UUID.randomUUID().toString(),
                goalId = goalId,
                title = clean,
                completed = false
            )
            goalDao.upsertMilestone(newMs)
            val updatedDomain = LocalFoundationRepository.reconcileGoalMilestones(
                current.toDomain(),
                (current.milestones + newMs).map { GoalMilestone(it.id, it.title, it.completed) }
            )
            goalDao.upsertGoal(
                current.goal.copy(
                    progressPct = updatedDomain.progressPct,
                    status = updatedDomain.status.name
                )
            )
        }
    }

    suspend fun toggleMilestone(userId: String, goalId: String, milestoneId: String): Result<Unit> = runCatching {
        database.withTransaction {
            val current = goalDao.getGoalsWithMilestones(userId).find { it.goal.id == goalId }
                ?: throw IllegalStateException("Goal not found.")
            val toggled = current.milestones.map {
                if (it.id == milestoneId) it.copy(completed = !it.completed) else it
            }
            val changed = toggled.find { it.id == milestoneId } ?: return@withTransaction
            goalDao.upsertMilestone(changed)
            val updatedDomain = LocalFoundationRepository.reconcileGoalMilestones(
                current.toDomain(),
                toggled.map { GoalMilestone(it.id, it.title, it.completed) }
            )
            goalDao.upsertGoal(
                current.goal.copy(
                    progressPct = updatedDomain.progressPct,
                    status = updatedDomain.status.name
                )
            )
        }
    }

    suspend fun deleteMilestone(userId: String, goalId: String, milestoneId: String): Result<Unit> = runCatching {
        database.withTransaction {
            val current = goalDao.getGoalsWithMilestones(userId).find { it.goal.id == goalId }
                ?: throw IllegalStateException("Goal not found.")
            goalDao.deleteMilestone(goalId, milestoneId)
            val remaining = current.milestones.filterNot { it.id == milestoneId }
            val updatedDomain = LocalFoundationRepository.reconcileGoalMilestones(
                current.toDomain(),
                remaining.map { GoalMilestone(it.id, it.title, it.completed) }
            )
            goalDao.upsertGoal(
                current.goal.copy(
                    progressPct = updatedDomain.progressPct,
                    status = updatedDomain.status.name
                )
            )
        }
    }

    // ---------------- JOURNAL CRUD (KEYSTORE ENCRYPTED AT REST) ----------------

    suspend fun saveJournalEntry(
        userId: String,
        existingId: String?,
        date: LocalDate,
        title: String,
        content: String,
        mood: JournalMood,
        category: JournalCategory,
        tagsRaw: String,
        highlightOfDay: String,
        incompleteTasksNote: String,
        reviewAnswers: DailyReviewAnswers
    ): Result<Unit> = runCatching {
        val cleanTitle = title.trim().ifEmpty { "Daily Reflection" }
        val parsedTags = tagsRaw.split(",")
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .distinct()
        val timeStamp = "${date.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))} · ${LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"))}"

        val entry = JournalEntry(
            id = existingId ?: UUID.randomUUID().toString(),
            date = date,
            title = cleanTitle,
            content = content.trim(),
            mood = mood,
            category = category,
            tags = parsedTags,
            highlightOfDay = highlightOfDay.trim(),
            incompleteTasksNote = incompleteTasksNote.trim(),
            reviewAnswers = reviewAnswers,
            updatedAtLabel = timeStamp
        )
        journalDao.upsert(entry.toEntity(userId, encryptor))
    }

    suspend fun deleteJournalEntry(userId: String, entryId: String): Result<Unit> = runCatching {
        journalDao.deleteById(entryId, userId)
    }

    // ---------------- SETTINGS, PREFERENCES & NOTIFICATIONS ----------------

    suspend fun updateProfileSettings(
        userId: String,
        fullName: String,
        email: String,
        bio: String,
        dailyFocusTargetHours: Float
    ): Result<AuthSession?> = runCatching {
        val profile = profileDao.findById(userId) ?: throw IllegalStateException("Profile not found.")
        val cleanName = fullName.trim()
        require(cleanName.length >= 2) { "Full name must be at least 2 characters." }
        val cleanEmail = email.trim().lowercase(Locale.ROOT).ifEmpty { profile.email }
        if (!profile.isGuestWorkspace) {
            require(EMAIL_REGEX.matches(cleanEmail)) { "Enter a valid email address." }
            val conflicting = profileDao.findByEmail(cleanEmail)
            if (conflicting != null && conflicting.userId != userId) {
                throw IllegalArgumentException("Another local account already uses this email.")
            }
        }
        val clampedHours = dailyFocusTargetHours.coerceIn(1f, 16f)
        profileDao.upsert(
            profile.copy(
                fullName = cleanName,
                email = cleanEmail,
                bioEncrypted = encryptor.encrypt(bio.trim()),
                dailyFocusTargetHours = clampedHours,
                updatedAtEpochMs = System.currentTimeMillis()
            )
        )
        dataStore.saveDailyFocusTargetHours(clampedHours)
        val currentSession = dataStore.readSession()
        if (currentSession != null && currentSession.userId == userId) {
            val updatedSession = currentSession.copy(fullName = cleanName, email = cleanEmail)
            dataStore.saveSession(updatedSession)
            updatedSession
        } else {
            currentSession
        }
    }

    suspend fun updateAppearanceSettings(
        userId: String,
        themeMode: ThemeModePreference,
        accentColor: AccentColorPreference,
        layoutDensity: LayoutDensityPreference,
        sessionLockTimeout: SessionLockTimeout
    ): Result<Unit> = runCatching {
        dataStore.saveAppearance(themeMode, accentColor, layoutDensity, sessionLockTimeout)
        val existing = preferenceDao.getPreferences(userId)
        preferenceDao.upsert(
            (existing ?: defaultAppPrefEntity(userId)).copy(
                themeMode = themeMode.name,
                accentColor = accentColor.name,
                layoutDensity = layoutDensity.name,
                sessionLockTimeout = sessionLockTimeout.name
            )
        )
    }

    suspend fun updateNotificationPreferences(
        userId: String,
        prefs: NotificationPreferences
    ): Result<Unit> = runCatching {
        dataStore.saveNotificationPreferences(prefs)
        val existing = preferenceDao.getPreferences(userId)
        preferenceDao.upsert(
            (existing ?: defaultAppPrefEntity(userId)).copy(
                scheduleReminder = prefs.scheduleReminder,
                taskReminder = prefs.taskReminder,
                habitReminder = prefs.habitReminder,
                goalReminder = prefs.goalReminder,
                dailyReviewReminder = prefs.dailyReviewReminder,
                reminderTimeMinutes = prefs.reminderTimeMinutes,
                soundPreference = prefs.soundPreference.name
            )
        )
    }

    suspend fun syncNotificationRecords(userId: String, records: List<NotificationRecord>): Result<Unit> = runCatching {
        val nextEntities = records.map {
            NotificationRecordEntity(
                id = "${userId}_${it.id}",
                ownerUserId = userId,
                category = it.category,
                channelId = it.channelId,
                title = it.title,
                message = it.message,
                scheduledAtEpochMs = it.scheduledAtEpochMs,
                enabled = it.enabled,
                lastSyncedEpochMs = it.lastSyncedEpochMs
            )
        }
        val existing = notificationDao.getNotifications(userId)
        val sameSemantics = existing.size == nextEntities.size &&
            existing.zip(nextEntities).all { (a, b) ->
                a.id == b.id &&
                    a.category == b.category &&
                    a.channelId == b.channelId &&
                    a.title == b.title &&
                    a.message == b.message &&
                    a.scheduledAtEpochMs == b.scheduledAtEpochMs &&
                    a.enabled == b.enabled
            }
        if (sameSemantics) return@runCatching

        database.withTransaction {
            notificationDao.deleteAllForUser(userId)
            if (nextEntities.isNotEmpty()) {
                notificationDao.insertAll(nextEntities)
            }
        }
    }

    // ---------------- VALIDATED BACKUP & ATOMIC RESTORE ----------------

    fun validateBackupJson(rawJson: String): Result<BackupPreviewSummary> =
        BackupSerializer.validateAndPreviewBackup(rawJson)

    suspend fun restoreBackupAtomically(userId: String, rawJson: String): Result<String> = runCatching {
        val bundle = withContext(Dispatchers.Default) {
            BackupSerializer.parseAndValidate(rawJson).getOrThrow()
        }

        val updatedBioEncrypted = bundle.settings?.let { imported ->
            withContext(Dispatchers.Default) {
                encryptor.encrypt(imported.bio)
            }
        }

        database.withTransaction {
            scheduleDao.deleteAllForUser(userId)
            taskDao.deleteAllForUser(userId)
            habitDao.deleteAllForUser(userId)
            goalDao.deleteAllForUser(userId)
            journalDao.deleteAllForUser(userId)

            insertActivitiesInTransaction(userId, bundle.activities)
            insertTasksInTransaction(userId, bundle.tasks)
            insertHabitsInTransaction(userId, bundle.habits)
            insertGoalsInTransaction(userId, bundle.goals)
            insertJournalsInTransaction(userId, bundle.journals)

            bundle.settings?.let { imported ->
                val profile = profileDao.findById(userId)
                if (profile != null) {
                    profileDao.upsert(
                        profile.copy(
                            fullName = imported.fullName.ifBlank { profile.fullName },
                            bioEncrypted = updatedBioEncrypted ?: profile.bioEncrypted,
                            dailyFocusTargetHours = imported.dailyFocusTargetHours,
                            updatedAtEpochMs = System.currentTimeMillis()
                        )
                    )
                }
                preferenceDao.upsert(
                    AppPreferenceEntity(
                        ownerUserId = userId,
                        themeMode = imported.themeMode.name,
                        accentColor = imported.accentColor.name,
                        layoutDensity = imported.layoutDensity.name,
                        scheduleReminder = imported.notifications.scheduleReminder,
                        taskReminder = imported.notifications.taskReminder,
                        habitReminder = imported.notifications.habitReminder,
                        goalReminder = imported.notifications.goalReminder,
                        dailyReviewReminder = imported.notifications.dailyReviewReminder,
                        reminderTimeMinutes = imported.notifications.reminderTimeMinutes,
                        soundPreference = imported.notifications.soundPreference.name,
                        sessionLockTimeout = imported.sessionLockTimeout.name
                    )
                )
            }
        }

        bundle.settings?.let { imported ->
            dataStore.saveAppearance(
                themeMode = imported.themeMode,
                accentColor = imported.accentColor,
                layoutDensity = imported.layoutDensity,
                sessionLockTimeout = imported.sessionLockTimeout
            )
            dataStore.saveDailyFocusTargetHours(imported.dailyFocusTargetHours)
            dataStore.saveNotificationPreferences(imported.notifications)

            val currentSession = dataStore.readSession()
            if (currentSession != null && currentSession.userId == userId && imported.fullName.isNotBlank()) {
                dataStore.saveSession(currentSession.copy(fullName = imported.fullName))
            }
        }

        "Restored ${bundle.activities.size} activities, ${bundle.tasks.size} tasks, ${bundle.habits.size} habits, ${bundle.goals.size} goals, ${bundle.journals.size} journal entries."
    }

    suspend fun currentPersistedSession(): AuthSession? = dataStore.readSession()

    private suspend fun seedStarterWorkspaceInTransaction(userId: String, today: LocalDate) {
        insertActivitiesInTransaction(userId, starterDataProvider.getInitialActivities(today))
        insertTasksInTransaction(userId, starterDataProvider.getInitialTasks(today))
        insertHabitsInTransaction(userId, starterDataProvider.getInitialHabits(today))
        insertGoalsInTransaction(userId, starterDataProvider.getInitialGoals(today))
        insertJournalsInTransaction(userId, starterDataProvider.getInitialJournalEntries(today))
    }

    private suspend fun insertActivitiesInTransaction(userId: String, items: List<ScheduleActivity>) {
        if (items.isEmpty()) return
        scheduleDao.insertAll(
            items.map { act ->
                ScheduleEntity(
                    id = "${userId}_${act.id}",
                    ownerUserId = userId,
                    title = act.title,
                    description = act.description,
                    dateEpochDay = act.date.toEpochDay(),
                    startMinutes = act.startMinutes,
                    endMinutes = act.endMinutes,
                    category = act.category.name,
                    priority = act.priority.name,
                    completed = act.completed
                )
            }
        )
    }

    private suspend fun insertTasksInTransaction(userId: String, items: List<TaskItem>) {
        items.forEach { task ->
            val persistedTaskId = "${userId}_${task.id}"
            taskDao.upsertTask(
                TaskEntity(
                    id = persistedTaskId,
                    ownerUserId = userId,
                    title = task.title,
                    description = task.description,
                    dueDateEpochDay = task.dueDate.toEpochDay(),
                    dueTimeMinutes = task.dueTimeMinutes,
                    priority = task.priority.name,
                    category = task.category.name,
                    status = task.status.name,
                    completed = task.completed,
                    createdDateEpochDay = task.createdDate.toEpochDay()
                )
            )
            if (task.subtasks.isNotEmpty()) {
                taskDao.insertSubtasks(
                    task.subtasks.map { sub ->
                        SubtaskEntity(
                            id = "${persistedTaskId}_${sub.id}",
                            taskId = persistedTaskId,
                            title = sub.title,
                            completed = sub.completed
                        )
                    }
                )
            }
        }
    }

    private suspend fun insertHabitsInTransaction(userId: String, items: List<HabitItem>) {
        items.forEach { habit ->
            val persistedHabitId = "${userId}_${habit.id}"
            habitDao.upsertHabit(
                HabitEntity(
                    id = persistedHabitId,
                    ownerUserId = userId,
                    name = habit.name,
                    description = habit.description,
                    category = habit.category.name,
                    frequency = habit.frequency.name,
                    scheduledDaysCsv = habit.scheduledDays.sorted().joinToString(","),
                    targetDaysPerWeek = habit.targetDaysPerWeek,
                    notes = habit.notes,
                    createdDateEpochDay = habit.createdDate.toEpochDay()
                )
            )
            if (habit.completedDates.isNotEmpty()) {
                habitCompletionDao.insertAll(
                    habit.completedDates.map { date ->
                        HabitCompletionEntity(
                            habitId = persistedHabitId,
                            completedDateEpochDay = date.toEpochDay()
                        )
                    }
                )
            }
        }
    }

    private suspend fun insertGoalsInTransaction(userId: String, items: List<PersonalGoal>) {
        items.forEach { goal ->
            val persistedGoalId = "${userId}_${goal.id}"
            goalDao.upsertGoal(
                GoalEntity(
                    id = persistedGoalId,
                    ownerUserId = userId,
                    title = goal.title,
                    description = goal.description,
                    category = goal.category.name,
                    startDateEpochDay = goal.startDate.toEpochDay(),
                    targetDateEpochDay = goal.targetDate.toEpochDay(),
                    priority = goal.priority.name,
                    status = goal.status.name,
                    progressPct = goal.progressPct,
                    notes = goal.notes
                )
            )
            if (goal.milestones.isNotEmpty()) {
                goalDao.insertMilestones(
                    goal.milestones.map { ms ->
                        GoalMilestoneEntity(
                            id = "${persistedGoalId}_${ms.id}",
                            goalId = persistedGoalId,
                            title = ms.title,
                            completed = ms.completed
                        )
                    }
                )
            }
        }
    }

    private suspend fun insertJournalsInTransaction(userId: String, items: List<JournalEntry>) {
        if (items.isEmpty()) return
        journalDao.insertAll(
            items.map { entry ->
                entry.copy(id = "${userId}_${entry.id}").toEntity(userId, encryptor)
            }
        )
    }

    private fun defaultAppPrefEntity(userId: String) = AppPreferenceEntity(
        ownerUserId = userId,
        themeMode = ThemeModePreference.DARK.name,
        accentColor = AccentColorPreference.ELECTRIC.name,
        layoutDensity = LayoutDensityPreference.COMFORTABLE.name,
        scheduleReminder = true,
        taskReminder = true,
        habitReminder = true,
        goalReminder = true,
        dailyReviewReminder = false,
        reminderTimeMinutes = 20 * 60,
        soundPreference = NotificationSoundPreference.CHIME.name,
        sessionLockTimeout = SessionLockTimeout.MIN_5.name
    )

    companion object {
        private const val LOCAL_GUEST_USER_ID = "local_guest_workspace"
        private val EMAIL_REGEX = Regex("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
    }
}

private data class CoreTablesBundle(
    val profile: UserProfileEntity?,
    val schedules: List<ScheduleEntity>,
    val tasks: List<com.dayflow.app.data.local.TaskWithSubtasks>,
    val habits: List<com.dayflow.app.data.local.HabitWithCompletions>,
    val goals: List<com.dayflow.app.data.local.GoalWithMilestones>
)

private fun ScheduleEntity.toDomain() = ScheduleActivity(
    id = id,
    title = title,
    description = description,
    date = LocalDate.ofEpochDay(dateEpochDay),
    startMinutes = startMinutes,
    endMinutes = endMinutes,
    category = enumOrDefault(category, ActivityCategory.Personal),
    priority = enumOrDefault(priority, ActivityPriority.Medium),
    completed = completed
)

private fun com.dayflow.app.data.local.TaskWithSubtasks.toDomain() = TaskItem(
    id = task.id,
    title = task.title,
    description = task.description,
    dueDate = LocalDate.ofEpochDay(task.dueDateEpochDay),
    dueTimeMinutes = task.dueTimeMinutes,
    priority = enumOrDefault(task.priority, TaskPriority.Medium),
    category = enumOrDefault(task.category, TaskCategory.Personal),
    status = enumOrDefault(task.status, TaskStatus.TODO),
    completed = task.completed,
    subtasks = subtasks.map { SubtaskItem(id = it.id, title = it.title, completed = it.completed) },
    createdDate = LocalDate.ofEpochDay(task.createdDateEpochDay)
)

private fun com.dayflow.app.data.local.HabitWithCompletions.toDomain(): HabitItem {
    val parsedDays = habit.scheduledDaysCsv.split(",")
        .mapNotNull { it.trim().toIntOrNull() }
        .filter { it in 0..6 }
        .toSet()
        .ifEmpty { setOf(0, 1, 2, 3, 4, 5, 6) }
    return HabitItem(
        id = habit.id,
        name = habit.name,
        description = habit.description,
        category = enumOrDefault(habit.category, HabitCategory.Personal),
        frequency = enumOrDefault(habit.frequency, HabitFrequency.DAILY),
        scheduledDays = parsedDays,
        targetDaysPerWeek = habit.targetDaysPerWeek,
        notes = habit.notes,
        completedDates = completions.map { LocalDate.ofEpochDay(it.completedDateEpochDay) }.toSet(),
        createdDate = LocalDate.ofEpochDay(habit.createdDateEpochDay)
    )
}

private fun com.dayflow.app.data.local.GoalWithMilestones.toDomain() = PersonalGoal(
    id = goal.id,
    title = goal.title,
    description = goal.description,
    category = enumOrDefault(goal.category, GoalCategory.PERSONAL_DEVELOPMENT),
    startDate = LocalDate.ofEpochDay(goal.startDateEpochDay),
    targetDate = LocalDate.ofEpochDay(goal.targetDateEpochDay),
    priority = enumOrDefault(goal.priority, GoalPriority.Medium),
    status = enumOrDefault(goal.status, GoalStatus.IN_PROGRESS),
    progressPct = goal.progressPct,
    milestones = milestones.map { GoalMilestone(id = it.id, title = it.title, completed = it.completed) },
    notes = goal.notes
)

private fun JournalEntry.toEntity(userId: String, encryptor: DayflowEncryptor): JournalEntity {
    val reviewJson = JSONObject().apply {
        put("accomplished", reviewAnswers.accomplished)
        put("wentWell", reviewAnswers.wentWell)
        put("challenges", reviewAnswers.challenges)
        put("learned", reviewAnswers.learned)
        put("improveTomorrow", reviewAnswers.improveTomorrow)
        put("gratefulFor", reviewAnswers.gratefulFor)
    }.toString()

    return JournalEntity(
        id = id,
        ownerUserId = userId,
        dateEpochDay = date.toEpochDay(),
        title = title,
        contentEncrypted = encryptor.encrypt(content),
        mood = mood.name,
        category = category.name,
        tagsCsv = tags.joinToString(","),
        highlightEncrypted = encryptor.encrypt(highlightOfDay),
        incompleteTasksNoteEncrypted = encryptor.encrypt(incompleteTasksNote),
        reviewAnswersJsonEncrypted = encryptor.encrypt(reviewJson),
        updatedAtLabel = updatedAtLabel
    )
}

private fun JournalEntity.toDomain(encryptor: DayflowEncryptor): JournalEntry {
    val decryptedReview = encryptor.decrypt(reviewAnswersJsonEncrypted)
    val ansObj = runCatching { JSONObject(decryptedReview) }.getOrNull() ?: JSONObject()
    val tags = tagsCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() }

    return JournalEntry(
        id = id,
        date = LocalDate.ofEpochDay(dateEpochDay),
        title = title,
        content = encryptor.decrypt(contentEncrypted),
        mood = enumOrDefault(mood, JournalMood.NORMAL),
        category = enumOrDefault(category, JournalCategory.PERSONAL),
        tags = tags,
        highlightOfDay = encryptor.decrypt(highlightEncrypted),
        incompleteTasksNote = encryptor.decrypt(incompleteTasksNoteEncrypted),
        reviewAnswers = DailyReviewAnswers(
            accomplished = ansObj.optString("accomplished", ""),
            wentWell = ansObj.optString("wentWell", ""),
            challenges = ansObj.optString("challenges", ""),
            learned = ansObj.optString("learned", ""),
            improveTomorrow = ansObj.optString("improveTomorrow", ""),
            gratefulFor = ansObj.optString("gratefulFor", "")
        ),
        updatedAtLabel = updatedAtLabel
    )
}

private fun NotificationRecordEntity.toDomain() = NotificationRecord(
    id = id,
    category = category,
    channelId = channelId,
    title = title,
    message = message,
    scheduledAtEpochMs = scheduledAtEpochMs,
    enabled = enabled,
    lastSyncedEpochMs = lastSyncedEpochMs
)

private inline fun <reified T : Enum<T>> enumOrDefault(raw: String?, fallback: T): T =
    enumValues<T>().firstOrNull { it.name.equals(raw, ignoreCase = true) } ?: fallback
