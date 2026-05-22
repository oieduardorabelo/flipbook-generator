## Chapter 9 — Genie Spaces in multi-agent systems

### Page 9.1 — Structured data answers via Genie

**Left column — what Genie Space is for**

A **Genie Space** is a curated text-to-SQL surface: a Databricks workspace owner picks a set of Unity Catalog tables, adds instructions and example questions, and exposes a conversational endpoint that answers natural-language questions over those tables.

Inside a multi-agent system, a Genie Space becomes the **structured-data tool** — the thing your supervisor agent calls when the question needs numbers, not documents.

Two hand-offs to remember:

- **Unstructured questions** → vector search retriever tool.
- **Structured / aggregate questions** ("how many...", "what's the trend...") → Genie Space conversational API tool.

**Right column — the conversational API**

The Genie Conversation API exposes:

- `start_conversation(space_id, content)` → returns `conversation_id`, first `message_id`.
- `create_message(space_id, conversation_id, content)` → continue the thread.
- `get_message_query_result(...)` → fetch the SQL + the result table.

Multi-turn state is preserved by `conversation_id`, so an agent can ask a follow-up *"...and break that down by region"* and Genie remembers what *"that"* refers to.

Wrap each call as an MLflow tool; the supervisor agent picks Genie vs RAG by intent.
