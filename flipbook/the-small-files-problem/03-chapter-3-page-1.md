## Chapter 3 — The compaction toolkit

### Page 3.1 — `OPTIMIZE`: manual bin-packing

**Left column — what it does**

```sql
OPTIMIZE my_table;
OPTIMIZE my_table WHERE date >= '2026-05-01';
```

From the docs: *"The `OPTIMIZE` command rewrites data files to improve data layout for tables."* It bin-packs small files into files closer to the table's target size — *"evenly-balanced data files with respect to their size on disk, but not necessarily number of tuples per file."*

Bin-packing is **idempotent**: *"if it is run twice on the same dataset, the second run has no effect."*

**Right column — when you run it manually**

- Tables that aren't Unity Catalog managed (Predictive Optimization doesn't cover them — Page 3.3).
- Tables on classic compute where you want compaction on your schedule, not the serverless jobs SKU.
- Hot tables where you want compaction to land before a known query window.

For tables *with* liquid clustering, OPTIMIZE only rewrites what changed: *"`OPTIMIZE` only rewrites data as necessary to accommodate data that needs clustering."* Use `OPTIMIZE table_name FULL` to force a full re-cluster.

For tables *without* liquid clustering, you can append `ZORDER BY (col1, col2)` to combine compaction with multi-dimensional clustering on the same rewrite.
