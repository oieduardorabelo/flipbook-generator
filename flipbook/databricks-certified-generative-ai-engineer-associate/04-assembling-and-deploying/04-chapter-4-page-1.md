## Chapter 4 — Registering to Unity Catalog

### Page 4.1 — Three-level namespace, one MLflow call

**Left column — the registry switch**

Workspace Model Registry is deprecated for new apps. Mosaic AI Agent Framework and Model Serving expect models registered to **Unity Catalog**, addressed by a three-level name: `catalog.schema.model`.

```python
import mlflow
mlflow.set_registry_uri("databricks-uc")  # required

with mlflow.start_run():
    mlflow.langchain.log_model(
        lc_model="chain.py",
        artifact_path="chain",
        registered_model_name="prod_ml.rag.support_bot",
        input_example={"question": "Reset my password?"},
    )
```

The first call creates the model; subsequent calls bump the version. UC enforces governance — `USE CATALOG`, `USE SCHEMA`, `CREATE MODEL`, and `EXECUTE` privileges flow through standard UC grants.

**Right column — aliases, not stages**

UC models do **not** have Staging/Production stages. You promote with **aliases**, which are mutable pointers to a specific version:

```python
from mlflow import MlflowClient
c = MlflowClient(registry_uri="databricks-uc")

c.set_registered_model_alias(
    name="prod_ml.rag.support_bot",
    alias="champion",
    version=7,
)
# Reference by alias from serving / downstream code:
#   models:/prod_ml.rag.support_bot@champion
```

Common alias patterns:

- `champion` / `challenger` for A/B promotion.
- `dev`, `staging`, `prod` to mirror env workflow without stages.

Serving endpoints can target an alias directly, so a deploy is a `set_registered_model_alias` call — no endpoint reconfiguration required.
