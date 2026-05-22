## Chapter 1 — What "good" source data looks like

### Page 1.1 — Garbage in, hallucination out

**Left column — pick the right corpus**

The first exam objective in this section is *"Identify needed source documents that provide necessary knowledge and quality for a given RAG application."* The rubric:

- **Authoritative** — official policy docs over forum posts; latest contract over expired ones.
- **Self-contained** — each chunk should make sense without external context. Stitch together fragmented sources before chunking, not after.
- **Up-to-date** — stale docs poison retrieval. Build the pipeline assuming re-ingestion is routine.
- **Coverage** — every question your users will ask must be answerable from at least one chunk. Gaps in the corpus become hallucinations at generation time.

**Right column — quality smells to fix at source**

- **Duplication.** Two near-identical PDFs split a query's signal across both — neither ranks high enough. De-duplicate by hash or by embedding similarity before indexing.
- **Mixed languages** in one chunk break multilingual embedding models more than they help.
- **Tables-as-images** in scanned PDFs lose all structure unless you OCR them (Ch 2).
- **Low-information pages** — TOCs, copyright pages, cover sheets — dilute the index. Drop them in cleaning (Ch 3).

The cheapest quality win is curation: ten clean docs beat a thousand noisy ones every time.
