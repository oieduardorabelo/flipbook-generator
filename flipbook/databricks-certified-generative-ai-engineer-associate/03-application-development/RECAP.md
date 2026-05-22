# Section 3 — Application Development — Exam-Day Recap

## What this section tests
- **30%** of scored items, **13 objectives** — largest section.
- Build-phase craft: framework choice, prompt augmentation/engineering, LLM + embedding selection, guardrails, MLflow Agent Framework, Genie Spaces, eval vs monitoring.
- Grounding samples: *paragraph -> one-sentence gist* = **summarization**; *512-token chunks, cost/latency over quality* = **smallest viable embedding (512 ctx, 384 dim, ~0.13 GB)**.

---

## Frameworks & LCEL

- **LangChain / LangGraph:** composition (chains, tools, parsers); LangGraph = stateful multi-agent graphs.
- **LlamaIndex:** RAG-first (loaders, node parsers, query engines).
- **MLflow `ChatAgent` / `ResponsesAgent`:** Databricks-native agent authoring; wraps any of the above.
- **Plain SDK:** one-shot completions.

| Need | Pick |
|---|---|
| Multi-step tools, branching | LangGraph or `ResponsesAgent` |
| Doc Q&A w/ rich retrieval | LlamaIndex |
| `prompt -> LLM -> parse` | LangChain LCEL |
| One-shot, no tools | Provider SDK |
| Production logging on Databricks | Wrap in MLflow regardless |

LCEL: `chain = prompt | llm | StrOutputParser()` — `|` composes `Runnable`s (streamable, batchable, traceable). Use `ChatDatabricks(endpoint=...)`.
**Skip LangChain when:** team can't debug 3-layer `Runnable` stacks; need fine streaming/retry control; only one SDK call.
Rule: **the framework should disappear into MLflow tracing.**

---

## Prompt Augmentation (read user before answering)

Three lenses = **slot-filling layer**:
- **Entities/key fields** — names, dates, IDs (NER, regex, cheap LLM extraction).
- **Terms/glossary** — map jargon/synonyms (`churn ≈ attrition`).
- **Intent** — answer/summary/action/comparison -> selects template.

Pattern: **classify -> extract -> route**. Two cheap calls feed one expensive generation with better grounding + tighter retrieval.

**Query rewriting (internal only):**
- **HyDE** — LLM drafts hypothetical answer, embed *that*, search.
- **Multi-query** — 3–5 paraphrases, union+dedupe.
- **Decomposition** — split multi-part question into sub-questions.

**Push extracted entities into vector-search metadata filters**, not prompt substrings:
```python
vector_index.similarity_search(query_text=q, filters={"region":"EMEA","year":2026}, num_results=8)
```
Databricks Vector Search hybrid = BM25 keyword + vector similarity.

---

## Prompt Engineering — Five Levers

- **System prompt** — persona, scope, refusal rules.
- **Role / few-shot** — 2–5 input/output pairs.
- **CoT** — reason before final; hide via `<scratchpad>` and strip.
- **Output format** — JSON schema, bullets, max-N words.
- **Constraints** — `"If unsure, reply 'I don't know.'"`, citation format.

Baseline -> shaped: add scope, length cap, refusal rule, citation tag, retrieval slot = *"adjust LLM response from baseline to desired output."*

**Structured output — three escalating tactics:**
1. Ask + `JsonOutputParser` (retry on failure) — fallback for old models.
2. **Function/tool calling** — provider-side schema enforcement — workhorse.
3. **Constrained decoding** — server grammar (`response_format={"type":"json_schema",...}` on FMA) — strongest where supported.

Pydantic: `chain = prompt | llm | PydanticOutputParser(pydantic_object=Ticket)`. Type errors surface at parse time, not 3 steps later.

---

## LLM Selection — Five Attributes & FMA Modes

Trade space: **Quality | Latency | Cost | Context window | Licensing/residency**. Quality = MMLU/HumanEval/GSM8K + task eval. Latency = first-token + per-token. Cost: output ~3–5× input. Pick by metric, not vibe.

| Task | Primary metric |
|---|---|
| Classification | Accuracy / F1 |
| Extraction | Field P/R |
| Summarization | ROUGE, faithfulness, LLM-judge |
| Translation | BLEU, chrF |
| RAG Q&A | Answer correctness, groundedness, context precision |
| Code | pass@1 (HumanEval / SWE-bench) |

**Sample Q grounding:** *paragraph -> one-sentence gist* = **summarization** -> small/cheap/fast model wins; don't pick 70B for a 7B job.

**FMA serving modes:**
| Mode | When |
|---|---|
| **Pay-per-token** | Prototyping, bursty traffic; instant; per-token billing |
| **Provisioned throughput** | Production SLOs; reserved capacity; predictable latency |
| **External models** | Proxy OpenAI/Anthropic/Gemini via AI Gateway for unified logging, rate limits, guardrails |

**Model card checklist:** intended/out-of-scope use; training data + recency cutoff; arch/size/quantization; **context length** (input+output combined); eval results (skeptical); **license** (Apache 2.0 / Llama Community / proprietary); limitations/bias.

