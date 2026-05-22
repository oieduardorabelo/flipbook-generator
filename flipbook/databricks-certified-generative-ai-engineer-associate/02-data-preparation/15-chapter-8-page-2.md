### Page 8.2 — Rerankers: cross-encoders, Cohere, and Databricks' built-in

**Left column — your three options**

- **Cross-encoder models** (e.g., `cross-encoder/ms-marco-MiniLM-L-6-v2`, BGE reranker). Open weights, run on your own Model Serving endpoint. Fast (~50–100 ms for 50 docs on TinyBERT variants); free; you manage it.
- **Hosted reranker APIs** — Cohere Rerank, Voyage Rerank. Strong quality; per-call cost; no infra to run.
- **Databricks built-in reranker** (Public Preview, 2025). One parameter, no endpoint to manage.

**Right column — using Databricks' `databricks_reranker`**

```python
from databricks.vector_search.reranker import DatabricksReranker

results = index.similarity_search(
    query_text="How do I rotate a token?",
    columns=["chunk_id", "text", "parent_summary"],
    num_results=10,
    query_type="hybrid",
    reranker=DatabricksReranker(
        columns_to_rerank=["text", "parent_summary"]
    ),
)
```

Databricks claims *"~15-point recall@10 lift over baseline"* (74% → 89% on enterprise benchmarks), at *"~1.5 seconds for 50 results."*

Two operational details from the docs:

- *"The order that columns are listed in `columns_to_rerank` is important."* Earlier columns weigh more.
- *"The reranker considers only the first 2000 characters."* Long chunks get truncated at rerank time — keep the most informative content first.

Cost/quality tradeoff: built-in reranker is best for RAG agents (LLM latency dominates anyway); for sub-100ms search bars, deploy a small cross-encoder yourself.
