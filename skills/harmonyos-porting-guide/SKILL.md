---
name: harmonyos-porting-guide
description: >
  Guides porting existing Flutter, Android, or React Native applications to HarmonyOS NEXT
  (ArkTS / oh-package.json5 / OpenHarmony Flutter). Covers plugin gap audits, permission and
  signing differences, WebView/push/payment replacements, and staged verification. Use when
  adapting a mobile app for HarmonyOS NEXT.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: harmonyos
---

# HarmonyOS NEXT Porting Guide

Provides a disciplined engineering checklist for porting existing Flutter, Android, or React Native apps to HarmonyOS NEXT without getting stuck halfway on unsupported native plugins.

## Step 1: Audit Native Plugin & SDK Coverage BEFORE Coding

90% of HarmonyOS NEXT porting delays come from third-party native plugins rather than UI code. Classify every dependency into 3 buckets:
1. **Pure Dart / JS**: Works out of the box once the runtime toolchain builds.
2. **Official / Community HarmonyOS-adapted plugins**: Check OpenHarmony-TPC (`flutter_packages` / `ohpm` registry) for verified `ohos` platform folders.
3. **Unadapted native SDKs (Push, Maps, Payments, Biometrics, Analytics, WebRTC)**: Budget explicit platform-channel / ArkTS bridge wrappers early.

## Step 2: Platform Boundary Mapping

Consult `references/harmonyos-mapping.md` for key structural equivalents:
- **Manifest & Permissions**: `AndroidManifest.xml` -> `module.json5` (`requestPermissions` with explicit `reason` and `usedScene` strings for user-grant permissions).
- **App Identity & Signing**: Android Keystore -> AppGallery Connect `.p7b` profile + `.p12` / `.cer` via DevEco Studio Signing Configs.
- **Storage & Sandbox**: Use `context.filesDir` / `context.cacheDir` and `@ohos.data.preferences` / RelationalStore (`@ohos.data.relationalStore`) instead of raw filesystem paths.
- **Push & Payments**: Replace Firebase Cloud Messaging (FCM) with HarmonyOS Push Kit; replace Google Play Billing with IAP Kit / Huawei Payment or compliant domestic SDKs.

## Step 3: Staged Verification Gate

1. **Stage 1 (Shell Boot)**: Verify clean build (`hvigorw assembleHap` or `flutter build hap`) and launch into home screen on HarmonyOS emulator or real device.
2. **Stage 2 (Core Platform Bridges)**: Smoke-test login, secure storage, network HTTPS/TLS, image picker/camera, and push notifications.
3. **Stage 3 (AppGallery Preflight)**: Confirm privacy popup consent precedes all SDK initialization, verify 64-bit native `.so` alignment (`arm64-v8a`), and check dark mode + foldable/tablet adaptive layouts.
