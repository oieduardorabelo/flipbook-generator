## Chapter 4 — Chunking: the central exam topic

### Page 4.1 — Why chunk at all

**Left column — the constraints that force chunking**

You chunk because three different limits collide:

- **Embedding model context length.** `bge-large-en-v1.5` truncates at 512 tokens; `text-embedding-3-large` at 8192. Anything past the limit is silently dropped.
- **Retrieval granularity.** A whole 50-page PDF as one vector is meaningless — every query "matches" it. Chunks let the retriever point at the *right paragraph*.
- **LLM context window.** You stuff *k* chunks into the prompt. If chunks are huge, you fit fewer; if tiny, you waste tokens on boilerplate context.

**Right column — the two levers: size and overlap**

These are *the* exam levers. The classic question — *"150M embeddings, vector DB caps at 100M, which TWO actions reduce count?"* — has the same answer every time:

- **Increase chunk size** → fewer chunks per document.
- **Decrease overlap** → less redundant chunk creation at boundaries.

Both shrink the index. Both also shift quality:

- Bigger chunks = more context per hit, but less precise; embeddings drift toward "average topic."
- Smaller chunks = sharper matches but more fragmented context for the LLM; needs higher *k*.
- Overlap (typically 10–20% of chunk size) preserves context across boundaries — at the cost of duplicate vectors.
