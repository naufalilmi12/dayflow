# DAYFLOW Android Release R8 / ProGuard Rules

# Preserve Kotlin metadata & Coroutines exceptions/debug metadata cleanly
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keep class kotlin.Metadata { *; }

# Preserve BroadcastReceiver referenced in AndroidManifest.xml
-keep public class com.dayflow.app.notifications.DayflowReminderReceiver {
    public <init>();
    public void onReceive(android.content.Context, android.content.Intent);
}

# Preserve Room Database, generated implementations, entities & DAOs
-keep class * extends androidx.room.RoomDatabase
-keep @androidx.room.Entity class * { *; }
-keep @androidx.room.Dao interface * { *; }
-keep class com.dayflow.app.data.local.** { *; }
-dontwarn androidx.room.paging.**

# Preserve DataStore Preferences & Protobuf runtime
-keep class * extends androidx.datastore.preferences.protobuf.GeneratedMessageLite { *; }

# Strip debug/verbose Log calls in release APK
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
    public static int i(...);
}
