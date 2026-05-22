## Chapter 1 — Business goal to pipeline I/O

### Page 1.1 — Decompose before you build

**Left column — what the exam tests**

The audience description is explicit: the exam assesses *"problem decomposition to break down complex requirements into manageable tasks as well as choosing appropriate models, tools, and approaches."*

A "design" question almost always reduces to four artifacts you must name:

1. **Inputs** — what the user (or upstream system) actually provides. Not what they want.
2. **Outputs** — the exact shape consumed downstream (UI string, JSON, row in a table).
3. **Knowledge sources** — what the model cannot know from pretraining alone.
4. **Constraints** — latency, cost, format, governance.

**Right column — the I/O contract first**

Write the I/O contract before picking a model:

- Input: `{user_query: str, account_id: str}`
- Output: `{answer: str, citations: list[str]}`
- Hard constraints: <2 s p95, must cite a UC source, English only.

Once that contract is fixed, model task selection (Ch. 3) and chain composition (Ch. 4) are mechanical. Skipping it is how candidates pick `text2text Generation` when the right answer is `Summarization` — both *can* produce a one-sentence gist; only one is the named NLP task category the exam asks for.
