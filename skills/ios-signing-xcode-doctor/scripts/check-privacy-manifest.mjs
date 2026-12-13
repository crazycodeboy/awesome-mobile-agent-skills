#!/usr/bin/env node
/**
 * ios-signing-xcode-doctor: Scans iOS sources for Apple Required Reason APIs
 * and checks PrivacyInfo.xcprivacy declarations (ITMS-91053 prevention).
 * Zero external dependencies. Requires Node.js >= 20.
 *
 * Usage:
 *   node skills/ios-signing-xcode-doctor/scripts/check-privacy-manifest.mjs [projectDir] [--json]
 */

import fs from "node:fs";
import path from "node:path";

const IGNORE_DIRS = new Set(["node_modules", ".git", "build", "Pods", ".build", "DerivedData", ".dart_tool"]);

const REQUIRED_REASON_APIS = [
  {
    category: "NSPrivacyAccessedAPICategoryUserDefaults",
    label: "UserDefaults",
    pattern: /\b(UserDefaults|NSUserDefaults)\b/,
    suggestedReason: "CA92.1 (app-only access) or 1C8F.1 (app group access)",
  },
  {
    category: "NSPrivacyAccessedAPICategoryFileTimestamp",
    label: "File Timestamp APIs",
    pattern: /\b(creationDate|contentModificationDate|fileCreationDate|fileModificationDate|NSFileCreationDate|NSFileModificationDate)\b/,
    suggestedReason: "C617.1 (files inside app container) or DDA9.1 (display to user)",
  },
  {
    category: "NSPrivacyAccessedAPICategorySystemBootTime",
    label: "System Boot Time APIs",
    pattern: /\b(systemUptime|mach_absolute_time|mach_continuous_time)\b/,
    suggestedReason: "35F9.1 (measure elapsed time inside app)",
  },
  {
    category: "NSPrivacyAccessedAPICategoryDiskSpace",
    label: "Disk Space APIs",
    pattern: /\b(volumeAvailableCapacity|systemFreeSize|NSFileSystemFreeSize|statfs)\b/,
    suggestedReason: "E174.1 (check space before writing) or 85F4.1 (display to user)",
  },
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

export function auditIosPrivacyManifest(rootDir) {
  const absRoot = path.resolve(rootDir || ".");
  const allFiles = walk(absRoot);

  const manifests = allFiles.filter((f) => path.basename(f) === "PrivacyInfo.xcprivacy");
  const manifestText = manifests.map((m) => fs.readFileSync(m, "utf8")).join("\n");

  const codeFiles = allFiles.filter((f) => /\.(swift|m|mm|h)$/i.test(f));
  const detectedApis = new Map();

  for (const cf of codeFiles) {
    const content = fs.readFileSync(cf, "utf8");
    const rel = path.relative(absRoot, cf).replace(/\\/g, "/");
    for (const api of REQUIRED_REASON_APIS) {
      if (api.pattern.test(content)) {
        if (!detectedApis.has(api.category)) {
          detectedApis.set(api.category, { ...api, files: [] });
        }
        detectedApis.get(api.category).files.push(rel);
      }
    }
  }

  const missingDeclarations = [];
  for (const [category, info] of detectedApis.entries()) {
    if (!manifestText.includes(category)) {
      missingDeclarations.push({
        category,
        label: info.label,
        suggestedReason: info.suggestedReason,
        sampleFiles: info.files.slice(0, 5),
      });
    }
  }

  return {
    projectDir: absRoot,
    iosSourceFilesScanned: codeFiles.length,
    privacyManifestsFound: manifests.map((m) => path.relative(absRoot, m).replace(/\\/g, "/")),
    detectedApiCategories: [...detectedApis.keys()],
    missingDeclarations,
    status: missingDeclarations.length === 0 ? "PASS" : "FAIL",
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("check-privacy-manifest.mjs")) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("-")) || ".";
  const asJson = args.includes("--json");
  const report = auditIosPrivacyManifest(target);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`# iOS Privacy Manifest Audit: ${report.projectDir}`);
    console.log(`Status: ${report.status} | iOS files scanned: ${report.iosSourceFilesScanned} | PrivacyInfo.xcprivacy found: ${report.privacyManifestsFound.length}`);
    if (report.missingDeclarations.length > 0) {
      console.log("\n## Missing NSPrivacyAccessedAPIType Declarations (ITMS-91053 Risk)");
      for (const m of report.missingDeclarations) {
        console.log(`- [HIGH] ${m.category} (${m.label}) used in: ${m.sampleFiles.join(", ")}`);
        console.log(`  Suggested reason code: ${m.suggestedReason}`);
      }
    } else {
      console.log("\nAll detected Required Reason APIs are covered (or none detected).");
    }
  }
}
