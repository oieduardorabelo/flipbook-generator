## Chapter 5 — Putting it together

### Page 5.1 — One customer, end to end

**Left column — the artifacts**

For a single customer (Acme), the per-customer artifacts you build once:

1. **Schema + Volume**
   - `main.customer_acme` (UC schema)
   - `main.customer_acme.knowledge` (UC volume)

2. **Knowledge Assistant**
   - One Agent Bricks Knowledge Assistant pointed at the volume
   - Deployed as a serving endpoint

3. **Custom MCP Server**
   - Databricks App named `mcp-acme`
   - Tools: `ask_acme(q)`, `log_decision(text)`, `search_transcripts(q)`

4. **Agent Skill**
   - `.assistant/skills/customer-acme-context/SKILL.md`
   - Describes when Genie Code should invoke the `mcp-acme` tools
   - Contains the customer glossary, table conventions, common SQL patterns

5. **Per-folder context**
   - `Workspace/customers/acme/AGENTS.md` for free-form notes Genie Code auto-loads

**Right column — a request, traced**

What happens when you, working in a notebook under `/customers/acme/`, ask Genie Code *"Draft a follow-up about Acme's ingestion SLA decision."*

1. Genie Code walks up the directory tree, finds `AGENTS.md` for Acme, and injects it. It also loads your `.assistant_instructions.md`.
2. Skill match: the description on `customer-acme-context` matches the prompt → Genie Code loads the skill into context.
3. The skill instructs it to call the `mcp-acme.search_transcripts` tool.
4. MCP routes the call through UC AI Gateway (OAuth, ACL check) → Acme's Knowledge Assistant.
5. Knowledge Assistant runs semantic search over the customer's Vector Search index.
6. Returns top-k document chunks with file paths and citations.
7. Genie Code drafts a follow-up grounded in those chunks and inserts it into your notebook with sources cited inline.

That's the sequence in `databricks-customer-agent-sequence.excalidraw`, in prose.
