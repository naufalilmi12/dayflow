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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Clear
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.TaskAlt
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dayflow.app.data.model.DailyReviewAnswers
import com.dayflow.app.data.model.JournalCategory
import com.dayflow.app.data.model.JournalEntry
import com.dayflow.app.data.model.JournalMood
import com.dayflow.app.data.model.TaskItem
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.ui.components.CategoryVisuals
import com.dayflow.app.ui.components.DayflowCard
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
fun JournalScreen(
    uiState: DayflowUiState,
    isExpandedWidth: Boolean,
    onSaveJournalEntry: (
        existingId: String?,
        date: LocalDate,
        title: String,
        content: String,
        mood: JournalMood,
        category: JournalCategory,
        tagsRaw: String,
        highlightOfDay: String,
        incompleteTasksNote: String,
        reviewAnswers: DailyReviewAnswers
    ) -> Unit,
    onDeleteJournalEntry: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val colors = DayflowTheme.colors
    val spacing = DayflowTheme.spacing

    var searchQuery by remember { mutableStateOf("") }
    var moodFilter by remember { mutableStateOf<JournalMood?>(null) }
    var selectedDateFilter by remember { mutableStateOf<LocalDate?>(null) }

    var detailEntryId by remember { mutableStateOf<String?>(null) }
    var showFormSheet by remember { mutableStateOf(false) }
    var editingEntry by remember { mutableStateOf<JournalEntry?>(null) }
    var deleteCandidate by remember { mutableStateOf<JournalEntry?>(null) }

    val detailEntry = uiState.journalEntries.find { it.id == detailEntryId }

    val incompleteTasks = uiState.tasks.filter {
        !it.completed && it.status != TaskStatus.COMPLETED
    }

    val filteredEntries = uiState.journalEntries
        .filter { entry ->
            val q = searchQuery.trim()
            val matchesQuery = q.isEmpty() ||
                entry.title.contains(q, ignoreCase = true) ||
                entry.content.contains(q, ignoreCase = true) ||
                entry.highlightOfDay.contains(q, ignoreCase = true) ||
                entry.tags.any { it.contains(q, ignoreCase = true) } ||
                entry.reviewAnswers.challenges.contains(q, ignoreCase = true) ||
                entry.reviewAnswers.learned.contains(q, ignoreCase = true)
            val matchesMood = moodFilter == null || entry.mood == moodFilter
            val matchesDate = selectedDateFilter == null || entry.date == selectedDateFilter
            matchesQuery && matchesMood && matchesDate
        }
        .sortedByDescending { it.date }

    val uniqueDates = uiState.journalEntries.map { it.date }.distinct().sortedDescending()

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
                    title = "Daily Journal & Review",
                    subtitle = "${uiState.journalEntries.size} local reflection entries recorded",
                    modifier = Modifier.weight(1f)
                )
                Spacer(modifier = Modifier.width(10.dp))
                DayflowPrimaryButton(
                    text = "New Entry",
                    icon = Icons.Rounded.Add,
                    onClick = {
                        editingEntry = null
                        showFormSheet = true
                    }
                )
            }
        }

        // KPI Row
        item {
            val latestMood = uiState.journalEntries.firstOrNull()?.mood?.label ?: "—"
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(spacing.sm)
            ) {
                DayflowKpiTile(
                    label = "Total Entries",
                    value = uiState.journalEntries.size.toString(),
                    subtitle = "Journal archive",
                    highlightAccent = true,
                    modifier = Modifier.weight(1f)
                )
                DayflowKpiTile(
                    label = "Latest Mood",
                    value = latestMood,
                    subtitle = "Recent check-in",
                    highlightAccent = false,
                    modifier = Modifier.weight(1f)
                )
                DayflowKpiTile(
                    label = "Open Tasks",
                    value = incompleteTasks.size.toString(),
                    subtitle = "To review today",
                    highlightAccent = incompleteTasks.isNotEmpty(),
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // Incomplete Tasks Review Snapshot
        item {
            DayflowCard(modifier = Modifier.fillMaxWidth()) {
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
                            imageVector = Icons.Rounded.TaskAlt,
                            contentDescription = null,
                            tint = colors.cyanAccent,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = "Incomplete Tasks Review (${incompleteTasks.size})",
                            style = MaterialTheme.typography.titleSmall,
                            color = colors.textPrimary
                        )
                    }
                    Text(
                        text = "Reflect & Carry Over",
                        style = MaterialTheme.typography.labelSmall,
                        color = colors.cyanAccent,
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable {
                                editingEntry = null
                                showFormSheet = true
                            }
                            .padding(horizontal = 6.dp, vertical = 3.dp)
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                if (incompleteTasks.isEmpty()) {
                    Text(
                        text = "All active tasks are complete! Capture what worked well in today's review.",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textMuted
                    )
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        incompleteTasks.take(3).forEach { task ->
                            Text(
                                text = "• ${task.title} (${task.priority.label})",
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textSecondary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        if (incompleteTasks.size > 3) {
                            Text(
                                text = "+${incompleteTasks.size - 3} more open task(s)",
                                style = MaterialTheme.typography.labelSmall,
                                color = colors.textMuted
                            )
                        }
                    }
                }
            }
        }

        // Search Bar
        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = {
                    Text(
                        text = "Search journals by title, tags, challenges, lessons...",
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

        // Mood & Date History Filters
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    item {
                        DayflowSelectableChip(
                            label = "All Moods",
                            selected = moodFilter == null,
                            onClick = { moodFilter = null }
                        )
                    }
                    items(JournalMood.entries) { mood ->
                        DayflowSelectableChip(
                            label = mood.label,
                            selected = moodFilter == mood,
                            onClick = { moodFilter = if (moodFilter == mood) null else mood },
                            accentColor = CategoryVisuals.journalMoodColor(mood)
                        )
                    }
                }
                if (uniqueDates.isNotEmpty()) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        item {
                            DayflowSelectableChip(
                                label = "All Dates",
                                selected = selectedDateFilter == null,
                                onClick = { selectedDateFilter = null }
                            )
                        }
                        items(uniqueDates) { d ->
                            val label = when (d) {
                                uiState.today -> "Today"
                                uiState.today.minusDays(1) -> "Yesterday"
                                else -> d.format(DateTimeFormatter.ofPattern("MMM d", Locale.ENGLISH))
                            }
                            DayflowSelectableChip(
                                label = label,
                                selected = selectedDateFilter == d,
                                onClick = { selectedDateFilter = if (selectedDateFilter == d) null else d }
                            )
                        }
                    }
                }
            }
        }

        // Journal Archive List
        if (filteredEntries.isEmpty()) {
            item {
                DayflowCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "No journal entries found",
                        style = MaterialTheme.typography.titleSmall,
                        color = colors.textPrimary
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Tap + New Entry to document your accomplishments, challenges, lessons, and improvements.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = colors.textMuted
                    )
                }
            }
        } else {
            items(filteredEntries, key = { it.id }) { entry ->
                val moodColor = CategoryVisuals.journalMoodColor(entry.mood)
                val catColor = CategoryVisuals.journalCategoryColor(entry.category)
                DayflowCard(
                    onClick = { detailEntryId = entry.id },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.MenuBook,
                                contentDescription = null,
                                tint = colors.cyanAccent,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = entry.date.format(DateTimeFormatter.ofPattern("EEEE, MMM d, yyyy", Locale.ENGLISH)),
                                style = MaterialTheme.typography.labelMedium,
                                color = colors.cyanAccent,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        DayflowStatusChip(label = entry.mood.label, accentColor = moodColor)
                    }

                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = entry.title,
                        style = MaterialTheme.typography.titleMedium,
                        color = colors.textPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )

                    if (entry.highlightOfDay.isNotBlank()) {
                        Spacer(modifier = Modifier.height(6.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(colors.canvas)
                                .padding(horizontal = 10.dp, vertical = 7.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.AutoAwesome,
                                contentDescription = null,
                                tint = DayflowPalette.WarningAmber,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = entry.highlightOfDay,
                                style = MaterialTheme.typography.bodySmall,
                                color = colors.textSecondary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }

                    if (entry.content.isNotBlank()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = entry.content,
                            style = MaterialTheme.typography.bodySmall,
                            color = colors.textMuted,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    Spacer(modifier = Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            DayflowStatusChip(label = entry.category.label, accentColor = catColor)
                            entry.tags.take(2).forEach { tag ->
                                DayflowStatusChip(label = "#$tag", accentColor = colors.textMuted)
                            }
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = entry.updatedAtLabel,
                            style = MaterialTheme.typography.labelSmall,
                            color = colors.textMuted,
                            maxLines = 1
                        )
                    }
                }
            }
        }

        item { Spacer(modifier = Modifier.height(8.dp)) }
    }

    // Journal Detail Modal Sheet
    if (detailEntry != null) {
        val moodColor = CategoryVisuals.journalMoodColor(detailEntry.mood)
        val catColor = CategoryVisuals.journalCategoryColor(detailEntry.category)
        ModalBottomSheet(
            onDismissRequest = { detailEntryId = null },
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
                    text = detailEntry.date.format(DateTimeFormatter.ofPattern("EEEE, MMM d, yyyy", Locale.ENGLISH)),
                    style = MaterialTheme.typography.labelLarge,
                    color = colors.cyanAccent
                )
                Text(
                    text = detailEntry.title,
                    style = MaterialTheme.typography.titleLarge,
                    color = colors.textPrimary
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    DayflowStatusChip(label = detailEntry.mood.label, accentColor = moodColor)
                    DayflowStatusChip(label = detailEntry.category.label, accentColor = catColor)
                }

                if (detailEntry.tags.isNotEmpty()) {
                    Text(
                        text = detailEntry.tags.joinToString("  ") { "#$it" },
                        style = MaterialTheme.typography.labelMedium,
                        color = colors.textMuted
                    )
                }

                if (detailEntry.highlightOfDay.isNotBlank()) {
                    ReflectionBlock(title = "Highlight of the Day", body = detailEntry.highlightOfDay)
                }

                if (detailEntry.content.isNotBlank()) {
                    ReflectionBlock(title = "Daily Journal", body = detailEntry.content)
                }

                HorizontalDivider(color = colors.borderSubtle)
                Text(
                    text = "Structured Daily Review",
                    style = MaterialTheme.typography.titleSmall,
                    color = colors.textPrimary
                )

                val sections = listOf(
                    "Daily Accomplishments" to detailEntry.reviewAnswers.accomplished,
                    "What Went Well" to detailEntry.reviewAnswers.wentWell,
                    "Incomplete Tasks Review" to detailEntry.incompleteTasksNote,
                    "Challenges" to detailEntry.reviewAnswers.challenges,
                    "Lessons Learned" to detailEntry.reviewAnswers.learned,
                    "Tomorrow's Improvements" to detailEntry.reviewAnswers.improveTomorrow,
                    "Grateful For" to detailEntry.reviewAnswers.gratefulFor
                ).filter { it.second.isNotBlank() }

                if (sections.isEmpty()) {
                    Text(
                        text = "No structured review answers added for this entry yet.",
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.textMuted
                    )
                } else {
                    sections.forEach { (heading, answer) ->
                        ReflectionBlock(title = heading, body = answer)
                    }
                }

                HorizontalDivider(color = colors.borderSubtle)

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    DayflowSecondaryButton(
                        text = "Edit Entry",
                        icon = Icons.Rounded.Edit,
                        onClick = {
                            editingEntry = detailEntry
                            detailEntryId = null
                            showFormSheet = true
                        },
                        modifier = Modifier.weight(1f)
                    )
                    DayflowSecondaryButton(
                        text = "Delete",
                        icon = Icons.Rounded.DeleteOutline,
                        onClick = {
                            deleteCandidate = detailEntry
                            detailEntryId = null
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(modifier = Modifier.height(6.dp))
            }
        }
    }

    if (showFormSheet) {
        JournalFormSheet(
            initial = editingEntry,
            today = uiState.today,
            openTasks = incompleteTasks,
            onDismiss = { showFormSheet = false },
            onSave = { date, title, content, mood, cat, tagsRaw, highlight, incompleteNote, answers ->
                onSaveJournalEntry(
                    editingEntry?.id,
                    date,
                    title,
                    content,
                    mood,
                    cat,
                    tagsRaw,
                    highlight,
                    incompleteNote,
                    answers
                )
                showFormSheet = false
            }
        )
    }

    deleteCandidate?.let { target ->
        DayflowConfirmDialog(
            title = "Delete Journal Entry",
            message = "Delete \"${target.title}\" (${target.date}) from your local journal history?",
            confirmLabel = "Delete",
            onConfirm = {
                onDeleteJournalEntry(target.id)
                deleteCandidate = null
            },
            onDismiss = { deleteCandidate = null }
        )
    }
}

