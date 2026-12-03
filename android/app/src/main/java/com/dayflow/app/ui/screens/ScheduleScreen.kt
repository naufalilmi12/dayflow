package com.dayflow.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.ActivityPriority
import com.dayflow.app.data.model.ScheduleActivity
import com.dayflow.app.data.repository.LocalFoundationRepository
import com.dayflow.app.ui.components.CategoryVisuals
import com.dayflow.app.ui.components.DayflowCard
import com.dayflow.app.ui.components.DayflowCheckCircle
import com.dayflow.app.ui.components.DayflowConfirmDialog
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
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale

private enum class ScheduleViewMode(val label: String) {
    DAILY("Daily"),
    WEEKLY("Weekly"),
    MONTHLY("Monthly")
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ScheduleScreen(
    uiState: DayflowUiState,
    isExpandedWidth: Boolean,
    onSaveActivity: (
        existingId: String?,
        title: String,
        description: String,
        date: LocalDate,
        startMinutes: Int,
        endMinutes: Int,
        category: ActivityCategory,
        priority: ActivityPriority,
        completed: Boolean
    ) -> Unit,
    onToggleComplete: (String) -> Unit,
    onDeleteActivity: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    val spacing = DayflowTheme.spacing

    var viewMode by remember { mutableStateOf(ScheduleViewMode.DAILY) }
    var selectedDate by remember { mutableStateOf(uiState.today) }
    var visibleMonth by remember { mutableStateOf(YearMonth.from(uiState.today)) }
    var selectedCategory by remember { mutableStateOf<ActivityCategory?>(null) }

    var detailActivityId by remember { mutableStateOf<String?>(null) }
    var showFormSheet by remember { mutableStateOf(false) }
    var editingActivity by remember { mutableStateOf<ScheduleActivity?>(null) }
    var deleteCandidate by remember { mutableStateOf<ScheduleActivity?>(null) }

    val detailActivity = uiState.activities.find { it.id == detailActivityId }

    val dayActivities = uiState.activities
        .filter { it.date == selectedDate }
        .filter { selectedCategory == null || it.category == selectedCategory }
        .sortedBy { it.startMinutes }

    fun selectDate(date: LocalDate) {
        selectedDate = date
        visibleMonth = YearMonth.from(date)
    }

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
                    title = "Schedule & Calendar",
                    subtitle = "${dayActivities.size} activities on ${selectedDate.format(DateTimeFormatter.ofPattern("EEE, MMM d", Locale.ENGLISH))}",
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(10.dp))
                DayflowPrimaryButton(
                    text = "Add",
                    icon = Icons.Rounded.Add,
                    onClick = {
                        editingActivity = null
                        showFormSheet = true
                    }
                )
            }
        }

        // Calendar Mode Switcher
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ScheduleViewMode.entries.forEach { mode ->
                    DayflowSelectableChip(
                        label = mode.label,
                        selected = viewMode == mode,
                        onClick = { viewMode = mode },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        // Date Navigation Bar
        item {
            DayflowCard(contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(
                        onClick = {
                            when (viewMode) {
                                ScheduleViewMode.DAILY -> selectDate(selectedDate.minusDays(1))
                                ScheduleViewMode.WEEKLY -> selectDate(selectedDate.minusWeeks(1))
                                ScheduleViewMode.MONTHLY -> {
                                    val prev = visibleMonth.minusMonths(1)
                                    visibleMonth = prev
                                    selectedDate = prev.atDay(minOf(selectedDate.dayOfMonth, prev.lengthOfMonth()))
                                }
                            }
                        }
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.ChevronLeft,
                            contentDescription = "Previous",
                            tint = colors.textPrimary
                        )
                    }

                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        val headerText = when (viewMode) {
                            ScheduleViewMode.MONTHLY -> visibleMonth.format(DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH))
                            ScheduleViewMode.WEEKLY -> {
                                val mon = LocalFoundationRepository.startOfWeekMonday(selectedDate)
                                val sun = mon.plusDays(6)
                                "${mon.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))} – ${sun.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))}"
                            }
                            ScheduleViewMode.DAILY -> selectedDate.format(DateTimeFormatter.ofPattern("EEEE, MMM d", Locale.ENGLISH))
                        }
                        Text(
                            text = headerText,
                            style = MaterialTheme.typography.titleSmall,
                            color = colors.textPrimary
                        )
                        if (selectedDate != uiState.today) {
                            Text(
                                text = "Jump to Today",
                                style = MaterialTheme.typography.labelSmall,
                                color = colors.cyanAccent,
                                modifier = Modifier
                                    .clip(RoundedCornerShape(6.dp))
                                    .clickable { selectDate(uiState.today) }
                                    .padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }

                    IconButton(
                        onClick = {
                            when (viewMode) {
                                ScheduleViewMode.DAILY -> selectDate(selectedDate.plusDays(1))
                                ScheduleViewMode.WEEKLY -> selectDate(selectedDate.plusWeeks(1))
                                ScheduleViewMode.MONTHLY -> {
                                    val next = visibleMonth.plusMonths(1)
                                    visibleMonth = next
                                    selectedDate = next.atDay(minOf(selectedDate.dayOfMonth, next.lengthOfMonth()))
                                }
                            }
                        }
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.ChevronRight,
                            contentDescription = "Next",
                            tint = colors.textPrimary
                        )
                    }
                }

                if (viewMode == ScheduleViewMode.WEEKLY) {
                    Spacer(modifier = Modifier.height(10.dp))
                    WeeklyStripCalendar(
                        selectedDate = selectedDate,
                        today = uiState.today,
                        activities = uiState.activities,
                        onSelectDate = ::selectDate
                    )
                }

                if (viewMode == ScheduleViewMode.MONTHLY) {
                    Spacer(modifier = Modifier.height(10.dp))
                    MonthlyCalendarGrid(
                        yearMonth = visibleMonth,
                        selectedDate = selectedDate,
                        today = uiState.today,
                        activities = uiState.activities,
                        onSelectDate = ::selectDate
                    )
                }
            }
        }

        // Category Filters
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    DayflowSelectableChip(
                        label = "All",
                        selected = selectedCategory == null,
                        onClick = { selectedCategory = null }
                    )
                }
                items(ActivityCategory.entries) { cat ->
                    DayflowSelectableChip(
                        label = cat.label,
                        selected = selectedCategory == cat,
                        onClick = { selectedCategory = if (selectedCategory == cat) null else cat },
                        accentColor = CategoryVisuals.activityColor(cat)
                    )
                }
            }
        }

        // Activity List
        if (dayActivities.isEmpty()) {
            item {
                DayflowCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "No activities for this selection",
                        style = MaterialTheme.typography.titleSmall,
                        color = colors.textPrimary
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Tap + Add to schedule a new time block on ${selectedDate.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))}.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textMuted
                    )
                }
            }
        } else {
            items(dayActivities, key = { it.id }) { activity ->
                val catColor = CategoryVisuals.activityColor(activity.category)
                val prioColor = CategoryVisuals.activityPriorityColor(activity.priority)
                DayflowCard(
                    onClick = { detailActivityId = activity.id },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        DayflowCheckCircle(
                            checked = activity.completed,
                            onToggle = { onToggleComplete(activity.id) },
                            accentColor = catColor
                        )
                        Spacer(modifier = Modifier.width(12.dp))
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
                            Spacer(modifier = Modifier.height(3.dp))
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Schedule,
                                    contentDescription = null,
                                    tint = colors.cyanAccent,
                                    modifier = Modifier.size(14.dp)
                                )
                                Text(
                                    text = "${LocalFoundationRepository.formatMinutes(activity.startMinutes)} – ${LocalFoundationRepository.formatMinutes(activity.endMinutes)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textSecondary
                                )
                            }
                            if (activity.description.isNotBlank()) {
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    text = activity.description,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = colors.textMuted,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                DayflowStatusChip(label = activity.category.label, accentColor = catColor)
                                DayflowStatusChip(label = activity.priority.label, accentColor = prioColor)
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(modifier = Modifier.height(6.dp)) }
    }

    // Detail Sheet
    if (detailActivity != null) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        val catColor = CategoryVisuals.activityColor(detailActivity.category)
        ModalBottomSheet(
            onDismissRequest = { detailActivityId = null },
            sheetState = sheetState,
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
                            imageVector = CategoryVisuals.activityIcon(detailActivity.category),
                            contentDescription = null,
                            tint = catColor,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = detailActivity.title,
                            style = MaterialTheme.typography.titleMedium,
                            color = colors.textPrimary
                        )
                        Text(
                            text = "${detailActivity.date.format(DateTimeFormatter.ofPattern("EEE, MMM d, yyyy", Locale.ENGLISH))} · ${LocalFoundationRepository.formatMinutes(detailActivity.startMinutes)} – ${LocalFoundationRepository.formatMinutes(detailActivity.endMinutes)}",
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textMuted
                        )
                    }
                }

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    DayflowStatusChip(label = detailActivity.category.label, accentColor = catColor)
                    DayflowStatusChip(
                        label = "${detailActivity.priority.label} Priority",
                        accentColor = CategoryVisuals.activityPriorityColor(detailActivity.priority)
                    )
                    DayflowStatusChip(
                        label = if (detailActivity.completed) "Completed" else "Scheduled",
                        accentColor = if (detailActivity.completed) DayflowPalette.SuccessEmerald else colors.cyanAccent
                    )
                }

                if (detailActivity.description.isNotBlank()) {
                    Text(
                        text = detailActivity.description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textSecondary
                    )
                }

                HorizontalDivider(color = colors.borderSubtle)

                DayflowPrimaryButton(
                    text = if (detailActivity.completed) "Mark as Incomplete" else "Mark as Completed",
                    onClick = { onToggleComplete(detailActivity.id) },
                    modifier = Modifier.fillMaxWidth()
                )

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    DayflowSecondaryButton(
                        text = "Edit",
                        icon = Icons.Rounded.Edit,
                        onClick = {
                            editingActivity = detailActivity
                            detailActivityId = null
                            showFormSheet = true
                        },
                        modifier = Modifier.weight(1f)
                    )
                    DayflowSecondaryButton(
                        text = "Delete",
                        icon = Icons.Rounded.DeleteOutline,
                        onClick = {
                            deleteCandidate = detailActivity
                            detailActivityId = null
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(modifier = Modifier.height(6.dp))
            }
        }
    }

    // Create / Edit Activity Sheet
    if (showFormSheet) {
        ActivityFormSheet(
            initial = editingActivity,
            defaultDate = selectedDate,
            allActivities = uiState.activities,
            onDismiss = { showFormSheet = false },
            onSave = { title, desc, date, startMin, endMin, cat, prio, completed ->
                onSaveActivity(editingActivity?.id, title, desc, date, startMin, endMin, cat, prio, completed)
                selectDate(date)
                showFormSheet = false
            }
        )
    }

    // Delete Confirmation
    deleteCandidate?.let { target ->
        DayflowConfirmDialog(
            title = "Delete Activity",
            message = "Remove \"${target.title}\" from your local schedule?",
            confirmLabel = "Delete",
            onConfirm = {
                onDeleteActivity(target.id)
                deleteCandidate = null
            },
            onDismiss = { deleteCandidate = null }
        )
    }
}

