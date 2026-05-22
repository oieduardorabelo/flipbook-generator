## Chapter 6 — Agent Bricks decision guide

### Page 6.2 — Multi-Agent Supervisor

**Left column — what it is, verbatim**

The Supervisor Agent *"coordinates Genie Spaces, agent endpoints, Unity Catalog functions, MCP servers, and custom agents to work together"* on complex tasks. It *"uses advanced AI orchestration patterns to manage agent interactions, task delegation, and result synthesis."*

It *"builds the system for you and lets you improve it over time with human feedback,"* and ships with *"built-in access controls, so that its end users only access the subagents and data they have access to."*

Tools (subagents) are added/removed via the SDK. As of March 2026, Supervisor supports **long-running task mode**, which *"automatically breaks complex tasks into multiple request/response cycles using task continuation to avoid timeouts."*

**Right column — when to pick it**

Docs-named use cases:
- *"Market analysis and insights by searching research reports and usage data."*
- *"Answering questions about internal processes and automating ticket backlogs."*
- *"Accelerating customer service through policy, FAQ, and account question responses."*

The signal in an exam scenario:

- Multiple distinct domains (billing, policy, fraud) each with their own data.
- A mix of agent endpoints + Genie Spaces + UC functions + MCP servers.
- Need access controls per subagent / per user.
- One unified endpoint for the front-end.

**Pick Supervisor when:** the problem is *coordination across systems already built*, not Q&A over one corpus and not field extraction.

A constraint to know: *"Only English is supported"* and (for KA-built subagents) *"Only agent endpoints created through Knowledge Assistant are supported."*
