#!/usr/bin/env node
/**
 * flutter-perf-jank-audit: Static Dart performance & memory anti-pattern scanner.
 * Zero external dependencies. Requires Node.js >= 20.
 *
 * Usage:
 *   node skills/flutter-perf-jank-audit/scripts/audit-dart-perf.mjs [flutterProjectDir] [--json]
 */

import fs from "node:fs";
import path from "node:path";

const RULES = [
  {
    id: "shrink-wrap-list",
    severity: "high",
    pattern: /\bshrinkWrap\s*:\s*true\b/,
    message: "shrinkWrap: true disables lazy viewport recycling; refactor to CustomScrollView + SliverList/SliverGrid for non-trivial lists.",
  },
  {
    id: "sync-io-ui-isolate",
    severity: "high",
    pattern: /\b(readAsStringSync|readAsBytesSync|writeAsStringSync|writeAsBytesSync|listSync|statSync)\s*\(/,
    message: "Synchronous File/Directory I/O blocks the UI isolate and causes frame jank; use async APIs or Isolate.run().",
  },
  {
    id: "uncached-network-image",
    severity: "medium",
    pattern: /Image\.network\s*\((?![\s\S]{0,220}cache(Width|Height))/m,
    message: "Image.network without cacheWidth/cacheHeight can decode full-resolution bitmaps into memory; set cacheWidth or use ResizeImage.",
  },
  {
    id: "opacity-savelayer",
    severity: "medium",
    pattern: /\bOpacity\s*\(\s*opacity\s*:/,
    message: "Opacity widget triggers expensive saveLayer calls in lists/animations; prefer FadeTransition, AnimatedOpacity, or Color.withValues(alpha: ...).",
  },
  {
    id: "json-decode-large-main-isolate",
    severity: "low",
    pattern: /\bjsonDecode\s*\(/,
    message: "Verify jsonDecode payload size; for payloads >50KB move parsing to Isolate.run() to prevent dropped frames.",
  },
];

function collectDartFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "build" || entry.name === ".dart_tool") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectDartFiles(full, out);
    } else if (entry.name.endsWith(".dart") && !entry.name.endsWith(".g.dart") && !entry.name.endsWith(".freezed.dart")) {
      out.push(full);
    }
  }
  return out;
}

export function auditDartProject(rootDir) {
  const absRoot = path.resolve(rootDir || ".");
  const scanDir = fs.existsSync(path.join(absRoot, "lib")) ? path.join(absRoot, "lib") : absRoot;
  const files = collectDartFiles(scanDir);
  const findings = [];

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split(/\r?\n/);
    const rel = path.relative(absRoot, file).replace(/\\/g, "/");

    for (const rule of RULES) {
      if (rule.id === "uncached-network-image") {
        let m;
        const re = /Image\.network\s*\(/g;
        while ((m = re.exec(content)) !== null) {
          const snippet = content.slice(m.index, m.index + 260);
          if (!/cache(Width|Height)/.test(snippet)) {
            const line = content.slice(0, m.index).split(/\r?\n/).length;
            findings.push({ file: rel, line, rule: rule.id, severity: rule.severity, message: rule.message });
          }
        }
        continue;
      }

      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        if (lineText.trim().startsWith("//")) continue;
        if (rule.pattern.test(lineText)) {
          findings.push({
            file: rel,
            line: i + 1,
            rule: rule.id,
            severity: rule.severity,
            message: rule.message,
          });
        }
      }
    }
  }

  return {
    projectDir: absRoot,
    filesScanned: files.length,
    totalFindings: findings.length,
    findings,
  };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("audit-dart-perf.mjs")) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("-")) || ".";
  const asJson = args.includes("--json");
  const result = auditDartProject(target);

  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`# Flutter Performance Static Audit: ${result.projectDir}`);
    console.log(`Dart files scanned: ${result.filesScanned} | Findings: ${result.totalFindings}`);
    for (const f of result.findings) {
      console.log(`- [${f.severity.toUpperCase()}] ${f.file}:${f.line} (${f.rule}) — ${f.message}`);
    }
  }
}
