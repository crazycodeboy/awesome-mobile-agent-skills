#!/usr/bin/env node
/**
 * flutter-dep-doctor: Deterministic pubspec.yaml dependency & Dart SDK auditor.
 * Zero external dependencies. Requires Node.js >= 20.
 *
 * Usage:
 *   node skills/flutter-dep-doctor/scripts/pubcheck.mjs [path/to/pubspec.yaml|projectDir] [--json]
 */

import fs from "node:fs";
import path from "node:path";

const DEPRECATED_PACKAGES = {
  connectivity: {
    replacement: "connectivity_plus",
    severity: "high",
    verify: "v6+ returns List<ConnectivityResult>; verify offline-to-WiFi recovery and timeout behavior.",
  },
  package_info: {
    replacement: "package_info_plus",
    severity: "high",
    verify: "Verify version/buildNumber fields on both Android and iOS release builds.",
  },
  device_info: {
    replacement: "device_info_plus",
    severity: "high",
    verify: "Check Android 13+ / iOS simulator model fields and nullability.",
  },
  share: {
    replacement: "share_plus",
    severity: "high",
    verify: "On iPadOS, supply sharePositionOrigin to prevent popover crash.",
  },
  sensors: {
    replacement: "sensors_plus",
    severity: "medium",
    verify: "Migrate stream subscriptions to accelerometerEventStream() / userAccelerometerEventStream().",
  },
  battery: {
    replacement: "battery_plus",
    severity: "medium",
    verify: "Verify battery state stream listener cleanup on dispose.",
  },
  android_alarm_manager: {
    replacement: "android_alarm_manager_plus",
    severity: "high",
    verify: "Verify Android 12+ SCHEDULE_EXACT_ALARM permission handling.",
  },
  flutter_markdown: {
    replacement: "flutter_markdown_plus",
    severity: "high",
    verify: "Re-test tables, code blocks, and onTapLink callbacks.",
  },
  moor: {
    replacement: "drift",
    severity: "high",
    verify: "Open a copy of an existing production SQLite DB to verify schema migration.",
  },
  moor_generator: {
    replacement: "drift_dev",
    severity: "high",
    verify: "Re-run build_runner and check generated companion/table APIs.",
  },
  moor_flutter: {
    replacement: "drift + sqlite3_flutter_libs",
    severity: "high",
    verify: "Switch executor to NativeDatabase.createInBackground().",
  },
  pedantic: {
    replacement: "flutter_lints",
    severity: "medium",
    verify: "Update analysis_options.yaml include path and resolve new lint warnings.",
  },
  effective_dart: {
    replacement: "flutter_lints or very_good_analysis",
    severity: "medium",
    verify: "Update analysis_options.yaml include target.",
  },
  uni_links: {
    replacement: "app_links",
    severity: "high",
    verify: "Test cold-start initial link and warm-start link stream on Android & iOS.",
  },
  firebase_dynamic_links: {
    replacement: "app_links (Universal Links / App Links)",
    severity: "high",
    verify: "Firebase Dynamic Links was shut down; migrate links to self-hosted App Links / Universal Links.",
  },
  js: {
    replacement: "web + dart:js_interop",
    severity: "high",
    verify: "Required for Flutter Web WASM compilation.",
  },
  flutter_webview_plugin: {
    replacement: "webview_flutter",
    severity: "high",
    verify: "Migrate to WebViewController API (v4+) and verify JS channel security.",
  },
  progress_dialog: {
    replacement: "flutter_easyloading or native Dialog",
    severity: "medium",
    verify: "Check BuildContext mounted state before dismissing dialogs.",
  },
  toast: {
    replacement: "fluttertoast or ScaffoldMessenger",
    severity: "low",
    verify: "Ensure overlay context is valid on Android 11+.",
  },
};

function parseSemverFloor(constraint) {
  const m = constraint.match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3] || 0) };
}

