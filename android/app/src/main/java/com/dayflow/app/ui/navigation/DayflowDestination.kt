package com.dayflow.app.ui.navigation

import androidx.annotation.StringRes
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.SpaceDashboard
import androidx.compose.material.icons.rounded.TaskAlt
import androidx.compose.material.icons.rounded.TrackChanges
import androidx.compose.ui.graphics.vector.ImageVector
import com.dayflow.app.R
import com.dayflow.app.data.model.DayflowRoute

data class DayflowNavItem(
    val route: DayflowRoute,
    @StringRes val labelRes: Int,
    val icon: ImageVector,
    val primaryBottomBar: Boolean
)

object DayflowDestinations {
    val all: List<DayflowNavItem> = listOf(
        DayflowNavItem(
            route = DayflowRoute.Dashboard,
            labelRes = R.string.nav_dashboard,
            icon = Icons.Rounded.SpaceDashboard,
            primaryBottomBar = true
        ),
        DayflowNavItem(
            route = DayflowRoute.Schedule,
            labelRes = R.string.nav_schedule,
            icon = Icons.Rounded.CalendarMonth,
            primaryBottomBar = true
        ),
        DayflowNavItem(
            route = DayflowRoute.Tasks,
            labelRes = R.string.nav_tasks,
            icon = Icons.Rounded.TaskAlt,
            primaryBottomBar = true
        ),
        DayflowNavItem(
            route = DayflowRoute.Habits,
            labelRes = R.string.nav_habits,
            icon = Icons.Rounded.AutoAwesome,
            primaryBottomBar = true
        ),
        DayflowNavItem(
            route = DayflowRoute.Goals,
            labelRes = R.string.nav_goals,
            icon = Icons.Rounded.TrackChanges,
            primaryBottomBar = false
        ),
        DayflowNavItem(
            route = DayflowRoute.Analytics,
            labelRes = R.string.nav_analytics,
            icon = Icons.Rounded.BarChart,
            primaryBottomBar = false
        ),
        DayflowNavItem(
            route = DayflowRoute.Journal,
            labelRes = R.string.nav_journal,
            icon = Icons.Rounded.MenuBook,
            primaryBottomBar = false
        ),
        DayflowNavItem(
            route = DayflowRoute.Settings,
            labelRes = R.string.nav_settings,
            icon = Icons.Rounded.Settings,
            primaryBottomBar = false
        )
    )

    val primaryBottomItems: List<DayflowNavItem> = all.filter { it.primaryBottomBar }
    val secondaryMoreItems: List<DayflowNavItem> = all.filterNot { it.primaryBottomBar }
}
