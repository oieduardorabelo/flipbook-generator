## Chapter 10 — Evaluation vs monitoring

### Page 10.1 — Two phases, two questions

**Left column — evaluation: pre-production**

Evaluation answers *"is this version good enough to ship?"*

- **Inputs.** A curated eval dataset (questions + expected answers / context).
- **Run.** `mlflow.genai.evaluate(data=..., predict_fn=agent, scorers=[...])`.
- **Scorers.** Built-in (`Correctness`, `RelevanceToQuery`, `Groundedness`, `Safety`) and custom LLM-judge scorers.
- **Output.** Per-example scores + aggregate metrics on the MLflow run.
- **Cadence.** Every code change, every prompt tweak, every model swap — gated in CI.

```python
import mlflow
from mlflow.genai.scorers import Correctness, Groundedness, Safety

mlflow.genai.evaluate(
    data=eval_df,
    predict_fn=agent.predict,
    scorers=[Correctness(), Groundedness(), Safety()],
)
```

**Right column — monitoring: post-production**

Monitoring answers *"is the live system still good?"*

- **Inputs.** Real production traces (from MLflow Tracing on the served endpoint).
- **Run.** Sampled scoring jobs against live traffic.
- **Scorers.** Subset of eval scorers that don't need ground truth (Groundedness, Safety, Toxicity).
- **Output.** Time-series dashboards + alerts on regression.
- **Cadence.** Continuous, with sampling.

Same scorers, different inputs and cadence — **eval is offline + ground-truthed, monitoring is online + sampled.**
