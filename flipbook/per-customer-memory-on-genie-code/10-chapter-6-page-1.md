## Chapter 6 — What you still own

### Page 6.1 — Costs, limits, and watch-outs

**Left column — the cost reality**

Genie Code in Agent mode is not free. When a session starts, a separate serverless cluster of type `PREMIUM_ALL_PURPOSE_SERVERLESS_COMPUTE_*` is launched, billed at the corresponding DBU rate (roughly $0.75/DBU at current rates, region- and cloud-dependent — confirm in your pricing console).

Add to that:

- **Knowledge Assistant** — Model Serving endpoint, provisioned-throughput or pay-per-token.
- **Vector Search** — endpoint compute + index storage.
- **Custom MCP server** — Databricks Apps pricing per app instance.
- **Managed MCP** — UC Functions on serverless general compute; Genie Spaces on serverless SQL.

Per-customer steady-state cost is meaningfully higher than a folder of files in object storage. That's fine for active customers; for inactive ones, drop the Knowledge Assistant endpoint and the MCP App, keep the Volume. The Volume by itself costs near-zero — it's the always-on serving and compute that you pay for.

**Right column — the limits and the watch-outs**

Hard limits to design around:

- **20 MCP tools total** across the workspace.
- **4,000 characters** per instruction file.
- **Knowledge Assistant ingestion** — English only; ≤50 MB per file; no UC tables; only `databricks-gte-large-en` embeddings.
- **Skills load only in Agent mode** — Chat mode silently ignores them.

Watch-outs:

- **Don't put PII or contract terms in skills.** Skills are loaded into model context on every relevant invocation. Customer-private detail belongs in the Volume + retrieval path, not the skill file.
- **Agent mode is autonomous.** Genie Code can execute code, run queries, and edit files. Review skill instructions carefully — what you write, it will do, possibly in production.
- **The performance claim** (*"77.1% Solved tasks"* vs competitors at 32.1%) is on Databricks' own benchmark. Useful directionally; verify on your own workload before betting a deliverable timeline on it.
