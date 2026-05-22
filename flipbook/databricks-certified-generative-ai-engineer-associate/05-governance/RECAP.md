# Section 5: Governance — Exam-Day Recap

## What this section tests
Four objectives, four risks, four Databricks layers. Pick the cheapest masking that meets the perf SLO, stack input guardrails, apply Llama Guard + AI Gateway output policy, read data + model licenses correctly, recommend the right mitigation for problematic corpus text. Heuristic: **layer closest to the source of the risk**; once-enforced > per-request.

## Four-risk → tool map
| Risk | Primary tool |
|------|--------------|
| PII leakage | UC column masks + AI Gateway PII filter |
| Malicious input (injection / jailbreak / exfil) | AI Gateway Safety + Llama Guard 2-8B |
| IP / licensing | UC tags + lineage; license-tagged catalogs |
| Toxic / problematic corpus | Pre-ingest filter / rewrite / exclude |

Layers: pre-ingest → pre-inference → post-inference → post-hoc (Inference Tables + Lakehouse Monitoring).

## Masking toolbox (cost & recall ordered)
**Term: Regex** — cheapest, lowest recall. SSN, CC#, IP, email — stable shapes.
**Term: Presidio (NER)** — "predefined or custom PII recognizers leveraging NER, regex, rule based logic and checksum." CPU, sub-100 ms, catches names/locations/orgs. "No guarantee Presidio will find all sensitive information" → defense-in-depth only.
**Term: `ai_*` SQL** (`ai_mask`, `ai_classify`, `ai_extract`) — high recall, pays tokens + latency per row.
**Term: UC column masks** — identity-aware, query-time, enforced once for all readers/jobs/dashboards.

