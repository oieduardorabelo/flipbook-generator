## Chapter 9 — Problematic text mitigation

### Page 9.1 — Five alternatives to choose from

**Left column — the menu**

When a data source feeding a GenAI app contains problematic text — toxic language, biased phrasing, copyrighted snippets, off-topic noise — the exam expects you to *recommend an alternative*. Five named approaches:

1. **Filter and remove.** Drop offending records entirely. Highest precision; loses context, can shrink corpus below useful size.
2. **Rewrite / paraphrase.** Use an LLM (or rules) to rephrase the offending passage while preserving information. Preserves coverage; introduces cost and a small risk of meaning drift.
3. **Exclude from corpus (source-level).** Don't ingest the offending source at all (e.g., drop a flagged subreddit). Cleanest for licensing risk.
4. **Label and route.** Tag the record with a sensitivity flag; let the retrieval layer or guardrail route around it for some users.
5. **Replace with synthetic.** Generate a clean synthetic substitute that carries the same statistical signal. Useful when you need volume but not specifics.

**Right column — choosing between them**

The right answer depends on *why* the text is problematic:

| Reason            | Best alternative      |
|-------------------|-----------------------|
| Toxic / harmful   | Filter and remove     |
| Biased phrasing   | Rewrite / paraphrase  |
| License risk      | Exclude from corpus   |
| Sensitive but OK  | Label and route       |
| Sparse + sensitive| Replace with synthetic|

Watch for the trap of "just rely on the output guardrail". A poisoned corpus is upstream of the guardrail; the guardrail handles the *model's* output, not the *retrieval's* poison. Fix it at ingest.
