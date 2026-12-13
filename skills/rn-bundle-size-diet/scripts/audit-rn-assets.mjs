#!/usr/bin/env node
/**
 * rn-bundle-size-diet: Audits oversized/duplicate mobile assets and Android release shrink flags.
 * Zero external dependencies. Requires Node.js >= 20.
 *
 * Usage:
 *   node skills/rn-bundle-size-diet/scripts/audit-rn-assets.mjs [projectDir] [--threshold-kb=200] [--json]
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ASSET_EXTS = new Set([".png", ".jpg", ".jpeg", ".gif", ".bmp", ".tiff", ".webp", ".ttf", ".otf", ".mp4", ".mov", ".wav", ".mp3", ".json"]);
const IGNORE_DIRS = new Set(["node_modules", ".git", "build", "Pods", ".gradle", "dist", "coverage", ".expo"]);

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, files);
    } else {
      files.push(full);
    }
  }
  return files;
}

export function auditRnAssets(rootDir, thresholdKb = 200) {
  const absRoot = path.resolve(rootDir || ".");
  const thresholdBytes = thresholdKb * 1024;
  const allFiles = walk(absRoot);

  const oversized = [];
  const byHash = new Map();
  const configWarnings = [];

  for (const file of allFiles) {
    const ext = path.extname(file).toLowerCase();
    if (!ASSET_EXTS.has(ext)) continue;
    const baseName = path.basename(file);
    if (baseName === "package.json" || baseName === "package-lock.json" || baseName === "tsconfig.json") continue;

    const stat = fs.statSync(file);
    const rel = path.relative(absRoot, file).replace(/\\/g, "/");

    if (stat.size >= thresholdBytes) {
      oversized.push({
        file: rel,
        sizeKb: Math.round((stat.size / 1024) * 10) / 10,
        ext,
        hint: ext === ".png" || ext === ".jpg" || ext === ".jpeg"
          ? "Convert to WebP/AVIF or resize to @3x max display dimensions."
          : ext === ".ttf" || ext === ".otf"
            ? "Subset unused glyphs or drop unused icon font packs."
            : "Move large media to CDN/on-demand download if non-critical at launch.",
      });
    }

    if (stat.size >= 4096) {
      const hash = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
      if (!byHash.has(hash)) byHash.set(hash, []);
      byHash.get(hash).push({ file: rel, sizeKb: Math.round((stat.size / 1024) * 10) / 10 });
    }
  }

  const duplicates = [];
  for (const group of byHash.values()) {
    if (group.length > 1) {
      duplicates.push({
        files: group.map((g) => g.file),
        wastedKb: Math.round(group[0].sizeKb * (group.length - 1) * 10) / 10,
      });
    }
  }

  // Check android/app/build.gradle(.kts)
  for (const candidate of ["android/app/build.gradle", "android/app/build.gradle.kts"]) {
    const full = path.join(absRoot, candidate);
    if (!fs.existsSync(full)) continue;
    const text = fs.readFileSync(full, "utf8");
    if (/(minifyEnabled|isMinifyEnabled)\s*=?\s*false/.test(text) || !/(minifyEnabled|isMinifyEnabled)/.test(text)) {
      configWarnings.push(`${candidate}: Release code shrinking (minifyEnabled / isMinifyEnabled) appears disabled or missing.`);
    }
    if (!/(shrinkResources|isShrinkResources)\s*=?\s*true/.test(text)) {
      configWarnings.push(`${candidate}: shrinkResources is not explicitly enabled for release builds.`);
    }
  }

  // Check package.json heavy libs
  const pkgPath = path.join(absRoot, "package.json");
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      const deps = pkg.dependencies || {};
      if (deps["moment"]) configWarnings.push("package.json: 'moment' adds heavy locale weight; consider migrating to 'dayjs' or 'date-fns'.");
      if (deps["lodash"]) configWarnings.push("package.json: Full 'lodash' can bloat Metro bundles if imported wholesale; verify targeted imports.");
    } catch {
      // ignore parse errors
    }
  }

  oversized.sort((a, b) => b.sizeKb - a.sizeKb);

  return {
    projectDir: absRoot,
    thresholdKb,
    oversizedAssets: oversized,
    duplicateGroups: duplicates,
    configWarnings,
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("audit-rn-assets.mjs")) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("-")) || ".";
  const asJson = args.includes("--json");
  const thArg = args.find((a) => a.startsWith("--threshold-kb="));
  const thresholdKb = thArg ? Number(thArg.split("=")[1]) : 200;

  const report = auditRnAssets(target, thresholdKb);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`# Mobile Asset & Bundle Size Audit: ${report.projectDir}`);
    console.log(`Oversized assets (>=${report.thresholdKb} KB): ${report.oversizedAssets.length} | Duplicate groups: ${report.duplicateGroups.length}`);
    for (const a of report.oversizedAssets) {
      console.log(`- [SIZE] ${a.file} (${a.sizeKb} KB) — ${a.hint}`);
    }
    for (const d of report.duplicateGroups) {
      console.log(`- [DUP] Wasting ~${d.wastedKb} KB across: ${d.files.join(", ")}`);
    }
    for (const w of report.configWarnings) {
      console.log(`- [CONFIG] ${w}`);
    }
  }
}
