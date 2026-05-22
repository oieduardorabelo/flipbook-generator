# Section 4 — Assembling and Deploying — Exam Recap

## What this section tests

How you take a prototyped chain and ship it: log it with the right MLflow flavor, register to UC, build/query a Vector Search index, choose FMA tier, control endpoint identity, batch with `ai_query()`, persist memory, version prompts, integrate MCP, and wire a UI (Databricks Apps / Slack / Teams). Heaviest section by objective count (13).

---

## RAG building blocks (the six things)

Missing any one → deploy failure or silent bad retrieval.

- **Model flavor:** `mlflow.langchain` / `mlflow.langgraph` / `mlflow.pyfunc`. Prefer **models-from-code** (`lc_model="chain.py"` + `mlflow.models.set_model(chain)`) — avoids pickle drift.
- **Embedding model:** FMA endpoint (`databricks-gte-large-en`, `databricks-bge-large-en`). **Must be byte-identical to index-build embedding** — mixing gte/bge = silent garbage.
- **Retriever:** `DatabricksVectorSearch` wrapping a Mosaic AI VS index.
- **Dependencies:** `pip_requirements` — pin `langchain`, `databricks-vectorsearch`, `mlflow`, `databricks-sdk`. #1 cause of "logs fine, won't start".
- **Input example:** dict shaped like a real request.
- **Signature:** inferred from input example, or `infer_signature(input_example, output)`.

```python
mlflow.langchain.log_model(lc_model="chain.py", artifact_path="chain",
  registered_model_name="cat.sch.rag_app",
  input_example={"question": "What is Delta?"},
  resources=[DatabricksServingEndpoint(...), DatabricksVectorSearchIndex(...)])
```

`resources=[...]` = automatic short-lived OAuth at serving time. No manual tokens.

---

## pyfunc PythonModel (pre/post hooks)

Drop to `mlflow.pyfunc.PythonModel` for PII strip, language detect, business rules between retrieval and LLM, regex masking, JSON validation. Hooks ship **inside** the artifact — identical dev/staging/prod.

```python
class RagWithGuardrails(PythonModel):
    def load_context(self, ctx): ...   # build retriever + llm
    def _pre(self, q):  return re.sub(r"\b\d{3}-\d{2}-\d{4}\b","[SSN]",q)
    def _post(self, a): return a.strip().removesuffix("</s>")
    def predict(self, ctx, model_input):
        q = self._pre(model_input["question"][0])
        docs = self.retriever.invoke(q)
        raw  = self.llm.invoke(f"Context:\n{...}\n\nQ: {q}").content
        return [self._post(raw)]
```

Log via `mlflow.pyfunc.log_model(python_model=..., signature=sig, input_example=ex, pip_requirements=[...])`.

---

## UC registry — alias-based promotion

- **Three-level namespace:** `catalog.schema.model` (e.g. `prod_ml.rag.support_bot`).
- `mlflow.set_registry_uri("databricks-uc")` is **required**.
- Workspace Model Registry **deprecated** for new apps.
- **No Staging/Prod stages** — only **aliases** (mutable pointers to a version). Common: `champion`/`challenger`, `dev`/`staging`/`prod`.
- UC grants: `USE CATALOG`, `USE SCHEMA`, `CREATE MODEL`, `EXECUTE`.

```python
c = MlflowClient(registry_uri="databricks-uc")
c.set_registered_model_alias(name="prod_ml.rag.support_bot", alias="champion", version=7)
# Reference: models:/prod_ml.rag.support_bot@champion
```

Deploy = alias swap. No endpoint reconfig.

---

## Mosaic AI Vector Search

**Two layers:** Endpoint (compute) + Index.

**Index types:**
- **Delta Sync Index** — source = Delta table, auto-syncs on commit. **Default for prod RAG.**
- **Direct Vector Access Index** — push vectors via SDK. Use when source isn't Delta.

**Embedding modes (Delta Sync):**
- **Databricks-computed (managed)** — point at text col + FMA embedding endpoint. Easiest.
- **Self-managed** — you compute, write to vector column. For custom/external models or batch cost control.

### Standard vs Storage-Optimized

| Endpoint | Best for | Latency | Cost/M vectors |
|---|---|---|---|
| **Standard** | Online RAG, agents, chat | tens of ms | Higher |
| **Storage-Optimized** | Very large corpora, batch/async | hundreds of ms | Much lower |

Storage-Optimized only when **hundreds of millions** of vectors AND latency SLO is loose.

**Worked sizing (exam-shaped):** 80 QPS, P95 < 500 ms, 100 M items, semantic + keyword recall →
- Endpoint: **Standard** (Storage-Optimized blows latency budget)
- Embedding: `databricks-gte-large-en`
- Search: **Hybrid**; **Rerank on** (top-50 → top-5)
- Sync: Triggered for daily; Continuous if intra-day freshness needed

### Search modes

- **Vector (ANN)** — semantic similarity.
- **Hybrid** — vector + BM25 keyword. **Recommended default for enterprise RAG** (queries mix concepts + SKUs/error codes/names). `query_type="HYBRID"`.
- **Reranking** — top-N → top-K cross-encoder; built-in on Standard.

