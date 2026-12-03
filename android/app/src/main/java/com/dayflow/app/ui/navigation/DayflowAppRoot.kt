package com.dayflow.app.ui.navigation

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.dayflow.app.R
import com.dayflow.app.data.model.DayflowRoute
import com.dayflow.app.notifications.DayflowNotificationManager
import com.dayflow.app.ui.components.DayflowCard
import com.dayflow.app.ui.components.DayflowHorizontalBrandLockup
import com.dayflow.app.ui.components.DayflowSecondaryButton
import com.dayflow.app.ui.components.DayflowStatusChip
import com.dayflow.app.ui.components.DayflowSymbolMark
import com.dayflow.app.ui.screens.AnalyticsScreen
import com.dayflow.app.ui.screens.AuthScreen
import com.dayflow.app.ui.screens.DashboardScreen
import com.dayflow.app.ui.screens.GoalsScreen
import com.dayflow.app.ui.screens.HabitsScreen
import com.dayflow.app.ui.screens.JournalScreen
import com.dayflow.app.ui.screens.ScheduleScreen
import com.dayflow.app.ui.screens.SessionLockScreen
import com.dayflow.app.ui.screens.SettingsScreen
import com.dayflow.app.ui.screens.SplashScreen
import com.dayflow.app.ui.screens.TasksScreen
import com.dayflow.app.ui.components.DayflowConfirmDialog
import com.dayflow.app.ui.theme.DayflowTheme
import com.dayflow.app.ui.viewmodel.DayflowUiState
import com.dayflow.app.ui.viewmodel.DayflowViewModel

private enum class RootStage {
    SPLASH,
    AUTH,
    LOCKED,
    WORKSPACE
}

