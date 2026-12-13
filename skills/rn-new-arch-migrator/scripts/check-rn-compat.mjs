#!/usr/bin/env node
/**
 * rn-new-arch-migrator: Deterministic React Native New Architecture readiness checker.
 * Zero external dependencies. Requires Node.js >= 20.
 *
 * Usage:
 *   node skills/rn-new-arch-migrator/scripts/check-rn-compat.mjs [projectDir] [--json]
 */

import fs from "node:fs";
import path from "node:path";

const LEGACY_RN_LIBS = {
  "@react-native-community/async-storage": {
    replacement: "@react-native-async-storage/async-storage (>=2.x)",
    severity: "high",
    note: "Old community scope lacks TurboModule specs.",
  },
  "@react-native-community/masked-view": {
    replacement: "@react-native-masked-view/masked-view",
    severity: "medium",
    note: "Verify Fabric interop or replace with react-native-svg masks.",
  },
  "react-native-splash-screen": {
    replacement: "react-native-bootsplash (or AndroidX SplashScreen + LaunchScreen.storyboard)",
    severity: "medium",
    note: "Legacy splash module may need interop or native Android 12+ SplashScreen API alignment.",
  },
  "react-native-fast-image": {
    replacement: "expo-image or @d11/react-native-fast-image",
    severity: "high",
    note: "Original DylanVann/react-native-fast-image is unmaintained and breaks under Fabric/Bridgeless.",
  },
  "react-native-linear-gradient": {
    replacement: "react-native-linear-gradient (>=2.8.3) or expo-linear-gradient",
    severity: "low",
    note: "Ensure version supports Fabric or interop cleanly.",
  },
  "react-native-camera": {
    replacement: "react-native-vision-camera (>=4.x)",
    severity: "high",
    note: "react-native-camera is deprecated and incompatible with modern AGP/New Arch.",
  },
  "react-native-firebase": {
    replacement: "@react-native-firebase/app (+ modular packages)",
    severity: "high",
    note: "Monolithic v5 package is obsolete.",
  },
  "lottie-react-native": {
    minMajor: 6,
    replacement: "lottie-react-native (>=6.x / 7.x)",
    severity: "medium",
    note: "Fabric support requires v6+.",
  },
  "react-native-reanimated": {
    minMajor: 3,
    replacement: "react-native-reanimated (>=3.16 / 4.x)",
    severity: "high",
    note: "New Architecture requires Reanimated 3.16+ or 4.x.",
  },
  "react-native-gesture-handler": {
    minMajor: 2,
    replacement: "react-native-gesture-handler (>=2.20+)",
    severity: "high",
    note: "Fabric requires Gesture Handler v2.20+.",
  },
  "react-native-screens": {
    minMajor: 4,
    replacement: "react-native-screens (>=4.x)",
    severity: "medium",
    note: "Fabric & Bridgeless stability fixes landed in v4+.",
  },
};

function parseMajor(verRange) {
  const m = String(verRange || "").match(/(\d+)\.(\d+)/);
  return m ? { major: Number(m[1]), minor: Number(m[2]) } : null;
}

