## Chapter 2 — How you tell it about each customer (continued)

### Page 2.3 — Chat mode vs Agent mode

**Left column — what each one does**

- **Chat mode** — single-turn Q&A with optional inline edits. Closer to the old Databricks Assistant experience. Skills do **not** load in Chat mode.
- **Agent mode** (the default) — multi-step planning, tool calling, file edits across a notebook, error recovery. From the docs: *"Genie Code offers specialized agentic experiences that can accelerate complex data work and handle multi-step tasks autonomously."*

Agent mode also runs proactively in the background. From the launch blog: *"Genie Code also operates as a proactive production agent. It monitors your Lakeflow pipelines and AI models in the background, triaging failures, handling routine DBR upgrades, and investigating anomalies."*

**Right column — what this means for per-customer setup**

Almost everything described in this flipbook — Skills, MCP, multi-step grounding over a customer's Volume — needs **Agent mode**. Chat mode skips the per-customer plumbing.

In daily use:

- Leave Agent mode on as the default.
- Use Chat for cheap one-offs where you don't need the customer's context (generic PySpark help, syntax lookups).
- Cost trade-off: Agent mode launches a serverless cluster on demand — see Chapter 6.

Practical implication: if a customer asks why Genie Code "didn't know about" their data after you onboarded a skill — first check it's running in Agent mode. Skills loaded in Chat mode get silently ignored.
