## Chapter 3 — Selecting the model task

### Page 3.3 — Picking the model for the task

**Left column — what to match**

The exam's "select an LLM" questions reduce to four attributes:

- **Task category.** Generation/chat? Embedding? Reranker? Don't pick a chat model for embeddings.
- **Context length.** Must hold *system prompt + chunks + conversation history + answer*. Embedding-model context length is bounded by the chunk size, not the whole document.
- **Cost & latency.** Bigger model = slower + costlier. Sample question 4 is explicit: *"cost and latency are more important than quality"* → pick the **smallest context length and smallest model that still fits the chunks**.
- **Hosting fit.** Pay-per-token Foundation Model APIs for spiky load; provisioned throughput for steady high QPS; external models via AI Gateway when the model lives off-platform.

**Right column — embedding model selection**

Heuristics for the "context length 512 vs 32k" style question:

- Chunks are 512 tokens? Pick a 512-context embedding model. Larger context costs memory and dim count without helping.
- Higher embedding dimension (e.g., 4096 vs. 384) = better recall, more storage, slower ANN. Only worth it when quality dominates.
- For Knowledge Assistant specifically: the docs require the `databricks-gte-large-en` embedding model, with *"AI Guardrails and rate limits must be disabled"* on its endpoint.
- Consider a reranker as a second stage instead of a bigger embedder — cheaper quality lift.

The take-home: model selection follows the I/O contract from Ch. 1. Latency budget tight? Smaller embedder + reranker beats one fat model.
