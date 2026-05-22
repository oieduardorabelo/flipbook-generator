## Chapter 3 — Prompt engineering

### Page 3.1 — Shaping a baseline response

**Left column — the levers**

Five levers move an LLM from default-helpful to your-app-specific:

- **System prompt.** Sets persona, scope, refusal rules.
- **Role / few-shot examples.** Demonstrate the pattern with 2–5 input/output pairs.
- **Chain-of-thought (CoT).** Ask for reasoning before the final answer; for hidden reasoning, use a `<scratchpad>` and strip it.
- **Output format.** JSON schema, bullet list, max-N words — make the *shape* explicit.
- **Constraints.** *"If unsure, reply 'I don't know.'"* *"Cite source titles."*

**Right column — a baseline → desired transform**

Baseline prompt: *"Answer the question."* → meandering, no citations.

Shaped prompt:

```text
SYSTEM:
You are a benefits assistant. Answer in <=80 words.
If the answer is not in CONTEXT, reply exactly:
"I don't have that information."
Cite each fact as [source_title].

CONTEXT:
{retrieved_docs}

USER:
{question}
```

What changed: scope, length, refusal rule, citation format, retrieval slot. This is the textbook *"adjust an LLM's response from a baseline to a desired output"* — and exactly what graders look for.
