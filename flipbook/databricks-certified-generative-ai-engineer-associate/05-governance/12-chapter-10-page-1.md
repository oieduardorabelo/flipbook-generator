## Chapter 10 — The Databricks governance stack, end-to-end

### Page 10.1 — How the pieces fit

**Left column — the layers**

A production GenAI app on Databricks stacks four governance layers:

- **Source layer (Unity Catalog).** Tables tagged with `license`, `pii`, `sensitivity`. Column masks and row filters enforce identity-aware redaction. Lineage records which tables feed which vector index.
- **Ingest / corpus layer.** Pre-filter for PII (regex/Presidio), problematic text (filter/rewrite/exclude), and license-incompatible sources. Mitigation decisions logged.
- **Serving layer (AI Gateway).** Per-endpoint guardrails: PII (block/mask), Safety (Llama Guard), keyword/topic filters, prompt-injection detection, rate limits, fallbacks.
- **Audit layer.** Inference tables capture every request/response; Lakehouse Monitoring tracks toxicity / PII-leak / refusal rates over time.

**Right column — picking the right layer**

Exam heuristic: the right answer is almost always *"the layer closest to the source of the risk"*.

| Risk source          | Right layer        |
|----------------------|--------------------|
| PII in a column      | UC column mask     |
| PII in free text     | Pre-ingest scrub   |
| PII in model output  | Gateway PII guard  |
| Prompt injection     | Gateway input safety|
| Toxic completion     | Gateway output safety|
| License-bad source   | Exclude at ingest  |
| Drift over time      | Inference table monitoring |

Two answers will often *both* mitigate the risk. Pick the one that runs once and is enforced for every reader (UC mask, ingest scrub) over the one that runs every request (prompt-engineered redaction).
