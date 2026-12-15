<p align="center">
  <img src="assets/banner.svg" width="100%" alt="Awesome Mobile Agent Skills — 面向 AI 编程智能体的生产级移动端 Skills">
</p>

<h1 align="center">Awesome Mobile Agent Skills</h1>

<p align="center">
  <strong>让 AI 编程智能体更稳妥地交付 Flutter、React Native、Android、iOS 与鸿蒙应用。</strong><br>
  12 个移动端工程 Skill + 自动技术栈路由 + 8 个零依赖确定性 Node.js 校验脚本。<br>
  遵循开放 Agent Skills 标准（<code>SKILL.md</code>），内置 Claude Code、Codex、Cursor 插件清单。
</p>

<p align="center">
  <a href="./README.md">English</a> ·
  <strong>简体中文</strong> ·
  <a href="https://skills.geekailab.com">在线目录站</a> ·
  <a href="#quick-install">一键安装</a> ·
  <a href="#skill-catalog">全部 Skill</a> ·
  <a href="#cli-scripts">本地脚本</a> ·
  <a href="#real-benchmarks">实测战报</a> ·
  <a href="#about-author">关于与共建</a>
</p>

<p align="center">
  <a href="https://github.com/crazycodeboy/awesome-mobile-agent-skills/stargazers"><img src="https://img.shields.io/github/stars/crazycodeboy/awesome-mobile-agent-skills?style=flat-square&color=38bdf8" alt="GitHub Stars"></a>
  <a href="https://github.com/crazycodeboy/awesome-mobile-agent-skills/actions/workflows/verify.yml"><img src="https://img.shields.io/github/actions/workflow/status/crazycodeboy/awesome-mobile-agent-skills/verify.yml?style=flat-square&label=tests" alt="CI Tests"></a>
  <img src="https://img.shields.io/badge/Skills-12%20%2B%20Router-10b981?style=flat-square" alt="12 Skills + Router">
  <img src="https://img.shields.io/badge/校验脚本-8%20个零依赖-0ea5e9?style=flat-square" alt="8 个零依赖脚本">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-6366f1?style=flat-square" alt="MIT License"></a>
</p>

---

<a id="quick-install"></a>

## ⚡ 10 秒上手（无需 Clone 仓库）

### 方式一：3 秒直接体检你的移动端项目（不用 AI 编程工具也能跑）

在你的 Flutter / React Native / Android / iOS 项目根目录直接运行零依赖 CLI（Node.js >= 20）：

```bash
# 自动识别技术栈、串联全部匹配审计器，并给出精准修复 Skill 命令
npx github:crazycodeboy/awesome-mobile-agent-skills .

# 按栈过滤或开启严格 CI 门禁（发现 HIGH/FAIL 项即返回退出码 1）
npx github:crazycodeboy/awesome-mobile-agent-skills ./my-app --only=flutter,preflight --strict
```

### 方式二：一行安装全部 13 个 Agent Skills（Claude Code / Codex / Cursor）

```bash
# 安装全套 12 个移动端工程 Skill + 智能栈路由
npx skills add crazycodeboy/awesome-mobile-agent-skills

# 或按需只装单个 Skill（例如 Flutter 依赖体检 / 双商店提审预检）
npx skills add crazycodeboy/awesome-mobile-agent-skills --skill flutter-dep-doctor
npx skills add crazycodeboy/awesome-mobile-agent-skills --skill app-store-release-preflight
```

<details>
<summary><strong>其他安装方式（Claude Code 插件市场 / Codex / Cursor / 直接跑脚本）</strong></summary>

- **Claude Code 插件市场**：
  ```bash
  /plugin marketplace add crazycodeboy/awesome-mobile-agent-skills
  /plugin install mobile-agent-skills@awesome-mobile-agent-skills
  ```
- **Codex / Cursor / Gemini CLI / Antigravity**：将 `./skills/<skill-name>/` 目录复制到项目或全局技能目录（如 `.claude/skills/`、`.agents/skills/`、`.cursor/skills/`）。
- **零依赖直接运行 CLI 校验脚本**：Clone 后直接用 Node.js >= 20 运行任意脚本，**无需 `npm install`**。

</details>

---

## 🎯 为什么不是“又一个纯 Prompt 合集”？

泛用 Coding Agent 写移动端经常翻车：盲改 `pubspec.yaml` 导致空安全全线崩盘、Debug 正常但 Release 被 R8 混淆打崩、漏写 `PrivacyInfo.xcprivacy` 被苹果 ITMS-91053 拒审、甚至直接把 LLM API Key 硬编码进客户端安装包。

