# Streaming on Databricks: Lakeflow Spark Declarative Pipelines and Structured Streaming

A flipbook of notes from working through both. The short version: they're not alternatives. One is built on top of the other, and most of my early confusion came from material that framed them as a choice.

Structure: **6 chapters, 11 pages**. Each page is designed for a two-column slide layout.

> *A note on naming.* The official docs name is **Lakeflow Spark Declarative Pipelines (SDP)**. Most marketing material and DAIS 2025 talks shorten it to **Lakeflow Declarative Pipelines** — that's the form I'll use throughout for readability.

---

## Chapter 1 — Two layers, not two products

### Page 1.1

**Left column — the framing**

Most comparisons frame this as **Delta Live Tables vs Structured Streaming**. That framing is wrong, and it cost me a lot of time.

- **Structured Streaming** is the streaming engine in Apache Spark. Low-level API. You write the query. You manage the lifecycle.
- **Lakeflow Declarative Pipelines** is a higher-level framework Databricks built on the same Spark + Structured Streaming primitives. You declare the tables you want; the framework runs the queries, manages dependencies, retries, and state.

The real question is *which level of abstraction do I want*, not *which engine do I pick*.

**Right column — naming note**

What older blog posts call **Delta Live Tables (DLT)** was renamed to **Lakeflow (Spark) Declarative Pipelines** at the Data + AI Summit 2025.

It's now the transformation layer of the broader **Lakeflow** platform:

- **Lakeflow Connect** — ingestion (managed connectors + Zerobus direct-write API)
- **Lakeflow Declarative Pipelines** — transforms
- **Lakeflow Jobs** — orchestration (formerly Workflows)
- **Lakeflow Designer** *(Public Preview)* — no-code visual builder on top of Declarative Pipelines

The core engine was open-sourced into Apache Spark 4.1 (as Spark Declarative Pipelines / SPIP-51727).

---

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

---

### Page 2.2 — Trigger types

**Left column — the standard set**

- **Default (unspecified)** — 3–5 second latency; runs continuously as new data arrives. Equivalent to `processingTime='0 ms'`.
- **Processing time** — `.trigger(processingTime='10 seconds')`. Caps how often you check for new data.
- **`AvailableNow`** — `.trigger(availableNow=True)`. Process the backlog once and stop. Replaces deprecated `Trigger.Once` (DBR 11.3 LTS+).
- **Continuous** — `.trigger(continuous='1 second')`. **Not supported on Databricks** (experimental in Spark OSS only). Use Real-Time Mode instead.

**Right column — Real-Time Mode (RTM)**

The low-latency trigger. **Public Preview Aug 2025; GA on Databricks** (DBR 16.4 LTS+, classic compute, dedicated access mode). Stateless RTM also shipped in Apache Spark 4.1 OSS; full GA features are Databricks-only for now.

- **API:** `.trigger(realTime='5 minutes')` — argument is the *checkpoint interval*, not the latency target.
- **Latency (per docs):** end-to-end **under 1 second at the tail, ~300 ms in common cases**. Stateless best case dips into single-digit ms.
- **Why it works:** continuous data flow, pipeline scheduling (concurrent stages), streaming shuffle.
- **Compute caveat:** **not supported on serverless**, not supported inside Lakeflow Declarative Pipelines. On serverless only `AvailableNow` (and deprecated `Once`) are supported.

---

## Chapter 2 — Structured Streaming: the engine

### Page 2.3 — What the code looks like

**Left column — the example**

```python
(spark.readStream.format("kafka")...
  .withWatermark("event_time", "10 minutes")
  .groupBy(window("event_time", "1 minute"),
           "user_id").count()
  .writeStream.format("delta")
  .option("checkpointLocation", "/chk/...")
  .trigger(processingTime="5 seconds")
  .toTable("events_per_minute"))
```

Every line is yours. That's the point — and also the cost.

**Right column — line by line**

- `readStream` — streaming counterpart to `read`; same DataFrame API after.
- `withWatermark` — late-event slack.
- `groupBy(window(...))` — stateful tumbling-window aggregation.
- `option("checkpointLocation", ...)` — non-optional in production; state + offsets live here.
- `trigger(processingTime="5 seconds")` — micro-batch cadence; swap for `.trigger(realTime=...)` for sub-second.
- `toTable(...)` — write to a managed Delta table.

---

## Chapter 3 — Lakeflow Declarative Pipelines: the framework

### Page 3.1 — What it is and what it handles

**Left column — what it is**

Lakeflow Declarative Pipelines is what you get when Databricks writes the Spark / Structured Streaming code for you and adds governance, lineage, and data quality on top.

