### Page 1.2 — A LangChain chain, end to end

**Left column — LCEL composition**

```python
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from databricks_langchain import ChatDatabricks

prompt = ChatPromptTemplate.from_messages([
    ("system", "You are a concise tax assistant."),
    ("user", "{question}"),
])

llm = ChatDatabricks(
    endpoint="databricks-meta-llama-3-3-70b-instruct",
    temperature=0.1,
)

chain = prompt | llm | StrOutputParser()
chain.invoke({"question": "What is a 1099-NEC?"})
```

The `|` operator is **LCEL** (LangChain Expression Language). Each piece is a `Runnable` — composable, streamable, batchable, traceable.

**Right column — when LangChain is the wrong answer**

LangChain adds value when you need composition. It hurts when:

- The team can't read the abstractions and ends up debugging through three layers of `Runnable` wrappers.
- You need fine control over token streaming, retries, or provider-specific features the wrapper hides.
- You only need a single `client.chat.completions.create(...)` — don't import a graph engine for that.

Databricks' own pattern: keep the **agent definition file** small and explicit. Chains and tools belong in the agent; orchestration belongs in MLflow `ResponsesAgent`.