### Sync modes

| Mode | Freshness | Cost | Use case |
|---|---|---|---|
| **Continuous** | minutes | highest | rapidly-changing KB |
| **Triggered** | hours | lowest | nightly docs refresh |
| **Manual** (`index.sync()`) | on demand | lowest | CI/CD promote-on-pass |

### SDK skeleton

```python
vsc = VectorSearchClient()
vsc.create_endpoint(name="vs-endpoint", endpoint_type="STANDARD")
vsc.create_delta_sync_index(endpoint_name="vs-endpoint",
  index_name="cat.sch.docs_idx", source_table_name="cat.sch.docs",
  pipeline_type="TRIGGERED", primary_key="id",
  embedding_source_column="content",
  embedding_model_endpoint_name="databricks-gte-large-en")
# Self-managed: swap last two for embedding_vector_column + embedding_dimension
idx.similarity_search(query_text=..., num_results=5,
  query_type="HYBRID", filters={"lang":"en"})
```

---

## Foundation Model APIs — three tiers

| Tier | When | Cost |
|---|---|---|
| **Pay-per-token** | dev, prototyping, bursty/low QPS | per token |
| **Provisioned throughput** | prod chat, strict P95, high QPS | flat (reserve token/sec) |
| **External models** | must use GPT-4o, Claude on AWS | proxied; secret scope |

All surface as Model Serving endpoints with **same REST contract** — `ChatDatabricks(endpoint=...)` is endpoint-name-portable. Size provisioned: peak QPS × avg tokens.

---

## Access control on serving endpoints

- **System SP (default).** Auto-provisioned per endpoint; grants from `resources=[...]`.
- **OBO (on-behalf-of-user).** Forwards end-user identity; UC grants/row filters apply as that user. Required when agent reads data the caller can see but the SP cannot.
- **Custom SP.** You create + grant + configure. Stable cross-env audit identity.

`resources=[...]` drives SP grants at deploy:

```python
resources=[
  DatabricksServingEndpoint(endpoint_name="..."),
  DatabricksVectorSearchIndex(index_name="..."),
  DatabricksFunction(function_name="..."),
  DatabricksTable(table_name="..."),
  DatabricksGenieSpace(genie_space_id="..."),
]
```

Forgetting an entry = **403 at first request**, NOT at deploy.

---

## `ai_query()` — batch inference in SQL

**Batch only** (classify 1M tickets, embed 10M docs). Spark handles parallelism, retries, back-pressure; output writes straight to Delta. Interactive single calls → `ChatDatabricks`.

```sql
SELECT ai_query('databricks-meta-llama-3-3-70b-instruct',
  CONCAT('Classify as billing|tech|other: ', body),
  returnType => 'STRING', failOnError => false) AS category
FROM cat.sch.tickets;
```

- `failOnError => false` → NULL on per-row failure (filter NULLs to retry).
- `returnType => 'STRUCT<answer:STRING, confidence:DOUBLE>'` → structured output.
- Works against any Model Serving endpoint (FMA, provisioned, custom pyfunc, external).

---

## Persistent memory & state

Model Serving is **stateless** — fresh process per request.

- **Delta tables** (default). `(thread_id, turn_id, role, content, ts)`. SQL reads, MERGE writes (idempotent on retries). UC-governed, time-travelable, cheap.
- **Online tables / Lakebase Postgres.** Single-digit ms reads — for in-loop agent state where Delta latency hurts.
- **MLflow trace store.** Debug only — every span captured. Not a primary store.

Pattern in `predict()`: `load_history(thread_id) → build_prompt → llm.invoke → append_turn(user) → append_turn(assistant)`.

---

## CI/CD — three pipelines

Three artifacts, three cadences. Mixing them (baking prompts into code) = top anti-pattern.

| Pipeline | Promotion | CI checks |
|---|---|---|
| **Code & chain** | branch/PR/build/test/deploy | unit tests on retrievers/parsers/tools (mock LLM); `mlflow.evaluate(model_type="databricks-agent")` |
| **VS index** | per-PR staging index → sync → recall@k | `index.describe().status.ready == True`, frozen query set |
| **Prompts** | bump version → move alias | golden completions on fixed model |

**Component testing:** retriever (recall@k on labeled set), prompt (golden completions), tools (deterministic units). End-to-end is the *integration* test, not the only test.

**Model promotion = UC alias swap** — `set_registered_model_alias(name, "prod", version=N)`.

---

## MLflow Prompt Registry

Prompts as **first-class versioned artifacts** (UC-backed):

- Three-level name `cat.sch.qa_system_prompt`; auto-incrementing versions.
- Aliases (`dev`, `staging`, `production`, `champion`) — same model as model aliases.
- Lineage: runs/models that loaded the prompt are linked.

**Q7 grounding** — "promote prompt changes safely?" → register versions + alias-based promotion. Roll back = move alias back. **No code change, no redeploy.**

