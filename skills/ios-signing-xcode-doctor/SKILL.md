---
name: ios-signing-xcode-doctor
description: >
  Diagnoses Xcode code signing and Provisioning Profile failures, resolves CocoaPods vs Swift
  Package Manager (SPM) dependency conflicts, and audits Apple PrivacyInfo.xcprivacy Required
  Reason API compliance via scripts/check-privacy-manifest.mjs. Use when iOS archive/TestFlight
  uploads fail or Apple flags missing privacy manifests.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: ios
---

# iOS Signing, Xcode & Privacy Manifest Doctor

Stops hours of blind DerivedData deletion by isolating exact signing, SPM/CocoaPods, and Apple Privacy Manifest root causes.

## Step 1: Audit Apple Required Reason APIs & `PrivacyInfo.xcprivacy`

Run the privacy manifest auditor in this skill's `scripts/` directory (e.g., `<skill-dir>/scripts/check-privacy-manifest.mjs`, or `skills/ios-signing-xcode-doctor/scripts/check-privacy-manifest.mjs` from a repo checkout):

```bash
node <skill-dir>/scripts/check-privacy-manifest.mjs .
```

The checker scans Swift/ObjC/C++ sources for Apple Required Reason APIs (`UserDefaults`, `fileModificationDate` / `fileCreationDate`, `systemUptime`, `volumeAvailableCapacity`) and checks whether `PrivacyInfo.xcprivacy` exists and declares the corresponding `NSPrivacyAccessedAPICategory*` keys. Missing entries cause **ITMS-91053** App Store Connect rejections.

## Step 2: Code Signing & Provisioning Triage

1. **Check the exact signing triangle**:
   - `PRODUCT_BUNDLE_IDENTIFIER` in target Build Settings matches the App ID in Apple Developer Portal.
   - `DEVELOPMENT_TEAM` matches the signing certificate (`security find-identity -v -p codesigning`).
   - Capabilities in `*.entitlements` (Push, Associated Domains, App Groups, Sign in with Apple) exist on the Provisioning Profile.
2. **CI vs Local Signing**:
   - Local development: Automatic signing (`CODE_SIGN_STYLE = Automatic`).
   - CI archives: Manual signing with explicit `PROVISIONING_PROFILE_SPECIFIER`, imported `.p12` into a temporary keychain, and `xcodebuild -exportArchive` with a checked-in `ExportOptions.plist`.

## Step 3: CocoaPods vs SPM Conflict Resolution

- Never add the same SDK (e.g., Firebase, Sentry, Lottie) via **both** CocoaPods and Swift Package Manager—it causes duplicate symbol linker errors (`duplicate symbol '_OBJC_CLASS_...'`).
- When CocoaPods pods break after Xcode upgrades: inspect `ios/Podfile` `platform :ios` floor (align with >= 14.0/15.0), clear `ios/Pods` and `Podfile.lock` selectively, and run `bundle exec pod install --repo-update`.
- Check for sandbox script errors (`Sandbox: rsync deny file-read-data`): verify `ENABLE_USER_SCRIPT_SANDBOXING = NO` only when third-party legacy build phases cannot yet declare input/output file lists.
