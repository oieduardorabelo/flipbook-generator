### Page 4.3 — Hierarchical and parent-document chunking

**Left column — the "small chunks for retrieval, big chunks for context" trick**

Recursive splitters force a tradeoff: small chunks retrieve precisely but starve the LLM of context. Hierarchical / **parent-document** chunking sidesteps it:

- **Embed small** (200–400 tokens) for retrieval precision.
- **Return the parent** (1000–2000 tokens, or whole section) to the LLM at generation time.

Implementation: each child chunk carries a `parent_id` pointing to the larger chunk in another column or table. After vector retrieval, you `JOIN` back to fetch the parent text.

**Right column — when to use which**

| Strategy | Use when |
|---|---|
| Fixed-size | Prototyping; uniform corpus |
| Recursive char | Default for prose, mixed docs |
| Markdown / HTML aware | Structured docs with reliable headers |
| Semantic | Long-form narratives where topic shifts matter |
| Parent-document | LLM needs more context than retrieval needs |
| Sentence-window | Q&A on dense factual docs |

Two facts that show up in exam answers:

- **Chunk size must be ≤ embedding model max sequence length.** `bge-large-en-v1.5` = 512 tokens; pick a chunk size that fits with overlap.
- **Choose the strategy that respects the document's structure.** Code → split on functions; Markdown → split on headers; chat logs → split on turns. The advanced-retrieval objective rewards strategy/document fit.
