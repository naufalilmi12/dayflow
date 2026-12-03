package com.dayflow.app.ui.screens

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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.LockOpen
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
import com.dayflow.app.ui.components.DayflowCard
import com.dayflow.app.ui.components.DayflowHorizontalBrandLockup
import com.dayflow.app.ui.components.DayflowPrimaryButton
import com.dayflow.app.ui.components.DayflowSecondaryButton
import com.dayflow.app.ui.components.DayflowStatusChip
import com.dayflow.app.ui.components.DayflowTextField
import com.dayflow.app.ui.theme.DayflowPalette
import com.dayflow.app.ui.theme.DayflowTheme

@Composable
fun SessionLockScreen(
    fullName: String,
    email: String,
    lockError: String?,
    isBusy: Boolean = false,
    onUnlock: (String) -> Unit,
    onSignOut: () -> Unit,
    onClearError: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    var password by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }
    var localError by remember { mutableStateOf<String?>(null) }

    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .fillMaxSize()
            .background(colors.canvas)
            .systemBarsPadding()
            .imePadding()
            .padding(20.dp)
    ) {
        DayflowCard(
            borderColor = colors.borderSubtle,
            contentPadding = PaddingValues(24.dp),
            modifier = Modifier.widthIn(max = 440.dp)
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                DayflowHorizontalBrandLockup(symbolSize = 30.dp)
                DayflowStatusChip(label = "SESSION LOCKED · ON-DEVICE")

                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .size(56.dp)
                        .clip(CircleShape)
                        .background(colors.electricBlue.copy(alpha = 0.16f))
                        .border(1.dp, colors.cyanAccent, CircleShape)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Lock,
                        contentDescription = null,
                        tint = colors.cyanAccent,
                        modifier = Modifier.size(26.dp)
                    )
                }

                Text(
                    text = "Unlock $fullName",
                    style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                    color = colors.textPrimary,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = if (email.isNotBlank()) "$email · Enter your local device password to continue." else "Enter your local device password to continue.",
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.textMuted,
                    textAlign = TextAlign.Center
                )

                val displayError = localError ?: lockError
                if (displayError != null) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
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
                            text = displayError,
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textPrimary
                        )
                    }
                }

                Spacer(modifier = Modifier.height(2.dp))

                DayflowTextField(
                    value = password,
                    onValueChange = {
                        password = it
                        localError = null
                        onClearError()
                    },
                    label = "Local Password",
                    placeholder = "Enter password",
                    leadingIcon = Icons.Rounded.Lock,
                    isPasswordField = true,
                    passwordVisible = showPassword,
                    onTogglePasswordVisibility = { showPassword = !showPassword },
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Password,
                        imeAction = ImeAction.Done
                    ),
                    keyboardActions = KeyboardActions(
                        onDone = {
                            if (!isBusy) {
                                if (password.isEmpty()) {
                                    localError = "Enter your password to unlock."
                                } else {
                                    onUnlock(password)
                                }
                            }
                        }
                    )
                )

                DayflowPrimaryButton(
                    text = if (isBusy) "Unlocking..." else "Unlock Workspace",
                    icon = Icons.Rounded.LockOpen,
                    enabled = !isBusy,
                    onClick = {
                        if (password.isEmpty()) {
                            localError = "Enter your password to unlock."
                        } else {
                            onUnlock(password)
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                )

                DayflowSecondaryButton(
                    text = "Logout & Switch Account",
                    icon = Icons.AutoMirrored.Rounded.Logout,
                    onClick = onSignOut,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}
