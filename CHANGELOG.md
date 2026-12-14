# Changelog

All notable changes to **Awesome Mobile Agent Skills** will be documented in this file.

## [1.0.0] - 2026-12-14

### Added
- **Smart Stack Router (`mobile-skill-router`)**: Zero-dependency `detect-stack.mjs` that fingerprints Flutter, React Native, Android, iOS, HarmonyOS, and Mobile AI SDKs and loads only the minimal 1–3 matching skills.
- **Flutter Engineering (3 skills)**: `flutter-dep-doctor` (`pubcheck.mjs` covering 18+ discontinued packages & Dart SDK floors), `flutter-ui-native-polish`, `flutter-perf-jank-audit` (`audit-dart-perf.mjs`).
- **React Native Engineering (3 skills)**: `rn-new-arch-migrator` (`check-rn-compat.mjs`), `rn-native-bridge-guard`, `rn-bundle-size-diet` (`audit-rn-assets.mjs`).
- **Android & iOS Native (3 skills)**: `android-gradle-r8-guard` (`check-proguard.mjs`), `ios-signing-xcode-doctor` (`check-privacy-manifest.mjs`), `mobile-device-test-harness`.
- **Release, Mobile AI & HarmonyOS (3 skills)**: `app-store-release-preflight` (`preflight-scan.mjs`), `mobile-ai-sdk-integrator`, `harmonyos-porting-guide`.
- **2026 Multi-Agent Compatibility**: Native `skills.sh.json`, `.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `llms.txt`, and live bilingual GitHub Pages catalog.
- **Automated Verification**: `npm run check` (`validate-skills.mjs` + 10-case fixture test suite in `tests/verify.mjs`) running in GitHub Actions CI.
