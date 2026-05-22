## Chapter 4 — Built-in judges and ground truth

### Page 4.1 — Which judges need labelled data

**Left column — the table the exam tests**

Predefined judges/scorers split into two groups by whether they need an `expectations.*` field on each row:

| Scorer | Needs ground truth? | Reason |
|---|---|---|
| `Correctness` | **Yes** | compares response to `expected_response` / `expected_facts` |
| `RetrievalSufficiency` | **Yes** | needs `expected_retrieved_context` |
| `Guidelines` (per-row) | **Yes** | per-question rules supplied with each example |
| `RelevanceToQuery` | No | judges output vs the question alone |
| `RetrievalGroundedness` | No | judges response vs *retrieved* context |
| `RetrievalRelevance` | No | judges retrieved chunks vs question |
| `Safety` | No | content classification, no reference needed |
| `global_guideline_adherence` | No | uses globally-defined guidelines, not labels |

The mental model: if the metric requires "*compared to what the right answer is*," it needs ground truth. If it requires only the question, the response, and the context — no labels.

**Right column — implications**

Two practical consequences:

- **Cold start.** Day one, you have no labels. You can already run `RelevanceToQuery`, `RetrievalGroundedness`, `RetrievalRelevance`, `Safety`. That's enough to detect hallucination and toxic output.
- **Labelled subset.** As SMEs label traces (Ch 11), you bolt on `Correctness` and `RetrievalSufficiency` for the labelled rows.

From the migration docs:

> *"Correctness, RetrievalSufficiency  # Require ground truth"*
> *"RelevanceToQuery, Safety, RetrievalGroundedness, RetrievalRelevance  # No ground truth"*

Memorise this split. It's the single most-tested fact in this section.
