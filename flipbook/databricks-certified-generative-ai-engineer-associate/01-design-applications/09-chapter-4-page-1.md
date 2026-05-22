## Chapter 4 — Chain components and order

### Page 4.1 — The canonical RAG chain

**Left column — the four-stage shape**

The Databricks RAG docs describe the workflow as three primary stages — *"Retrieval"* where a request queries knowledge bases, *"Augmentation"* combining supporting data with prompts, and *"Generation"* where the LLM produces responses. In code you typically split it into four components:

1. **Retriever** — turns the user query into top-k chunks from a Vector Search index.
2. **Prompt template** — slots `{context}` and `{question}` into a versioned template.
3. **LLM** — chat model served via Foundation Model APIs or external provider.
4. **Output parser** — turns the model's string into the typed object the caller expects (JSON, dataclass, list of citations).

Order matters: retriever before prompt; prompt before model; parser last. Swap any two and the contract breaks.

**Right column — minimal LangChain skeleton**

```python
from langchain.prompts import ChatPromptTemplate
from langchain.schema.runnable import RunnablePassthrough
from langchain.schema.output_parser import StrOutputParser
from databricks_langchain import (
    ChatDatabricks, DatabricksVectorSearch,
)

retriever = DatabricksVectorSearch(
    index_name="main.docs.support_idx",
).as_retriever(search_kwargs={"k": 4})

prompt = ChatPromptTemplate.from_template(
    "Answer ONLY from context. If unknown say 'I don't know'.\n"
    "Context:\n{context}\n\nQuestion: {question}"
)
llm = ChatDatabricks(endpoint="databricks-claude-3-7-sonnet")

chain = (
    {"context": retriever, "question": RunnablePassthrough()}
    | prompt | llm | StrOutputParser()
)
```
