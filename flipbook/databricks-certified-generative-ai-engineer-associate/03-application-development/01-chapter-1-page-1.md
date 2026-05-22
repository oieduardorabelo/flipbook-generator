## Chapter 1 — LangChain and friends

### Page 1.1 — The framework decision

**Left column — what's on the menu**

Three tiers of orchestration in a Databricks GenAI app:

- **LangChain / LangGraph.** General-purpose composition: chains, tools, agents, output parsers. LangGraph adds stateful multi-agent graphs.
- **LlamaIndex.** RAG-first abstractions — document loaders, node parsers, query engines, retrievers. Strongest when your problem is *"index these docs and answer over them"*.
- **MLflow `ChatAgent` / `ResponsesAgent`.** Databricks' first-class agent authoring interface. Works standalone or wraps any of the above.
- **Plain Python + provider SDK.** Always an option for simple single-shot calls.

**Right column — when to pick which**

| Need | Pick |
|---|---|
| Multi-step tool use, branching | LangGraph or MLflow `ResponsesAgent` |
| Doc Q&A with rich retrieval logic | LlamaIndex |
| Simple `prompt → LLM → parse` chain | LangChain LCEL |
| One-shot completion, no tools | Provider SDK |
| Production logging on Databricks | Wrap in MLflow regardless |

Rule of thumb: **the framework should disappear into MLflow tracing**. If you can't `mlflow.langchain.autolog()` (or equivalent), you'll regret it in eval.
