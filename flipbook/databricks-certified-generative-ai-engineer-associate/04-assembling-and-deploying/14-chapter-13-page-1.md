## Chapter 13 — Prompt versioning with MLflow Prompt Registry

### Page 13.1 — Prompts are artifacts, not strings

**Left column — what the registry gives you**

The MLflow Prompt Registry (UC-backed) treats each prompt as a first-class versioned artifact:

- **Three-level name** like models: `cat.sch.qa_system_prompt`.
- **Versions** auto-incremented on every register.
- **Aliases** (`dev`, `staging`, `production`, `champion`) — mutable pointers exactly like model aliases.
- **Lineage** — runs and models that loaded this prompt are linked, so you can ask "which prompt version is `prod` running?"

This is the right answer for the exam-style prompt: *"How should we promote prompt changes safely?"* — track them as MLflow prompt versions and promote with aliases.

**Right column — the API**

```python
import mlflow
mlflow.set_registry_uri("databricks-uc")

# Register a new version
prompt = mlflow.genai.register_prompt(
    name="cat.sch.qa_system_prompt",
    template=(
      "You are a helpful assistant. "
      "Answer using only:\n{{context}}\n\nQ: {{question}}"
    ),
    commit_message="Add explicit grounding instruction.",
)
# -> prompt.version == 4

# Promote
from mlflow import MlflowClient
c = MlflowClient(registry_uri="databricks-uc")
c.set_prompt_alias(
    name="cat.sch.qa_system_prompt",
    alias="production",
    version=prompt.version,
)

# Load by alias inside the chain
sys_prompt = mlflow.genai.load_prompt(
    name_or_uri="prompts:/cat.sch.qa_system_prompt@production"
).template
```

Roll back = move the alias back. No code change, no redeploy.
