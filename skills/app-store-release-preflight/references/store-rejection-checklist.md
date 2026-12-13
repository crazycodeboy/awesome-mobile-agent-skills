# App Store & Google Play Human Review Checklist

## Apple App Store (Top Rejection Reasons)
- [ ] **Guideline 2.1 (Completeness)**: Zero placeholder text, broken links, or crashes on iPad if iPad is enabled in `TARGETED_DEVICE_FAMILY`.
- [ ] **Guideline 3.1.1 (IAP)**: Visible "Restore Purchases" action + clear auto-renewal subscription pricing/terms.
- [ ] **Guideline 4.8 (Sign in with Apple)**: Present whenever Google/WeChat/other third-party login is offered.
- [ ] **Guideline 5.1.1(v) (Account Deletion)**: Self-service account deletion inside app settings.
- [ ] **ITMS-91053**: `PrivacyInfo.xcprivacy` covers app & third-party SDK Required Reason APIs.

## Google Play (Top Policy Rejections)
- [ ] `targetSdk` meets current year minimum (API 35+).
- [ ] Data Safety form matches actual SDK telemetry (Firebase, Sentry, AdMob, Push).
- [ ] Photo Picker used instead of broad `READ_MEDIA_IMAGES` / `MANAGE_EXTERNAL_STORAGE` unless core file-manager app.
- [ ] External web account-deletion URL provided in Play Console.
