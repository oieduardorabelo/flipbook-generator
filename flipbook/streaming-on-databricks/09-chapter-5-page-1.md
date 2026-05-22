## Chapter 5 — When to drop down

### Page 5.1 — Default to Lakeflow; drop down for these

**Left column — the rule**

> **Default to Lakeflow Declarative Pipelines.**

For most data-engineering work — Bronze/Silver/Gold ETL, CDC ingestion, dashboards backed by streaming tables, data-quality enforcement at scale — Lakeflow saves a meaningful amount of code and operational ownership.

**Right column — drop down to raw Structured Streaming when:**

- You need a **stateful pattern Lakeflow doesn't express declaratively** beyond what `transformWithState` (with a custom `StatefulProcessor`) covers — custom state schemas, custom timers tightly coupled to your domain.
- You need **Structured Streaming Real-Time Mode** with custom checkpoint intervals — RTM isn't supported on Lakeflow SDP compute.
- You want a **sink type Lakeflow doesn't manage** in a way the `@dp.foreach_batch_sink()` decorator can't satisfy.
- You're embedding **streaming inside an application** rather than building a managed pipeline (an alerting service that owns its own checkpoint).

> Note: `foreachBatch` *is* available inside Lakeflow via `@dp.foreach_batch_sink()`, so it's not on its own a reason to drop down. Same for arbitrary stateful processing — `transformWithState` is supported inside SDP (DBR 16.2+; DBR 17.3 LTS+ if combining with Real-Time Mode; RocksDB state store required).
