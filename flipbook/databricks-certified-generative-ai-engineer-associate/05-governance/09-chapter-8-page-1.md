## Chapter 8 — Model licensing

### Page 8.1 — Open weights are not open source

**Left column — the three buckets**

- **Permissive open source (Apache 2.0, MIT).** Mistral 7B, Mixtral, Gemma 4, Phi. *"Allows users to do whatever they like with the [weights], provided they log any major changes."* Apache 2.0 adds an explicit patent grant — important for enterprise legal review. Fine-tuned derivatives can be sold without disclosure obligations.
- **Open-weight community licenses (Llama).** Permissive *with conditions*. The Llama 3/4 Community License grants commercial rights *unless* you cross the **700M monthly-active-users** threshold — at which point you must request a license from Meta. You also must display "Built with Llama" on commercial products and prefix derivatives with "Llama". Cannot use Llama outputs to improve competing LLMs.
- **Proprietary / API-only (OpenAI, Anthropic).** No weights distributed; usage governed by ToS and Usage Policies. You don't host, you call. Restrictions cover competing-model training, regulated content, and PII handling.

**Right column — exam-relevant gotchas**

- **MNPL (Mistral Non-Production License).** Mistral Large and Codestral default to MNPL — *non-production only*. Must negotiate a commercial license to deploy. Easy trap: assuming "Mistral = Apache 2.0" for *all* their models.
- **"No competing model" clauses.** Llama, OpenAI, Anthropic all forbid using outputs to train rival foundation models. Affects synthetic-data pipelines.
- **Attribution carry-through.** Apache 2.0 wants change logs; Llama wants the "Built with Llama" mark. Bake these into release notes, not lawyer's email.
- **Fine-tuned weights inherit the base license.** Fine-tuning a Llama model does not launder the license.
