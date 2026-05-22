## Chapter 5 — Custom Scorers

### Page 5.1 — `@scorer` for what the built-ins miss

**Left column — when to roll your own**

Built-in judges cover the generic axes. Custom scorers handle:

- Domain rules (regulator-mandated wording, must-cite-source).
- Schema validation (output is parseable JSON).
- Code-based checks (exact match, length, format).
- Composite scores (combine two signals into one number).
- Programmatic LLM-judge prompts you've calibrated against SMEs.

The `@scorer` decorator turns any function into something `mlflow.genai.evaluate()` can run.

```python
from mlflow.genai.scorers import scorer

@scorer
def is_json(outputs) -> bool:
    import json
    try:
        json.loads(outputs)
        return True
    except Exception:
        return False
```

**Right column — the signature**

The eval harness calls scorers with named arguments only. Available parameters:

```python
def my_scorer(
    *,
    inputs,            # the request dict
    outputs,           # what predict_fn returned
    expectations,      # ground truth (None if absent)
    trace,             # mlflow.entities.Trace
):
    ...
```

Return one of:
- `bool` → pass/fail.
- `int` / `float` → numeric score.
- `str` → `"yes"`/`"no"` rendered as Pass/Fail.
- `Feedback` (formerly `Assessment`) → numeric/bool value plus a `rationale` string surfaced in the UI.

The legacy `databricks.agents.evals.metric` decorator (MLflow 2) does the same job but is being superseded — exam answers should default to the `mlflow.genai.scorers.scorer` form.
