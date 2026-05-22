## Chapter 14 — MCP servers in Mosaic AI

### Page 14.2 — Logging an agent that uses MCP

**Left column — declare MCP servers as resources**

When you log an agent that calls MCP servers, declare each as a `resources=[...]` entry. The system service principal then gets the right grants at deploy time.

```python
from mlflow.models.resources import (
    DatabricksFunction,
    DatabricksGenieSpace,
    DatabricksServingEndpoint,
)

mlflow.langchain.log_model(
    lc_model="agent.py",
    artifact_path="agent",
    registered_model_name="prod_ml.agents.support",
    resources=[
        DatabricksServingEndpoint(
          endpoint_name="databricks-meta-llama-3-3-70b-instruct"),
        # Managed MCP — UC functions:
        DatabricksFunction(
          function_name="cat.sch.lookup_account"),
        DatabricksFunction(
          function_name="cat.sch.create_ticket"),
        # Managed MCP — Genie:
        DatabricksGenieSpace(genie_space_id="01ef..."),
    ],
    input_example={"messages": [{"role": "user",
                                 "content": "open ticket"}]},
)
```

**Right column — secrets for external MCP**

External MCP servers usually need an API key. Two rules:

- **Never** put the key in the chain code or in the prompt — it would be logged with the model.
- Store it once with the Databricks CLI, reference by `(scope, key)`:

```bash
databricks secrets create-scope genai-prod
databricks secrets put-secret \
  --scope genai-prod --key github_pat
```

Then in the chain:

```python
import os
from databricks.sdk import WorkspaceClient
w = WorkspaceClient()
token = w.dbutils.secrets.get(
  scope="genai-prod", key="github_pat")
```

For custom MCP servers hosted on Databricks Apps, the App's own service principal is the natural identity — no extra secret needed if the App is in the same workspace.