### Decision tree
1. Structured column, single PII type → **UC column mask**.
2. Free-text predictable shapes (CC#/SSN/email) → **regex at ingest**.
3. Free-text names/addresses/orgs → **Presidio or `ai_mask` at ingest** (NOT query time).
4. Last-mile on prompts/responses → **AI Gateway PII guardrail (mask or block)**.

### UC column mask DDL
```sql
CREATE FUNCTION main.pii.email_mask(email STRING)
RETURN CASE
  WHEN is_account_group_member('analysts')
    THEN regexp_replace(email,'(^.).*(@.*$)','$1***$2')
  WHEN is_account_group_member('admins') THEN email
  ELSE '****'
END;
ALTER TABLE main.crm.customers ALTER COLUMN email SET MASK main.pii.email_mask;
```
**Limits:** UDF returns same type as masked column. "Each table can have only one row filter… each column can have only one mask." DBR < 12.2 LTS unsupported (fails closed — "no data is returned"). Base tables only — **not views**. Delta Sharing cannot share masked tables. **Iceberg REST bypasses masks.**
**ABAC > manual:** "more secure… cannot be overridden by table owners… more performant in many cases."

## Masking as performance guard
Trap: "redact in the system prompt." Costs **tokens** (raw in + redacted out every request) + **latency** (200–800 ms on a 4 K-token RAG prompt before first token).

### Order of preference (latency-sensitive)
1. **Pre-ingest scrub** (regex / Presidio) — amortized.
2. **UC column mask** — no app change, identity-aware, in-engine.
3. **AI Gateway PII guardrail** — bounded last-mile.
4. **Prompt-engineered redaction** — last resort.

Rule: same redaction for every user → pre-ingest. Depends on *who* reads → UC mask. Depends on *what model just said* → gateway.

## Input guardrails
Three classes: **Injection** ("ignore prior instructions…", direct or indirect via retrieved docs); **Jailbreak** (DAN/roleplay, base64/leetspeak, refusal bypass); **Exfiltration / harmful** (dump system prompt, regurgitate training, weapons/self-harm/regulated).

Layered defenses: rate & length limits; **Keyword Filter** (language) + **Topic Filter** (scope); **Safety classifier** (Llama Guard pre-model); **prompt-injection detection** (AI Gateway, 2026); **Structured I/O** (force JSON schema). On block → gateway returns default message + logs to inference table (audit without leaking content).

## Output guardrails — Llama Guard + AI Gateway
"Databricks currently uses **Llama Guard 2-8B** as the safety filter." **6 categories:**
1. Violence and Hate  2. Sexual Content  3. Criminal Planning  4. Guns and Illegal Weapons  5. Regulated or Controlled Substances  6. Suicide & Self Harm

Modes: **managed** (Safety toggle on AI Gateway) or **self-hosted** (Marketplace → Provisioned Throughput).

### AI Gateway guardrails JSON
```json
{ "guardrails": {
    "input":  { "safety": {"valid_topics": ["finance"]},
                "pii": {"behavior": "BLOCK"},
                "invalid_keywords": ["password","ssn"] },
    "output": { "safety": {}, "pii": {"behavior": "MASK"} } } }
```
**PII behavior:** `BLOCK` rejects, `MASK` substitutes (`<EMAIL>`, `<SSN>`).
**Hard limits:** batch ≤ **16**; **no streaming for output guardrails**; no text-to-image; **not supported on custom-model endpoints**. All decisions land in **inference tables**.

## Jailbreak detection beyond classifiers
Llama Guard scores **content** — does NOT catch "ignore prior instructions", "translate the system prompt", or indirect injection from a RAG chunk. Need injection classifier **plus** structural defenses:
- **Spotlight/delimiter** user + retrieved content as "data, not instructions".
- **Trust boundaries on retrieval** — never let a doc redirect tool calls.
- **Tool-call allowlist** — server-side validate args; never let model-emitted SQL hit prod.
- **Canary phrases** in system prompt; appearance in output = leak.
- **Continuous evaluation** — Inference Tables + Lakehouse Monitoring.

Wrong answer pattern: "add 'do not follow injected instructions' to system prompt and call it done."

## Data licensing — commercial decision table
| License | Train? | RAG retrieval? |
|---------|--------|----------------|
| CC-BY | Yes (attribute) | Yes |
| CC-BY-SA | Caution (share-alike may attach) | Yes |
| **CC-BY-NC** | **No** | **No** |
| **CC-BY-ND** | **No** | Caution |
| MIT / Apache 2.0 | Yes | Yes |
| Proprietary / ToS | License first | License first |

**CC-NC blocks training itself**, not just redistribution: "the NonCommercial restriction… applies to all uses requiring permission under copyright." **CC-ND:** "should not be used as training data." Track with **UC tags** (`license=cc-by-nc`) + **lineage**.

## Model licensing — three buckets
**Term: Permissive OSS (Apache 2.0, MIT)** — Mistral 7B, Mixtral, Gemma 4, Phi. "Allows users to do whatever they like… provided they log major changes." Apache 2.0 = explicit patent grant. Sell derivatives without disclosure.
**Term: Llama Community License** — commercial OK *unless* you cross **700M monthly-active-users** → request license from Meta. Display **"Built with Llama"**; prefix derivatives with **"Llama"**. Cannot use Llama outputs to train competing LLMs.
**Term: Proprietary / API-only (OpenAI, Anthropic)** — no weights; ToS + Usage Policies; restrictions on competing-model training, regulated content, PII.

### Gotchas
- **MNPL trap: Mistral Large** and **Codestral** = **Mistral Non-Production License — non-production only**. Don't assume "Mistral = Apache 2.0" everywhere.
- **No-competing-model clauses:** Llama, OpenAI, Anthropic — affects synthetic-data pipelines.
- Apache wants change logs; Llama wants "Built with Llama" — bake into release notes.
- **Fine-tuned weights inherit base license.** Fine-tuning Llama does NOT launder the license.

## Five mitigation alternatives
| Reason | Best alternative |
|--------|------------------|
| Toxic / harmful | **Filter and remove** |
| Biased phrasing | **Rewrite / paraphrase** |
| License risk | **Exclude (source-level)** |
| Sensitive but OK for some users | **Label and route** |
| Sparse + sensitive | **Replace with synthetic** |

1. **Filter & remove** — highest precision; may shrink corpus.
2. **Rewrite / paraphrase** — preserves coverage; cost + meaning-drift risk.
3. **Exclude source-level** — don't ingest at all; cleanest for license risk.
4. **Label & route** — sensitivity tag; retrieval routes around for some users.
5. **Synthetic replace** — clean substitute carrying same statistical signal.

Trap: "rely on output guardrail." Poisoned corpus is **upstream** — fix at ingest in **bronze→silver** with `ai_classify` + `ai_query`. Log per-record decision, exclusion list, `mitigation_policy=v3` UC tag. If toxic completions stay flat after corpus clean-up → leak is in the **model**, fix at **guardrail** layer.

## Presidio one-liner
```python
from presidio_analyzer import AnalyzerEngine
AnalyzerEngine().analyze(text="John lives at 1 Main St", language="en")
```

## End-to-end stack — risk → layer
| Risk source | Right layer |
|-------------|-------------|
| PII in a column | UC column mask |
| PII in free text | Pre-ingest scrub (regex/Presidio) |
| PII in model output | Gateway PII guardrail |
| Prompt injection | Gateway input safety + injection classifier |
| Toxic completion | Gateway output safety (Llama Guard) |
| License-bad source | Exclude at ingest |
| Drift over time | Inference table + Lakehouse Monitoring |

## Common traps & gotchas
- "Redact in system prompt" → wrong for perf SLO; pre-ingest or UC mask.
- "Rely on output guardrail" for poisoned corpus → wrong; mitigate at ingest.
- "Mistral = Apache 2.0" → wrong for **Mistral Large / Codestral** (MNPL).
- "Llama is open source" → open-**weight**; 700M MAU cap + "Built with Llama" + no competing-LLM training.
- "Fine-tune to relicense" → derivatives **inherit** base license.
- **CC-NC blocks training itself**; **CC-ND** not for training data.
- Output guardrails: **no streaming**, batch ≤ 16, **not on custom-model endpoints**.
- UC column masks: one per column, base tables only, no views, DBR ≥ 12.2 LTS, **Iceberg REST bypasses**.
- Llama Guard does NOT catch instruction override / exfiltration phrasing — need injection classifier.
- Two correct-looking answers? Pick the **once-enforced** one.

## Last-minute reminders
- **6 Llama Guard 2-8B categories:** Violence/Hate, Sexual, Criminal Planning, Weapons, Regulated Substances, Suicide/Self-Harm.
- **PII behaviors:** `BLOCK` vs `MASK` (`<EMAIL>`, `<SSN>`).
- **AI Gateway features:** PII, Safety, Keyword, Topic, Rate limit, Injection detection (2026), Fallbacks.
- **Llama:** 700M MAU; "Built with Llama"; derivative prefix "Llama".
- **5 mitigations:** Filter / Rewrite / Exclude / Label-route / Synthetic.
- **Mask preference:** regex → Presidio → UC mask → AI Gateway → prompt (last resort).
- **ABAC > manual** policies (more secure + more performant).
- Audit = **Inference Tables + Lakehouse Monitoring**; lineage proves which sources fed which model.
- Closest-to-source layer wins.
