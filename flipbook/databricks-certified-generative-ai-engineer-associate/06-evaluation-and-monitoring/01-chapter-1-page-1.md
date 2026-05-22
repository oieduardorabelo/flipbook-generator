## Chapter 1 — Two phases, two toolchains

### Page 1.1 — Evaluation vs monitoring

**Left column — the framing**

GenAI quality work splits cleanly into two phases:

- **Evaluation** is *offline* and *pre-deploy*. You take a curated dataset, run your agent or LLM against it, and score the outputs with judges and scorers. The unit of work is a run; the goal is to decide whether a model, prompt, or retriever change is better than the last one.
- **Monitoring** is *online* and *post-deploy*. Real production traffic flows through a serving endpoint; inference tables capture every request and response; scheduled scorers re-run the *same* judges on a sample.

The same MLflow scorer can be used in both phases — that's the integration story Databricks pushes:

> *"production monitoring can reuse the same judges and scorers, ensuring consistent evaluation throughout the application lifecycle."*

**Right column — what each measures**

| Phase | Inputs | Typical metrics |
|---|---|---|
| Evaluation | curated set + ground truth | correctness, retrieval sufficiency, groundedness |
| Monitoring | live traces | volume, latency, cost, safety, groundedness, user feedback |

Evaluation tells you *should I ship this*. Monitoring tells you *is the version I shipped still good*.

The thing tying them together is **MLflow Tracing** (Ch 6) — every request, dev or prod, becomes a trace, and a trace is the canonical input to every scorer.
