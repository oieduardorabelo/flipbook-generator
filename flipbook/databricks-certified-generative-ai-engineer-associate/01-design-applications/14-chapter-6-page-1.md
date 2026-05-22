## Chapter 6 — Agent Bricks decision guide

### Page 6.1 — Knowledge Assistant

**Left column — what it is, verbatim**

From the docs: *"Use Knowledge Assistant to create a chatbot that can answer questions about your documents and provide high-quality responses with citations."*

It is a **fully managed Q&A chatbot over your documents**. The platform notes call it *"a good place to start before diving into more bespoke agents."* It uses an *"Instructed Retriever approach to address limitations of the traditional retrieval-augmented generation (RAG) approach"* and supports quality lifts via *"natural language feedback from subject matter experts."*

Use cases the docs name:
- *"Answer user questions based on product documentation"*
- *"Answer employee questions related to HR policies"*
- *"Answer customer inquiries based on support knowledge bases"*

**Right column — inputs, outputs, limits**

Inputs (one of three):
- Files in a Unity Catalog **volume** — txt, pdf, md, ppt/pptx, doc/docx.
- A **table** with file-content columns and metadata structs.
- A **Vector Search index** built with `databricks-gte-large-en`.

Outputs: *"Agent will answer with citations."*

Hard limits to remember:
- *"Only English is supported."*
- *"Files larger than 50 MB are automatically skipped during ingestion."*
- Files starting with `_` or `.` are excluded.
- Up to **10 knowledge sources** per assistant.
- *"AI Guardrails and rate limits must be disabled"* on the embedding model endpoint.

**Pick Knowledge Assistant when:** single-domain Q&A over docs, English, fast time-to-value, citations required, no orchestration across other systems.
