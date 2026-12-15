<p align="center">
  <img src="assets/banner.svg" width="100%" alt="Awesome Mobile Agent Skills — Production skills, auto stack router & deterministic audit scripts for Flutter, React Native, Android, iOS & HarmonyOS">
</p>

<h1 align="center">Awesome Mobile Agent Skills</h1>

<p align="center">
  <strong>Ship production Flutter, React Native, Android, iOS &amp; HarmonyOS apps with AI coding agents.</strong><br>
  12 focused mobile engineering skills + auto stack router + 8 zero-dependency deterministic audit scripts.<br>
  Built on the open Agent Skills standard (<code>SKILL.md</code>) with plugin manifests for Claude Code, Codex &amp; Cursor.
</p>

<p align="center">
  <strong>English</strong> ·
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="https://skills.geekailab.com">Interactive Catalog</a> ·
  <a href="#quick-install">Quick Install</a> ·
  <a href="#skill-catalog">All 13 Skills</a> ·
  <a href="#cli-scripts">CLI Scripts</a> ·
  <a href="#real-benchmarks">Benchmarks</a>
</p>

<p align="center">
  <a href="https://github.com/crazycodeboy/awesome-mobile-agent-skills/stargazers"><img src="https://img.shields.io/github/stars/crazycodeboy/awesome-mobile-agent-skills?style=flat-square&color=38bdf8" alt="GitHub Stars"></a>
  <a href="https://github.com/crazycodeboy/awesome-mobile-agent-skills/actions/workflows/verify.yml"><img src="https://img.shields.io/github/actions/workflow/status/crazycodeboy/awesome-mobile-agent-skills/verify.yml?style=flat-square&label=tests" alt="CI Tests"></a>
  <img src="https://img.shields.io/badge/Skills-12%20%2B%20Router-10b981?style=flat-square" alt="12 Skills + Router">
  <img src="https://img.shields.io/badge/CLI%20Scripts-8%20Zero--Dep-0ea5e9?style=flat-square" alt="8 Zero-Dep CLI Scripts">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-6366f1?style=flat-square" alt="MIT License"></a>
</p>

---

<a id="quick-install"></a>

## ⚡ Quick Start (No Clone Required)

### Option 1: Audit Your Mobile App in 3 Seconds (Works Even Without an AI Agent)

Run the zero-dependency CLI auditor directly against your Flutter, React Native, Android, or iOS project:

```bash
# Auto-detect stack & run all matching auditors (zero npm dependencies, Node >= 20)
npx github:crazycodeboy/awesome-mobile-agent-skills .

# Filter auditors or enable strict CI gate (exits 1 on any HIGH/FAIL finding)
npx github:crazycodeboy/awesome-mobile-agent-skills ./my-app --only=flutter,preflight --strict
```

### Option 2: Install Agent Skills for Claude Code / Codex / Cursor

```bash
# Install all 12 mobile skills + smart stack router
npx skills add crazycodeboy/awesome-mobile-agent-skills

# Or install a single skill (e.g. Flutter Dependency Doctor or Store Preflight)
npx skills add crazycodeboy/awesome-mobile-agent-skills --skill flutter-dep-doctor
npx skills add crazycodeboy/awesome-mobile-agent-skills --skill app-store-release-preflight
```

<details>
<summary><strong>Alternative install methods (Claude Code Plugin, Codex, Cursor, Manual)</strong></summary>

- **Claude Code Plugin Marketplace**:
  ```bash
  /plugin marketplace add crazycodeboy/awesome-mobile-agent-skills
  /plugin install mobile-agent-skills@awesome-mobile-agent-skills
  ```
- **Codex CLI / Cursor / Gemini CLI / Antigravity**: Copy any folder from `./skills/<skill-name>/` into your project or global skills directory (`.claude/skills/`, `.agents/skills/`, `.cursor/skills/`).
- **Zero-install CLI usage**: Clone the repo and run any script directly with Node.js >= 20 (`npm install` is not required).

</details>

---

## 🎯 Why This Pack? (Not Generic Prompts)

Most AI coding agents guess mobile configuration from stale training data—bumping `pubspec.yaml` blindly, breaking Release builds under R8 full mode, or shipping builds that Apple rejects for missing `PrivacyInfo.xcprivacy`.

Every core skill in this repo combines **senior mobile architecture guardrails** with **zero-dependency Node.js verification scripts** that inspect your actual manifests and source code before the agent edits a single line:

<p align="center">
  <img src="assets/before-after.svg" width="100%" alt="Generic Coding Agent vs Awesome Mobile Agent Skills">
</p>

