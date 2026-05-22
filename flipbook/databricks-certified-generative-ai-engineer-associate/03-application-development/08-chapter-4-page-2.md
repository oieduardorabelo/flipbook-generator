### Page 4.2 — Reading a model card

**Left column — what a model card tells you**

Hugging Face / Databricks Marketplace model cards are the source of truth for selection:

- **Intended use & out-of-scope use.** Matches your task or it doesn't.
- **Training data.** Domain coverage, languages, recency cutoff.
- **Architecture & size.** Parameters, quantization variants, memory footprint.
- **Context length.** Hard upper bound on input + output combined.
- **Eval results.** Reported benchmarks — read with skepticism.
- **License.** Apache 2.0 vs Llama Community vs proprietary terms.
- **Limitations & bias.** Known failure modes the authors disclose.

**Right column — picking by metric, not vibe**

When experiments produce metrics, map them back to the task:

| Task | Primary metric |
|---|---|
| Classification | Accuracy / F1 |
| Extraction | Field-level precision/recall |
| Summarization | ROUGE, faithfulness, LLM-judge |
| Translation | BLEU, chrF |
| RAG Q&A | Answer correctness, groundedness, context precision |
| Code | pass@1 on HumanEval / SWE-bench |

The exam-style question — *"paragraph → one-sentence gist"* — is **summarization**. The right metric is faithfulness/ROUGE, the right model is small + cheap + fast. Don't pick a 70B model for a job a 7B will close.
