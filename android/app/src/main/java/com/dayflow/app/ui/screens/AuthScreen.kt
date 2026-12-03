package com.dayflow.app.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Email
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PhonelinkLock
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.AuthMode
import com.dayflow.app.ui.components.DayflowCard
import com.dayflow.app.ui.components.DayflowConfirmDialog
import com.dayflow.app.ui.components.DayflowHorizontalBrandLockup
import com.dayflow.app.ui.components.DayflowPrimaryButton
import com.dayflow.app.ui.components.DayflowSecondaryButton
import com.dayflow.app.ui.components.DayflowStatusChip
import com.dayflow.app.ui.components.DayflowTextField
import com.dayflow.app.ui.theme.DayflowPalette

private val EMAIL_PATTERN = Regex("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")

@Composable
fun AuthScreen(
    authMode: AuthMode,
    authError: String?,
    isBusy: Boolean = false,
    onSwitchMode: (AuthMode) -> Unit,
    onClearError: () -> Unit,
    onSignIn: (email: String, password: String) -> Unit,
    onRegister: (fullName: String, email: String, password: String, includeStarterTemplates: Boolean) -> Unit,
    onEnterGuestWorkspace: () -> Unit,
    modifier: Modifier = Modifier
) {
    BoxWithConstraints(
        modifier = modifier
            .fillMaxSize()
            .background(DayflowPalette.PrimaryNavy)
            .systemBarsPadding()
            .imePadding()
    ) {
        val isWide = maxWidth >= 760.dp

        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 24.dp)
        ) {
            if (isWide) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(32.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.widthIn(max = 980.dp)
                ) {
                    AuthBrandStagePanel(
                        authMode = authMode,
                        modifier = Modifier.weight(1.1f)
                    )
                    AuthFormCard(
                        authMode = authMode,
                        authError = authError,
                        isBusy = isBusy,
                        onSwitchMode = onSwitchMode,
                        onClearError = onClearError,
                        onSignIn = onSignIn,
                        onRegister = onRegister,
                        onEnterGuestWorkspace = onEnterGuestWorkspace,
                        modifier = Modifier.weight(1f)
                    )
                }
            } else {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(20.dp),
                    modifier = Modifier.widthIn(max = 460.dp)
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        DayflowHorizontalBrandLockup(symbolSize = 32.dp, showTagline = true)
                    }
                    AuthFormCard(
                        authMode = authMode,
                        authError = authError,
                        isBusy = isBusy,
                        onSwitchMode = onSwitchMode,
                        onClearError = onClearError,
                        onSignIn = onSignIn,
                        onRegister = onRegister,
                        onEnterGuestWorkspace = onEnterGuestWorkspace,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }
    }
}

