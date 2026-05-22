## Chapter 3 — How you give it customer memory (continued)

### Page 3.2 — Knowledge Assistant + Vector Search

**Left column — Knowledge Assistant**

Knowledge Assistant is the Agent Bricks template that turns a folder of docs into a Q&A endpoint. From the docs: *"Use Knowledge Assistant to create a chatbot that can answer questions about your documents and provide high-quality responses with citations."*

It uses an *"Instructed Retriever approach to address limitations of the traditional retrieval-augmented generation (RAG) approach and deliver the highest quality answers based on the documentation you provide"* — meaning the retrieval step is iterated, not a single cosine similarity pass.

The per-customer pattern: one Knowledge Assistant per customer Volume. Each gets its own serving endpoint. UC governance is enforced on both the input docs and the endpoint itself.

**Right column — Vector Search underneath**

Knowledge Assistant builds and maintains a Vector Search index over the Volume. You can also build one yourself for finer control. The sensible split:

- One **Vector Search endpoint** (compute) — shared across customers.
- One **Vector Search index** per customer — scoped to that customer's Volume.
- Embedding model: `databricks-gte-large-en` (the only one Knowledge Assistant supports; custom indexes give you more choice).

This is the layer Genie Code actually queries at runtime. Knowledge Assistant exposes a serving endpoint; you wrap that endpoint as an MCP tool (Chapter 4) and Genie Code's Agent mode calls it on demand. Net result: when you ask *"what did we agree with Acme about the SLA?"*, Genie Code routes to Acme's endpoint, retrieves chunks with citations, and grounds its answer in them — not in its training corpus, and not in another customer's notes.
