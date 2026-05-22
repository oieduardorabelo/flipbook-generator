## Chapter 8 — MLflow and Agent Framework

### Page 8.1 — Authoring an agent

**Left column — the `ResponsesAgent` interface**

Databricks Agent Framework standardizes agent authoring on MLflow's `ResponsesAgent` (and the simpler `ChatAgent`) interface. Your agent file implements:

- `predict(messages, ...)` — synchronous call.
- `predict_stream(...)` — token streaming.
- Tool definitions, retrievers, and guardrail logic — all inside.

The framework gives you, for free:

- **Automatic tracing** of every LLM call, tool call, retrieval.
- **A standard request/response schema** so deployment, eval, and the Review App all just work.
- **`mlflow.models.set_model(agent)`** as the single entry point.

**Right column — log and register**

```python
import mlflow
from mlflow.models.resources import (
    DatabricksServingEndpoint, DatabricksVectorSearchIndex,
)

with mlflow.start_run():
    info = mlflow.pyfunc.log_model(
        name="agent",
        python_model="agent.py",  # contains set_model(...)
        resources=[
            DatabricksServingEndpoint(endpoint_name="llama-3-3-70b"),
            DatabricksVectorSearchIndex(index_name="cat.sch.docs_idx"),
        ],
        registered_model_name="cat.sch.support_agent",
    )
```

`resources=` declares dependencies so Databricks can issue scoped credentials at deploy time — no manual secret juggling.
