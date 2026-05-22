### Page 11.2 — Closing the loop in MLflow

**Left column — capturing feedback**

The Review App / labeling UI gives SMEs two modes:

1. **Interactive testing** — *"Experts interact with your deployed app in real-time through a chat interface, providing immediate feedback on responses as they test conversational flows."*
2. **Systematic labeling** — *"Experts systematically review and label traces that have already been captured from your app."*

Both modes write feedback to `assessment_logs` keyed by `databricks_request_id` — the same id every inference table row carries. Feedback joins back to the original trace for downstream eval.

```python
import mlflow

mlflow.log_feedback(
    trace_id=trace_id,
    name="correctness",
    value=True,
    rationale="Cited the right policy document.",
    source=mlflow.entities.AssessmentSource(
        source_type="HUMAN", source_id="sme@acme.com",
    ),
)
```

**Right column — turning feedback into judges**

Once you have N labelled traces, the loop closes:

1. **Train custom judges.** Use the labelled set to align an LLM-judge prompt — iterate prompt + judge model until the judge matches SMEs on a held-out slice.
2. **Promote to scheduled scorer.** Wrap as a `@scorer` and add it to Agent Monitoring (Ch 8).
3. **Track drift.** When the judge–SME agreement on new labels drops, retune.

This is the one path the exam tests for *"incorporating SME feedback to improve agent performance"*: rubrics → calibrated SMEs → labelled traces → aligned judges → automated production scoring.

Skipped steps that look tempting but lose points: averaging scores, dropping disputed examples, replacing humans with raw LLM-judges before alignment.
