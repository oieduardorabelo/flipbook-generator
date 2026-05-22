### Page 5.2 — Writing rows and creating the Delta Sync index

**Left column — append the chunks**

```python
from pyspark.sql import functions as F
import uuid

chunks_df = (
    spark.createDataFrame(rows)  # rows = [{doc_id, text, page_num, ...}, ...]
    .withColumn("chunk_id", F.expr("uuid()"))
)

(chunks_df.write
    .format("delta")
    .mode("append")
    .option("mergeSchema", "true")  # tolerate evolving columns
    .saveAsTable("rag_catalog.docs.chunks"))
```

If chunks may be re-ingested for the same `doc_id`, prefer `MERGE` to avoid duplicate vectors:

```sql
MERGE INTO rag_catalog.docs.chunks t
USING staging s ON t.chunk_id = s.chunk_id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;
```

**Right column — create the Delta Sync index**

```python
from databricks.vector_search.client import VectorSearchClient

client = VectorSearchClient()
index = client.create_delta_sync_index(
    endpoint_name="rag-endpoint",
    source_table_name="rag_catalog.docs.chunks",
    index_name="rag_catalog.docs.chunks_index",
    pipeline_type="TRIGGERED",        # or CONTINUOUS
    primary_key="chunk_id",
    embedding_source_column="text",
    embedding_model_endpoint_name="databricks-bge-large-en",
)
```

Two pipeline modes you must know:

- **`TRIGGERED`** — sync runs on demand (cheaper; for batch updates).
- **`CONTINUOUS`** — sync streams changes from CDF (lower lag; higher cost). Storage-optimized endpoints support `TRIGGERED` only.

Self-managed embeddings? Pre-compute vectors, write them as `array<float>`, and pass `embedding_vector_column` instead of `embedding_source_column`.