@Composable
private fun ReflectionBlock(
    title: String,
    body: String
) {
    val colors = DayflowTheme.colors
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(colors.canvas)
            .border(1.dp, colors.borderSubtle, RoundedCornerShape(12.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
            color = colors.cyanAccent
        )
        Text(
            text = body,
            style = MaterialTheme.typography.bodySmall,
            color = colors.textSecondary
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun JournalFormSheet(
    initial: JournalEntry?,
    today: LocalDate,
    openTasks: List<TaskItem>,
    onDismiss: () -> Unit,
    onSave: (
        date: LocalDate,
        title: String,
        content: String,
        mood: JournalMood,
        category: JournalCategory,
        tagsRaw: String,
        highlightOfDay: String,
        incompleteTasksNote: String,
        reviewAnswers: DailyReviewAnswers
    ) -> Unit
) {
    val colors = DayflowTheme.colors

    var date by remember { mutableStateOf(initial?.date ?: today) }
    var title by remember { mutableStateOf(initial?.title ?: "") }
    var content by remember { mutableStateOf(initial?.content ?: "") }
    var mood by remember { mutableStateOf(initial?.mood ?: JournalMood.GOOD) }
    var category by remember { mutableStateOf(initial?.category ?: JournalCategory.PERSONAL) }
    var tagsRaw by remember { mutableStateOf(initial?.tags?.joinToString(", ") ?: "") }
    var highlightOfDay by remember { mutableStateOf(initial?.highlightOfDay ?: "") }
    var incompleteNote by remember {
        mutableStateOf(
            initial?.incompleteTasksNote ?: if (openTasks.isNotEmpty()) {
                "Open tasks to follow up: ${openTasks.take(3).joinToString(", ") { it.title }}"
            } else ""
        )
    }
    var accomplished by remember { mutableStateOf(initial?.reviewAnswers?.accomplished ?: "") }
    var wentWell by remember { mutableStateOf(initial?.reviewAnswers?.wentWell ?: "") }
    var challenges by remember { mutableStateOf(initial?.reviewAnswers?.challenges ?: "") }
    var learned by remember { mutableStateOf(initial?.reviewAnswers?.learned ?: "") }
    var improveTomorrow by remember { mutableStateOf(initial?.reviewAnswers?.improveTomorrow ?: "") }
    var gratefulFor by remember { mutableStateOf(initial?.reviewAnswers?.gratefulFor ?: "") }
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
                text = if (initial == null) "New Daily Journal & Review" else "Edit Journal Entry",
                style = MaterialTheme.typography.headlineSmall,
                color = colors.textPrimary
            )

            // Date Stepper
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Journal date", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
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

            DayflowTextField(
                value = title,
                onValueChange = {
                    title = it
                    titleError = null
                },
                label = "Journal title",
                placeholder = "Today's wins and reflections",
                errorText = titleError
            )

            Text("Mood", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(JournalMood.entries) { m ->
                    DayflowSelectableChip(
                        label = m.label,
                        selected = mood == m,
                        onClick = { mood = m },
                        accentColor = CategoryVisuals.journalMoodColor(m)
                    )
                }
            }

            Text("Category", style = MaterialTheme.typography.labelLarge, color = colors.textPrimary)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(JournalCategory.entries) { c ->
                    DayflowSelectableChip(
                        label = c.label,
                        selected = category == c,
                        onClick = { category = c },
                        accentColor = CategoryVisuals.journalCategoryColor(c)
                    )
                }
            }

            DayflowTextField(
                value = highlightOfDay,
                onValueChange = { highlightOfDay = it },
                label = "Highlight of the day",
                placeholder = "What stood out most today?"
            )

            DayflowTextField(
                value = content,
                onValueChange = { content = it },
                label = "Daily journal notes",
                placeholder = "Write freely about your day, thoughts, and observations...",
                singleLine = false,
                minLines = 3
            )

            DayflowTextField(
                value = tagsRaw,
                onValueChange = { tagsRaw = it },
                label = "Tags (comma-separated)",
                placeholder = "focus, learning, gratitude"
            )

            HorizontalDivider(color = colors.borderSubtle)
            Text(
                text = "Daily Review Prompts",
                style = MaterialTheme.typography.titleSmall,
                color = colors.cyanAccent
            )

            DayflowTextField(
                value = accomplished,
                onValueChange = { accomplished = it },
                label = "1. Daily Accomplishments",
                placeholder = "What did you accomplish today?",
                singleLine = false,
                minLines = 2
            )

            DayflowTextField(
                value = incompleteNote,
                onValueChange = { incompleteNote = it },
                label = "2. Incomplete Tasks Review (${openTasks.size} open)",
                placeholder = "Why were certain tasks unfinished & what moves forward?",
                singleLine = false,
                minLines = 2
            )

            DayflowTextField(
                value = challenges,
                onValueChange = { challenges = it },
                label = "3. Challenges Faced",
                placeholder = "What blockers or distractions came up?",
                singleLine = false,
                minLines = 2
            )

            DayflowTextField(
                value = learned,
                onValueChange = { learned = it },
                label = "4. Lessons Learned",
                placeholder = "Key insight or takeaway from today",
                singleLine = false,
                minLines = 2
            )

            DayflowTextField(
                value = improveTomorrow,
                onValueChange = { improveTomorrow = it },
                label = "5. Tomorrow's Improvements",
                placeholder = "One concrete improvement for tomorrow",
                singleLine = false,
                minLines = 2
            )

            DayflowTextField(
                value = wentWell,
                onValueChange = { wentWell = it },
                label = "6. What went well today?",
                placeholder = "Small or big moments that worked",
                singleLine = false,
                minLines = 2
            )

            DayflowTextField(
                value = gratefulFor,
                onValueChange = { gratefulFor = it },
                label = "7. Gratitude",
                placeholder = "What are you grateful for today?",
                singleLine = false,
                minLines = 2
            )

            Spacer(modifier = Modifier.height(4.dp))
            DayflowPrimaryButton(
                text = if (initial == null) "Save Journal Entry" else "Update Journal Entry",
                onClick = {
                    if (title.trim().isEmpty()) {
                        titleError = "Journal title is required."
                    } else {
                        onSave(
                            date,
                            title,
                            content,
                            mood,
                            category,
                            tagsRaw,
                            highlightOfDay,
                            incompleteNote,
                            DailyReviewAnswers(
                                accomplished = accomplished.trim(),
                                wentWell = wentWell.trim(),
                                challenges = challenges.trim(),
                                learned = learned.trim(),
                                improveTomorrow = improveTomorrow.trim(),
                                gratefulFor = gratefulFor.trim()
                            )
                        )
                    }
                },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(8.dp))
        }
    }
}
