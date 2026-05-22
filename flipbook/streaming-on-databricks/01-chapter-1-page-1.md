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
