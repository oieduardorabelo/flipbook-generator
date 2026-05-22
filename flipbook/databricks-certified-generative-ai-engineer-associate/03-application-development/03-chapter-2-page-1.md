## Chapter 2 — Prompt augmentation

### Page 2.1 — Reading the user before answering

**Left column — the three lenses**

A bare user message is rarely enough. Augmentation extracts structure first, then builds the LLM call:

- **Key fields / entities.** Names, dates, IDs, account numbers — pulled by NER, regex, or a cheap LLM extraction pass.
- **Terms / domain glossary.** Map jargon and synonyms (`"churn" ≈ "attrition"`) so retrieval lands on the right docs.
- **Intent.** What does the user want — answer, summary, action, comparison? Drives prompt template selection.

These three together form the **slot-filling** layer that sits between raw input and the retrieval / generation step.

**Right column — pattern: classify, then route**

```python
intent = classifier_chain.invoke(user_msg)
# → "billing" | "technical" | "policy"

entities = extractor_chain.invoke(user_msg)
# → {"account_id": "A-771", "date": "2026-04-12"}

prompt = TEMPLATES[intent].format(
    user_msg=user_msg,
    account=entities["account_id"],
    context=retriever.get(user_msg, filter=entities),
)
```

Two cheap calls (classify + extract) feed one expensive generation call with **better grounding** and **tighter retrieval filters**. This is what graders mean by *"augment a prompt with additional context based on key fields, terms, and intents."*
