## Chapter 10 — Batch inference with `ai_query()`

### Page 10.1 — When SQL beats a REST loop

**Left column — the case for `ai_query`**

`ai_query()` is a SQL function that calls a Model Serving endpoint over a column of inputs, in parallel, from inside the Spark engine. For batch — classifying a million tickets, summarizing a year of reviews, generating embeddings for 10 M docs — it's the right tool because:

- The Spark scheduler handles parallelism, retries, and back-pressure.
- Output writes directly to a Delta table — no shuttling through driver memory.
- One query plan replaces a Python `for` loop hammering the REST endpoint.
- Works against any Model Serving endpoint: Foundation Model APIs, provisioned throughput, custom pyfunc, external models.

For interactive single-prompt calls, use the LangChain `ChatDatabricks` client. `ai_query` is for *batch*.

**Right column — example**

```sql
-- Classify support tickets at scale
CREATE OR REPLACE TABLE cat.sch.tickets_scored AS
SELECT
  ticket_id,
  body,
  ai_query(
    'databricks-meta-llama-3-3-70b-instruct',
    CONCAT(
      'Classify this ticket as billing|tech|other: ',
      body
    ),
    returnType => 'STRING',
    failOnError => false
  ) AS category
FROM cat.sch.tickets
WHERE created_at >= current_date() - 7;
```

```sql
-- Structured output via JSON schema
SELECT ai_query(
  'my-pyfunc-endpoint',
  named_struct('question', body),
  returnType => 'STRUCT<answer:STRING, confidence:DOUBLE>'
) FROM cat.sch.tickets;
```

`failOnError => false` returns NULL on per-row failures so one bad row doesn't kill the job. Pair with a downstream filter to retry NULLs.