You declare *what* the table is, not *how* to keep it updated. Streaming flows use Structured Streaming under the hood (Append/Update/Complete output modes); materialized views run as incrementally refreshed batch flows.

**Compute.** Pipelines run on either **serverless** (Databricks-managed) or **classic** (your cluster config). Older slides sometimes call this "BYOC"; the docs call it serverless vs classic.

**Right column — what the framework handles**

- Builds the DAG between tables and runs in dependency order.
- Picks streaming, incremental, or batch refresh per table.
- Manages **checkpoints** and exactly-once semantics — no `checkpointLocation` in your code.
- Runs **expectations** and tracks data-quality metrics in the event log.
- **`AUTO CDC`** for SCD upserts. (Formerly `APPLY CHANGES INTO`; still supported, but `AUTO CDC` is the canonical recommended API.)
- **Triggered or continuous pipeline mode**, configurable per pipeline (`pipelines.trigger.interval` or scheduled).

What "incremental" means here: streaming tables (Structured Streaming under the hood) and materialized views. Delta CDF is one source you can read — not the mechanism.

You still own: watermarks, partitioning, sink / output mode choices.

---

### Page 3.2 — Basic code example

**Left column — declare the tables**

```python
from pyspark import pipelines as dp

@dp.table
def bronze_events():
    return spark.readStream.format("kafka")...

@dp.materialized_view
def silver_users():
    return spark.read.table("bronze_events")...
```

In legacy DLT, `@dlt.table` did double duty for both streaming tables and materialized views. The renamed API splits them: `@dp.table` for streaming tables, `@dp.materialized_view` for materialized views. Older `import dlt` / `@dlt.table` code still works — backwards compatibility was preserved through the rename.

**Right column — vs Page 2.3**

What you don't write:

- No `readStream` vs `read` decision tree — the decorator says it.
- No `option("checkpointLocation", ...)`.
- No explicit `trigger(...)` call.
- No `writeStream...toTable(...)` boilerplate.

The decorator (`@dp.table` for streaming, `@dp.materialized_view` for incrementally refreshed) tells the framework what kind of table this is. Everything else is generated.

---

### Page 3.3 — Expectations and quality

**Left column — inline expectations**

```python
@dp.table
@dp.expect("valid_email", "email IS NOT NULL")
def silver_users():
    return spark.read.table("bronze_events")...
```

Expectations attach data-quality predicates directly to the table definition. Metrics flow to the pipeline event log and the pipeline UI.

**Right column — failure modes (decorator names)**

- **`@dp.expect`** — *warn*: failing rows are kept; the violation is logged and counted.
- **`@dp.expect_or_drop`** — failing rows are dropped from the output.
- **`@dp.expect_or_fail`** — pipeline halts on any violation. Use sparingly.
- **`@dp.expect_all` / `_or_drop` / `_or_fail`** — multi-rule variants that accept a dict of `{name: predicate}`.

**Quarantine is not a built-in mode.** It's a pattern you build yourself: a second table that materializes the rows where the predicate is *false*, alongside the main table that drops or keeps them.

---

## Chapter 4 — How they relate

### Page 4.1 — The stack

**Left column — the diagram**

```
┌────────────────────────────────────┐
│  Lakeflow Declarative Pipelines    │
│  streaming tables, materialized    │
│  views, expectations, AUTO CDC     │
└────────────────────────────────────┘
       │  declares; framework
       │  generates and runs
       ▼
┌────────────────────────────────────┐
│  Spark + Structured Streaming      │
│  primitives                        │
│  DataFrames, triggers, checkpoints,│
│  watermarks, state stores          │
└────────────────────────────────────┘
              │  runs on
              ▼
┌────────────────────────────────────┐
│  Spark on serverless or classic    │
│  compute, Photon (always-on for    │
│  serverless / toggleable on        │
│  classic), Delta Lake              │
│  + Unity Catalog (required on      │
│  serverless; recommended on        │
│  classic; legacy Hive still works) │
└────────────────────────────────────┘
```

**Right column — what this means**

1. **Anything Structured Streaming can do, Lakeflow can usually express** — they share primitives. The reason to drop down is when you need control the higher layer doesn't expose.

2. **Shared primitives.** Triggers, watermarks, checkpoints, exactly-once — same concepts. Lakeflow manages checkpoints and exactly-once *for* you; you still declare watermarks and choose triggered vs continuous mode.

3. **Compute matters.** Real-Time Mode (the Structured Streaming trigger) requires **classic + dedicated access mode** — it's not supported on serverless and not supported inside Lakeflow Declarative Pipelines. Photon doesn't accelerate stateful streaming operators.

---

## Chapter 5 — When to drop down

