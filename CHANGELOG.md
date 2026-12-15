# Changelog

All notable changes to **Awesome Mobile Agent Skills** will be documented in this file.

## [1.2.0] - 2026-12-15

### Added
- **Standalone Zero-Dep CLI (`bin/cli.mjs` / `mobile-audit`)**: Run `npx github:crazycodeboy/awesome-mobile-agent-skills .` directly on any Flutter, React Native, Android, or iOS app with zero cloning and zero npm dependencies. Supports colored terminal output, `--only`, `--strict`, `--skills`, `--json`, and auto-suggests the exact `npx skills add` flags matching detected issues.
- **Cross-Platform Packaging Hygiene**: Added `.gitattributes` enforcing LF line endings for executable `.mjs` scripts, clean `package.json` `files` whitelist (~25 KB tarball), and `.github/workflows/publish-npm.yml`.

## [1.1.0] - 2026-12-14

### Added
- **Unified Zero-Dependency Auditor (`scripts/audit-all.mjs`)**: One command (`node scripts/audit-all.mjs <dir>`) that auto-detects Flutter / React Native / Android / iOS stacks and chains every matching auditor with `--json` and `--strict` CI gate support.
- **Real-World Open-Source Benchmarks (`benchmarks/real-project-evals.md`)**: Reproducible audit results verified against `crazycodeboy/TakePhoto` (`v4.1.0` vs `v5.0.0`), `crazycodeboy/GitHubPopular`, and `roughike/inKino/mobile`.
- **Verified `npx skills add` Compatibility**: End-to-end tested discovery and copy-install across both `crazycodeboy/awesome-mobile-agent-skills` and the native 301 redirect alias `crazycodeboy/mobile-agent-skills`.
- **Interactive Web Catalog on Custom Domain**: Live at `https://skills.geekailab.com` with enforced HTTPS.

## [1.0.0] - 2026-12-14

### Added
- **Smart Stack Router (`mobile-skill-router`)**: Zero-dependency `detect-stack.mjs` that fingerprints Flutter, React Native, Android, iOS, HarmonyOS, and Mobile AI SDKs and loads only the minimal 1–3 matching skills.
- **Flutter Engineering (3 skills)**: `flutter-dep-doctor` (`pubcheck.mjs` covering 18+ discontinued packages & Dart SDK floors), `flutter-ui-native-polish`, `flutter-perf-jank-audit` (`audit-dart-perf.mjs`).
- **React Native Engineering (3 skills)**: `rn-new-arch-migrator` (`check-rn-compat.mjs`), `rn-native-bridge-guard`, `rn-bundle-size-diet` (`audit-rn-assets.mjs`).
- **Android & iOS Native (3 skills)**: `android-gradle-r8-guard` (`check-proguard.mjs`), `ios-signing-xcode-doctor` (`check-privacy-manifest.mjs`), `mobile-device-test-harness`.
- **Release, Mobile AI & HarmonyOS (3 skills)**: `app-store-release-preflight` (`preflight-scan.mjs`), `mobile-ai-sdk-integrator`, `harmonyos-porting-guide`.
- **2026 Multi-Agent Compatibility**: Native `skills.sh.json`, `.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `llms.txt`, and live bilingual GitHub Pages catalog.
- **Automated Verification**: `npm run check` (`validate-skills.mjs` + 10-case fixture test suite in `tests/verify.mjs`) running in GitHub Actions CI.
