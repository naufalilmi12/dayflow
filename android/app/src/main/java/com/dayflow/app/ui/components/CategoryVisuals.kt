package com.dayflow.app.ui.components

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Bedtime
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FitnessCenter
import androidx.compose.material.icons.rounded.MoreHoriz
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.SelfImprovement
import androidx.compose.material.icons.rounded.TrackChanges
import androidx.compose.material.icons.rounded.Translate
import androidx.compose.material.icons.rounded.Work
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import com.dayflow.app.data.model.ActivityCategory
import com.dayflow.app.data.model.ActivityPriority
import com.dayflow.app.data.model.GoalCategory
import com.dayflow.app.data.model.GoalPriority
import com.dayflow.app.data.model.GoalStatus
import com.dayflow.app.data.model.HabitCategory
import com.dayflow.app.data.model.JournalCategory
import com.dayflow.app.data.model.JournalMood
import com.dayflow.app.data.model.TaskCategory
import com.dayflow.app.data.model.TaskPriority
import com.dayflow.app.data.model.TaskStatus
import com.dayflow.app.ui.theme.DayflowPalette

object CategoryVisuals {

    fun activityColor(category: ActivityCategory): Color = when (category) {
        ActivityCategory.Work -> DayflowPalette.ElectricBlue
        ActivityCategory.Programming -> DayflowPalette.CyanAccent
        ActivityCategory.Study -> DayflowPalette.IndigoAccent
        ActivityCategory.Health -> DayflowPalette.SuccessEmerald
        ActivityCategory.Exercise -> Color(0xFF2DD4BF)
        ActivityCategory.Worship -> DayflowPalette.WarningAmber
        ActivityCategory.Personal -> DayflowPalette.VioletAccent
        ActivityCategory.Rest -> DayflowPalette.MutedGray
        ActivityCategory.Other -> Color(0xFFF472B6)
    }

    fun taskColor(category: TaskCategory): Color = when (category) {
        TaskCategory.Work -> DayflowPalette.ElectricBlue
        TaskCategory.Programming -> DayflowPalette.CyanAccent
        TaskCategory.Study -> DayflowPalette.IndigoAccent
        TaskCategory.Health -> DayflowPalette.SuccessEmerald
        TaskCategory.Finance -> Color(0xFF38BDF8)
        TaskCategory.Personal -> DayflowPalette.VioletAccent
        TaskCategory.Other -> Color(0xFFF472B6)
    }

    fun habitColor(category: HabitCategory): Color = when (category) {
        HabitCategory.Programming -> DayflowPalette.CyanAccent
        HabitCategory.Study -> DayflowPalette.IndigoAccent
        HabitCategory.Health -> DayflowPalette.SuccessEmerald
        HabitCategory.Fitness -> Color(0xFF2DD4BF)
        HabitCategory.Finance -> Color(0xFF38BDF8)
        HabitCategory.Worship -> DayflowPalette.WarningAmber
        HabitCategory.Personal -> DayflowPalette.VioletAccent
        HabitCategory.Other -> Color(0xFFF472B6)
    }

    fun goalColor(category: GoalCategory): Color = when (category) {
        GoalCategory.CAREER -> DayflowPalette.ElectricBlue
        GoalCategory.PROGRAMMING -> DayflowPalette.CyanAccent
        GoalCategory.EDUCATION -> DayflowPalette.IndigoAccent
        GoalCategory.LANGUAGE_LEARNING -> Color(0xFFC084FC)
        GoalCategory.FINANCE -> Color(0xFF38BDF8)
        GoalCategory.HEALTH_FITNESS -> Color(0xFF2DD4BF)
        GoalCategory.PERSONAL_DEVELOPMENT -> DayflowPalette.VioletAccent
        GoalCategory.OTHER -> Color(0xFFF472B6)
    }

    fun journalMoodColor(mood: JournalMood): Color = when (mood) {
        JournalMood.EXCELLENT -> DayflowPalette.SuccessEmerald
        JournalMood.GOOD -> DayflowPalette.CyanAccent
        JournalMood.NORMAL -> DayflowPalette.IndigoAccent
        JournalMood.BAD -> DayflowPalette.WarningAmber
        JournalMood.TERRIBLE -> DayflowPalette.DangerRose
    }

