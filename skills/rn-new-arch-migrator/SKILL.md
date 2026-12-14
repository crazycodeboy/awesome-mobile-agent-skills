---
name: rn-new-arch-migrator
description: >
  Audits React Native projects for New Architecture (Fabric, TurboModules, Bridgeless) readiness.
  Runs scripts/check-rn-compat.mjs against package.json, android/gradle.properties, and ios/Podfile
  to flag incompatible legacy libraries, Hermes mismatches, and CocoaPods/Gradle upgrade blockers.
  Use when upgrading React Native (0.76+/0.8x) or enabling newArchEnabled=true.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: react-native
---

# React Native New Architecture Migrator

Guides safe migration from Legacy Bridge to Fabric + TurboModules + Bridgeless without breaking Android/iOS native builds.

## Step 1: Run Deterministic Readiness Audit

Run the readiness checker in this skill's `scripts/` directory (e.g., `<skill-dir>/scripts/check-rn-compat.mjs`, or `skills/rn-new-arch-migrator/scripts/check-rn-compat.mjs` from a repo checkout):

```bash
node <skill-dir>/scripts/check-rn-compat.mjs .
```

The checker inspects:
- `package.json`: `react-native` version, Expo SDK presence, and legacy/deprecated native packages (e.g., `@react-native-community/async-storage`, `react-native-splash-screen`, `react-native-gesture-handler < 2`, `react-native-reanimated < 3`, `react-native-screens < 3.30`, `react-native-vector-icons` legacy setups).
- `android/gradle.properties`: `newArchEnabled` and `hermesEnabled` flags.
- `ios/Podfile`: `RCT_NEW_ARCH_ENABLED` overrides, `use_frameworks!`, and minimum iOS deployment target.

## Step 2: Migration Sequence (Order Matters)

1. **Upgrade to a New-Arch-baseline RN version first** (0.76+ enables New Arch by default; keep Hermes enabled).
2. **Replace unmaintained legacy native packages** (see `references/new-arch-compat-matrix.md`) BEFORE flipping `newArchEnabled=true`.
3. **Verify Codegen outputs cleanly**:
   - Android: `cd android && ./gradlew generateCodegenArtifactsFromSchema`
   - iOS: `cd ios && bundle exec pod install`
4. **Test the Interop Layer explicitly**:
   - Legacy ViewManagers and NativeModules can run under the interop layer temporarily, but test every native screen transition, modal, WebView, camera, and push notification on **both** Android and iOS release builds.
5. **Audit `UIManager.dispatchViewManagerCommand` & `findNodeHandle`**: Replace deprecated calls with modern `ref` methods supported by Fabric components.

## Step 3: Verification Gate

- Clean Android release build: `cd android && ./gradlew assembleRelease`
- Clean iOS build: `xcodebuild` / Archive with zero Codegen or missing-header errors.
- Cold-launch app on both platforms and verify zero RedBox / `Invariant Violation: TurboModuleRegistry.getEnforcing(...) could not be found` crashes.