```python
prompt = mlflow.genai.register_prompt(name="cat.sch.qa_system_prompt",
  template="Answer using only:\n{{context}}\n\nQ: {{question}}",
  commit_message="Add explicit grounding instruction.")
c.set_prompt_alias(name="cat.sch.qa_system_prompt",
  alias="production", version=prompt.version)
sys_prompt = mlflow.genai.load_prompt(
  "prompts:/cat.sch.qa_system_prompt@production").template
```

---

## MCP servers in Mosaic AI

| Flavor | Hosting | Auth | Use case |
|---|---|---|---|
| **Managed** | Databricks-hosted | workspace identity (server identifier) | UC Functions, VS, Genie spaces |
| **External** | third-party (GitHub, Jira, Slack) | **Databricks secret scope** API key | SaaS APIs |
| **Custom** | you write, deploy on Databricks Apps or any host | App SP if same workspace | private/legacy/internal |

All speak same protocol — agent code identical, only registration differs.

```python
managed  = DatabricksManagedMCPClient(server_url="https://<host>/api/2.0/mcp/functions/cat/sch")
external = DatabricksOAuthMCPClient(server_url="https://mcp.github.com",
             secret_scope="genai-prod", secret_key="github_pat")
custom   = CustomMCPClient(server_url="https://my-app.databricksapps.com/mcp")
tools = managed.list_tools() + external.list_tools() + custom.list_tools()
```

**Logging an MCP-using agent:** declare each as `resources=[...]` — `DatabricksFunction` (managed UC funcs), `DatabricksGenieSpace`, `DatabricksServingEndpoint`. SP grants happen at deploy.

**External MCP secrets (Q9 grounding):**
1. `databricks secrets create-scope genai-prod`
2. `databricks secrets put-secret --scope genai-prod --key github_pat`
3. In chain: `w.dbutils.secrets.get(scope="genai-prod", key="github_pat")`

**Never** put keys in chain code or prompts — they'd be logged with the model. Custom MCP on Databricks Apps in same workspace = use App SP (no extra secret).

---

## User-facing surfaces — Databricks Apps, Slack, Teams

| Surface | When | Identity |
|---|---|---|
| **Databricks Apps** (Streamlit/Gradio/Dash/Flask) | internal tools, analyst-facing | App's own SP, workspace SSO |
| **Slack / Teams bots** | embedded chat in collab tools | external service translates events → Model Serving; validate inbound with platform signing secret |
| **Custom web app** | external customers, non-workspace SSO | any framework calling REST endpoint |

### Auth pattern (exam-critical, Q8 grounding)

Databricks App → agent endpoint = **server-side, App's SP credentials**. **Never** a personal access token in the browser.

```python
# Inside Databricks App backend
w = WorkspaceClient()  # picks up app SP creds automatically
resp = w.serving_endpoints.query(name="prod_ml-agents-support",
  inputs={"messages":[{"role":"user","content": user_msg}]})
```

A browser-side PAT leaks the user's full workspace permissions. App-SP server calls keep credentials backend-only and limit blast radius to the SP's grants. Slack/Teams: same pattern — platform signing secret validates inbound webhook, then backend calls agent.

---

## Common traps & gotchas

- **Embedding mismatch** index vs query → silent bad recall, no error.
- **Forgotten `resources=[...]` entry** → 403 on first request, NOT at deploy.
- **Missing/under-pinned `pip_requirements`** → logs fine, endpoint won't start.
- **Storage-Optimized at 80 QPS / sub-second SLO** → latency floor blows it. Cost-optimize only when latency loose.
- **Using stages on UC models** → UC has no stages, only aliases.
- **Baking prompts into code** → wording change = full release. Use Prompt Registry.
- **Browser-side PAT** from a Databricks App → leaks user perms. Always App SP, server-side.
- **API keys in chain code or prompts** → logged into artifact. Use `dbutils.secrets.get(scope, key)`.
- **`ai_query` for interactive single calls** → wrong tool. Batch only.
- **Forgetting `mlflow.set_registry_uri("databricks-uc")`** → registers to deprecated workspace registry.
- **Hybrid not enabled** when queries contain SKUs / error codes / names.

---

## Last-minute reminders

- UC three-level name everywhere: `catalog.schema.{model|prompt|function|table}`.
- `models-from-code` > pickle.
- Aliases for both **model** and **prompt** promotion.
- Hybrid + rerank + `gte-large-en` is the safe enterprise default on **Standard** VS.
- Continuous = minutes/highest cost; Triggered = hours/cheapest; Manual = CI/CD.
- FMA: pay-per-token (dev) → provisioned (prod P95) → external (must-have model).
- Default endpoint identity = system SP. OBO when caller's UC perms must apply. Custom SP for stable cross-env audit.
- `ai_query`: `failOnError=>false`, `returnType=>'STRUCT<...>'` for structured batch.
- Memory: Delta default; Lakebase/online for low-latency in-loop; trace store debug only.
- Three CI pipelines: code, VS index, prompts — promote independently.
- MCP: managed=UC funcs/Genie, external=secret scope, custom=Databricks Apps SP.
- Databricks App → agent = server-side App-SP via `WorkspaceClient()`. Never browser PAT.
