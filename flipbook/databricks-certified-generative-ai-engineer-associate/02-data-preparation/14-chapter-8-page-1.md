## Chapter 8 — Re-ranking

### Page 8.1 — Why a second pass

**Left column — the role**

The exam objective: *"Explain the role of re-ranking in the information retrieval process."* The framing:

- **First-stage retrieval** (ANN / hybrid) is *fast and shallow*. It scores millions of chunks with a single dot product and returns ~100 candidates.
- **Re-ranking** is *slow and deep*. A cross-encoder reads `(query, chunk)` together and scores each pair with a transformer pass. Returns the top-*k* (typically 5–20) actually sent to the LLM.

Why two stages: cross-encoders are 100–1000× slower than embedding lookup. You can't run them across millions of docs. You *can* run them across the top 50–100 from a fast retriever.

Per Databricks: *"Vector databases excel at quickly finding relevant documents from millions of candidates; reranking applies deeper contextual understanding to ensure the most semantically relevant results appear at the top."*

**Right column — where it sits**

```
query
  ↓
[query rewrite / HyDE]
  ↓
[ANN or hybrid search]  → top 50 candidates
  ↓
[metadata filter]       → top 30
  ↓
[reranker]              → top 5
  ↓
LLM context
```

Re-ranking is the *last* retrieval-side stage before the LLM. It pays for itself when the first stage returns roughly-right candidates but in the wrong order — exactly the failure mode of pure vector search on nuanced queries.