@Composable
fun DayflowAppRoot(
    uiState: DayflowUiState,
    viewModel: DayflowViewModel
) {
    val context = LocalContext.current

    // Keep Android scheduled reminders & Room notifications table synchronized when workspace is unlocked
    LaunchedEffect(
        uiState.session?.userId,
        uiState.isSessionLocked,
        uiState.activities,
        uiState.tasks,
        uiState.habits,
        uiState.goals,
        uiState.settings.notifications,
        uiState.isAppForeground
    ) {
        if (uiState.session != null && !uiState.isSessionLocked) {
            val syncResult = DayflowNotificationManager.syncReminders(
                context = context,
                prefs = uiState.settings.notifications,
                activities = uiState.activities,
                tasks = uiState.tasks,
                habits = uiState.habits,
                goals = uiState.goals,
                today = uiState.today
            )
            viewModel.updateNotificationSync(syncResult)
        }
    }

    val rootStage = when {
        uiState.showSplash || uiState.isRestoringSession -> RootStage.SPLASH
        uiState.session == null -> RootStage.AUTH
        uiState.isSessionLocked -> RootStage.LOCKED
        else -> RootStage.WORKSPACE
    }

    AnimatedContent(
        targetState = rootStage,
        transitionSpec = {
            fadeIn(animationSpec = tween(300)) togetherWith fadeOut(animationSpec = tween(220))
        },
        label = "rootStageTransition"
    ) { stage ->
        when (stage) {
            RootStage.SPLASH -> {
                SplashScreen(
                    onFinished = viewModel::dismissSplash
                )
            }
            RootStage.AUTH -> {
                AuthScreen(
                    authMode = uiState.authMode,
                    authError = uiState.authError,
                    isBusy = uiState.isAuthBusy,
                    onSwitchMode = viewModel::switchAuthMode,
                    onClearError = viewModel::clearAuthError,
                    onSignIn = viewModel::signIn,
                    onRegister = viewModel::register,
                    onEnterGuestWorkspace = viewModel::enterConsentedGuestWorkspace
                )
            }
            RootStage.LOCKED -> {
                SessionLockScreen(
                    fullName = uiState.headerSummary.profileName,
                    email = uiState.headerSummary.email,
                    lockError = uiState.lockError,
                    isBusy = uiState.isAuthBusy,
                    onUnlock = viewModel::unlockSession,
                    onSignOut = viewModel::signOut,
                    onClearError = viewModel::clearLockError
                )
            }
            RootStage.WORKSPACE -> {
                DayflowWorkspaceShell(
                    uiState = uiState,
                    viewModel = viewModel
                )
            }
        }
    }

    uiState.storageError?.let { errMsg ->
        DayflowConfirmDialog(
            title = "Local Storage Notice",
            message = errMsg,
            confirmLabel = "Dismiss",
            onConfirm = viewModel::clearStorageError,
            onDismiss = viewModel::clearStorageError
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DayflowWorkspaceShell(
    uiState: DayflowUiState,
    viewModel: DayflowViewModel
) {
    val colors = DayflowTheme.colors
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRouteName = backStackEntry?.destination?.route ?: DayflowRoute.Dashboard.name
    val currentRoute = runCatching { DayflowRoute.valueOf(currentRouteName) }
        .getOrDefault(DayflowRoute.Dashboard)

    var showMoreSheet by remember { mutableStateOf(false) }

    LaunchedEffect(currentRoute) {
        viewModel.selectRoute(currentRoute)
    }

    fun navigateTo(route: DayflowRoute) {
        navController.navigate(route.name) {
            popUpTo(navController.graph.findStartDestination().id) {
                saveState = true
            }
            launchSingleTop = true
            restoreState = true
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(colors.canvas)
    ) {
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val isExpandedWidth = maxWidth >= 700.dp

            Row(modifier = Modifier.fillMaxSize()) {
                // Responsive Tablet / Foldable NavigationRail
                if (isExpandedWidth) {
                    NavigationRail(
                        containerColor = colors.surfaceCard,
                        contentColor = colors.textPrimary,
                        header = {
                            Box(
                                modifier = Modifier.padding(top = 14.dp, bottom = 8.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                DayflowSymbolMark(size = 32.dp)
                            }
                        },
                        modifier = Modifier.fillMaxHeight()
                    ) {
                        DayflowDestinations.all.forEach { item ->
                            val selected = currentRoute == item.route
                            NavigationRailItem(
                                selected = selected,
                                onClick = { navigateTo(item.route) },
                                icon = {
                                    Icon(
                                        imageVector = item.icon,
                                        contentDescription = stringResource(id = item.labelRes)
                                    )
                                },
                                label = {
                                    Text(
                                        text = stringResource(id = item.labelRes),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                },
                                colors = NavigationRailItemDefaults.colors(
                                    selectedIconColor = colors.cyanAccent,
                                    selectedTextColor = colors.textPrimary,
                                    indicatorColor = colors.electricBlue.copy(alpha = 0.16f),
                                    unselectedIconColor = colors.textMuted,
                                    unselectedTextColor = colors.textMuted
                                )
                            )
                        }
                    }
                    Box(
                        modifier = Modifier
                            .width(1.dp)
                            .fillMaxHeight()
                            .background(colors.borderSubtle)
                    )
                }

                Scaffold(
                    containerColor = colors.canvas,
                    contentWindowInsets = WindowInsets(0, 0, 0, 0),
                    topBar = {
                        Column {
                            TopAppBar(
                                colors = TopAppBarDefaults.topAppBarColors(
                                    containerColor = colors.surfaceCard.copy(alpha = 0.96f),
                                    titleContentColor = colors.textPrimary
                                ),
                                title = {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        if (!isExpandedWidth) {
                                            DayflowSymbolMark(size = 26.dp)
                                        }
                                        Column {
                                            Text(
                                                text = "${uiState.headerSummary.greeting}, ${uiState.headerSummary.profileName}",
                                                style = MaterialTheme.typography.titleSmall,
                                                color = colors.textPrimary,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = uiState.headerSummary.formattedDate,
                                                style = MaterialTheme.typography.bodySmall,
                                                color = colors.textMuted,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                    }
                                },
                                actions = {
                                    IconButton(onClick = viewModel::signOut) {
                                        Icon(
                                            imageVector = Icons.AutoMirrored.Rounded.Logout,
                                            contentDescription = "Switch Local Profile",
                                            tint = colors.textMuted
                                        )
                                    }
                                }
                            )
                            HorizontalDivider(thickness = 1.dp, color = colors.borderSubtle)
                        }
                    },
                    bottomBar = {
                        if (!isExpandedWidth) {
                            Column {
                                HorizontalDivider(thickness = 1.dp, color = colors.borderSubtle)
                                NavigationBar(
                                    containerColor = colors.surfaceCard,
                                    tonalElevation = 0.dp
                                ) {
                                    DayflowDestinations.primaryBottomItems.forEach { item ->
                                        val selected = currentRoute == item.route
                                        NavigationBarItem(
                                            selected = selected,
                                            onClick = { navigateTo(item.route) },
                                            icon = {
                                                Icon(
                                                    imageVector = item.icon,
                                                    contentDescription = stringResource(id = item.labelRes)
                                                )
                                            },
                                            label = {
                                                Text(
                                                    text = stringResource(id = item.labelRes),
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis
                                                )
                                            },
                                            colors = NavigationBarItemDefaults.colors(
                                                selectedIconColor = colors.cyanAccent,
                                                selectedTextColor = colors.cyanAccent,
                                                indicatorColor = colors.electricBlue.copy(alpha = 0.14f),
                                                unselectedIconColor = colors.textMuted,
                                                unselectedTextColor = colors.textMuted
                                            )
                                        )
                                    }

                                    val isMoreSelected = DayflowDestinations.secondaryMoreItems.any {
                                        it.route == currentRoute
                                    }
                                    NavigationBarItem(
                                        selected = isMoreSelected,
                                        onClick = { showMoreSheet = true },
                                        icon = {
                                            Icon(
                                                imageVector = Icons.Rounded.GridView,
                                                contentDescription = stringResource(id = R.string.nav_more)
                                            )
                                        },
                                        label = {
                                            Text(
                                                text = stringResource(id = R.string.nav_more),
                                                maxLines = 1
                                            )
                                        },
                                        colors = NavigationBarItemDefaults.colors(
                                            selectedIconColor = colors.cyanAccent,
                                            selectedTextColor = colors.cyanAccent,
                                            indicatorColor = colors.electricBlue.copy(alpha = 0.14f),
                                            unselectedIconColor = colors.textMuted,
                                            unselectedTextColor = colors.textMuted
                                        )
                                    )
                                }
                            }
                        }
                    }
                ) { innerPadding ->
                    NavHost(
                        navController = navController,
                        startDestination = DayflowRoute.Dashboard.name,
                        enterTransition = {
                            fadeIn(animationSpec = tween(220)) +
                                slideInHorizontally(animationSpec = tween(220)) { it / 16 }
                        },
                        exitTransition = {
                            fadeOut(animationSpec = tween(160))
                        },
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding)
                    ) {
                        composable(DayflowRoute.Dashboard.name) {
                            DashboardScreen(
                                uiState = uiState,
                                isExpandedWidth = isExpandedWidth,
                                onNavigate = ::navigateTo,
                                onToggleActivityComplete = viewModel::toggleActivityComplete,
                                onToggleTaskComplete = viewModel::toggleTaskComplete,
                                onToggleHabitToday = { habitId ->
                                    viewModel.toggleHabitDate(habitId, uiState.today)
                                }
                            )
                        }
                        composable(DayflowRoute.Schedule.name) {
                            ScheduleScreen(
                                uiState = uiState,
                                isExpandedWidth = isExpandedWidth,
                                onSaveActivity = viewModel::saveActivity,
                                onToggleComplete = viewModel::toggleActivityComplete,
                                onDeleteActivity = viewModel::deleteActivity
                            )
                        }
                        composable(DayflowRoute.Tasks.name) {
                            TasksScreen(
                                uiState = uiState,
                                isExpandedWidth = isExpandedWidth,
                                onSaveTask = viewModel::saveTask,
                                onToggleTaskComplete = viewModel::toggleTaskComplete,
                                onUpdateTaskStatus = viewModel::updateTaskStatus,
                                onDeleteTask = viewModel::deleteTask,
                                onAddSubtask = viewModel::addSubtask,
                                onToggleSubtask = viewModel::toggleSubtask,
                                onDeleteSubtask = viewModel::deleteSubtask
                            )
                        }
                        composable(DayflowRoute.Habits.name) {
                            HabitsScreen(
                                uiState = uiState,
                                isExpandedWidth = isExpandedWidth,
                                onSaveHabit = viewModel::saveHabit,
                                onToggleHabitDate = viewModel::toggleHabitDate,
                                onDeleteHabit = viewModel::deleteHabit
                            )
                        }
                        composable(DayflowRoute.Goals.name) {
                            GoalsScreen(
                                uiState = uiState,
                                isExpandedWidth = isExpandedWidth,
                                onSaveGoal = viewModel::saveGoal,
                                onUpdateGoalStatus = viewModel::updateGoalStatus,
                                onDeleteGoal = viewModel::deleteGoal,
                                onAddMilestone = viewModel::addMilestone,
                                onToggleMilestone = viewModel::toggleMilestone,
                                onDeleteMilestone = viewModel::deleteMilestone
                            )
                        }
                        composable(DayflowRoute.Analytics.name) {
                            AnalyticsScreen(
                                uiState = uiState,
                                isExpandedWidth = isExpandedWidth,
                                onSelectPeriod = viewModel::setAnalyticsPeriod
                            )
                        }
                        composable(DayflowRoute.Journal.name) {
                            JournalScreen(
                                uiState = uiState,
                                isExpandedWidth = isExpandedWidth,
                                onSaveJournalEntry = viewModel::saveJournalEntry,
                                onDeleteJournalEntry = viewModel::deleteJournalEntry
                            )
                        }
                        composable(DayflowRoute.Settings.name) {
                            SettingsScreen(
                                uiState = uiState,
                                isExpandedWidth = isExpandedWidth,
                                onUpdateProfile = viewModel::updateProfileSettings,
                                onUpdateAppearance = viewModel::updateAppearanceSettings,
                                onUpdateNotificationPrefs = viewModel::updateNotificationPreferences,
                                onUpdateNotificationSync = viewModel::updateNotificationSync,
                                onExportJson = viewModel::exportWorkspaceJson,
                                onValidateBackup = viewModel::validateBackupJson,
                                onImportJson = viewModel::importWorkspaceJson,
                                onLockSession = viewModel::lockSession,
                                onSignOut = viewModel::signOut
                            )
                        }
                    }
                }
            }
        }

        // Compact Mobile "More" Drawer Sheet for Goals, Analytics, Journal, Settings + Sign Out
        if (showMoreSheet) {
            val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
            ModalBottomSheet(
                onDismissRequest = { showMoreSheet = false },
                sheetState = sheetState,
                containerColor = colors.surfaceCard,
                contentColor = colors.textPrimary
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .navigationBarsPadding()
                        .padding(horizontal = 20.dp, vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        DayflowHorizontalBrandLockup(symbolSize = 26.dp, showTagline = true)
                        DayflowStatusChip(
                            label = if (uiState.headerSummary.isRegisteredAccount) "Local Account" else "Guest Mode"
                        )
                    }
                    HorizontalDivider(color = colors.borderSubtle)

                    DayflowDestinations.secondaryMoreItems.chunked(2).forEach { pair ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            pair.forEach { item ->
                                val selected = currentRoute == item.route
                                DayflowCard(
                                    containerColor = if (selected) {
                                        colors.electricBlue.copy(alpha = 0.16f)
                                    } else {
                                        colors.canvas
                                    },
                                    borderColor = if (selected) {
                                        colors.borderFocused
                                    } else {
                                        colors.borderSubtle
                                    },
                                    onClick = {
                                        showMoreSheet = false
                                        navigateTo(item.route)
                                    },
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Icon(
                                            imageVector = item.icon,
                                            contentDescription = null,
                                            tint = colors.cyanAccent,
                                            modifier = Modifier.size(20.dp)
                                        )
                                        Text(
                                            text = stringResource(id = item.labelRes),
                                            style = MaterialTheme.typography.titleSmall.copy(
                                                fontWeight = FontWeight.Medium
                                            ),
                                            color = colors.textPrimary
                                        )
                                    }
                                }
                            }
                        }
                    }

                    HorizontalDivider(color = colors.borderSubtle)

                    DayflowSecondaryButton(
                        text = if (uiState.headerSummary.email.isNotBlank()) {
                            "Sign Out (${uiState.headerSummary.email})"
                        } else {
                            "Sign Out"
                        },
                        icon = Icons.AutoMirrored.Rounded.Logout,
                        onClick = {
                            showMoreSheet = false
                            viewModel.signOut()
                        },
                        modifier = Modifier.fillMaxWidth()
                    )

                    Spacer(modifier = Modifier.height(8.dp))
                }
            }
        }
    }
}
