#!/usr/bin/env node
/**
 * Builds docs/catalog.json and llms.txt directly from skills/ and skills.sh.json
 * so the web explorer and AI-readable index stay permanently in sync.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "./validate-skills.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const ZH_SUMMARIES = {
  "mobile-skill-router": {
    titleZh: "移动端栈自动路由",
    summaryZh: "自动识别 Flutter / React Native / Android / iOS / 鸿蒙工程特征，仅加载 1–3 个最匹配的 Skill，避免上下文膨胀。",
  },
  "flutter-dep-doctor": {
    titleZh: "Flutter 依赖与升级体检",
    summaryZh: "扫描 pubspec.yaml，精准识别 18+ 废弃包（connectivity、moor、flutter_markdown、uni_links 等）与 Dart 空安全下限风险。",
  },
  "flutter-ui-native-polish": {
    titleZh: "Flutter 原生质感 UI 精修",
    summaryZh: "消除 AI 常见“塑料感”界面，落地 iOS Cupertino / Android Material 3 交互差异、深色模式层级、安全区与动态字体防溢出。",
  },
  "flutter-perf-jank-audit": {
    titleZh: "Flutter 卡顿与内存静态审计",
    summaryZh: "静态扫描 lib/**/*.dart 中的 shrinkWrap 陷阱、UI 线程同步 I/O、未限宽网络图与 Opacity saveLayer 开销。",
  },
  "rn-new-arch-migrator": {
    titleZh: "React Native 新架构迁移检查",
    summaryZh: "检查 Fabric / TurboModules / Bridgeless 兼容性、Hermes 配置及不兼容旧版原生库。",
  },
  "rn-native-bridge-guard": {
    titleZh: "RN 原生桥接与生命周期护卫",
    summaryZh: "根治 Kotlin/Swift 主线程违规、Activity 空指针泄漏、Promise 重复回调崩溃与 Android 12+ 启动白屏。",
  },
  "rn-bundle-size-diet": {
    titleZh: "RN 包体积与冗余资源瘦身",
    summaryZh: "通过 SHA-256 揪出重复静态资源、超大未压缩图/字体以及未开启的 R8/shrinkResources 配置。",
  },
  "android-gradle-r8-guard": {
    titleZh: "Android Gradle 与 R8 混淆护卫",
    summaryZh: "拦截 jcenter 失效、旧版 support 库混用、AGP 8+ 缺失 namespace 及 R8 全量模式导致的 Gson/Retrofit 线上崩溃。",
  },
  "ios-signing-xcode-doctor": {
    titleZh: "iOS 签名与隐私清单体检",
    summaryZh: "排查 Xcode 证书/Profile 冲突、SPM 与 CocoaPods 重复符号，并扫描 Apple ITMS-91053 必申 API 缺口。",
  },
  "mobile-device-test-harness": {
    titleZh: "模拟器/真机闭环验证脚手架",
    summaryZh: "建立“构建 -> 启动 -> 截屏 -> 查崩溃日志”自动化闭环，杜绝“编译通过但界面炸裂”。",
  },
  "app-store-release-preflight": {
    titleZh: "双商店提审拒审预检",
    summaryZh: "上架前自动扫描 debuggable、明文 HTTP、低 targetSdk、占位权限文案、localhost 地址与客户端硬编码密钥。",
  },
  "mobile-ai-sdk-integrator": {
    titleZh: "移动端 AI SDK 与流式架构",
    summaryZh: "规范端云代理网关（严禁客户端硬编码密钥）、高帧率 SSE 流式渲染、中断取消与人工确认（HITL）交互。",
  },
  "harmonyos-porting-guide": {
    titleZh: "鸿蒙 NEXT 跨端迁移指南",
    summaryZh: "系统梳理 Flutter/Android/RN 迁移鸿蒙 NEXT 的插件缺口评估、module.json5 权限映射与分阶段验证。",
  },
};

export function buildCatalog(rootDir = ROOT) {
  const skillsSh = JSON.parse(fs.readFileSync(path.join(rootDir, "skills.sh.json"), "utf8"));
  const groupLookup = new Map();
  for (const g of skillsSh.groupings) {
    for (const s of g.skills) groupLookup.set(s, g.title);
  }

  const skillsDir = path.join(rootDir, "skills");
  const skillNames = skillsSh.groupings.flatMap((g) => g.skills);
  const items = [];

  for (const name of skillNames) {
    const dir = path.join(skillsDir, name);
    const md = fs.readFileSync(path.join(dir, "SKILL.md"), "utf8");
    const fm = parseFrontmatter(md);
    const scriptsDir = path.join(dir, "scripts");
    const refsDir = path.join(dir, "references");

    const scripts = fs.existsSync(scriptsDir)
      ? fs.readdirSync(scriptsDir).filter((f) => f.endsWith(".mjs")).map((f) => `skills/${name}/scripts/${f}`)
      : [];
    const references = fs.existsSync(refsDir)
      ? fs.readdirSync(refsDir).filter((f) => f.endsWith(".md")).map((f) => `skills/${name}/references/${f}`)
      : [];

    const zh = ZH_SUMMARIES[name] || { titleZh: name, summaryZh: fm.description };

    items.push({
      name,
      group: groupLookup.get(name) || "Other",
      stack: fm.stack,
      description: fm.description,
      titleZh: zh.titleZh,
      summaryZh: zh.summaryZh,
      skillPath: `skills/${name}/SKILL.md`,
      installCmd: `npx skills add crazycodeboy/awesome-mobile-agent-skills --skill ${name}`,
      scripts,
      references,
    });
  }

  const catalog = {
    name: "awesome-mobile-agent-skills",
    repo: "crazycodeboy/awesome-mobile-agent-skills",
    version: "1.2.0",
    generatedAt: "2026-12-15",
    totalSkills: items.length,
    totalScripts: items.reduce((acc, i) => acc + i.scripts.length, 0),
    installAllCmd: "npx skills add crazycodeboy/awesome-mobile-agent-skills",
    groups: skillsSh.groupings.map((g) => g.title),
    skills: items,
  };

  fs.mkdirSync(path.join(rootDir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(rootDir, "docs", "catalog.json"), JSON.stringify(catalog, null, 2) + "\n", "utf8");

  // Generate llms.txt
  const llmsLines = [
    "# Awesome Mobile Agent Skills",
    "",
    "> Production-grade Agent Skills, smart stack router, and zero-dependency deterministic verification scripts for Flutter, React Native, Android, iOS, and HarmonyOS.",
    "",
    "Repository: https://github.com/crazycodeboy/awesome-mobile-agent-skills",
    "Install all: `npx skills add crazycodeboy/awesome-mobile-agent-skills`",
    "",
    "## Skills Index",
    "",
    ...items.map((i) => {
      const scriptTag = i.scripts.length > 0 ? ` [script: ${i.scripts.join(", ")}]` : "";
      return `- [${i.name}](${i.skillPath}) (${i.stack}): ${i.description}${scriptTag}`;
    }),
    "",
    "## Documentation",
    "",
    "- [README (English)](README.md)",
    "- [README (简体中文)](README.zh-CN.md)",
    "- [Benchmarks & Verification](benchmarks/real-project-evals.md)",
    "- [Contributing](CONTRIBUTING.md)",
    "",
  ];
  fs.writeFileSync(path.join(rootDir, "llms.txt"), llmsLines.join("\n"), "utf8");

  return catalog;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("build-catalog.mjs")) {
  const cat = buildCatalog(ROOT);
  console.log(`Built docs/catalog.json & llms.txt (${cat.totalSkills} skills, ${cat.totalScripts} deterministic scripts).`);
}
