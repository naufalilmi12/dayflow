package com.dayflow.app.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoGraph
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material.icons.rounded.Insights
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.TaskAlt
import androidx.compose.material.icons.rounded.TrackChanges
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.AnalyticsPeriod
import com.dayflow.app.data.model.AnalyticsPoint
import com.dayflow.app.data.model.AnalyticsSummary
import com.dayflow.app.data.model.CategoryBreakdown
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.repository.LocalFoundationRepository
import com.dayflow.app.ui.components.CategoryVisuals
import com.dayflow.app.ui.components.DayflowCard
import com.dayflow.app.ui.components.DayflowKpiTile
import com.dayflow.app.ui.components.DayflowProgressBar
import com.dayflow.app.ui.components.DayflowSectionHeader
import com.dayflow.app.ui.components.DayflowSelectableChip
import com.dayflow.app.ui.components.DayflowStatusChip
import com.dayflow.app.ui.theme.DayflowPalette
import com.dayflow.app.ui.theme.DayflowTextStyles
import com.dayflow.app.ui.theme.DayflowTheme
import com.dayflow.app.ui.viewmodel.DayflowUiState

@Composable
fun AnalyticsScreen(
    uiState: DayflowUiState,
    isExpandedWidth: Boolean,
    onSelectPeriod: (AnalyticsPeriod) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    val spacing = DayflowTheme.spacing
    val summary = uiState.analyticsSummary

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            horizontal = if (isExpandedWidth) 24.dp else 16.dp,
            vertical = 18.dp
        ),
        verticalArrangement = Arrangement.spacedBy(spacing.md)
    ) {
        item {
            DayflowSectionHeader(
                title = "Analytics & Statistics",
                subtitle = "Real-time insights derived from your local tasks, schedule, habits, and goals.",
                badge = summary.period.label
            )
        }

        // Period Filter
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                AnalyticsPeriod.entries.forEach { period ->
                    DayflowSelectableChip(
                        label = period.label,
                        selected = summary.period == period,
                        onClick = { onSelectPeriod(period) },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        // User Performance Summary Card
        item {
            DayflowCard(
                borderColor = colors.borderFocused
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        DayflowStatusChip(
                            label = "OVERALL PERFORMANCE",
                            accentColor = colors.cyanAccent
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = "${summary.overallProductivityScore}% Overall Score",
                            style = MaterialTheme.typography.headlineSmall,
                            color = colors.textPrimary
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Daily: ${summary.dailyProductivityPct}% · Weekly Avg: ${summary.weeklyAvgProductivityPct}%",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textMuted
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Text(
                        text = "${summary.overallProductivityScore}%",
                        style = DayflowTextStyles.MetricValue,
                        color = colors.cyanAccent
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))
                DayflowProgressBar(
                    progressFraction = summary.overallProductivityScore / 100f,
                    heightDp = 9,
                    accentColor = colors.cyanAccent
                )
                Spacer(modifier = Modifier.height(12.dp))
                Row(
                    verticalAlignment = Alignment.Top,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(colors.canvas)
                        .padding(12.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Insights,
                        contentDescription = null,
                        tint = colors.cyanAccent,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = summary.performanceInsight,
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textSecondary
                    )
                }
            }
        }

        // Core KPI Overview Grid
        item {
            val kpis = listOf(
                Triple(
                    "Task Completion",
                    "${summary.taskCompletionRatePct}%",
                    "${summary.completedTasks}/${summary.totalTasks} completed"
                ),
                Triple(
                    "Habit Consistency",
                    "${summary.habitCompletionRatePct}%",
                    "Best streak ${summary.bestHabitStreak}d"
                ),
                Triple(
                    "Goal Progress",
                    "${summary.avgGoalProgressPct}%",
                    "${summary.activeGoals} active · ${summary.completedGoals} done"
                ),
                Triple(
                    "Focus Logged",
                    LocalFoundationRepository.formatDurationHoursMinutes(summary.completedScheduledMinutes),
                    "of ${LocalFoundationRepository.formatDurationHoursMinutes(summary.totalScheduledMinutes)} scheduled"
                )
            )
            if (isExpandedWidth) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(spacing.sm)
                ) {
                    kpis.forEachIndexed { idx, (label, value, sub) ->
                        DayflowKpiTile(
                            label = label,
                            value = value,
                            subtitle = sub,
                            highlightAccent = idx == 0 || idx == 2,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(spacing.sm)) {
                    kpis.chunked(2).forEachIndexed { rIdx, pair ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(spacing.sm)
                        ) {
                            pair.forEachIndexed { cIdx, (label, value, sub) ->
                                DayflowKpiTile(
                                    label = label,
                                    value = value,
                                    subtitle = sub,
                                    highlightAccent = (rIdx == 0 && cIdx == 0) || (rIdx == 1 && cIdx == 0),
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }
            }
        }

        // Daily Productivity Bar Chart & Weekly Trend Line Chart
        if (isExpandedWidth) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(spacing.md),
                    verticalAlignment = Alignment.Top
                ) {
                    DailyProductivityBarChartCard(
                        points = summary.dailySeries,
                        periodLabel = summary.period.label,
                        modifier = Modifier.weight(1f)
                    )
                    WeeklyProductivityLineChartCard(
                        points = summary.weeklySeries,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        } else {
            item {
                DailyProductivityBarChartCard(
                    points = summary.dailySeries,
                    periodLabel = summary.period.label,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            item {
                WeeklyProductivityLineChartCard(
                    points = summary.weeklySeries,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        // Task Completion Donut + Activity Time Distribution
        if (isExpandedWidth) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(spacing.md),
                    verticalAlignment = Alignment.Top
                ) {
                    TaskStatisticsDonutCard(
                        summary = summary,
                        modifier = Modifier.weight(1f)
                    )
                    ActivityTimeDistributionCard(
                        distribution = summary.activityDistribution,
                        totalMinutes = summary.totalScheduledMinutes,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        } else {
            item {
                TaskStatisticsDonutCard(
                    summary = summary,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            item {
                ActivityTimeDistributionCard(
                    distribution = summary.activityDistribution,
                    totalMinutes = summary.totalScheduledMinutes,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        // Habit & Goal Completion Statistics
        item {
            HabitAndGoalStatsCard(
                uiState = uiState,
                summary = summary,
                modifier = Modifier.fillMaxWidth()
            )
        }

        item { Spacer(modifier = Modifier.height(8.dp)) }
    }
}

@Composable
private fun DailyProductivityBarChartCard(
    points: List<AnalyticsPoint>,
    periodLabel: String,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    DayflowCard(modifier = modifier) {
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
                    imageVector = Icons.Rounded.BarChart,
                    contentDescription = null,
                    tint = colors.cyanAccent,
                    modifier = Modifier.size(19.dp)
                )
                Column {
                    Text(
                        text = "Daily Productivity",
                        style = MaterialTheme.typography.titleMedium,
                        color = colors.textPrimary
                    )
                    Text(
                        text = "Completion % across $periodLabel",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textMuted
                    )
                }
            }
            DayflowStatusChip(label = periodLabel, accentColor = colors.cyanAccent)
        }

        Spacer(modifier = Modifier.height(16.dp))

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(136.dp)
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                if (points.isEmpty()) return@Canvas
                val slotW = size.width / points.size
                val barW = (slotW * 0.48f).coerceIn(10f, 34f)
                val maxH = size.height - 6f

                drawLine(
                    color = colors.borderSubtle,
                    start = Offset(0f, size.height),
                    end = Offset(size.width, size.height),
                    strokeWidth = 2f
                )

                points.forEachIndexed { idx, point ->
                    val cx = slotW * idx + slotW / 2f
                    val left = cx - barW / 2f
                    drawRoundRect(
                        color = colors.canvas,
                        topLeft = Offset(left, size.height - maxH),
                        size = Size(barW, maxH),
                        cornerRadius = CornerRadius(10f, 10f)
                    )
                    val frac = (point.completionPct / 100f).coerceIn(0.06f, 1f)
                    val h = maxH * frac
                    val brush = if (point.isToday) {
                        Brush.verticalGradient(listOf(colors.cyanAccent, colors.electricBlue))
                    } else {
                        Brush.verticalGradient(listOf(colors.electricBlue, colors.electricBlue.copy(alpha = 0.45f)))
                    }
                    drawRoundRect(
                        brush = brush,
                        topLeft = Offset(left, size.height - h),
                        size = Size(barW, h),
                        cornerRadius = CornerRadius(10f, 10f)
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        Row(modifier = Modifier.fillMaxWidth()) {
            points.forEach { p ->
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        text = p.label,
                        style = MaterialTheme.typography.labelSmall,
                        color = if (p.isToday) colors.cyanAccent else colors.textMuted,
                        maxLines = 1
                    )
                    Text(
                        text = "${p.completionPct}%",
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold),
                        color = if (p.isToday) colors.textPrimary else colors.textMuted.copy(alpha = 0.8f),
                        maxLines = 1
                    )
                }
            }
        }
    }
}

@Composable
private fun WeeklyProductivityLineChartCard(
    points: List<AnalyticsPoint>,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    DayflowCard(modifier = modifier) {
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
                    imageVector = Icons.Rounded.AutoGraph,
                    contentDescription = null,
                    tint = colors.cyanAccent,
                    modifier = Modifier.size(19.dp)
                )
                Column {
                    Text(
                        text = "Weekly Productivity",
                        style = MaterialTheme.typography.titleMedium,
                        color = colors.textPrimary
                    )
                    Text(
                        text = "Week-over-week completion trend",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textMuted
                    )
                }
            }
            DayflowStatusChip(label = "${points.size} Weeks", accentColor = colors.electricBlue)
        }

        Spacer(modifier = Modifier.height(16.dp))

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(136.dp)
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                if (points.isEmpty()) return@Canvas
                val paddingX = 24f
                val paddingY = 16f
                val usableW = (size.width - paddingX * 2).coerceAtLeast(1f)
                val usableH = (size.height - paddingY * 2).coerceAtLeast(1f)
                val stepX = if (points.size > 1) usableW / (points.size - 1) else 0f

                // Grid lines at 0%, 50%, 100%
                listOf(0f, 0.5f, 1f).forEach { level ->
                    val y = paddingY + usableH * (1f - level)
                    drawLine(
                        color = colors.borderSubtle,
                        start = Offset(paddingX, y),
                        end = Offset(size.width - paddingX, y),
                        strokeWidth = 1.5f
                    )
                }

                val coords = points.mapIndexed { idx, pt ->
                    val x = if (points.size > 1) paddingX + idx * stepX else size.width / 2f
                    val y = paddingY + usableH * (1f - (pt.completionPct / 100f).coerceIn(0f, 1f))
                    Offset(x, y)
                }

                if (coords.size >= 2) {
                    val areaPath = Path().apply {
                        moveTo(coords.first().x, paddingY + usableH)
                        coords.forEach { lineTo(it.x, it.y) }
                        lineTo(coords.last().x, paddingY + usableH)
                        close()
                    }
                    drawPath(
                        path = areaPath,
                        brush = Brush.verticalGradient(
                            listOf(
                                colors.cyanAccent.copy(alpha = 0.28f),
                                Color.Transparent
                            )
                        )
                    )

                    val linePath = Path().apply {
                        moveTo(coords.first().x, coords.first().y)
                        for (i in 1 until coords.size) {
                            lineTo(coords[i].x, coords[i].y)
                        }
                    }
                    drawPath(
                        path = linePath,
                        color = colors.cyanAccent,
                        style = Stroke(width = 5f, cap = StrokeCap.Round)
                    )
                }

                coords.forEachIndexed { idx, pt ->
                    val isCurrent = points[idx].isToday
                    drawCircle(
                        color = if (isCurrent) colors.cyanAccent else colors.electricBlue,
                        radius = if (isCurrent) 10f else 7f,
                        center = pt
                    )
                    drawCircle(
                        color = colors.surfaceCard,
                        radius = if (isCurrent) 4.5f else 3f,
                        center = pt
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        Row(modifier = Modifier.fillMaxWidth()) {
            points.forEach { p ->
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        text = p.label,
                        style = MaterialTheme.typography.labelSmall,
                        color = if (p.isToday) colors.cyanAccent else colors.textMuted,
                        maxLines = 1
                    )
                    Text(
                        text = "${p.completionPct}%",
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold),
                        color = colors.textPrimary,
                        maxLines = 1
                    )
                }
            }
        }
    }
}

@Composable
private fun TaskStatisticsDonutCard(
    summary: AnalyticsSummary,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    val segments = listOf(
        Triple("Completed", summary.completedTasks, DayflowPalette.SuccessEmerald),
        Triple("In Progress", summary.inProgressTasks, colors.electricBlue),
        Triple("Pending", summary.todoTasks, colors.cyanAccent),
        Triple("Overdue", summary.overdueTasks, DayflowPalette.DangerRose)
    )
    val total = summary.totalTasks.coerceAtLeast(1)

    DayflowCard(modifier = modifier) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Icon(
                imageVector = Icons.Rounded.TaskAlt,
                contentDescription = null,
                tint = colors.cyanAccent,
                modifier = Modifier.size(19.dp)
            )
            Text(
                text = "Task Completion Statistics",
                style = MaterialTheme.typography.titleMedium,
                color = colors.textPrimary
            )
        }
        Spacer(modifier = Modifier.height(14.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(18.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.size(116.dp)
            ) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val strokeW = 20f
                    val diameter = size.minDimension - strokeW
                    val topLeft = Offset(strokeW / 2f, strokeW / 2f)
                    val arcSize = Size(diameter, diameter)

                    drawArc(
                        color = colors.canvas,
                        startAngle = 0f,
                        sweepAngle = 360f,
                        useCenter = false,
                        topLeft = topLeft,
                        size = arcSize,
                        style = Stroke(width = strokeW)
                    )

                    var startAngle = -90f
                    segments.forEach { (_, count, segColor) ->
                        if (count > 0) {
                            val sweep = (count.toFloat() / total) * 360f
                            drawArc(
                                color = segColor,
                                startAngle = startAngle,
                                sweepAngle = (sweep - 3f).coerceAtLeast(2f),
                                useCenter = false,
                                topLeft = topLeft,
                                size = arcSize,
                                style = Stroke(width = strokeW, cap = StrokeCap.Round)
                            )
                            startAngle += sweep
                        }
                    }
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = "${summary.taskCompletionRatePct}%",
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = colors.textPrimary
                    )
                    Text(
                        text = "${summary.totalTasks} tasks",
                        style = MaterialTheme.typography.labelSmall,
                        color = colors.textMuted
                    )
                }
            }

            Column(
                verticalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.weight(1f)
            ) {
                segments.forEach { (label, count, color) ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(9.dp)
                                    .clip(CircleShape)
                                    .background(color)
                            )
                            Text(
                                text = label,
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textSecondary
                            )
                        }
                        Text(
                            text = "$count",
                            style = MaterialTheme.typography.labelLarge,
                            color = colors.textPrimary
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ActivityTimeDistributionCard(
    distribution: List<CategoryBreakdown>,
    totalMinutes: Int,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    DayflowCard(modifier = modifier) {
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
                    imageVector = Icons.Rounded.Schedule,
                    contentDescription = null,
                    tint = colors.cyanAccent,
                    modifier = Modifier.size(19.dp)
                )
                Text(
                    text = "Activity Time Distribution",
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.textPrimary
                )
            }
            Text(
                text = LocalFoundationRepository.formatDurationHoursMinutes(totalMinutes),
                style = MaterialTheme.typography.labelMedium,
                color = colors.cyanAccent
            )
        }
        Spacer(modifier = Modifier.height(12.dp))

        if (distribution.isEmpty()) {
            Text(
                text = "Schedule activities to analyze how your time is distributed across categories.",
                style = MaterialTheme.typography.bodySmall,
                color = colors.textMuted
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                distribution.take(6).forEach { item ->
                    val catEnum = ActivityCategory.entries.firstOrNull { it.label == item.label }
                    val accent = catEnum?.let { CategoryVisuals.activityColor(it) } ?: colors.cyanAccent
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "${item.label} (${item.count} blocks)",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "${LocalFoundationRepository.formatDurationHoursMinutes(item.minutes)} · ${item.percentage}%",
                                style = MaterialTheme.typography.labelSmall,
                                color = accent
                            )
                        }
                        DayflowProgressBar(
                            progressFraction = item.percentage / 100f,
                            heightDp = 6,
                            accentColor = accent
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun HabitAndGoalStatsCard(
    uiState: DayflowUiState,
    summary: AnalyticsSummary,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    DayflowCard(modifier = modifier) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Icon(
                imageVector = Icons.Rounded.TrackChanges,
                contentDescription = null,
                tint = colors.cyanAccent,
                modifier = Modifier.size(19.dp)
            )
            Text(
                text = "Habit & Goal Breakdown",
                style = MaterialTheme.typography.titleMedium,
                color = colors.textPrimary
            )
        }
        Spacer(modifier = Modifier.height(12.dp))

        Text(
            text = "Habit Completion (${summary.habitCompletionRatePct}% avg · ${summary.activeHabitsTodayDone}/${summary.activeHabitsTodayTotal} today)",
            style = MaterialTheme.typography.labelLarge,
            color = colors.textSecondary
        )
        Spacer(modifier = Modifier.height(8.dp))

        if (uiState.habits.isEmpty()) {
            Text(
                text = "No habits tracked yet. Add a habit in Habit Tracker to see consistency trends.",
                style = MaterialTheme.typography.bodySmall,
                color = colors.textMuted
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                uiState.habits.forEach { habit ->
                    val st = LocalFoundationRepository.computeHabitStats(habit, uiState.today)
                    val hColor = CategoryVisuals.habitColor(habit.category)
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = habit.name,
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = "${st.completionRatePct}% · ${st.currentStreak}d streak",
                                style = MaterialTheme.typography.labelSmall,
                                color = hColor
                            )
                        }
                        DayflowProgressBar(
                            progressFraction = st.completionRatePct / 100f,
                            heightDp = 6,
                            accentColor = hColor
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        Text(
            text = "Goal Progress (${summary.completedGoals}/${summary.totalGoals} completed · ${summary.avgGoalProgressPct}% avg)",
            style = MaterialTheme.typography.labelLarge,
            color = colors.textSecondary
        )
        Spacer(modifier = Modifier.height(8.dp))

        if (uiState.goals.isEmpty()) {
            Text(
                text = "No personal goals created yet. Add a goal with milestones to track progress here.",
                style = MaterialTheme.typography.bodySmall,
                color = colors.textMuted
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                uiState.goals.forEach { goal ->
                    val gColor = CategoryVisuals.goalColor(goal.category)
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = goal.title,
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = if (goal.status == GoalStatus.COMPLETED) "100% · Done" else "${goal.progressPct}% · ${goal.status.label}",
                                style = MaterialTheme.typography.labelSmall,
                                color = gColor
                            )
                        }
                        DayflowProgressBar(
                            progressFraction = goal.progressPct / 100f,
                            heightDp = 6,
                            accentColor = gColor
                        )
                    }
                }
            }
        }
    }
}
