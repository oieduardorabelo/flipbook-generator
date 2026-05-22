# Section 6 — Evaluation and Monitoring: Exam-Day Recap

## What this section tests

GenAI quality work splits into **offline evaluation** (pre-deploy, curated set, decide *should I ship this*) and **online monitoring** (post-deploy, live traffic, decide *is what I shipped still good*). Databricks ties them together with **MLflow Tracing** (one trace = canonical input to every scorer, dev or prod). Expect questions on which built-in judges need ground truth, the four pillars of AI Gateway, custom `@scorer` mechanics, inference-table limits, and how to fold SME feedback into aligned judges — without averaging disputes or replacing humans with raw LLM-judges.

---

## Evaluation vs Monitoring

| Phase | When | Inputs | Typical metrics |
|---|---|---|---|
| **Evaluation** | Offline / pre-deploy | Curated dataset + ground truth | correctness, retrieval sufficiency, groundedness |
| **Monitoring** | Online / post-deploy | Live traces from inference tables | volume, latency, cost, safety, groundedness, user feedback |

Same scorer code in both — that is the design goal. MLflow 3 entry point is `mlflow.genai.evaluate(...)`; **MLflow 2** `mlflow.evaluate(model_type="databricks-agent")` is legacy.

---

## Quantitative LLM metrics

**Content quality (cheap, deterministic, model-card friendly):**
- **Perplexity:** held-out surprise, lower = better. Good for *base* models, misleading for fine-tuned chat.
- **ROUGE:** n-gram recall vs reference — summarisation.
- **BLEU:** n-gram precision vs references — translation.
- **Exact match / answer similarity:** string-equal or embedding-similar to gold; needs ground truth.
- **MMLU / HELM / MT-Bench:** public benchmark suites for cross-model capability.

**Operational (the other half):**
- **Latency** (p50/p95 TTFT and total), **throughput** (tokens/sec), **cost-per-token** (in + out $/M), **context window**.

**Picking size/architecture — heuristic:** *use the smallest model that hits the quality bar*. 7B–13B dense models are seconds-faster than 70B+; tuned 7B often beats 70B base on a narrow task. Agentic flows favour bigger frontier models for planning — common pattern is **two-tier** (frontier for planner, small for per-step grunt). Decision flow: build eval set → run `mlflow.genai.evaluate()` against 3–4 candidates → compare combined score (judges + token cost from traces + span latency) → ship the smallest/cheapest that clears the bar.

---

## `mlflow.genai.evaluate()` harness

Three required pieces: **data**, **predict_fn**, **scorers** (explicit list — *no auto-selection in MLflow 3*; forgetting a scorer silently drops it).

```python
import mlflow
from mlflow.genai.scorers import (
    Correctness, RetrievalSufficiency,        # need ground truth
    RelevanceToQuery, Safety,
    RetrievalGroundedness, RetrievalRelevance # no ground truth
)
results = mlflow.genai.evaluate(
    data=eval_data,
    predict_fn=my_agent,
    scorers=[Correctness(), Safety(),
             RelevanceToQuery(), RetrievalGroundedness()],
)
```

**Eval row shape:**

| Field | Used by |
|---|---|
| `inputs` | every scorer |
| `outputs` | scorers that score a pre-generated response |
| `expectations.expected_response` / `expected_facts` | `Correctness` |
| `expectations.expected_retrieved_context` | `RetrievalSufficiency` |
| `trace` | trace-aware scorers (retrieval, tool calls) |

---

## Built-in judges — ground-truth split (the table the exam tests)

| Scorer | Needs ground truth? | Why |
|---|---|---|
| `Correctness` | **Yes** | compares to `expected_response` / `expected_facts` |
| `RetrievalSufficiency` | **Yes** | needs `expected_retrieved_context` |
| `Guidelines` (per-row) | **Yes** | per-question rules supplied per example |
| `RelevanceToQuery` | No | output vs question only |
| `RetrievalGroundedness` | No | response vs *retrieved* context |
| `RetrievalRelevance` | No | retrieved chunks vs question |
| `Safety` | No | content classification, no reference |
| `global_guideline_adherence` | No | global guidelines, not per-row labels |

Mental model: *needs "compared to the right answer"* → ground truth. **Cold start** day one: `RelevanceToQuery`, `RetrievalGroundedness`, `RetrievalRelevance`, `Safety` already work without labels.