@Composable
private fun WeeklyStripCalendar(
    selectedDate: LocalDate,
    today: LocalDate,
    activities: List<ScheduleActivity>,
    onSelectDate: (LocalDate) -> Unit
) {
    val colors = DayflowTheme.colors
    val monday = LocalFoundationRepository.startOfWeekMonday(selectedDate)
    val labels = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        (0..6).forEach { idx ->
            val date = monday.plusDays(idx.toLong())
            val isSelected = date == selectedDate
            val isToday = date == today
            val count = activities.count { it.date == date }
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(12.dp))
                    .background(
                        when {
                            isSelected -> colors.electricBlue.copy(alpha = 0.24f)
                            isToday -> colors.cyanAccent.copy(alpha = 0.14f)
                            else -> colors.canvas
                        }
                    )
                    .border(
                        1.dp,
                        if (isSelected) colors.cyanAccent else colors.borderSubtle,
                        RoundedCornerShape(12.dp)
                    )
                    .clickable { onSelectDate(date) }
                    .padding(vertical = 8.dp)
            ) {
                Text(
                    text = labels[idx],
                    style = MaterialTheme.typography.labelSmall,
                    color = if (isSelected) colors.cyanAccent else colors.textMuted
                )
                Spacer(modifier = Modifier.height(3.dp))
                Text(
                    text = date.dayOfMonth.toString(),
                    style = MaterialTheme.typography.titleSmall,
                    color = colors.textPrimary
                )
                Spacer(modifier = Modifier.height(4.dp))
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .clip(CircleShape)
                        .background(if (count > 0) colors.cyanAccent else colors.borderSubtle)
                )
            }
        }
    }
}

