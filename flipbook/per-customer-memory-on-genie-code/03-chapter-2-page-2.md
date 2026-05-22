## Chapter 2 — How you tell it about each customer (continued)

### Page 2.2 — Agent Skills: one folder per customer

**Left column — what skills are**

Skills extend Genie Code in Agent mode with *"specialized capabilities for domain-specific tasks and workflows."* They live in either:

- `Workspace/.assistant/skills/<name>/SKILL.md`, or
- `/Users/<you>/.assistant/skills/<name>/SKILL.md`

Each skill is a folder containing a required `SKILL.md` plus any bundled scripts, examples, or reference docs.

The key distinction from instructions: *"Unlike custom instructions, which are applied globally, skills are loaded automatically and only in the relevant context. In Agent mode, Genie Code automatically loads skills when relevant, based on your request and the skill's description."* You can also force-load a skill by `@`-mentioning it.

**Right column — using skills for per-customer scoping**

This is the customization layer best suited to "one slot per customer." A workable layout:

```
Workspace/.assistant/skills/
  ├─ customer-acme-context/
  │   └─ SKILL.md     # glossary, schema map, SQL examples
  ├─ customer-globex-context/
  │   └─ SKILL.md
  └─ consultancy-runbook/
      └─ SKILL.md     # cross-customer process you reuse
```

Best practices from the docs:

- *"Keep skills focused"* — one task per skill, narrow scope.
- *"Use clear names and descriptions"* — Genie Code matches by description.
- *"Be explicit and example-driven"* — paste real SQL snippets.
- *"Version control your skills"* with Databricks Git folders.

Each skill's description is what Genie Code matches against, so name them like search queries: `customer-acme-context`, not `acme`.
