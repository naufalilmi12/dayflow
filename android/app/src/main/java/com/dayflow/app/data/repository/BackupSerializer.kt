package com.dayflow.app.data.repository

import com.dayflow.app.data.model.AccentColorPreference
import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.ActivityPriority
import com.dayflow.app.data.model.BackupPreviewSummary
import com.dayflow.app.data.model.DailyReviewAnswers
import com.dayflow.app.data.model.GoalCategory
import com.dayflow.app.data.model.GoalMilestone
import com.dayflow.app.data.model.GoalPriority
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.model.HabitCategory
import com.dayflow.app.data.model.HabitFrequency
import com.dayflow.app.data.model.HabitItem
import com.dayflow.app.data.model.ImportedWorkspaceBundle
import com.dayflow.app.data.model.JournalCategory
import com.dayflow.app.data.model.JournalEntry
import com.dayflow.app.data.model.JournalMood
import com.dayflow.app.data.model.LayoutDensityPreference
import com.dayflow.app.data.model.NotificationPreferences
import com.dayflow.app.data.model.NotificationSoundPreference
import com.dayflow.app.data.model.PersonalGoal
import com.dayflow.app.data.model.ScheduleActivity
import com.dayflow.app.data.model.SessionLockTimeout
import com.dayflow.app.data.model.SubtaskItem
import com.dayflow.app.data.model.TaskCategory
import com.dayflow.app.data.model.TaskItem
import com.dayflow.app.data.model.TaskPriority
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.data.model.ThemeModePreference
import com.dayflow.app.data.model.WorkspaceSettings
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.util.UUID

/**
 * Validated local JSON backup & restore serializer.
 * Password hashes, session tokens, and encryption keys are strictly excluded from backups.
 */
object BackupSerializer {

    const val CURRENT_SCHEMA = "dayflow-local-backup-v2"
    private val SUPPORTED_SCHEMAS = setOf("dayflow-local-backup-v1", "dayflow-local-backup-v2")
    private const val MAX_JSON_CHARS = 5 * 1024 * 1024 // 5 MB safety guard

