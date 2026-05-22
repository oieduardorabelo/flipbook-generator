## Chapter 11 — SME feedback loops

### Page 11.1 — Rubrics and rater calibration

**Left column — when SMEs disagree**

A scenario the exam plants verbatim: four SMEs review the same agent response and give four different ratings. What do you do?

Wrong answers (the obvious traps):
- **Average their scores.** Hides the disagreement; produces a fake consensus.
- **Exclude the disputed examples.** Throws out the *most informative* training data — the hard cases.
- **Replace SMEs with an LLM judge.** The judge isn't aligned to your domain yet — that's exactly what SMEs are for.

The right answer:

> Define clear rubrics. Calibrate the SMEs against the rubric. Use the *aligned* judgments as ground truth in `mlflow.genai.evaluate()`.

**Right column — what a rubric looks like**

A rubric is a written specification that turns subjective judgement into a yes/no or graded decision. For "is this response correct?":

- **Pass:** answer states the correct figure, cites the source document, no hedging on factual claims.
- **Fail:** any factual error, missing citation, or hallucinated source.
- **Edge cases:** numerical answers within ±1% are Pass; outside are Fail.

Calibration drill: pick 20 examples, all SMEs rate independently, compute pairwise agreement (Cohen's κ or simple % agreement). If agreement is low, *the rubric is ambiguous*, not the SMEs. Edit the rubric, repeat. Stop when agreement clears your bar (κ ≥ 0.8 is a common target).

Databricks frames the goal explicitly: domain expert evaluations help *"define what high-quality responses look like for your specific use case and are invaluable for aligning LLM judges with nuanced business requirements."*
