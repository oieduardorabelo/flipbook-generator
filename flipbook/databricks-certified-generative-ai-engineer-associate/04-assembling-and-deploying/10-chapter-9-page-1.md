## Chapter 9 — Access control on serving endpoints

### Page 9.1 — Who is the endpoint when it calls things?

**Left column — three identities at play**

When a serving endpoint runs your chain, *something* has to authenticate to the LLM, the index, and any UC tables. Three options:

- **System service principal (default).** Each Model Serving endpoint runs as an auto-provisioned SP scoped to that endpoint. The `resources=[...]` you pass at log time grant this SP the permissions it needs.
- **On-behalf-of-user (OBO).** The end-user's identity is forwarded; access checks (UC grants, row filters) happen as that user. Required when the agent reads data the caller is allowed to see but the SP is not.
- **Custom service principal.** You create your own SP, grant it explicit privileges, and configure the endpoint to run as it. Used when you want a stable identity audited across environments.

**Right column — declaring resources at log time**

```python
from mlflow.models.resources import (
    DatabricksServingEndpoint,
    DatabricksVectorSearchIndex,
    DatabricksFunction,
    DatabricksTable,
)

mlflow.langchain.log_model(
    lc_model="chain.py",
    artifact_path="chain",
    resources=[
        DatabricksServingEndpoint(
          endpoint_name="databricks-meta-llama-3-3-70b-instruct"),
        DatabricksVectorSearchIndex(
          index_name="cat.sch.docs_idx"),
        DatabricksFunction(
          function_name="cat.sch.lookup_account"),
        DatabricksTable(
          table_name="cat.sch.audit_log"),
    ],
)
```

This list becomes the SP's grant set at deploy. Forgetting an entry produces a 403 at the first request — *not* at deploy time. Always log resources for every external thing the chain touches.
