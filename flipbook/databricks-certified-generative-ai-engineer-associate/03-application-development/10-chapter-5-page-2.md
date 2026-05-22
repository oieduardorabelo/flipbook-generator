### Page 5.2 — Chunking strategy follows the eval

**Left column — chunking as a tunable**

Chunk size is not a constant — it's a hyperparameter chosen against retrieval eval:

- **Fixed-size.** N tokens with overlap (e.g. 512 tokens, 64 overlap). Simple, fast.
- **Recursive character.** Split on `\n\n` → `\n` → ` ` until under N. Preserves paragraph boundaries.
- **Semantic.** Split where adjacent sentence embeddings diverge above a threshold.
- **Document-structure aware.** Use Markdown headers, HTML tags, or PDF layout to split.

Smaller chunks → higher precision, lower recall (might miss broader context). Larger chunks → higher recall, more noise injected into the prompt.

**Right column — pick by what you measure**

Run the same eval set across chunk-size variants and read:

- **Context precision** — fraction of retrieved chunks actually relevant.
- **Context recall** — fraction of relevant facts present in retrieved chunks.
- **End-to-end answer correctness** — what users actually feel.

Then pick the chunk size that maximizes correctness, **constrained by the embedding model's context length**. The exam framing — *"select chunking strategy based on model & retrieval evaluation"* — is literally this loop.