export function auditReactNativeProject(rootDir) {
  const absRoot = path.resolve(rootDir || ".");
  const pkgPath = path.join(absRoot, "package.json");
  if (!fs.existsSync(pkgPath)) {
    throw new Error(`package.json not found at: ${pkgPath}`);
  }
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const rnVersion = deps["react-native"] || null;
  const expoVersion = deps["expo"] || null;

  const issues = [];
  const config = {
    reactNativeVersion: rnVersion,
    expoVersion,
    androidNewArchEnabled: null,
    androidHermesEnabled: null,
    iosPodfileFound: false,
  };

  if (rnVersion) {
    const parsed = parseMajor(rnVersion);
    if (parsed && parsed.major === 0 && parsed.minor < 76) {
      issues.push({
        severity: "high",
        source: "package.json",
        item: "react-native",
        message: `React Native ${rnVersion} is below 0.76 (New Architecture default baseline). Upgrade RN before enabling Bridgeless.`,
      });
    }
  } else if (!expoVersion) {
    issues.push({
      severity: "high",
      source: "package.json",
      item: "react-native",
      message: "Neither 'react-native' nor 'expo' found in package.json.",
    });
  }

  for (const [lib, rule] of Object.entries(LEGACY_RN_LIBS)) {
    if (!deps[lib]) continue;
    const current = deps[lib];
    if (rule.minMajor) {
      const parsed = parseMajor(current);
      if (parsed && parsed.major < rule.minMajor) {
        issues.push({
          severity: rule.severity,
          source: "package.json",
          item: lib,
          message: `${lib}@${current} is too old for New Arch -> upgrade to ${rule.replacement}. ${rule.note}`,
        });
      }
    } else {
      issues.push({
        severity: rule.severity,
        source: "package.json",
        item: lib,
        message: `${lib}@${current} flagged -> ${rule.replacement}. ${rule.note}`,
      });
    }
  }

  const gradlePropsPath = path.join(absRoot, "android", "gradle.properties");
  if (fs.existsSync(gradlePropsPath)) {
    const props = fs.readFileSync(gradlePropsPath, "utf8");
    const newArch = props.match(/^\s*newArchEnabled\s*=\s*(true|false)/m);
    const hermes = props.match(/^\s*hermesEnabled\s*=\s*(true|false)/m);
    config.androidNewArchEnabled = newArch ? newArch[1] === "true" : null;
    config.androidHermesEnabled = hermes ? hermes[1] === "true" : null;

    if (config.androidNewArchEnabled === false) {
      issues.push({
        severity: "medium",
        source: "android/gradle.properties",
        item: "newArchEnabled",
        message: "newArchEnabled=false is explicitly disabling New Architecture on Android.",
      });
    }
    if (config.androidHermesEnabled === false) {
      issues.push({
        severity: "high",
        source: "android/gradle.properties",
        item: "hermesEnabled",
        message: "hermesEnabled=false; JSC is deprecated/removed in modern RN. Enable Hermes for New Arch and faster startup.",
      });
    }
  }

  const podfilePath = path.join(absRoot, "ios", "Podfile");
  if (fs.existsSync(podfilePath)) {
    config.iosPodfileFound = true;
    const podfile = fs.readFileSync(podfilePath, "utf8");
    if (/RCT_NEW_ARCH_ENABLED['"\]]*\s*=\s*['"]?0['"]?/.test(podfile)) {
      issues.push({
        severity: "medium",
        source: "ios/Podfile",
        item: "RCT_NEW_ARCH_ENABLED",
        message: "Podfile forces RCT_NEW_ARCH_ENABLED=0.",
      });
    }
    if (/use_frameworks!\s*$/.test(podfile) && !/linkage:\s*:static/.test(podfile)) {
      issues.push({
        severity: "low",
        source: "ios/Podfile",
        item: "use_frameworks!",
        message: "Dynamic use_frameworks! can break New Arch / Firebase pods unless linkage: :static is configured.",
      });
    }
  }

  return {
    projectDir: absRoot,
    config,
    totalIssues: issues.length,
    issues,
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("check-rn-compat.mjs")) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("-")) || ".";
  const asJson = args.includes("--json");
  try {
    const report = auditReactNativeProject(target);
    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`# React Native New Architecture Audit: ${report.projectDir}`);
      console.log(`RN: ${report.config.reactNativeVersion || "none"} | Android newArch: ${report.config.androidNewArchEnabled} | Hermes: ${report.config.androidHermesEnabled}`);
      if (report.issues.length === 0) {
        console.log("\nNo obvious New Architecture blockers detected in manifests.");
      } else {
        console.log(`\n## Blockers & Warnings (${report.issues.length})`);
        for (const i of report.issues) {
          console.log(`- [${i.severity.toUpperCase()}] (${i.source}) ${i.item}: ${i.message}`);
        }
      }
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