@Composable
private fun MonthlyCalendarGrid(
    yearMonth: YearMonth,
    selectedDate: LocalDate,
    today: LocalDate,
    activities: List<ScheduleActivity>,
    onSelectDate: (LocalDate) -> Unit
) {
    val colors = DayflowTheme.colors
    val firstDay = yearMonth.atDay(1)
    val leadingBlanks = LocalFoundationRepository.weekdayIndex(firstDay)
    val totalDays = yearMonth.lengthOfMonth()
    val cells = buildList<LocalDate?> {
        repeat(leadingBlanks) { add(null) }
        for (d in 1..totalDays) {
            add(yearMonth.atDay(d))
        }
        while (size % 7 != 0) add(null)
    }

    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(modifier = Modifier.fillMaxWidth()) {
            listOf("M", "T", "W", "T", "F", "S", "S").forEach { d ->
                Text(
                    text = d,
                    style = MaterialTheme.typography.labelSmall,
                    color = colors.textMuted,
                    modifier = Modifier.weight(1f),
                    textAlign = androidx.compose.ui.text.style.TextAlign.Center
                )
            }
        }
        cells.chunked(7).forEach { week ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                week.forEach { date ->
                    if (date == null) {
                        Spacer(modifier = Modifier.weight(1f).height(42.dp))
                    } else {
                        val isSelected = date == selectedDate
                        val isToday = date == today
                        val hasItems = activities.any { it.date == date }
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center,
                            modifier = Modifier
                                .weight(1f)
                                .height(42.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    when {
                                        isSelected -> colors.electricBlue.copy(alpha = 0.24f)
                                        isToday -> colors.cyanAccent.copy(alpha = 0.14f)
                                        else -> colors.canvas
                                    }
                                )
                                .border(
                                    1.dp,
                                    if (isSelected) colors.cyanAccent else colors.borderSubtle,
                                    RoundedCornerShape(10.dp)
                                )
                                .clickable { onSelectDate(date) }
                        ) {
                            Text(
                                text = date.dayOfMonth.toString(),
                                style = MaterialTheme.typography.labelLarge,
                                color = if (isSelected || isToday) colors.textPrimary else colors.textSecondary
                            )
                            if (hasItems) {
                                Box(
                                    modifier = Modifier
                                        .size(5.dp)
                                        .clip(CircleShape)
                                        .background(colors.cyanAccent)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ActivityFormSheet(
    initial: ScheduleActivity?,
    defaultDate: LocalDate,
    allActivities: List<ScheduleActivity>,
    onDismiss: () -> Unit,
    onSave: (
        title: String,
        description: String,
        date: LocalDate,
        startMinutes: Int,
        endMinutes: Int,
        category: ActivityCategory,
        priority: ActivityPriority,
        completed: Boolean
    ) -> Unit
) {
    val colors = DayflowTheme.colors
    var title by remember { mutableStateOf(initial?.title ?: "") }
    var description by remember { mutableStateOf(initial?.description ?: "") }
    var date by remember { mutableStateOf(initial?.date ?: defaultDate) }
    var startMinutes by remember { mutableIntStateOf(initial?.startMinutes ?: 9 * 60) }
    var endMinutes by remember { mutableIntStateOf(initial?.endMinutes ?: 10 * 60) }
    var category by remember { mutableStateOf(initial?.category ?: ActivityCategory.Work) }
    var priority by remember { mutableStateOf(initial?.priority ?: ActivityPriority.Medium) }
    var titleError by remember { mutableStateOf<String?>(null) }

    val overlaps = LocalFoundationRepository.findOverlappingActivities(
        activities = allActivities,
        date = date,
        startMinutes = startMinutes,
        endMinutes = endMinutes,
        excludeId = initial?.id
    )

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
                text = if (initial == null) "New Activity" else "Edit Activity",
                style = MaterialTheme.typography.headlineSmall,
                color = colors.textPrimary
            )

            DayflowTextField(
                value = title,
                onValueChange = {
                    title = it
                    titleError = null
                },
                label = "Activity title",
                placeholder = "Deep work sprint",
                errorText = titleError
            )

            DayflowTextField(
                value = description,
                onValueChange = { description = it },
                label = "Notes / Description",
                placeholder = "Optional details",
                singleLine = false,
                minLines = 2
            )

            // Date Stepper
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Date", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    DayflowSelectableChip(label = "-1d", selected = false, onClick = { date = date.minusDays(1) })
                    Text(
                        text = date.format(DateTimeFormatter.ofPattern("EEE, MMM d", Locale.ENGLISH)),
                        style = MaterialTheme.typography.labelLarge,
                        color = colors.cyanAccent
                    )
                    DayflowSelectableChip(label = "+1d", selected = false, onClick = { date = date.plusDays(1) })
                }
            }

            // Start & End Time Steppers (30-min intervals)
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Start: ${LocalFoundationRepository.formatMinutes(startMinutes)}", style = MaterialTheme.typography.labelMedium, color = colors.textMuted)
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        DayflowSelectableChip(
                            label = "-30m",
                            selected = false,
                            onClick = {
                                startMinutes = (startMinutes - 30).coerceAtLeast(0)
                                if (endMinutes <= startMinutes) endMinutes = (startMinutes + 30).coerceAtMost(23 * 60 + 30)
                            },
                            modifier = Modifier.weight(1f)
                        )
                        DayflowSelectableChip(
                            label = "+30m",
                            selected = false,
                            onClick = {
                                startMinutes = (startMinutes + 30).coerceAtMost(23 * 60)
                                if (endMinutes <= startMinutes) endMinutes = (startMinutes + 30).coerceAtMost(23 * 60 + 30)
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text("End: ${LocalFoundationRepository.formatMinutes(endMinutes)}", style = MaterialTheme.typography.labelMedium, color = colors.textMuted)
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        DayflowSelectableChip(
                            label = "-30m",
                            selected = false,
                            onClick = {
                                val minEnd = (startMinutes + 30).coerceAtMost(23 * 60 + 59)
                                endMinutes = (endMinutes - 30).coerceAtLeast(minEnd)
                            },
                            modifier = Modifier.weight(1f)
                        )
                        DayflowSelectableChip(
                            label = "+30m",
                            selected = false,
                            onClick = {
                                endMinutes = (endMinutes + 30).coerceAtMost(23 * 60 + 59)
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }

            if (overlaps.isNotEmpty()) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(DayflowPalette.WarningAmber.copy(alpha = 0.14f))
                        .border(1.dp, DayflowPalette.WarningAmber.copy(alpha = 0.4f), RoundedCornerShape(12.dp))
                        .padding(10.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.WarningAmber,
                        contentDescription = null,
                        tint = DayflowPalette.WarningAmber,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = "Overlaps with \"${overlaps.first().title}\" (${LocalFoundationRepository.formatMinutes(overlaps.first().startMinutes)}–${LocalFoundationRepository.formatMinutes(overlaps.first().endMinutes)}).",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textPrimary
                    )
                }
            }

            Text("Category", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(ActivityCategory.entries) { cat ->
                    DayflowSelectableChip(
                        label = cat.label,
                        selected = category == cat,
                        onClick = { category = cat },
                        accentColor = CategoryVisuals.activityColor(cat)
                    )
                }
            }

            Text("Priority", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                ActivityPriority.entries.forEach { prio ->
                    DayflowSelectableChip(
                        label = prio.label,
                        selected = priority == prio,
                        onClick = { priority = prio },
                        accentColor = CategoryVisuals.activityPriorityColor(prio),
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            Spacer(modifier = Modifier.height(4.dp))
            DayflowPrimaryButton(
                text = if (initial == null) "Save Activity" else "Update Activity",
                onClick = {
                    if (title.trim().isEmpty()) {
                        titleError = "Title is required."
                    } else {
                        onSave(
                            title,
                            description,
                            date,
                            startMinutes,
                            endMinutes,
                            category,
                            priority,
                            initial?.completed ?: false
                        )
                    }
                },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(8.dp))
        }
    }
}