本项目把 **12 年移动端开源与架构排坑经验** 封装成 **“架构规则 (`SKILL.md`) + 确定性本地校验脚本 (`scripts/*.mjs`) + 权威版本矩阵 (`references/`)”**：

<p align="center">
  <img src="assets/before-after.svg" width="100%" alt="普通 Agent vs Awesome Mobile Agent Skills">
</p>

- **自动技术栈路由（`mobile-skill-router`）**：先扫描项目特征，只加载当前任务最需要的 **1–3 个 Skill**，彻底避免上下文爆炸。
- **与官方 Skill 互补而非重复**：无缝配合 Google 官方 [`android/skills`](https://github.com/android/skills) 与 [`flutter/skills`](https://github.com/flutter/skills)，聚焦官方不覆盖的**老项目升级排雷、跨端统一治理、R8/签名排错、RN 新架构迁移、鸿蒙适配、端侧 AI 安全与双商店提审预检**。
- **全部脚本零依赖且由 CI 自动化验证**：无需安装任何第三方 npm 包，所有脚本均由 `npm run check` 持续通过真实场景夹具测试。

---

<a id="skill-catalog"></a>

## 🧰 全部 13 个工程 Skill

| 技术栈 | Skill 名称 | 自动解决的高频工程痛点 | 内置确定性脚本 / 参考表 |
| :--- | :--- | :--- | :--- |
| **核心路由** | [`mobile-skill-router`](skills/mobile-skill-router/SKILL.md) | 自动识别 Flutter / RN / Android / iOS / 鸿蒙技术栈并按需调度 | `scripts/detect-stack.mjs` |
| **Flutter** | [`flutter-dep-doctor`](skills/flutter-dep-doctor/SKILL.md) | 扫描 18+ 停用/废弃包（`connectivity`、`moor`、`uni_links` 等）与 Dart SDK 下限 | `scripts/pubcheck.mjs` + 替换矩阵 |
| **Flutter** | [`flutter-ui-native-polish`](skills/flutter-ui-native-polish/SKILL.md) | 消除 AI 塑料感，打磨双端原生交互、深色模式层级、安全区与大字体防溢出 | `references/platform-ui-checklist.md` |
| **Flutter** | [`flutter-perf-jank-audit`](skills/flutter-perf-jank-audit/SKILL.md) | 静态揪出 `shrinkWrap: true`、主线程同步 I/O、未限宽大图与 `Opacity` 开销 | `scripts/audit-dart-perf.mjs` |
| **React Native** | [`rn-new-arch-migrator`](skills/rn-new-arch-migrator/SKILL.md) | 检查 Fabric / TurboModules / Bridgeless 迁移阻塞项与 Hermes 配置 | `scripts/check-rn-compat.mjs` + 兼容矩阵 |
| **React Native** | [`rn-native-bridge-guard`](skills/rn-native-bridge-guard/SKILL.md) | 根治原生桥接线程崩溃、`Activity` 泄漏、Promise 重复回调与 Android 12+ 白屏 | `references/bridge-pitfalls.md` |
| **React Native** | [`rn-bundle-size-diet`](skills/rn-bundle-size-diet/SKILL.md) | 扫描超大静态资源、SHA-256 重复文件与未开启的 R8/资源压缩开关 | `scripts/audit-rn-assets.mjs` |
| **Android** | [`android-gradle-r8-guard`](skills/android-gradle-r8-guard/SKILL.md) | 排查 `jcenter()` 失效、旧版 support 混用、AGP 8 `namespace` 与 R8/Gson 线上崩溃 | `scripts/check-proguard.mjs` + 混淆配方 |
| **iOS** | [`ios-signing-xcode-doctor`](skills/ios-signing-xcode-doctor/SKILL.md) | 定位 Xcode 签名冲突、CocoaPods/SPM 重复符号及 Apple `PrivacyInfo` 缺口 | `scripts/check-privacy-manifest.mjs` |
| **闭环测试** | [`mobile-device-test-harness`](skills/mobile-device-test-harness/SKILL.md) | 建立“构建 → 启动 → `adb`/`simctl` 截屏 → 查崩溃日志”真机/模拟器自检闭环 | `references/device-commands.md` |
| **提审上架** | [`app-store-release-preflight`](skills/app-store-release-preflight/SKILL.md) | 提审前拦截 `debuggable`、明文 HTTP、低 `targetSdk`、占位权限文案与硬编码密钥 | `scripts/preflight-scan.mjs` + 拒审清单 |
| **移动 AI** | [`mobile-ai-sdk-integrator`](skills/mobile-ai-sdk-integrator/SKILL.md) | 规范端云代理网关（杜绝客户端泄密）、丝滑 SSE 流式渲染与工具调用人工确认 | `references/mobile-ai-architecture.md` |
| **鸿蒙** | [`harmonyos-porting-guide`](skills/harmonyos-porting-guide/SKILL.md) | Flutter / Android / RN 迁移鸿蒙 NEXT 插件缺口评估与 `module.json5` 权限映射 | `references/harmonyos-mapping.md` |

---

<a id="cli-scripts"></a>

## 🛠️ 一行命令运行本地检测脚本（可直接接入 CI）

使用**零依赖统一 CLI**，无需 clone 即可直接体检任意移动端目录（支持 `--only=flutter,rn,android,ios,preflight`、`--strict`、`--skills` 与 `--json`）：

```bash
# 免 clone 一键全量体检
npx github:crazycodeboy/awesome-mobile-agent-skills /path/to/your-app

# 或在本地源码目录运行 CI 门禁模式
node bin/cli.mjs /path/to/your-app --strict
```

也可以单独运行任意单项脚本：

```bash
# 1. 自动识别移动端技术栈与推荐 Skill
node skills/mobile-skill-router/scripts/detect-stack.mjs /path/to/your-app

# 2. Flutter 依赖体检（支持直接传项目目录或 pubspec.yaml）
node skills/flutter-dep-doctor/scripts/pubcheck.mjs /path/to/flutter-app

# 3. 双商店上架前一键预检（Android + iOS + 客户端密钥防泄漏）
node skills/app-store-release-preflight/scripts/preflight-scan.mjs /path/to/your-app
```

---

<a id="real-benchmarks"></a>

## 🔬 真实开源移动端项目实测战报

以下是使用 `node scripts/audit-all.mjs` 直接在真实公开仓库上跑出的可复现结果（详见 [benchmarks/real-project-evals.md](benchmarks/real-project-evals.md)）：

| 真实公开仓库 | 自动识别栈 | 审计结果 | 自动抓出的核心问题 |
| :--- | :--- | :--- | :--- |
| [`TakePhoto` @ `v4.1.0`](https://github.com/crazycodeboy/TakePhoto/tree/v4.1.0)（旧版 Android） | `android` | **4 高危 · 2 中危** | `jcenter()`、废弃 `compile` DSL、缺失 AGP 8 `namespace`、`targetSdk=26/27` |
| [`TakePhoto` @ `v5.0.0`](https://github.com/crazycodeboy/TakePhoto)（现代 AndroidX） | `android` | **0 告警（PASS）** | 升级完成后全绿通过，零误报 |
| [`GitHubPopular`](https://github.com/crazycodeboy/GitHubPopular)（经典 RN） | `react-native`, `android`, `ios` | **6 高危 · 13 警告 · 1 提示** | RN 0.32 低于新架构基线、空 `NSLocationWhenInUseUsageDescription`、硬编码 `localhost`、6 组重复静态资源、`targetSdk=23` |
| [`roughike/inKino`](https://github.com/roughike/inKino/tree/master/mobile)（经典 Flutter） | `flutter`, `android`, `ios` | **4 高危 · 1 警告 · 1 提示** | 生产代码 `shrinkWrap: true`（`event_gallery_grid.dart:48`）、`com.android.support`、`jcenter()`、`targetSdk=27` |

---

<a id="about-author"></a>

## 🚀 关于维护者与 GeekAILab

本项目由 [@crazycodeboy](https://github.com/crazycodeboy)（`TakePhoto`、`react-native-splash-screen`、`awesome-flutter-cn` 作者）持续维护。

- 🌐 **GeekAILab 官网**：[geekailab.com](https://www.geekailab.com) — 汇集 Flutter、React Native、Android 跨端架构文章、开源项目与现有实战课程
- 💬 **问题反馈与共建**：欢迎直接在 [GitHub Issues](https://github.com/crazycodeboy/awesome-mobile-agent-skills/issues) 提出你在真机升级、R8 混淆、商店提审或移动端接入 AI 时遇到的难题，高频真实痛点会优先沉淀为新的 Skill 与检测脚本。

---

## 📄 开源协议

基于 [MIT License](LICENSE) 开源，欢迎 Star、Fork 与提交 PR（详见 [CONTRIBUTING.md](CONTRIBUTING.md)）。
