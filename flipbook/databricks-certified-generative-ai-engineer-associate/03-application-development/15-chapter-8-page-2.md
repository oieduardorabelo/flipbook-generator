### Page 8.2 — Tracing, autolog, and flavors

**Left column — the right `mlflow.<flavor>`**

Pick the logging flavor that matches your code:

- **`mlflow.langchain.log_model`** — for LCEL chains and LangGraph agents.
- **`mlflow.openai` / `mlflow.anthropic`** — for direct SDK calls.
- **`mlflow.pyfunc.log_model`** — for `ResponsesAgent` / custom Python wrappers (the most flexible, recommended for production agents on Databricks).

Auto-log lights up tracing without any extra code:

```python
import mlflow
mlflow.langchain.autolog()
mlflow.openai.autolog()
# now every chain / SDK call appears as a span in MLflow Traces
```

**Right column — what you get in the UI**

Each request becomes a **trace** with nested spans for retrieval, tool calls, LLM completions, and guardrail decisions. Spans carry inputs, outputs, latencies, and token counts.

Why this matters for the exam: *"Utilize MLflow and Agent Framework for developing agentic systems"* is testing whether you know the pyfunc agent flavor + `set_model` + `resources=` + autolog chain — not abstract theory. The answer is *"log it as a pyfunc model from `agent.py`, autolog the framework you used, deploy from Unity Catalog."*
