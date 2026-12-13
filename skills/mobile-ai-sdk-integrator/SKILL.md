---
name: mobile-ai-sdk-integrator
description: >
  Production architecture guide for integrating streaming LLMs, AI agents, tool calling, and
  MCP backends into Flutter, React Native, Android, and iOS apps. Enforces backend token proxy
  security (zero provider API keys in mobile binaries), resilient SSE streaming UI, cancellation,
  and offline/on-device fallbacks. Use when building AI chat, copilot, or agent features in an app.
metadata:
  author: crazycodeboy
  version: "1.0.0"
  stack: cross-platform
---

# Mobile AI SDK & Streaming Agent Integrator

Prevents the five classic mistakes teams make when shipping LLM/Agent features inside mobile apps: leaked API keys, janky streaming scrolls, zombie background streams, broken markdown renders, and uncontrolled token bills.

## Non-Negotiable Architecture Rules

1. **NEVER embed LLM provider API keys inside mobile binaries**:
   - Mobile APKs/IPAs are trivially reverse-engineered (`strings`, `jadx`, `Hopper`).
   - Route every LLM / MCP call through a **thin backend gateway** (Cloudflare Workers / Next.js / Go / FastAPI) using short-lived user session tokens, per-user rate limits, and server-side prompt/tool guardrails.
   - Exception: BYOK ("Bring Your Own Key") developer utilities where the user enters their own key into OS Keychain / Android Keystore (`flutter_secure_storage` / `expo-secure-store`).
2. **Resilient SSE / Streaming Client**:
   - Support explicit **Cancel / Stop Generating** (`AbortController` / Dart `http.Client.close()` / OkHttp `Call.cancel()`) tied to screen dispose and app background transitions.
   - Buffer incoming token chunks onto a **16ms–50ms UI flush cadence** instead of calling `setState` on every single byte/token (eliminates 60fps jank on long markdown responses).
   - Handle partial UTF-8 multibyte characters cleanly across TCP chunk boundaries (`utf8.decoder` stateful streaming).
3. **Smooth Streaming Chat UX**:
   - Auto-scroll ONLY while the user is pinned near the bottom; the moment the user scrolls up to read earlier text, **pause auto-scroll** and show a subtle "Jump to bottom" pill.
   - Render incremental Markdown safely without crashing on unclosed code fences (` ``` `) mid-stream.
4. **Structured Tool Calling & Human-in-the-Loop UI**:
   - Render tool execution states as explicit collapsible cards (`Searching docs...`, `Running tool...`) rather than raw JSON blobs.
   - Any destructive or external tool action (sending messages, modifying user data, purchases) MUST require an explicit in-app confirmation tap before execution.
5. **Latency, Offline & On-Device Strategy**:
   - Provide graceful offline state detection and retryable failed-message bubbles with idempotency keys.
   - For high-frequency lightweight tasks (classification, smart replies, embeddings), evaluate on-device runtimes (Apple Foundation Models / Gemini Nano / ExecuTorch / ONNX Runtime) before spending cloud tokens.

See `references/mobile-ai-architecture.md` for reference client-gateway sequence and state model.
