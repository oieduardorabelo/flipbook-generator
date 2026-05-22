## Chapter 2 — Prompts that elicit a specific format

### Page 2.1 — The four levers of a format prompt

**Left column — what actually controls format**

Plain "please respond in JSON" prompts fail under load. The reliable levers, in order of strength:

1. **Structured outputs / `response_format`** — the serving layer constrains decoding to a JSON schema. Highest reliability.
2. **Tool/function calling** — the model emits a typed call; the schema *is* the contract.
3. **Few-shot examples** — show 2–5 input/output pairs in the exact target shape.
4. **System-prompt instruction** — describe the schema in words. Weakest alone; strongest *combined* with the above.

If the exam scenario says "must always be valid JSON / parseable / consumed by a downstream API," reach for #1 or #2. If it says "match the tone of these examples," reach for #3.

**Right column — anatomy of a format prompt**

```
SYSTEM: You are a contract-clause classifier. Output JSON with keys
{"clause_type": str, "risk": "low"|"med"|"high", "rationale": str}.
Do not include any text outside the JSON object.

USER: <clause text>

ASSISTANT (few-shot):
{"clause_type":"indemnity","risk":"high","rationale":"..."}
```

Three things this prompt is doing on purpose: a **role assignment** (focuses the prior), an **explicit schema** with allowed enum values, and a **negative constraint** ("Do not include any text outside…"). The few-shot turn anchors the format even if the model drifts.
