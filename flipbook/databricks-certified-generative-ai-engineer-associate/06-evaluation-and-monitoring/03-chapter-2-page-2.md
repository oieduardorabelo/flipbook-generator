### Page 2.2 — Choosing size and architecture

**Left column — the trade space**

You almost never pick a model on quality alone. You're pricing four axes against each other:

- **Capability** — benchmark scores, instruction-following, tool-calling reliability.
- **Latency** — small dense models (7B–13B) are seconds-faster than 70B+ on the same hardware.
- **Cost** — pay-per-token rates scale with parameter count and context length.
- **Privacy / hosting** — on-prem provisioned throughput vs external API.

Heuristic the exam likes: *use the smallest model that hits the quality bar*. A 7B Llama tuned on your domain often beats a 70B base model on a narrow task — and costs an order of magnitude less.

For agent workflows the picture flips: tool-calling and multi-step reasoning still favour bigger frontier models. A common pattern is a **two-tier setup** — frontier model for planning, small model for the per-step grunt work.

**Right column — the workflow**

The decision flow Databricks docs implicitly endorse:

1. Build an eval set with ground-truth examples.
2. Run `mlflow.genai.evaluate()` against 3–4 candidate models.
3. Compare a *combined* score: quality (judges), cost (token usage from traces), latency (span durations).
4. Pick the smallest, cheapest model whose quality clears the bar.

```python
from mlflow.genai.scorers import Correctness, Safety

for model_name in ["llama-3-8b", "llama-3-70b", "claude-haiku"]:
    mlflow.genai.evaluate(
        data=eval_df,
        predict_fn=lambda x, m=model_name: call_model(m, x),
        scorers=[Correctness(), Safety()],
    )
```

Each run lands in MLflow with quality + latency + token cost side by side.
