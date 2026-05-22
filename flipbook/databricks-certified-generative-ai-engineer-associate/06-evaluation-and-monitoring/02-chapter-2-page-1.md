## Chapter 2 — Picking a model with numbers

### Page 2.1 — Quantitative LLM metrics

**Left column — language metrics**

Before you compare two LLMs you have to agree on what "better" means. The classic quantitative metrics:

- **Perplexity** — how surprised the model is by held-out text. Lower is better. Useful for *base* model comparison; misleading for fine-tuned chat models.
- **ROUGE** — n-gram overlap with a reference. Recall-oriented. Standard for summarisation.
- **BLEU** — n-gram precision against references. Standard for translation.
- **Exact match / answer similarity** — string-equal or embedding-similar to a gold answer. Requires ground truth.
- **MMLU, HELM, MT-Bench** — public benchmark suites for general capability comparison across model sizes.

These are *content-quality* signals. They're cheap, deterministic, and reproducible — which is why they show up in model cards.

**Right column — operational metrics**

Content quality is half the picture. The other half is what the model costs to run:

- **Latency** — p50 / p95 time-to-first-token and total time.
- **Throughput** — tokens-per-second the endpoint can sustain.
- **Cost-per-token** — input + output dollars per million tokens.
- **Context window** — how much you can stuff in.

A 70B model with 2× the MMLU but 5× the latency and 10× the cost may still lose. The model selection question on the exam usually reduces to: *given these metrics, which model meets the SLA at the lowest cost*.
