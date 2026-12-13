---
name: rn-native-bridge-guard
description: >
  Hardens React Native native modules (TurboModules, JSI, Kotlin/Swift bridges), splash-screen
  startup handoffs, Android/iOS runtime permissions, and Activity/UIViewController lifecycle safety.
  Use when writing custom native modules or debugging native crashes, white screens, or thread bugs.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: react-native
---

# React Native Native Bridge & Lifecycle Guard

Eliminates the most common native-layer crashes in hybrid React Native production apps.

## High-Priority Failure Modes to Audit

1. **Main Thread vs Background Thread Violations**:
   - Android: UI mutations (Dialog, Toast, SplashScreen hide, View updates) MUST run on `UiThreadUtil.runOnUiThread(...)`. Never block the JS/main thread with disk or network I/O.
   - iOS: Any `UIKit` call MUST dispatch to `DispatchQueue.main.async`.
2. **Activity / Context Lifecycle Nullability (Android)**:
   - `reactApplicationContext.currentActivity` CAN be `null` (during backgrounding, config changes, or early startup). Always guard with `val activity = currentActivity ?: return promise.reject("NO_ACTIVITY", ...)`.
   - Never hold a strong static reference to an `Activity` (classic memory leak on rotation or finish); use `WeakReference<Activity>` or clear references in `LifecycleEventListener.onHostDestroy`.
3. **Splash Screen & White-Screen Flash Prevention**:
   - On Android 12+, configure `Theme.SplashScreen` (`androidx.core:core-splashscreen`) and call `installSplashScreen()` BEFORE `super.onCreate(null)` in `MainActivity`.
   - Keep splash visible with `setKeepOnScreenCondition` until initial JS/auth state hydrates, with a hard fallback timeout (e.g., 5s) so a JS boot error never freezes the app forever.
4. **Promise Double-Resolution Crashes**:
   - Resolving or rejecting a React Native `Promise` twice throws a fatal `IllegalStateException` on Android. Track completion with an `AtomicBoolean` guard inside async callbacks and `ActivityEventListener`.
5. **Typed TurboModule Specs**:
   - Keep TypeScript `Native*.ts` Codegen specs strictly typed (no `any` or untyped nested maps where Codegen expects explicit interfaces). Re-run Codegen whenever method signatures change.

See `references/bridge-pitfalls.md` for copy-ready safe Kotlin/Swift lifecycle patterns.
