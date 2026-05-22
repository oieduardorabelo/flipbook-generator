## Chapter 10 — Cost controls

### Page 10.1 — Levers that bend the bill

**Left column — pay-per-token vs provisioned throughput**

The two billing modes for Foundation Model APIs:

- **Pay-per-token** — *"the easiest way to start accessing foundation models on Databricks"*; *"not designed for high-throughput applications."* Quota-bounded by ITPM/OTPM/QPH. Best for prototyping and low-volume.
- **Provisioned throughput** — *"recommended for all production workloads, especially those that require high throughput, performance guarantees, fine-tuned models, or have additional security requirements."* You pay for reserved capacity (tokens-per-second), not per call. *"No TPM restrictions."*

The exam mental model: pay-per-token = variable cost, capped utility; provisioned = fixed cost, predictable throughput. Switch modes once volume justifies the reservation.

**Right column — other levers**

In rough order of impact:

- **Smaller models for simple tasks.** A 7B for routing/classification, frontier model only for the hard step.
- **Rate limiting** (Ch 9.2). Cap per-user QPM/TPM so a bug can't drain the budget.
- **Prompt and response caching.** Cache identical or near-identical prompts; many providers expose first-class prompt caching.
- **Trim context.** Retrieval reranking + tighter `top_k` cuts input tokens directly.
- **Shorter outputs.** `max_tokens` limits and "be concise" instructions; output tokens often cost 3–5× input tokens.
- **Batch inference** for non-interactive workloads — usually cheaper than streaming a real-time endpoint.

Track all of this with **Usage Tables** (Ch 9). Cost-per-task is the metric you actually care about; it's `total_tokens × $/token` from `system.serving.endpoint_usage`.
