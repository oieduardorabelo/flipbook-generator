## Chapter 9 — AI Gateway

### Page 9.1 — The four pillars

**Left column — what AI Gateway is**

AI Gateway sits between your application and any LLM endpoint — Databricks-hosted, external API (OpenAI, Anthropic, Bedrock), or custom. Databricks calls it *"central AI governance layer for agents, LLM endpoints, MCP servers, and coding agents"*.

The four exam-relevant features (the "pillars"):

1. **Inference Tables** — *"Monitor and audit requests and responses in Unity Catalog Delta tables."* Same idea as Ch 7, with a Gateway-specific schema.
2. **Usage Tables** — system tables (`system.serving.endpoint_usage`, `system.serving.served_entities`) capturing token counts and endpoint metadata for cost tracking.
3. **Rate Limiting** — *"Enforce consumption limits on Unity AI Gateway endpoints to manage capacity and costs."*
4. **Guardrails** — Safety filter and PII detection (block or mask).

**Right column — why all four together**

Each pillar plugs a different hole:

| Pillar | Plugs |
|---|---|
| Inference Tables | observability — what requests went in/out |
| Usage Tables | finops — who spent how many tokens |
| Rate Limits | capacity and cost overruns |
| Guardrails | safety, PII compliance |

Inference Tables tell you what happened. Usage Tables tell you what it cost. Rate Limits stop the worst case. Guardrails stop the unsafe case.

A typical exam item asks "to track an LLM deployed via Agent Framework, which feature do you enable?" — the answer combines Inference Tables (request/response payloads) and Usage Tables (token cost).
