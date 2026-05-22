## Chapter 5 — Ingestion-side patterns

### Page 5.1 — Auto Loader: rate-limit the input

**Left column — the trigger choice**

For scheduled batch ingestion: *"Auto Loader can be scheduled to run in Lakeflow Jobs as a batch job by using `Trigger.AvailableNow`."*

`AvailableNow` processes the backlog once and stops. Within that, the per-micro-batch sizing is controlled by:

- **`cloudFiles.maxFilesPerTrigger`** — *hard* limit on files per micro-batch.
- **`cloudFiles.maxBytesPerTrigger`** — *soft* limit on bytes (per docs: *"more bytes can be processed than the provided `maxBytesPerTrigger`"*).

Tuning these up keeps each commit large enough that the resulting Delta files aren't tiny.

**Right column — file notification / file events**

For sources that drop millions of small files, directory listing scales poorly. The docs recommend file events: *"Use Auto Loader with file events. File events requires only one queue per bucket and uses incremental discovery on subsequent runs."*

This doesn't fix the small-files problem in the *target* table — that's still on optimized writes / auto compaction / PO. It reduces the *discovery* cost upstream so the cost of running Auto Loader frequently doesn't blow up with the file count.