- **Auto Stack Router (`mobile-skill-router`)**: Fingerprints `pubspec.yaml`, `package.json`, `build.gradle*`, `Podfile`, and `oh-package.json5` and loads only the **1–3 matching skills**—no context window bloat.
- **Complements Official Vendor Skills**: Designed to work seamlessly alongside Google's official [`android/skills`](https://github.com/android/skills) and [`flutter/skills`](https://github.com/flutter/skills)—covering cross-platform migrations, legacy audits, R8/signing triage, RN New Architecture, HarmonyOS, mobile AI security, and App Store/Play preflight.
- **Zero Dependencies & CI-Verified**: Every script runs on plain Node.js >= 20 and is verified by automated fixture tests (`npm run check`).

---

<a id="skill-catalog"></a>

## 🧰 Skill Catalog

| Stack | Skill | What It Solves Automatically | Deterministic Script / Assets |
| :--- | :--- | :--- | :--- |
| **Core** | [`mobile-skill-router`](skills/mobile-skill-router/SKILL.md) | Fingerprints project stack & dispatches minimal 1–3 skills | `scripts/detect-stack.mjs` |
| **Flutter** | [`flutter-dep-doctor`](skills/flutter-dep-doctor/SKILL.md) | Audits 18+ discontinued packages (`connectivity`, `moor`, `uni_links`, etc.) & Dart SDK floors | `scripts/pubcheck.mjs` + `references/` |
| **Flutter** | [`flutter-ui-native-polish`](skills/flutter-ui-native-polish/SKILL.md) | Adaptive iOS Cupertino / Android M3 feel, dark mode surfaces, SafeArea & dynamic font overflow | `references/platform-ui-checklist.md` |
| **Flutter** | [`flutter-perf-jank-audit`](skills/flutter-perf-jank-audit/SKILL.md) | Catches `shrinkWrap: true`, sync file I/O, uncached `Image.network` & `Opacity` `saveLayer` traps | `scripts/audit-dart-perf.mjs` |
| **React Native** | [`rn-new-arch-migrator`](skills/rn-new-arch-migrator/SKILL.md) | Fabric / TurboModules / Bridgeless readiness, Hermes & legacy native lib checks | `scripts/check-rn-compat.mjs` + `references/` |
| **React Native** | [`rn-native-bridge-guard`](skills/rn-native-bridge-guard/SKILL.md) | Kotlin/Swift thread safety, null `Activity` guards, one-shot `Promise` & Android 12+ splash | `references/bridge-pitfalls.md` |
| **React Native** | [`rn-bundle-size-diet`](skills/rn-bundle-size-diet/SKILL.md) | Finds oversized images/fonts, SHA-256 duplicate assets & missing R8/shrinkResources flags | `scripts/audit-rn-assets.mjs` |
| **Android** | [`android-gradle-r8-guard`](skills/android-gradle-r8-guard/SKILL.md) | Prevents AGP 8+ R8 full-mode crashes (Gson/Retrofit), `jcenter()`, `android.support` & missing `namespace` | `scripts/check-proguard.mjs` + `references/` |
| **iOS** | [`ios-signing-xcode-doctor`](skills/ios-signing-xcode-doctor/SKILL.md) | Signing/Provisioning triage, CocoaPods vs SPM conflicts & Apple `PrivacyInfo.xcprivacy` (ITMS-91053) | `scripts/check-privacy-manifest.mjs` |
| **Testing** | [`mobile-device-test-harness`](skills/mobile-device-test-harness/SKILL.md) | Build → launch → `adb`/`simctl` screenshot → crash-log audit loop on emulators/simulators | `references/device-commands.md` |
| **Release** | [`app-store-release-preflight`](skills/app-store-release-preflight/SKILL.md) | Catches `debuggable`, cleartext HTTP, low `targetSdk`, weak `Info.plist` prompts & hardcoded secrets | `scripts/preflight-scan.mjs` + `references/` |
| **Mobile AI** | [`mobile-ai-sdk-integrator`](skills/mobile-ai-sdk-integrator/SKILL.md) | Backend token proxy (zero keys in binary), smooth SSE streaming UI, cancellation & HITL tool cards | `references/mobile-ai-architecture.md` |
| **HarmonyOS** | [`harmonyos-porting-guide`](skills/harmonyos-porting-guide/SKILL.md) | Porting Flutter/Android/RN apps to HarmonyOS NEXT: plugin audits, `module.json5` & staged verification | `references/harmonyos-mapping.md` |

---

<a id="cli-scripts"></a>

## 🛠️ Deterministic CLI Scripts (Zero `npm install`)

