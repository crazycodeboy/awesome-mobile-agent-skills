---
name: app-store-release-preflight
description: >
  Catches Apple App Store and Google Play rejection risks before uploading a release build.
  Runs scripts/preflight-scan.mjs on AndroidManifest.xml, Info.plist, build.gradle, and source
  configs to detect cleartext HTTP, debuggable flags, low targetSdk, missing iOS usage
  descriptions, localhost endpoints, and hardcoded secrets. Use before every production submission.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: cross-platform
---

# App Store & Google Play Release Preflight

Eliminates avoidable 2–5 day review rejections by auditing binary manifests, permissions, and security flags deterministically before archiving.

## Step 1: Run Deterministic Preflight Scanner

Run the preflight scanner in this skill's `scripts/` directory (e.g., `<skill-dir>/scripts/preflight-scan.mjs`, or `skills/app-store-release-preflight/scripts/preflight-scan.mjs` from a repo checkout):

```bash
node <skill-dir>/scripts/preflight-scan.mjs .
```

The scanner catches:
- **Android**: `android:debuggable="true"`, `android:usesCleartextTraffic="true"`, `targetSdk < 35`, overly broad `READ_EXTERNAL_STORAGE` / `MANAGE_EXTERNAL_STORAGE` permissions without Photo Picker justification.
- **iOS**: Blank or placeholder `NS*UsageDescription` strings in `Info.plist`, `NSAllowsArbitraryLoads = true` (ATS disabled globally), missing `PrivacyInfo.xcprivacy`.
- **Cross-Platform Security**: Leftover `http://localhost` / `127.0.0.1` production endpoints and hardcoded API key patterns (`sk-...`, `AIza...`, `ghp_...`) inside client source code.

## Step 2: Policy & Human Review Checks (Cannot Be Auto-Scanned)

Consult `references/store-rejection-checklist.md` and confirm with the maintainer:
1. **Account Deletion (Guideline 5.1.1(v) / Google Play)**: If the app allows creating an account, an in-app permanent account deletion flow MUST exist (and an external web deletion link for Google Play).
2. **Sign in with Apple (Guideline 4.8)**: Mandatory on iOS if the app offers any third-party social login (Google, WeChat, Facebook).
3. **Demo Reviewer Credentials**: Provide a working, pre-populated non-2FA test account in App Store Connect / Play Console whenever features sit behind login or paywalls.
4. **In-App Purchases & Restore**: Digital subscriptions/features unlocked inside the app must use StoreKit / Google Play Billing (or compliant regional rules) and expose a visible **Restore Purchases** button.
5. **China App Stores (if distributing in Mainland China)**: Confirm ICP filing (`App 备案号`), privacy policy consent popup **before** initializing any third-party SDK, and target architecture (`arm64-v8a`).
