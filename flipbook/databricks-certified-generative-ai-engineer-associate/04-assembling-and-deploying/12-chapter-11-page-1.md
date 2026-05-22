## Chapter 11 — Persistent memory and state

### Page 11.1 — Where conversation state actually lives

**Left column — what "memory" means here**

Model Serving is **stateless** — each request runs in a fresh process. To keep conversation history, intermediate scratchpads, or structured per-user state across turns, you need a persistent datastore that the chain reads on entry and writes on exit.

Three common stores on Databricks:

- **Delta tables.** Default. Append-only `(thread_id, turn_id, role, content, ts)`. Reads are SQL; writes are MERGE. Governed by UC, time-travelable, cheap.
- **Online tables / Lakebase Postgres.** Low-latency lookups (single-digit ms) for thread state used inside an agent loop where Delta read latency hurts.
- **MLflow trace store.** For *debugging* memory — every span of every request is captured. Not a primary memory store, but invaluable for inspecting what the agent saw.

**Right column — minimal pattern**

```python
from databricks import sql

def load_history(thread_id: str, k=10):
    with sql.connect(...) as conn, conn.cursor() as cur:
        cur.execute("""
          SELECT role, content
          FROM cat.sch.chat_memory
          WHERE thread_id = ?
          ORDER BY turn_id DESC LIMIT ?
        """, [thread_id, k])
        return list(reversed(cur.fetchall()))

def append_turn(thread_id, role, content):
    # MERGE in for idempotency on retries
    ...
```

Then in the chain's `predict()`:

```python
hist = load_history(req["thread_id"])
prompt = build_prompt(hist, req["question"])
ans = self.llm.invoke(prompt).content
append_turn(req["thread_id"], "user",      req["question"])
append_turn(req["thread_id"], "assistant", ans)
```

Same pattern works for tool-call memory, retrieved-doc caches, and per-user preferences.
