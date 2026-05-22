## Chapter 5 — Putting it together (continued)

### Page 5.2 — Scaling to many customers

**Left column — what to template**

Don't hand-build each customer's stack. Define it as a Databricks Asset Bundle parameterised over `${var.customer}`:

```
bundle/
  resources/
    schemas.yml
    volumes.yml
    knowledge_assistant.yml
    apps/mcp-customer.yml
  resources/skills/
    customer-context/SKILL.md.tmpl
  targets/
    acme.yml
    globex.yml
    initech.yml
```

Onboarding a new customer becomes: copy a `targets/` file, set `customer: <name>`, run `databricks bundle deploy -t <name>`. You get the schema, volume, Knowledge Assistant, MCP App, and skill in one deploy. Off-boarding is the same shape in reverse — `bundle destroy -t <name>` removes the per-customer stack but leaves the Volume (audit-keepable) if you mark it `lifecycle: retain`.

**Right column — what to share across customers**

Not everything should be replicated:

- **Genie Code itself** — one workspace, shared. Per-customer behavior comes from the skills and MCPs that load conditionally.
- **Custom instructions** — write them as *general consulting conventions* (tone, deliverable formats, your tooling preferences). Put per-customer specifics in skills and `AGENTS.md`, not in the workspace-level instructions file.
- **Vector Search endpoint** — one endpoint, many indexes. Cheaper than per-customer endpoints.
- **Cross-customer tools** — one shared MCP server for things like *"summarize today's meeting,"* *"render a deck,"* *"format a status update."*

The 20-tool MCP cap means hard-replicating per customer doesn't scale past about 5–6 customers. Past that, collapse to one multi-tenant MCP and route by `customer=` argument — same data isolation through UC ACLs, fewer tool slots burned.
