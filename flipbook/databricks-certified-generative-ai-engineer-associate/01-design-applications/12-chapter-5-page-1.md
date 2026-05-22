## Chapter 5 — Multi-stage reasoning and tool order

### Page 5.1 — Defining tools an agent can call

**Left column — what counts as a tool**

On Databricks, an "AI agent tool" is anything callable from the LLM with a typed schema. The four categories that show up on the exam:

- **Unity Catalog functions.** Python or SQL functions registered in UC. Best for deterministic logic and structured lookups (the auto-parts `transaction_id` scenario).
- **Vector Search retrievers.** Wrapped as a tool so the LLM can choose *whether* to retrieve. The retriever tool needs *"a descriptive `tool_description`"* so *"the agent understand the tool and determine when to invoke it."*
- **MCP servers** — managed (Databricks-hosted, e.g., Vector Search MCP), external (Glean, GitHub, Google Drive, SharePoint), or custom. Sample question 9 hinges on knowing managed MCP needs only a server identifier; external MCP needs connection details + a key in **Databricks Secrets**.
- **Other agent endpoints.** Another deployed agent, called as a sub-tool.

**Right column — the description is the API**

The model picks tools by reading their names and descriptions. So the description *is* part of the prompt. Two rules:

```python
@tool
def lookup_order(transaction_id: str) -> dict:
    """Return order, shipment, and expected_delivery_date
    for a given transaction_id. Use this for ANY question
    about an order's status, shipping, or arrival date."""
    ...
```

1. **Name what the tool *does*, not what it *is*.** `lookup_order` beats `query_db_v2`.
2. **Tell the model when to use it.** Phrases like *"Use this for ANY question about…"* dramatically improve routing precision over a one-line type signature.
