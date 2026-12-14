#!/usr/bin/env node
/**
 * Unified zero-dependency mobile engineering auditor.
 * Auto-detects stack via mobile-skill-router and runs every matching deterministic auditor.
 *
 * Usage:
 *   node scripts/audit-all.mjs [projectDir] [--json] [--strict]
 */

import fs from "node:fs";
import path from "node:path";

import { detectMobileStack } from "../skills/mobile-skill-router/scripts/detect-stack.mjs";
import { auditPubspecPath } from "../skills/flutter-dep-doctor/scripts/pubcheck.mjs";
import { auditDartProject } from "../skills/flutter-perf-jank-audit/scripts/audit-dart-perf.mjs";
import { auditReactNativeProject } from "../skills/rn-new-arch-migrator/scripts/check-rn-compat.mjs";
import { auditRnAssets } from "../skills/rn-bundle-size-diet/scripts/audit-rn-assets.mjs";
import { auditAndroidGradleAndR8 } from "../skills/android-gradle-r8-guard/scripts/check-proguard.mjs";
import { auditIosPrivacyManifest } from "../skills/ios-signing-xcode-doctor/scripts/check-privacy-manifest.mjs";
import { runReleasePreflight } from "../skills/app-store-release-preflight/scripts/preflight-scan.mjs";

