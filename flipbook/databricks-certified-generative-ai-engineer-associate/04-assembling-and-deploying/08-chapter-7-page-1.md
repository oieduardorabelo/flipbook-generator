## Chapter 7 — Creating and querying a VS index

### Page 7.1 — Python SDK end-to-end

**Left column — create**

```python
from databricks.vector_search.client import VectorSearchClient
vsc = VectorSearchClient()

# 1. Endpoint (one-time, shared across indexes)
vsc.create_endpoint(
    name="vs-endpoint",
    endpoint_type="STANDARD",  # or STORAGE_OPTIMIZED
)

# 2. Delta Sync Index, Databricks-computed embeddings
vsc.create_delta_sync_index(
    endpoint_name="vs-endpoint",
    index_name="cat.sch.docs_idx",
    source_table_name="cat.sch.docs",
    pipeline_type="TRIGGERED",  # or CONTINUOUS
    primary_key="id",
    embedding_source_column="content",
    embedding_model_endpoint_name="databricks-gte-large-en",
)
```

For self-managed embeddings, swap the last two args for `embedding_vector_column="embedding"` and `embedding_dimension=1024`.

**Right column — query**

```python
idx = vsc.get_index(
    endpoint_name="vs-endpoint",
    index_name="cat.sch.docs_idx",
)

results = idx.similarity_search(
    query_text="how do I rotate a service principal token?",
    columns=["id", "content", "url"],
    num_results=5,
    query_type="HYBRID",     # vector + keyword
    filters={"lang": "en"},   # optional metadata filter
)
```

In LangChain, the same index becomes a retriever:

```python
from databricks_langchain import DatabricksVectorSearch
retriever = DatabricksVectorSearch(
    endpoint="vs-endpoint",
    index_name="cat.sch.docs_idx",
    columns=["content", "url"],
).as_retriever(search_kwargs={"k": 5, "query_type": "HYBRID"})
```
