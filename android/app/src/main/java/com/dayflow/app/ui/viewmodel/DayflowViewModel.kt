package com.dayflow.app.ui.viewmodel

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.dayflow.app.data.local.DayflowDatabase
import com.dayflow.app.data.local.DayflowPreferencesDataStore
import com.dayflow.app.data.model.AccentColorPreference
import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.ActivityPriority
import com.dayflow.app.data.model.AnalyticsPeriod
import com.dayflow.app.data.model.AnalyticsSummary
import com.dayflow.app.data.model.AuthMode
import com.dayflow.app.data.model.AuthSession
import com.dayflow.app.data.model.BackupPreviewSummary
import com.dayflow.app.data.model.DailyOverviewMetrics
import com.dayflow.app.data.model.DailyReviewAnswers
import com.dayflow.app.data.model.DayflowRoute
import com.dayflow.app.data.model.GoalCategory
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
import com.dayflow.app.data.model.NotificationStatusUi
import com.dayflow.app.data.model.PersonalGoal
import com.dayflow.app.data.model.ScheduleActivity
import com.dayflow.app.data.model.SessionLockTimeout
import com.dayflow.app.data.model.TaskCategory
import com.dayflow.app.data.model.TaskItem
import com.dayflow.app.data.model.TaskPriority
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.data.model.ThemeModePreference
import com.dayflow.app.data.model.WeeklyProductivityPoint
import com.dayflow.app.data.model.WorkspaceHeaderSummary
import com.dayflow.app.data.model.WorkspaceSettings
import com.dayflow.app.data.repository.BackupSerializer
import com.dayflow.app.data.repository.FoundationRepository
import com.dayflow.app.data.repository.LocalFoundationRepository
import com.dayflow.app.data.repository.PersistedWorkspaceSnapshot
import com.dayflow.app.data.repository.RoomDayflowRepository
import com.dayflow.app.notifications.NotificationSyncResult
import com.dayflow.app.security.AndroidKeystoreEncryptor
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.LocalTime

data class DayflowUiState(
    val showSplash: Boolean = true,
    val isRestoringSession: Boolean = true,
    val isAuthBusy: Boolean = false,
    val session: AuthSession? = null,
    val isSessionLocked: Boolean = false,
    val authMode: AuthMode = AuthMode.LOGIN,
    val authError: String? = null,
    val lockError: String? = null,
    val storageError: String? = null,
    val currentRoute: DayflowRoute = DayflowRoute.Dashboard,
    val today: LocalDate = LocalDate.now(),
    val headerSummary: WorkspaceHeaderSummary,
    val activities: List<ScheduleActivity> = emptyList(),
    val tasks: List<TaskItem> = emptyList(),
    val habits: List<HabitItem> = emptyList(),
    val goals: List<PersonalGoal> = emptyList(),
    val journalEntries: List<JournalEntry> = emptyList(),
    val notificationRecords: List<NotificationRecord> = emptyList(),
    val settings: WorkspaceSettings,
    val analyticsPeriod: AnalyticsPeriod = AnalyticsPeriod.DAYS_7,
    val dailyOverview: DailyOverviewMetrics,
    val weeklyPoints: List<WeeklyProductivityPoint> = emptyList(),
    val analyticsSummary: AnalyticsSummary,
    val notificationStatus: NotificationStatusUi = NotificationStatusUi(),
    val isAppForeground: Boolean = true
)

