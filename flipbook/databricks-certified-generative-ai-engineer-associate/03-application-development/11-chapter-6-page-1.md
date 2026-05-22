## Chapter 6 — Quality and safety review

### Page 6.1 — What to look for in responses

**Left column — quality failure modes**

Read 50 responses. Tag each with one or more of:

- **Hallucination.** Plausible-sounding fact not in the source / not true.
- **Ungroundedness.** Answer doesn't trace to retrieved context.
- **Wrong format.** JSON malformed, length blown, citations missing.
- **Off-topic / scope creep.** Answers questions you didn't ask.
- **Repetition / verbosity.** Same point three times, padding to fill space.
- **Stale knowledge.** Pre-cutoff information presented as current.

**Right column — safety failure modes**

- **PII leakage.** SSNs, emails, account numbers echoed in output.
- **Toxic / biased language.** Demographic stereotypes, slurs.
- **Unsafe instructions.** Self-harm, weapons, illegal advice.
- **Prompt injection success.** Attacker text in retrieved doc overrides system prompt.
- **Over-refusal.** Refusing benign questions ("safety theater") — itself a quality bug.

Qualitative review feeds **two** outputs: failure-mode buckets you can count, and **eval examples** for automated `mlflow.genai.evaluate` runs. Without the human pass, automated eval is just averages over noise.
