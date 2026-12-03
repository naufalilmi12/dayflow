package com.dayflow.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Clear
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.GoalCategory
import com.dayflow.app.data.model.GoalPriority
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.model.PersonalGoal
import com.dayflow.app.ui.components.CategoryVisuals
import com.dayflow.app.ui.components.DayflowCard
import com.dayflow.app.ui.components.DayflowCheckCircle
import com.dayflow.app.ui.components.DayflowConfirmDialog
import com.dayflow.app.ui.components.DayflowKpiTile
import com.dayflow.app.ui.components.DayflowPrimaryButton
import com.dayflow.app.ui.components.DayflowProgressBar
import com.dayflow.app.ui.components.DayflowSecondaryButton
import com.dayflow.app.ui.components.DayflowSectionHeader
import com.dayflow.app.ui.components.DayflowSelectableChip
import com.dayflow.app.ui.components.DayflowStatusChip
import com.dayflow.app.ui.components.DayflowTextField
import com.dayflow.app.ui.theme.DayflowPalette
import com.dayflow.app.ui.theme.DayflowTheme
import com.dayflow.app.ui.viewmodel.DayflowUiState
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun GoalsScreen(
    uiState: DayflowUiState,
    isExpandedWidth: Boolean,
    onSaveGoal: (
        existingId: String?,
        title: String,
        description: String,
        category: GoalCategory,
        startDate: LocalDate,
        targetDate: LocalDate,
        priority: GoalPriority,
        status: GoalStatus,
        notes: String
    ) -> Unit,
    onUpdateGoalStatus: (String, GoalStatus) -> Unit,
    onDeleteGoal: (String) -> Unit,
    onAddMilestone: (String, String) -> Unit,
    onToggleMilestone: (String, String) -> Unit,
    onDeleteMilestone: (String, String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    val spacing = DayflowTheme.spacing

    var searchQuery by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf<GoalStatus?>(null) }

    var detailGoalId by remember { mutableStateOf<String?>(null) }
    var showFormSheet by remember { mutableStateOf(false) }
    var editingGoal by remember { mutableStateOf<PersonalGoal?>(null) }
    var deleteCandidate by remember { mutableStateOf<PersonalGoal?>(null) }

    val detailGoal = uiState.goals.find { it.id == detailGoalId }

    val filteredGoals = uiState.goals.filter { goal ->
        val q = searchQuery.trim()
        val matchesQuery = q.isEmpty() ||
            goal.title.contains(q, ignoreCase = true) ||
            goal.description.contains(q, ignoreCase = true)
        val matchesStatus = statusFilter == null || goal.status == statusFilter
        matchesQuery && matchesStatus
    }

    val completedGoalsCount = uiState.goals.count { it.status == GoalStatus.COMPLETED }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            horizontal = if (isExpandedWidth) 24.dp else 16.dp,
            vertical = 18.dp
        ),
        verticalArrangement = Arrangement.spacedBy(spacing.md)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                DayflowSectionHeader(
                    title = "Personal Goals",
                    subtitle = "${uiState.dailyOverview.activeGoalsCount} active · ${uiState.dailyOverview.avgGoalProgressPct}% avg progress",
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(10.dp))
                DayflowPrimaryButton(
                    text = "New Goal",
                    icon = Icons.Rounded.Add,
                    onClick = {
                        editingGoal = null
                        showFormSheet = true
                    }
                )
            }
        }

        // KPI Row
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(spacing.sm)
            ) {
                DayflowKpiTile(
                    label = "Active",
                    value = uiState.dailyOverview.activeGoalsCount.toString(),
                    subtitle = "In motion",
                    highlightAccent = true,
                    modifier = Modifier.weight(1f)
                )
                DayflowKpiTile(
                    label = "Completed",
                    value = completedGoalsCount.toString(),
                    subtitle = "Achieved",
                    highlightAccent = false,
                    modifier = Modifier.weight(1f)
                )
                DayflowKpiTile(
                    label = "Avg Progress",
                    value = "${uiState.dailyOverview.avgGoalProgressPct}%",
                    subtitle = "Milestone pace",
                    highlightAccent = false,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // Search Bar
        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = {
                    Text(
                        text = "Search goals...",
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textMuted.copy(alpha = 0.7f)
                    )
                },
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Rounded.Search,
                        contentDescription = null,
                        tint = colors.textMuted
                    )
                },
                trailingIcon = if (searchQuery.isNotEmpty()) {
                    {
                        IconButton(onClick = { searchQuery = "" }) {
                            Icon(
                                imageVector = Icons.Rounded.Clear,
                                contentDescription = "Clear search",
                                tint = colors.textMuted
                            )
                        }
                    }
                } else null,
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = colors.surfaceCard,
                    unfocusedContainerColor = colors.surfaceCard,
                    focusedBorderColor = colors.cyanAccent,
                    unfocusedBorderColor = colors.borderSubtle,
                    focusedTextColor = colors.textPrimary,
                    unfocusedTextColor = colors.textPrimary
                ),
                modifier = Modifier.fillMaxWidth()
            )
        }

        // Status Filter Row
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    DayflowSelectableChip(
                        label = "All",
                        selected = statusFilter == null,
                        onClick = { statusFilter = null }
                    )
                }
                items(GoalStatus.entries) { st ->
                    DayflowSelectableChip(
                        label = st.label,
                        selected = statusFilter == st,
                        onClick = { statusFilter = if (statusFilter == st) null else st },
                        accentColor = CategoryVisuals.goalStatusColor(st)
                    )
                }
            }
        }

        // Goal Cards
        if (filteredGoals.isEmpty()) {
            item {
                DayflowCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "No goals match this filter",
                        style = MaterialTheme.typography.titleSmall,
                        color = colors.textPrimary
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Tap + New Goal to define a clear target and milestone checklist.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textMuted
                    )
                }
            }
        } else {
            items(filteredGoals, key = { it.id }) { goal ->
                val catColor = CategoryVisuals.goalColor(goal.category)
                val statusColor = CategoryVisuals.goalStatusColor(goal.status)
                val prioColor = CategoryVisuals.goalPriorityColor(goal.priority)
                val daysLeft = ChronoUnit.DAYS.between(uiState.today, goal.targetDate)
                val deadlineLabel = when {
                    goal.status == GoalStatus.COMPLETED -> "Completed"
                    daysLeft < 0 -> "${-daysLeft}d past target"
                    daysLeft == 0L -> "Target today"
                    else -> "${daysLeft}d remaining"
                }

                DayflowCard(
                    onClick = { detailGoalId = goal.id },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .size(40.dp)
                                .clip(CircleShape)
                                .background(catColor.copy(alpha = 0.16f))
                        ) {
                            Icon(
                                imageVector = CategoryVisuals.goalIcon(goal.category),
                                contentDescription = null,
                                tint = catColor,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = goal.title,
                                style = MaterialTheme.typography.titleMedium,
                                color = colors.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "${goal.category.label} · Target ${goal.targetDate.format(DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.ENGLISH))}",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textMuted,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Text(
                            text = "${goal.progressPct}%",
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                            color = catColor
                        )
                    }

                    if (goal.description.isNotBlank()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = goal.description,
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textMuted,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    Spacer(modifier = Modifier.height(10.dp))
                    DayflowProgressBar(
                        progressFraction = goal.progressPct / 100f,
                        heightDp = 8,
                        accentColor = catColor
                    )

                    Spacer(modifier = Modifier.height(10.dp))
                    FlowRow(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            DayflowStatusChip(label = goal.status.label, accentColor = statusColor)
                            DayflowStatusChip(label = goal.priority.label, accentColor = prioColor)
                        }
                        Text(
                            text = "${goal.milestones.count { it.completed }}/${goal.milestones.size} steps · $deadlineLabel",
                            style = MaterialTheme.typography.labelSmall,
                            color = if (daysLeft < 0 && goal.status != GoalStatus.COMPLETED) DayflowPalette.DangerRose else colors.textMuted,
                            modifier = Modifier.align(Alignment.CenterVertically)
                        )
                    }
                }
            }
        }

        item { Spacer(modifier = Modifier.height(6.dp)) }
    }

    // Goal Detail & Milestones Sheet
    if (detailGoal != null) {
        var newMilestoneTitle by remember(detailGoal.id) { mutableStateOf("") }
        val catColor = CategoryVisuals.goalColor(detailGoal.category)

        ModalBottomSheet(
            onDismissRequest = { detailGoalId = null },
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
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(catColor.copy(alpha = 0.16f))
                    ) {
                        Icon(
                            imageVector = CategoryVisuals.goalIcon(detailGoal.category),
                            contentDescription = null,
                            tint = catColor,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = detailGoal.title,
                            style = MaterialTheme.typography.titleLarge,
                            color = colors.textPrimary
                        )
                        Text(
                            text = "${detailGoal.startDate.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))} → ${detailGoal.targetDate.format(DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.ENGLISH))}",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textMuted
                        )
                    }
                    Text(
                        text = "${detailGoal.progressPct}%",
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                        color = catColor
                    )
                }

                DayflowProgressBar(
                    progressFraction = detailGoal.progressPct / 100f,
                    heightDp = 8,
                    accentColor = catColor
                )

                if (detailGoal.description.isNotBlank()) {
                    Text(
                        text = detailGoal.description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textSecondary
                    )
                }

                Text("Goal Status", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(GoalStatus.entries) { st ->
                        DayflowSelectableChip(
                            label = st.label,
                            selected = detailGoal.status == st,
                            onClick = { onUpdateGoalStatus(detailGoal.id, st) },
                            accentColor = CategoryVisuals.goalStatusColor(st)
                        )
                    }
                }

                HorizontalDivider(color = colors.borderSubtle)

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Flag,
                        contentDescription = null,
                        tint = colors.cyanAccent,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = "Milestones & Action Steps (${detailGoal.milestones.count { it.completed }}/${detailGoal.milestones.size})",
                        style = MaterialTheme.typography.titleSmall,
                        color = colors.textPrimary
                    )
                }

                if (detailGoal.milestones.isEmpty()) {
                    Text(
                        text = "No milestones added yet. Add steps below to track automatic progress.",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textMuted
                    )
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        detailGoal.milestones.forEach { ms ->
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(colors.canvas)
                                    .border(1.dp, colors.borderSubtle, RoundedCornerShape(12.dp))
                                    .padding(horizontal = 10.dp, vertical = 8.dp)
                            ) {
                                DayflowCheckCircle(
                                    checked = ms.completed,
                                    onToggle = { onToggleMilestone(detailGoal.id, ms.id) },
                                    accentColor = catColor
                                )
                                Spacer(modifier = Modifier.width(10.dp))
                                Text(
                                    text = ms.title,
                                    style = MaterialTheme.typography.bodyMedium.copy(
                                        textDecoration = if (ms.completed) TextDecoration.LineThrough else TextDecoration.None
                                    ),
                                    color = if (ms.completed) colors.textMuted else colors.textPrimary,
                                    modifier = Modifier.weight(1f)
                                )
                                IconButton(
                                    onClick = { onDeleteMilestone(detailGoal.id, ms.id) },
                                    modifier = Modifier.size(30.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.DeleteOutline,
                                        contentDescription = "Delete milestone",
                                        tint = colors.textMuted,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                            }
                        }
                    }
                }

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    OutlinedTextField(
                        value = newMilestoneTitle,
                        onValueChange = { newMilestoneTitle = it },
                        placeholder = {
                            Text(
                                text = "Add milestone step...",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textMuted.copy(alpha = 0.7f)
                            )
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = colors.canvas,
                            unfocusedContainerColor = colors.canvas,
                            focusedBorderColor = colors.cyanAccent,
                            unfocusedBorderColor = colors.borderSubtle,
                            focusedTextColor = colors.textPrimary,
                            unfocusedTextColor = colors.textPrimary
                        ),
                        modifier = Modifier.weight(1f)
                    )
                    DayflowPrimaryButton(
                        text = "Add",
                        onClick = {
                            if (newMilestoneTitle.trim().isNotEmpty()) {
                                onAddMilestone(detailGoal.id, newMilestoneTitle)
                                newMilestoneTitle = ""
                            }
                        }
                    )
                }

                if (detailGoal.notes.isNotBlank()) {
                    DayflowCard(containerColor = colors.canvas) {
                        Text("Notes", style = MaterialTheme.typography.labelLarge, color = colors.cyanAccent)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(detailGoal.notes, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                    }
                }

                HorizontalDivider(color = colors.borderSubtle)

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    DayflowSecondaryButton(
                        text = "Edit Goal",
                        icon = Icons.Rounded.Edit,
                        onClick = {
                            editingGoal = detailGoal
                            detailGoalId = null
                            showFormSheet = true
                        },
                        modifier = Modifier.weight(1f)
                    )
                    DayflowSecondaryButton(
                        text = "Delete",
                        icon = Icons.Rounded.DeleteOutline,
                        onClick = {
                            deleteCandidate = detailGoal
                            detailGoalId = null
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(modifier = Modifier.height(6.dp))
            }
        }
    }

    if (showFormSheet) {
        GoalFormSheet(
            initial = editingGoal,
            today = uiState.today,
            onDismiss = { showFormSheet = false },
            onSave = { title, desc, cat, startDate, targetDate, prio, status, notes ->
                onSaveGoal(editingGoal?.id, title, desc, cat, startDate, targetDate, prio, status, notes)
                showFormSheet = false
            }
        )
    }

    deleteCandidate?.let { target ->
        DayflowConfirmDialog(
            title = "Delete Goal",
            message = "Delete \"${target.title}\" and its milestones?",
            confirmLabel = "Delete",
            onConfirm = {
                onDeleteGoal(target.id)
                deleteCandidate = null
            },
            onDismiss = { deleteCandidate = null }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun GoalFormSheet(
    initial: PersonalGoal?,
    today: LocalDate,
    onDismiss: () -> Unit,
    onSave: (
        title: String,
        description: String,
        category: GoalCategory,
        startDate: LocalDate,
        targetDate: LocalDate,
        priority: GoalPriority,
        status: GoalStatus,
        notes: String
    ) -> Unit
) {
    val colors = DayflowTheme.colors
    var title by remember { mutableStateOf(initial?.title ?: "") }
    var description by remember { mutableStateOf(initial?.description ?: "") }
    var category by remember { mutableStateOf(initial?.category ?: GoalCategory.PERSONAL_DEVELOPMENT) }
    var startDate by remember { mutableStateOf(initial?.startDate ?: today) }
    var targetDate by remember { mutableStateOf(initial?.targetDate ?: today.plusDays(30)) }
    var priority by remember { mutableStateOf(initial?.priority ?: GoalPriority.Medium) }
    var status by remember { mutableStateOf(initial?.status ?: GoalStatus.IN_PROGRESS) }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    var titleError by remember { mutableStateOf<String?>(null) }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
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
                text = if (initial == null) "New Personal Goal" else "Edit Goal",
                style = MaterialTheme.typography.headlineSmall,
                color = colors.textPrimary
            )

            DayflowTextField(
                value = title,
                onValueChange = {
                    title = it
                    titleError = null
                },
                label = "Goal title",
                placeholder = "Ship DAYFLOW Android release",
                errorText = titleError
            )

            DayflowTextField(
                value = description,
                onValueChange = { description = it },
                label = "Description",
                placeholder = "Define clear outcome & success criteria",
                singleLine = false,
                minLines = 2
            )

            Text("Category", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(GoalCategory.entries) { cat ->
                    DayflowSelectableChip(
                        label = cat.label,
                        selected = category == cat,
                        onClick = { category = cat },
                        accentColor = CategoryVisuals.goalColor(cat)
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Start date", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    DayflowSelectableChip(
                        label = "-7d",
                        selected = false,
                        onClick = { startDate = startDate.minusDays(7) }
                    )
                    Text(
                        text = startDate.format(DateTimeFormatter.ofPattern("MMM d, yy", Locale.ENGLISH)),
                        style = MaterialTheme.typography.labelLarge,
                        color = colors.cyanAccent
                    )
                    DayflowSelectableChip(
                        label = "+7d",
                        selected = false,
                        onClick = {
                            startDate = startDate.plusDays(7)
                            if (targetDate.isBefore(startDate)) targetDate = startDate
                        }
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Target date", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    DayflowSelectableChip(
                        label = "-7d",
                        selected = false,
                        onClick = {
                            val candidate = targetDate.minusDays(7)
                            targetDate = if (candidate.isBefore(startDate)) startDate else candidate
                        }
                    )
                    Text(
                        text = targetDate.format(DateTimeFormatter.ofPattern("MMM d, yy", Locale.ENGLISH)),
                        style = MaterialTheme.typography.labelLarge,
                        color = colors.cyanAccent
                    )
                    DayflowSelectableChip(
                        label = "+7d",
                        selected = false,
                        onClick = { targetDate = targetDate.plusDays(7) }
                    )
                }
            }

            Text("Priority", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                GoalPriority.entries.forEach { prio ->
                    DayflowSelectableChip(
                        label = prio.label,
                        selected = priority == prio,
                        onClick = { priority = prio },
                        accentColor = CategoryVisuals.goalPriorityColor(prio),
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            Text("Status", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(GoalStatus.entries) { st ->
                    DayflowSelectableChip(
                        label = st.label,
                        selected = status == st,
                        onClick = { status = st },
                        accentColor = CategoryVisuals.goalStatusColor(st)
                    )
                }
            }

            DayflowTextField(
                value = notes,
                onValueChange = { notes = it },
                label = "Additional notes",
                placeholder = "Key reminders or motivation",
                singleLine = false,
                minLines = 2
            )

            Spacer(modifier = Modifier.height(4.dp))
            DayflowPrimaryButton(
                text = if (initial == null) "Save Goal" else "Update Goal",
                onClick = {
                    if (title.trim().isEmpty()) {
                        titleError = "Goal title is required."
                    } else {
                        onSave(title, description, category, startDate, targetDate, priority, status, notes)
                    }
                },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(8.dp))
        }
    }
}
