## Chapter 4 — Chain components and order

### Page 4.2 — Retrievers, parsers, and the bits in between

**Left column — retriever variants**

A "retriever" on the exam can mean four different things; pick the one matching the I/O:

- **Vector retriever.** Mosaic AI Vector Search index. Best for unstructured semantic similarity.
- **Hybrid retriever.** Vector + BM25/keyword. Better recall on rare terms (product SKUs, error codes) — sample question 6 turns hybrid + reranking on for an inventory search.
- **Structured lookup ("retriever" by analogy).** UC function or feature table keyed on an ID. Right answer when the user already gives you the key.
- **Web/MCP retriever.** Managed MCP servers expose external data. Used in Supervisor agents.

A reranker is a *separate* component placed *after* the retriever. It re-scores the top-k with a cross-encoder and trims to the top-n the LLM actually sees.

**Right column — parsers and pre-/post-processing**

The exam objective *"Code a chain using a pyfunc model with pre- and post-processing"* lives in Section 4, but the *design* call lives here. Typical wrappers:

- **Pre-processing.** Normalize the user query (strip PII via `ai_mask`, lowercase, expand acronyms). Inject metadata filters before retrieval.
- **Post-processing.** Parse JSON, validate against schema, attach citations, strip system tokens. If the LLM output drives a workflow, parse first then validate, never the reverse.
- **Guardrails.** Toxicity filter, output length cap, refusal rewriter. These belong *after* generation but *before* the parser if they can rewrite text.

Rule of thumb: each component should do one job and expose a typed boundary. That makes Section 4's "test individual components of an agent" objective trivial later.
