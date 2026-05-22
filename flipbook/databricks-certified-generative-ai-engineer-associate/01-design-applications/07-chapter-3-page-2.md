## Chapter 3 — Selecting the model task

### Page 3.2 — RAG vs. fine-tuning vs. prompting

**Left column — three different problems**

These three are not interchangeable. The exam tests whether you can tell which problem you have:

- **Prompting alone.** The model already knows the answer; you just need to coax format/tone/scope. Cheapest. Fails on freshness and proprietary data.
- **RAG.** The answer lives in documents the model never saw. *"Retrieval"* fetches relevant chunks; *"Augmentation"* injects them into the prompt; *"Generation"* answers grounded in them. The right call when the corpus changes often or is too large for context.
- **Fine-tuning.** You need new *behavior* (a style, a format, a new label space) consistently, not new *facts*. Fine-tuning is the wrong fix for a freshness problem — the auto-parts sample question rejects this answer for that reason.

**Right column — the decision rule**

```
Is the answer in the model's pretraining? → Prompting
Is it in changing documents/databases?    → RAG (or tool call)
Is it a behavior the model can't follow
from instructions alone?                  → Fine-tune
```

Sub-rules that show up on the exam:

- Need to update knowledge daily? **RAG**, not fine-tune.
- Need to teach a new tone or domain idiom across all outputs? **Fine-tune** is reasonable.
- Need to keep the LLM honest about *not knowing*? Prompt + RAG, with a system message that says *"If unknown, say 'I don't know'."*
- Need fresh, ID-keyed facts? Skip RAG entirely — call a function/tool keyed on that ID.
