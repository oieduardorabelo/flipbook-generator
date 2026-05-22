## Chapter 4 — Layout: prevention is cheaper than compaction

### Page 4.2 — Partitioning if you still need it

**Left column — when partitioning is the right call**

Liquid clustering is the recommendation for new tables. If you are partitioning anyway (existing pipelines, downstream consumers that filter on partition columns explicitly), follow the docs:

- *"Databricks recommends you do not partition tables that contains less than a terabyte of data."*
- *"Databricks recommends all partitions contain at least a gigabyte of data."*
- Use *"low or known cardinality fields (for example, date fields or physical locations), but not for fields with high cardinality such as timestamps."*

> *"Tables with fewer, larger partitions tend to outperform tables with many smaller partitions."*

That sentence is the small-files problem in compressed form.

**Right column — `delta.targetFileSize`**

Sometimes you want a different size than autotune picks — interactive read patterns can favor smaller files (256 MB), bulk ETL can favor larger (1 GB).

```sql
ALTER TABLE t SET TBLPROPERTIES (
  'delta.targetFileSize' = '256mb'
);
```

Caveats:

- Best-effort, not guaranteed: *"all data layout optimization operations make a best-effort attempt to generate files of the specified size."*
- Existing files don't shrink/grow when you change it: *"when the target file size for a table grows, existing files are not re-optimized into larger files by the `OPTIMIZE` command."*
