# Contributing to Awesome Mobile Agent Skills

Thank you for helping raise the engineering bar for AI-assisted mobile development!

## Quality Bar (What Makes a Great Mobile Skill)

We do **not** accept generic 200-word prose prompts that an LLM already knows. Every skill in this repository must meet three standards:

1. **Progressive Disclosure**: Keep `SKILL.md` concise (< 250 lines) with clear YAML frontmatter (`name` matching folder name, explicit `description` trigger criteria). Put bulky tables in `references/`.
2. **Deterministic Verification First**: Whenever possible, pair `SKILL.md` with a zero-dependency Node.js (>= 20) script under `scripts/` so coding agents verify facts directly against project files (`pubspec.yaml`, `package.json`, `build.gradle`, `Info.plist`, `PrivacyInfo.xcprivacy`, etc.) instead of guessing.
3. **Real Toolchain Grounding**: Pin API guidance and migration rules to current mobile toolchains (Flutter 3.x, React Native 0.76+/0.8x New Arch, AGP 8.x/R8, Xcode 16+/Apple Privacy Manifests, HarmonyOS NEXT) and verify on real or realistic fixture projects.

## Adding or Updating a Skill

1. Create `skills/<your-skill-name>/SKILL.md` (kebab-case directory matching frontmatter `name`).
2. Add optional `scripts/*.mjs` and `references/*.md`.
3. Register the skill in:
   - `skills.sh.json`
   - `.claude-plugin/marketplace.json`
4. Add unit/fixture tests in `tests/verify.mjs` if you added or modified a script.
5. Run the full verification suite locally before opening a PR:

```bash
npm run build:docs
npm run check
```

## 中文贡献说明

欢迎提交来自真实移动端项目（Flutter / React Native / Android / iOS / 鸿蒙）的踩坑 Skill 或确定性校验脚本：
- 仅收**生产级工程规则**（含具体版本边界、失败模式或可执行检测脚本），不收空泛的通用提示词；
- 提交 PR 前请确保运行 `npm run build:docs` 与 `npm run check` 全部通过；
- 新规文档与技能正文请以英文为主，以保证在 Claude Code / Codex / Cursor 等多端 Agent 上具备最佳跨语言触发与全球可读性。
