# Deterministic Verification & Reproducible Benchmarks

Every verification script in **Awesome Mobile Agent Skills** runs locally with **Node.js >= 20 and zero external npm packages**, and is exercised continuously by `tests/verify.mjs` against realistic multi-stack fixtures.

## What Is Automatically Verified on Every Commit (`npm run check`)

| Verification Script | Automated Test Coverage (`tests/verify.mjs`) | Real Hazards Caught Deterministically |
| :--- | :--- | :--- |
| `skills/mobile-skill-router/scripts/detect-stack.mjs` | Flutter, React Native, Android, iOS, HarmonyOS, and hybrid projects | Correctly fingerprints stacks, flags legacy Dart SDK floors, and emits minimal matching skills |
| `skills/flutter-dep-doctor/scripts/pubcheck.mjs` | Legacy pre-null-safety `pubspec.yaml` fixture | Catches `connectivity`, `moor`, `moor_generator`, `flutter_markdown`, `uni_links`, `any` pins, and Dart `<2.12.0` |
| `skills/flutter-perf-jank-audit/scripts/audit-dart-perf.mjs` | Sample `lib/` Dart screen with intentional jank bugs | Catches `shrinkWrap: true`, `readAsStringSync()`, uncached `Image.network()`, and `Opacity()` |
| `skills/rn-new-arch-migrator/scripts/check-rn-compat.mjs` | Legacy RN 0.72 project fixture | Catches `react-native < 0.76`, `react-native-fast-image`, `react-native-camera`, `newArchEnabled=false`, `hermesEnabled=false`, `RCT_NEW_ARCH_ENABLED=0` |
| `skills/rn-bundle-size-diet/scripts/audit-rn-assets.mjs` | Oversized + duplicate asset fixture + Android Gradle | Catches assets >= threshold, exact SHA-256 duplicates, missing `minifyEnabled` / `shrinkResources`, and `moment` bloat |
| `skills/android-gradle-r8-guard/scripts/check-proguard.mjs` | Legacy Gradle + R8/Gson fixture | Catches `jcenter()`, `compile` DSL, `com.android.support`, missing AGP 8 `namespace`, and missing Gson/Retrofit R8 keep rules |
| `skills/ios-signing-xcode-doctor/scripts/check-privacy-manifest.mjs` | Swift file calling `UserDefaults` & `systemUptime` without manifest | Catches missing `NSPrivacyAccessedAPICategoryUserDefaults` & `NSPrivacyAccessedAPICategorySystemBootTime` (ITMS-91053) |
| `skills/app-store-release-preflight/scripts/preflight-scan.mjs` | Multi-platform release fixture with policy violations | Catches `android:debuggable="true"`, `usesCleartextTraffic="true"`, `targetSdk < 35`, weak `NSCameraUsageDescription`, `localhost` URLs, and hardcoded API keys |

## Run Locally on Your Own Mobile Repo

Clone or run directly without installing packages:

```bash
# 1. Fingerprint stack & recommended skills
node skills/mobile-skill-router/scripts/detect-stack.mjs /path/to/your-app

# 2. Run release preflight across Android + iOS + security
node skills/app-store-release-preflight/scripts/preflight-scan.mjs /path/to/your-app

# 3. Verify all built-in skill manifests & test fixtures
npm run check
```
