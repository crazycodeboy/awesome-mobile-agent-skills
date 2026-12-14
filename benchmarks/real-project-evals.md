# Real-World Verification & Reproducible Benchmarks

Every verification script in **Awesome Mobile Agent Skills** runs locally with **Node.js >= 20 and zero external npm packages**, verified continuously via `npm run check` and evaluated directly against real public mobile repositories.

## 1. Live Runs on Real Open-Source Mobile Repositories (Verified 2026-12-14)

All numbers below were produced directly by running `node scripts/audit-all.mjs <repo>` on fresh shallow clones (`--depth 1`):

| Public Repository | Detected Stacks | Auditors Run | Real Findings Caught | Notable Issues Surfaced Automatically |
| :--- | :--- | :---: | :--- | :--- |
| [`crazycodeboy/TakePhoto` @ `v4.1.0`](https://github.com/crazycodeboy/TakePhoto/tree/v4.1.0) *(legacy Android)* | `android` | 2 | **4 HIGH/FAIL · 2 MED** (6 total) | `jcenter()`, removed `compile` DSL, missing AGP 8 `namespace` (2 modules), `targetSdk=26/27 < 35` |
| [`crazycodeboy/TakePhoto` @ `v5.0.0`](https://github.com/crazycodeboy/TakePhoto) *(modernized AndroidX)* | `android` | 2 | **0 HIGH · 0 WARN · 0 LOW (PASS)** | Clean pass with zero false positives after AndroidX + AGP modernization |
| [`crazycodeboy/GitHubPopular`](https://github.com/crazycodeboy/GitHubPopular) *(classic React Native)* | `react-native`, `android`, `ios` | 5 | **6 HIGH/FAIL · 13 WARN/MED · 1 LOW** (20 total) | `react-native@0.32.0 < 0.76`, empty `NSLocationWhenInUseUsageDescription` (`""`), `NSAllowsArbitraryLoads=true`, hardcoded `localhost` in `AppDelegate.m`, `com.android.support`, `jcenter()`, `targetSdk=23`, 6 duplicate asset groups |
| [`roughike/inKino/mobile`](https://github.com/roughike/inKino/tree/master/mobile) *(classic Flutter)* | `flutter`, `android`, `ios` | 5 | **4 HIGH/FAIL · 1 WARN/MED · 1 LOW** (6 total) | Production `shrinkWrap: true` (`lib/ui/event_details/event_gallery_grid.dart:48`), `com.android.support`, `jcenter()`, missing `namespace`, `targetSdk=27` |

### Reproduce Yourself in 10 Seconds

```bash
git clone --depth 1 --branch v4.1.0 https://github.com/crazycodeboy/TakePhoto.git /tmp/takephoto-v4
node scripts/audit-all.mjs /tmp/takephoto-v4

git clone --depth 1 https://github.com/crazycodeboy/TakePhoto.git /tmp/takephoto-v5
node scripts/audit-all.mjs /tmp/takephoto-v5
```

## 2. End-to-End `npx skills add` Compatibility Verified

Tested live on 2026-12-14 with the open Agent Skills CLI (`npx skills`):
- `npx --yes skills add crazycodeboy/awesome-mobile-agent-skills --list` → Exit `0`, discovers all **13 skills** cleanly.
- `npx --yes skills add crazycodeboy/mobile-agent-skills --list` → Exit `0`, resolves seamlessly through the native GitHub HTTP 301 redirect alias.
- `npx --yes skills add crazycodeboy/awesome-mobile-agent-skills -s flutter-dep-doctor -a claude-code -p -y --copy` → Exit `0`, copies `SKILL.md`, `scripts/pubcheck.mjs`, and `references/deprecated-packages.md` into `.claude/skills/flutter-dep-doctor/` and writes `skills-lock.json`.

> Note for agents running installed skills: when installed via `npx skills add`, each skill's `scripts/*.mjs` lives inside the installed skill directory (e.g., `.claude/skills/<skill-name>/scripts/`).

## 3. Automated Fixture Test Suite (`npm run check`)

Every commit runs `scripts/validate-skills.mjs` + 11 automated tests in `tests/verify.mjs` covering:
- Manifest & registry sync (`skills/*/SKILL.md` ↔ `skills.sh.json` ↔ `.claude-plugin/marketplace.json`)
- `docs/catalog.json` & `llms.txt` generation
- All 8 individual CLI scripts + the unified `scripts/audit-all.mjs` orchestrator
