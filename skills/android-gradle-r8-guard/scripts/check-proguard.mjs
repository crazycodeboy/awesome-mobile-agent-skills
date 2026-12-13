#!/usr/bin/env node
/**
 * android-gradle-r8-guard: Audits Gradle files, AndroidX flags, and R8/ProGuard rules.
 * Zero external dependencies. Requires Node.js >= 20.
 *
 * Usage:
 *   node skills/android-gradle-r8-guard/scripts/check-proguard.mjs [projectDir] [--json]
 */

import fs from "node:fs";
import path from "node:path";

const IGNORE_DIRS = new Set(["node_modules", ".git", "build", ".gradle", "Pods", ".dart_tool"]);

function findFiles(dir, matcher, out = [], maxDepth = 4, depth = 0) {
  if (depth > maxDepth || !fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findFiles(full, matcher, out, maxDepth, depth + 1);
    } else if (matcher(entry.name, full)) {
      out.push(full);
    }
  }
  return out;
}

export function auditAndroidGradleAndR8(rootDir) {
  const absRoot = path.resolve(rootDir || ".");
  const gradleFiles = findFiles(absRoot, (n) => n === "build.gradle" || n === "build.gradle.kts" || n === "settings.gradle" || n === "settings.gradle.kts");
  const proguardFiles = findFiles(absRoot, (n) => n.endsWith(".pro") || n.includes("proguard"));
  const propsFiles = findFiles(absRoot, (n) => n === "gradle.properties");

  const findings = [];
  let combinedGradle = "";
  let combinedProguard = "";
  let minifyEnabled = false;

  for (const gf of gradleFiles) {
    const rel = path.relative(absRoot, gf).replace(/\\/g, "/");
    const text = fs.readFileSync(gf, "utf8");
    combinedGradle += "\n" + text;

    if (/\bjcenter\s*\(\s*\)/.test(text)) {
      findings.push({
        severity: "high",
        file: rel,
        rule: "dead-jcenter",
        message: "jcenter() is shut down; replace with mavenCentral() and google().",
      });
    }
    if (/^\s*(compile|testCompile|androidTestCompile)\s+["']/m.test(text)) {
      findings.push({
        severity: "high",
        file: rel,
        rule: "removed-compile-dsl",
        message: "Legacy 'compile' configuration was removed in Gradle 7+/AGP 8+; migrate to 'implementation' / 'api'.",
      });
    }
    if (/com\.android\.support[:.]/.test(text)) {
      findings.push({
        severity: "high",
        file: rel,
        rule: "legacy-support-lib",
        message: "Legacy com.android.support dependency detected; migrate to AndroidX equivalents.",
      });
    }
    if (/(com\.android\.application|com\.android\.library)/.test(text) && !/\bnamespace\s*=?\s*["']/.test(text)) {
      findings.push({
        severity: "medium",
        file: rel,
        rule: "missing-agp8-namespace",
        message: "Missing 'namespace' inside android { } block (mandatory in AGP 8.0+).",
      });
    }
    if (/(minifyEnabled|isMinifyEnabled)\s*=?\s*true/.test(text)) {
      minifyEnabled = true;
    }
  }

  for (const pf of proguardFiles) {
    combinedProguard += "\n" + fs.readFileSync(pf, "utf8");
  }

  for (const pr of propsFiles) {
    const rel = path.relative(absRoot, pr).replace(/\\/g, "/");
    const text = fs.readFileSync(pr, "utf8");
    if (/android\.enableJetifier\s*=\s*true/.test(text)) {
      findings.push({
        severity: "low",
        file: rel,
        rule: "jetifier-overhead",
        message: "android.enableJetifier=true slows Gradle builds; disable it once all dependencies are native AndroidX.",
      });
    }
  }

  if (minifyEnabled) {
    const usesGson = /com\.google\.code\.gson|gson/i.test(combinedGradle);
    const usesRetrofit = /com\.squareup\.retrofit2|retrofit/i.test(combinedGradle);
    const hasSignatureKeep = /-keepattributes\s+[^\r\n]*Signature/.test(combinedProguard);
    const hasGsonKeep = /com\.google\.gson|@Keep|SerializedName/.test(combinedProguard);

    if (usesGson && (!hasSignatureKeep || !hasGsonKeep)) {
      findings.push({
        severity: "high",
        file: proguardFiles[0] ? path.relative(absRoot, proguardFiles[0]).replace(/\\/g, "/") : "proguard-rules.pro",
        rule: "r8-gson-missing-keep",
        message: "Gson + minifyEnabled detected without explicit Signature/DTO keep rules; R8 full mode can break JSON deserialization in release builds.",
      });
    }
    if (usesRetrofit && !hasSignatureKeep) {
      findings.push({
        severity: "medium",
        file: proguardFiles[0] ? path.relative(absRoot, proguardFiles[0]).replace(/\\/g, "/") : "proguard-rules.pro",
        rule: "r8-retrofit-signature",
        message: "Retrofit + minifyEnabled detected without '-keepattributes Signature'; verify consumer ProGuard rules and generic return types.",
      });
    }
  }

  return {
    projectDir: absRoot,
    gradleFilesScanned: gradleFiles.length,
    proguardFilesScanned: proguardFiles.length,
    minifyEnabled,
    totalFindings: findings.length,
    findings,
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("check-proguard.mjs")) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("-")) || ".";
  const asJson = args.includes("--json");
  const report = auditAndroidGradleAndR8(target);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`# Android Gradle & R8 Audit: ${report.projectDir}`);
    console.log(`Gradle files: ${report.gradleFilesScanned} | ProGuard files: ${report.proguardFilesScanned} | minifyEnabled: ${report.minifyEnabled}`);
    if (report.findings.length === 0) {
      console.log("\nNo Gradle/R8 hazards detected.");
    } else {
      for (const f of report.findings) {
        console.log(`- [${f.severity.toUpperCase()}] ${f.file} (${f.rule}) — ${f.message}`);
      }
    }
  }
}
