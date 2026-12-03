package com.dayflow.app.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.dayflow.app.data.model.AccentColorPreference
import com.dayflow.app.data.model.AuthProvider
import com.dayflow.app.data.model.AuthSession
import com.dayflow.app.data.model.LayoutDensityPreference
import com.dayflow.app.data.model.NotificationPreferences
import com.dayflow.app.data.model.NotificationSoundPreference
import com.dayflow.app.data.model.SessionLockTimeout
import com.dayflow.app.data.model.ThemeModePreference
import com.dayflow.app.security.DayflowEncryptor
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import org.json.JSONObject
import java.io.IOException

private val Context.dayflowDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "dayflow_app_preferences"
)

data class StoredAppPreferences(
    val themeMode: ThemeModePreference = ThemeModePreference.DARK,
    val accentColor: AccentColorPreference = AccentColorPreference.ELECTRIC,
    val layoutDensity: LayoutDensityPreference = LayoutDensityPreference.COMFORTABLE,
    val sessionLockTimeout: SessionLockTimeout = SessionLockTimeout.MIN_5,
    val dailyFocusTargetHours: Float = 6.0f,
    val notifications: NotificationPreferences = NotificationPreferences(),
    val encryptedSessionBlob: String = "",
    val isSessionLocked: Boolean = false,
    val lastBackgroundEpochMs: Long = 0L
)

/**
 * DataStore Preferences wrapper managing reactive app settings and encrypted local session state.
 */
