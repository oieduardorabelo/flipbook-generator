## Chapter 6 — Sizing a Vector Search index

### Page 6.1 — Standard vs storage-optimized — picking by SLO

**Left column — the four inputs**

Every VS sizing decision comes down to four numbers:

- **Embedding count.** Total vectors in the index.
- **Update frequency.** New / changed rows per hour.
- **Latency target.** P95 query latency the application can tolerate.
- **Cost ceiling.** Monthly $ budget per index.

| Endpoint type | Best for | Latency | Cost/M vectors |
|---|---|---|---|
| **Standard** | Online RAG, agents, chat | Low (tens of ms) | Higher |
| **Storage-Optimized** | Very large corpora, batch / async | Higher (hundreds of ms) | Much lower |

Storage-Optimized is the right answer when you have **hundreds of millions** of vectors and the user-facing latency SLO is generous (e.g. analytics dashboards, batch enrichment).

**Right column — worked example**

> *80 QPS, P95 < 500 ms, 100 M items, semantic + keyword recall both matter.*

- **Endpoint:** Standard. 80 QPS with sub-second P95 rules out Storage-Optimized.
- **Embedding model:** `databricks-gte-large-en`. Good recall, lower latency than larger embedders.
- **Search:** Hybrid (queries mix concepts + identifiers).
- **Reranking:** On — pulls top-50 to top-5 for precision.
- **Sync:** Triggered if the corpus updates daily; continuous only if intra-day freshness matters.

The trap: choosing Storage-Optimized to "save money" on 100 M vectors. At 80 QPS with a 500 ms budget, the latency floor will eat the SLO. Cost dominates only when latency is loose.