    fun exportWorkspaceJson(
        activities: List<ScheduleActivity>,
        tasks: List<TaskItem>,
        habits: List<HabitItem>,
        goals: List<PersonalGoal>,
        journals: List<JournalEntry>,
        settings: WorkspaceSettings
    ): String {
        val root = JSONObject()
        root.put("schema", CURRENT_SCHEMA)
        root.put("exportedDate", LocalDate.now().toString())

        val settingsJson = JSONObject().apply {
            put("fullName", settings.fullName)
            put("email", settings.email)
            put("bio", settings.bio)
            put("dailyFocusTargetHours", settings.dailyFocusTargetHours.toDouble())
            put("themeMode", settings.themeMode.name)
            put("accentColor", settings.accentColor.name)
            put("layoutDensity", settings.layoutDensity.name)
            put("sessionLockTimeout", settings.sessionLockTimeout.name)
            put("notifications", JSONObject().apply {
                put("scheduleReminder", settings.notifications.scheduleReminder)
                put("taskReminder", settings.notifications.taskReminder)
                put("habitReminder", settings.notifications.habitReminder)
                put("goalReminder", settings.notifications.goalReminder)
                put("dailyReviewReminder", settings.notifications.dailyReviewReminder)
                put("reminderTimeMinutes", settings.notifications.reminderTimeMinutes)
                put("soundPreference", settings.notifications.soundPreference.name)
            })
        }
        root.put("settings", settingsJson)

        val actsArr = JSONArray()
        activities.forEach { act ->
            actsArr.put(JSONObject().apply {
                put("id", act.id)
                put("title", act.title)
                put("description", act.description)
                put("date", act.date.toString())
                put("startMinutes", act.startMinutes)
                put("endMinutes", act.endMinutes)
                put("category", act.category.name)
                put("priority", act.priority.name)
                put("completed", act.completed)
            })
        }
        root.put("activities", actsArr)

        val tasksArr = JSONArray()
        tasks.forEach { t ->
            val subsArr = JSONArray()
            t.subtasks.forEach { sub ->
                subsArr.put(JSONObject().apply {
                    put("id", sub.id)
                    put("title", sub.title)
                    put("completed", sub.completed)
                })
            }
            tasksArr.put(JSONObject().apply {
                put("id", t.id)
                put("title", t.title)
                put("description", t.description)
                put("dueDate", t.dueDate.toString())
                put("dueTimeMinutes", t.dueTimeMinutes)
                put("priority", t.priority.name)
                put("category", t.category.name)
                put("status", t.status.name)
                put("completed", t.completed)
                put("createdDate", t.createdDate.toString())
                put("subtasks", subsArr)
            })
        }
        root.put("tasks", tasksArr)

        val habitsArr = JSONArray()
        habits.forEach { h ->
            habitsArr.put(JSONObject().apply {
                put("id", h.id)
                put("name", h.name)
                put("description", h.description)
                put("category", h.category.name)
                put("frequency", h.frequency.name)
                put("scheduledDays", JSONArray(h.scheduledDays.sorted()))
                put("targetDaysPerWeek", h.targetDaysPerWeek)
                put("notes", h.notes)
                put("completedDates", JSONArray(h.completedDates.map { it.toString() }.sorted()))
                put("createdDate", h.createdDate.toString())
            })
        }
        root.put("habits", habitsArr)

        val goalsArr = JSONArray()
        goals.forEach { g ->
            val msArr = JSONArray()
            g.milestones.forEach { ms ->
                msArr.put(JSONObject().apply {
                    put("id", ms.id)
                    put("title", ms.title)
                    put("completed", ms.completed)
                })
            }
            goalsArr.put(JSONObject().apply {
                put("id", g.id)
                put("title", g.title)
                put("description", g.description)
                put("category", g.category.name)
                put("startDate", g.startDate.toString())
                put("targetDate", g.targetDate.toString())
                put("priority", g.priority.name)
                put("status", g.status.name)
                put("progressPct", g.progressPct)
                put("notes", g.notes)
                put("milestones", msArr)
            })
        }
        root.put("goals", goalsArr)

        val journalsArr = JSONArray()
        journals.forEach { j ->
            journalsArr.put(JSONObject().apply {
                put("id", j.id)
                put("date", j.date.toString())
                put("title", j.title)
                put("content", j.content)
                put("mood", j.mood.name)
                put("category", j.category.name)
                put("tags", JSONArray(j.tags))
                put("highlightOfDay", j.highlightOfDay)
                put("incompleteTasksNote", j.incompleteTasksNote)
                put("updatedAtLabel", j.updatedAtLabel)
                put("reviewAnswers", JSONObject().apply {
                    put("accomplished", j.reviewAnswers.accomplished)
                    put("wentWell", j.reviewAnswers.wentWell)
                    put("challenges", j.reviewAnswers.challenges)
                    put("learned", j.reviewAnswers.learned)
                    put("improveTomorrow", j.reviewAnswers.improveTomorrow)
                    put("gratefulFor", j.reviewAnswers.gratefulFor)
                })
            })
        }
        root.put("journals", journalsArr)

        return root.toString(2)
    }

    fun validateAndPreviewBackup(rawJson: String): Result<BackupPreviewSummary> {
        return parseAndValidate(rawJson).map { bundle ->
            BackupPreviewSummary(
                schema = bundle.schema,
                exportedDate = bundle.exportedDate,
                activitiesCount = bundle.activities.size,
                tasksCount = bundle.tasks.size,
                habitsCount = bundle.habits.size,
                goalsCount = bundle.goals.size,
                journalsCount = bundle.journals.size,
                hasSettings = bundle.settings != null,
                rawJson = rawJson
            )
        }
    }

