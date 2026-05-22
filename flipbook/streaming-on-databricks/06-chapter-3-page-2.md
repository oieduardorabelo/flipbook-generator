## Chapter 3 — Lakeflow Declarative Pipelines: the framework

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
