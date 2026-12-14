---
name: flutter-dep-doctor
description: >
  Audits Flutter pubspec.yaml dependencies, detects discontinued/legacy packages (connectivity,
  moor, flutter_markdown, uni_links, pedantic, package_info, share, js, etc.), checks Dart SDK
  and null-safety floors, and produces a safe incremental upgrade plan. Use when upgrading an
  older Flutter app, fixing pub get conflicts, or replacing deprecated plugins.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: flutter
---

# Flutter Dependency & Migration Doctor

Prevents blind `flutter pub upgrade --major-versions` disasters when taking over or upgrading real-world Flutter codebases.

## Step 1: Run Deterministic Pubspec Audit

Before touching `pubspec.yaml` or suggesting packages, run the local checker in this skill's `scripts/` directory (e.g., `<skill-dir>/scripts/pubcheck.mjs`, or `skills/flutter-dep-doctor/scripts/pubcheck.mjs` from a repo checkout):

```bash
node <skill-dir>/scripts/pubcheck.mjs path/to/pubspec.yaml
```

This flags:
- Dart SDK lower bounds below `2.12.0` (pre-null-safety — cannot be fixed by merely editing the version string) or below `3.0.0` (Dart 3 patterns/records/sound null safety).
- 18+ discontinued or superseded packages with exact modern replacements and migration traps (see `references/deprecated-packages.md`).
- Unpinned `any` dependencies and legacy `git:` overrides that block reproducible CI builds.

## Step 2: Safe Incremental Migration Protocol

1. **Check null-safety boundary first**: If `environment.sdk` lower bound `< 2.12.0`, stop and plan a dedicated null-safety migration branch before upgrading Flutter plugins.
2. **Swap discontinued packages one functional group at a time**:
   - Network/connectivity (`connectivity` -> `connectivity_plus`): return type changed from single `ConnectivityResult` to `List<ConnectivityResult>` in v6+.
   - Persistence (`moor` -> `drift`, `moor_generator` -> `drift_dev`): verify opening a copy of an existing production SQLite DB file before shipping.
   - Deep links (`uni_links` / `firebase_dynamic_links` -> `app_links` + Universal Links / App Links): update `AndroidManifest.xml` & `Associated Domains`.
   - Markdown (`flutter_markdown` -> `flutter_markdown_plus` or `gpt_markdown`): re-check table rendering and link tap handlers.
   - Web JS interop (`js` / `dart:html` -> `package:web` + `dart:js_interop`).
3. **Verify native wrappers after every batch**:
   - Android: check `android/settings.gradle(.kts)` AGP/Kotlin/Gradle versions and `compileSdk` / `namespace` declarations (`android-gradle-r8-guard`).
   - iOS: check `ios/Podfile` `platform :ios` floor and run `pod repo update && pod install`.

## Step 3: Required Verification Gate

Never declare an upgrade complete after `flutter pub get` alone. Verify:
1. `dart analyze` exits with 0 errors.
2. `flutter test` passes existing unit/widget tests.
3. At least one target build succeeds (`flutter build apk --debug` or `flutter build ios --no-codesign`).
4. Smoke-test each migrated plugin's runtime behavior (see `references/deprecated-packages.md` verification column).
