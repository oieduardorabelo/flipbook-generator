## Chapter 5 — Mosaic AI Vector Search concepts

### Page 5.2 — Hybrid search, reranking, and sync modes

**Left column — search types**

Vector Search supports two query modes:

- **Vector (ANN) search.** Approximate nearest neighbor over the embedding space. Best for semantic similarity ("articles about returns policy").
- **Hybrid search.** Combines vector ANN with a keyword (BM25-style) score. Best when queries contain rare tokens — product SKUs, error codes, person names — that semantic embeddings smooth over.

Set `query_type="HYBRID"` on the query to enable. Hybrid is the recommended default for enterprise RAG because user queries mix concepts and identifiers.

**Reranking** is a second pass: retrieve top-N (e.g. 50) with hybrid, then rerank to top-K (e.g. 5) with a cross-encoder for higher precision at the cost of latency. Mosaic AI supports a built-in reranker on Standard endpoints.

**Right column — sync modes**

Delta Sync Indexes have three pipeline modes:

- **Continuous.** Streams updates from the Delta source within minutes of commit. Highest freshness, highest cost (the sync pipeline runs continuously).
- **Triggered.** A sync job runs on demand or on schedule. Lowest cost; freshness measured in hours.
- **Manual.** You explicitly call `index.sync()`. Used in CI/CD pipelines where you control the cadence.

Pick continuous for chat assistants over rapidly-changing knowledge bases; triggered for nightly-refreshed documentation; manual for promote-on-pass workflows.
