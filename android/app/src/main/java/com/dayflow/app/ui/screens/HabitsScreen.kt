package com.dayflow.app.ui.screens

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
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.HabitCategory
import com.dayflow.app.data.model.HabitFrequency
import com.dayflow.app.data.model.HabitItem
import com.dayflow.app.data.repository.LocalFoundationRepository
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
import java.util.Locale
import kotlin.math.roundToInt

private val WEEKDAY_SHORT = listOf("M", "T", "W", "T", "F", "S", "S")
private val WEEKDAY_FULL = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HabitsScreen(
    uiState: DayflowUiState,
    isExpandedWidth: Boolean,
    onSaveHabit: (
        existingId: String?,
        name: String,
        description: String,
        category: HabitCategory,
        frequency: HabitFrequency,
        scheduledDays: Set<Int>,
        targetDaysPerWeek: Int,
        notes: String
    ) -> Unit,
    onToggleHabitDate: (String, LocalDate) -> Unit,
    onDeleteHabit: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    val spacing = DayflowTheme.spacing

    var categoryFilter by remember { mutableStateOf<HabitCategory?>(null) }
    var detailHabitId by remember { mutableStateOf<String?>(null) }
    var showFormSheet by remember { mutableStateOf(false) }
    var editingHabit by remember { mutableStateOf<HabitItem?>(null) }
    var deleteCandidate by remember { mutableStateOf<HabitItem?>(null) }

    val detailHabit = uiState.habits.find { it.id == detailHabitId }

    val habitPairs = uiState.habits
        .filter { categoryFilter == null || it.category == categoryFilter }
        .map { it to LocalFoundationRepository.computeHabitStats(it, uiState.today) }

    val allStats = uiState.habits.map { LocalFoundationRepository.computeHabitStats(it, uiState.today) }
    val avgRate = if (allStats.isNotEmpty()) allStats.map { it.completionRatePct }.average().roundToInt() else 0
    val topStreak = allStats.maxOfOrNull { it.bestStreak } ?: 0
    val currentMonday = LocalFoundationRepository.startOfWeekMonday(uiState.today)
    val weekDates = (0..6).map { currentMonday.plusDays(it.toLong()) }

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
                    title = "Habit Tracker",
                    subtitle = "${uiState.dailyOverview.completedHabitsToday}/${uiState.dailyOverview.scheduledHabitsToday} habits completed today",
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(10.dp))
                DayflowPrimaryButton(
                    text = "New Habit",
                    icon = Icons.Rounded.Add,
                    onClick = {
                        editingHabit = null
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
                    label = "Active Habits",
                    value = uiState.habits.size.toString(),
                    subtitle = "${uiState.dailyOverview.completedHabitsToday} done today",
                    highlightAccent = true,
                    modifier = Modifier.weight(1f)
                )
                DayflowKpiTile(
                    label = "Consistency",
                    value = "$avgRate%",
                    subtitle = "Average rate",
                    highlightAccent = false,
                    modifier = Modifier.weight(1f)
                )
                DayflowKpiTile(
                    label = "Best Streak",
                    value = "${topStreak}d",
                    subtitle = "All-time peak",
                    highlightAccent = topStreak > 0,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // Global Weekly Habit Calendar Overview
        item {
            DayflowCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Weekly Habit Calendar",
                        style = MaterialTheme.typography.titleMedium,
                        color = colors.textPrimary
                    )
                    Text(
                        text = "${currentMonday.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))} – ${currentMonday.plusDays(6).format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))}",
                        style = MaterialTheme.typography.labelMedium,
                        color = colors.textMuted
                    )
                }
                Spacer(modifier = Modifier.height(12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    weekDates.forEachIndexed { idx, date ->
                        val isToday = date == uiState.today
                        val isFuture = date.isAfter(uiState.today)
                        val scheduled = uiState.habits.filter { LocalFoundationRepository.isHabitScheduledOnDate(it, date) }
                        val doneCount = scheduled.count { it.completedDates.contains(date) }
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(12.dp))
                                .background(
                                    if (isToday) colors.electricBlue.copy(alpha = 0.22f)
                                    else colors.canvas
                                )
                                .border(
                                    1.dp,
                                    if (isToday) colors.cyanAccent else colors.borderSubtle,
                                    RoundedCornerShape(12.dp)
                                )
                                .padding(vertical = 8.dp)
                        ) {
                            Text(
                                text = WEEKDAY_FULL[idx],
                                style = MaterialTheme.typography.labelSmall,
                                color = if (isToday) colors.cyanAccent else colors.textMuted
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                text = date.dayOfMonth.toString(),
                                style = MaterialTheme.typography.titleSmall,
                                color = colors.textPrimary
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = if (isFuture) "—" else "$doneCount/${scheduled.size}",
                                style = MaterialTheme.typography.labelSmall,
                                color = if (!isFuture && scheduled.isNotEmpty() && doneCount == scheduled.size) {
                                    DayflowPalette.SuccessEmerald
                                } else {
                                    colors.textMuted
                                }
                            )
                        }
                    }
                }
            }
        }

        // Category Filter
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    DayflowSelectableChip(
                        label = "All Habits",
                        selected = categoryFilter == null,
                        onClick = { categoryFilter = null }
                    )
                }
                items(HabitCategory.entries) { cat ->
                    DayflowSelectableChip(
                        label = cat.label,
                        selected = categoryFilter == cat,
                        onClick = { categoryFilter = if (categoryFilter == cat) null else cat },
                        accentColor = CategoryVisuals.habitColor(cat)
                    )
                }
            }
        }

        // Habit Cards with Interactive 7-Day Toggle Strip
        if (habitPairs.isEmpty()) {
            item {
                DayflowCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "No habits in this filter",
                        style = MaterialTheme.typography.titleSmall,
                        color = colors.textPrimary
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Tap + New Habit to build a daily or weekly routine.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textMuted
                    )
                }
            }
        } else {
            items(habitPairs, key = { it.first.id }) { (habit, stats) ->
                val habitColor = CategoryVisuals.habitColor(habit.category)
                DayflowCard(
                    onClick = { detailHabitId = habit.id },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        DayflowCheckCircle(
                            checked = stats.completedToday,
                            onToggle = { onToggleHabitDate(habit.id, uiState.today) },
                            accentColor = habitColor
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = habit.name,
                                style = MaterialTheme.typography.titleSmall,
                                color = colors.textPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                text = "${habit.category.label} · ${habit.frequency.label}" +
                                    if (habit.frequency == HabitFrequency.WEEKLY) " (${stats.completedThisWeek}/${habit.targetDaysPerWeek} wk)" else "",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textMuted,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(DayflowPalette.WarningAmber.copy(alpha = 0.14f))
                                .padding(horizontal = 8.dp, vertical = 5.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.LocalFireDepartment,
                                contentDescription = null,
                                tint = DayflowPalette.WarningAmber,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = "${stats.currentStreak}d",
                                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                                color = colors.textPrimary
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        DayflowProgressBar(
                            progressFraction = stats.completionRatePct / 100f,
                            heightDp = 6,
                            accentColor = habitColor,
                            modifier = Modifier.weight(1f)
                        )
                        Text(
                            text = "${stats.completionRatePct}% · Best ${stats.bestStreak}d",
                            style = MaterialTheme.typography.labelSmall,
                            color = colors.textMuted
                        )
                    }

                    Spacer(modifier = Modifier.height(12.dp))

                    // Interactive Mon-Sun toggle cells
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        weekDates.forEachIndexed { idx, date ->
                            val isFuture = date.isAfter(uiState.today)
                            val done = habit.completedDates.contains(date)
                            val scheduled = LocalFoundationRepository.isHabitScheduledOnDate(habit, date)
                            val isToday = date == uiState.today

                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(
                                        when {
                                            done -> habitColor.copy(alpha = 0.24f)
                                            isToday -> colors.electricBlue.copy(alpha = 0.14f)
                                            else -> colors.canvas
                                        }
                                    )
                                    .border(
                                        1.dp,
                                        when {
                                            done -> habitColor
                                            isToday -> colors.cyanAccent.copy(alpha = 0.55f)
                                            else -> colors.borderSubtle
                                        },
                                        RoundedCornerShape(10.dp)
                                    )
                                    .clickable(enabled = !isFuture) {
                                        onToggleHabitDate(habit.id, date)
                                    }
                                    .padding(vertical = 6.dp)
                            ) {
                                Text(
                                    text = WEEKDAY_SHORT[idx],
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (done) colors.textPrimary else colors.textMuted
                                )
                                Spacer(modifier = Modifier.height(3.dp))
                                Box(
                                    contentAlignment = Alignment.Center,
                                    modifier = Modifier.size(16.dp)
                                ) {
                                    when {
                                        done -> Icon(
                                            imageVector = Icons.Rounded.Check,
                                            contentDescription = "Done",
                                            tint = habitColor,
                                            modifier = Modifier.size(15.dp)
                                        )
                                        isFuture -> Text("·", color = colors.textMuted.copy(alpha = 0.4f))
                                        !scheduled -> Text("—", style = MaterialTheme.typography.labelSmall, color = colors.textMuted.copy(alpha = 0.5f))
                                        else -> Box(
                                            modifier = Modifier
                                                .size(6.dp)
                                                .clip(RoundedCornerShape(99.dp))
                                                .background(colors.borderSubtle)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(modifier = Modifier.height(6.dp)) }
    }

    // Habit Detail Sheet
    if (detailHabit != null) {
        val stats = LocalFoundationRepository.computeHabitStats(detailHabit, uiState.today)
        val habitColor = CategoryVisuals.habitColor(detailHabit.category)
        ModalBottomSheet(
            onDismissRequest = { detailHabitId = null },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = colors.surfaceCard,
            contentColor = colors.textPrimary
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = detailHabit.name,
                    style = MaterialTheme.typography.titleLarge,
                    color = colors.textPrimary
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    DayflowStatusChip(label = detailHabit.category.label, accentColor = habitColor)
                    DayflowStatusChip(label = detailHabit.frequency.label, accentColor = colors.cyanAccent)
                }

                if (detailHabit.description.isNotBlank()) {
                    Text(
                        text = detailHabit.description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textSecondary
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    DayflowKpiTile(
                        label = "Current Streak",
                        value = "${stats.currentStreak}d",
                        subtitle = "Active run",
                        highlightAccent = true,
                        modifier = Modifier.weight(1f)
                    )
                    DayflowKpiTile(
                        label = "Best Streak",
                        value = "${stats.bestStreak}d",
                        subtitle = "Record",
                        highlightAccent = false,
                        modifier = Modifier.weight(1f)
                    )
                    DayflowKpiTile(
                        label = "Consistency",
                        value = "${stats.completionRatePct}%",
                        subtitle = "Overall",
                        highlightAccent = false,
                        modifier = Modifier.weight(1f)
                    )
                }

                if (detailHabit.notes.isNotBlank()) {
                    DayflowCard(containerColor = colors.canvas) {
                        Text("Notes", style = MaterialTheme.typography.labelLarge, color = colors.cyanAccent)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(detailHabit.notes, style = MaterialTheme.typography.bodySmall, color = colors.textSecondary)
                    }
                }

                HorizontalDivider(color = colors.borderSubtle)

                DayflowPrimaryButton(
                    text = if (stats.completedToday) "Completed Today (Tap to Undo)" else "Complete Today",
                    onClick = { onToggleHabitDate(detailHabit.id, uiState.today) },
                    modifier = Modifier.fillMaxWidth()
                )

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    DayflowSecondaryButton(
                        text = "Edit Habit",
                        icon = Icons.Rounded.Edit,
                        onClick = {
                            editingHabit = detailHabit
                            detailHabitId = null
                            showFormSheet = true
                        },
                        modifier = Modifier.weight(1f)
                    )
                    DayflowSecondaryButton(
                        text = "Delete",
                        icon = Icons.Rounded.DeleteOutline,
                        onClick = {
                            deleteCandidate = detailHabit
                            detailHabitId = null
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(modifier = Modifier.height(6.dp))
            }
        }
    }

    if (showFormSheet) {
        HabitFormSheet(
            initial = editingHabit,
            onDismiss = { showFormSheet = false },
            onSave = { name, desc, cat, freq, days, target, notes ->
                onSaveHabit(editingHabit?.id, name, desc, cat, freq, days, target, notes)
                showFormSheet = false
            }
        )
    }

    deleteCandidate?.let { target ->
        DayflowConfirmDialog(
            title = "Delete Habit",
            message = "Remove \"${target.name}\" and its streak history?",
            confirmLabel = "Delete",
            onConfirm = {
                onDeleteHabit(target.id)
                deleteCandidate = null
            },
            onDismiss = { deleteCandidate = null }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun HabitFormSheet(
    initial: HabitItem?,
    onDismiss: () -> Unit,
    onSave: (
        name: String,
        description: String,
        category: HabitCategory,
        frequency: HabitFrequency,
        scheduledDays: Set<Int>,
        targetDaysPerWeek: Int,
        notes: String
    ) -> Unit
) {
    val colors = DayflowTheme.colors
    var name by remember { mutableStateOf(initial?.name ?: "") }
    var description by remember { mutableStateOf(initial?.description ?: "") }
    var category by remember { mutableStateOf(initial?.category ?: HabitCategory.Personal) }
    var frequency by remember { mutableStateOf(initial?.frequency ?: HabitFrequency.DAILY) }
    var scheduledDays by remember { mutableStateOf(initial?.scheduledDays ?: setOf(0, 1, 2, 3, 4)) }
    var targetPerWeek by remember { mutableIntStateOf(initial?.targetDaysPerWeek ?: 4) }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    var nameError by remember { mutableStateOf<String?>(null) }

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
                text = if (initial == null) "New Habit" else "Edit Habit",
                style = MaterialTheme.typography.headlineSmall,
                color = colors.textPrimary
            )

            DayflowTextField(
                value = name,
                onValueChange = {
                    name = it
                    nameError = null
                },
                label = "Habit name",
                placeholder = "Morning stretch & hydration",
                errorText = nameError
            )

            DayflowTextField(
                value = description,
                onValueChange = { description = it },
                label = "Description",
                placeholder = "Why this habit matters",
                singleLine = false,
                minLines = 2
            )

            Text("Category", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(HabitCategory.entries) { cat ->
                    DayflowSelectableChip(
                        label = cat.label,
                        selected = category == cat,
                        onClick = { category = cat },
                        accentColor = CategoryVisuals.habitColor(cat)
                    )
                }
            }

            Text("Frequency", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                HabitFrequency.entries.forEach { freq ->
                    DayflowSelectableChip(
                        label = freq.label,
                        selected = frequency == freq,
                        onClick = { frequency = freq },
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            if (frequency == HabitFrequency.SPECIFIC_DAYS) {
                Text("Scheduled days", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    WEEKDAY_SHORT.forEachIndexed { idx, label ->
                        val selected = scheduledDays.contains(idx)
                        DayflowSelectableChip(
                            label = label,
                            selected = selected,
                            onClick = {
                                scheduledDays = if (selected && scheduledDays.size > 1) {
                                    scheduledDays - idx
                                } else {
                                    scheduledDays + idx
                                }
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }

            if (frequency == HabitFrequency.WEEKLY) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Target days per week", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        DayflowSelectableChip(
                            label = "-",
                            selected = false,
                            onClick = { targetPerWeek = (targetPerWeek - 1).coerceAtLeast(1) }
                        )
                        Text(
                            text = "${targetPerWeek}x / week",
                            style = MaterialTheme.typography.labelLarge,
                            color = colors.cyanAccent
                        )
                        DayflowSelectableChip(
                            label = "+",
                            selected = false,
                            onClick = { targetPerWeek = (targetPerWeek + 1).coerceAtMost(7) }
                        )
                    }
                }
            }

            DayflowTextField(
                value = notes,
                onValueChange = { notes = it },
                label = "Personal notes",
                placeholder = "Cue or trigger to stay consistent",
                singleLine = false,
                minLines = 2
            )

            Spacer(modifier = Modifier.height(4.dp))
            DayflowPrimaryButton(
                text = if (initial == null) "Save Habit" else "Update Habit",
                onClick = {
                    if (name.trim().isEmpty()) {
                        nameError = "Habit name is required."
                    } else {
                        onSave(name, description, category, frequency, scheduledDays, targetPerWeek, notes)
                    }
                },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(8.dp))
        }
    }
}
