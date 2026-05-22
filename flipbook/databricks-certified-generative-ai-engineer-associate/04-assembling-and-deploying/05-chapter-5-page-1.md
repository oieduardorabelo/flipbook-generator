## Chapter 5 — Mosaic AI Vector Search concepts

### Page 5.1 — Endpoints, indexes, and embedding modes

**Left column — the moving parts**

Mosaic AI Vector Search has two layers:

- **Endpoint.** The compute that serves queries. You pick a *type* — **Standard** for low-latency online lookup, or **Storage-Optimized** (released 2025) for very large corpora at lower cost per million vectors.
- **Index.** Lives on an endpoint. There are two kinds:
  - **Delta Sync Index.** Source is a Delta table; the index auto-syncs on commit. The default for production RAG.
  - **Direct Vector Access Index.** You push vectors via SDK — useful when the source is not a Delta table or you need full control.

**Right column — embedding modes**

Within a Delta Sync Index, you choose how embeddings are produced:

- **Databricks-computed (managed).** You point the index at a *text* column and a Foundation Model embedding endpoint (`databricks-gte-large-en`). Databricks computes embeddings on every sync. Easiest path.
- **Self-managed.** You compute embeddings in your own pipeline and write them to a vector column in the Delta table. The index just copies them. Use when you need a custom or external embedding model, or batch-control over cost.

The embedding endpoint used at *index build* must be the same one used at *query time*. Mixing `gte-large` and `bge-large` produces silently wrong retrievals — there's no error, just bad recall.
