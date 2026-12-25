buildscript {
    // GeckoView ships Kotlin 2.4 libraries, newer than the compiler bundled with the Android plugin.
    dependencies { classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:2.4.21") }
}
plugins {
    id("com.android.application") version "9.2.0" apply false
}
