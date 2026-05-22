## Chapter 1 — What changed

### Page 1.1 — Databricks Assistant is now Genie Code

**Left column — the rename**

In March 2026, Databricks rebranded the in-product copilot. From the release notes: *"Databricks Assistant is now Genie Code, with expanded agentic capabilities for autonomous, multi-step data tasks."*

It's the same surface — notebooks, SQL editor, dashboards, the file editor, Lakeflow — but with a different default behavior. Genie Code *"is an autonomous AI partner purpose-built for data work in Databricks"* and *"can autonomously carry out complex tasks such as building pipelines, debugging failures, shipping dashboards, and maintaining production systems."*

Two modes ship together: **Chat** (one-shot Q&A, like the old Assistant) and **Agent** (multi-step, autonomous). **Agent is the default.**

**Right column — what carried over**

The customization surface didn't get renamed. File names still use the old `.assistant_` prefix:

- `.assistant_instructions.md` — user-level
- `.assistant_workspace_instructions.md` — workspace-level
- `.assistant/skills/<name>/SKILL.md` — agent skills

What's new is auto-discovery. From the docs: *"Genie Code automatically discovers and reads AGENTS.md and CLAUDE.md files in your workspace. When you open a notebook or file, Genie Code walks up the directory tree and injects the contents of any instruction files it finds into its context."*

That last sentence is the cleanest lever for per-customer scoping — drop an `AGENTS.md` at the root of each customer's working directory and it loads automatically with zero UI clicks.
