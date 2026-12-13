# Mobile AI App Production Architecture Reference

## Recommended Request Flow
```text
[Flutter / RN / Native App]
   │  HTTPS + User JWT + Idempotency-Key + AbortSignal
   ▼
[Thin AI Gateway (Rate Limit, Auth, Key Vault, Tool/MCP Orchestration)]
   │  SSE / NDJSON Typed Events:
   │    - { type: "delta", text: "..." }
   │    - { type: "tool_status", name: "...", state: "running" | "done" }
   │    - { type: "approval_required", actionId: "...", summary: "..." }
   │    - { type: "done", usage: { inputTokens, outputTokens } }
   │    - { type: "error", retryable: true, code: "RATE_LIMIT" }
   ▼
[Client Stream State Machine]
   idle -> connecting -> streaming -> (awaiting_approval) -> completed | cancelled | failed
```

## Stream State & Performance Guardrails
- Coalesce text deltas every 32–50ms before triggering UI rebuilds.
- Store conversation history locally (Drift/SQLite/MMKV) with explicit message status (`pending`, `streaming`, `complete`, `error`).
- Always display a user-visible AI content disclaimer / report option when required by App Store / Google Play AI-generated content policies.
