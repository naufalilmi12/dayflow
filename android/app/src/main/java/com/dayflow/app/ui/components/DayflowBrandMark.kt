package com.dayflow.app.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.dayflow.app.R
import com.dayflow.app.ui.theme.DayflowPalette
import com.dayflow.app.ui.theme.DayflowTextStyles
import com.dayflow.app.ui.theme.DayflowTheme

@Composable
fun DayflowSymbolMark(
    modifier: Modifier = Modifier,
    size: Dp = 32.dp
) {
    Image(
        painter = painterResource(id = R.drawable.ic_dayflow_symbol),
        contentDescription = stringResource(id = R.string.app_name),
        modifier = modifier.size(size)
    )
}

@Composable
fun DayflowAppIconBadge(
    modifier: Modifier = Modifier,
    size: Dp = 64.dp
) {
    val shape = RoundedCornerShape(size * 0.24f)
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(size)
            .clip(shape)
            .background(
                brush = Brush.linearGradient(
                    colors = listOf(DayflowPalette.SecondaryNavy, DayflowPalette.PrimaryNavy)
                )
            )
            .border(
                width = 1.dp,
                color = DayflowPalette.CyanAccent.copy(alpha = 0.22f),
                shape = shape
            )
            .padding(size * 0.18f)
    ) {
        DayflowSymbolMark(size = size * 0.64f)
    }
}

@Composable
fun DayflowHorizontalBrandLockup(
    modifier: Modifier = Modifier,
    symbolSize: Dp = 28.dp,
    showTagline: Boolean = false
) {
    val colors = DayflowTheme.colors
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        modifier = modifier
    ) {
        DayflowSymbolMark(size = symbolSize)
        Column {
            Text(
                text = stringResource(id = R.string.app_name),
                style = MaterialTheme.typography.titleMedium.copy(
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.8.sp
                ),
                color = colors.textPrimary
            )
            if (showTagline) {
                Text(
                    text = stringResource(id = R.string.app_tagline).uppercase(),
                    style = DayflowTextStyles.Tagline.copy(fontSize = 9.sp, letterSpacing = 1.2.sp),
                    color = colors.textMuted
                )
            }
        }
    }
}
