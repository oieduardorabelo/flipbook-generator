## Chapter 7 — Advanced retrieval

### Page 7.1 — Hybrid search: vectors + keywords

**Left column — why pure vectors miss**

Dense embeddings capture semantics but lose exact tokens. A query for `"error code E-2042"` may semantically match a paragraph about "system errors" while missing the chunk that literally contains `E-2042`. Keyword (BM25-style) search has the opposite failure: matches surface forms, misses paraphrase.

**Hybrid search** runs both and fuses scores. Mosaic AI Vector Search supports it natively:

> *"Mosaic AI Vector Search supports hybrid keyword-similarity search, which combines vector-based embedding search with traditional keyword-based search techniques."*

Best for: product codes, names, IDs, jargon, and any corpus where exact-string recall matters.

**Right column — calling it**

```python
results = index.similarity_search(
    query_text="How do I rotate a service principal token?",
    columns=["chunk_id", "text", "source_url"],
    num_results=10,
    query_type="hybrid",   # vs. "ann" or "FULL_TEXT"
)
```

Tradeoff per Databricks docs: *"Hybrid search doubles resource consumption but improves recall in keyword-dependent applications."* Default to ANN; flip to hybrid when eval shows keyword-sensitive queries underperforming.

`num_results` controls retrieved candidates — keep between 10 and 100. The docs note *"requesting 10x more results can double latency and reduce QPS capacity by 3x."*
