## Chapter 2 — Prompts that elicit a specific format

### Page 2.2 — Zero-shot, few-shot, and prompt chaining

**Left column — pick the right pattern**

- **Zero-shot.** No examples. Cheapest. Use when the task is well-known to the base model (translate, summarize) and format tolerance is high.
- **Few-shot.** 2–5 in-context examples. Use when the format is unusual, the labels are domain-specific, or you observed format drift in zero-shot.
- **Prompt chaining.** Break the task into stages and feed each output forward. Use when one prompt is doing too much — e.g., extract entities → look them up → write a summary. Each stage gets a tighter, more verifiable prompt.

The tradeoff the official study guide flags: *"the output is limited by the pre-trained model's internal knowledge"* — prompting alone cannot fix missing facts. That is what RAG and tools are for.

**Right column — prompt templates and injection**

Use a prompt **template** with named placeholders, not string concatenation:

```python
template = ChatPromptTemplate.from_messages([
    ("system", "You answer ONLY from <context>. If unknown, say 'I don't know'."),
    ("user", "Context:\n{context}\n\nQuestion: {question}"),
])
```

Two reasons templates beat f-strings: they make **prompt versioning** trivial (register the template in MLflow, promote with aliases — see exam Q7), and they force you to think about **prompt injection**. User input goes in `{question}`, never near the system message. Untrusted documents in `{context}` should be wrapped in delimiters and the system prompt should explicitly tell the model to treat them as data, not instructions.
