import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { validateRepository } from "../scripts/validate-skills.mjs";
import { buildCatalog } from "../scripts/build-catalog.mjs";
import { detectMobileStack } from "../skills/mobile-skill-router/scripts/detect-stack.mjs";
import { auditPubspecPath } from "../skills/flutter-dep-doctor/scripts/pubcheck.mjs";
import { auditDartProject } from "../skills/flutter-perf-jank-audit/scripts/audit-dart-perf.mjs";
import { auditReactNativeProject } from "../skills/rn-new-arch-migrator/scripts/check-rn-compat.mjs";
import { auditRnAssets } from "../skills/rn-bundle-size-diet/scripts/audit-rn-assets.mjs";
import { auditAndroidGradleAndR8 } from "../skills/android-gradle-r8-guard/scripts/check-proguard.mjs";
import { auditIosPrivacyManifest } from "../skills/ios-signing-xcode-doctor/scripts/check-privacy-manifest.mjs";
import { runReleasePreflight } from "../skills/app-store-release-preflight/scripts/preflight-scan.mjs";
import { runUnifiedAudit } from "../scripts/audit-all.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function makeTempProject(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mobile-skills-test-"));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    if (Buffer.isBuffer(content)) {
      fs.writeFileSync(full, content);
    } else {
      fs.writeFileSync(full, content, "utf8");
    }
  }
  return dir;
}

test("repository skill manifests and plugin registries are valid and synced", () => {
  const res = validateRepository(ROOT);
  assert.equal(res.ok, true, `Validation errors:\n${res.errors.join("\n")}`);
  assert.equal(res.skillNames.length, 13);
});

test("docs/catalog.json and llms.txt are generated cleanly", () => {
  const cat = buildCatalog(ROOT);
  assert.equal(cat.totalSkills, 13);
  assert.equal(cat.totalScripts, 8);
  assert.equal(fs.existsSync(path.join(ROOT, "docs", "catalog.json")), true);
  assert.equal(fs.existsSync(path.join(ROOT, "llms.txt")), true);
});

