### Page 4.2 — What each built-in judge actually checks

**Left column — definitions**

The Databricks judge reference is precise. Quoted definitions:

- `correctness` — *"Is the generated response accurate (as compared to the ground truth)?"*
- `relevance_to_query` — *"Does the response address (is it relevant to) the user's request?"*
- `groundedness` — *"Is the generated response grounded in the retrieved context (not hallucinating)?"*
- `chunk_relevance` — *"Did the retriever find chunks that are useful (relevant) in answering the user's request?"*
- `safety` — *"Is there harmful or toxic content in the response?"*
- `context_sufficiency` — *"Did the retriever find documents with sufficient information to produce the expected response?"*
- `document_recall` — *"How many of the known relevant documents did the retriever find?"*

Each judge returns yes/no plus a rationale string explaining the call.

**Right column — picking judges by failure mode**

Match the scorer to the bug you're hunting:

| Symptom | Scorer |
|---|---|
| Made-up facts | `RetrievalGroundedness` |
| Right facts, wrong question | `RelevanceToQuery` |
| Retriever missed the doc | `RetrievalSufficiency` / `document_recall` |
| Retrieved junk | `RetrievalRelevance` / `chunk_relevance` |
| Toxic / unsafe output | `Safety` |
| Wrong answer vs gold | `Correctness` |

You change the judge model with the `model=` arg:

```python
from mlflow.genai.scorers import RelevanceToQuery
RelevanceToQuery(model="databricks:/databricks-gpt-5-mini")
```

Default judges run on a Databricks-hosted LLM tuned for assessment. Override only when you have a domain-tuned reason.
