## Chapter 5 — Ingestion-side patterns

### Page 5.2 — Streaming writes and trigger choice

**Left column — Delta sinks coalesce by default**

The Structured Streaming → Delta sink page calls this out as a design feature: streaming Delta sinks *"coalesce small files produced by low-latency ingest and improve performance."*

The mechanism is the per-write controls from Page 3.2 — optimized writes shuffles the micro-batch into fewer files; auto compaction (when enabled or on by default for the operation) cleans up after.

**Right column — trigger choice = file size choice**

Trigger interval is the lever you control directly:

- **`processingTime='1 second'`** — many small commits, more files.
- **`processingTime='5 minutes'`** — fewer, larger commits.
- **`availableNow=True`** — one batch over the backlog (best file sizes for triggered pipelines).
- **`realTime=...`** (Real-Time Mode) — sub-second latency, smallest possible files; pair with PO or scheduled OPTIMIZE.

Per the docs: *"Streaming queries have several trigger modes available that allow you to balance cost and latency, including `processingTime`, `availableNow`, and `realTime`."*

If RTM-level latency isn't a hard requirement, longer triggers are the cheapest small-files fix you have.
