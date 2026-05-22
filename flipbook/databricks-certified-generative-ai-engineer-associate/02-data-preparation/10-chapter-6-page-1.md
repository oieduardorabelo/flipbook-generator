## Chapter 6 — Evaluating retrieval

### Page 6.1 — The four metrics that matter

**Left column — what each measures**

You can't tune what you can't measure. Four metrics dominate retrieval evaluation:

- **Precision@k** — of the top-*k* retrieved chunks, what fraction are relevant? *"How clean is what I returned?"*
- **Recall@k** — of all relevant chunks in the corpus, what fraction did I retrieve in the top *k*? *"Did I miss anything important?"*
- **MRR (Mean Reciprocal Rank)** — `1 / rank_of_first_relevant_doc`, averaged across queries. Rewards getting *one* right answer to the top fast.
- **NDCG@k (Normalized Discounted Cumulative Gain)** — graded relevance with logarithmic position discount. The general-purpose tiebreaker.

**Right column — which to optimize for**

Databricks' retrieval-quality guide is explicit on the choice:

- **Recall-focused** apps — RAG agents, compliance search, clinical matching. Missing info is the worst failure → optimize **recall@10** or **recall@50**.
- **Precision-focused** apps — entity resolution, deduplication, support article lookup. False matches are the worst failure → optimize **precision@3** or **precision@10**.
- **Balanced** — M&A due diligence, patent search → both, with NDCG as tiebreaker.

A practical insight from Databricks/MLflow benchmarks: *"smaller chunks tend to win on precision@1 (more focused matches), while larger chunks pull ahead on recall@5."* When precision and recall disagree, **NDCG@5** is the tiebreaker.
