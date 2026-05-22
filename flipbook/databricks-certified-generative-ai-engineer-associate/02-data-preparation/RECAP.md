# Section 2 — Data Preparation: Exam-Day Recap

## What this section tests

Right Python package per format; stripping boilerplate; chunking levers (size/overlap) + strategies; landing chunks in Delta Lake under Unity Catalog for Vector Search sync; retrieval metrics; when hybrid, HyDE, parent-doc, re-ranking help. Mosaic AI Vector Search, CDF, Delta Sync indexes, `databricks_reranker` are Databricks-specific and exam-relevant.

## Source corpus quality

- **Authoritative** > forum posts. **Self-contained** chunks. **Up-to-date**. **Coverage** — gaps become hallucinations.
- Smells: duplication, mixed languages in one chunk, tables-as-images (need OCR), low-info pages (TOC, copyright, cover).
- De-dup by hash or embedding similarity *before* indexing.

## Extraction: format → package

| Source format | Primary package |
|---|---|
| PDF (text-native) | `pypdf` or `pymupdf` (fitz) |
| PDF (scanned / image-only) | `pytesseract` + `pdf2image` |
| HTML / web pages | `beautifulsoup4` (`bs4`) or `lxml` |
| Microsoft Word `.docx` | `python-docx` |
| PowerPoint `.pptx` | `python-pptx` |
| Excel `.xlsx` | `openpyxl` or `pandas` |
| Scanned image (`.jpg/.png/.tiff`) | `pytesseract` |
| Markdown | `markdown` (or split directly) |
| Multi-format / mixed corpus | `unstructured` |

- Text-native PDFs: `pypdf` lightweight; **PyMuPDF** faster, better layout. Scanned `.jpeg` → `pytesseract` (classic exam phrasing). HTML → BeautifulSoup pulls `<article>`/`<main>`, drops nav/ads/scripts. Mixed → `unstructured.partition.auto` detects + routes (heavier).
- Wrong package = empty strings (PDF without OCR) or HTML noise in chunks.

### `unstructured.partition_pdf` strategies

| Strategy | Use |
|---|---|
| `fast` | `pdfminer`; cheapest; **fails silently on scanned PDFs** |
| `hi_res` | `detectron2` layout; titles/tables/columns; pair with `infer_table_structure=True` |
| `ocr_only` | Tesseract every page; scanned multi-column where `hi_res` mis-orders |
| `auto` | `fast` if extractable, else `ocr_only` |

- OCR is **10–100× slower** than text extraction; recognition errors propagate; Tesseract loses table structure (use `hi_res` + `infer_table_structure=True`, or Azure Document Intelligence / AWS Textract).

## Cleaning (do it BEFORE chunking)

- Strip: page headers/footers, page numbers, nav/sidebars/breadcrumbs, cookie banners/ads, repeated legal disclaimers, TOCs/indexes/bibliographies.
- HTML: `for tag in soup(["nav","footer","script","style","aside"]): tag.decompose()`.
- PDFs: any line on **>70% of pages = boilerplate**. Compute n-gram frequencies, drop top tail.
- Normalize whitespace, hyphenation, ligatures (`\xad`, `\xa0`, `rn`→`m`).
- Cleaning *after* chunking bakes boilerplate into every embedding permanently.

## Chunking — the central exam topic

**Why chunk:** embedding context limit (`bge-large-en-v1.5`=512 tok, `text-embedding-3-large`=8192; **anything past limit silently dropped**), retrieval granularity, LLM context window.

### The two levers

- **Chunk size ↑** → fewer chunks, more context per hit, less precision (drift toward "average topic").
- **Chunk overlap ↓** → fewer redundant boundary chunks; less cross-boundary context.
- Typical overlap: **10–20%** of chunk size.
- **Exam math (the "150M → 100M" question):** to shrink index count, **increase chunk size AND/OR decrease overlap**. Both reduce count.
- Size `chunk_size` **in tokens of your embedding model**, not chars. Target **60–80%** of model max for headroom.

