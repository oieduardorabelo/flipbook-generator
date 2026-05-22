### Page 6.2 — Tools: MLflow `evaluate`, RAGAS, and the built-in evaluator

**Left column — MLflow `evaluate` for retrievers**

MLflow 2.8+ added the `"retriever"` model type for `mlflow.evaluate()`. It computes `precision_at_k`, `recall_at_k`, and (2.9+) `ndcg_at_k` against a labeled set:

```python
import mlflow

results = mlflow.evaluate(
    data=eval_df,                  # query, retrieved_doc_ids, ground_truth_doc_ids
    model_type="retriever",
    targets="ground_truth",
    predictions="retrieved",
    evaluator_config={"retriever_k": 5},
)
```

Each query needs a list of *relevant doc IDs* as ground truth. The result lands in MLflow Tracking so you can compare configs side-by-side.

**Right column — RAGAS and Databricks' built-in eval**

**RAGAS** measures retrieval without per-query relevance labels by using an LLM judge:

- **`context_precision`** — are relevant chunks ranked above irrelevant ones?
- **`context_recall`** — does the retrieved context cover all claims in the reference answer?
- **`context_relevancy`** — judged 0/1 per chunk against the question.

**Databricks Vector Search retrieval-quality eval** (built-in, 2025):

> *"Each generated query runs against your index using multiple retrieval strategies, including ANN, hybrid, and full-text. Each strategy is also evaluated with and without the reranker."*

It auto-generates eval queries, runs every strategy combo, and lets you A/B compare on the same query set — the fastest path from "indexed" to "tuned."

A ground-truth eval set of even 50 labeled queries beats vibes-based tuning by an order of magnitude.
