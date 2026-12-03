package com.dayflow.app

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.dayflow.app.data.model.ThemeModePreference
import com.dayflow.app.notifications.DayflowNotificationManager
import com.dayflow.app.ui.navigation.DayflowAppRoot
import com.dayflow.app.ui.theme.DayflowTheme
import com.dayflow.app.ui.viewmodel.DayflowViewModel

class MainActivity : ComponentActivity() {

    private val dayflowViewModel: DayflowViewModel by viewModels {
        DayflowViewModel.Factory(applicationContext)
    }

    private val appLifecycleObserver = object : DefaultLifecycleObserver {
        override fun onResume(owner: LifecycleOwner) {
            dayflowViewModel.onAppResumed()
        }

        override fun onPause(owner: LifecycleOwner) {
            dayflowViewModel.onAppPaused()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)

        DayflowNotificationManager.ensureChannels(this)

        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT)
        )

        lifecycle.addObserver(appLifecycleObserver)

        setContent {
            val uiState by dayflowViewModel.uiState.collectAsStateWithLifecycle()
            val systemDark = isSystemInDarkTheme()
            val useDark = when (uiState.settings.themeMode) {
                ThemeModePreference.DARK -> true
                ThemeModePreference.LIGHT -> false
                ThemeModePreference.SYSTEM -> systemDark
            }

            LaunchedEffect(useDark) {
                val style = if (useDark) {
                    SystemBarStyle.dark(Color.TRANSPARENT)
                } else {
                    SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
                }
                enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = style)
            }

            DayflowTheme(
                themeMode = uiState.settings.themeMode,
                accentColor = uiState.settings.accentColor,
                layoutDensity = uiState.settings.layoutDensity
            ) {
                DayflowAppRoot(
                    uiState = uiState,
                    viewModel = dayflowViewModel
                )
            }
        }
    }

    override fun onDestroy() {
        lifecycle.removeObserver(appLifecycleObserver)
        super.onDestroy()
    }
}
