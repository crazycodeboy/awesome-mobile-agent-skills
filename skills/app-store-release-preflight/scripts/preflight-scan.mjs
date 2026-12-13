#!/usr/bin/env node
/**
 * app-store-release-preflight: Deterministic pre-submission scanner for App Store & Google Play.
 * Zero external dependencies. Requires Node.js >= 20.
 *
 * Usage:
 *   node skills/app-store-release-preflight/scripts/preflight-scan.mjs [projectDir] [--json]
 */

import fs from "node:fs";
import path from "node:path";

const IGNORE_DIRS = new Set(["node_modules", ".git", "build", "Pods", ".gradle", ".dart_tool", "dist", "DerivedData"]);
const MIN_GOOGLE_PLAY_TARGET_SDK = 35;

const SECRET_PATTERNS = [
  { name: "OpenAI-style API Key", re: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
  { name: "Google API Key", re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: "GitHub Token", re: /\bghp_[A-Za-z0-9]{30,}\b/ },
  { name: "AWS Access Key", re: /\bAKIA[0-9A-Z]{16}\b/ },
];

function walk(dir, out = [], maxDepth = 5, depth = 0) {
  if (depth > maxDepth || !fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out, maxDepth, depth + 1);
    } else {
      out.push(full);
    }
  }
  return out;
}

export function runReleasePreflight(rootDir) {
  const absRoot = path.resolve(rootDir || ".");
  const files = walk(absRoot);
  const findings = [];

  // 1. AndroidManifest.xml checks
  const manifests = files.filter((f) => {
    const rel = path.relative(absRoot, f).replace(/\\/g, "/").toLowerCase();
    return path.basename(f) === "AndroidManifest.xml" && !/(^|\/)(debug|androidtest|test)(\/|$)/.test(rel);
  });
  for (const mf of manifests) {
    const rel = path.relative(absRoot, mf).replace(/\\/g, "/");
    const xml = fs.readFileSync(mf, "utf8");
    if (/android:debuggable\s*=\s*"true"/.test(xml)) {
      findings.push({ severity: "fail", platform: "android", file: rel, rule: "android-debuggable", message: 'android:debuggable="true" will be rejected by Google Play.' });
    }
    if (/android:usesCleartextTraffic\s*=\s*"true"/.test(xml)) {
      findings.push({ severity: "warn", platform: "android", file: rel, rule: "android-cleartext", message: 'android:usesCleartextTraffic="true" allows unencrypted HTTP; switch to HTTPS or scoped network_security_config.' });
    }
    if (/android\.permission\.MANAGE_EXTERNAL_STORAGE/.test(xml)) {
      findings.push({ severity: "warn", platform: "android", file: rel, rule: "android-all-files-access", message: "MANAGE_EXTERNAL_STORAGE triggers strict Google Play policy review; prefer Android Photo Picker / SAF." });
    }
  }

  // 2. Android targetSdk checks
  const gradleFiles = files.filter((f) => path.basename(f) === "build.gradle" || path.basename(f) === "build.gradle.kts");
  for (const gf of gradleFiles) {
    const rel = path.relative(absRoot, gf).replace(/\\/g, "/");
    const text = fs.readFileSync(gf, "utf8");
    const m = text.match(/targetSdk(?:Version)?\s*[=\s]\s*(\d+)/);
    if (m && Number(m[1]) < MIN_GOOGLE_PLAY_TARGET_SDK) {
      findings.push({
        severity: "fail",
        platform: "android",
        file: rel,
        rule: "android-low-target-sdk",
        message: `targetSdk=${m[1]} is below Google Play's minimum requirement (${MIN_GOOGLE_PLAY_TARGET_SDK}+).`,
      });
    }
  }

  // 3. iOS Info.plist checks
  const plists = files.filter((f) => {
    const rel = path.relative(absRoot, f).replace(/\\/g, "/");
    return path.basename(f) === "Info.plist" && !/Tests?(\/|$)/.test(rel);
  });
  for (const pf of plists) {
    const rel = path.relative(absRoot, pf).replace(/\\/g, "/");
    const xml = fs.readFileSync(pf, "utf8");
    if (/<key>NSAllowsArbitraryLoads<\/key>\s*<true\s*\/>/m.test(xml)) {
      findings.push({ severity: "warn", platform: "ios", file: rel, rule: "ios-ats-disabled", message: "NSAllowsArbitraryLoads=true disables App Transport Security globally and triggers App Store review questions." });
    }
    // Detect empty or placeholder usage descriptions
    const descRe = /<key>(NS[A-Za-z]+UsageDescription)<\/key>\s*<string>([^<]*)<\/string>/g;
    let dm;
    while ((dm = descRe.exec(xml)) !== null) {
      const val = dm[2].trim();
      if (val.length < 12 || /^(todo|test|placeholder|needed|camera|photo)$/i.test(val)) {
        findings.push({
          severity: "fail",
          platform: "ios",
          file: rel,
          rule: "ios-weak-usage-description",
          message: `${dm[1]} has a weak/placeholder value ("${val}"); Apple requires a clear user-facing explanation of why the permission is needed.`,
        });
      }
    }
  }

  // 4. Hardcoded secrets & localhost URLs in client source
  const sourceFiles = files.filter((f) => {
    const rel = path.relative(absRoot, f).replace(/\\/g, "/");
    return /\.(dart|ts|tsx|js|jsx|kt|java|swift|m)$/i.test(rel) && !/(^|\/)(tests?|__tests__|specs?|mocks?|fixtures?)(\/|$)|\.(test|spec)\./i.test(rel);
  });
  for (const sf of sourceFiles) {
    const rel = path.relative(absRoot, sf).replace(/\\/g, "/");
    const text = fs.readFileSync(sf, "utf8");
    for (const sp of SECRET_PATTERNS) {
      if (sp.re.test(text)) {
        findings.push({
          severity: "fail",
          platform: "security",
          file: rel,
          rule: "hardcoded-client-secret",
          message: `Potential ${sp.name} hardcoded in client binary source. Move secrets to a backend proxy!`,
        });
      }
    }
    if (/https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?/i.test(text)) {
      findings.push({
        severity: "warn",
        platform: "cross-platform",
        file: rel,
        rule: "localhost-endpoint",
        message: "Hardcoded localhost/127.0.0.1/10.0.2.2 URL found in source; ensure release builds read production endpoints via env/flavor config.",
      });
    }
  }

  const fails = findings.filter((f) => f.severity === "fail").length;
  const warns = findings.filter((f) => f.severity === "warn").length;

  return {
    projectDir: absRoot,
    status: fails > 0 ? "FAIL" : warns > 0 ? "WARN" : "PASS",
    failCount: fails,
    warnCount: warns,
    findings,
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("preflight-scan.mjs")) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("-")) || ".";
  const asJson = args.includes("--json");
  const report = runReleasePreflight(target);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`# App Store & Google Play Preflight: ${report.projectDir}`);
    console.log(`Status: ${report.status} | Failures: ${report.failCount} | Warnings: ${report.warnCount}`);
    for (const f of report.findings) {
      console.log(`- [${f.severity.toUpperCase()}] (${f.platform}) ${f.file} [${f.rule}] — ${f.message}`);
    }
  }
}