### Strategies

| Strategy | Use when |
|---|---|
| Fixed-size (char/token) | Prototyping; uniform corpus; baseline |
| Recursive character | Default for prose / mixed docs |
| Semantic (sentence-embedding split) | Long-form narratives; topic shifts matter; expensive |
| Document-structure-aware (Markdown/HTML/code) | Reliable headers/sections/functions |
| Parent-document (small embed, big return) | LLM needs more context than retrieval needs |
| Sentence-window | Q&A on dense factual docs |

- `RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=150, separators=["\n\n","\n",". "," ",""])` — tries paragraph → line → sentence → word → char.
- **Parent-document:** embed small (200–400 tok), return parent (1000–2000 tok); each child has `parent_id`; JOIN at query.
- **Hard rule:** chunk size ≤ embedding model max sequence length. Code → split on functions; Markdown → headers; chat → turns.

## Delta Lake + Unity Catalog write sequence

**Order matters:**
1. **Catalog** — `CREATE CATALOG IF NOT EXISTS rag_catalog;`
2. **Schema** — `CREATE SCHEMA IF NOT EXISTS rag_catalog.docs;`
3. **Table** — with **PRIMARY KEY** + `delta.enableChangeDataFeed = true`
4. **Append/MERGE** chunk rows into the table
5. **Delta Sync Index** pointing at the table

### Hard requirements

- **Primary key** required to create a Delta Sync index (stable, unique chunk id).
- **`delta.enableChangeDataFeed = true`** required for standard endpoints to incrementally sync.
- **Reserved column name `_id`** — rename before indexing if your data has it.
- Use `MERGE INTO ... ON t.chunk_id = s.chunk_id` for re-ingestion to avoid duplicate vectors.
- `option("mergeSchema","true")` tolerates evolving columns on append.

### Pipeline modes (`create_delta_sync_index`)

| Mode | Behavior |
|---|---|
| `TRIGGERED` | On-demand sync; cheaper; for batch updates. **Storage-optimized endpoints support TRIGGERED only.** |
| `CONTINUOUS` | Streams CDF changes; lower lag, higher cost |

- Self-managed embeddings → pre-compute, write as `array<float>`, pass `embedding_vector_column` instead of `embedding_source_column`.

## Retrieval evaluation metrics

| Metric | Measures | Optimize for |
|---|---|---|
| **Precision@k** | Of top-k retrieved, fraction relevant | Entity resolution, dedup, support article lookup (false matches worst) — `precision@3` or `@10` |
| **Recall@k** | Of all relevant, fraction in top-k | RAG agents, compliance, clinical (missing info worst) — `recall@10` or `@50` |
| **MRR** | `1 / rank_of_first_relevant`, averaged | Reward getting one right answer to top fast |
| **NDCG@k** | Graded relevance, log-discounted by position | Tiebreaker when precision/recall disagree (e.g., `NDCG@5`) |

- Smaller chunks win **precision@1**; larger chunks win **recall@5**. NDCG@5 is the tiebreaker.

### Tools

- **MLflow `evaluate` (2.8+)** — `model_type="retriever"`, gets `precision_at_k`, `recall_at_k`, `ndcg_at_k` (2.9+); needs labeled `ground_truth_doc_ids`; `evaluator_config={"retriever_k":5}`.
- **RAGAS** (LLM-judge, no labels): `context_precision`, `context_recall`, `context_relevancy`.
- **Databricks built-in retrieval-quality eval (2025)** — auto-generates queries, runs **ANN + hybrid + full-text, each with/without reranker** for A/B compare. ~50 labeled queries beats vibes-tuning.

## Advanced retrieval

### Hybrid search (vectors + keywords)

- Dense embeddings miss exact tokens (e.g., `"E-2042"`); BM25 misses paraphrase. Hybrid fuses both.
- Mosaic AI Vector Search: `query_type="hybrid"` (vs `"ann"` or `"FULL_TEXT"`).
- **Doubles resource consumption**; recall lift in keyword-dependent apps (codes/IDs/jargon).
- `num_results` 10–100; **10× more results ≈ 2× latency, 3× lower QPS capacity**.

