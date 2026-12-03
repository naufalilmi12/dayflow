import org.gradle.api.GradleException
import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.ksp)
}

val keystorePropsFile = rootProject.file("keystore.properties")
val keystoreProps = Properties().apply {
    if (keystorePropsFile.exists()) {
        keystorePropsFile.inputStream().use { load(it) }
    }
}

fun resolveSigningValue(propKey: String, envKey: String): String? =
    (keystoreProps.getProperty(propKey) ?: System.getenv(envKey))?.trim()?.takeIf { it.isNotEmpty() }

val releaseStorePath = resolveSigningValue("storeFile", "DAYFLOW_KEYSTORE_PATH")
val releaseStorePassword = resolveSigningValue("storePassword", "DAYFLOW_KEYSTORE_PASSWORD")
val releaseKeyAlias = resolveSigningValue("keyAlias", "DAYFLOW_KEY_ALIAS")
val releaseKeyPassword = resolveSigningValue("keyPassword", "DAYFLOW_KEY_PASSWORD")

android {
    namespace = "com.dayflow.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.dayflow.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        vectorDrawables {
            useSupportLibrary = true
        }
    }

    signingConfigs {
        create("release") {
            if (releaseStorePath != null) {
                storeFile = rootProject.file(releaseStorePath)
            }
            if (releaseStorePassword != null) {
                storePassword = releaseStorePassword
            }
            if (releaseKeyAlias != null) {
                keyAlias = releaseKeyAlias
            }
            if (releaseKeyPassword != null) {
                keyPassword = releaseKeyPassword
            }
            enableV1Signing = true
            enableV2Signing = true
            enableV3Signing = true
        }
    }

    buildTypes {
        getByName("debug") {
            isDebuggable = true
            isMinifyEnabled = false
        }

        getByName("release") {
            isDebuggable = false
            isJniDebuggable = false
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            val releaseConfig = signingConfigs.getByName("release")
            if (releaseConfig.storeFile != null) {
                signingConfig = releaseConfig
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

gradle.taskGraph.whenReady {
    val requiresReleaseSigning = allTasks.any { task ->
        task.name.contains("Release", ignoreCase = true) &&
            (task.name.startsWith("assemble") ||
                task.name.startsWith("bundle") ||
                task.name.startsWith("package"))
    }
    if (requiresReleaseSigning) {
        val missing = buildList {
            if (releaseStorePath == null) add("storeFile / DAYFLOW_KEYSTORE_PATH")
            if (releaseStorePassword == null) add("storePassword / DAYFLOW_KEYSTORE_PASSWORD")
            if (releaseKeyAlias == null) add("keyAlias / DAYFLOW_KEY_ALIAS")
            if (releaseKeyPassword == null) add("keyPassword / DAYFLOW_KEY_PASSWORD")
        }
        if (missing.isNotEmpty()) {
            throw GradleException(
                "DAYFLOW release signing credentials are missing: ${missing.joinToString(", ")}. " +
                    "Copy android/keystore.properties.example to android/keystore.properties (git-ignored) " +
                    "or set the DAYFLOW_KEYSTORE_* environment variables before building a release APK."
            )
        }
        val keystoreFile = rootProject.file(releaseStorePath!!)
        if (!keystoreFile.exists()) {
            throw GradleException("DAYFLOW release keystore file not found at: ${keystoreFile.absolutePath}")
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.core.splashscreen)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons.extended)
    implementation(libs.androidx.navigation.compose)

    // Stage 17: Room Database & DataStore Preferences
    implementation(libs.androidx.room.runtime)
    implementation(libs.androidx.room.ktx)
    ksp(libs.androidx.room.compiler)
    implementation(libs.androidx.datastore.preferences)

    testImplementation(libs.junit)
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.androidx.room.testing)
    testImplementation(libs.org.json)

    debugImplementation(libs.androidx.ui.tooling)
}

ksp {
    arg("room.schemaLocation", "$projectDir/schemas")
}
