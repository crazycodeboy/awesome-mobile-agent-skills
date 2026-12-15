#!/usr/bin/env node
/**
 * Unified zero-dependency mobile engineering auditor engine.
 * Auto-detects stack via mobile-skill-router and chains matching deterministic auditors.
 *
 * Usage:
 *   node scripts/audit-all.mjs [projectDir] [--only=flutter,rn,android,ios,preflight] [--json] [--strict]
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

const VALID_ONLY = new Set(["flutter", "rn", "react-native", "android", "ios", "preflight"]);

export function parseOnlyFilter(onlyArg) {
  if (!onlyArg) return null;
  const raw = Array.isArray(onlyArg) ? onlyArg : String(onlyArg).split(",");
  const set = new Set();
  for (const token of raw) {
    const t = token.trim().toLowerCase();
    if (!t) continue;
    if (!VALID_ONLY.has(t)) {
      throw new Error(`Unknown --only filter '${t}'. Valid values: flutter, rn, android, ios, preflight`);
    }
    set.add(t === "react-native" ? "rn" : t);
  }
  return set.size > 0 ? set : null;
}

export function runUnifiedAudit(projectDir, options = {}) {
  const absDir = path.resolve(projectDir || ".");
  if (!fs.existsSync(absDir)) {
    throw new Error(`Target path does not exist: ${absDir}`);
  }
  const onlySet = parseOnlyFilter(options.only);
  const allow = (key) => !onlySet || onlySet.has(key);

  const fingerprint = detectMobileStack(absDir);
  const stackNames = new Set(fingerprint.detectedStacks.map((s) => s.name));
  const reports = {};
  const fixSkills = new Set();
  let highOrFailCount = 0;
  let mediumOrWarnCount = 0;
  let lowCount = 0;

  function tallySeverity(sev) {
    const s = String(sev || "").toLowerCase();
    if (s === "high" || s === "fail") highOrFailCount++;
    else if (s === "medium" || s === "warn") mediumOrWarnCount++;
    else lowCount++;
  }

  if (allow("flutter") && stackNames.has("flutter") && fs.existsSync(path.join(absDir, "pubspec.yaml"))) {
    const dep = auditPubspecPath(absDir);
    reports.flutterDeps = dep;
    dep.deprecatedPackages.forEach((d) => tallySeverity(d.severity));
    dep.riskFlags.forEach((r) => tallySeverity(r.severity));
    if (dep.deprecatedCount > 0 || dep.riskFlags.length > 0) fixSkills.add("flutter-dep-doctor");

    const perf = auditDartProject(absDir);
    reports.flutterPerf = perf;
    perf.findings.forEach((f) => tallySeverity(f.severity));
    if (perf.totalFindings > 0) fixSkills.add("flutter-perf-jank-audit");
  }

  if (allow("rn") && stackNames.has("react-native") && fs.existsSync(path.join(absDir, "package.json"))) {
    const rn = auditReactNativeProject(absDir);
    reports.reactNativeCompat = rn;
    rn.issues.forEach((i) => tallySeverity(i.severity));
    if (rn.totalIssues > 0) fixSkills.add("rn-new-arch-migrator");

    const assets = auditRnAssets(absDir);
    reports.rnAssets = assets;
    assets.oversizedAssets.forEach(() => tallySeverity("medium"));
    assets.duplicateGroups.forEach(() => tallySeverity("medium"));
    assets.configWarnings.forEach(() => tallySeverity("low"));
    if (assets.oversizedAssets.length > 0 || assets.duplicateGroups.length > 0 || assets.configWarnings.length > 0) {
      fixSkills.add("rn-bundle-size-diet");
    }
  }

  if (allow("android") && stackNames.has("android")) {
    const android = auditAndroidGradleAndR8(absDir);
    reports.androidGradleR8 = android;
    android.findings.forEach((f) => tallySeverity(f.severity));
    if (android.totalFindings > 0) fixSkills.add("android-gradle-r8-guard");
  }

  if (allow("ios") && stackNames.has("ios")) {
    const ios = auditIosPrivacyManifest(absDir);
    reports.iosPrivacy = ios;
    ios.missingDeclarations.forEach(() => tallySeverity("high"));
    if (ios.missingDeclarations.length > 0) fixSkills.add("ios-signing-xcode-doctor");
  }

  if (allow("preflight") && stackNames.size > 0) {
    const preflight = runReleasePreflight(absDir);
    reports.releasePreflight = preflight;
    preflight.findings.forEach((f) => tallySeverity(f.severity));
    if (preflight.findings.length > 0) fixSkills.add("app-store-release-preflight");
  }

  return {
    projectDir: absDir,
    detectedStacks: fingerprint.detectedStacks,
    recommendedSkills: fingerprint.recommendedSkills,
    recommendedFixSkills: [...fixSkills],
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
  // Delegate direct script invocation to the rich CLI renderer
  const { runCli } = await import("../bin/cli.mjs");
  runCli(process.argv.slice(2));
}
