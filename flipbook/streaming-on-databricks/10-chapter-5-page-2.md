## Chapter 5 — When to drop down

### Page 5.2 — Modern ingestion path

**Left column — the recommended flow**

```
  Lakeflow Connect      (managed connectors, Zerobus direct-write API)
        │
        ▼
  Lakeflow Declarative Pipelines     (transforms)
        │
        ▼
  Lakeflow Jobs         (orchestration; formerly Workflows)
```

This is the current recommended path for new projects.

**Right column — when not to use this**

Hand-rolled Structured Streaming for ingestion is now the *"I have a specific reason"* path, not the default.

Reasons that still hold up:

- A source Lakeflow Connect doesn't cover (Connect's managed-DB CDC is currently SQL Server / MySQL / Postgres; managed SaaS list is finite).
- Custom backpressure or rate-limit logic at ingest time.
- You're embedding ingest inside a non-pipeline app (microservice, edge process).
- You want Structured Streaming RTM with non-default checkpoint intervals (which Lakeflow currently doesn't surface).