Run the **unified auto-router auditor** on any mobile project without cloning (`--only=flutter,rn,android,ios,preflight`, `--strict`, `--skills`, or `--json`):

```bash
# One-command full audit without cloning (auto-detects stack & prints exact fix skills)
npx github:crazycodeboy/awesome-mobile-agent-skills /path/to/your-app

# Or from a local repo checkout
node bin/cli.mjs /path/to/your-app --strict
```

Or run any individual auditor directly:

```bash
# Detect mobile stack & minimal recommended skills
node skills/mobile-skill-router/scripts/detect-stack.mjs /path/to/app

# Audit Flutter pubspec.yaml for discontinued packages & null-safety floor
node skills/flutter-dep-doctor/scripts/pubcheck.mjs /path/to/flutter-app

# Scan Flutter lib/ for jank & OOM anti-patterns
node skills/flutter-perf-jank-audit/scripts/audit-dart-perf.mjs /path/to/flutter-app

# Check React Native New Architecture readiness
node skills/rn-new-arch-migrator/scripts/check-rn-compat.mjs /path/to/rn-app

# Audit oversized / duplicate mobile assets & Gradle shrink settings
node skills/rn-bundle-size-diet/scripts/audit-rn-assets.mjs /path/to/rn-app

# Check Android Gradle / AGP 8 / R8 ProGuard hazards
node skills/android-gradle-r8-guard/scripts/check-proguard.mjs /path/to/android-app

# Scan iOS sources for Apple Required Reason APIs vs PrivacyInfo.xcprivacy
node skills/ios-signing-xcode-doctor/scripts/check-privacy-manifest.mjs /path/to/ios-app

# Run full App Store & Google Play release preflight
node skills/app-store-release-preflight/scripts/preflight-scan.mjs /path/to/app
```

---

<a id="real-benchmarks"></a>

## 🔬 Verified on Real Open-Source Mobile Repos

Reproducible results from running `node scripts/audit-all.mjs` on real public repositories (zero false positives on modernized AndroidX builds; see [benchmarks/real-project-evals.md](benchmarks/real-project-evals.md)):

| Real Public Repo | Detected Stacks | Result | Key Hazards Caught Automatically |
| :--- | :--- | :--- | :--- |
| [`TakePhoto` @ `v4.1.0`](https://github.com/crazycodeboy/TakePhoto/tree/v4.1.0) *(legacy)* | `android` | **4 HIGH · 2 MED** | `jcenter()`, removed `compile` DSL, missing AGP 8 `namespace`, `targetSdk=26/27` |
| [`TakePhoto` @ `v5.0.0`](https://github.com/crazycodeboy/TakePhoto) *(AndroidX)* | `android` | **0 findings (PASS)** | Clean pass — zero false positives |
| [`GitHubPopular`](https://github.com/crazycodeboy/GitHubPopular) *(classic RN)* | `react-native`, `android`, `ios` | **6 HIGH · 13 WARN · 1 LOW** | `RN 0.32 < 0.76`, empty `NSLocationWhenInUseUsageDescription`, hardcoded `localhost`, 6 duplicate asset groups, `targetSdk=23` |
| [`roughike/inKino`](https://github.com/roughike/inKino/tree/master/mobile) *(classic Flutter)* | `flutter`, `android`, `ios` | **4 HIGH · 1 WARN · 1 LOW** | Production `shrinkWrap: true` (`event_gallery_grid.dart:48`), `com.android.support`, `jcenter()`, `targetSdk=27` |

---

## 🤖 Agent Compatibility

| Agent / IDE | Installation & Verification Status |
| :--- | :--- |
| **Claude Code** | **End-to-end verified** via `npx skills add` copy-install (`.claude/skills/`) + `.claude-plugin/` marketplace manifest |
| **OpenAI Codex CLI** | Follows open `SKILL.md` standard + `.codex-plugin/plugin.json` manifest (install via `npx skills add`) |
| **Cursor** | Follows open `SKILL.md` standard + `.cursor-plugin/plugin.json` manifest (install via `npx skills add`) |
| **Gemini CLI / Antigravity / OpenCode** | Open `SKILL.md` progressive disclosure + `llms.txt` index |

---

## 🤝 Contributing & License

Contributions of real-world mobile engineering skills, updated toolchain rules, and deterministic checks are welcome! Read [CONTRIBUTING.md](CONTRIBUTING.md) and run `npm run check` before submitting a PR.

Maintained by [@crazycodeboy](https://github.com/crazycodeboy) · Built at [GeekAILab](https://www.geekailab.com) · Released under the [MIT License](LICENSE).
