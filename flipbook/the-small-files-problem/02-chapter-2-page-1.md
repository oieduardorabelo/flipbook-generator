## Chapter 2 — How small files appear

### Page 2.1 — The usual sources

**Left column — write-side causes**

- **Streaming micro-batches.** Each trigger fires a write. A 5-second trigger produces ~17,000 commits a day — many tiny if the partitioning splits volume thinly. Per the docs, this is exactly the kind of workload Delta sinks are built to *"coalesce small files produced by low-latency ingest"* against.
- **Over-partitioning.** High-cardinality partition columns (timestamps, user IDs) shatter each write across thousands of paths.
- **MERGE / UPDATE / DELETE on partitioned tables.** Touched partitions get rewritten; if partitions are small, the rewrites are too.
- **Many concurrent writers.** Each writer task emits its own files; without shuffle, you get one file per task per partition.

**Right column — source-side causes**

- **Object stores filling up with small source files.** Lots of small JSON / CSV files in S3 land into Auto Loader as-is unless you batch them.
- **Producer behavior.** Apps that flush frequently (low-latency tracing, IoT) generate small files at the source.

The same fix surface (compaction + layout) handles both, but the *prevention* knobs are different — write-side is mostly Delta table properties; source-side is Auto Loader's rate-limit options (Page 5.1).
