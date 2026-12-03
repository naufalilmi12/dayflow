package com.dayflow.app.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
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
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.LocalFireDepartment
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.DayflowRoute
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.model.HabitItem
import com.dayflow.app.data.model.PersonalGoal
import com.dayflow.app.data.model.ScheduleActivity
import com.dayflow.app.data.model.TaskItem
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.data.model.WeeklyProductivityPoint
import com.dayflow.app.data.repository.LocalFoundationRepository
import com.dayflow.app.ui.components.CategoryVisuals
import com.dayflow.app.ui.components.DayflowCard
import com.dayflow.app.ui.components.DayflowCheckCircle
import com.dayflow.app.ui.components.DayflowKpiTile
import com.dayflow.app.ui.components.DayflowProgressBar
import com.dayflow.app.ui.components.DayflowStatusChip
import com.dayflow.app.ui.theme.DayflowPalette
import com.dayflow.app.ui.theme.DayflowTextStyles
import com.dayflow.app.ui.theme.DayflowTheme
import com.dayflow.app.ui.viewmodel.DayflowUiState
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun DashboardScreen(
    uiState: DayflowUiState,
    isExpandedWidth: Boolean,
    onNavigate: (DayflowRoute) -> Unit,
    onToggleActivityComplete: (String) -> Unit,
    onToggleTaskComplete: (String) -> Unit,
    onToggleHabitToday: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    val spacing = DayflowTheme.spacing
    val overview = uiState.dailyOverview

    val todayActivities = uiState.activities
        .filter { it.date == uiState.today }
        .sortedBy { it.startMinutes }

    val activeTasks = uiState.tasks
        .filter { !it.completed && it.status != TaskStatus.COMPLETED }
        .sortedWith(compareByDescending<TaskItem> { it.priority.weight }.thenBy { it.dueDate })
        .take(4)

    val todayHabits = uiState.habits
        .filter { LocalFoundationRepository.isHabitScheduledOnDate(it, uiState.today) }
        .ifEmpty { uiState.habits.take(4) }

    val activeGoals = uiState.goals
        .filter { it.status != GoalStatus.COMPLETED }
        .ifEmpty { uiState.goals }
        .take(3)

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            horizontal = if (isExpandedWidth) 24.dp else 16.dp,
            vertical = 18.dp
        ),
        verticalArrangement = Arrangement.spacedBy(spacing.md)
    ) {
        // Daily Progress Hero Card
        item {
            DayflowCard(
                containerColor = colors.surfaceCard,
                borderColor = colors.borderFocused
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        DayflowStatusChip(
                            label = if (uiState.headerSummary.isRegisteredAccount) {
                                "LOCAL ACCOUNT ACTIVE"
                            } else {
                                "GUEST WORKSPACE"
                            }
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = "${overview.dailyProductivityPct}% Daily Momentum",
                            style = MaterialTheme.typography.headlineSmall,
                            color = colors.textPrimary
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "${overview.completedActivitiesToday}/${overview.totalActivitiesToday} blocks · ${overview.completedHabitsToday}/${overview.scheduledHabitsToday} habits · ${overview.productiveHoursToday}h focused",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textMuted
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = "${overview.dailyProductivityPct}%",
                            style = DayflowTextStyles.MetricValue,
                            color = colors.cyanAccent
                        )
                        Text(
                            text = "Today",
                            style = MaterialTheme.typography.labelSmall,
                            color = colors.textMuted
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))
                DayflowProgressBar(
                    progressFraction = overview.dailyProductivityPct / 100f,
                    heightDp = 9
                )
            }
        }

        // KPI Grid (2x2 on Phone, 4 columns on Tablet)
        item {
            val kpis = listOf(
                Triple(
                    "Tasks Done",
                    "${overview.completedTasks}/${overview.totalTasks}",
                    if (overview.overdueTasks > 0) "${overview.overdueTasks} overdue" else "${overview.pendingTasks} remaining"
                ) to DayflowRoute.Tasks,
                Triple(
                    "Schedule",
                    "${overview.completedActivitiesToday}/${overview.totalActivitiesToday}",
                    "${overview.productiveHoursToday}h completed"
                ) to DayflowRoute.Schedule,
                Triple(
                    "Habits Today",
                    "${overview.completedHabitsToday}/${overview.scheduledHabitsToday}",
                    "Daily check-ins"
                ) to DayflowRoute.Habits,
                Triple(
                    "Personal Goals",
                    "${overview.avgGoalProgressPct}%",
                    "${overview.activeGoalsCount} active goals"
                ) to DayflowRoute.Goals
            )

            if (isExpandedWidth) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(spacing.sm)
                ) {
                    kpis.forEachIndexed { idx, (triple, route) ->
                        DayflowKpiTile(
                            label = triple.first,
                            value = triple.second,
                            subtitle = triple.third,
                            highlightAccent = idx == 0 || idx == 3,
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(18.dp))
                                .clickable { onNavigate(route) }
                        )
                    }
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(spacing.sm)) {
                    kpis.chunked(2).forEachIndexed { rowIdx, pair ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(spacing.sm)
                        ) {
                            pair.forEachIndexed { colIdx, (triple, route) ->
                                DayflowKpiTile(
                                    label = triple.first,
                                    value = triple.second,
                                    subtitle = triple.third,
                                    highlightAccent = (rowIdx == 0 && colIdx == 0) || (rowIdx == 1 && colIdx == 1),
                                    modifier = Modifier
                                        .weight(1f)
                                        .clip(RoundedCornerShape(18.dp))
                                        .clickable { onNavigate(route) }
                                )
                            }
                        }
                    }
                }
            }
        }

        // Weekly Productivity Summary (7-Day Bar Chart)
        item {
            WeeklyProductivityChartCard(
                points = uiState.weeklyPoints,
                modifier = Modifier.fillMaxWidth()
            )
        }

        // Upcoming Schedule + Priority Tasks (2 columns on tablet, stacked on phone)
        if (isExpandedWidth) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(spacing.md),
                    verticalAlignment = Alignment.Top
                ) {
                    DashboardScheduleCard(
                        activities = todayActivities,
                        onOpenSchedule = { onNavigate(DayflowRoute.Schedule) },
                        onToggleActivityComplete = onToggleActivityComplete,
                        modifier = Modifier.weight(1f)
                    )
                    DashboardTasksCard(
                        tasks = activeTasks,
                        overview = overview.completedTasks to overview.totalTasks,
                        overdueCount = overview.overdueTasks,
                        uiState = uiState,
                        onOpenTasks = { onNavigate(DayflowRoute.Tasks) },
                        onToggleTaskComplete = onToggleTaskComplete,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(spacing.md),
                    verticalAlignment = Alignment.Top
                ) {
                    DashboardHabitsCard(
                        habits = todayHabits,
                        uiState = uiState,
                        onOpenHabits = { onNavigate(DayflowRoute.Habits) },
                        onToggleHabitToday = onToggleHabitToday,
                        modifier = Modifier.weight(1f)
                    )
                    DashboardGoalsCard(
                        goals = activeGoals,
                        onOpenGoals = { onNavigate(DayflowRoute.Goals) },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        } else {
            item {
                DashboardScheduleCard(
                    activities = todayActivities,
                    onOpenSchedule = { onNavigate(DayflowRoute.Schedule) },
                    onToggleActivityComplete = onToggleActivityComplete,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            item {
                DashboardTasksCard(
                    tasks = activeTasks,
                    overview = overview.completedTasks to overview.totalTasks,
                    overdueCount = overview.overdueTasks,
                    uiState = uiState,
                    onOpenTasks = { onNavigate(DayflowRoute.Tasks) },
                    onToggleTaskComplete = onToggleTaskComplete,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            item {
                DashboardHabitsCard(
                    habits = todayHabits,
                    uiState = uiState,
                    onOpenHabits = { onNavigate(DayflowRoute.Habits) },
                    onToggleHabitToday = onToggleHabitToday,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            item {
                DashboardGoalsCard(
                    goals = activeGoals,
                    onOpenGoals = { onNavigate(DayflowRoute.Goals) },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item { Spacer(modifier = Modifier.height(6.dp)) }
    }
}

@Composable
private fun WeeklyProductivityChartCard(
    points: List<WeeklyProductivityPoint>,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    DayflowCard(modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = "Weekly Productivity Summary",
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.textPrimary
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = "Daily completion & schedule momentum (Mon–Sun)",
                    style = MaterialTheme.typography.bodySmall,
                    color = colors.textMuted
                )
            }
            DayflowStatusChip(label = "7 Days")
        }

        Spacer(modifier = Modifier.height(16.dp))

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(126.dp)
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                if (points.isEmpty()) return@Canvas
                val slotWidth = size.width / points.size
                val barWidth = (slotWidth * 0.44f).coerceIn(14f, 36f)
                val maxBarHeight = size.height - 8f

                // Baseline
                drawLine(
                    color = colors.borderSubtle,
                    start = Offset(0f, size.height),
                    end = Offset(size.width, size.height),
                    strokeWidth = 2f
                )

                points.forEachIndexed { idx, point ->
                    val centerX = slotWidth * idx + slotWidth / 2f
                    val left = centerX - barWidth / 2f
                    val trackHeight = maxBarHeight
                    drawRoundRect(
                        color = colors.canvas,
                        topLeft = Offset(left, size.height - trackHeight),
                        size = Size(barWidth, trackHeight),
                        cornerRadius = CornerRadius(12f, 12f)
                    )

                    val fraction = if (point.isFuture) 0.06f else (point.completionPct / 100f).coerceIn(0.08f, 1f)
                    val filledHeight = maxBarHeight * fraction
                    val topY = size.height - filledHeight

                    val barBrush = when {
                        point.isFuture -> Brush.verticalGradient(
                            listOf(
                                colors.textMuted.copy(alpha = 0.22f),
                                colors.textMuted.copy(alpha = 0.12f)
                            )
                        )
                        point.isToday -> Brush.verticalGradient(
                            listOf(colors.cyanAccent, colors.electricBlue)
                        )
                        else -> Brush.verticalGradient(
                            listOf(
                                colors.electricBlue.copy(alpha = 0.85f),
                                colors.electricBlue.copy(alpha = 0.45f)
                            )
                        )
                    }

                    drawRoundRect(
                        brush = barBrush,
                        topLeft = Offset(left, topY),
                        size = Size(barWidth, filledHeight),
                        cornerRadius = CornerRadius(12f, 12f)
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        Row(modifier = Modifier.fillMaxWidth()) {
            points.forEach { point ->
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        text = point.shortLabel,
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontWeight = if (point.isToday) FontWeight.Bold else FontWeight.Medium
                        ),
                        color = if (point.isToday) colors.cyanAccent else colors.textMuted
                    )
                    Text(
                        text = if (point.isFuture) "—" else "${point.completionPct}%",
                        style = MaterialTheme.typography.labelSmall,
                        color = if (point.isToday) colors.textPrimary else colors.textMuted.copy(alpha = 0.78f)
                    )
                }
            }
        }
    }
}

@Composable
private fun DashboardScheduleCard(
    activities: List<ScheduleActivity>,
    onOpenSchedule: () -> Unit,
    onToggleActivityComplete: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    DayflowCard(modifier = modifier) {
        DashboardSectionTitleRow(
            title = "Upcoming Schedule",
            icon = Icons.Rounded.CalendarMonth,
            actionLabel = "Schedule",
            onAction = onOpenSchedule
        )
        Spacer(modifier = Modifier.height(12.dp))

        if (activities.isEmpty()) {
            Text(
                text = "No activities scheduled for today. Tap Schedule to plan your time blocks.",
                style = MaterialTheme.typography.bodyMedium,
                color = colors.textMuted
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                activities.take(5).forEach { activity ->
                    val catColor = CategoryVisuals.activityColor(activity.category)
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(colors.canvas)
                            .border(1.dp, colors.borderSubtle, RoundedCornerShape(14.dp))
                            .padding(horizontal = 12.dp, vertical = 10.dp)
                    ) {
                        DayflowCheckCircle(
                            checked = activity.completed,
                            onToggle = { onToggleActivityComplete(activity.id) },
                            accentColor = catColor
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = activity.title,
                                style = MaterialTheme.typography.titleSmall.copy(
                                    textDecoration = if (activity.completed) TextDecoration.LineThrough else TextDecoration.None
                                ),
                                color = if (activity.completed) colors.textMuted else colors.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Schedule,
                                    contentDescription = null,
                                    tint = colors.textMuted,
                                    modifier = Modifier.size(13.dp)
                                )
                                Text(
                                    text = "${LocalFoundationRepository.formatMinutes(activity.startMinutes)} – ${LocalFoundationRepository.formatMinutes(activity.endMinutes)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textMuted
                                )
                            }
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                        DayflowStatusChip(
                            label = activity.category.label,
                            accentColor = catColor
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun DashboardTasksCard(
    tasks: List<TaskItem>,
    overview: Pair<Int, Int>,
    overdueCount: Int,
    uiState: DayflowUiState,
    onOpenTasks: () -> Unit,
    onToggleTaskComplete: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    DayflowCard(modifier = modifier) {
        DashboardSectionTitleRow(
            title = "Task Summary (${overview.first}/${overview.second})",
            icon = Icons.Rounded.TaskAlt,
            actionLabel = "All Tasks",
            onAction = onOpenTasks
        )
        if (overdueCount > 0) {
            Spacer(modifier = Modifier.height(6.dp))
            DayflowStatusChip(
                label = "$overdueCount task overdue",
                accentColor = DayflowPalette.DangerRose
            )
        }
        Spacer(modifier = Modifier.height(12.dp))

        if (tasks.isEmpty()) {
            Text(
                text = "All active tasks are complete. Add new tasks when ready.",
                style = MaterialTheme.typography.bodyMedium,
                color = colors.textMuted
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                tasks.forEach { task ->
                    val priorityColor = CategoryVisuals.taskPriorityColor(task.priority)
                    val overdue = LocalFoundationRepository.isTaskOverdue(task, uiState.today)
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(colors.canvas)
                            .border(1.dp, colors.borderSubtle, RoundedCornerShape(14.dp))
                            .padding(horizontal = 12.dp, vertical = 10.dp)
                    ) {
                        DayflowCheckCircle(
                            checked = task.completed,
                            onToggle = { onToggleTaskComplete(task.id) },
                            accentColor = priorityColor
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = task.title,
                                style = MaterialTheme.typography.titleSmall,
                                color = colors.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            val dateStr = task.dueDate.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))
                            Text(
                                text = "$dateStr · ${task.category.label}" + if (overdue) " · Overdue" else "",
                                style = MaterialTheme.typography.bodySmall,
                                color = if (overdue) DayflowPalette.DangerRose else colors.textMuted,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                        DayflowStatusChip(
                            label = task.priority.label,
                            accentColor = priorityColor
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun DashboardHabitsCard(
    habits: List<HabitItem>,
    uiState: DayflowUiState,
    onOpenHabits: () -> Unit,
    onToggleHabitToday: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    DayflowCard(modifier = modifier) {
        DashboardSectionTitleRow(
            title = "Habit Progress",
            icon = Icons.Rounded.AutoAwesome,
            actionLabel = "Habits",
            onAction = onOpenHabits
        )
        Spacer(modifier = Modifier.height(12.dp))

        if (habits.isEmpty()) {
            Text(
                text = "No habits configured yet.",
                style = MaterialTheme.typography.bodyMedium,
                color = colors.textMuted
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                habits.forEach { habit ->
                    val stats = LocalFoundationRepository.computeHabitStats(habit, uiState.today)
                    val habitColor = CategoryVisuals.habitColor(habit.category)
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(colors.canvas)
                            .border(1.dp, colors.borderSubtle, RoundedCornerShape(14.dp))
                            .padding(horizontal = 12.dp, vertical = 10.dp)
                    ) {
                        DayflowCheckCircle(
                            checked = stats.completedToday,
                            onToggle = { onToggleHabitToday(habit.id) },
                            accentColor = habitColor
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = habit.name,
                                style = MaterialTheme.typography.titleSmall,
                                color = colors.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "${stats.completionRatePct}% consistency · ${habit.frequency.label}",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textMuted
                            )
                        }
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.LocalFireDepartment,
                                contentDescription = null,
                                tint = DayflowPalette.WarningAmber,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                text = "${stats.currentStreak}d",
                                style = MaterialTheme.typography.labelLarge,
                                color = colors.textPrimary
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun DashboardGoalsCard(
    goals: List<PersonalGoal>,
    onOpenGoals: () -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    DayflowCard(modifier = modifier) {
        DashboardSectionTitleRow(
            title = "Goal Progress",
            icon = Icons.Rounded.TrackChanges,
            actionLabel = "Goals",
            onAction = onOpenGoals
        )
        Spacer(modifier = Modifier.height(12.dp))

        if (goals.isEmpty()) {
            Text(
                text = "Create your first personal goal and attach milestones.",
                style = MaterialTheme.typography.bodyMedium,
                color = colors.textMuted
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                goals.forEach { goal ->
                    val goalColor = CategoryVisuals.goalColor(goal.category)
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(colors.canvas)
                            .border(1.dp, colors.borderSubtle, RoundedCornerShape(14.dp))
                            .padding(12.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .size(32.dp)
                                    .clip(CircleShape)
                                    .background(goalColor.copy(alpha = 0.16f))
                            ) {
                                Icon(
                                    imageVector = CategoryVisuals.goalIcon(goal.category),
                                    contentDescription = null,
                                    tint = goalColor,
                                    modifier = Modifier.size(17.dp)
                                )
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = goal.title,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = colors.textPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "Target ${goal.targetDate.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textMuted
                                )
                            }
                            Text(
                                text = "${goal.progressPct}%",
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                                color = goalColor
                            )
                        }
                        Spacer(modifier = Modifier.height(10.dp))
                        DayflowProgressBar(
                            progressFraction = goal.progressPct / 100f,
                            heightDp = 7,
                            accentColor = goalColor
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun DashboardSectionTitleRow(
    title: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    actionLabel: String,
    onAction: () -> Unit
) {
    val colors = DayflowTheme.colors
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
                imageVector = icon,
                contentDescription = null,
                tint = colors.cyanAccent,
                modifier = Modifier.size(19.dp)
            )
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = colors.textPrimary
            )
        }
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier
                .clip(RoundedCornerShape(8.dp))
                .clickable(onClick = onAction)
                .padding(horizontal = 6.dp, vertical = 4.dp)
        ) {
            Text(
                text = actionLabel,
                style = MaterialTheme.typography.labelMedium,
                color = colors.cyanAccent
            )
            Spacer(modifier = Modifier.width(3.dp))
            Icon(
                imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                contentDescription = null,
                tint = colors.cyanAccent,
                modifier = Modifier.size(14.dp)
            )
        }
    }
}
