package com.dayflow.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Checklist
import androidx.compose.material.icons.rounded.Clear
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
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
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.TaskCategory
import com.dayflow.app.data.model.TaskItem
import com.dayflow.app.data.model.TaskPriority
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.data.repository.LocalFoundationRepository
import com.dayflow.app.ui.components.CategoryVisuals
import com.dayflow.app.ui.components.DayflowCard
import com.dayflow.app.ui.components.DayflowCheckCircle
import com.dayflow.app.ui.components.DayflowConfirmDialog
import com.dayflow.app.ui.components.DayflowKpiTile
import com.dayflow.app.ui.components.DayflowPrimaryButton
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
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun TasksScreen(
    uiState: DayflowUiState,
    isExpandedWidth: Boolean,
    onSaveTask: (
        existingId: String?,
        title: String,
        description: String,
        dueDate: LocalDate,
        dueTimeMinutes: Int,
        priority: TaskPriority,
        category: TaskCategory,
        status: TaskStatus
    ) -> Unit,
    onToggleTaskComplete: (String) -> Unit,
    onUpdateTaskStatus: (String, TaskStatus) -> Unit,
    onDeleteTask: (String) -> Unit,
    onAddSubtask: (String, String) -> Unit,
    onToggleSubtask: (String, String) -> Unit,
    onDeleteSubtask: (String, String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    val spacing = DayflowTheme.spacing

    var searchQuery by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf<TaskStatus?>(null) }
    var categoryFilter by remember { mutableStateOf<TaskCategory?>(null) }
    var priorityFilter by remember { mutableStateOf<TaskPriority?>(null) }

    var detailTaskId by remember { mutableStateOf<String?>(null) }
    var showFormSheet by remember { mutableStateOf(false) }
    var editingTask by remember { mutableStateOf<TaskItem?>(null) }
    var deleteCandidate by remember { mutableStateOf<TaskItem?>(null) }

    val detailTask = uiState.tasks.find { it.id == detailTaskId }

    val filteredTasks = uiState.tasks
        .filter { task ->
            val q = searchQuery.trim()
            val matchesQuery = q.isEmpty() ||
                task.title.contains(q, ignoreCase = true) ||
                task.description.contains(q, ignoreCase = true)
            val matchesStatus = statusFilter == null || task.status == statusFilter
            val matchesCat = categoryFilter == null || task.category == categoryFilter
            val matchesPrio = priorityFilter == null || task.priority == priorityFilter
            matchesQuery && matchesStatus && matchesCat && matchesPrio
        }
        .sortedWith(compareBy<TaskItem> { it.completed }.thenByDescending { it.priority.weight }.thenBy { it.dueDate })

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
                    title = "Task Manager",
                    subtitle = "${uiState.dailyOverview.completedTasks} of ${uiState.dailyOverview.totalTasks} tasks completed",
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(10.dp))
                DayflowPrimaryButton(
                    text = "New Task",
                    icon = Icons.Rounded.Add,
                    onClick = {
                        editingTask = null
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
                    value = uiState.dailyOverview.pendingTasks.toString(),
                    subtitle = "Open items",
                    highlightAccent = true,
                    modifier = Modifier.weight(1f)
                )
                DayflowKpiTile(
                    label = "Completed",
                    value = uiState.dailyOverview.completedTasks.toString(),
                    subtitle = "Done",
                    highlightAccent = false,
                    modifier = Modifier.weight(1f)
                )
                DayflowKpiTile(
                    label = "Overdue",
                    value = uiState.dailyOverview.overdueTasks.toString(),
                    subtitle = "Needs focus",
                    highlightAccent = uiState.dailyOverview.overdueTasks > 0,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // Search Field
        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = {
                    Text(
                        text = "Search tasks by title or notes...",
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

        // Status & Priority Filters
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    item {
                        DayflowSelectableChip(
                            label = "All Status",
                            selected = statusFilter == null,
                            onClick = { statusFilter = null }
                        )
                    }
                    items(TaskStatus.entries) { status ->
                        DayflowSelectableChip(
                            label = status.label,
                            selected = statusFilter == status,
                            onClick = { statusFilter = if (statusFilter == status) null else status },
                            accentColor = CategoryVisuals.taskStatusColor(status)
                        )
                    }
                }
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    item {
                        DayflowSelectableChip(
                            label = "All Categories",
                            selected = categoryFilter == null,
                            onClick = { categoryFilter = null }
                        )
                    }
                    items(TaskCategory.entries) { cat ->
                        DayflowSelectableChip(
                            label = cat.label,
                            selected = categoryFilter == cat,
                            onClick = { categoryFilter = if (categoryFilter == cat) null else cat },
                            accentColor = CategoryVisuals.taskColor(cat)
                        )
                    }
                    items(TaskPriority.entries) { prio ->
                        DayflowSelectableChip(
                            label = "P: ${prio.label}",
                            selected = priorityFilter == prio,
                            onClick = { priorityFilter = if (priorityFilter == prio) null else prio },
                            accentColor = CategoryVisuals.taskPriorityColor(prio)
                        )
                    }
                }
            }
        }

        // Task List
        if (filteredTasks.isEmpty()) {
            item {
                DayflowCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "No matching tasks",
                        style = MaterialTheme.typography.titleSmall,
                        color = colors.textPrimary
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Try adjusting your search or filter chips, or create a new task.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textMuted
                    )
                }
            }
        } else {
            items(filteredTasks, key = { it.id }) { task ->
                val prioColor = CategoryVisuals.taskPriorityColor(task.priority)
                val catColor = CategoryVisuals.taskColor(task.category)
                val statusColor = CategoryVisuals.taskStatusColor(task.status)
                val overdue = LocalFoundationRepository.isTaskOverdue(task, uiState.today)
                val doneSub = task.subtasks.count { it.completed }

                DayflowCard(
                    onClick = { detailTaskId = task.id },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.Top,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        DayflowCheckCircle(
                            checked = task.completed,
                            onToggle = { onToggleTaskComplete(task.id) },
                            accentColor = prioColor,
                            modifier = Modifier.padding(top = 2.dp)
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = task.title,
                                style = MaterialTheme.typography.titleSmall.copy(
                                    textDecoration = if (task.completed) TextDecoration.LineThrough else TextDecoration.None
                                ),
                                color = if (task.completed) colors.textMuted else colors.textPrimary,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (task.description.isNotBlank()) {
                                Spacer(modifier = Modifier.height(3.dp))
                                Text(
                                    text = task.description,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textMuted,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Text(
                                    text = "Due ${task.dueDate.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))} · ${LocalFoundationRepository.formatMinutes(task.dueTimeMinutes)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = if (overdue) DayflowPalette.DangerRose else colors.textSecondary
                                )
                                if (task.subtasks.isNotEmpty()) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Rounded.Checklist,
                                            contentDescription = null,
                                            tint = colors.cyanAccent,
                                            modifier = Modifier.size(14.dp)
                                        )
                                        Text(
                                            text = "$doneSub/${task.subtasks.size}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = colors.cyanAccent
                                        )
                                    }
                                }
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                DayflowStatusChip(label = task.priority.label, accentColor = prioColor)
                                DayflowStatusChip(label = task.status.label, accentColor = statusColor)
                                DayflowStatusChip(label = task.category.label, accentColor = catColor)
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(modifier = Modifier.height(6.dp)) }
    }

    // Task Detail & Subtasks Sheet
    if (detailTask != null) {
        var newSubtaskTitle by remember(detailTask.id) { mutableStateOf("") }
        ModalBottomSheet(
            onDismissRequest = { detailTaskId = null },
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
                    text = detailTask.title,
                    style = MaterialTheme.typography.titleLarge,
                    color = colors.textPrimary
                )
                if (detailTask.description.isNotBlank()) {
                    Text(
                        text = detailTask.description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textSecondary
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    DayflowStatusChip(
                        label = detailTask.priority.label,
                        accentColor = CategoryVisuals.taskPriorityColor(detailTask.priority)
                    )
                    DayflowStatusChip(
                        label = detailTask.category.label,
                        accentColor = CategoryVisuals.taskColor(detailTask.category)
                    )
                }

                Text("Status", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    TaskStatus.entries.forEach { st ->
                        DayflowSelectableChip(
                            label = st.label,
                            selected = detailTask.status == st,
                            onClick = { onUpdateTaskStatus(detailTask.id, st) },
                            accentColor = CategoryVisuals.taskStatusColor(st),
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                HorizontalDivider(color = colors.borderSubtle)

                Text(
                    text = "Subtasks (${detailTask.subtasks.count { it.completed }}/${detailTask.subtasks.size})",
                    style = MaterialTheme.typography.titleSmall,
                    color = colors.textPrimary
                )

                if (detailTask.subtasks.isEmpty()) {
                    Text(
                        text = "No subtasks yet. Break this task into smaller steps below.",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textMuted
                    )
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        detailTask.subtasks.forEach { sub ->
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
                                    checked = sub.completed,
                                    onToggle = { onToggleSubtask(detailTask.id, sub.id) }
                                )
                                Spacer(modifier = Modifier.width(10.dp))
                                Text(
                                    text = sub.title,
                                    style = MaterialTheme.typography.bodyMedium.copy(
                                        textDecoration = if (sub.completed) TextDecoration.LineThrough else TextDecoration.None
                                    ),
                                    color = if (sub.completed) colors.textMuted else colors.textPrimary,
                                    modifier = Modifier.weight(1f)
                                )
                                IconButton(
                                    onClick = { onDeleteSubtask(detailTask.id, sub.id) },
                                    modifier = Modifier.size(30.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.DeleteOutline,
                                        contentDescription = "Remove subtask",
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
                        value = newSubtaskTitle,
                        onValueChange = { newSubtaskTitle = it },
                        placeholder = {
                            Text(
                                text = "Add a subtask...",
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
                            if (newSubtaskTitle.trim().isNotEmpty()) {
                                onAddSubtask(detailTask.id, newSubtaskTitle)
                                newSubtaskTitle = ""
                            }
                        }
                    )
                }

                HorizontalDivider(color = colors.borderSubtle)

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    DayflowSecondaryButton(
                        text = "Edit Task",
                        icon = Icons.Rounded.Edit,
                        onClick = {
                            editingTask = detailTask
                            detailTaskId = null
                            showFormSheet = true
                        },
                        modifier = Modifier.weight(1f)
                    )
                    DayflowSecondaryButton(
                        text = "Delete",
                        icon = Icons.Rounded.DeleteOutline,
                        onClick = {
                            deleteCandidate = detailTask
                            detailTaskId = null
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(modifier = Modifier.height(6.dp))
            }
        }
    }

    // Create / Edit Form Sheet
    if (showFormSheet) {
        TaskFormSheet(
            initial = editingTask,
            today = uiState.today,
            onDismiss = { showFormSheet = false },
            onSave = { title, desc, dueDate, dueMin, prio, cat, status ->
                onSaveTask(editingTask?.id, title, desc, dueDate, dueMin, prio, cat, status)
                showFormSheet = false
            }
        )
    }

    deleteCandidate?.let { target ->
        DayflowConfirmDialog(
            title = "Delete Task",
            message = "Delete \"${target.title}\" and all of its subtasks?",
            confirmLabel = "Delete",
            onConfirm = {
                onDeleteTask(target.id)
                deleteCandidate = null
            },
            onDismiss = { deleteCandidate = null }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TaskFormSheet(
    initial: TaskItem?,
    today: LocalDate,
    onDismiss: () -> Unit,
    onSave: (
        title: String,
        description: String,
        dueDate: LocalDate,
        dueTimeMinutes: Int,
        priority: TaskPriority,
        category: TaskCategory,
        status: TaskStatus
    ) -> Unit
) {
    val colors = DayflowTheme.colors
    var title by remember { mutableStateOf(initial?.title ?: "") }
    var description by remember { mutableStateOf(initial?.description ?: "") }
    var dueDate by remember { mutableStateOf(initial?.dueDate ?: today) }
    var dueTimeMinutes by remember { mutableIntStateOf(initial?.dueTimeMinutes ?: 17 * 60) }
    var priority by remember { mutableStateOf(initial?.priority ?: TaskPriority.Medium) }
    var category by remember { mutableStateOf(initial?.category ?: TaskCategory.Work) }
    var status by remember { mutableStateOf(initial?.status ?: TaskStatus.TODO) }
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
                text = if (initial == null) "New Task" else "Edit Task",
                style = MaterialTheme.typography.headlineSmall,
                color = colors.textPrimary
            )

            DayflowTextField(
                value = title,
                onValueChange = {
                    title = it
                    titleError = null
                },
                label = "Task title",
                placeholder = "Finish Compose module",
                errorText = titleError
            )

            DayflowTextField(
                value = description,
                onValueChange = { description = it },
                label = "Description",
                placeholder = "Optional details or acceptance criteria",
                singleLine = false,
                minLines = 2
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Due date", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    DayflowSelectableChip(label = "-1d", selected = false, onClick = { dueDate = dueDate.minusDays(1) })
                    Text(
                        text = dueDate.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH)),
                        style = MaterialTheme.typography.labelLarge,
                        color = colors.cyanAccent
                    )
                    DayflowSelectableChip(label = "+1d", selected = false, onClick = { dueDate = dueDate.plusDays(1) })
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Due time", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    DayflowSelectableChip(
                        label = "-1h",
                        selected = false,
                        onClick = { dueTimeMinutes = (dueTimeMinutes - 60).coerceAtLeast(0) }
                    )
                    Text(
                        text = LocalFoundationRepository.formatMinutes(dueTimeMinutes),
                        style = MaterialTheme.typography.labelLarge,
                        color = colors.cyanAccent
                    )
                    DayflowSelectableChip(
                        label = "+1h",
                        selected = false,
                        onClick = { dueTimeMinutes = (dueTimeMinutes + 60).coerceAtMost(23 * 60) }
                    )
                }
            }

            Text("Priority", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                TaskPriority.entries.forEach { prio ->
                    DayflowSelectableChip(
                        label = prio.label,
                        selected = priority == prio,
                        onClick = { priority = prio },
                        accentColor = CategoryVisuals.taskPriorityColor(prio),
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            Text("Category", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(TaskCategory.entries) { cat ->
                    DayflowSelectableChip(
                        label = cat.label,
                        selected = category == cat,
                        onClick = { category = cat },
                        accentColor = CategoryVisuals.taskColor(cat)
                    )
                }
            }

            Text("Status", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                TaskStatus.entries.forEach { st ->
                    DayflowSelectableChip(
                        label = st.label,
                        selected = status == st,
                        onClick = { status = st },
                        accentColor = CategoryVisuals.taskStatusColor(st),
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            Spacer(modifier = Modifier.height(4.dp))
            DayflowPrimaryButton(
                text = if (initial == null) "Save Task" else "Update Task",
                onClick = {
                    if (title.trim().isEmpty()) {
                        titleError = "Task title is required."
                    } else {
                        onSave(title, description, dueDate, dueTimeMinutes, priority, category, status)
                    }
                },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(8.dp))
        }
    }
}