@Composable
private fun AuthBrandStagePanel(
    authMode: AuthMode,
    modifier: Modifier = Modifier
) {
    Column(
        verticalArrangement = Arrangement.spacedBy(18.dp),
        modifier = modifier.padding(end = 8.dp)
    ) {
        DayflowHorizontalBrandLockup(symbolSize = 36.dp)
        DayflowStatusChip(label = "PERSONAL LIFE MANAGEMENT")
        Text(
            text = "Organize Your Day. Shape Your Life.",
            style = MaterialTheme.typography.displaySmall,
            color = DayflowPalette.CrispWhite
        )
        Text(
            text = if (authMode == AuthMode.LOGIN) {
                "A calm, structured environment for your daily schedule, deep focus tasks, habits, and personal goals."
            } else {
                "Create a local profile on this device to track routines, milestones, and daily momentum."
            },
            style = MaterialTheme.typography.bodyLarge,
            color = DayflowPalette.MutedGray
        )

        DayflowCard(contentPadding = PaddingValues(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                listOf(
                    "07:00" to "Morning Intent",
                    "10:00" to "Deep Work",
                    "20:00" to "Daily Review"
                ).forEach { (time, title) ->
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = time,
                            style = MaterialTheme.typography.labelMedium,
                            color = DayflowPalette.CyanAccent
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = title,
                            style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                            color = DayflowPalette.CrispWhite
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AuthFormCard(
    authMode: AuthMode,
    authError: String?,
    isBusy: Boolean,
    onSwitchMode: (AuthMode) -> Unit,
    onClearError: () -> Unit,
    onSignIn: (email: String, password: String) -> Unit,
    onRegister: (fullName: String, email: String, password: String, includeStarterTemplates: Boolean) -> Unit,
    onEnterGuestWorkspace: () -> Unit,
    modifier: Modifier = Modifier
) {
    var showGuestConsentDialog by remember { mutableStateOf(false) }

    DayflowCard(
        borderColor = DayflowPalette.SubtleBorder,
        contentPadding = PaddingValues(22.dp),
        modifier = modifier
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier.fillMaxWidth()
        ) {
            DayflowStatusChip(label = "ON-DEVICE AUTH")
            Text(
                text = "Local device only",
                style = MaterialTheme.typography.labelMedium,
                color = DayflowPalette.MutedGray
            )
        }

        Spacer(modifier = Modifier.height(14.dp))

        if (authError != null) {
            Row(
                verticalAlignment = Alignment.Top,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(DayflowPalette.DangerRose.copy(alpha = 0.12f))
                    .border(1.dp, DayflowPalette.DangerRose.copy(alpha = 0.35f), RoundedCornerShape(12.dp))
                    .padding(12.dp)
            ) {
                Icon(
                    imageVector = Icons.Rounded.ErrorOutline,
                    contentDescription = null,
                    tint = DayflowPalette.DangerRose,
                    modifier = Modifier.size(18.dp)
                )
                Text(
                    text = authError,
                    style = MaterialTheme.typography.bodySmall,
                    color = DayflowPalette.CrispWhite
                )
            }
            Spacer(modifier = Modifier.height(14.dp))
        }

        AnimatedContent(
            targetState = authMode,
            transitionSpec = { fadeIn() togetherWith fadeOut() },
            label = "authModeTransition"
        ) { mode ->
            when (mode) {
                AuthMode.LOGIN -> LoginFormContent(
                    isBusy = isBusy,
                    onClearError = onClearError,
                    onSignIn = onSignIn,
                    onSwitchToRegister = { onSwitchMode(AuthMode.REGISTER) }
                )
                AuthMode.REGISTER -> RegisterFormContent(
                    isBusy = isBusy,
                    onClearError = onClearError,
                    onRegister = onRegister,
                    onSwitchToLogin = { onSwitchMode(AuthMode.LOGIN) }
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))
        HorizontalDivider(color = DayflowPalette.SubtleBorder)
        Spacer(modifier = Modifier.height(14.dp))

        Row(
            verticalAlignment = Alignment.Top,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Icon(
                imageVector = Icons.Rounded.PhonelinkLock,
                contentDescription = null,
                tint = DayflowPalette.CyanAccent,
                modifier = Modifier.size(16.dp)
            )
            Text(
                text = "Local-Only Account: Credentials are hashed with PBKDF2 and protected via Android Keystore on this device only. Accounts are offline and cannot sync across devices.",
                style = MaterialTheme.typography.bodySmall,
                color = DayflowPalette.MutedGray
            )
        }

        Spacer(modifier = Modifier.height(12.dp))

        DayflowSecondaryButton(
            text = "Use Local Guest Workspace",
            onClick = { showGuestConsentDialog = true },
            modifier = Modifier.fillMaxWidth()
        )
    }

    if (showGuestConsentDialog) {
        DayflowConfirmDialog(
            title = "Create Local Guest Workspace?",
            message = "This creates a temporary guest workspace with sample items on this device only (without password protection). For private encrypted data, create your own local account instead.",
            confirmLabel = "Confirm & Enter",
            onConfirm = {
                showGuestConsentDialog = false
                onEnterGuestWorkspace()
            },
            onDismiss = { showGuestConsentDialog = false }
        )
    }
}

@Composable
private fun LoginFormContent(
    isBusy: Boolean,
    onClearError: () -> Unit,
    onSignIn: (email: String, password: String) -> Unit,
    onSwitchToRegister: () -> Unit
) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }
    var emailError by remember { mutableStateOf<String?>(null) }
    var passwordError by remember { mutableStateOf<String?>(null) }

    fun submit() {
        if (isBusy) return
        onClearError()
        val trimmedEmail = email.trim()
        val nextEmailErr = when {
            trimmedEmail.isEmpty() -> "Email address is required."
            !EMAIL_PATTERN.matches(trimmedEmail) -> "Enter a valid email address."
            else -> null
        }
        val nextPassErr = if (password.isEmpty()) "Password is required." else null
        emailError = nextEmailErr
        passwordError = nextPassErr
        if (nextEmailErr == null && nextPassErr == null) {
            onSignIn(trimmedEmail, password)
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Column {
            Text(
                text = "Welcome back",
                style = MaterialTheme.typography.headlineSmall,
                color = DayflowPalette.CrispWhite
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Sign in to your local DAYFLOW profile.",
                style = MaterialTheme.typography.bodyMedium,
                color = DayflowPalette.MutedGray
            )
        }

        DayflowTextField(
            value = email,
            onValueChange = {
                email = it
                emailError = null
                onClearError()
            },
            label = "Email address",
            placeholder = "you@example.com",
            leadingIcon = Icons.Rounded.Email,
            errorText = emailError,
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Email,
                imeAction = ImeAction.Next
            )
        )

        DayflowTextField(
            value = password,
            onValueChange = {
                password = it
                passwordError = null
                onClearError()
            },
            label = "Password",
            placeholder = "Enter password",
            leadingIcon = Icons.Rounded.Lock,
            errorText = passwordError,
            isPasswordField = true,
            passwordVisible = showPassword,
            onTogglePasswordVisibility = { showPassword = !showPassword },
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Password,
                imeAction = ImeAction.Done
            ),
            keyboardActions = KeyboardActions(
                onDone = { submit() }
            )
        )

        DayflowPrimaryButton(
            text = if (isBusy) "Signing in..." else "Sign In",
            icon = Icons.AutoMirrored.Rounded.ArrowForward,
            onClick = ::submit,
            enabled = !isBusy,
            modifier = Modifier.fillMaxWidth()
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Don't have a local account? ",
                style = MaterialTheme.typography.bodySmall,
                color = DayflowPalette.MutedGray
            )
            Text(
                text = "Create account",
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = DayflowPalette.CyanAccent,
                modifier = Modifier
                    .clip(RoundedCornerShape(6.dp))
                    .clickable(onClick = onSwitchToRegister)
                    .padding(horizontal = 4.dp, vertical = 4.dp)
            )
        }
    }
}

@Composable
private fun RegisterFormContent(
    isBusy: Boolean,
    onClearError: () -> Unit,
    onRegister: (fullName: String, email: String, password: String, includeStarterTemplates: Boolean) -> Unit,
    onSwitchToLogin: () -> Unit
) {
    var fullName by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }
    var includeStarterTemplates by remember { mutableStateOf(false) }
    var showPassword by remember { mutableStateOf(false) }
    var showConfirm by remember { mutableStateOf(false) }

    var nameErr by remember { mutableStateOf<String?>(null) }
    var emailErr by remember { mutableStateOf<String?>(null) }
    var passErr by remember { mutableStateOf<String?>(null) }
    var confirmErr by remember { mutableStateOf<String?>(null) }

    fun submit() {
        if (isBusy) return
        onClearError()
        val cleanName = fullName.trim()
        val cleanEmail = email.trim()
        nameErr = if (cleanName.length < 2) "Full name must be at least 2 characters." else null
        emailErr = when {
            cleanEmail.isEmpty() -> "Email address is required."
            !EMAIL_PATTERN.matches(cleanEmail) -> "Enter a valid email address."
            else -> null
        }
        passErr = if (password.length < 8) "Password must be at least 8 characters." else null
        confirmErr = when {
            confirmPassword.isEmpty() -> "Confirm your password."
            confirmPassword != password -> "Passwords do not match."
            else -> null
        }

        if (nameErr == null && emailErr == null && passErr == null && confirmErr == null) {
            onRegister(cleanName, cleanEmail, password, includeStarterTemplates)
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Column {
            Text(
                text = "Create local account",
                style = MaterialTheme.typography.headlineSmall,
                color = DayflowPalette.CrispWhite
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Set up a private on-device DAYFLOW profile stored locally.",
                style = MaterialTheme.typography.bodyMedium,
                color = DayflowPalette.MutedGray
            )
        }

        DayflowTextField(
            value = fullName,
            onValueChange = {
                fullName = it
                nameErr = null
                onClearError()
            },
            label = "Full name",
            placeholder = "Alex Jordan",
            leadingIcon = Icons.Rounded.Person,
            errorText = nameErr,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next)
        )

        DayflowTextField(
            value = email,
            onValueChange = {
                email = it
                emailErr = null
                onClearError()
            },
            label = "Email address",
            placeholder = "name@example.com",
            leadingIcon = Icons.Rounded.Email,
            errorText = emailErr,
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Email,
                imeAction = ImeAction.Next
            )
        )

        DayflowTextField(
            value = password,
            onValueChange = {
                password = it
                passErr = null
                onClearError()
            },
            label = "Password",
            placeholder = "Minimum 8 characters",
            leadingIcon = Icons.Rounded.Lock,
            errorText = passErr,
            isPasswordField = true,
            passwordVisible = showPassword,
            onTogglePasswordVisibility = { showPassword = !showPassword },
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Password,
                imeAction = ImeAction.Next
            )
        )

        DayflowTextField(
            value = confirmPassword,
            onValueChange = {
                confirmPassword = it
                confirmErr = null
                onClearError()
            },
            label = "Confirm password",
            placeholder = "Re-enter password",
            leadingIcon = Icons.Rounded.Lock,
            errorText = confirmErr,
            isPasswordField = true,
            passwordVisible = showConfirm,
            onTogglePasswordVisibility = { showConfirm = !showConfirm },
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Password,
                imeAction = ImeAction.Done
            ),
            keyboardActions = KeyboardActions(
                onDone = { submit() }
            )
        )

        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(10.dp))
                .clickable { includeStarterTemplates = !includeStarterTemplates }
                .padding(vertical = 2.dp)
        ) {
            Checkbox(
                checked = includeStarterTemplates,
                onCheckedChange = { includeStarterTemplates = it },
                colors = CheckboxDefaults.colors(
                    checkedColor = DayflowPalette.ElectricBlue,
                    uncheckedColor = DayflowPalette.MutedGray,
                    checkmarkColor = DayflowPalette.CrispWhite
                )
            )
            Spacer(modifier = Modifier.width(4.dp))
            Text(
                text = "Include starter schedule, task & habit templates",
                style = MaterialTheme.typography.bodySmall,
                color = DayflowPalette.SlateText
            )
        }

        Spacer(modifier = Modifier.height(2.dp))

        DayflowPrimaryButton(
            text = if (isBusy) "Creating account..." else "Create Account",
            icon = Icons.AutoMirrored.Rounded.ArrowForward,
            onClick = ::submit,
            enabled = !isBusy,
            modifier = Modifier.fillMaxWidth()
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Already have a profile? ",
                style = MaterialTheme.typography.bodySmall,
                color = DayflowPalette.MutedGray
            )
            Text(
                text = "Sign in",
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = DayflowPalette.CyanAccent,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .clip(RoundedCornerShape(6.dp))
                    .clickable(onClick = onSwitchToLogin)
                    .padding(horizontal = 4.dp, vertical = 4.dp)
            )
        }
    }
}
