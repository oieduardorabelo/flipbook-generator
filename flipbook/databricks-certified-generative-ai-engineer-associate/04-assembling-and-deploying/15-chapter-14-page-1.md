## Chapter 14 — MCP servers in Mosaic AI

### Page 14.1 — Three flavors, one protocol

**Left column — the typology**

MCP (Model Context Protocol) is how an agent discovers and calls tools. Databricks supports three integration patterns:

- **Managed MCP servers.** Hosted by Databricks. UC Functions, Vector Search, and Genie spaces are exposed as MCP endpoints with no infra to run. Auth is handled by your workspace identity.
- **External (third-party) MCP servers.** Public servers (GitHub, Jira, Slack) reachable from the workspace. Credentials live in a Databricks **secret scope**; the agent reads them at call time. Never put API keys in code.
- **Custom MCP servers.** You write them — a Python server packaging your private tools. Deploy on Databricks Apps or any reachable host. Useful for org-specific systems (legacy CRMs, internal services).

All three speak the same protocol, so the agent code is identical across them — only the *registration* differs.

**Right column — wiring all three into an agent**

```python
from databricks_langchain.mcp import (
    DatabricksManagedMCPClient,
    DatabricksOAuthMCPClient,
    CustomMCPClient,
)

managed = DatabricksManagedMCPClient(
    server_url="https://<host>/api/2.0/mcp/functions/cat/sch",
)

external = DatabricksOAuthMCPClient(
    server_url="https://mcp.github.com",
    secret_scope="genai-prod",
    secret_key="github_pat",
)

custom = CustomMCPClient(
    server_url="https://my-app.databricksapps.com/mcp",
)

tools = (managed.list_tools()
       + external.list_tools()
       + custom.list_tools())

agent = create_tool_calling_agent(llm, tools, system_prompt)
```

The exam pattern: managed for UC Functions, external for SaaS APIs (with secrets), custom for in-house tools.
