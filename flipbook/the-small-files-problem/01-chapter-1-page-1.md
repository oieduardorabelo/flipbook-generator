## Chapter 1 — What the problem is

### Page 1.1 — Many tiny files, one big tax

**Left column — the framing**

A Delta table is a collection of Parquet files plus a transaction log. "Small files" means the Parquet files are well below the table's target size — often kilobytes when they should be hundreds of megabytes.

The cost shows up in three places:

- **Listing and metadata.** Every query plan walks the file list. More files = more open/close overhead.
- **Read throughput.** Spark reads in row groups; a 1 MB file gives one task with no parallelism win.
- **Write amplification.** Compaction itself has to rewrite the small files later — work you pay for twice.

**Right column — the autotune baseline**

When you don't override anything, Databricks autotunes the target file size by table size:

- **Under 2.56 TB:** 256 MB
- **2.56–10 TB:** scales linearly toward 1 GB
- **Over 10 TB:** 1 GB

You set `delta.targetFileSize` to override (accepts bytes or a unit suffix, e.g. `100mb`). Per the docs, *"when the target file size for a table grows, existing files are not re-optimized into larger files by the `OPTIMIZE` command"* — only new writes (and forced rewrites) honor the new value.
