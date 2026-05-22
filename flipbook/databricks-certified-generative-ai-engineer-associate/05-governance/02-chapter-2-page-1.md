## Chapter 2 — PII masking and redaction techniques

### Page 2.1 — The masking toolbox

**Left column — four ways to mask**

PII masking on Databricks comes from four mechanisms, ordered by cost and recall:

- **Regex / deterministic rules.** Cheapest, lowest recall. Great for SSNs, credit cards, IPs, emails — anything with a stable shape.
- **NER libraries (Microsoft Presidio).** Per Microsoft, Presidio uses *"predefined or custom PII recognizers leveraging Named Entity Recognition, regular expressions, rule based logic and checksum"*. Catches names, locations, organizations. Runs CPU-side; sub-100 ms latency typical.
- **Databricks `ai_*` SQL functions.** `ai_mask`, `ai_classify`, `ai_extract` call a Foundation Model from SQL. High recall, but you pay tokens and latency per row.
- **Unity Catalog column masks.** Identity-aware redaction at *query time* — applies to every reader, every job, every dashboard.

**Right column — when to use which**

The decision tree the exam rewards:

1. **Structured column with one PII type?** Use a UC column mask. It's enforced once, centrally.
2. **Free-text with predictable PII shapes (CC#, SSN, email)?** Regex pre-filter at ingest.
3. **Free-text with names, addresses, orgs?** Presidio (or `ai_mask`) at ingest, *not* at query time.
4. **Last-mile leak prevention on prompts and responses?** AI Gateway PII guardrail (mask or block).

Note: Presidio's own docs warn that *"there is no guarantee that Presidio will find all sensitive information"*. Treat NER as defense-in-depth, never the only layer.