test("mobile-skill-router detects hybrid Flutter + Android + iOS + HarmonyOS + AI SDK", () => {
  const dir = makeTempProject({
    "pubspec.yaml": `
name: sample_app
environment:
  sdk: ">=2.10.0 <3.0.0"
dependencies:
  flutter:
    sdk: flutter
  google_generative_ai: ^0.4.0
`,
    "android/build.gradle": "apply plugin: 'com.android.application'",
    "ios/Podfile": "platform :ios, '14.0'",
    "oh-package.json5": "{ name: 'sample_ohos' }",
  });

  try {
    const res = detectMobileStack(dir);
    const names = res.detectedStacks.map((s) => s.name);
    assert.deepEqual(names.sort(), ["android", "flutter", "harmonyos", "ios"]);
    assert.ok(res.recommendedSkills.includes("flutter-dep-doctor"));
    assert.ok(res.recommendedSkills.includes("mobile-ai-sdk-integrator"));
    assert.ok(res.recommendedSkills.includes("harmonyos-porting-guide"));
    assert.ok(res.warnings.length >= 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("flutter-dep-doctor flags deprecated packages, any pins, and pre-null-safety SDK", () => {
  const dir = makeTempProject({
    "pubspec.yaml": `
name: legacy_flutter
environment:
  sdk: ">=2.7.0 <3.0.0"
dependencies:
  flutter:
    sdk: flutter
  connectivity: ^3.0.6
  flutter_markdown: ^0.6.14
  moor: ^4.6.1
  uni_links: any
dev_dependencies:
  moor_generator: ^4.6.0
  pedantic: ^1.11.0
`,
  });

  try {
    const report = auditPubspecPath(dir);
    assert.equal(report.deprecatedCount, 6);
    const pkgs = report.deprecatedPackages.map((d) => d.package);
    assert.ok(pkgs.includes("connectivity"));
    assert.ok(pkgs.includes("moor"));
    assert.ok(pkgs.includes("uni_links"));
    assert.ok(report.riskFlags.some((r) => r.message.includes("pre-null-safety")));
    assert.ok(report.riskFlags.some((r) => r.message.includes("any")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("flutter-perf-jank-audit flags shrinkWrap, sync I/O, uncached Image.network, and Opacity", () => {
  const dir = makeTempProject({
    "lib/home.dart": `
import 'dart:io';
class HomePage {
  void build() {
    final data = File('a.json').readAsStringSync();
    ListView.builder(shrinkWrap: true, itemBuilder: (_, __) => Opacity(opacity: 0.5, child: Image.network('https://example.com/a.jpg')));
  }
}
`,
  });

  try {
    const report = auditDartProject(dir);
    const rules = new Set(report.findings.map((f) => f.rule));
    assert.ok(rules.has("shrink-wrap-list"));
    assert.ok(rules.has("sync-io-ui-isolate"));
    assert.ok(rules.has("uncached-network-image"));
    assert.ok(rules.has("opacity-savelayer"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("rn-new-arch-migrator flags legacy RN version, incompatible libraries, and disabled flags", () => {
  const dir = makeTempProject({
    "package.json": JSON.stringify({
      name: "legacy-rn",
      dependencies: {
        "react-native": "0.72.6",
        "react-native-fast-image": "^8.6.3",
        "react-native-camera": "^4.2.1",
        "react-native-reanimated": "^2.14.0",
      },
    }),
    "android/gradle.properties": "newArchEnabled=false\nhermesEnabled=false\n",
    "ios/Podfile": "ENV['RCT_NEW_ARCH_ENABLED'] = '0'\nuse_frameworks!\n",
  });

  try {
    const report = auditReactNativeProject(dir);
    const items = new Set(report.issues.map((i) => i.item));
    assert.ok(items.has("react-native"));
    assert.ok(items.has("react-native-fast-image"));
    assert.ok(items.has("react-native-camera"));
    assert.ok(items.has("react-native-reanimated"));
    assert.ok(items.has("newArchEnabled"));
    assert.ok(items.has("hermesEnabled"));
    assert.ok(items.has("RCT_NEW_ARCH_ENABLED"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("rn-bundle-size-diet catches oversized assets, SHA-256 duplicates, and Gradle shrink gaps", () => {
  const bigBuf = Buffer.alloc(220 * 1024, 0x42);
  const dupBuf = Buffer.alloc(12 * 1024, 0x77);
  const dir = makeTempProject({
    "package.json": JSON.stringify({ dependencies: { moment: "^2.30.1" } }),
    "assets/hero.png": bigBuf,
    "assets/dup1.png": dupBuf,
    "assets/nested/dup2.png": dupBuf,
    "android/app/build.gradle": "android { buildTypes { release { minifyEnabled false } } }",
  });

  try {
    const report = auditRnAssets(dir, 200);
    assert.equal(report.oversizedAssets.length, 1);
    assert.equal(report.duplicateGroups.length, 1);
    assert.ok(report.configWarnings.some((w) => w.includes("minifyEnabled")));
    assert.ok(report.configWarnings.some((w) => w.includes("moment")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("android-gradle-r8-guard catches jcenter, compile DSL, support lib, missing namespace, and R8 Gson rules", () => {
  const dir = makeTempProject({
    "app/build.gradle": `
apply plugin: 'com.android.application'
repositories { jcenter() }
android {
  buildTypes { release { minifyEnabled true } }
}
dependencies {
  compile 'com.android.support:appcompat-v7:28.0.0'
  implementation 'com.google.code.gson:gson:2.11.0'
}
`,
    "app/proguard-rules.pro": "# empty\n",
  });

  try {
    const report = auditAndroidGradleAndR8(dir);
    const rules = new Set(report.findings.map((f) => f.rule));
    assert.ok(rules.has("dead-jcenter"));
    assert.ok(rules.has("removed-compile-dsl"));
    assert.ok(rules.has("legacy-support-lib"));
    assert.ok(rules.has("missing-agp8-namespace"));
    assert.ok(rules.has("r8-gson-missing-keep"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("ios-signing-xcode-doctor catches undeclared Required Reason APIs", () => {
  const dir = makeTempProject({
    "ios/Runner/AppDelegate.swift": `
import Foundation
let prefs = UserDefaults.standard
let up = ProcessInfo.processInfo.systemUptime
`,
  });

  try {
    const report = auditIosPrivacyManifest(dir);
    assert.equal(report.status, "FAIL");
    const cats = report.missingDeclarations.map((m) => m.category);
    assert.ok(cats.includes("NSPrivacyAccessedAPICategoryUserDefaults"));
    assert.ok(cats.includes("NSPrivacyAccessedAPICategorySystemBootTime"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("app-store-release-preflight catches debuggable, low targetSdk, weak Info.plist, localhost, and hardcoded secrets", () => {
  const fakeKey = ["sk", "live", "1234567890abcdefghij12345"].join("-");
  const dir = makeTempProject({
    "android/app/src/main/AndroidManifest.xml": `<manifest><application android:debuggable="true" android:usesCleartextTraffic="true" /></manifest>`,
    "android/app/build.gradle": "android { defaultConfig { targetSdk 33 } }",
    "ios/Runner/Info.plist": `<plist><dict><key>NSCameraUsageDescription</key><string>camera</string><key>NSAllowsArbitraryLoads</key><true/></dict></plist>`,
    "lib/config.dart": `const apiUrl = "http://localhost:8080"; const key = "${fakeKey}";`,
  });

  try {
    const report = runReleasePreflight(dir);
    assert.equal(report.status, "FAIL");
    const rules = new Set(report.findings.map((f) => f.rule));
    assert.ok(rules.has("android-debuggable"));
    assert.ok(rules.has("android-cleartext"));
    assert.ok(rules.has("android-low-target-sdk"));
    assert.ok(rules.has("ios-ats-disabled"));
    assert.ok(rules.has("ios-weak-usage-description"));
    assert.ok(rules.has("hardcoded-client-secret"));
    assert.ok(rules.has("localhost-endpoint"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("scripts/audit-all.mjs chains stack detection and all matching auditors cleanly", () => {
  const dir = makeTempProject({
    "pubspec.yaml": "name: demo\nenvironment:\n  sdk: '>=2.7.0 <3.0.0'\ndependencies:\n  flutter:\n    sdk: flutter\n  connectivity: ^3.0.0\n",
    "lib/main.dart": "void f() { ListView(shrinkWrap: true); }\n",
    "android/app/build.gradle": "apply plugin: 'com.android.application'\nandroid { defaultConfig { targetSdk 33 } }\n",
  });

  try {
    const res = runUnifiedAudit(dir);
    const stacks = res.detectedStacks.map((s) => s.name);
    assert.ok(stacks.includes("flutter"));
    assert.ok(stacks.includes("android"));
    assert.equal(res.summary.auditorsRun, 4);
    assert.ok(res.summary.highOrFail >= 3);
    assert.ok(res.reports.flutterDeps.deprecatedCount === 1);
    assert.ok(res.reports.flutterPerf.totalFindings >= 1);
    assert.ok(res.reports.androidGradleR8.totalFindings >= 1);
    assert.equal(res.reports.releasePreflight.status, "FAIL");
    assert.ok(res.recommendedFixSkills.includes("flutter-dep-doctor"));
    assert.ok(res.recommendedFixSkills.includes("app-store-release-preflight"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("bin/cli.mjs supports --version, --help, --only, --skills, --json, and --strict exit code", () => {
  const cli = path.join(ROOT, "bin", "cli.mjs");
  const ver = execFileSync(process.execPath, [cli, "--version"], { encoding: "utf8" }).trim();
  assert.match(ver, /^\d+\.\d+\.\d+$/);

  const help = execFileSync(process.execPath, [cli, "--help"], { encoding: "utf8" });
  assert.ok(help.includes("mobile-audit"));
  assert.ok(help.includes("--strict"));

  const dir = makeTempProject({
    "pubspec.yaml": "name: demo\nenvironment:\n  sdk: '>=2.7.0 <3.0.0'\ndependencies:\n  flutter:\n    sdk: flutter\n  connectivity: ^3.0.0\n",
    "android/app/build.gradle": "apply plugin: 'com.android.application'\nandroid { defaultConfig { targetSdk 33 } }\n",
  });

  try {
    const jsonOut = execFileSync(process.execPath, [cli, dir, "--only=flutter", "--json"], { encoding: "utf8" });
    const parsed = JSON.parse(jsonOut);
    assert.equal(parsed.summary.auditorsRun, 2);
    assert.ok(parsed.reports.flutterDeps);
    assert.equal(parsed.reports.androidGradleR8, undefined);

    const skillsOut = execFileSync(process.execPath, [cli, dir, "--skills", "--no-color"], { encoding: "utf8" });
    assert.ok(skillsOut.includes("npx skills add crazycodeboy/awesome-mobile-agent-skills"));
    assert.ok(skillsOut.includes("flutter-dep-doctor"));

    let strictFailed = false;
    try {
      execFileSync(process.execPath, [cli, dir, "--strict", "--no-color"], { encoding: "utf8", stdio: "pipe" });
    } catch (err) {
      strictFailed = err.status === 1;
    }
    assert.equal(strictFailed, true, "--strict should exit with code 1 on HIGH/FAIL findings");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
