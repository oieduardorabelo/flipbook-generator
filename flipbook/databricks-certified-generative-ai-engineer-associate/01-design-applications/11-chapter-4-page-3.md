## Chapter 4 — Chain components and order

### Page 4.3 — Choosing chain shape from the I/O

**Left column — three shapes you'll be asked to pick**

- **Linear chain.** Retriever → prompt → LLM → parser. Fixed control flow. Pick when the question type is uniform and the answer always needs the same context source.
- **Tool-calling agent.** LLM with a list of tools; it decides which to call and when. Pick when *some* questions need retrieval, others need a SQL lookup, others none. Variable control flow.
- **Multi-agent system.** A supervisor coordinates specialized subagents. Pick when distinct domains need distinct prompts/data — e.g., billing vs. shipping vs. compliance. See Ch. 6.

The exam's signal: if the prompt mentions *"some questions need X and others need Y,"* it's a tool-calling agent or multi-agent. If it's *"every question needs the latest policy doc,"* it's a linear chain.

**Right column — what each component must declare**

For Section 4 deployment, each chain element shows up in the model signature:

- **Model flavor** — `langchain`, `pyfunc`, `openai`, `transformers`.
- **Embedding model** — endpoint name; locked to retriever's index.
- **Retriever** — index name + search kwargs.
- **Dependencies** — package versions in `requirements.txt`.
- **Input examples** — at least one realistic input dict.
- **Model signature** — typed input/output schema.

Designing the chain *with these in mind* avoids the rewrite when you log the model. The chain is the contract; everything else is plumbing.