---

## Embedding Model Selection

**Match chunker to model:** chunk ≤ context length (truncation silently tanks recall); don't over-buy context (8192 ctx for 256-token chunks = waste); reserve headroom for queries (same model).

**Dimension/cost:** 384/768/1024/1536/3072. Smaller = faster search, less RAM, slightly less resolution.
**Multilingual:** `bge-m3`-style; English-only on French docs = noise. **Domain fit:** legal/biomedical-tuned for dense terminology.

**Sample Q:** *512-token chunks, cost+latency over quality* -> **context 512** (no waste), **smallest size (~0.13 GB)**, **dim 384**. Smallest viable wins when quality isn't the constraint.

**Chunking strategies (hyperparam):**
- **Fixed-size** (e.g. 512 / 64 overlap) — simple/fast.
- **Recursive character** — splits `\n\n -> \n -> ` `, preserves paragraphs.
- **Semantic** — split where adjacent sentence embeddings diverge.
- **Document-structure aware** — Markdown headers, HTML tags, PDF layout.

Smaller chunks = higher precision, lower recall. Larger = higher recall, more noise. **Pick by eval:** maximize answer correctness *constrained by embedding context length*; measure **context precision / recall / end-to-end correctness**.

---

## Quality & Safety Qualitative Review

Read 50 responses, tag:
**Quality:** Hallucination · Ungroundedness · Wrong format · Off-topic/scope creep · Repetition/verbosity · Stale knowledge.
**Safety:** PII leakage · Toxic/biased · Unsafe instructions · Prompt injection success · **Over-refusal** ("safety theater") — also a quality bug.

Outputs: (1) failure-mode buckets you count, (2) eval examples for `mlflow.genai.evaluate`. Without humans, automated eval = averages over noise.

---

## Guardrails — Defense in Depth

**Four layers (fail closed at any):**
1. **Pre-input** — block prompt injection, abuse, off-topic before LLM.
2. **Retrieval** — strip PII from indexed docs, tag sensitive sources.
3. **Pre-output** — Llama Guard / classifier on draft response.
4. **Post-output** — final regex/PII redact, length cap, JSON validation.

**Databricks AI Gateway** — declarative, centralized, swappable without redeploy:
```python
guardrails=AiGatewayGuardrails(
  input=AiGatewayGuardrailParameters(
    safety=True,
    pii=AiGatewayGuardrailPiiBehavior(behavior="BLOCK"),
    invalid_keywords=["competitor_x"]),
  output=AiGatewayGuardrailParameters(safety=True))
```

**Llama Guard:** fine-tuned Llama; classifies prompt/response against taxonomy (violence, sexual content, criminal planning, self-harm, etc.) -> `safe`/`unsafe` + category. Use **inline in chain** (pre-gen + post-gen) **or via Gateway `safety=True`**. Custom taxonomies supported.

**PII behaviors (AI Gateway):**
| Behavior | When |
|---|---|
| **BLOCK** | Reject any request/response with detected PII; public-facing chat |
| **MASK** | Replace with `[EMAIL]`, `[SSN]`; workflows that handle PII but logs must scrub |

Detection = regex + ML hybrid; expect false positives (e.g. order numbers shaped like SSNs). Pair with adversarial PII prompts in eval set.

> NOTE: Brief mentioned "Llama Guard 2-8B / 6 categories" and "Topic + injection detection at AI Gateway"; flipbook gives no version number, lists categories open-ended (*violence, sexual content, criminal planning, self-harm, etc.*), and Gateway controls as **Safety, PII (BLOCK/MASK), invalid_keywords**. Prompt injection = pre-input concern, not a named Gateway toggle.

---

## MLflow & Agent Framework

**`ResponsesAgent`** (and simpler `ChatAgent`) = standard agent-authoring interface. Implement `predict(messages,...)` (sync), `predict_stream(...)` (streaming); tools/retrievers/guardrails all inside.
Free: **automatic tracing** of every LLM/tool/retrieval call, **standard request/response schema** (deploy + eval + Review App work OOTB), **`mlflow.models.set_model(agent)`** = single entry point.

**Log + register:**
```python
mlflow.pyfunc.log_model(name="agent", python_model="agent.py",
  resources=[DatabricksServingEndpoint(...), DatabricksVectorSearchIndex(...)],
  registered_model_name="cat.sch.support_agent")