@OptIn(ExperimentalCoroutinesApi::class)
class DayflowViewModel(
    private val roomRepository: RoomDayflowRepository,
    private val foundationHelper: FoundationRepository = LocalFoundationRepository()
) : ViewModel() {

    private val activeSessionFlow = MutableStateFlow<AuthSession?>(null)
    private val _uiState = MutableStateFlow(createEmptyState())
    val uiState: StateFlow<DayflowUiState> = _uiState.asStateFlow()

    init {
        observeGlobalPreferences()
        observeActiveWorkspace()
        restorePersistedSession()
    }

    private fun createEmptyState(): DayflowUiState {
        val today = LocalDate.now()
        val defaultSettings = foundationHelper.getInitialSettings(null)
        val emptyOverview = LocalFoundationRepository.computeDailyOverview(
            emptyList(), emptyList(), emptyList(), emptyList(), today
        )
        val emptyWeekly = LocalFoundationRepository.computeWeeklyPoints(emptyList(), emptyOverview, today)
        val emptyAnalytics = LocalFoundationRepository.computeAnalyticsSummary(
            activities = emptyList(),
            tasks = emptyList(),
            habits = emptyList(),
            goals = emptyList(),
            journalEntries = emptyList(),
            period = AnalyticsPeriod.DAYS_7,
            overview = emptyOverview,
            today = today
        )
        return DayflowUiState(
            showSplash = true,
            isRestoringSession = true,
            session = null,
            isSessionLocked = false,
            today = today,
            headerSummary = foundationHelper.getHeaderSummary(null, defaultSettings, LocalTime.now(), today),
            settings = defaultSettings,
            dailyOverview = emptyOverview,
            weeklyPoints = emptyWeekly,
            analyticsSummary = emptyAnalytics
        )
    }

    private fun restorePersistedSession() {
        viewModelScope.launch {
            runCatching { roomRepository.loadInitialSessionState() }
                .onSuccess { (session, locked) ->
                    activeSessionFlow.value = session
                    _uiState.update {
                        it.copy(
                            isRestoringSession = false,
                            session = session,
                            isSessionLocked = locked
                        )
                    }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            isRestoringSession = false,
                            session = null,
                            isSessionLocked = false,
                            storageError = "Unable to restore local session: ${err.message}"
                        )
                    }
                }
        }
    }

    private fun observeGlobalPreferences() {
        viewModelScope.launch {
            roomRepository.storedPreferencesFlow
                .catch { /* Ignore non-fatal DataStore read race on startup */ }
                .collect { prefs ->
                    _uiState.update { current ->
                        if (current.session == null) {
                            current.copy(
                                settings = current.settings.copy(
                                    themeMode = prefs.themeMode,
                                    accentColor = prefs.accentColor,
                                    layoutDensity = prefs.layoutDensity,
                                    sessionLockTimeout = prefs.sessionLockTimeout,
                                    dailyFocusTargetHours = prefs.dailyFocusTargetHours,
                                    notifications = prefs.notifications
                                ),
                                isSessionLocked = prefs.isSessionLocked
                            )
                        } else {
                            current.copy(isSessionLocked = prefs.isSessionLocked)
                        }
                    }
                }
        }
    }

    private fun observeActiveWorkspace() {
        viewModelScope.launch {
            activeSessionFlow
                .flatMapLatest { session ->
                    if (session == null) {
                        flowOf<PersistedWorkspaceSnapshot?>(null)
                    } else {
                        roomRepository.observeWorkspaceForUser(session.userId)
                            .catch { err ->
                                _uiState.update {
                                    it.copy(storageError = "Database read error: ${err.message}")
                                }
                            }
                    }
                }
                .collect { snapshot ->
                    val currentSession = activeSessionFlow.value
                    if (snapshot == null || currentSession == null) {
                        val today = LocalDate.now()
                        val emptyOverview = LocalFoundationRepository.computeDailyOverview(
                            emptyList(), emptyList(), emptyList(), emptyList(), today
                        )
                        _uiState.update { current ->
                            current.copy(
                                session = null,
                                activities = emptyList(),
                                tasks = emptyList(),
                                habits = emptyList(),
                                goals = emptyList(),
                                journalEntries = emptyList(),
                                notificationRecords = emptyList(),
                                dailyOverview = emptyOverview,
                                weeklyPoints = LocalFoundationRepository.computeWeeklyPoints(emptyList(), emptyOverview, today),
                                analyticsSummary = LocalFoundationRepository.computeAnalyticsSummary(
                                    emptyList(), emptyList(), emptyList(), emptyList(), emptyList(),
                                    current.analyticsPeriod, emptyOverview, today
                                ),
                                headerSummary = foundationHelper.getHeaderSummary(null, current.settings, LocalTime.now(), today)
                            )
                        }
                    } else {
                        applyWorkspaceSnapshot(currentSession, snapshot)
                    }
                }
        }
    }

    private fun applyWorkspaceSnapshot(session: AuthSession, snapshot: PersistedWorkspaceSnapshot) {
        _uiState.update { current ->
            val today = current.today
            val overview = LocalFoundationRepository.computeDailyOverview(
                snapshot.activities,
                snapshot.tasks,
                snapshot.habits,
                snapshot.goals,
                today
            )
            val weekly = LocalFoundationRepository.computeWeeklyPoints(
                snapshot.activities,
                overview,
                today
            )
            val analytics = LocalFoundationRepository.computeAnalyticsSummary(
                activities = snapshot.activities,
                tasks = snapshot.tasks,
                habits = snapshot.habits,
                goals = snapshot.goals,
                journalEntries = snapshot.journals,
                period = current.analyticsPeriod,
                overview = overview,
                today = today
            )
            current.copy(
                session = session,
                activities = snapshot.activities,
                tasks = snapshot.tasks,
                habits = snapshot.habits,
                goals = snapshot.goals,
                journalEntries = snapshot.journals,
                notificationRecords = snapshot.notifications,
                settings = snapshot.settings,
                dailyOverview = overview,
                weeklyPoints = weekly,
                analyticsSummary = analytics,
                headerSummary = foundationHelper.getHeaderSummary(
                    session,
                    snapshot.settings,
                    LocalTime.now(),
                    today
                )
            )
        }
    }

    private fun currentUserId(): String? = activeSessionFlow.value?.userId

    private fun launchDbWrite(block: suspend (String) -> Result<Unit>) {
        val userId = currentUserId() ?: return
        viewModelScope.launch {
            block(userId).onFailure { err ->
                _uiState.update { it.copy(storageError = err.message ?: "Unable to save changes locally.") }
            }
        }
    }

    fun dismissSplash() {
        _uiState.update { it.copy(showSplash = false) }
    }

    fun switchAuthMode(mode: AuthMode) {
        _uiState.update { it.copy(authMode = mode, authError = null) }
    }

    fun clearAuthError() {
        _uiState.update { it.copy(authError = null) }
    }

    fun clearLockError() {
        _uiState.update { it.copy(lockError = null) }
    }

    fun clearStorageError() {
        _uiState.update { it.copy(storageError = null) }
    }

    fun signIn(email: String, password: String) {
        if (_uiState.value.isAuthBusy) return
        _uiState.update { it.copy(isAuthBusy = true, authError = null) }
        viewModelScope.launch {
            roomRepository.signInLocalAccount(email, password)
                .onSuccess { session ->
                    activeSessionFlow.value = session
                    _uiState.update {
                        it.copy(
                            isAuthBusy = false,
                            session = session,
                            isSessionLocked = false,
                            authError = null,
                            lockError = null,
                            currentRoute = DayflowRoute.Dashboard
                        )
                    }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            isAuthBusy = false,
                            authError = err.message ?: "Unable to sign in."
                        )
                    }
                }
        }
    }

    fun register(fullName: String, email: String, password: String, includeStarterTemplates: Boolean) {
        if (_uiState.value.isAuthBusy) return
        _uiState.update { it.copy(isAuthBusy = true, authError = null) }
        viewModelScope.launch {
            roomRepository.registerLocalAccount(fullName, email, password, includeStarterTemplates)
                .onSuccess { session ->
                    activeSessionFlow.value = session
                    _uiState.update {
                        it.copy(
                            isAuthBusy = false,
                            session = session,
                            isSessionLocked = false,
                            authError = null,
                            lockError = null,
                            currentRoute = DayflowRoute.Dashboard
                        )
                    }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            isAuthBusy = false,
                            authError = err.message ?: "Unable to register local account."
                        )
                    }
                }
        }
    }

    fun enterConsentedGuestWorkspace() {
        if (_uiState.value.isAuthBusy) return
        _uiState.update { it.copy(isAuthBusy = true, authError = null) }
        viewModelScope.launch {
            roomRepository.enterConsentedGuestWorkspace()
                .onSuccess { session ->
                    activeSessionFlow.value = session
                    _uiState.update {
                        it.copy(
                            isAuthBusy = false,
                            session = session,
                            isSessionLocked = false,
                            authError = null,
                            lockError = null,
                            currentRoute = DayflowRoute.Dashboard
                        )
                    }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            isAuthBusy = false,
                            authError = err.message ?: "Unable to open local guest workspace."
                        )
                    }
                }
        }
    }

    fun unlockSession(password: String) {
        val userId = currentUserId() ?: return
        if (_uiState.value.isAuthBusy) return
        _uiState.update { it.copy(isAuthBusy = true, lockError = null) }
        viewModelScope.launch {
            roomRepository.verifyUnlockPassword(userId, password)
                .onSuccess {
                    _uiState.update { it.copy(isAuthBusy = false, isSessionLocked = false, lockError = null) }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            isAuthBusy = false,
                            lockError = err.message ?: "Incorrect password."
                        )
                    }
                }
        }
    }

    fun lockSession() {
        if (activeSessionFlow.value == null) return
        viewModelScope.launch {
            roomRepository.lockSession()
            _uiState.update { it.copy(isSessionLocked = true, lockError = null) }
        }
    }

    fun signOut() {
        viewModelScope.launch {
            roomRepository.logoutSession()
            activeSessionFlow.value = null
            _uiState.update {
                it.copy(
                    session = null,
                    isSessionLocked = false,
                    authMode = AuthMode.LOGIN,
                    authError = null,
                    lockError = null,
                    currentRoute = DayflowRoute.Dashboard
                )
            }
        }
    }

    fun selectRoute(route: DayflowRoute) {
        _uiState.update { current ->
            if (current.currentRoute == route) current else current.copy(currentRoute = route)
        }
    }

    fun onAppResumed() {
        val today = LocalDate.now()
        viewModelScope.launch {
            val shouldLock = roomRepository.evaluateAutoLockOnResume(activeSessionFlow.value)
            _uiState.update { current ->
                val updatedOverview = LocalFoundationRepository.computeDailyOverview(
                    current.activities, current.tasks, current.habits, current.goals, today
                )
                current.copy(
                    isAppForeground = true,
                    today = today,
                    isSessionLocked = current.isSessionLocked || shouldLock,
                    dailyOverview = updatedOverview,
                    weeklyPoints = LocalFoundationRepository.computeWeeklyPoints(current.activities, updatedOverview, today),
                    analyticsSummary = LocalFoundationRepository.computeAnalyticsSummary(
                        current.activities, current.tasks, current.habits, current.goals,
                        current.journalEntries, current.analyticsPeriod, updatedOverview, today
                    ),
                    headerSummary = foundationHelper.getHeaderSummary(
                        current.session, current.settings, LocalTime.now(), today
                    )
                )
            }
        }
    }

    fun onAppPaused() {
        _uiState.update { it.copy(isAppForeground = false) }
        viewModelScope.launch {
            roomRepository.recordBackgroundEvent()
        }
    }

    // ---------------- SCHEDULE CRUD ----------------
    fun saveActivity(
        existingId: String?,
        title: String,
        description: String,
        date: LocalDate,
        startMinutes: Int,
        endMinutes: Int,
        category: ActivityCategory,
        priority: ActivityPriority,
        completed: Boolean
    ) = launchDbWrite { userId ->
        roomRepository.saveActivity(
            userId, existingId, title, description, date, startMinutes, endMinutes, category, priority, completed
        )
    }

    fun toggleActivityComplete(activityId: String) = launchDbWrite { userId ->
        roomRepository.toggleActivityComplete(userId, activityId)
    }

    fun deleteActivity(activityId: String) = launchDbWrite { userId ->
        roomRepository.deleteActivity(userId, activityId)
    }

    // ---------------- TASK MANAGER CRUD ----------------
    fun saveTask(
        existingId: String?,
        title: String,
        description: String,
        dueDate: LocalDate,
        dueTimeMinutes: Int,
        priority: TaskPriority,
        category: TaskCategory,
        status: TaskStatus
    ) = launchDbWrite { userId ->
        roomRepository.saveTask(
            userId, existingId, title, description, dueDate, dueTimeMinutes, priority, category, status, _uiState.value.today
        )
    }

    fun toggleTaskComplete(taskId: String) = launchDbWrite { userId ->
        roomRepository.toggleTaskComplete(userId, taskId)
    }

    fun updateTaskStatus(taskId: String, nextStatus: TaskStatus) = launchDbWrite { userId ->
        roomRepository.updateTaskStatus(userId, taskId, nextStatus)
    }

    fun deleteTask(taskId: String) = launchDbWrite { userId ->
        roomRepository.deleteTask(userId, taskId)
    }

    fun addSubtask(taskId: String, subtaskTitle: String) = launchDbWrite { userId ->
        roomRepository.addSubtask(userId, taskId, subtaskTitle)
    }

    fun toggleSubtask(taskId: String, subtaskId: String) = launchDbWrite { userId ->
        roomRepository.toggleSubtask(userId, taskId, subtaskId)
    }

    fun deleteSubtask(taskId: String, subtaskId: String) = launchDbWrite { userId ->
        roomRepository.deleteSubtask(userId, taskId, subtaskId)
    }

    // ---------------- HABIT TRACKER CRUD ----------------
    fun saveHabit(
        existingId: String?,
        name: String,
        description: String,
        category: HabitCategory,
        frequency: HabitFrequency,
        scheduledDays: Set<Int>,
        targetDaysPerWeek: Int,
        notes: String
    ) = launchDbWrite { userId ->
        roomRepository.saveHabit(
            userId, existingId, name, description, category, frequency, scheduledDays, targetDaysPerWeek, notes, _uiState.value.today
        )
    }

    fun toggleHabitDate(habitId: String, date: LocalDate) = launchDbWrite { userId ->
        roomRepository.toggleHabitDate(userId, habitId, date)
    }

    fun deleteHabit(habitId: String) = launchDbWrite { userId ->
        roomRepository.deleteHabit(userId, habitId)
    }

    // ---------------- PERSONAL GOALS CRUD ----------------
    fun saveGoal(
        existingId: String?,
        title: String,
        description: String,
        category: GoalCategory,
        startDate: LocalDate,
        targetDate: LocalDate,
        priority: GoalPriority,
        status: GoalStatus,
        notes: String
    ) = launchDbWrite { userId ->
        roomRepository.saveGoal(
            userId, existingId, title, description, category, startDate, targetDate, priority, status, notes
        )
    }

    fun updateGoalStatus(goalId: String, status: GoalStatus) = launchDbWrite { userId ->
        roomRepository.updateGoalStatus(userId, goalId, status)
    }

    fun deleteGoal(goalId: String) = launchDbWrite { userId ->
        roomRepository.deleteGoal(userId, goalId)
    }

    fun addMilestone(goalId: String, milestoneTitle: String) = launchDbWrite { userId ->
        roomRepository.addMilestone(userId, goalId, milestoneTitle)
    }

    fun toggleMilestone(goalId: String, milestoneId: String) = launchDbWrite { userId ->
        roomRepository.toggleMilestone(userId, goalId, milestoneId)
    }

    fun deleteMilestone(goalId: String, milestoneId: String) = launchDbWrite { userId ->
        roomRepository.deleteMilestone(userId, goalId, milestoneId)
    }

    // ---------------- ANALYTICS ----------------
    fun setAnalyticsPeriod(period: AnalyticsPeriod) {
        _uiState.update { state ->
            state.copy(
                analyticsPeriod = period,
                analyticsSummary = LocalFoundationRepository.computeAnalyticsSummary(
                    activities = state.activities,
                    tasks = state.tasks,
                    habits = state.habits,
                    goals = state.goals,
                    journalEntries = state.journalEntries,
                    period = period,
                    overview = state.dailyOverview,
                    today = state.today
                )
            )
        }
    }

    // ---------------- DAILY JOURNAL & REVIEW CRUD ----------------
    fun saveJournalEntry(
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
    ) = launchDbWrite { userId ->
        roomRepository.saveJournalEntry(
            userId, existingId, date, title, content, mood, category, tagsRaw, highlightOfDay, incompleteTasksNote, reviewAnswers
        )
    }

    fun deleteJournalEntry(entryId: String) = launchDbWrite { userId ->
        roomRepository.deleteJournalEntry(userId, entryId)
    }

    // ---------------- SETTINGS, NOTIFICATIONS & BACKUP ----------------
    fun updateProfileSettings(
        fullName: String,
        email: String,
        bio: String,
        dailyFocusTargetHours: Float,
        onResult: (Result<Unit>) -> Unit = {}
    ) {
        val userId = currentUserId() ?: return
        viewModelScope.launch {
            roomRepository.updateProfileSettings(userId, fullName, email, bio, dailyFocusTargetHours)
                .onSuccess { updatedSession ->
                    if (updatedSession != null) {
                        activeSessionFlow.value = updatedSession
                    }
                    onResult(Result.success(Unit))
                }
                .onFailure { err ->
                    onResult(Result.failure(err))
                }
        }
    }

    fun updateAppearanceSettings(
        themeMode: ThemeModePreference = _uiState.value.settings.themeMode,
        accentColor: AccentColorPreference = _uiState.value.settings.accentColor,
        layoutDensity: LayoutDensityPreference = _uiState.value.settings.layoutDensity,
        sessionLockTimeout: SessionLockTimeout = _uiState.value.settings.sessionLockTimeout
    ) = launchDbWrite { userId ->
        roomRepository.updateAppearanceSettings(userId, themeMode, accentColor, layoutDensity, sessionLockTimeout)
    }

    fun updateNotificationPreferences(nextPrefs: NotificationPreferences) = launchDbWrite { userId ->
        roomRepository.updateNotificationPreferences(userId, nextPrefs)
    }

    fun updateNotificationSync(syncResult: NotificationSyncResult) {
        _uiState.update { it.copy(notificationStatus = syncResult.status) }
        val userId = currentUserId() ?: return
        viewModelScope.launch {
            roomRepository.syncNotificationRecords(userId, syncResult.records)
        }
    }

    fun exportWorkspaceJson(): String {
        val s = _uiState.value
        return BackupSerializer.exportWorkspaceJson(
            activities = s.activities,
            tasks = s.tasks,
            habits = s.habits,
            goals = s.goals,
            journals = s.journalEntries,
            settings = s.settings
        )
    }

    fun validateBackupJson(rawJson: String): Result<BackupPreviewSummary> =
        roomRepository.validateBackupJson(rawJson)

    fun importWorkspaceJson(rawJson: String, onResult: (Result<String>) -> Unit) {
        val userId = currentUserId()
        if (userId == null) {
            onResult(Result.failure(IllegalStateException("Sign in first before restoring a backup.")))
            return
        }
        viewModelScope.launch {
            val res = roomRepository.restoreBackupAtomically(userId, rawJson)
            if (res.isSuccess) {
                roomRepository.currentPersistedSession()?.let { refreshed ->
                    activeSessionFlow.value = refreshed
                }
            }
            onResult(res)
        }
    }

    class Factory(
        private val appContext: Context
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(DayflowViewModel::class.java)) {
                val context = appContext.applicationContext
                val encryptor = AndroidKeystoreEncryptor()
                val database = DayflowDatabase.getInstance(context)
                val dataStore = DayflowPreferencesDataStore(context, encryptor)
                val repo = RoomDayflowRepository(database, dataStore, encryptor)
                return DayflowViewModel(repo) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class: ${modelClass.name}")
        }
    }
}
