## Chapter 6 — MLflow Tracing

### Page 6.1 — Spans, attributes, and debugging multi-step agents

**Left column — what a trace is**

A trace is the canonical record of one request through your agent. From the docs:

> *"captures the inputs, outputs, and metadata associated with each intermediate step of a request"*

A trace is a tree of **spans**. Each span has:

- `inputs` / `outputs` — what flowed in and out.
- `span_type` — `AGENT`, `TOOL`, `RETRIEVER`, `LLM`, `CHAIN`.
- `attributes` — model name, token counts, custom tags.
- `latency` — start/end timestamps.

For an agent that retrieves docs, calls an LLM, calls a tool, and answers, that's four nested spans under one trace. You can see exactly which step blew the SLA.

**Right column — instrumentation**

Two ways to capture traces:

```python
import mlflow

# 1. Autolog — one line for supported frameworks.
mlflow.openai.autolog()
mlflow.langchain.autolog()

# 2. Manual — decorate your own functions.
from mlflow.entities import SpanType

@mlflow.trace(span_type=SpanType.TOOL)
def get_weather(city: str) -> str:
    ...
```

Production behaviour worth knowing:

> *"trace logging is done in the background and does not impact the performance of your application"*

And the OTel angle:

> *"fully OpenTelemetry-compatible LLM observability solution"*

Traces are the input to scorers (Ch 3), the input to monitoring (Ch 8), and the artifact SMEs label (Ch 11). One representation, three jobs.