class DayflowPreferencesDataStore(
    private val context: Context,
    private val encryptor: DayflowEncryptor
) {
    private object Keys {
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val ACCENT_COLOR = stringPreferencesKey("accent_color")
        val LAYOUT_DENSITY = stringPreferencesKey("layout_density")
        val SESSION_LOCK_TIMEOUT = stringPreferencesKey("session_lock_timeout")
        val FOCUS_TARGET_HOURS = floatPreferencesKey("daily_focus_target_hours")

        val NOTIF_SCHEDULE = booleanPreferencesKey("notif_schedule")
        val NOTIF_TASK = booleanPreferencesKey("notif_task")
        val NOTIF_HABIT = booleanPreferencesKey("notif_habit")
        val NOTIF_GOAL = booleanPreferencesKey("notif_goal")
        val NOTIF_JOURNAL = booleanPreferencesKey("notif_journal")
        val NOTIF_TIME_MINS = intPreferencesKey("notif_time_minutes")
        val NOTIF_SOUND = stringPreferencesKey("notif_sound")

        val ENCRYPTED_SESSION = stringPreferencesKey("encrypted_session_blob")
        val SESSION_LOCKED = booleanPreferencesKey("session_locked")
        val LAST_BACKGROUND_MS = longPreferencesKey("last_background_epoch_ms")
    }

    val preferencesFlow: Flow<StoredAppPreferences> = context.dayflowDataStore.data
        .catch { err ->
            if (err is IOException) {
                emit(emptyPreferences())
            } else {
                throw err
            }
        }
        .map { prefs ->
        StoredAppPreferences(
            themeMode = enumOrDefault(prefs[Keys.THEME_MODE], ThemeModePreference.DARK),
            accentColor = enumOrDefault(prefs[Keys.ACCENT_COLOR], AccentColorPreference.ELECTRIC),
            layoutDensity = enumOrDefault(prefs[Keys.LAYOUT_DENSITY], LayoutDensityPreference.COMFORTABLE),
            sessionLockTimeout = enumOrDefault(prefs[Keys.SESSION_LOCK_TIMEOUT], SessionLockTimeout.MIN_5),
            dailyFocusTargetHours = prefs[Keys.FOCUS_TARGET_HOURS] ?: 6.0f,
            notifications = NotificationPreferences(
                scheduleReminder = prefs[Keys.NOTIF_SCHEDULE] ?: true,
                taskReminder = prefs[Keys.NOTIF_TASK] ?: true,
                habitReminder = prefs[Keys.NOTIF_HABIT] ?: true,
                goalReminder = prefs[Keys.NOTIF_GOAL] ?: true,
                dailyReviewReminder = prefs[Keys.NOTIF_JOURNAL] ?: false,
                reminderTimeMinutes = prefs[Keys.NOTIF_TIME_MINS] ?: (20 * 60),
                soundPreference = enumOrDefault(prefs[Keys.NOTIF_SOUND], NotificationSoundPreference.CHIME)
            ),
            encryptedSessionBlob = prefs[Keys.ENCRYPTED_SESSION] ?: "",
            isSessionLocked = prefs[Keys.SESSION_LOCKED] ?: false,
            lastBackgroundEpochMs = prefs[Keys.LAST_BACKGROUND_MS] ?: 0L
        )
    }

    suspend fun saveSession(session: AuthSession) {
        val json = JSONObject().apply {
            put("userId", session.userId)
            put("fullName", session.fullName)
            put("email", session.email)
            put("provider", session.provider.name)
            put("sessionTokenHash", session.sessionTokenHash)
            put("lastActiveEpochMs", session.lastActiveEpochMs)
        }.toString()
        val encrypted = encryptor.encrypt(json)
        context.dayflowDataStore.edit { prefs ->
            prefs[Keys.ENCRYPTED_SESSION] = encrypted
            prefs[Keys.SESSION_LOCKED] = false
            prefs[Keys.LAST_BACKGROUND_MS] = System.currentTimeMillis()
        }
    }

    suspend fun readSession(): AuthSession? {
        val blob = preferencesFlow.first().encryptedSessionBlob
        if (blob.isBlank()) return null
        val decrypted = encryptor.decrypt(blob)
        if (decrypted.isBlank()) {
            clearSession()
            return null
        }
        return runCatching {
            val obj = JSONObject(decrypted)
            val userId = obj.optString("userId").trim()
            if (userId.isEmpty()) return null
            AuthSession(
                userId = userId,
                fullName = obj.optString("fullName", "DAYFLOW User"),
                email = obj.optString("email", ""),
                provider = enumOrDefault(obj.optString("provider"), AuthProvider.LOCAL_REGISTERED_ACCOUNT),
                sessionTokenHash = obj.optString("sessionTokenHash", ""),
                lastActiveEpochMs = obj.optLong("lastActiveEpochMs", System.currentTimeMillis())
            )
        }.getOrNull()
    }

    suspend fun clearSession() {
        context.dayflowDataStore.edit { prefs ->
            prefs.remove(Keys.ENCRYPTED_SESSION)
            prefs[Keys.SESSION_LOCKED] = false
            prefs[Keys.LAST_BACKGROUND_MS] = 0L
        }
    }

    suspend fun setSessionLocked(locked: Boolean) {
        context.dayflowDataStore.edit { prefs ->
            prefs[Keys.SESSION_LOCKED] = locked
            if (!locked) {
                prefs[Keys.LAST_BACKGROUND_MS] = System.currentTimeMillis()
            }
        }
    }

    suspend fun recordBackgroundTimestamp(timestampMs: Long) {
        context.dayflowDataStore.edit { prefs ->
            prefs[Keys.LAST_BACKGROUND_MS] = timestampMs
        }
    }

    suspend fun saveAppearance(
        themeMode: ThemeModePreference,
        accentColor: AccentColorPreference,
        layoutDensity: LayoutDensityPreference,
        sessionLockTimeout: SessionLockTimeout
    ) {
        context.dayflowDataStore.edit { prefs ->
            prefs[Keys.THEME_MODE] = themeMode.name
            prefs[Keys.ACCENT_COLOR] = accentColor.name
            prefs[Keys.LAYOUT_DENSITY] = layoutDensity.name
            prefs[Keys.SESSION_LOCK_TIMEOUT] = sessionLockTimeout.name
        }
    }

    suspend fun saveDailyFocusTargetHours(hours: Float) {
        context.dayflowDataStore.edit { prefs ->
            prefs[Keys.FOCUS_TARGET_HOURS] = hours.coerceIn(1f, 16f)
        }
    }

    suspend fun saveNotificationPreferences(notif: NotificationPreferences) {
        context.dayflowDataStore.edit { prefs ->
            prefs[Keys.NOTIF_SCHEDULE] = notif.scheduleReminder
            prefs[Keys.NOTIF_TASK] = notif.taskReminder
            prefs[Keys.NOTIF_HABIT] = notif.habitReminder
            prefs[Keys.NOTIF_GOAL] = notif.goalReminder
            prefs[Keys.NOTIF_JOURNAL] = notif.dailyReviewReminder
            prefs[Keys.NOTIF_TIME_MINS] = notif.reminderTimeMinutes
            prefs[Keys.NOTIF_SOUND] = notif.soundPreference.name
        }
    }

    private inline fun <reified T : Enum<T>> enumOrDefault(raw: String?, fallback: T): T =
        enumValues<T>().firstOrNull { it.name.equals(raw, ignoreCase = true) } ?: fallback
}
