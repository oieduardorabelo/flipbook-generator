## Chapter 7 — Inference Tables

### Page 7.1 — Logging every request to Delta

**Left column — what they are**

Inference tables are the storage layer behind monitoring. Quoted definition:

> *"Continuously logging serving request inputs and responses (predictions) from Mosaic AI Model Serving endpoints and saving them into a Delta table in Unity Catalog."*

Per row, the schema captures:

- `databricks_request_id`
- `status_code`
- `execution_time_ms`
- *"the raw request JSON body"*
- *"the raw response JSON body returned by the model serving endpoint"*
- timestamp, endpoint name, model version

> *"If you invoke the endpoint with a batch of inputs, the whole batch is logged as one row."*

**Right column — enabling and limits**

Enabled per-endpoint in the serving UI (or via API):

> *"Select Enable inference tables"* — then *"select the desired catalog and schema where you would like the table to be located."*

Once flipped on, every request lands in `<catalog>.<schema>.<table>` as a Delta append. From there:

- Query with SQL for ad-hoc debugging.
- Feed into Lakehouse Monitoring for GenAI dashboards.
- Unpack traces for `mlflow.genai.evaluate()` re-runs.

Caveats to remember:

- *"If an inference table contains more than 500K files, no additional data is logged."* Liquid clustering / `OPTIMIZE` matters.
- AI Gateway-enabled inference tables use a *different schema* than legacy custom-model inference tables.
- Payloads larger than 1 MiB are not logged.

Inference tables are the substrate. Agent Monitoring (Ch 8) and AI Gateway (Ch 9) are what turn rows into dashboards.
