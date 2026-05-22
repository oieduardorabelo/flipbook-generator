# Section 1 — Design Applications: Exam-Day Recap

## What this section tests

Section 1 = **14% of exam**. Decisions made *before* code: prompt format, NLP task selection, chain shape, tool order, and Agent Bricks variant choice. Six objectives: (1) prompt design for a specific format; (2) selecting model tasks for a business requirement; (3) selecting chain components; (4) translating use-case goals into pipeline I/O; (5) defining/ordering tools for multi-stage reasoning; (6) choosing between Knowledge Assistant, Multi-Agent Supervisor, and Information Extraction.

---

## Ch 1 — Business goal → pipeline I/O

- **Four artifacts to name first:** Inputs (what user provides, not wants) / Outputs (exact downstream shape) / Knowledge sources (what model can't know from pretraining) / Constraints (latency, cost, format, governance).
- **Write the I/O contract before picking a model.** Sentence form: *"Given X, return Y, grounded in Z, within latency L."* If any slot empty, design isn't done.
- **Skipping the contract** is how candidates wrongly pick `text2text Generation` when the answer is `Summarization` — both produce a gist; only one is the named NLP task category.

### I/O heuristics (pipeline shape from the goal)

| Question shape | Right pipeline |
|---|---|
| Open-ended over docs | Unstructured retrieval / RAG |
| Keys on an ID user provides | Structured lookup (UC function, feature table) — tool-calling agent |
| Reasoning across both | Multi-tool agent or Multi-Agent Supervisor |
| Output is rows, not prose | `ai_extract` / Information Extraction |
| Output must match strict schema | Structured outputs / `response_format` JSON |

- **Auto-parts canonical trap:** failure mode = factual freshness keyed on `transaction_id`. Right answer = **feature store table keyed on transaction_id with invoice + expected delivery date**. Wrong answers: vector store of policies, fine-tune. RAG is wrong; lookup tool is right.

---

## Ch 2 — Prompts that elicit a specific format

### Four format levers (strongest → weakest)

1. **Structured outputs / `response_format`** — serving layer constrains decoding to JSON schema. Highest reliability.
2. **Tool/function calling** — model emits typed call; schema *is* the contract.
3. **Few-shot examples** — 2–5 input/output pairs in target shape.
4. **System-prompt instruction** — words only. Weakest alone, strongest combined.

- **"Must always be valid JSON / parseable / consumed by API"** → #1 or #2.
- **"Match the tone of these examples"** → few-shot.
- **Anatomy of a format prompt:** role assignment + explicit schema with enums + negative constraint (*"Do not include any text outside the JSON object"*) + few-shot anchor.

### Zero-shot vs few-shot vs prompt chaining

- **Zero-shot:** task well-known to base model (translate, summarize), format tolerance high. Cheapest.
- **Few-shot (2–5):** unusual format, domain-specific labels, observed format drift.
- **Prompt chaining:** break into stages, feed forward (extract → lookup → summarize). Tighter, more verifiable per stage.
- **Prompting alone cannot fix missing facts** — *"output is limited by the pre-trained model's internal knowledge"*. That's RAG/tools territory.

### Prompt templates (vs f-strings)

- Use `ChatPromptTemplate` with named placeholders. Two reasons: **prompt versioning** (register in MLflow, promote with aliases) + **injection defense**.
- User input → `{question}`, never near system message. Untrusted docs → `{context}`, wrapped in delimiters; system prompt tells model to treat as data, not instructions.

### Databricks structured outputs

- Pass JSON schema to `response_format={"type":"json_schema", "json_schema":{...}}` on Foundation Model APIs — model **cannot** return malformed output.
- **Lightest tool that meets contract:**
  - Strict downstream consumer → schema-enforced JSON.
  - Human-readable + light structure → prompt + few-shot, no schema.
  - One categorical label → `ai_classify(text, ARRAY('a','b','c'))`.
  - Many fields from one doc → `ai_extract(text, ARRAY('field1','field2'))`.
- Reaching for an agent when an AI function works = wrong-answer pattern.

---

## Ch 3 — Selecting the model task

### Task taxonomy (match output shape, not input)

| Task | Output | Databricks fn |
|---|---|---|
| Summarization | shorter text preserving intent | `ai_summarize` |
| Classification | one label from fixed set | `ai_classify` |
| Extraction | typed fields | `ai_extract` |
| Generation | open-ended text | `ai_gen` |
| Translation | text in target language | `ai_translate` |
| Masking/redaction | text with PII removed | `ai_mask` |
| Similarity | score between two strings | `ai_similarity` |
| Q&A over docs | grounded answer | RAG |
| Doc parsing | text/tables/figures + layout | `ai_parse_document` |
| General served-model call | any | `ai_query` |

- **Sample-question gist:** "single sentence gist of a paragraph memo" = **Summarization**, NOT `text2text Generation`.

### RAG vs fine-tune vs prompting

| Problem | Fix |
|---|---|
| Answer in pretraining; just need format/tone/scope | **Prompting** |
| Answer in changing docs / large corpus | **RAG** |
| Need new *behavior* (style, format, label space) consistently | **Fine-tune** |

- Update knowledge daily? **RAG**, not fine-tune.
- New tone/domain idiom across all outputs? Fine-tune reasonable.
- Keep LLM honest about not knowing? Prompt + RAG + *"If unknown, say 'I don't know'."*
- Fresh ID-keyed facts? Skip RAG — call function/tool keyed on the ID.

### Picking the model (4 attributes)

1. **Task category** (chat vs embedding vs reranker — don't pick chat for embeddings).
2. **Context length** = system prompt + chunks + history + answer. Embedding context bounded by chunk size, not whole doc.
3. **Cost & latency** — *"cost and latency more important than quality"* → smallest context length and smallest model that still fits the chunks.
4. **Hosting fit** — pay-per-token Foundation Model APIs (spiky), provisioned throughput (steady high QPS), AI Gateway (off-platform models).

### Embedding model heuristics

- 512-token chunks → 512-context embedding model (larger costs memory + dim count, no benefit).
- Higher dim (4096 vs 384) = better recall, more storage, slower ANN. Worth it only when quality dominates.
- **Knowledge Assistant requires `databricks-gte-large-en`**; *"AI Guardrails and rate limits must be disabled"* on its endpoint.
- Reranker as 2nd stage often beats a fatter embedder (cheaper quality lift).

---

## Ch 4 — Chain components and order

### Canonical RAG (3 docs stages → 4 code components)

Docs stages: **Retrieval → Augmentation → Generation**.

Code components, **in order** (swap any two and contract breaks):

1. **Retriever** — query → top-k chunks (Vector Search index).
2. **Prompt template** — slots `{context}`, `{question}` into versioned template.
3. **LLM** — chat model via Foundation Model APIs / external.
4. **Output parser** — string → typed object (JSON, dataclass, citations list).

### Retriever variants

- **Vector retriever** — Mosaic AI Vector Search. Unstructured semantic similarity.
- **Hybrid retriever** — Vector + BM25/keyword. Better recall on rare terms (SKUs, error codes). Sample Q6 = hybrid + reranking for inventory.
- **Structured lookup** — UC function / feature table on user-provided ID.
- **Web/MCP retriever** — managed MCP servers; common in Supervisor agents.
- **Reranker** = separate component *after* retriever (cross-encoder rescoring → trim to top-n).

### Pre-/post-processing

- **Pre:** normalize query (`ai_mask` for PII, lowercase, expand acronyms), inject metadata filters before retrieval.
- **Post:** parse JSON → validate against schema → attach citations → strip system tokens. Parse first, then validate.
- **Guardrails** (toxicity, length cap, refusal rewriter) → after generation, before parser if they can rewrite.
- Each component = one job + typed boundary (makes Section 4 component-testing trivial).

### Three chain shapes (pick from I/O)

| Shape | When |
|---|---|
| **Linear chain** (retriever→prompt→LLM→parser) | Uniform question type, same context source every time. *"Every question needs the latest policy doc."* |
| **Tool-calling agent** | Variable control flow — *"some questions need X, others need Y."* |
| **Multi-agent system** (Supervisor) | Distinct domains need distinct prompts/data (billing vs shipping vs compliance) |

### Chain elements declared in model signature (Section 4 prep)

- Model flavor (`langchain`, `pyfunc`, `openai`, `transformers`)
- Embedding model endpoint (locked to retriever index)
- Retriever (index name + search kwargs)
- Dependencies (`requirements.txt` versions)
- Input examples + typed model signature

---

## Ch 5 — Multi-stage reasoning and tool order

### What counts as a tool (4 categories)

- **Unity Catalog functions** — Python/SQL in UC. Deterministic logic + structured lookups (auto-parts `transaction_id`).
- **Vector Search retrievers** — wrapped as tool so LLM chooses *whether* to retrieve. Needs *"a descriptive `tool_description`"* so *"the agent understand the tool and determine when to invoke it."*
- **MCP servers**:
  - **Managed** (Databricks-hosted, e.g., Vector Search MCP) — needs **only a server identifier**.
  - **External** (Glean, GitHub, Google Drive, SharePoint) — needs **connection details + key in Databricks Secrets**.
  - **Custom**.
- **Other agent endpoints** — another deployed agent as sub-tool.

### Tool description = the API

Model picks tools by reading name + description. Description *is* part of the prompt.

1. **Name what tool *does*, not what it *is*.** `lookup_order` > `query_db_v2`.
2. **Tell model when to use it.** *"Use this for ANY question about an order's status, shipping, or arrival date."*

### Reasoning patterns

- **ReAct** (reason + act) — alternates thought → call → observation → thought. Default. Use when step count unknown.
- **Planner-Executor** — planner LLM emits step list; executor runs. Better for expensive/auditable steps.
- **Sequential chain** — hard-coded order. Use when steps are known fixed (extract → lookup → summarize always).

### Ordering principles (the grading signal)

Knowledge-gathering tools BEFORE action-taking tools. Look up account *before* canceling. Retrieve policy *before* drafting reply.

1. **Read before write** — all knowledge gathering before any action tool.
2. **Cheap before expensive** — vector lookups → LLM-judge → external API.
3. **Filtering before fanout** — guardrail/eligibility check before fanout calls.

Worked example (insurance claim): WRONG `approve_claim → get_policy → get_claim_history → fraud_check`; RIGHT `get_claim_history → get_policy → fraud_check → approve_claim`.

For Supervisor (Ch 6): ordering between *agents*, same principles.

---

## Ch 6 — Agent Bricks decision matrix

### Knowledge Assistant (KA)

- **What:** managed Q&A chatbot over your docs with citations. *"Good place to start before diving into more bespoke agents."* Uses *"Instructed Retriever approach"* (improves on traditional RAG). Quality lifts via SME natural-language feedback.
- **Use cases (named):** product doc Q&A, HR-policy Q&A, customer inquiries from support KB.
- **Inputs (one of three):**
  - Files in UC **volume** — txt, pdf, md, ppt/pptx, doc/docx.
  - **Table** with file-content columns + metadata structs.
  - **Vector Search index** built with `databricks-gte-large-en`.
- **Output:** answer with citations.
- **Hard limits:**
  - **English only.**
  - Files **>50 MB skipped automatically**.
  - Files starting with `_` or `.` excluded.
  - **Up to 10 knowledge sources** per assistant.
  - *"AI Guardrails and rate limits must be disabled"* on embedding endpoint.
- **Pick when:** single-domain Q&A over docs, English, fast TTV, citations required, no orchestration across systems.

### Multi-Agent Supervisor

- **What:** *"coordinates Genie Spaces, agent endpoints, Unity Catalog functions, MCP servers, and custom agents."* Advanced orchestration: task delegation + result synthesis. Builds the system; improves with human feedback. Built-in access controls — *"end users only access subagents and data they have access to."*
- **March 2026 feature:** **long-running task mode** — *"automatically breaks complex tasks into multiple request/response cycles using task continuation to avoid timeouts."*
- **Use cases (named):** market analysis from research/usage data; internal-process Q&A + ticket-backlog automation; customer service across policy/FAQ/account.
- **Subagent management:** add/remove via SDK.
- **Hard limits:**
  - **English only.**
  - For KA-built subagents: *"Only agent endpoints created through Knowledge Assistant are supported."*
- **Pick when:** coordination across systems already built; multiple distinct domains (billing/policy/fraud) each with own data; mix of agent endpoints + Genie + UC functions + MCP; per-subagent/per-user access controls; one unified front-end endpoint.

### Information Extraction (IE)

- **What:** *"Transforms unstructured documents and text into key, structured insights using a defined schema."* Built on `ai_extract` with visual UI for customization.
- **Inputs:** *"unstructured text, PDFs, images, or tables"* in UC volumes/tables.
- **Output:** structured rows matching schema (defined via NL description, manual fields, or raw JSON).
- **Use cases (named):** legal parties + terms from contracts; line items + payment terms from invoices; key details from medical records/notes.
- **Hard limits:** **128k token max context length.**
- **Deployment paths:** ad-hoc SQL via `ai_extract`, or **Spark Declarative Pipeline** scheduled against new data.
- **Schemas versioned** — *"Click Versions, then click Compare."*

### Three-way decision matrix

| Scenario signal | Pick |
|---|---|
| Q&A chatbot over docs, conversational text out, with citations, one domain | **Knowledge Assistant** |
| Conversational output across many domains; coordinate existing agents/Genie/UC/MCP | **Multi-Agent Supervisor** |
| Output is structured rows; batch ingest; downstream is analytics | **Information Extraction** |
| Documents change often, end users ask freeform questions | **KA** |
| Custom tool loop / non-English / fine-grained agent code | Drop to **Mosaic AI Agent Framework** (LangGraph/LangChain, OpenAI Agents SDK, LlamaIndex) |

### Quick limits comparison

| | KA | Supervisor | IE |
|---|---|---|---|
| Language | English only | English only | (not stated) |
| Context cap | (not stated) | (not stated) | 128k tokens |
| File size | skip >50 MB | n/a | n/a |
| Source count | up to 10 KB sources | many subagents (SDK-managed) | n/a |
| Output | answer + citations | coordinated multi-system response | structured rows |
| Embedding model | `databricks-gte-large-en` (guardrails + rate limits OFF) | n/a | n/a |

---

## Common traps & gotchas

- **Picking `text2text Generation` for a summarization task.** The exam uses controlled NLP-task vocabulary; "shorter text preserving intent" = **Summarization**.
- **Reaching for RAG when the user gives you a key.** ID-keyed freshness → UC function/feature table, not vector search.
- **Picking fine-tuning to fix a freshness gap.** Fine-tuning teaches *behavior*, not *facts*.
- **Reaching for an agent when an AI function works.** `ai_classify`, `ai_extract`, `ai_summarize` first; agent only when control flow is variable.
- **Forgetting to disable guardrails + rate limits on KA's embedding endpoint** (and to use `databricks-gte-large-en`).
- **Wrong tool ordering:** action before knowledge gathering, or expensive before cheap.
- **Confusing managed MCP vs external MCP setup:** managed = server identifier only; external = connection details + Databricks Secrets key.
- **Building a Supervisor when one KA does the job** — KA is the recommended starting point.
- **Picking KA when you need rows, not prose** — that's IE.
- **Picking IE when output is conversational** — that's KA / Supervisor.
- **Using f-strings instead of prompt templates** — kills versioning + invites prompt injection.
- **Few-shot vs structured outputs:** few-shot for tone/style, schema/`response_format` for strict parseability.
- **"English only"** applies to **both KA and Supervisor**. Non-English → drop to Agent Framework.

---

## Last-minute reminders

- I/O contract first; model choice second.
- Output shape names the task; don't infer from input.
- Strict JSON → `response_format` / function calling, not prose instruction.
- KA = 1 domain Q&A + citations + ≤10 sources + ≤50 MB files + English + `databricks-gte-large-en`.
- Supervisor = coordinator across pre-built agents/tools + access controls + English + March-2026 long-running mode.
- IE = unstructured → rows; 128k context; ad-hoc SQL or Spark Declarative Pipeline.
- Read before write. Cheap before expensive. Filter before fanout.
- Tool name + description IS the routing prompt — write them like API docs.
- When none of the three Bricks fit → **Mosaic AI Agent Framework**.