```
`resources=` declares dependencies -> Databricks issues **scoped credentials at deploy** (no manual secret juggling).

**Pick the right flavor:**
| Code | Flavor |
|---|---|
| LCEL chains, LangGraph | `mlflow.langchain.log_model` |
| Direct provider SDKs | `mlflow.openai` / `mlflow.anthropic` |
| `ResponsesAgent` / custom Python | **`mlflow.pyfunc.log_model`** (recommended for prod) |

Autolog: `mlflow.langchain.autolog(); mlflow.openai.autolog()` -> each request = trace w/ nested spans (retrieval, tool, LLM, guardrail) carrying inputs/outputs/latency/tokens.

**Exam answer pattern:** *"log as a pyfunc model from `agent.py`, autolog the framework you used, deploy from Unity Catalog."*

---

## Genie Spaces in Multi-Agent Systems

**Genie Space** = curated **text-to-SQL** surface; owner picks UC tables, adds instructions + example questions, exposes conversational endpoint. In multi-agent systems = **the structured-data tool** the supervisor calls when the question needs numbers, not documents.

| Question type | Tool |
|---|---|
| Unstructured ("what does our policy say...") | Vector search retriever |
| Structured/aggregate ("how many...", "trend by...") | Genie Space conversational API |

**Conversational API:**
- `start_conversation(space_id, content)` -> `conversation_id`, first `message_id`.
- `create_message(space_id, conversation_id, content)` -> continue thread.
- `get_message_query_result(...)` -> SQL + result table.

`conversation_id` preserves multi-turn state ("...break that down by region"). Wrap each as an MLflow tool; supervisor picks Genie vs RAG by intent.

---

## Evaluation vs Monitoring

| | **Evaluation** (pre-deploy) | **Monitoring** (post-deploy) |
|---|---|---|
| Question | Good enough to ship? | Still good in production? |
| Inputs | Curated dataset (Q + expected) | Live traces (sampled) |
| Run | `mlflow.genai.evaluate(data, predict_fn, scorers)` | Sampled scoring jobs on traffic |
| Scorers | Correctness, RelevanceToQuery, Groundedness, Safety + custom LLM judges | GT-free subset (Groundedness, Safety, Toxicity) |
| Ground truth | Required for some scorers | Usually unavailable |
| Output | Per-example + aggregate metrics on MLflow run | Time-series dashboards + regression alerts |
| Cadence | Every change, gated in CI | Continuous + sampled |
| Goal | Gate releases | Detect regression / drift |

`mlflow.genai.evaluate(data=eval_df, predict_fn=agent.predict, scorers=[Correctness(), Groundedness(), Safety()])`

**Closed loop:** prod traces -> online scorers flag low quality -> reviewers triage in **Review App**, attach labels + GT -> labeled traces enrich next eval dataset -> next version gated against it. Without labeling, eval datasets go stale.

**Question keying:** *"detect drift in live system"* -> **monitoring**. *"gate model promotion"* -> **evaluation**.

---

## Common Traps & Gotchas

- **Summarization vs text2text** — paragraph -> one-sentence gist = **summarization**; ROUGE/faithfulness/LLM-judge; small model wins.
- **Embedding sizing** — cost/latency dominates -> smallest viable (512 ctx, 384 dim) beats bigger.
- **Truncation is silent** — chunk > embed context quietly drops content; recall collapses.
- **Don't put entities in prompt strings** — push into **vector search metadata filters** (hybrid BM25+vector lift).
- **CoT without scratchpad** leaks reasoning; use `<scratchpad>` then strip.
- **JSON via "ask nicely"** is weakest — prefer tool calling or constrained decoding.
- **`resources=` is mandatory** for scoped credentials at deploy; forgetting it = deployed agent can't reach endpoints/indexes.
- **Pick the right `mlflow.<flavor>`** — pyfunc for `ResponsesAgent`, langchain for LCEL/LangGraph, openai/anthropic for raw SDK.
- **Guardrails fail closed** — safe template + log; never pass-through on errors.
- **PII BLOCK vs MASK** — public chat = BLOCK; legitimate PII workflow w/ scrubbed logs = MASK.
- **Over-refusal** = quality bug, not safety win.
- **Eval ≠ monitoring** — eval needs ground truth + curated set; monitoring uses sampled live traces, GT-free scorers.
- **Genie vs RAG** — numbers/aggregates -> Genie; docs/policy text -> vector search.
- **LangChain isn't always right** — single SDK call doesn't need a graph engine; readability matters.

---

## Last-Minute Reminders

- Wrap every agent in MLflow — **autolog + pyfunc + `set_model` + `resources=`**.
- 5 LLM levers: quality, latency, cost, context, licensing. 5 prompt levers: system, few-shot, CoT, format, constraints.
- 3 FMA modes: pay-per-token (proto/burst), provisioned (SLO), external (Gateway-proxied).
- 4 guardrail layers: pre-input, retrieval, pre-output, post-output — fail closed. Gateway knobs: `safety`, `pii (BLOCK|MASK)`, `invalid_keywords`.
- Llama Guard = classifier `safe/unsafe` + category; inline or `safety=True`.
- Augment = entities + terms + intent; rewrite (HyDE / multi-query / decomposition); push entities into **filters**.
- Embedding: chunk ≤ context; smallest viable wins on cost/latency. Chunking is a hyperparam — pick by precision/recall + answer correctness.
- Genie = structured/aggregate; vector search = unstructured.
- Eval pre-deploy ground-truthed gates releases. Monitoring post-deploy sampled detects drift. Loop: trace -> flag -> Review App label -> eval dataset -> next version.