    fun parseAndValidate(rawJson: String): Result<ImportedWorkspaceBundle> {
        return runCatching {
            val trimmed = rawJson.trim()
            if (trimmed.isEmpty()) {
                throw IllegalArgumentException("Backup file is empty.")
            }
            if (trimmed.length > MAX_JSON_CHARS) {
                throw IllegalArgumentException("Backup file exceeds maximum supported size (5 MB).")
            }

            val root = runCatching { JSONObject(trimmed) }.getOrElse {
                throw IllegalArgumentException("Corrupted JSON file: unable to parse backup structure.")
            }

            val schema = root.optString("schema", "").trim()
            if (schema.isNotEmpty() && schema !in SUPPORTED_SCHEMAS) {
                throw IllegalArgumentException("Incompatible backup schema \"$schema\". Expected DAYFLOW v1 or v2 backup.")
            }

            val hasKnownSection = listOf("activities", "tasks", "habits", "goals", "journals").any { root.has(it) }
            if (!hasKnownSection) {
                throw IllegalArgumentException("File does not contain valid DAYFLOW backup sections.")
            }

            val activities = parseActivities(requireArrayIfPresent(root, "activities"))
            val tasks = parseTasks(requireArrayIfPresent(root, "tasks"))
            val habits = parseHabits(requireArrayIfPresent(root, "habits"))
            val goals = parseGoals(requireArrayIfPresent(root, "goals"))
            val journals = parseJournals(requireArrayIfPresent(root, "journals"))
            val settings = parseSettingsIfPresent(root)

            ImportedWorkspaceBundle(
                activities = activities,
                tasks = tasks,
                habits = habits,
                goals = goals,
                journals = journals,
                settings = settings,
                schema = schema.ifEmpty { "dayflow-local-backup-v1" },
                exportedDate = root.optString("exportedDate", LocalDate.now().toString())
            )
        }
    }

    private fun requireArrayIfPresent(root: JSONObject, key: String): JSONArray {
        if (!root.has(key) || root.isNull(key)) return JSONArray()
        return root.optJSONArray(key)
            ?: throw IllegalArgumentException("Corrupted backup field \"$key\": expected a JSON array.")
    }

