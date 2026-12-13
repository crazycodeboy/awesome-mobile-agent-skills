# Android / Flutter to HarmonyOS NEXT Mapping Reference

| Concern | Android / Flutter | HarmonyOS NEXT (ArkTS / OHOS) |
| :--- | :--- | :--- |
| Project Config | `build.gradle.kts` / `pubspec.yaml` | `oh-package.json5` + `build-profile.json5` |
| App Manifest | `AndroidManifest.xml` | `AppScope/app.json5` + `entry/src/main/module.json5` |
| Lifecycle Entry | `Activity` / `Application` | `UIAbility` / `AbilityStage` |
| Key-Value Storage | `SharedPreferences` / DataStore | `@ohos.data.preferences` |
| Local SQL DB | Room / SQLite / Drift | `@ohos.data.relationalStore` |
| Permissions | `uses-permission` + `ActivityResultContracts` | `module.json5` `requestPermissions` + `abilityAccessCtrl.requestPermissionsFromUser` |
| Package Artifact | `.apk` / `.aab` | `.hap` / `.app` (via `hvigorw`) |
| Push Notifications | FCM / Vendor Push | Push Kit (`@kit.PushKit`) |