### Query-side techniques

| Technique | What it does | Cost |
|---|---|---|
| **HyDE** | LLM drafts a hypothetical answer → embed *that* → retrieve | +25–60% latency (extra LLM call); risk if LLM hallucinates wrong topic |
| **Multi-vector per chunk** | Store multiple embeddings per chunk (text + summary + key questions) | More index storage |
| **Parent-document** | Embed small for precision, return parent for context | Two-column / JOIN at query time |
| **Query expansion / rewriting** | Paraphrase to 3–5 variants, union results | Helps recall on ambiguous queries |
| **Metadata filtering** | Filter tenant/lang/doc-type/date pre-scoring | Databricks' "biggest lever for retrieval quality" — reduces search space 90%+ |

- Common production stack: **hybrid + metadata filter + parent-document**.

## Re-ranking

### Why two stages

- **First stage (ANN/hybrid):** fast/shallow; dot product across millions; returns ~100 candidates.
- **Reranker (cross-encoder):** slow/deep; reads `(query, chunk)` jointly; transformer pass; returns top 5–20.
- Cross-encoders **100–1000× slower** than embedding lookup → only on top 50–100.
- Pipeline: query rewrite/HyDE → ANN/hybrid → metadata filter → **reranker** → LLM.

### Three options

| Option | Notes |
|---|---|
| **Cross-encoder OSS** (`cross-encoder/ms-marco-MiniLM-L-6-v2`, BGE reranker) | ~50–100 ms/50 docs (TinyBERT); free; you manage Model Serving |
| **Hosted APIs** (Cohere Rerank, Voyage Rerank) | Strong quality; per-call cost; no infra |
| **`databricks_reranker`** (Public Preview, 2025) | One parameter; no endpoint to manage |

### `databricks_reranker` specifics (exam!)

- **~15-point recall@10 lift** (74→89% enterprise benchmarks); **~1.5s for 50 results**.
- **Order of `columns_to_rerank` matters** — earlier weighs more.
- **Truncates at first 2000 chars** — put informative content first.
- Best for RAG agents (LLM latency dominates); sub-100ms search bars → deploy own cross-encoder.

## Common traps & gotchas

- `pypdf` on a **scanned** PDF → empty strings. Use `pytesseract`/`pdf2image` or `unstructured` `ocr_only`/`hi_res`.
- Cleaning *after* chunking → boilerplate permanently embedded.
- "Reduce vector count" → **only** chunk size↑ and overlap↓ reduce count; changing embedding model or k does not.
- Chunk size > embedding max → silently truncated.
- Missing `delta.enableChangeDataFeed = true` → Delta Sync won't incrementally sync.
- Missing **PRIMARY KEY** → cannot create Delta Sync index.
- Column `_id` is reserved — rename before indexing.
- Storage-optimized endpoints are **TRIGGERED-only**.
- Self-managed embeddings → use `embedding_vector_column`, not `embedding_source_column`.
- `databricks_reranker`: **2000-char truncation**; **column order matters** (earlier weighs more).
- Hybrid doubles resources — only flip when eval shows keyword-sensitive queries underperform.
- HyDE adds an LLM call per query — only after ANN/hybrid plateau.
- RAG/compliance = optimize recall; entity resolution/dedup = precision; NDCG breaks ties.

## Last-minute reminders

- Format → package mapping is a free point.
- Reduce-vector-count answer = **size up, overlap down**.
- Write sequence: **catalog → schema → table (PK + CDF) → write rows → Delta Sync index**.
- `bge-large-en-v1.5` = **512 tokens** max; target 60–80%.
- `databricks_reranker`: **~1.5s/50 docs, ~15pt recall@10 lift, 2000-char truncation, column order matters.**
- Metadata filter = biggest retrieval lever per Databricks (90%+ search-space reduction).
- Built-in Vector Search eval runs ANN + hybrid + full-text, each ± reranker.