    private fun parseActivities(arr: JSONArray): List<ScheduleActivity> {
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i)
                    ?: throw IllegalArgumentException("Corrupted activity entry at index $i.")
                val title = o.optString("title", "").trim()
                if (title.isEmpty()) {
                    throw IllegalArgumentException("Activity at index $i is missing a title.")
                }
                val date = parseStrictDate(o.optString("date"), "activity[$i].date")
                val startMins = o.optInt("startMinutes", 9 * 60).coerceIn(0, 1438)
                val endMins = o.optInt("endMinutes", startMins + 30).coerceIn(startMins + 1, 1439)
                add(
                    ScheduleActivity(
                        id = o.optString("id", "").trim().ifEmpty { UUID.randomUUID().toString() },
                        title = title,
                        description = o.optString("description", ""),
                        date = date,
                        startMinutes = startMins,
                        endMinutes = endMins,
                        category = enumOrDefault(o.optString("category"), ActivityCategory.Personal),
                        priority = enumOrDefault(o.optString("priority"), ActivityPriority.Medium),
                        completed = o.optBoolean("completed", false)
                    )
                )
            }
        }
    }

    private fun parseTasks(arr: JSONArray): List<TaskItem> {
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i)
                    ?: throw IllegalArgumentException("Corrupted task entry at index $i.")
                val title = o.optString("title", "").trim()
                if (title.isEmpty()) {
                    throw IllegalArgumentException("Task at index $i is missing a title.")
                }
                val subsArr = if (o.has("subtasks") && !o.isNull("subtasks")) {
                    o.optJSONArray("subtasks")
                        ?: throw IllegalArgumentException("Corrupted subtasks array in task[$i].")
                } else JSONArray()

                val subs = buildList {
                    for (j in 0 until subsArr.length()) {
                        val s = subsArr.optJSONObject(j)
                            ?: throw IllegalArgumentException("Corrupted subtask at task[$i].subtasks[$j].")
                        val subTitle = s.optString("title", "").trim().ifEmpty { "Step" }
                        add(
                            SubtaskItem(
                                id = s.optString("id", "").trim().ifEmpty { UUID.randomUUID().toString() },
                                title = subTitle,
                                completed = s.optBoolean("completed", false)
                            )
                        )
                    }
                }
                val status = enumOrDefault(o.optString("status"), TaskStatus.TODO)
                add(
                    TaskItem(
                        id = o.optString("id", "").trim().ifEmpty { UUID.randomUUID().toString() },
                        title = title,
                        description = o.optString("description", ""),
                        dueDate = parseStrictDate(o.optString("dueDate"), "task[$i].dueDate"),
                        dueTimeMinutes = o.optInt("dueTimeMinutes", 17 * 60).coerceIn(0, 1439),
                        priority = enumOrDefault(o.optString("priority"), TaskPriority.Medium),
                        category = enumOrDefault(o.optString("category"), TaskCategory.Personal),
                        status = status,
                        completed = o.optBoolean("completed", status == TaskStatus.COMPLETED),
                        subtasks = subs,
                        createdDate = parseOptionalDate(o.optString("createdDate"))
                    )
                )
            }
        }
    }

    private fun parseHabits(arr: JSONArray): List<HabitItem> {
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i)
                    ?: throw IllegalArgumentException("Corrupted habit entry at index $i.")
                val name = o.optString("name", "").trim()
                if (name.isEmpty()) {
                    throw IllegalArgumentException("Habit at index $i is missing a name.")
                }
                val daysArr = o.optJSONArray("scheduledDays") ?: JSONArray()
                val days = mutableSetOf<Int>()
                for (j in 0 until daysArr.length()) {
                    val d = daysArr.optInt(j, -1)
                    if (d in 0..6) days.add(d)
                }
                val datesArr = o.optJSONArray("completedDates") ?: JSONArray()
                val doneDates = mutableSetOf<LocalDate>()
                for (j in 0 until datesArr.length()) {
                    val parsed = runCatching { LocalDate.parse(datesArr.getString(j)) }.getOrNull()
                        ?: throw IllegalArgumentException("Invalid habit completion date at habit[$i].completedDates[$j].")
                    doneDates.add(parsed)
                }
                add(
                    HabitItem(
                        id = o.optString("id", "").trim().ifEmpty { UUID.randomUUID().toString() },
                        name = name,
                        description = o.optString("description", ""),
                        category = enumOrDefault(o.optString("category"), HabitCategory.Personal),
                        frequency = enumOrDefault(o.optString("frequency"), HabitFrequency.DAILY),
                        scheduledDays = days.ifEmpty { setOf(0, 1, 2, 3, 4, 5, 6) },
                        targetDaysPerWeek = o.optInt("targetDaysPerWeek", 7).coerceIn(1, 7),
                        notes = o.optString("notes", ""),
                        completedDates = doneDates,
                        createdDate = parseOptionalDate(o.optString("createdDate"))
                    )
                )
            }
        }
    }

    private fun parseGoals(arr: JSONArray): List<PersonalGoal> {
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i)
                    ?: throw IllegalArgumentException("Corrupted goal entry at index $i.")
                val title = o.optString("title", "").trim()
                if (title.isEmpty()) {
                    throw IllegalArgumentException("Goal at index $i is missing a title.")
                }
                val msArr = o.optJSONArray("milestones") ?: JSONArray()
                val milestones = buildList {
                    for (j in 0 until msArr.length()) {
                        val m = msArr.optJSONObject(j)
                            ?: throw IllegalArgumentException("Corrupted milestone at goal[$i].milestones[$j].")
                        add(
                            GoalMilestone(
                                id = m.optString("id", "").trim().ifEmpty { UUID.randomUUID().toString() },
                                title = m.optString("title", "Milestone").trim().ifEmpty { "Milestone" },
                                completed = m.optBoolean("completed", false)
                            )
                        )
                    }
                }
                val startDate = parseStrictDate(o.optString("startDate"), "goal[$i].startDate")
                val targetDateRaw = parseStrictDate(o.optString("targetDate"), "goal[$i].targetDate")
                val targetDate = if (targetDateRaw.isBefore(startDate)) startDate else targetDateRaw
                add(
                    PersonalGoal(
                        id = o.optString("id", "").trim().ifEmpty { UUID.randomUUID().toString() },
                        title = title,
                        description = o.optString("description", ""),
                        category = enumOrDefault(o.optString("category"), GoalCategory.PERSONAL_DEVELOPMENT),
                        startDate = startDate,
                        targetDate = targetDate,
                        priority = enumOrDefault(o.optString("priority"), GoalPriority.Medium),
                        status = enumOrDefault(o.optString("status"), GoalStatus.IN_PROGRESS),
                        progressPct = LocalFoundationRepository.computeMilestoneProgress(
                            milestones,
                            o.optInt("progressPct", 0)
                        ),
                        milestones = milestones,
                        notes = o.optString("notes", "")
                    )
                )
            }
        }
    }

    private fun parseJournals(arr: JSONArray): List<JournalEntry> {
        return buildList {
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i)
                    ?: throw IllegalArgumentException("Corrupted journal entry at index $i.")
                val title = o.optString("title", "").trim().ifEmpty { "Daily Reflection" }
                val tagsArr = o.optJSONArray("tags") ?: JSONArray()
                val tags = buildList {
                    for (j in 0 until tagsArr.length()) {
                        tagsArr.optString(j).trim().takeIf { it.isNotEmpty() }?.let { add(it) }
                    }
                }
                val ans = o.optJSONObject("reviewAnswers") ?: JSONObject()
                add(
                    JournalEntry(
                        id = o.optString("id", "").trim().ifEmpty { UUID.randomUUID().toString() },
                        date = parseStrictDate(o.optString("date"), "journal[$i].date"),
                        title = title,
                        content = o.optString("content", ""),
                        mood = enumOrDefault(o.optString("mood"), JournalMood.NORMAL),
                        category = enumOrDefault(o.optString("category"), JournalCategory.PERSONAL),
                        tags = tags,
                        highlightOfDay = o.optString("highlightOfDay", ""),
                        incompleteTasksNote = o.optString("incompleteTasksNote", ""),
                        reviewAnswers = DailyReviewAnswers(
                            accomplished = ans.optString("accomplished", ""),
                            wentWell = ans.optString("wentWell", ""),
                            challenges = ans.optString("challenges", ""),
                            learned = ans.optString("learned", ""),
                            improveTomorrow = ans.optString("improveTomorrow", ""),
                            gratefulFor = ans.optString("gratefulFor", "")
                        ),
                        updatedAtLabel = o.optString("updatedAtLabel", "Imported")
                    )
                )
            }
        }
    }

    private fun parseSettingsIfPresent(root: JSONObject): WorkspaceSettings? {
        if (!root.has("settings") || root.isNull("settings")) return null
        val s = root.optJSONObject("settings")
            ?: throw IllegalArgumentException("Corrupted settings object in backup.")
        val nObj = s.optJSONObject("notifications") ?: JSONObject()
        return WorkspaceSettings(
            fullName = s.optString("fullName", "DAYFLOW User").trim().ifEmpty { "DAYFLOW User" },
            email = s.optString("email", "").trim(),
            bio = s.optString("bio", ""),
            dailyFocusTargetHours = s.optDouble("dailyFocusTargetHours", 6.0).toFloat().coerceIn(1f, 16f),
            themeMode = enumOrDefault(s.optString("themeMode"), ThemeModePreference.DARK),
            accentColor = enumOrDefault(s.optString("accentColor"), AccentColorPreference.ELECTRIC),
            layoutDensity = enumOrDefault(s.optString("layoutDensity"), LayoutDensityPreference.COMFORTABLE),
            sessionLockTimeout = enumOrDefault(s.optString("sessionLockTimeout"), SessionLockTimeout.MIN_5),
            notifications = NotificationPreferences(
                scheduleReminder = nObj.optBoolean("scheduleReminder", true),
                taskReminder = nObj.optBoolean("taskReminder", true),
                habitReminder = nObj.optBoolean("habitReminder", true),
                goalReminder = nObj.optBoolean("goalReminder", true),
                dailyReviewReminder = nObj.optBoolean("dailyReviewReminder", false),
                reminderTimeMinutes = nObj.optInt("reminderTimeMinutes", 20 * 60).coerceIn(0, 1439),
                soundPreference = enumOrDefault(nObj.optString("soundPreference"), NotificationSoundPreference.CHIME)
            )
        )
    }

    private fun parseStrictDate(raw: String?, fieldName: String): LocalDate {
        val text = raw?.trim().orEmpty()
        if (text.isEmpty()) {
            throw IllegalArgumentException("Missing required date in \"$fieldName\".")
        }
        return runCatching { LocalDate.parse(text) }.getOrElse {
            throw IllegalArgumentException("Invalid ISO date \"$text\" in \"$fieldName\".")
        }
    }

    private fun parseOptionalDate(raw: String?): LocalDate =
        runCatching { LocalDate.parse(raw?.trim().orEmpty()) }.getOrDefault(LocalDate.now())

    private inline fun <reified T : Enum<T>> enumOrDefault(raw: String?, fallback: T): T =
        enumValues<T>().firstOrNull { it.name.equals(raw, ignoreCase = true) } ?: fallback
}
