## Chapter 6 — Agent Bricks decision guide

### Page 6.3 — Information Extraction, and how to choose

**Left column — Information Extraction**

From the docs: *"Information Extraction transforms unstructured documents and text into key, structured insights using a defined schema."* Built on the `ai_extract` SQL function with a visual UI for customization.

Inputs: *"unstructured text, PDFs, images, or tables"* in UC volumes/tables. Outputs: structured rows matching a schema you define — by natural-language description, manual fields, or raw JSON.

Examples the docs name: *"extracting legal parties and terms from contracts," "extracting line items and payment terms from invoices," "pulling key details from medical records and notes."*

Limits: *"128k token max context length."* Two deployment paths: ad-hoc SQL via `ai_extract`, or a **Spark Declarative Pipeline** that runs on a schedule against new data. Schemas are versioned — *"Click Versions, then click Compare."*

**Right column — the three-way decision**

| Need | Pick |
|---|---|
| Q&A chatbot over docs, with citations | **Knowledge Assistant** |
| Coordinate multiple specialized agents/tools | **Multi-Agent Supervisor** |
| Turn unstructured docs into table rows | **Information Extraction** |

Decision rules:

- **Output is conversational text?** KA (one source) or Supervisor (many sources).
- **Output is structured rows?** Information Extraction.
- **One domain?** KA. **Many domains?** Supervisor.
- **Documents change often, end users ask freeform questions?** KA.
- **Documents arrive in batches, downstream is analytics?** Information Extraction with a Spark Declarative Pipeline.

When *none* of these fit (e.g., you need a custom tool loop, non-English, or fine-grained agent code), drop to the **Mosaic AI Agent Framework** and build it yourself with LangGraph/LangChain, OpenAI Agents SDK, or LlamaIndex on top.
