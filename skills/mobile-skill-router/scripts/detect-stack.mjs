#!/usr/bin/env node
/**
 * mobile-skill-router: Deterministic mobile stack fingerprinter.
 * Zero external dependencies. Requires Node.js >= 20.
 *
 * Usage:
 *   node skills/mobile-skill-router/scripts/detect-stack.mjs [projectDir] [--json]
 */

import fs from "node:fs";
import path from "node:path";

function exists(base, rel) {
  return fs.existsSync(path.join(base, rel));
}

function readTextSafe(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
}

function findDirsMatching(base, predicate, maxDepth = 2, depth = 0) {
  const hits = [];
  if (depth > maxDepth) return hits;
  let entries = [];
  try {
    entries = fs.readdirSync(base, { withFileTypes: true });
  } catch {
    return hits;
  }
  for (const e of entries) {
    if (e.name.startsWith(".") || e.name === "node_modules" || e.name === "build" || e.name === "Pods") {
      continue;
    }
    const full = path.join(base, e.name);
    if (predicate(e.name, e.isDirectory(), full)) {
      hits.push(full);
    }
    if (e.isDirectory() && depth < maxDepth) {
      hits.push(...findDirsMatching(full, predicate, maxDepth, depth + 1));
    }
  }
  return hits;
}

export function detectMobileStack(rootDir) {
  const absRoot = path.resolve(rootDir || ".");
  const stacks = [];
  const signals = [];
  const recommendedSkills = new Set();
  const warnings = [];

  // 1. Flutter
  const pubspecPath = path.join(absRoot, "pubspec.yaml");
  if (fs.existsSync(pubspecPath)) {
    const pub = readTextSafe(pubspecPath);
    if (/^\s*flutter\s*:/m.test(pub) || /sdk:\s*flutter/m.test(pub)) {
      const sdkMatch = pub.match(/sdk:\s*["']?([^"'\r\n]+)["']?/);
      stacks.push({ name: "flutter", versionHint: sdkMatch ? sdkMatch[1].trim() : "detected" });
      signals.push("pubspec.yaml (flutter)");
      recommendedSkills.add("flutter-dep-doctor");
      recommendedSkills.add("flutter-ui-native-polish");
      recommendedSkills.add("flutter-perf-jank-audit");
      if (sdkMatch && /<3\.0\.0|>=2\.[0-9]\./.test(sdkMatch[1])) {
        warnings.push(`Dart SDK constraint (${sdkMatch[1].trim()}) looks legacy; run flutter-dep-doctor first.`);
      }
    }
  }

  // 2. React Native / Expo
  const pkgPath = path.join(absRoot, "package.json");
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readTextSafe(pkgPath));
      const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      if (allDeps["react-native"] || allDeps["expo"]) {
        const rnVer = allDeps["react-native"] || "via-expo";
        stacks.push({
          name: "react-native",
          versionHint: rnVer,
          expo: Boolean(allDeps["expo"]),
        });
        signals.push(`package.json (react-native: ${rnVer}${allDeps["expo"] ? ", expo" : ""})`);
        recommendedSkills.add("rn-new-arch-migrator");
        recommendedSkills.add("rn-native-bridge-guard");
        recommendedSkills.add("rn-bundle-size-diet");
      }
    } catch {
      warnings.push("Failed to parse package.json cleanly.");
    }
  }

  // 3. Native Android (standalone or embedded inside Flutter/RN)
  const androidGradleCandidates = [
    "build.gradle",
    "build.gradle.kts",
    "app/build.gradle",
    "app/build.gradle.kts",
    "android/build.gradle",
    "android/build.gradle.kts",
    "android/app/build.gradle",
    "android/app/build.gradle.kts",
  ].filter((rel) => exists(absRoot, rel));

  if (androidGradleCandidates.length > 0) {
    stacks.push({ name: "android", versionHint: androidGradleCandidates[0] });
    signals.push(...androidGradleCandidates.slice(0, 2));
    recommendedSkills.add("android-gradle-r8-guard");
  }

  // 4. Native iOS (standalone or embedded)
  const iosHits = findDirsMatching(
    absRoot,
    (name, isDir) =>
      (isDir && (name.endsWith(".xcodeproj") || name.endsWith(".xcworkspace"))) ||
      (!isDir && (name === "Podfile" || name === "Package.swift")),
    2
  );
  if (iosHits.length > 0) {
    const relHits = iosHits.map((h) => path.relative(absRoot, h));
    stacks.push({ name: "ios", versionHint: relHits[0] });
    signals.push(...relHits.slice(0, 2));
    recommendedSkills.add("ios-signing-xcode-doctor");
  }

  // 5. HarmonyOS NEXT
  if (exists(absRoot, "oh-package.json5") || exists(absRoot, "ohos/oh-package.json5") || exists(absRoot, "AppScope/app.json5")) {
    stacks.push({ name: "harmonyos", versionHint: "oh-package.json5" });
    signals.push("HarmonyOS NEXT project descriptor");
    recommendedSkills.add("harmonyos-porting-guide");
  }

  // 6. Always relevant cross-platform skills when any mobile stack is found
  if (stacks.length > 0) {
    recommendedSkills.add("app-store-release-preflight");
    recommendedSkills.add("mobile-device-test-harness");
  }

  // 7. Detect AI SDK usage hints
  const pkgRaw = readTextSafe(pkgPath);
  const pubRaw = readTextSafe(pubspecPath);
  if (/(openai|anthropic|@google\/genai|google_generative_ai|langchain|vercel\/ai|mcp)/i.test(pkgRaw + "\n" + pubRaw)) {
    signals.push("AI SDK dependency detected");
    recommendedSkills.add("mobile-ai-sdk-integrator");
  }

  return {
    projectDir: absRoot,
    detectedStacks: stacks,
    signals,
    recommendedSkills: [...recommendedSkills],
    warnings,
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("detect-stack.mjs")) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("-")) || ".";
  const asJson = args.includes("--json");
  const result = detectMobileStack(target);

  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`# Mobile Stack Fingerprint: ${result.projectDir}`);
    if (result.detectedStacks.length === 0) {
      console.log("No mobile project markers found (pubspec.yaml, react-native, Gradle, Xcode/Podfile, oh-package.json5).");
    } else {
      console.log("\nDetected stacks:");
      for (const s of result.detectedStacks) {
        console.log(`- ${s.name} (${s.versionHint})`);
      }
      console.log("\nRecommended skills (pick minimal 1-3 for your current task):");
      for (const sk of result.recommendedSkills) {
        console.log(`- ${sk}`);
      }
    }
    if (result.warnings.length > 0) {
      console.log("\nWarnings:");
      for (const w of result.warnings) console.log(`- [WARN] ${w}`);
    }
  }
}
