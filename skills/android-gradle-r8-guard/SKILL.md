---
name: android-gradle-r8-guard
description: >
  Prevents Android Gradle/AGP build failures, AndroidX migration conflicts, and R8 full-mode
  release crashes (missing keep rules for Gson, Moshi, Retrofit, Kotlinx Serialization, JNI,
  reflection). Includes scripts/check-proguard.mjs to audit Gradle files and proguard-rules.pro.
  Use when upgrading AGP/Gradle, fixing duplicate class errors, or debugging release-only crashes.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: android
---

# Android Gradle, AndroidX & R8 Guard

Catches the exact release-only crashes and legacy Gradle traps that pass debug builds and blow up in production.

## Step 1: Run Deterministic Gradle & R8 Audit

Run the Gradle & R8 checker in this skill's `scripts/` directory (e.g., `<skill-dir>/scripts/check-proguard.mjs`, or `skills/android-gradle-r8-guard/scripts/check-proguard.mjs` from a repo checkout):

```bash
node <skill-dir>/scripts/check-proguard.mjs .
```

The checker scans `build.gradle(.kts)`, `gradle.properties`, and `proguard-rules.pro` for:
- Dead repositories (`jcenter()`) and removed DSL (`compile`, `testCompile`).
- Legacy `android.support.*` dependencies mixed with AndroidX (`android.useAndroidX=true` / `android.enableJetifier`).
- Release builds with `minifyEnabled true` that use reflection-heavy libraries (`gson`, `retrofit`, `moshi`, `room`, `okhttp`) without corresponding `-keep` / `Signature` / `RuntimeVisibleAnnotations` rules in `proguard-rules.pro`.
- Missing `namespace` declaration (mandatory since AGP 8.0+).

## Step 2: R8 Full-Mode Triage Protocol

Since AGP 8+, **R8 Full Mode** is enabled by default (`android.enableR8.fullMode=true`). Debug builds succeed while release builds fail with `ClassCastException`, `NullPointerException`, or empty JSON objects.

1. **Inspect what R8 actually kept**: add `-printconfiguration build/outputs/mapping/release/full-r8-config.txt` temporarily or inspect `mapping.txt`.
2. **Never blanket `-keep class com.yourapp.** { *; }`**: that defeats shrinking. Instead:
   - Annotate serialized DTOs with `@Keep` (`androidx.annotation.Keep`), OR place all API models in a dedicated `*.model.**` package with a tight keep rule (see `references/r8-keep-recipes.md`).
   - Prefer **compile-time codegen** (`kotlinx.serialization` or Moshi KSP) over reflection-based `Gson` whenever refactoring.
3. **Verify library consumer rules**: For Android library modules (`.aar`), ship minimal rules in `consumerProguardFiles("consumer-rules.pro")` and verify with an independent minified consumer APK!

## Step 3: Verification Gate

1. Run `./gradlew :app:assembleRelease` (or `./gradlew :app:minifyReleaseWithR8`).
2. Launch the **release** APK on an emulator/device and exercise network deserialization, local DB reads, and JNI/native callbacks.
3. Confirm mapping file uploads (`mapping.txt`) for Crashlytics / Sentry symbolication.
