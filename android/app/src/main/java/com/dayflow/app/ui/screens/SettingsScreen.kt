package com.dayflow.app.ui.screens

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.CheckCircleOutline
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.NotificationsOff
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.AccentColorPreference
import com.dayflow.app.data.model.BackupPreviewSummary
import com.dayflow.app.data.model.LayoutDensityPreference
import com.dayflow.app.data.model.NotificationPreferences
import com.dayflow.app.data.model.NotificationSoundPreference
import com.dayflow.app.data.model.SessionLockTimeout
import com.dayflow.app.data.model.ThemeModePreference
import com.dayflow.app.data.repository.LocalFoundationRepository
import com.dayflow.app.notifications.DayflowNotificationManager
import com.dayflow.app.notifications.NotificationSyncResult
import com.dayflow.app.ui.components.DayflowCard
import com.dayflow.app.ui.components.DayflowConfirmDialog
import com.dayflow.app.ui.components.DayflowPrimaryButton
import com.dayflow.app.ui.components.DayflowSecondaryButton
import com.dayflow.app.ui.components.DayflowSectionHeader
import com.dayflow.app.ui.components.DayflowSelectableChip
import com.dayflow.app.ui.components.DayflowStatusChip
import com.dayflow.app.ui.components.DayflowTextField
import com.dayflow.app.ui.theme.DayflowPalette
import com.dayflow.app.ui.theme.DayflowTheme
import com.dayflow.app.ui.viewmodel.DayflowUiState

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    uiState: DayflowUiState,
    isExpandedWidth: Boolean,
    onUpdateProfile: (fullName: String, email: String, bio: String, focusHours: Float, onResult: (Result<Unit>) -> Unit) -> Unit,
    onUpdateAppearance: (ThemeModePreference, AccentColorPreference, LayoutDensityPreference, SessionLockTimeout) -> Unit,
    onUpdateNotificationPrefs: (NotificationPreferences) -> Unit,
    onUpdateNotificationSync: (NotificationSyncResult) -> Unit,
    onExportJson: () -> String,
    onValidateBackup: (String) -> Result<BackupPreviewSummary>,
    onImportJson: (String, (Result<String>) -> Unit) -> Unit,
    onLockSession: () -> Unit,
    onSignOut: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val colors = DayflowTheme.colors
    val spacing = DayflowTheme.spacing
    val settings = uiState.settings

    // Profile local edit state
    var fullName by remember(settings.fullName) { mutableStateOf(settings.fullName) }
    var email by remember(settings.email) { mutableStateOf(settings.email) }
    var bio by remember(settings.bio) { mutableStateOf(settings.bio) }
    var focusHours by remember(settings.dailyFocusTargetHours) { mutableFloatStateOf(settings.dailyFocusTargetHours) }
    var profileFeedback by remember { mutableStateOf<String?>(null) }
    var profileIsError by remember { mutableStateOf(false) }

    // Notification feedback
    var notifFeedback by remember { mutableStateOf<String?>(null) }

    // Export / Import state with validation + overwrite confirmation
    var dataFeedback by remember { mutableStateOf<String?>(null) }
    var dataIsError by remember { mutableStateOf(false) }
    var showImportPasteSheet by remember { mutableStateOf(false) }
    var pasteJsonText by remember { mutableStateOf("") }
    var pendingRestorePreview by remember { mutableStateOf<BackupPreviewSummary?>(null) }
    var showLogoutConfirm by remember { mutableStateOf(false) }

    fun syncAndroidReminders(prefs: NotificationPreferences = settings.notifications) {
        val syncResult = DayflowNotificationManager.syncReminders(
            context = context,
            prefs = prefs,
            activities = uiState.activities,
            tasks = uiState.tasks,
            habits = uiState.habits,
            goals = uiState.goals,
            today = uiState.today
        )
        onUpdateNotificationSync(syncResult)
    }

    fun stageRestoreForConfirmation(rawJson: String) {
        onValidateBackup(rawJson)
            .onSuccess { preview ->
                pendingRestorePreview = preview
                showImportPasteSheet = false
            }
            .onFailure { err ->
                dataIsError = true
                dataFeedback = err.message ?: "Invalid or corrupted DAYFLOW JSON backup."
                showImportPasteSheet = false
            }
    }

    LaunchedEffect(Unit) {
        syncAndroidReminders()
    }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        syncAndroidReminders()
        notifFeedback = if (granted) {
            "Android notification permission granted and reminders synced."
        } else {
            "Permission denied. Notifications remain inactive until enabled in Android Settings."
        }
    }

    val exportFileLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri: Uri? ->
        if (uri != null) {
            runCatching {
                val json = onExportJson()
                context.contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(json.toByteArray(Charsets.UTF_8))
                } ?: error("Unable to open destination file.")
            }.onSuccess {
                dataIsError = false
                dataFeedback = "Exported DAYFLOW backup JSON to selected location."
            }.onFailure { err ->
                dataIsError = true
                dataFeedback = "Export failed: ${err.message}"
            }
        }
    }

    val importFileLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            runCatching {
                context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
                    ?: error("Unable to read selected JSON file.")
            }.onSuccess { raw ->
                stageRestoreForConfirmation(raw)
            }.onFailure { err ->
                dataIsError = true
                dataFeedback = "Import failed: ${err.message}"
            }
        }
    }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            horizontal = if (isExpandedWidth) 24.dp else 16.dp,
            vertical = 18.dp
        ),
        verticalArrangement = Arrangement.spacedBy(spacing.md)
    ) {
        item {
            DayflowSectionHeader(
                title = "Settings & Preferences",
                subtitle = "Profile, appearance, Android reminders, and local JSON backup.",
                badge = "Local-Only"
            )
        }

        // A. Profile Settings & Personal Information
        item {
            DayflowCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    val initials = fullName.trim()
                        .split(" ")
                        .filter { it.isNotEmpty() }
                        .take(2)
                        .joinToString("") { it.first().uppercase() }
                        .ifEmpty { "DF" }
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .size(48.dp)
                            .clip(CircleShape)
                            .background(colors.electricBlue.copy(alpha = 0.22f))
                            .border(1.5.dp, colors.cyanAccent, CircleShape)
                    ) {
                        Text(
                            text = initials,
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                            color = colors.cyanAccent
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Person,
                                contentDescription = null,
                                tint = colors.cyanAccent,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = "Profile & Personal Information",
                                style = MaterialTheme.typography.titleMedium,
                                color = colors.textPrimary
                            )
                        }
                        Text(
                            text = if (uiState.headerSummary.isRegisteredAccount) {
                                "On-Device Registered Account"
                            } else {
                                "Local Guest Workspace"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textMuted
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                DayflowTextField(
                    value = fullName,
                    onValueChange = {
                        fullName = it
                        profileFeedback = null
                        profileIsError = false
                    },
                    label = "Full Name",
                    placeholder = "Alex Jordan"
                )
                Spacer(modifier = Modifier.height(10.dp))

                DayflowTextField(
                    value = email,
                    onValueChange = {
                        email = it
                        profileFeedback = null
                        profileIsError = false
                    },
                    label = "Email",
                    placeholder = "name@example.com"
                )
                Spacer(modifier = Modifier.height(10.dp))

                DayflowTextField(
                    value = bio,
                    onValueChange = {
                        bio = it
                        profileFeedback = null
                        profileIsError = false
                    },
                    label = "Short Bio / Focus Mantra",
                    placeholder = "Intentional daily planning...",
                    singleLine = false,
                    minLines = 2
                )
                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Daily focus target",
                        style = MaterialTheme.typography.labelLarge,
                        color = colors.textPrimary
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        DayflowSelectableChip(
                            label = "-0.5h",
                            selected = false,
                            onClick = { focusHours = (focusHours - 0.5f).coerceAtLeast(1f) }
                        )
                        Text(
                            text = "${focusHours}h",
                            style = MaterialTheme.typography.labelLarge,
                            color = colors.cyanAccent
                        )
                        DayflowSelectableChip(
                            label = "+0.5h",
                            selected = false,
                            onClick = { focusHours = (focusHours + 0.5f).coerceAtMost(14f) }
                        )
                    }
                }

                if (profileFeedback != null) {
                    Spacer(modifier = Modifier.height(10.dp))
                    Text(
                        text = profileFeedback!!,
                        style = MaterialTheme.typography.bodySmall,
                        color = if (profileIsError) DayflowPalette.DangerRose else DayflowPalette.SuccessEmerald
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))
                DayflowPrimaryButton(
                    text = "Save Profile Changes",
                    onClick = {
                        onUpdateProfile(fullName, email, bio, focusHours) { result ->
                            result.onSuccess {
                                profileIsError = false
                                profileFeedback = "Profile saved permanently to local Room database."
                            }.onFailure { err ->
                                profileIsError = true
                                profileFeedback = err.message ?: "Unable to save profile."
                            }
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        // B. Appearance & Dark Mode
        item {
            DayflowCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Palette,
                        contentDescription = null,
                        tint = colors.cyanAccent,
                        modifier = Modifier.size(19.dp)
                    )
                    Text(
                        text = "Appearance & Dark Mode",
                        style = MaterialTheme.typography.titleMedium,
                        color = colors.textPrimary
                    )
                }
                Spacer(modifier = Modifier.height(12.dp))

                Text("Theme Mode", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Spacer(modifier = Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    ThemeModePreference.entries.forEach { mode ->
                        DayflowSelectableChip(
                            label = mode.label.replace(" Default", ""),
                            selected = settings.themeMode == mode,
                            onClick = {
                                onUpdateAppearance(
                                    mode,
                                    settings.accentColor,
                                    settings.layoutDensity,
                                    settings.sessionLockTimeout
                                )
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))
                Text("Accent Color", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Spacer(modifier = Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    AccentColorPreference.entries.forEach { accent ->
                        val previewColor = when (accent) {
                            AccentColorPreference.ELECTRIC -> DayflowPalette.ElectricBlue
                            AccentColorPreference.CYAN -> DayflowPalette.CyanAccent
                            AccentColorPreference.INDIGO -> DayflowPalette.IndigoAccent
                            AccentColorPreference.EMERALD -> DayflowPalette.SuccessEmerald
                        }
                        DayflowSelectableChip(
                            label = accent.label.split(" ").first(),
                            selected = settings.accentColor == accent,
                            onClick = {
                                onUpdateAppearance(
                                    settings.themeMode,
                                    accent,
                                    settings.layoutDensity,
                                    settings.sessionLockTimeout
                                )
                            },
                            accentColor = previewColor,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))
                Text("Layout Density", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Spacer(modifier = Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    LayoutDensityPreference.entries.forEach { density ->
                        DayflowSelectableChip(
                            label = density.label,
                            selected = settings.layoutDensity == density,
                            onClick = {
                                onUpdateAppearance(
                                    settings.themeMode,
                                    settings.accentColor,
                                    density,
                                    settings.sessionLockTimeout
                                )
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        }

        // C. Android Notifications & Reminder Preferences
        item {
            val status = uiState.notificationStatus
            val prefs = settings.notifications
            DayflowCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = if (status.permissionGranted) {
                                Icons.Rounded.NotificationsActive
                            } else {
                                Icons.Rounded.NotificationsOff
                            },
                            contentDescription = null,
                            tint = if (status.permissionGranted) DayflowPalette.SuccessEmerald else DayflowPalette.WarningAmber,
                            modifier = Modifier.size(20.dp)
                        )
                        Text(
                            text = "Notification Preferences",
                            style = MaterialTheme.typography.titleMedium,
                            color = colors.textPrimary
                        )
                    }
                    DayflowStatusChip(
                        label = if (status.permissionGranted) "Allowed" else "Permission Needed",
                        accentColor = if (status.permissionGranted) DayflowPalette.SuccessEmerald else DayflowPalette.WarningAmber
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))

                // Honest permission & scheduling status box
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(colors.canvas)
                        .border(
                            1.dp,
                            if (status.permissionGranted) DayflowPalette.SuccessEmerald.copy(alpha = 0.35f)
                            else DayflowPalette.WarningAmber.copy(alpha = 0.4f),
                            RoundedCornerShape(12.dp)
                        )
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = status.statusMessage,
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textSecondary
                    )
                    if (!status.permissionGranted) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                DayflowPrimaryButton(
                                    text = "Grant Permission",
                                    onClick = {
                                        notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                    },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            DayflowSecondaryButton(
                                text = "System Settings",
                                onClick = {
                                    val intent = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                                        putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                                    }
                                    context.startActivity(intent)
                                },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                NotificationToggleRow(
                    title = "Schedule Reminders",
                    subtitle = "15 minutes before upcoming time blocks",
                    checked = prefs.scheduleReminder,
                    onCheckedChange = {
                        val next = prefs.copy(scheduleReminder = it)
                        onUpdateNotificationPrefs(next)
                        syncAndroidReminders(next)
                    }
                )
                NotificationToggleRow(
                    title = "Task Reminders",
                    subtitle = "Alerts for open & overdue tasks",
                    checked = prefs.taskReminder,
                    onCheckedChange = {
                        val next = prefs.copy(taskReminder = it)
                        onUpdateNotificationPrefs(next)
                        syncAndroidReminders(next)
                    }
                )
                NotificationToggleRow(
                    title = "Habit Reminder",
                    subtitle = "Daily check-in prompt for uncompleted habits",
                    checked = prefs.habitReminder,
                    onCheckedChange = {
                        val next = prefs.copy(habitReminder = it)
                        onUpdateNotificationPrefs(next)
                        syncAndroidReminders(next)
                    }
                )
                NotificationToggleRow(
                    title = "Goal Reminder",
                    subtitle = "Progress reminders for active personal goals",
                    checked = prefs.goalReminder,
                    onCheckedChange = {
                        val next = prefs.copy(goalReminder = it)
                        onUpdateNotificationPrefs(next)
                        syncAndroidReminders(next)
                    }
                )
                NotificationToggleRow(
                    title = "Daily Review Reminder",
                    subtitle = "Evening prompt to write your reflection",
                    checked = prefs.dailyReviewReminder,
                    onCheckedChange = {
                        val next = prefs.copy(dailyReviewReminder = it)
                        onUpdateNotificationPrefs(next)
                        syncAndroidReminders(next)
                    }
                )

                HorizontalDivider(color = colors.borderSubtle, modifier = Modifier.padding(vertical = 8.dp))

                // Reminder Time Stepper
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Reminder Time",
                        style = MaterialTheme.typography.labelLarge,
                        color = colors.textPrimary
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        DayflowSelectableChip(
                            label = "-30m",
                            selected = false,
                            onClick = {
                                val nextMin = (prefs.reminderTimeMinutes - 30).let { if (it < 0) 23 * 60 + 30 else it }
                                val next = prefs.copy(reminderTimeMinutes = nextMin)
                                onUpdateNotificationPrefs(next)
                                syncAndroidReminders(next)
                            }
                        )
                        Text(
                            text = LocalFoundationRepository.formatMinutes(prefs.reminderTimeMinutes),
                            style = MaterialTheme.typography.labelLarge,
                            color = colors.cyanAccent
                        )
                        DayflowSelectableChip(
                            label = "+30m",
                            selected = false,
                            onClick = {
                                val nextMin = (prefs.reminderTimeMinutes + 30) % (24 * 60)
                                val next = prefs.copy(reminderTimeMinutes = nextMin)
                                onUpdateNotificationPrefs(next)
                                syncAndroidReminders(next)
                            }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))
                Text("Sound Preference", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Spacer(modifier = Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    NotificationSoundPreference.entries.forEach { snd ->
                        DayflowSelectableChip(
                            label = snd.label,
                            selected = prefs.soundPreference == snd,
                            onClick = {
                                val next = prefs.copy(soundPreference = snd)
                                onUpdateNotificationPrefs(next)
                                syncAndroidReminders(next)
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                if (notifFeedback != null) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = notifFeedback!!,
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.cyanAccent
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))
                DayflowSecondaryButton(
                    text = "Send Test Notification",
                    icon = Icons.Rounded.NotificationsActive,
                    onClick = {
                        val sent = DayflowNotificationManager.sendTestNotification(
                            context = context,
                            soundPreference = prefs.soundPreference,
                            activitiesCount = uiState.activities.size,
                            pendingTasksCount = uiState.dailyOverview.pendingTasks
                        )
                        if (sent) {
                            notifFeedback = "Test notification posted to Android notification shade."
                        } else {
                            notifFeedback = "Cannot post notification yet — please grant Android notification permission first."
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                            }
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        // D. Data Management (Export & Import JSON)
        item {
            DayflowCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = "Data Management (Local Backup)",
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.textPrimary
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Stored permanently in local Room & DataStore (encrypted via Android Keystore). Export or restore validated JSON backups anytime.",
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.textMuted
                )

                Spacer(modifier = Modifier.height(12.dp))

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    DayflowPrimaryButton(
                        text = "Export JSON",
                        icon = Icons.Rounded.Download,
                        onClick = {
                            exportFileLauncher.launch("dayflow-backup-${uiState.today}.json")
                        },
                        modifier = Modifier.weight(1f)
                    )
                    DayflowSecondaryButton(
                        text = "Import File",
                        icon = Icons.Rounded.UploadFile,
                        onClick = {
                            importFileLauncher.launch(arrayOf("application/json", "text/plain", "*/*"))
                        },
                        modifier = Modifier.weight(1f)
                    )
                }

                Spacer(modifier = Modifier.height(8.dp))

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    DayflowSecondaryButton(
                        text = "Copy JSON",
                        icon = Icons.Rounded.ContentCopy,
                        onClick = {
                            val json = onExportJson()
                            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                            cm.setPrimaryClip(ClipData.newPlainText("DAYFLOW Backup", json))
                            dataIsError = false
                            dataFeedback = "Backup JSON copied to clipboard."
                        },
                        modifier = Modifier.weight(1f)
                    )
                    DayflowSecondaryButton(
                        text = "Share / Paste",
                        icon = Icons.Rounded.Share,
                        onClick = { showImportPasteSheet = true },
                        modifier = Modifier.weight(1f)
                    )
                }

                if (dataFeedback != null) {
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.CheckCircleOutline,
                            contentDescription = null,
                            tint = if (dataIsError) DayflowPalette.DangerRose else DayflowPalette.SuccessEmerald,
                            modifier = Modifier.size(16.dp)
                        )
                        Text(
                            text = dataFeedback!!,
                            style = MaterialTheme.typography.bodySmall,
                            color = if (dataIsError) DayflowPalette.DangerRose else DayflowPalette.SuccessEmerald
                        )
                    }
                }
            }
        }

        // E. Session Security & Account
        item {
            DayflowCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = "Session Security & Account",
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.textPrimary
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = if (uiState.headerSummary.isRegisteredAccount) {
                        "Signed in locally as ${uiState.headerSummary.profileName} (${uiState.headerSummary.email}). Stored offline on this device only (cannot be synced online)."
                    } else {
                        "Using temporary Local Guest Workspace on this device only."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.textMuted
                )

                if (uiState.headerSummary.isRegisteredAccount) {
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = "Auto-Lock Session Timeout",
                        style = MaterialTheme.typography.labelLarge,
                        color = colors.textPrimary
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        SessionLockTimeout.entries.forEach { timeout ->
                            DayflowSelectableChip(
                                label = timeout.label.replace(" Minutes", "m"),
                                selected = settings.sessionLockTimeout == timeout,
                                onClick = {
                                    onUpdateAppearance(
                                        settings.themeMode,
                                        settings.accentColor,
                                        settings.layoutDensity,
                                        timeout
                                    )
                                },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(12.dp))
                    DayflowPrimaryButton(
                        text = "Lock Session Now",
                        icon = Icons.Rounded.Lock,
                        onClick = onLockSession,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Spacer(modifier = Modifier.height(10.dp))
                DayflowSecondaryButton(
                    text = "Logout to Sign-In Screen",
                    icon = Icons.AutoMirrored.Rounded.Logout,
                    onClick = { showLogoutConfirm = true },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item { Spacer(modifier = Modifier.height(8.dp)) }
    }

    // Paste or Share Backup Sheet
    if (showImportPasteSheet) {
        ModalBottomSheet(
            onDismissRequest = { showImportPasteSheet = false },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = colors.surfaceCard,
            contentColor = colors.textPrimary
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .imePadding()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = "Share or Paste Backup JSON",
                    style = MaterialTheme.typography.titleLarge,
                    color = colors.textPrimary
                )
                DayflowSecondaryButton(
                    text = "Share Current Backup via Android Share",
                    icon = Icons.Rounded.Share,
                    onClick = {
                        val json = onExportJson()
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(Intent.EXTRA_SUBJECT, "DAYFLOW Backup ${uiState.today}")
                            putExtra(Intent.EXTRA_TEXT, json)
                        }
                        context.startActivity(Intent.createChooser(shareIntent, "Share DAYFLOW Backup"))
                    },
                    modifier = Modifier.fillMaxWidth()
                )

                HorizontalDivider(color = colors.borderSubtle)

                DayflowTextField(
                    value = pasteJsonText,
                    onValueChange = { pasteJsonText = it },
                    label = "Paste exported DAYFLOW JSON to restore",
                    placeholder = "{ \"schema\": \"dayflow-local-backup-v2\", ... }",
                    singleLine = false,
                    minLines = 5
                )

                DayflowPrimaryButton(
                    text = "Validate & Preview Restore",
                    onClick = {
                        stageRestoreForConfirmation(pasteJsonText)
                    },
                    enabled = pasteJsonText.trim().isNotEmpty(),
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(8.dp))
            }
        }
    }

    // Backup Overwrite Confirmation Dialog
    pendingRestorePreview?.let { preview ->
        DayflowConfirmDialog(
            title = "Confirm Backup Restore",
            message = "Backup validated (${preview.schema}, ${preview.exportedDate}):\n" +
                "• ${preview.activitiesCount} schedule blocks\n" +
                "• ${preview.tasksCount} tasks\n" +
                "• ${preview.habitsCount} habits\n" +
                "• ${preview.goalsCount} goals\n" +
                "• ${preview.journalsCount} journal entries\n\n" +
                "Restoring will overwrite your current local workspace data atomically. Continue?",
            confirmLabel = "Overwrite & Restore",
            onConfirm = {
                val raw = preview.rawJson
                pendingRestorePreview = null
                onImportJson(raw) { res ->
                    res.onSuccess { msg ->
                        dataIsError = false
                        dataFeedback = msg
                        pasteJsonText = ""
                        syncAndroidReminders()
                    }.onFailure { err ->
                        dataIsError = true
                        dataFeedback = err.message ?: "Restore failed safely; existing data preserved."
                    }
                }
            },
            onDismiss = { pendingRestorePreview = null }
        )
    }

    if (showLogoutConfirm) {
        DayflowConfirmDialog(
            title = "Logout Local Session",
            message = "Sign out and return to the login screen? All your saved Room database records remain safely stored on this device.",
            confirmLabel = "Logout",
            onConfirm = {
                showLogoutConfirm = false
                onSignOut()
            },
            onDismiss = { showLogoutConfirm = false }
        )
    }
}

@Composable
private fun NotificationToggleRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    val colors = DayflowTheme.colors
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                color = colors.textPrimary
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = colors.textMuted
            )
        }
        Spacer(modifier = Modifier.width(12.dp))
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = DayflowPalette.CrispWhite,
                checkedTrackColor = colors.electricBlue,
                uncheckedThumbColor = colors.textMuted,
                uncheckedTrackColor = colors.canvas,
                uncheckedBorderColor = colors.borderSubtle
            )
        )
    }
}
