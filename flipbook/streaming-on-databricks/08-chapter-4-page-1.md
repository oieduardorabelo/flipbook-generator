## Chapter 4 — How they relate

### Page 4.1 — The stack

**Left column — the diagram**

```
┌────────────────────────────────────┐
│  Lakeflow Declarative Pipelines    │
│  streaming tables, materialized    │
│  views, expectations, AUTO CDC     │
└────────────────────────────────────┘
       │  declares; framework
       │  generates and runs
       ▼
┌────────────────────────────────────┐
│  Spark + Structured Streaming      │
│  primitives                        │
│  DataFrames, triggers, checkpoints,│
│  watermarks, state stores          │
└────────────────────────────────────┘
              │  runs on
              ▼
┌────────────────────────────────────┐
│  Spark on serverless or classic    │
│  compute, Photon (always-on for    │
│  serverless / toggleable on        │
│  classic), Delta Lake              │
│  + Unity Catalog (required on      │
│  serverless; recommended on        │
│  classic; legacy Hive still works) │
└────────────────────────────────────┘
```

**Right column — what this means**

1. **Anything Structured Streaming can do, Lakeflow can usually express** — they share primitives. The reason to drop down is when you need control the higher layer doesn't expose.

2. **Shared primitives.** Triggers, watermarks, checkpoints, exactly-once — same concepts. Lakeflow manages checkpoints and exactly-once *for* you; you still declare watermarks and choose triggered vs continuous mode.

3. **Compute matters.** Real-Time Mode (the Structured Streaming trigger) requires **classic compute** (dedicated or standard access mode — standard is Python-only) — it's not supported on serverless and not supported inside Lakeflow Declarative Pipelines. Photon doesn't accelerate stateful streaming operators.
