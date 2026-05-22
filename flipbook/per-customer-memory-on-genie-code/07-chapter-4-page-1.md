## Chapter 4 — How Genie Code reaches your customer agents

### Page 4.1 — MCP servers: managed and custom

**Left column — what's pluggable**

From the launch blog: *"Genie Code supports Model Context Protocol (MCP), an open standard that allows it to securely interact with your external tools, APIs, and documentation."*

Two flavors of MCP server connect to Genie Code in Agent mode:

- **Managed MCP servers** — ready-made, governed by UC AI Gateway. Cover Unity Catalog Functions, Vector Search indexes, and Genie Spaces with no hosting on your side.
- **Custom MCP servers** — your own, hosted as a Databricks App with a name starting with `mcp-`. This is how you expose a per-customer Knowledge Assistant (or any per-customer toolset) to Genie Code.

Both are *"secure by default and require clients to specify authentication"* — OAuth via UC AI Gateway, with Unity Catalog ACLs enforced on every call. The agent only sees tools and data the calling user is authorized for.

**Right column — limits and the per-customer pattern**

The hard cap: *"MCP access is limited to 20 tools across all servers."* That's the budget you spend per workspace.

A workable per-customer wiring:

- **1 custom MCP server per customer** — `mcp-acme`, `mcp-globex`, …
  - Wraps that customer's Knowledge Assistant endpoint
  - Adds UC Functions like `log_decision(customer, text)`, `search_transcripts(customer, q)`
- **1 shared managed MCP server** — for cross-customer tools (a generic Genie Space, generic UC Functions, search-the-web).

At ~3–5 tools per customer MCP server, you can support roughly 4–6 customers before hitting the 20-tool cap. Past that, collapse to one multi-tenant MCP server and route by argument (`customer='acme'`) — cheaper on the cap, weaker on isolation. Plan for which trade you want at year-two scale, not year-one.
