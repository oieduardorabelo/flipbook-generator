## Chapter 1 — The RAG building blocks

### Page 1.1 — Six things every RAG app needs

**Left column — the checklist**

To log and serve a RAG application on Databricks you assemble six elements. Miss any one and Model Serving will reject the deployment or produce the wrong outputs at inference time.

- **Model flavor.** `mlflow.langchain`, `mlflow.langgraph`, or `mlflow.pyfunc` — picks the serializer and how the runtime reconstructs the chain.
- **Embedding model.** Either a **Foundation Model API endpoint** (`databricks-gte-large-en`, `databricks-bge-large-en`) or a self-hosted endpoint. Must match the model that built the index.
- **Retriever.** A `DatabricksVectorSearch` retriever wrapping a Mosaic AI Vector Search index.
- **Dependencies.** `pip_requirements` (or `extra_pip_requirements`) — pin `langchain`, `databricks-vectorsearch`, `mlflow`, `databricks-sdk`.
- **Input examples.** A representative request dict — used to *infer* the signature and to power the Serving "Test" panel.
- **Model signature.** Inferred from the input example or set explicitly with `infer_signature(input_example, output)`.

**Right column — why each matters**

The **flavor** determines whether MLflow can log the chain as Python code (`models-from-code`, the recommended pattern) or only as a serialized object. Code logging avoids pickle-version drift.

The **embedding model** must be byte-identical to the one used at index build — a query embedded with `bge-large` against a `gte-large` index returns garbage.

**Input example + signature** are how Model Serving generates the schema-validated REST contract. Without them, requests with the wrong dtype get silently coerced or fail at runtime.

Dependencies are resolved at endpoint build time — leaving them out is the #1 cause of deployments that log fine but fail to start.
