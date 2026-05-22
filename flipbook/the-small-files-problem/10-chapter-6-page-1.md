## Chapter 6 — Summary

### Page 6.1 — Five takeaways

**Left column**

1. **Most of the fix is now automatic.** Predictive Optimization runs OPTIMIZE / VACUUM / ANALYZE on UC managed tables on its own schedule, on serverless jobs compute. Default-on for accounts created on or after Nov 11, 2024; existing accounts rolled out gradually starting May 7, 2025, expected complete by April 2026.

2. **Per-write knobs handle the trickle.** Optimized writes shuffles before the write; auto compaction cleans up after. Both are always-on for MERGE / UPDATE / DELETE in DBR 10.4 LTS+ and recommended elsewhere via the `delta.autoOptimize.*` table properties.

3. **OPTIMIZE is still the right tool for backlogs and non-UC tables.** Bin-packing is idempotent. With liquid clustering, it only rewrites what changed.

**Right column**

4. **Layout choices prevent more files than compaction can fix.** Liquid clustering is the recommended default for all new Delta and managed Iceberg tables. If you must partition: tables ≥ 1 TB, partitions ≥ 1 GB, low/known-cardinality keys only.

5. **Trigger interval is the cheapest knob you own.** Longer triggers, `Trigger.AvailableNow` for scheduled batches, and Auto Loader's `maxFilesPerTrigger` / `maxBytesPerTrigger` rate limits all directly translate into larger output files.
