## Chapter 2 — Prompts that elicit a specific format

### Page 2.3 — Structured outputs on Databricks

**Left column — `response_format` on Foundation Model APIs**

For deterministic JSON, pass a JSON schema to `response_format`. The serving layer enforces it during decoding, so the model cannot return malformed output:

```python
from openai import OpenAI
client = OpenAI(base_url="https://<workspace>/serving-endpoints",
                api_key=DATABRICKS_TOKEN)

resp = client.chat.completions.create(
    model="databricks-claude-3-7-sonnet",
    response_format={
        "type": "json_schema",
        "json_schema": {
            "name": "clause",
            "schema": {
                "type": "object",
                "properties": {
                    "clause_type": {"type": "string"},
                    "risk": {"enum": ["low", "med", "high"]},
                },
                "required": ["clause_type", "risk"],
            },
        },
    },
    messages=[...],
)
```

**Right column — when prompt alone is enough**

Not every formatted output needs a schema. Heuristic:

- **Strict downstream consumer (DB insert, API contract):** schema-enforced JSON.
- **Human-readable with light structure (markdown table, bullets):** prompt + few-shot, no schema.
- **One categorical label:** use `ai_classify(text, ARRAY('a','b','c'))` — the function returns one of the labels by construction, no parser needed.
- **Many fields from one document:** use `ai_extract(text, ARRAY('field1','field2',...))` — built for this.

The exam rewards picking the lightest tool that meets the contract. Reaching for an agent when an AI function works is a wrong-answer pattern.
