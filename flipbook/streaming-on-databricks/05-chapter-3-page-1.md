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
