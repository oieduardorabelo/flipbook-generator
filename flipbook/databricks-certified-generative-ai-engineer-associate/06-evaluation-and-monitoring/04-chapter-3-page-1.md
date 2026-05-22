## Chapter 3 — `mlflow.genai.evaluate()`

### Page 3.1 — The harness

**Left column — the three required pieces**

The MLflow 3 GenAI eval entry point takes three things:

1. **Data** — a list/DataFrame of inputs (and optional `expectations` for ground-truth-based scorers).
2. **Predict function** — anything that turns one input into one output. Often your agent itself.
3. **Scorers** — explicit list. *No* auto-selection (that was the MLflow 2 `model_type="databricks-agent"` behaviour).

```python
import mlflow
from mlflow.genai.scorers import (
    Correctness, RetrievalSufficiency,        # need ground truth
    RelevanceToQuery, Safety,
    RetrievalGroundedness, RetrievalRelevance # no ground truth
)

results = mlflow.genai.evaluate(
    data=eval_data,
    predict_fn=my_agent,
    scorers=[Correctness(), Safety(),
             RelevanceToQuery(), RetrievalGroundedness()],
)
```

**Right column — eval dataset shape**

Each row is a dict with at least an `inputs` field. Optional fields drive specific scorers:

| Field | Used by |
|---|---|
| `inputs` | every scorer |
| `outputs` | scorers that score a pre-generated response |
| `expectations.expected_response` | `Correctness` |
| `expectations.expected_facts` | `Correctness` |
| `expectations.expected_retrieved_context` | `RetrievalSufficiency` |
| `trace` | trace-aware scorers (retrieval, tool calls) |

Migration note from the old API:

> *"Must explicitly specify which scorers to run (no automatic selection)"*

— translation: list every scorer you want in the `scorers=[...]` arg. Forgetting one silently drops it from the report.
