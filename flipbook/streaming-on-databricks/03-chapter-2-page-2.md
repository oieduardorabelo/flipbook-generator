## Chapter 2 — Structured Streaming: the engine

### Page 2.2 — Trigger types

**Left column — the standard set**

- **Default (unspecified)** — 3–5 second latency; runs continuously as new data arrives. Equivalent to `processingTime='0 ms'`.
- **Processing time** — `.trigger(processingTime='10 seconds')`. Caps how often you check for new data.
- **`AvailableNow`** — `.trigger(availableNow=True)`. Process the backlog once and stop. Replaces deprecated `Trigger.Once` (DBR 11.3 LTS+).
- **Continuous** — `.trigger(continuous='1 second')`. **Not supported on Databricks** (experimental in Spark OSS only). Use Real-Time Mode instead.

**Right column — Real-Time Mode (RTM)**

The low-latency trigger. **Public Preview Aug 2025; GA on Databricks** (DBR 16.4 LTS+, classic compute, dedicated or standard access mode — standard is Python-only). Stateless RTM also shipped in Apache Spark 4.1 OSS; full GA features are Databricks-only for now.

- **API:** `.trigger(realTime='5 minutes')` — argument is the *checkpoint interval*, not the latency target.
- **Latency (per docs):** end-to-end **as low as 5 ms**. Customer-reported production numbers from the GA blog: P99 ~100 ms (Coinbase), P50 ~50 ms (MakeMyTrip).
- **Why it works:** continuous data flow, pipeline scheduling (concurrent stages), streaming shuffle.
- **Compute caveat:** **not supported on serverless**, not supported inside Lakeflow Declarative Pipelines. On serverless only `AvailableNow` (and deprecated `Once`) are supported.
