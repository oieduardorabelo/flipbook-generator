## Chapter 8 — Foundation Model APIs

### Page 8.1 — Pay-per-token vs provisioned throughput

**Left column — three ways to call an LLM on Databricks**

- **Foundation Model APIs — pay-per-token.** Pre-deployed endpoints like `databricks-meta-llama-3-3-70b-instruct`, `databricks-claude-3-7-sonnet`, `databricks-gte-large-en`. Billed per input/output token. No capacity to provision; great for dev and bursty workloads.
- **Foundation Model APIs — provisioned throughput.** You reserve token-per-second capacity for a specific base model. Predictable latency, flat cost, required for high-QPS production.
- **External models.** Proxied endpoints to OpenAI, Anthropic, Bedrock, etc. — credentials live in a Databricks secret scope, governance flows through UC.

All three surface as **Model Serving endpoints** with the same REST contract, so a chain that uses `ChatDatabricks(endpoint=...)` is endpoint-name-portable.

**Right column — calling and choosing**

```python
from databricks_langchain import ChatDatabricks
llm = ChatDatabricks(
    endpoint="databricks-meta-llama-3-3-70b-instruct",
    temperature=0.0,
)
llm.invoke("Summarize Delta Lake in one line.")
```

Pick by workload:

- **Dev / prototyping / low QPS.** Pay-per-token. Zero setup.
- **Production chat with strict P95.** Provisioned throughput; size by peak QPS × avg tokens.
- **Specific external model required (GPT-4o, Claude on AWS).** External models endpoint.

Every chain you log via `mlflow.langchain.log_model(... resources=[DatabricksServingEndpoint(...)])` automatically gets a short-lived OAuth token for that endpoint at serving time — no secrets in code.