export function auditPubspecContent(content, sourcePath = "pubspec.yaml") {
  const lines = content.split(/\r?\n/);
  let section = null;
  let dartSdkConstraint = null;
  const dependencies = [];
  const deprecatedHits = [];
  const riskFlags = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    const stripped = raw.replace(/#.*$/, "");
    if (!stripped.trim()) continue;

    // Top-level YAML key
    if (/^[a-zA-Z0-9_-]+\s*:/.test(stripped)) {
      section = stripped.split(":")[0].trim();
      continue;
    }

    if (section === "environment") {
      const m = stripped.match(/^\s{2}sdk\s*:\s*["']?([^"']+)["']?\s*$/);
      if (m) dartSdkConstraint = m[1].trim();
    }

    if (section === "dependencies" || section === "dev_dependencies" || section === "dependency_overrides") {
      const depMatch = stripped.match(/^\s{2}([a-zA-Z0-9_]+)\s*:\s*(.*)$/);
      if (depMatch) {
        const name = depMatch[1];
        const value = depMatch[2].trim();
        dependencies.push({ name, value: value || "(block)", section, line: lineNo });

        if (DEPRECATED_PACKAGES[name]) {
          deprecatedHits.push({
            package: name,
            section,
            line: lineNo,
            current: value || "(block)",
            ...DEPRECATED_PACKAGES[name],
          });
        }
        if (value === "any") {
          riskFlags.push({
            severity: "medium",
            line: lineNo,
            message: `Package '${name}' uses unpinned version 'any'; pin a semver range for reproducible builds.`,
          });
        }
      }
    }
  }

  if (dartSdkConstraint) {
    const floor = parseSemverFloor(dartSdkConstraint);
    if (floor) {
      if (floor.major < 2 || (floor.major === 2 && floor.minor < 12)) {
        riskFlags.push({
          severity: "high",
          line: 1,
          message: `Dart SDK floor '${dartSdkConstraint}' is pre-null-safety (<2.12.0). Do NOT just bump the constraint without migrating Dart source files.`,
        });
      } else if (floor.major < 3) {
        riskFlags.push({
          severity: "medium",
          line: 1,
          message: `Dart SDK floor '${dartSdkConstraint}' is below Dart 3.0. Plan a Dart 3 / sound null-safety upgrade.`,
        });
      }
    }
  } else {
    riskFlags.push({
      severity: "low",
      line: 1,
      message: "Missing environment.sdk constraint in pubspec.yaml.",
    });
  }

  return {
    sourcePath,
    dartSdkConstraint,
    totalDependenciesScanned: dependencies.length,
    deprecatedCount: deprecatedHits.length,
    deprecatedPackages: deprecatedHits,
    riskFlags,
  };
}

export function auditPubspecPath(targetPath) {
  let filePath = path.resolve(targetPath || ".");
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "pubspec.yaml");
  }
  if (!fs.existsSync(filePath)) {
    throw new Error(`pubspec.yaml not found at: ${filePath}`);
  }
  return auditPubspecContent(fs.readFileSync(filePath, "utf8"), filePath);
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("pubcheck.mjs")) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("-")) || ".";
  const asJson = args.includes("--json");
  try {
    const report = auditPubspecPath(target);
    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`# Flutter Dependency Audit: ${report.sourcePath}`);
      console.log(`Dart SDK: ${report.dartSdkConstraint || "(unspecified)"} | Dependencies scanned: ${report.totalDependenciesScanned}`);
      if (report.deprecatedPackages.length > 0) {
        console.log(`\n## Deprecated / Discontinued Packages (${report.deprecatedPackages.length})`);
        for (const d of report.deprecatedPackages) {
          console.log(`- [${d.severity.toUpperCase()}] ${d.package} (line ${d.line}) -> ${d.replacement}`);
          console.log(`  Verify: ${d.verify}`);
        }
      } else {
        console.log("\nNo known discontinued packages detected.");
      }
      if (report.riskFlags.length > 0) {
        console.log(`\n## SDK & Config Risks (${report.riskFlags.length})`);
        for (const r of report.riskFlags) {
          console.log(`- [${r.severity.toUpperCase()}] ${r.message}`);
        }
      }
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
