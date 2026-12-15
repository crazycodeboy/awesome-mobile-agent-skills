#!/usr/bin/env node
/**
 * mobile-audit — Zero-dependency CLI auditor for Flutter, React Native, Android, iOS & HarmonyOS.
 * Powered by https://github.com/crazycodeboy/awesome-mobile-agent-skills
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runUnifiedAudit } from "../scripts/audit-all.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_PATH = path.resolve(__dirname, "..", "package.json");
const PKG = JSON.parse(fs.readFileSync(PKG_PATH, "utf8"));

function createPalette(useColor) {
  const wrap = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : String(s));
  return {
    bold: wrap("1"),
    dim: wrap("2"),
    red: wrap("31"),
    boldRed: wrap("1;31"),
    green: wrap("32"),
    boldGreen: wrap("1;32"),
    yellow: wrap("33"),
    boldYellow: wrap("1;33"),
    cyan: wrap("36"),
    boldCyan: wrap("1;36"),
    magenta: wrap("35"),
  };
}

function formatHelp(c) {
  return `${c.boldCyan(`mobile-audit v${PKG.version}`)} ${c.dim("— Zero-dependency mobile engineering auditor")}

${c.bold("Usage:")}
  mobile-audit [projectDir] [options]

${c.bold("Options:")}
  --only=<list>   Run specific auditors: flutter, rn, android, ios, preflight
  --strict        Exit with code 1 if any HIGH or FAIL finding is detected (CI mode)
  --json          Output structured JSON (no ANSI colors)
  --skills        Print detected stacks and matching Agent Skills install command only
  --no-color      Disable colored output
  -v, --version   Show CLI version
  -h, --help      Show this help message

${c.bold("Examples:")}
  mobile-audit .
  mobile-audit ./my-flutter-app --strict
  mobile-audit ./my-rn-app --only=rn,preflight --json
  mobile-audit . --skills

${c.dim("Repo: https://github.com/crazycodeboy/awesome-mobile-agent-skills")}
${c.dim("Docs: https://skills.geekailab.com")}`;
}

function sevTag(sev, c) {
  const s = String(sev || "").toUpperCase();
  if (s === "HIGH" || s === "FAIL") return c.boldRed(`[${s}]`);
  if (s === "MEDIUM" || s === "WARN") return c.boldYellow(`[${s}]`);
  return c.cyan(`[${s || "LOW"}]`);
}

export function renderTextReport(result, useColor = false) {
  const c = createPalette(useColor);
  const lines = [];
  const stacks = result.detectedStacks.map((s) => s.name);

  lines.push(`${c.boldCyan(`mobile-audit v${PKG.version}`)} ${c.dim("· Zero-dep Mobile Engineering Auditor")}`);
  lines.push(`${c.dim("Target:")} ${result.projectDir}`);
  lines.push(
    `${c.dim("Stacks:")} ${stacks.length ? c.bold(stacks.join(" · ")) : c.yellow("none detected")} ${c.dim(`(${result.summary.auditorsRun} auditors run)`)}`
  );

  if (stacks.length === 0) {
    lines.push("");
    lines.push(c.yellow("No mobile project markers found (pubspec.yaml, react-native package.json, Gradle, Xcode/Podfile, oh-package.json5)."));
    lines.push(c.dim("Pass a subdirectory path if your mobile app lives inside a monorepo (e.g. mobile-audit ./mobile)."));
    return lines.join("\n");
  }

  const s = result.summary;
  const summaryLine =
    s.totalFindings === 0
      ? c.boldGreen("✓ PASS — 0 findings across all matching auditors")
      : `${s.highOrFail > 0 ? c.boldRed(`${s.highOrFail} HIGH/FAIL`) : c.green("0 HIGH/FAIL")} · ${
          s.mediumOrWarn > 0 ? c.boldYellow(`${s.mediumOrWarn} WARN/MED`) : c.dim("0 WARN/MED")
        } · ${c.cyan(`${s.low} LOW`)} ${c.dim(`(${s.totalFindings} total)`)}`;
  lines.push(`${c.dim("Result:")} ${summaryLine}`);

  const r = result.reports;

  if (r.flutterDeps) {
    const count = r.flutterDeps.deprecatedCount + r.flutterDeps.riskFlags.length;
    lines.push("");
    lines.push(c.bold(`Flutter Dependencies`) + " " + (count === 0 ? c.green("✓ PASS") : c.dim(`(${r.flutterDeps.deprecatedCount} deprecated, ${r.flutterDeps.riskFlags.length} SDK/config risks)`)));
    for (const d of r.flutterDeps.deprecatedPackages) {
      lines.push(`  ${sevTag(d.severity, c)} ${c.bold(d.package)} ${c.dim(`(line ${d.line})`)} -> ${c.green(d.replacement)}`);
      lines.push(`         ${c.dim(d.verify)}`);
    }
    for (const f of r.flutterDeps.riskFlags) {
      lines.push(`  ${sevTag(f.severity, c)} ${f.message}`);
    }
  }

  if (r.flutterPerf) {
    lines.push("");
    lines.push(c.bold(`Flutter Static Performance`) + " " + (r.flutterPerf.totalFindings === 0 ? c.green(`✓ PASS (${r.flutterPerf.filesScanned} Dart files)`) : c.dim(`(${r.flutterPerf.totalFindings} findings across ${r.flutterPerf.filesScanned} Dart files)`)));
    for (const f of r.flutterPerf.findings.slice(0, 12)) {
      lines.push(`  ${sevTag(f.severity, c)} ${f.file}:${f.line} ${c.dim(`(${f.rule})`)} — ${f.message}`);
    }
    if (r.flutterPerf.findings.length > 12) {
      lines.push(c.dim(`  ... and ${r.flutterPerf.findings.length - 12} more (run with --json for full list)`));
    }
  }

  if (r.reactNativeCompat) {
    lines.push("");
    lines.push(c.bold(`React Native New Architecture`) + " " + (r.reactNativeCompat.totalIssues === 0 ? c.green("✓ PASS") : c.dim(`(${r.reactNativeCompat.totalIssues} blockers/warnings)`)));
    for (const i of r.reactNativeCompat.issues) {
      lines.push(`  ${sevTag(i.severity, c)} ${c.bold(i.item)} ${c.dim(`(${i.source})`)} — ${i.message}`);
    }
  }

  if (r.rnAssets) {
    const total = r.rnAssets.oversizedAssets.length + r.rnAssets.duplicateGroups.length + r.rnAssets.configWarnings.length;
    lines.push("");
    lines.push(c.bold(`React Native Assets & Shrinking`) + " " + (total === 0 ? c.green("✓ PASS") : c.dim(`(${r.rnAssets.oversizedAssets.length} oversized, ${r.rnAssets.duplicateGroups.length} duplicate groups, ${r.rnAssets.configWarnings.length} config notes)`)));
    for (const a of r.rnAssets.oversizedAssets.slice(0, 6)) {
      lines.push(`  ${sevTag("WARN", c)} ${a.file} (${a.sizeKb} KB) — ${a.hint}`);
    }
    for (const d of r.rnAssets.duplicateGroups.slice(0, 6)) {
      lines.push(`  ${sevTag("WARN", c)} Duplicate asset (~${d.wastedKb} KB wasted): ${d.files.join(", ")}`);
    }
    for (const w of r.rnAssets.configWarnings) {
      lines.push(`  ${sevTag("LOW", c)} ${w}`);
    }
  }

  if (r.androidGradleR8) {
    lines.push("");
    lines.push(c.bold(`Android Gradle & R8`) + " " + (r.androidGradleR8.totalFindings === 0 ? c.green("✓ PASS") : c.dim(`(${r.androidGradleR8.totalFindings} findings)`)));
    for (const f of r.androidGradleR8.findings) {
      lines.push(`  ${sevTag(f.severity, c)} ${f.file} ${c.dim(`(${f.rule})`)} — ${f.message}`);
    }
  }

  if (r.iosPrivacy) {
    lines.push("");
    lines.push(c.bold(`iOS Privacy Manifest (ITMS-91053)`) + " " + (r.iosPrivacy.missingDeclarations.length === 0 ? c.green("✓ PASS") : c.boldRed(`FAIL (${r.iosPrivacy.missingDeclarations.length} missing)`)));
    for (const m of r.iosPrivacy.missingDeclarations) {
      lines.push(`  ${sevTag("HIGH", c)} Missing ${c.bold(m.category)} (${m.label}) in ${m.sampleFiles.join(", ")}`);
      lines.push(`         ${c.dim(`Suggested reason: ${m.suggestedReason}`)}`);
    }
  }

  if (r.releasePreflight) {
    lines.push("");
    lines.push(c.bold(`App Store & Google Play Preflight`) + " " + (r.releasePreflight.findings.length === 0 ? c.green("✓ PASS") : c.dim(`(${r.releasePreflight.failCount} fail, ${r.releasePreflight.warnCount} warn)`)));
    for (const f of r.releasePreflight.findings.slice(0, 12)) {
      lines.push(`  ${sevTag(f.severity, c)} ${f.file} ${c.dim(`[${f.rule}]`)} — ${f.message}`);
    }
    if (r.releasePreflight.findings.length > 12) {
      lines.push(c.dim(`  ... and ${r.releasePreflight.findings.length - 12} more (run with --json for full list)`));
    }
  }

  const skillsToInstall = result.recommendedFixSkills.length > 0
    ? result.recommendedFixSkills
    : result.recommendedSkills.slice(0, 3);

  if (skillsToInstall.length > 0) {
    const flags = skillsToInstall.map((sk) => `--skill ${sk}`).join(" ");
    lines.push("");
    lines.push(c.dim("────────────────────────────────────────────────────────────────"));
    lines.push(
      c.bold(
        s.totalFindings > 0
          ? "Fix with AI Coding Agent Skills (Claude Code / Codex / Cursor):"
          : "Pair with AI Coding Agent Skills for continuous guardrails:"
      )
    );
    lines.push(`  ${c.cyan(`npx skills add crazycodeboy/awesome-mobile-agent-skills ${flags}`)}`);
    lines.push(c.dim("Catalog: https://skills.geekailab.com  ·  Repo: https://github.com/crazycodeboy/awesome-mobile-agent-skills"));
  }

  return lines.join("\n");
}

export function runCli(argv = process.argv.slice(2)) {
  const noColor = argv.includes("--no-color") || argv.includes("--json") || Boolean(process.env.NO_COLOR) || !process.stdout.isTTY;
  const c = createPalette(!noColor);

  if (argv.includes("-h") || argv.includes("--help")) {
    console.log(formatHelp(c));
    return 0;
  }
  if (argv.includes("-v") || argv.includes("--version")) {
    console.log(PKG.version);
    return 0;
  }

  const target = argv.find((a) => !a.startsWith("-")) || ".";
  const asJson = argv.includes("--json");
  const strict = argv.includes("--strict");
  const skillsOnly = argv.includes("--skills");
  const onlyArg = argv.find((a) => a.startsWith("--only="));
  const only = onlyArg ? onlyArg.slice("--only=".length) : undefined;

  let result;
  try {
    result = runUnifiedAudit(target, { only });
  } catch (err) {
    console.error(`${c.boldRed("Error:")} ${err.message}`);
    process.exitCode = 1;
    return 1;
  }

  if (skillsOnly) {
    if (asJson) {
      console.log(JSON.stringify({
        projectDir: result.projectDir,
        detectedStacks: result.detectedStacks,
        recommendedSkills: result.recommendedSkills,
        recommendedFixSkills: result.recommendedFixSkills,
      }, null, 2));
    } else {
      const list = result.recommendedFixSkills.length > 0 ? result.recommendedFixSkills : result.recommendedSkills;
      console.log(`${c.boldCyan(`mobile-audit v${PKG.version}`)} — Detected stacks: ${result.detectedStacks.map((s) => s.name).join(", ") || "none"}`);
      if (list.length === 0) {
        console.log("No matching mobile skills detected for this directory.");
      } else {
        const flags = list.map((sk) => `--skill ${sk}`).join(" ");
        console.log(`Recommended skills: ${list.join(", ")}`);
        console.log(`\nInstall:\n  npx skills add crazycodeboy/awesome-mobile-agent-skills ${flags}`);
      }
    }
    return 0;
  }

  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(renderTextReport(result, !noColor));
  }

  if (strict && result.summary.highOrFail > 0) {
    process.exitCode = 1;
    return 1;
  }
  return 0;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("cli.mjs")) {
  runCli(process.argv.slice(2));
}
