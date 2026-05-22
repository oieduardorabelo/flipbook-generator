## Chapter 5 — Writing chunks to Delta Lake in Unity Catalog

### Page 5.1 — The operations and their order

**Left column — the canonical sequence**

The exam objective says it almost verbatim: *"Define operations and sequence to write given chunked text into Delta Lake tables in Unity Catalog."* The order matters:

1. **Catalog** — `CREATE CATALOG IF NOT EXISTS rag_catalog;`
2. **Schema** — `CREATE SCHEMA IF NOT EXISTS rag_catalog.docs;`
3. **Table** — with a primary key column and CHANGE DATA FEED enabled.
4. **Write chunks** — append (or merge) the chunked rows into the table.
5. **Vector index** — create a Delta Sync Index pointing at the table.

You cannot create a table without its schema; you cannot create a Delta Sync index against a table without a primary key and CDF.

**Right column — the create-table DDL**

```sql
CREATE TABLE rag_catalog.docs.chunks (
  chunk_id   STRING NOT NULL,
  doc_id     STRING,
  text       STRING,
  source_url STRING,
  page_num   INT,
  CONSTRAINT chunks_pk PRIMARY KEY (chunk_id)
)
TBLPROPERTIES (delta.enableChangeDataFeed = true);
```

Two requirements that will appear on the exam:

- **Primary key** — required parameter when creating a Delta Sync index. Pick a stable, unique chunk identifier.
- **`delta.enableChangeDataFeed = true`** — required for standard endpoints so Vector Search can incrementally sync changes.
- **Reserved name** — *"the column name `_id` is reserved."* If your data has `_id`, rename it before indexing.