    fun journalCategoryColor(category: JournalCategory): Color = when (category) {
        JournalCategory.PERSONAL -> DayflowPalette.VioletAccent
        JournalCategory.WORK -> DayflowPalette.ElectricBlue
        JournalCategory.STUDY -> DayflowPalette.IndigoAccent
        JournalCategory.PROGRAMMING -> DayflowPalette.CyanAccent
        JournalCategory.HEALTH -> DayflowPalette.SuccessEmerald
        JournalCategory.GRATITUDE -> DayflowPalette.WarningAmber
        JournalCategory.MINDSET -> Color(0xFF2DD4BF)
        JournalCategory.OTHER -> Color(0xFFF472B6)
    }

    fun goalIcon(category: GoalCategory): ImageVector = when (category) {
        GoalCategory.PERSONAL_DEVELOPMENT -> Icons.Rounded.AutoAwesome
        GoalCategory.EDUCATION -> Icons.Rounded.School
        GoalCategory.CAREER -> Icons.Rounded.Work
        GoalCategory.PROGRAMMING -> Icons.Rounded.Code
        GoalCategory.FINANCE -> Icons.Rounded.AccountBalanceWallet
        GoalCategory.HEALTH_FITNESS -> Icons.Rounded.FitnessCenter
        GoalCategory.LANGUAGE_LEARNING -> Icons.Rounded.Translate
        GoalCategory.OTHER -> Icons.Rounded.TrackChanges
    }

    fun activityIcon(category: ActivityCategory): ImageVector = when (category) {
        ActivityCategory.Personal -> Icons.Rounded.Person
        ActivityCategory.Study -> Icons.Rounded.School
        ActivityCategory.Work -> Icons.Rounded.Work
        ActivityCategory.Programming -> Icons.Rounded.Code
        ActivityCategory.Health -> Icons.Rounded.Favorite
        ActivityCategory.Worship -> Icons.Rounded.SelfImprovement
        ActivityCategory.Exercise -> Icons.Rounded.FitnessCenter
        ActivityCategory.Rest -> Icons.Rounded.Bedtime
        ActivityCategory.Other -> Icons.Rounded.MoreHoriz
    }

    fun activityPriorityColor(priority: ActivityPriority): Color = when (priority) {
        ActivityPriority.High -> DayflowPalette.WarningAmber
        ActivityPriority.Medium -> DayflowPalette.CyanAccent
        ActivityPriority.Low -> DayflowPalette.MutedGray
    }

    fun taskPriorityColor(priority: TaskPriority): Color = when (priority) {
        TaskPriority.Urgent -> DayflowPalette.DangerRose
        TaskPriority.High -> DayflowPalette.WarningAmber
        TaskPriority.Medium -> DayflowPalette.CyanAccent
        TaskPriority.Low -> DayflowPalette.MutedGray
    }

    fun goalPriorityColor(priority: GoalPriority): Color = when (priority) {
        GoalPriority.Urgent -> DayflowPalette.DangerRose
        GoalPriority.High -> DayflowPalette.WarningAmber
        GoalPriority.Medium -> DayflowPalette.CyanAccent
        GoalPriority.Low -> DayflowPalette.MutedGray
    }

    fun taskStatusColor(status: TaskStatus): Color = when (status) {
        TaskStatus.TODO -> DayflowPalette.MutedGray
        TaskStatus.IN_PROGRESS -> DayflowPalette.ElectricBlue
        TaskStatus.COMPLETED -> DayflowPalette.CyanAccent
    }

    fun goalStatusColor(status: GoalStatus): Color = when (status) {
        GoalStatus.NOT_STARTED -> DayflowPalette.MutedGray
        GoalStatus.IN_PROGRESS -> DayflowPalette.ElectricBlue
        GoalStatus.COMPLETED -> DayflowPalette.SuccessEmerald
        GoalStatus.ON_HOLD -> DayflowPalette.WarningAmber
    }
}
