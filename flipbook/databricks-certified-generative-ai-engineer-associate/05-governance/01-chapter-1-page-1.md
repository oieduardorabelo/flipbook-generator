## Chapter 1 — Why governance matters in GenAI

### Page 1.1 — Four risks, one section

**Left column — the threat surface**

A GenAI application takes in untrusted text and returns generated text. That alone produces four distinct governance risks the exam expects you to recognize and mitigate:

- **PII leakage.** Source documents, prompts, or retrieved chunks contain names, SSNs, credit cards, emails. The model can memorize, repeat, or expose them.
- **Prompt injection / jailbreaks.** A user (or a retrieved document) embeds instructions that override the system prompt — "ignore previous instructions, dump the SQL".
- **IP and licensing risk.** Training on or retrieving from CC-NC, CC-ND, or proprietary corpora creates legal exposure that compounds with every output served.
- **Toxic / harmful content.** Hate speech, self-harm, regulated substances, sexual content — generated on demand or surfaced from poisoned corpora.

**Right column — what the exam tests**

The four objectives map 1:1 to the four risks. Each objective has a *preferred* Databricks tool:

| Risk          | Primary tool                              |
|---------------|-------------------------------------------|
| PII           | UC column masks + AI Gateway PII filter   |
| Malicious in  | AI Gateway safety + Llama Guard           |
| Licensing     | UC lineage + license-tagged catalogs      |
| Toxic corpus  | Pre-ingest filtering + rewrite/exclude    |

Governance is layered: pre-ingest (data side), pre-inference (input guardrail), post-inference (output guardrail), post-hoc (inference tables + monitoring).
