## Chapter 4 — LLM selection

### Page 4.1 — The five attributes

**Left column — the trade space**

Every LLM choice trades five attributes:

- **Quality.** Benchmarks (MMLU, HumanEval, GSM8K) plus task-specific eval.
- **Latency.** First-token + per-token time. Streaming hides some of this.
- **Cost.** $/1M input tokens + $/1M output tokens; output is usually 3–5× input.
- **Context window.** Tokens of input the model can ingest in one call.
- **Licensing / data residency.** Open-weight vs proprietary; region pinning.

A summarization task (paragraph → one-sentence gist) does **not** need a frontier model — it needs short context, low cost, and fast tokens.

**Right column — Databricks Foundation Model APIs**

Two serving modes on Databricks:

- **Pay-per-token.** Hosted Llama, DBRX, Mixtral, Claude — instant, billed per token.
- **Provisioned throughput.** Reserved capacity for production SLOs; predictable latency.
- **External models.** Proxy OpenAI/Anthropic/Gemini through AI Gateway for unified logging, rate limits, guardrails.

Pick **pay-per-token** for prototyping and bursty traffic, **provisioned throughput** when latency variance breaks SLOs, **external** when only a third-party model meets the quality bar.
