### Page 7.2 — HyDE, multi-vector, query expansion

**Left column — HyDE (Hypothetical Document Embeddings)**

When the query is short and vague, embed-the-query falls into a semantic gap with embed-the-documents. **HyDE** closes the gap by:

1. Asking the LLM to draft a *hypothetical answer* to the query (it may hallucinate — fine).
2. Embedding *that answer*, not the original query.
3. Retrieving documents nearest to the hypothetical-answer embedding.

You're comparing document-to-document instead of question-to-document. Per the original ACL 2023 paper, HyDE matched fine-tuned retrievers without using any labels.

Cost: extra LLM call per query (25–60% added latency). Risk: if the LLM hallucinates wrong topics, retrieval drifts. Use only when ANN/hybrid plateau.

**Right column — multi-vector and parent-document patterns**

- **Parent-document retrieval** (Ch 4.3) — embed small for precision, return parent for context. Index two columns; `JOIN` back at query time.
- **Multi-vector per chunk** — store *multiple* embeddings per chunk: the chunk text, an LLM-generated summary, and key questions it answers. Retrieve on whichever matches best.
- **Query expansion / rewriting** — paraphrase the user's query into 3–5 variants before retrieval; union the results. Helps recall on ambiguous queries.
- **Metadata filtering** — Databricks calls this *"your biggest lever for retrieval quality"* — filters can *"reduce search space by 90%+"*. Filter by tenant, language, doc type, date before scoring.

These compose. Hybrid + metadata filter + parent-document is a common production stack.
