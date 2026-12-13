#!/usr/bin/env node
/**
 * Validates every SKILL.md manifest, referenced scripts, skills.sh.json,
 * and .claude-plugin/marketplace.json stay strictly in sync.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

export function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const block = match[1];
  const nameMatch = block.match(/^name:\s*["']?([a-z0-9-]+)["']?\s*$/m);
  const descSingle = block.match(/^description:\s*["']([^"'\r\n]+)["']\s*$/m);
  const descFolded = block.match(/^description:\s*>\s*\r?\n((?:[ \t]+.+\r?\n?)+)/m);
  const stackMatch = block.match(/^\s+stack:\s*["']?([a-z0-9-]+)["']?\s*$/m);

  let description = "";
  if (descSingle) {
    description = descSingle[1].trim();
  } else if (descFolded) {
    description = descFolded[1]
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .join(" ");
  }

  return {
    name: nameMatch ? nameMatch[1] : null,
    description,
    stack: stackMatch ? stackMatch[1] : "cross-platform",
  };
}

export function validateRepository(rootDir = ROOT) {
  const errors = [];
  const skillsDir = path.join(rootDir, "skills");
  if (!fs.existsSync(skillsDir)) {
    return { ok: false, errors: ["Missing skills/ directory"], skillNames: [] };
  }

  const dirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const skillMeta = [];

  for (const dir of dirs) {
    const skillMd = path.join(skillsDir, dir, "SKILL.md");
    if (!fs.existsSync(skillMd)) {
      errors.push(`skills/${dir}: Missing SKILL.md`);
      continue;
    }
    const content = fs.readFileSync(skillMd, "utf8");
    const fm = parseFrontmatter(content);
    if (!fm || !fm.name) {
      errors.push(`skills/${dir}/SKILL.md: Missing or invalid YAML frontmatter 'name'.`);
      continue;
    }
    if (fm.name !== dir) {
      errors.push(`skills/${dir}/SKILL.md: Frontmatter name '${fm.name}' does not match directory '${dir}'.`);
    }
    if (!fm.description || fm.description.length < 40) {
      errors.push(`skills/${dir}/SKILL.md: Description is missing or too short (< 40 chars).`);
    }
    if (fm.description.length > 420) {
      errors.push(`skills/${dir}/SKILL.md: Description is too long (${fm.description.length} chars; keep <= 420 for progressive disclosure).`);
    }

    // Verify any scripts/*.mjs referenced in SKILL.md actually exist
    const scriptRefs = [...content.matchAll(/skills\/[a-z0-9-]+\/scripts\/[a-z0-9-]+\.mjs/g)].map((m) => m[0]);
    for (const ref of new Set(scriptRefs)) {
      if (!fs.existsSync(path.join(rootDir, ref))) {
        errors.push(`skills/${dir}/SKILL.md: Referenced script '${ref}' does not exist.`);
      }
    }

    skillMeta.push({ name: dir, ...fm });
  }

  // Validate skills.sh.json coverage
  const skillsShPath = path.join(rootDir, "skills.sh.json");
  if (!fs.existsSync(skillsShPath)) {
    errors.push("Missing skills.sh.json");
  } else {
    const sh = JSON.parse(fs.readFileSync(skillsShPath, "utf8"));
    const listed = new Set(sh.groupings.flatMap((g) => g.skills));
    for (const dir of dirs) {
      if (!listed.has(dir)) errors.push(`skills.sh.json: Missing skill '${dir}'`);
    }
    for (const name of listed) {
      if (!dirs.includes(name)) errors.push(`skills.sh.json: Unknown skill '${name}'`);
    }
  }

  // Validate .claude-plugin/marketplace.json coverage
  const marketPath = path.join(rootDir, ".claude-plugin", "marketplace.json");
  if (!fs.existsSync(marketPath)) {
    errors.push("Missing .claude-plugin/marketplace.json");
  } else {
    const mkt = JSON.parse(fs.readFileSync(marketPath, "utf8"));
    const listed = new Set((mkt.plugins?.[0]?.skills || []).map((p) => p.replace(/^\.\/skills\//, "")));
    for (const dir of dirs) {
      if (!listed.has(dir)) errors.push(`.claude-plugin/marketplace.json: Missing skill '${dir}'`);
    }
  }

  return { ok: errors.length === 0, errors, skillNames: dirs, skillMeta };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("validate-skills.mjs")) {
  const res = validateRepository(ROOT);
  if (!res.ok) {
    console.error("Skill validation FAILED:");
    for (const e of res.errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`Validation PASSED: ${res.skillNames.length} skills verified & synced across manifests.`);
}
