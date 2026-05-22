### Page 2.2 — Query rewriting and metadata filters

**Left column — rewrite for retrieval, not for the user**

The user's literal question is often a bad search query. Common rewrites:

- **Hypothetical document (HyDE).** Ask the LLM to draft a plausible answer; embed *that* and search.
- **Multi-query expansion.** Generate 3–5 paraphrases, retrieve the union, dedupe.
- **Decomposition.** Split a multi-part question into sub-questions, retrieve each.

The rewritten query never reaches the user — it's strictly an internal retrieval signal.

**Right column — push extracted entities into filters**

Extracted fields become **metadata filters** on the vector search call, not just substrings of the prompt:

```python
results = vector_index.similarity_search(
    query_text=rewritten_query,
    filters={"region": "EMEA", "year": 2026},
    num_results=8,
)
```

This is why the extraction step matters: a region-tagged retrieval beats a 100-doc semantic dump every time. On Databricks Vector Search, hybrid filters combine BM25-style keyword matches with vector similarity, so well-extracted entities directly lift recall on the right documents.
