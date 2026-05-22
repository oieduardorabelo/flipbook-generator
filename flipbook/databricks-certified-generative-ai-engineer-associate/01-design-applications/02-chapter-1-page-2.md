## Chapter 1 — Business goal to pipeline I/O

### Page 1.2 — When the gap is data, not the model

**Left column — diagnose the missing input**

The Section 1 sample question (auto-parts assistant) is the canonical exam pattern. The app answered orders/billing well but failed on shipping/arrival dates. The trap answers add a vector store of *policies* or fine-tune the model. The correct answer adds a **feature store table keyed on `transaction_id` populated with invoice data and expected delivery date**.

The lesson: when the failure mode is *factual freshness keyed on an ID the user already provides*, the missing pipeline input is structured data, not unstructured retrieval. RAG is wrong; a lookup tool is right.

**Right column — heuristics for pipeline I/O**

- **Question is open-ended over docs?** Unstructured retrieval (vector search). RAG chain.
- **Question keys on an ID the user provides?** Structured lookup (UC function, feature table). Tool-calling agent.
- **Question requires reasoning across both?** Multi-tool agent or Multi-Agent Supervisor.
- **Output is rows, not prose?** `ai_extract` or Information Extraction (Ch. 6).
- **Output must match a schema strictly?** Structured outputs / response_format JSON (Ch. 2).

Translate the goal into a sentence of the form *"Given X, return Y, grounded in Z, within latency L."* If you can't fill all four slots, the design is not done.