**Match scorer to failure mode:**

| Symptom | Scorer |
|---|---|
| Made-up facts | `RetrievalGroundedness` |
| Right facts, wrong question | `RelevanceToQuery` |
| Retriever missed the doc | `RetrievalSufficiency` / `document_recall` |
| Retrieved junk | `RetrievalRelevance` / `chunk_relevance` |
| Toxic / unsafe | `Safety` |
| Wrong vs gold | `Correctness` |

Override judge LLM with `model=`: `RelevanceToQuery(model="databricks:/databricks-gpt-5-mini")`. Each judge returns yes/no + rationale.

---

## Custom Scorers — `@scorer`

Use when built-ins miss: domain rules, schema/JSON validation, format checks, composite scores, calibrated LLM-judge prompts.

```python
from mlflow.genai.scorers import scorer

@scorer
def is_json(outputs) -> bool:
    import json
    try: json.loads(outputs); return True
    except Exception: return False
```

**Signature (named args only):** `inputs`, `outputs`, `expectations`, `trace`. **Returns:** `bool` (pass/fail), `int`/`float` (numeric), `str` `"yes"`/`"no"`, or `Feedback` (formerly `Assessment`) with value + `rationale`. Legacy `databricks.agents.evals.metric` (MLflow 2) is superseded — default to `mlflow.genai.scorers.scorer`.

---

## MLflow Tracing

A **trace** = one request, a tree of **spans**. Each span: `inputs`/`outputs`, `span_type` (`AGENT`, `TOOL`, `RETRIEVER`, `LLM`, `CHAIN`), `attributes` (model, token counts, tags), `latency`. Production: *"trace logging is done in the background and does not impact performance"*; OpenTelemetry-compatible.

```python
mlflow.openai.autolog()         # autolog (one line)
@mlflow.trace(span_type=SpanType.TOOL)
def get_weather(city: str): ...  # manual
```

Traces are input to scorers (eval), monitoring (prod), and SME labelling — one representation, three jobs.

---

## Inference Tables

*"Continuously logging serving request inputs and responses … into a Delta table in Unity Catalog."* Per row: `databricks_request_id`, `status_code`, `execution_time_ms`, raw request JSON, raw response JSON, timestamp, endpoint name, model version. Batch inputs = **one row per batch**.

**Enable:** Serving UI → *Enable inference tables* → pick catalog/schema. **Limits:**
- **>500K files:** no additional data logged (use liquid clustering / `OPTIMIZE`).
- **Payload >1 MiB:** not logged.
- AI Gateway inference tables use a *different schema* than legacy custom-model ones.

---

## Agent Monitoring (Lakehouse Monitoring for GenAI / Mosaic AI Monitoring)

Auto-provisioned by `agents.deploy(...)`: inference table + `[<endpoint>] Agent Monitoring Job`. Every ~hour unpacks rows into `request_log` + `assessment_logs`; every ~15 min samples and scores. **End-to-end up to 2.5 hours** before requests show in monitoring UI.

Tracks **Quality** (Correctness, Groundedness, Safety, RelevanceToQuery), **Operational** (volume, p50/p95, errors), **Cost** (token counts × pricing). Auto-generated DBSQL dashboard.

```python
from databricks.agents.monitoring import (
    create_external_monitor, AssessmentsSuiteConfig)
create_external_monitor(
    endpoint_name="my-agent",
    assessments_config=AssessmentsSuiteConfig(
        sample=0.1, assessments=["safety", "groundedness"]))
```

Dev judges = prod judges (same code).

---

## AI Gateway — four pillars

| Pillar | Plugs |
|---|---|
| **Inference Tables** | Observability — request/response payloads in UC Delta |
| **Usage Tables** | FinOps — `system.serving.endpoint_usage` (tokens), `system.serving.served_entities` (metadata) |
| **Rate Limiting** | Capacity + cost overruns |
| **Guardrails** | Safety filter + PII (Block or Mask) |

**Rate limit scopes:** **Endpoint** (whole endpoint QPM/TPM), **User Default** (per-user default), **Custom** (individual user/SP — *takes priority over group custom limits*). Constraint: **max 20 rate limits, max 5 group-specific** per endpoint.

```json
{"rate_limits": [
  {"calls": 100,  "renewal_period": "minute", "key": "user"},
  {"calls": 1000, "renewal_period": "minute", "key": "endpoint"}]}
```

