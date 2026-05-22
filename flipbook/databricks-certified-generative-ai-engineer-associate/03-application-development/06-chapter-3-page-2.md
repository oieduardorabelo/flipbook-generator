### Page 3.2 — Output parsers and structured output

**Left column — JSON the reliable way**

Three escalating tactics for getting structured output:

1. **Ask nicely + parser.** *"Reply as JSON matching this schema..."* with a `JsonOutputParser` that retries on failure.
2. **Function / tool calling.** Provider-side schema enforcement — model emits a tool call with typed args.
3. **Constrained decoding.** Server enforces a grammar (e.g. `response_format={"type": "json_schema", "schema": ...}` on Foundation Model APIs).

Tactic 3 is strongest where supported; tactic 2 is the workhorse; tactic 1 is the fallback for older models.

**Right column — Pydantic-typed parsing**

```python
from pydantic import BaseModel
from langchain_core.output_parsers import PydanticOutputParser

class Ticket(BaseModel):
    intent: str
    priority: int  # 1..5
    summary: str

parser = PydanticOutputParser(pydantic_object=Ticket)
prompt = ChatPromptTemplate.from_template(
    "Classify the support email.\n"
    "{format_instructions}\n\nEMAIL:\n{email}"
).partial(format_instructions=parser.get_format_instructions())

chain = prompt | llm | parser
ticket: Ticket = chain.invoke({"email": raw_email})
```

The Pydantic class is the contract. Type errors surface at parse time, not three steps later in a downstream tool.
