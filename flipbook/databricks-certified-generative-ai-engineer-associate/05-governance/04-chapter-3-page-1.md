## Chapter 3 — Masking as a performance guard

### Page 3.1 — Mask early, not in the prompt

**Left column — the latency math**

The objective says "use masking techniques as guard rails to meet a performance objective" — the word *performance* is the tell. The trap answer is "ask the LLM to redact PII as part of the system prompt". That blows your budget two ways:

- **Tokens.** Every retrieved chunk hits the model with raw PII; the model generates redacted versions. You pay input + output tokens for redaction *every request*.
- **Latency.** Adding a redaction instruction to a 4 K-token RAG prompt can add 200–800 ms before the first useful token.

A regex or Presidio pass at **ingest time** redacts once and amortizes the cost across every future query. A UC column mask redacts at **read time** but in-engine — no model round-trip.

**Right column — the order of preference**

For a latency-sensitive GenAI endpoint:

1. **Pre-ingest scrub** with regex / Presidio → cheapest per-query.
2. **UC column mask** on the source table → no app code changes, identity-aware.
3. **AI Gateway PII guardrail** on the serving endpoint → last mile, mask or block; adds a small overhead but bounded.
4. **Prompt-engineered redaction** → last resort; high token cost, weakest guarantee.

Rule of thumb: if the same PII pattern would be redacted for *every* user, do it pre-ingest. If it depends on *who* is reading, use a UC mask. If it depends on what *the model just said*, use the gateway.
