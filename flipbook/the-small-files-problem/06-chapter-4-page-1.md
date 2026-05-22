## Chapter 4 — Layout: prevention is cheaper than compaction

### Page 4.1 — Liquid Clustering — the new default

**Left column — what it does**

GA on Delta from DBR 15.2+; Public Preview on managed Iceberg from DBR 16.4 LTS+.

Liquid clustering replaces both partitioning and `ZORDER`: *"Liquid clustering is a data layout optimization technique that replaces table partitioning and `ZORDER`."* And: *"Clustering is not compatible with partitioning or `ZORDER`."*

Why it matters for small files: clustering keys are maintained **incrementally** by `OPTIMIZE` — small writes don't get amplified across partitions because there are no partitions to fan out across.

```sql
CREATE TABLE t (...) CLUSTER BY (event_date, user_id);

-- DBR 15.4 LTS+ on UC managed:
CREATE TABLE t (...) CLUSTER BY AUTO;
```

**Right column — Databricks' own guidance**

> *"Databricks recommends liquid clustering for all new Delta tables and managed Iceberg tables."*

Operational notes:

- `OPTIMIZE table_name` — incremental re-cluster of changed data only.
- `OPTIMIZE table_name FULL` — force a full re-cluster (rare; use after key changes).
- `CLUSTER BY AUTO` — *"allows Databricks to intelligently choose clustering keys"* from observed query patterns.

The combination with PO is the path of least resistance: declare clustering keys (or `AUTO`), let PO decide when to re-cluster.
