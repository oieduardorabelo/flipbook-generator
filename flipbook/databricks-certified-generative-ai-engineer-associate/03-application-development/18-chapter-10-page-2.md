### Page 10.2 — Closing the loop

**Left column — feedback drives the next eval set**

The two phases are not parallel — they're a cycle:

1. **Production traces** flow into MLflow Tracing.
2. **Online scorers** flag low-quality traces (low groundedness, safety hits).
3. **Reviewers** triage flagged traces in the **Review App**, attach labels and ground truth.
4. **Labeled traces** roll into the next **eval dataset**.
5. **Next agent version** is gated by eval against this enriched dataset.

Without step 4, eval datasets go stale and stop catching real production failures.

**Right column — what the exam tests**

The objective *"compare the evaluation and monitoring phases"* is asking you to know:

| | Evaluation | Monitoring |
|---|---|---|
| When | Pre-deploy | Post-deploy |
| Data | Curated set | Live traffic (sampled) |
| Ground truth | Required for some scorers | Usually unavailable |
| Goal | Gate releases | Detect regression / drift |
| Tooling | `mlflow.genai.evaluate` | MLflow Tracing + scheduled scoring |

If a question says *"detect drift in the live system"* → monitoring. If it says *"gate a model promotion"* → evaluation. Don't confuse them.
