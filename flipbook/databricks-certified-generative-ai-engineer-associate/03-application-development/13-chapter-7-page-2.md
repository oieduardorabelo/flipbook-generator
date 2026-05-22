### Page 7.2 — Llama Guard and PII

**Left column — Llama Guard as a classifier**

Llama Guard is a fine-tuned Llama variant that **classifies** prompts and responses against a taxonomy (violence, sexual content, criminal planning, self-harm, etc.) and emits `safe` / `unsafe` plus the category.

Use it two ways:

- **Inline in the chain.** Run before generation to block the input; run after to block the output.
- **Via AI Gateway `safety=True`.** Databricks-managed model behind the scenes.

Custom taxonomies are supported — fine-tune or system-prompt the categories you actually care about.

**Right column — PII handling**

PII guardrails support two behaviors on Databricks AI Gateway:

- **`BLOCK`.** Reject any request/response containing detected PII. Use for public-facing chat where PII has no place.
- **`MASK`.** Replace PII with placeholders (`[EMAIL]`, `[SSN]`). Use when legitimate workflows handle PII but logs/responses must scrub it.

PII detection is regex + ML hybrid; expect false positives on edge cases (e.g. order numbers that look like SSNs). Always pair with `mlflow.genai.evaluate` runs that include adversarial PII prompts in your eval set.
