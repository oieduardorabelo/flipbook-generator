## Chapter 2 — Structured Streaming: the engine

### Page 2.1 — Mental model

**Left column — the model**

A Spark API for treating an unbounded stream of records as a table that keeps growing. You write a query against it; Spark keeps the result up to date.

This is the foundation. Every streaming workload on Databricks ultimately runs through it.

**Right column — concepts that matter**

- **Unbounded DataFrame** — same API as batch; Spark handles the "keep going forever" part.
- **Triggers** — decide *when* a batch of new data is processed.
- **Checkpoints** — exactly-once semantics + crash recovery; state for joins, aggregations, dedupe lives here.
- **Watermarks** — how long to wait for late events before emitting and releasing state.