export function runUnifiedAudit(projectDir) {
  const absDir = path.resolve(projectDir || ".");
  const fingerprint = detectMobileStack(absDir);
  const stackNames = new Set(fingerprint.detectedStacks.map((s) => s.name));
  const reports = {};
  let highOrFailCount = 0;
  let mediumOrWarnCount = 0;
  let lowCount = 0;

  function tallySeverity(sev) {
    const s = String(sev || "").toLowerCase();
    if (s === "high" || s === "fail") highOrFailCount++;
    else if (s === "medium" || s === "warn") mediumOrWarnCount++;
    else lowCount++;
  }

  if (stackNames.has("flutter") && fs.existsSync(path.join(absDir, "pubspec.yaml"))) {
    const dep = auditPubspecPath(absDir);
    reports.flutterDeps = dep;
    dep.deprecatedPackages.forEach((d) => tallySeverity(d.severity));
    dep.riskFlags.forEach((r) => tallySeverity(r.severity));

    const perf = auditDartProject(absDir);
    reports.flutterPerf = perf;
    perf.findings.forEach((f) => tallySeverity(f.severity));
  }

  if (stackNames.has("react-native") && fs.existsSync(path.join(absDir, "package.json"))) {
    const rn = auditReactNativeProject(absDir);
    reports.reactNativeCompat = rn;
    rn.issues.forEach((i) => tallySeverity(i.severity));

    const assets = auditRnAssets(absDir);
    reports.rnAssets = assets;
    assets.oversizedAssets.forEach(() => tallySeverity("medium"));
    assets.duplicateGroups.forEach(() => tallySeverity("medium"));
    assets.configWarnings.forEach(() => tallySeverity("low"));
  }

  if (stackNames.has("android")) {
    const android = auditAndroidGradleAndR8(absDir);
    reports.androidGradleR8 = android;
    android.findings.forEach((f) => tallySeverity(f.severity));
  }

  if (stackNames.has("ios")) {
    const ios = auditIosPrivacyManifest(absDir);
    reports.iosPrivacy = ios;
    ios.missingDeclarations.forEach(() => tallySeverity("high"));
  }

  if (stackNames.size > 0) {
    const preflight = runReleasePreflight(absDir);
    reports.releasePreflight = preflight;
    preflight.findings.forEach((f) => tallySeverity(f.severity));
  }

  return {
    projectDir: absDir,
    detectedStacks: fingerprint.detectedStacks,
    recommendedSkills: fingerprint.recommendedSkills,
    summary: {
      auditorsRun: Object.keys(reports).length,
      highOrFail: highOrFailCount,
      mediumOrWarn: mediumOrWarnCount,
      low: lowCount,
      totalFindings: highOrFailCount + mediumOrWarnCount + lowCount,
    },
    reports,
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("audit-all.mjs")) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("-")) || ".";
  const asJson = args.includes("--json");
  const strict = args.includes("--strict");
  const result = runUnifiedAudit(target);

  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const stacks = result.detectedStacks.map((s) => s.name).join(", ") || "none";
    console.log(`# Awesome Mobile Agent Skills — Unified Audit`);
    console.log(`Target: ${result.projectDir}`);
    console.log(`Stacks: ${stacks} | Auditors run: ${result.summary.auditorsRun}`);
    console.log(
      `Summary: ${result.summary.highOrFail} HIGH/FAIL · ${result.summary.mediumOrWarn} WARN/MED · ${result.summary.low} LOW (${result.summary.totalFindings} total)\n`
    );

    if (result.reports.flutterDeps) {
      const r = result.reports.flutterDeps;
      console.log(`## Flutter Dependencies (${r.deprecatedCount} deprecated, ${r.riskFlags.length} SDK/config risks)`);
      for (const d of r.deprecatedPackages) console.log(`  - [${d.severity.toUpperCase()}] ${d.package} -> ${d.replacement}`);
      for (const f of r.riskFlags) console.log(`  - [${f.severity.toUpperCase()}] ${f.message}`);
    }
    if (result.reports.flutterPerf) {
      const r = result.reports.flutterPerf;
      console.log(`## Flutter Static Perf (${r.totalFindings} findings across ${r.filesScanned} Dart files)`);
      for (const f of r.findings.slice(0, 10)) console.log(`  - [${f.severity.toUpperCase()}] ${f.file}:${f.line} (${f.rule})`);
      if (r.findings.length > 10) console.log(`  ... and ${r.findings.length - 10} more (use --json for full list)`);
    }
    if (result.reports.reactNativeCompat) {
      const r = result.reports.reactNativeCompat;
      console.log(`## React Native New Arch (${r.totalIssues} blockers/warnings)`);
      for (const i of r.issues) console.log(`  - [${i.severity.toUpperCase()}] ${i.item}: ${i.message}`);
    }
    if (result.reports.rnAssets) {
      const r = result.reports.rnAssets;
      console.log(`## React Native Assets & Shrinking (${r.oversizedAssets.length} oversized, ${r.duplicateGroups.length} duplicate groups, ${r.configWarnings.length} config notes)`);
      for (const a of r.oversizedAssets.slice(0, 5)) console.log(`  - [SIZE] ${a.file} (${a.sizeKb} KB)`);
      for (const d of r.duplicateGroups.slice(0, 5)) console.log(`  - [DUP] ~${d.wastedKb} KB wasted (${d.files.length} copies)`);
      for (const w of r.configWarnings) console.log(`  - [CONFIG] ${w}`);
    }
    if (result.reports.androidGradleR8) {
      const r = result.reports.androidGradleR8;
      console.log(`## Android Gradle & R8 (${r.totalFindings} findings)`);
      for (const f of r.findings) console.log(`  - [${f.severity.toUpperCase()}] ${f.file} (${f.rule}) — ${f.message}`);
    }
    if (result.reports.iosPrivacy) {
      const r = result.reports.iosPrivacy;
      console.log(`## iOS Privacy Manifest (${r.status} · ${r.missingDeclarations.length} missing categories)`);
      for (const m of r.missingDeclarations) console.log(`  - [HIGH] Missing ${m.category} (${m.label})`);
    }
    if (result.reports.releasePreflight) {
      const r = result.reports.releasePreflight;
      console.log(`## Store Release Preflight (${r.status} · ${r.failCount} fail, ${r.warnCount} warn)`);
      for (const f of r.findings.slice(0, 10)) console.log(`  - [${f.severity.toUpperCase()}] ${f.file} [${f.rule}] — ${f.message}`);
      if (r.findings.length > 10) console.log(`  ... and ${r.findings.length - 10} more (use --json for full list)`);
    }
  }

  if (strict && result.summary.highOrFail > 0) {
    process.exit(1);
  }
}
