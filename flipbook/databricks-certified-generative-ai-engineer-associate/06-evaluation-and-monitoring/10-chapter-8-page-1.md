## Chapter 8 — Agent Monitoring

### Page 8.1 — Scheduled scorers and the production dashboard

**Left column — what gets monitored automatically**

When you deploy an agent with `agents.deploy(...)` from Mosaic AI Agent Framework, monitoring is largely automatic:

- An inference table is provisioned.
- A workflow named `[<endpoint_name>] Agent Monitoring Job` is created.
- Every ~hour the workflow unpacks the inference table into `request_log` (request + trace) and `assessment_logs` (user feedback).
- Every ~15 minutes a sample of requests is scored by the configured judges.

End to end, *"requests can take up to 2.5 hours to appear in the monitoring UI."*

**Right column — quality + cost + safety**

This is **Lakehouse Monitoring for GenAI** (a.k.a. Mosaic AI Monitoring). It tracks:

- **Quality** — `Correctness`, `Groundedness`, `Safety`, `RelevanceToQuery` via scheduled scorers.
- **Operational** — volume, latency p50/p95, error rate.
- **Cost** — token counts (from traces) × endpoint pricing.

A Databricks SQL dashboard is auto-generated and customisable.

Configure scheduled scorers programmatically — they re-run the same `mlflow.genai.scorers` you used in Ch 3, on a sample of live traces.

```python
from databricks.agents.monitoring import (
    create_external_monitor, AssessmentsSuiteConfig
)
create_external_monitor(
    endpoint_name="my-agent",
    assessments_config=AssessmentsSuiteConfig(
        sample=0.1,
        assessments=["safety", "groundedness"],
    ),
)
```

The point: dev judges and prod judges are *the same code* — that's the design goal.
