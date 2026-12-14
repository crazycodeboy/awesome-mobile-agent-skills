---
name: rn-bundle-size-diet
description: >
  Shrinks React Native APK/AAB/IPA and JS bundle sizes by auditing oversized or duplicate static
  assets via scripts/audit-rn-assets.mjs, verifying Android ABI splits / AAB + R8 shrinking,
  enabling Hermes bytecode, and pruning heavyweight JS dependencies (moment, lodash, icons).
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: react-native
---

# React Native Bundle & Binary Size Diet

Turns bloated 80MB+ React Native releases into lean, fast-downloading builds with measurable byte savings.

## Step 1: Run Deterministic Asset & Gradle Size Audit

Run the asset & Gradle shrink auditor in this skill's `scripts/` directory (e.g., `<skill-dir>/scripts/audit-rn-assets.mjs`, or `skills/rn-bundle-size-diet/scripts/audit-rn-assets.mjs` from a repo checkout):

```bash
node <skill-dir>/scripts/audit-rn-assets.mjs .
```

The script finds:
- Oversized PNG/JPG/GIF/MP4/TTF/OTF assets (> 200 KB) that should be converted to WebP/AVIF, subsetted, or loaded remotely.
- Exact duplicate assets wasted across directories (detected by SHA-256 hash).
- Android `build.gradle` misconfigurations: `minifyEnabled false`, missing `shrinkResources true`, or bundling all ABIs into a single universal APK instead of AAB / ABI splits.

## Step 2: JS Bundle Diet

1. **Inspect bundle composition** with `npx react-native-bundle-visualizer` or Metro source-map analysis.
2. **Replace notorious JS bloat**:
   - `moment` (+ all locales) -> `dayjs` or `date-fns` (saves 200–400 KB parsed JS).
   - Full `lodash` -> `lodash-es` / targeted imports or native JS utilities.
   - Entire `react-native-vector-icons` font bundles -> copy ONLY the 1–2 font families actually used (saves 1–3 MB in both APK and IPA).
3. **Verify Hermes is enabled** (`hermesEnabled=true`) so bytecode replaces raw JS text and reduces cold-start parse time.

## Step 3: Native Binary Diet

- **Android**: Always ship `.aab` (`./gradlew bundleRelease`) to Google Play, enable `isMinifyEnabled = true` and `isShrinkResources = true`, and verify R8 keep rules (`android-gradle-r8-guard`).
- **iOS**: Verify `DEAD_CODE_STRIPPING = YES` and `STRIP_STYLE = all` on Release builds; inspect `.ipa` payload sizes by unzipping the `.ipa` and sorting `Payload/*.app` contents by size.
