# Data Preparation for RAG on Databricks: Parse, Clean, Chunk, Index, Evaluate

A flipbook of notes for **Section 2 — Data Preparation** of the Databricks Certified Generative AI Engineer Associate exam (live as of March 18, 2026).

The short version: a RAG system is only as good as the chunks it retrieves. That makes data preparation the single highest-leverage stage — and the exam tests it accordingly. You need to know which Python package to reach for per source format, how to strip boilerplate, how to pick a chunking strategy that respects the embedding model's context, how to land chunks in Delta Lake under Unity Catalog so Vector Search can sync them, and how to measure whether retrieval is actually working.

Structure: **8 chapters, 17 pages**. Each page is designed for a 1080x1080 two-column slide layout.

> *A note on scope.* This covers Mosaic AI Vector Search on Databricks with Unity Catalog. Generic RAG concepts (chunking, reranking, evaluation) apply to any stack — but the operational specifics (CHANGE DATA FEED, Delta Sync index, the built-in `databricks_reranker`) are Databricks-specific and exam-relevant.