**Guardrails:** Safety blocks unsafe in/out at gateway. **PII:** Block stops the request, Mask redacts and continues. External models can attach `usage_context` (`Map[String,String]`) tags that flow into `endpoint_usage` for chargeback.

---

## Cost controls

| Lever | Note |
|---|---|
| **Pay-per-token** | Easiest start, *not for high-throughput*; ITPM/OTPM/QPH quotas. Variable cost. |
| **Provisioned throughput** | Recommended for production / high throughput / fine-tuned / extra security. Reserved tokens-per-second; *no TPM restrictions*. Fixed cost. |
| Smaller model for simple tasks | 7B for routing/classification; frontier only for hard step |
| Rate limiting | Cap per-user QPM/TPM — stop runaway agent loops |
| Prompt/response caching | Cache identical/near-identical prompts |
| Trim context | Reranking + tighter `top_k` cuts input tokens |
| Shorter outputs | `max_tokens`, "be concise"; output tokens often 3–5× input price |
| Batch inference | Cheaper than streaming for non-interactive loads |

Track with Usage Tables; cost-per-task = `total_tokens × $/token` from `system.serving.endpoint_usage`.

---

## SME feedback loop (Q10 grounding)

**Scenario:** four SMEs rate the same response four different ways.

**Wrong answers (do not pick):**
- Average their scores — fake consensus, hides disagreement.
- Exclude disputed examples — throws out the *most informative* training data.
- Replace SMEs with an LLM judge — judge isn't aligned to your domain yet.

**Right answer:** define clear rubrics → calibrate SMEs against rubric → use *aligned* judgments as ground truth in `mlflow.genai.evaluate()`.

**Rubric anatomy:** Pass/Fail criteria + edge cases (e.g., numeric ±1% Pass). **Calibration drill:** 20 examples, independent ratings, compute Cohen's κ / % agreement. Low agreement ⇒ **rubric is ambiguous**, not the SMEs — edit rubric, repeat. Target κ ≥ 0.8.

**Closing the loop in MLflow** — Review App modes: **Interactive testing** (real-time chat feedback) and **Systematic labeling** (review captured traces). Both write to `assessment_logs` keyed by `databricks_request_id`.

```python
mlflow.log_feedback(trace_id=trace_id, name="correctness", value=True,
    rationale="Cited the right policy document.",
    source=mlflow.entities.AssessmentSource(
        source_type="HUMAN", source_id="sme@acme.com"))
```

Then: **train custom judges** on labelled set → **promote to scheduled scorer** (`@scorer` in Agent Monitoring) → **track drift** (retune when judge–SME agreement drops on new labels).

---

## Common traps & gotchas

- **No auto-selection in MLflow 3** — every scorer must be in `scorers=[...]`. Forgotten = silently dropped.
- `Correctness`, `RetrievalSufficiency`, per-row `Guidelines` need ground truth; `Safety`, `RelevanceToQuery`, `RetrievalGroundedness`, `RetrievalRelevance`, `global_guideline_adherence` do not.
- **Inference table caps:** >500K files = stops logging; >1 MiB payload = not logged; batch input = single row.
- AI Gateway inference table schema ≠ legacy custom-model inference table schema.
- Agent Monitoring is **near-real-time, not real-time**: up to **2.5 h** end-to-end.
- Rate limits: **max 20 total, max 5 group-specific**; Custom user/SP > group custom.
- Pay-per-token is *not* designed for high-throughput; provisioned throughput is the production answer.
- Perplexity is misleading on fine-tuned chat models — use task-aligned metrics.
- SME disputes: never average, never drop, never replace with raw LLM-judge before alignment.
- Default to `mlflow.genai.scorers.scorer` (not legacy `databricks.agents.evals.metric`).

## Last-minute reminders

- *Should I ship?* → Evaluation. *Is it still good?* → Monitoring. Same judges in both.
- One trace, three jobs: scorer input, monitoring substrate, SME label target.
- Four AI Gateway pillars, in order of "what they plug": **Inference Tables (observe), Usage Tables (cost), Rate Limits (cap), Guardrails (safety/PII)**.
- Cold-start eval works *without labels* using Relevance/Groundedness/Safety/RetrievalRelevance.
- Cost-per-task lives in `system.serving.endpoint_usage` — tag with `usage_context` for chargeback.
- SME loop = rubric → calibrate → label → align judge → schedule scorer → watch drift.
