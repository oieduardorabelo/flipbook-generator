## Chapter 6 — Summary

### Page 6.1 — Five takeaways

**Left column**

1. **It's a stack, not a choice.** Lakeflow Declarative Pipelines is a higher-level abstraction over Spark + Structured Streaming. Pick the level.

2. **Lakeflow ≠ DLT-only.** The Lakeflow platform = Connect + Declarative Pipelines + Jobs + Designer (Public Preview). The "DLT" name still appears in classic SKUs, the `@dlt` Python namespace, and event-log schemas, but the product surface is Lakeflow.

3. **Latency is no longer a reason to skip declarative pipelines** for *most* workloads — but RTM specifically is a Structured Streaming feature on classic compute (GA; latency as low as 5 ms per docs, customer P99 ~100 ms in production). Inside SDP you get triggered or continuous pipeline mode; SDP compute can't run RTM.

**Right column**

4. **"Incremental" has a specific meaning:** streaming tables and `AUTO CDC` (formerly `APPLY CHANGES INTO`, still supported). Change Data Feed is one source you can read from, not the mechanism.

5. **The starting question is the abstraction level, not the engine.** If you don't need to write the streaming query yourself, use Lakeflow. If you do, use Structured Streaming.