### Page 5.1 — Default to Lakeflow; drop down for these

**Left column — the rule**

> **Default to Lakeflow Declarative Pipelines.**

For most data-engineering work — Bronze/Silver/Gold ETL, CDC ingestion, dashboards backed by streaming tables, data-quality enforcement at scale — Lakeflow saves a meaningful amount of code and operational ownership.

**Right column — drop down to raw Structured Streaming when:**

- You need a **stateful pattern Lakeflow doesn't express declaratively** beyond what `transformWithState` / StatefulProcessor v2 covers (custom state schemas, custom timers tightly coupled to your domain).
- You need **Structured Streaming Real-Time Mode** with custom checkpoint intervals — RTM isn't supported on Lakeflow SDP compute.
- You want a **sink type Lakeflow doesn't manage** in a way the `@dp.foreach_batch_sink()` decorator can't satisfy.
- You're embedding **streaming inside an application** rather than building a managed pipeline (an alerting service that owns its own checkpoint).

> Note: `foreachBatch` *is* available inside Lakeflow via `@dp.foreach_batch_sink()`, so it's not on its own a reason to drop down. Same for arbitrary stateful processing — `transformWithState` / StatefulProcessor v2 is supported in SDP.

---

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

---

## Chapter 6 — Summary

### Page 6.1 — Five takeaways

**Left column**

1. **It's a stack, not a choice.** Lakeflow Declarative Pipelines is a higher-level abstraction over Spark + Structured Streaming. Pick the level.

2. **Lakeflow ≠ DLT-only.** The Lakeflow platform = Connect + Declarative Pipelines + Jobs + Designer (Public Preview). The "DLT" name still appears in classic SKUs, the `@dlt` Python namespace, and event-log schemas, but the product surface is Lakeflow.

3. **Latency is no longer a reason to skip declarative pipelines** for *most* workloads — but RTM specifically is a Structured Streaming feature on classic compute (GA, ~300 ms common, sub-1s tail per the docs). Inside SDP you get triggered or continuous pipeline mode; SDP compute can't run RTM.

**Right column**

4. **"Incremental" has a specific meaning:** streaming tables and `AUTO CDC` (formerly `APPLY CHANGES INTO`, still supported). Change Data Feed is one source you can read from, not the mechanism.

5. **The starting question is the abstraction level, not the engine.** If you don't need to write the streaming query yourself, use Lakeflow. If you do, use Structured Streaming.

---

### References

Content I leaned on while putting this together.

- [Configure Structured Streaming triggers — Databricks docs](https://docs.databricks.com/aws/en/structured-streaming/triggers)
- [Real-time mode in Structured Streaming — Databricks docs](https://docs.databricks.com/aws/en/structured-streaming/real-time)
- [Real-time mode setup — Databricks docs](https://docs.databricks.com/aws/en/structured-streaming/real-time/setup)
- [Lakeflow SDP concepts — Databricks docs](https://docs.databricks.com/aws/en/ldp/concepts)
- [Lakeflow SDP overview — Databricks docs](https://docs.databricks.com/aws/en/ldp/)
- [What happened to Delta Live Tables (DLT)? — Databricks docs](https://docs.databricks.com/aws/en/ldp/where-is-dlt)
- [Develop pipeline code with Python — Databricks docs](https://docs.databricks.com/aws/en/ldp/developer/python-dev)
- [Expectations Python reference — Databricks docs](https://docs.databricks.com/aws/en/ldp/developer/ldp-python-ref-expectations)
- [AUTO CDC APIs — Databricks docs](https://docs.databricks.com/aws/en/ldp/cdc)
- [`@dp.foreach_batch_sink()` in pipelines — Databricks docs](https://docs.databricks.com/aws/en/ldp/for-each-batch)
- [Pipeline mode (triggered vs continuous) — Databricks docs](https://docs.databricks.com/aws/en/ldp/pipeline-mode)
- [Configure serverless pipeline — Databricks docs](https://docs.databricks.com/aws/en/ldp/serverless)
- [Photon — Databricks docs](https://docs.databricks.com/aws/en/compute/photon)
- [Zerobus overview — Databricks docs](https://docs.databricks.com/aws/en/ingestion/zerobus-overview)
- [Lakeflow Jobs — Databricks docs](https://docs.databricks.com/aws/en/jobs/)
- [Announcing GA of Real-Time Mode — Databricks Blog](https://www.databricks.com/blog/announcing-general-availability-real-time-mode-apache-spark-structured-streaming-databricks)
- [Announcing Public Preview of Lakeflow Designer — Databricks Blog](https://www.databricks.com/blog/announcing-public-preview-lakeflow-designer)
