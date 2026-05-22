## Chapter 2 — Structured Streaming: the engine

### Page 2.3 — What the code looks like

**Left column — the example**

```python
(spark.readStream.format("kafka")...
  .withWatermark("event_time", "10 minutes")
  .groupBy(window("event_time", "1 minute"),
           "user_id").count()
  .writeStream.format("delta")
  .option("checkpointLocation", "/chk/...")
  .trigger(processingTime="5 seconds")
  .toTable("events_per_minute"))
```

Every line is yours. That's the point — and also the cost.

**Right column — line by line**

- `readStream` — streaming counterpart to `read`; same DataFrame API after.
- `withWatermark` — late-event slack.
- `groupBy(window(...))` — stateful tumbling-window aggregation.
- `option("checkpointLocation", ...)` — non-optional in production; state + offsets live here.
- `trigger(processingTime="5 seconds")` — micro-batch cadence; swap for `.trigger(realTime=...)` for sub-second.
- `toTable(...)` — write to a managed Delta table.
