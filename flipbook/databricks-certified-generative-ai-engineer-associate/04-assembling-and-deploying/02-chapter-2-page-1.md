## Chapter 2 — Coding a simple chain

### Page 2.1 — LangChain chain + MLflow logging

**Left column — the chain (`chain.py`)**

```python
import mlflow
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser
from databricks_langchain import ChatDatabricks, DatabricksVectorSearch

retriever = DatabricksVectorSearch(
    endpoint="vs-endpoint",
    index_name="cat.sch.docs_idx",
    columns=["id", "content"],
).as_retriever(search_kwargs={"k": 4})

llm = ChatDatabricks(endpoint="databricks-meta-llama-3-3-70b-instruct")

prompt = ChatPromptTemplate.from_messages([
    ("system", "Answer using only the context.\n{context}"),
    ("human", "{question}"),
])

chain = (
    {"context": retriever, "question": RunnablePassthrough()}
    | prompt | llm | StrOutputParser()
)
mlflow.models.set_model(chain)
```

**Right column — log it (driver notebook)**

```python
import mlflow
from mlflow.models.resources import (
    DatabricksServingEndpoint, DatabricksVectorSearchIndex,
)

with mlflow.start_run():
    info = mlflow.langchain.log_model(
        lc_model="chain.py",                # models-from-code
        artifact_path="chain",
        input_example={"question": "What is Delta?"},
        registered_model_name="cat.sch.rag_app",
        resources=[
            DatabricksServingEndpoint(
              endpoint_name="databricks-meta-llama-3-3-70b-instruct"),
            DatabricksVectorSearchIndex(
              index_name="cat.sch.docs_idx"),
        ],
    )
```

`resources=[...]` is what gives the serving endpoint automatic credentials to call the LLM and index — no manual token plumbing.
