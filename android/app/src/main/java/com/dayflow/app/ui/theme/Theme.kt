package com.dayflow.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.AccentColorPreference
import com.dayflow.app.data.model.LayoutDensityPreference
import com.dayflow.app.data.model.ThemeModePreference

@Immutable
data class DayflowExtendedColors(
    val isDark: Boolean = true,
    val canvas: Color = DayflowPalette.PrimaryNavy,
    val surfaceCard: Color = DayflowPalette.SecondaryNavy,
    val surfaceElevated: Color = DayflowPalette.ElevatedNavy,
    val electricBlue: Color = DayflowPalette.ElectricBlue,
    val cyanAccent: Color = DayflowPalette.CyanAccent,
    val textPrimary: Color = DayflowPalette.CrispWhite,
    val textSecondary: Color = DayflowPalette.SlateText,
    val textMuted: Color = DayflowPalette.MutedGray,
    val borderSubtle: Color = DayflowPalette.SubtleBorder,
    val borderFocused: Color = DayflowPalette.FocusedBorder,
    val success: Color = DayflowPalette.SuccessEmerald,
    val warning: Color = DayflowPalette.WarningAmber,
    val danger: Color = DayflowPalette.DangerRose
)

@Immutable
data class DayflowSpacing(
    val xs: Dp = 6.dp,
    val sm: Dp = 10.dp,
    val md: Dp = 16.dp,
    val lg: Dp = 20.dp,
    val xl: Dp = 28.dp
)

val LocalDayflowColors = staticCompositionLocalOf { DayflowExtendedColors() }
val LocalDayflowSpacing = staticCompositionLocalOf { DayflowSpacing() }

private fun accentColorsFor(pref: AccentColorPreference): Pair<Color, Color> = when (pref) {
    AccentColorPreference.ELECTRIC -> DayflowPalette.ElectricBlue to DayflowPalette.CyanAccent
    AccentColorPreference.CYAN -> Color(0xFF0284C7) to DayflowPalette.CyanAccent
    AccentColorPreference.INDIGO -> Color(0xFF4F46E5) to DayflowPalette.IndigoAccent
    AccentColorPreference.EMERALD -> Color(0xFF059669) to DayflowPalette.SuccessEmerald
}

private val DayflowShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(22.dp)
)

object DayflowTheme {
    val colors: DayflowExtendedColors
        @Composable
        get() = LocalDayflowColors.current

    val spacing: DayflowSpacing
        @Composable
        get() = LocalDayflowSpacing.current
}

@Composable
fun DayflowTheme(
    themeMode: ThemeModePreference = ThemeModePreference.DARK,
    accentColor: AccentColorPreference = AccentColorPreference.ELECTRIC,
    layoutDensity: LayoutDensityPreference = LayoutDensityPreference.COMFORTABLE,
    content: @Composable () -> Unit
) {
    val systemDark = isSystemInDarkTheme()
    val useDark = when (themeMode) {
        ThemeModePreference.DARK -> true
        ThemeModePreference.LIGHT -> false
        ThemeModePreference.SYSTEM -> systemDark
    }

    val (primaryAccent, secondaryAccent) = accentColorsFor(accentColor)

    val extendedColors = if (useDark) {
        DayflowExtendedColors(
            isDark = true,
            canvas = DayflowPalette.PrimaryNavy,
            surfaceCard = DayflowPalette.SecondaryNavy,
            surfaceElevated = DayflowPalette.ElevatedNavy,
            electricBlue = primaryAccent,
            cyanAccent = secondaryAccent,
            textPrimary = DayflowPalette.CrispWhite,
            textSecondary = DayflowPalette.SlateText,
            textMuted = DayflowPalette.MutedGray,
            borderSubtle = DayflowPalette.SubtleBorder,
            borderFocused = secondaryAccent.copy(alpha = 0.45f)
        )
    } else {
        DayflowExtendedColors(
            isDark = false,
            canvas = Color(0xFFF1F5F9),
            surfaceCard = Color(0xFFFFFFFF),
            surfaceElevated = Color(0xFFE2E8F0),
            electricBlue = primaryAccent,
            cyanAccent = secondaryAccent,
            textPrimary = Color(0xFF0F172A),
            textSecondary = Color(0xFF334155),
            textMuted = Color(0xFF64748B),
            borderSubtle = Color(0x1F0F172A),
            borderFocused = primaryAccent.copy(alpha = 0.45f)
        )
    }

    val colorScheme = if (useDark) {
        darkColorScheme(
            primary = primaryAccent,
            onPrimary = DayflowPalette.CrispWhite,
            primaryContainer = primaryAccent.copy(alpha = 0.18f),
            onPrimaryContainer = secondaryAccent,
            secondary = secondaryAccent,
            onSecondary = DayflowPalette.PrimaryNavy,
            secondaryContainer = secondaryAccent.copy(alpha = 0.16f),
            onSecondaryContainer = DayflowPalette.CrispWhite,
            tertiary = DayflowPalette.IndigoAccent,
            background = extendedColors.canvas,
            onBackground = extendedColors.textPrimary,
            surface = extendedColors.surfaceCard,
            onSurface = extendedColors.textPrimary,
            surfaceVariant = extendedColors.surfaceElevated,
            onSurfaceVariant = extendedColors.textMuted,
            outline = extendedColors.borderSubtle,
            outlineVariant = extendedColors.borderFocused,
            error = DayflowPalette.DangerRose,
            onError = DayflowPalette.PrimaryNavy
        )
    } else {
        lightColorScheme(
            primary = primaryAccent,
            onPrimary = Color.White,
            primaryContainer = primaryAccent.copy(alpha = 0.14f),
            onPrimaryContainer = primaryAccent,
            secondary = secondaryAccent,
            onSecondary = Color(0xFF0F172A),
            secondaryContainer = secondaryAccent.copy(alpha = 0.14f),
            onSecondaryContainer = Color(0xFF0F172A),
            tertiary = DayflowPalette.IndigoAccent,
            background = extendedColors.canvas,
            onBackground = extendedColors.textPrimary,
            surface = extendedColors.surfaceCard,
            onSurface = extendedColors.textPrimary,
            surfaceVariant = extendedColors.surfaceElevated,
            onSurfaceVariant = extendedColors.textMuted,
            outline = extendedColors.borderSubtle,
            outlineVariant = extendedColors.borderFocused,
            error = DayflowPalette.DangerRose,
            onError = Color.White
        )
    }

    val spacing = when (layoutDensity) {
        LayoutDensityPreference.COMFORTABLE -> DayflowSpacing()
        LayoutDensityPreference.COMPACT -> DayflowSpacing(
            xs = 4.dp,
            sm = 7.dp,
            md = 11.dp,
            lg = 15.dp,
            xl = 20.dp
        )
    }

    CompositionLocalProvider(
        LocalDayflowColors provides extendedColors,
        LocalDayflowSpacing provides spacing
    ) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = DayflowTypography,
            shapes = DayflowShapes,
            content = content
        )
    }
}
