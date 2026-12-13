# React Native New Architecture Compatibility Reference

| Legacy Library | Recommended Replacement | Migration Notes |
| :--- | :--- | :--- |
| `react-native-fast-image` | `expo-image` or `@d11/react-native-fast-image` | Original repo is unmaintained; `expo-image` works in bare RN via `expo-modules-core`. |
| `react-native-camera` | `react-native-vision-camera` (v4+) | Full JSI/Frame Processor support; update Android/iOS camera permissions. |
| `react-native-splash-screen` | `react-native-bootsplash` | Uses official Android 12+ `SplashScreen` API and prevents double-splash flash. |
| `@react-native-community/async-storage` | `@react-native-async-storage/async-storage` (v2+) | Drop-in import rename; ships TurboModule spec. |
| `react-native-reanimated` (<3.16) | `react-native-reanimated` (3.16+ / 4.x) | Verify Babel plugin ordering (`react-native-reanimated/plugin` MUST remain last). |
| `react-native-gesture-handler` (<2.20) | `react-native-gesture-handler` (2.20+) | Wrap app root with `<GestureHandlerRootView style={{ flex: 1 }}>`. |
