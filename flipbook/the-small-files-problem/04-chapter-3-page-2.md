## Chapter 3 — The compaction toolkit

### Page 3.2 — Optimized writes and auto compaction

**Left column — `delta.autoOptimize.optimizeWrite`**

Runs **during** the write. Shuffles data so that fewer, larger files land in each partition.

- *"Optimized writes improve file size as data is written and benefit subsequent reads on the table."*
- Default file size when enabled: **128 MB** (or autotuned by table size when set to `auto`, up to 1 GB for tables > 10 TB).
- Tradeoff: extra shuffle = higher write latency in exchange for fewer files.
- **Always enabled** for `MERGE` / `UPDATE` / `DELETE` in DBR 10.4 LTS+. Default-on for CTAS and `INSERT` from SQL warehouses.

**Right column — `delta.autoOptimize.autoCompact`**

Runs **after** the write commits, on the same cluster.

- *"Auto compaction combines small files within table partitions to reduce small file problems."*
- *"Runs synchronously on the cluster that performs the write, after the write succeeds."*
- Same 128 MB / autotune target as optimized writes.
- Adds time to the write transaction, but cleans up the new small files immediately rather than letting them pile up until the next OPTIMIZE.

**The pair vs OPTIMIZE.** These two solve the *constant-trickle* version of the problem; OPTIMIZE solves the *backlog* version. They are not alternatives.
