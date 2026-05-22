## Chapter 3 — pyfunc with pre/post-processing

### Page 3.1 — When you need control, drop to pyfunc

**Left column — why pyfunc**

LangChain flavor is fine for clean chains. The moment you need to normalize input (PII strip, language detect), inject business rules between retrieval and LLM, or post-process outputs (regex masking, JSON validation), reach for `mlflow.pyfunc.PythonModel`. It gives you a single `predict()` you fully own.

```python
import mlflow, re
from mlflow.pyfunc import PythonModel

class RagWithGuardrails(PythonModel):
    def load_context(self, context):
        from databricks_langchain import (
            DatabricksVectorSearch, ChatDatabricks)
        self.retriever = DatabricksVectorSearch(
            endpoint="vs-endpoint",
            index_name="cat.sch.docs_idx",
        ).as_retriever()
        self.llm = ChatDatabricks(
            endpoint="databricks-meta-llama-3-3-70b-instruct")

    def _pre(self, q):
        return re.sub(r"\b\d{3}-\d{2}-\d{4}\b", "[SSN]", q)

    def _post(self, a):
        return a.strip().removesuffix("</s>")

    def predict(self, context, model_input):
        q = self._pre(model_input["question"][0])
        docs = self.retriever.invoke(q)
        ctx = "\n".join(d.page_content for d in docs)
        raw = self.llm.invoke(
            f"Context:\n{ctx}\n\nQ: {q}").content
        return [self._post(raw)]
```

**Right column — log it with a signature**

```python
from mlflow.models.signature import infer_signature

example = {"question": ["What is Delta Lake?"]}
sig = infer_signature(example, ["Delta Lake is..."])

with mlflow.start_run():
    mlflow.pyfunc.log_model(
        artifact_path="rag",
        python_model=RagWithGuardrails(),
        signature=sig,
        input_example=example,
        registered_model_name="cat.sch.rag_guarded",
        pip_requirements=[
            "mlflow>=2.20",
            "databricks-langchain",
            "databricks-vectorsearch",
        ],
    )
```

Pre/post hooks live *inside* the model — they ship with the artifact and run identically in dev, staging, and prod.
