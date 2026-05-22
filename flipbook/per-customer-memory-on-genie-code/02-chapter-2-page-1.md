## Chapter 2 — How you tell it about each customer

### Page 2.1 — Custom Instructions: global, then per-folder

**Left column — the two named files**

Genie Code reads two opt-in instruction files, plus any auto-discovered ones:

- **User instructions.** Click *Add instructions file* under User instructions; this creates `.assistant_instructions.md` in `/Users/<you>/`. *"These instructions are specific to you and are only applied to your interactions with the Assistant."*
- **Workspace instructions.** Admin-only `.assistant_workspace_instructions.md` in the `Workspace/` directory. *"Unless otherwise instructed, Genie Code generally prioritizes workspace instructions over user instructions."*

Both have a **4,000-character limit** and apply to *"every response it generates, including Inline Assistant, General Chat, Suggest Fix, Edit mode, and Agent mode"* — Quick Fix and Autocomplete are the only exceptions.

**Right column — auto-discovered files (the per-customer hook)**

The new auto-discovery is what makes per-folder scoping cheap. From the docs: *"When you open a notebook or file, Genie Code walks up the directory tree and injects the contents of any instruction files it finds into its context."*

Files picked up automatically:

- `AGENTS.md`
- `CLAUDE.md`

Put one at the root of each customer's working folder — for example `/Workspace/customers/acme/AGENTS.md` — and you get per-customer context for free, without UI clicks or admin setup. Same file format the rest of the agentic-coding ecosystem uses, so if you already maintain a `CLAUDE.md` locally (you do), it applies inside Genie Code with no rework.
