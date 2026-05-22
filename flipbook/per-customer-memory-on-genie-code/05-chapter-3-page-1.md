## Chapter 3 — How you give it customer memory

### Page 3.1 — UC Volumes: the per-customer store

**Left column — why Volumes**

A Unity Catalog Volume is a UC-governed object that holds unstructured files alongside tables in the same catalog/schema. For consultancy work, this is the natural per-customer store:

- meeting transcripts (`.txt`, `.md`)
- handover notes (`.md`, `.docx`)
- recorded decisions (`.md`)
- source PDFs (specs, contracts, architecture diagrams)
- presentations (`.pptx`)

Recommended layout — one schema and one volume per customer:

```
main.customer_acme.knowledge/
  transcripts/2026-05-08-onboarding.md
  notes/sla-discussion.md
  decisions/ingestion-cadence.md
  source/architecture-v2.pdf
```

Access control flows through UC: grant `READ VOLUME` to just the people working on that customer. The same ACL is honored everywhere downstream — Knowledge Assistant, Vector Search, MCP servers — because Genie Code *"is built directly on Unity Catalog. This integration ensures that the agent follows the same security and governance rules as the rest of the Databricks platform."*

**Right column — what Volumes don't do on their own**

A Volume is a file store, not memory. Dropping files into `customer_acme.knowledge/` does not make Genie Code recall them. To make the contents retrievable you need one of:

1. **Knowledge Assistant** (Agent Bricks) over the volume — page 3.2.
2. **A custom Vector Search index** built from the volume, exposed as a tool.
3. **A UC Function** that reads specific files and returns text.

A few ingestion-side constraints worth knowing up front (from Knowledge Assistant's rules, not Volumes themselves):

- Supported types: `txt`, `pdf`, `md`, `ppt/pptx`, `doc/docx`.
- Files larger than 50 MB are *"automatically skipped during ingestion."*
- Files whose names start with `_` or `.` are *"automatically skipped."*
- English only — the only supported embedding model is `databricks-gte-large-en`.
