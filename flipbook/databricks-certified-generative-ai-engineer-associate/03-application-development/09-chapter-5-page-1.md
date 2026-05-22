## Chapter 5 — Embedding model selection

### Page 5.1 — Context length vs chunk size

**Left column — match the chunker to the model**

The embedding model's **max sequence length** caps how big a chunk can be. Three rules:

- **Chunk ≤ context length.** A 512-token chunk needs a 512+ context model. Truncation silently drops content and tanks recall.
- **Don't over-buy context.** A 8192-context model on 256-token chunks wastes cost and dimensions on padding.
- **Reserve headroom for the query.** Query embedding shares the same model — keep queries short.

**Right column — dimension and cost**

- **Dimension** drives storage and search cost: 384, 768, 1024, 1536, 3072 are common. Smaller = faster vector search, less RAM, slightly less semantic resolution.
- **Multilingual?** Pick a multilingual model (e.g. `bge-m3`) — English-only embeddings on French docs collapse to noise.
- **Domain fit.** Generic embeddings are fine for general text; consider domain-tuned (legal, biomedical) when terminology is dense.

Sample question: *chunked to 512 tokens, optimize for cost and latency over quality* → pick **context length 512** (no waste), **smallest size (~0.13 GB)**, **smallest dim (384)**. The smallest viable model wins when quality isn't the constraint.
