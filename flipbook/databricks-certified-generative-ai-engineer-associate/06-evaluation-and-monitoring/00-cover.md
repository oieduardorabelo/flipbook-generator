# Evaluation and Monitoring on Databricks: Judges, Scorers, Traces, and Gateways

A flipbook of notes for **Section 6** of the Databricks Certified Generative AI Engineer Associate exam (guide live as of March 18, 2026).

The short version: GenAI quality work splits into two phases — **offline evaluation** before deploy, **online monitoring** after — and Databricks has a different tool for each, glued together by MLflow Tracing. This deck walks the surface area an exam item can land on.

Structure: **11 chapters, 15 pages**. Each page is designed for a two-column 1080x1080 slide layout.

> *A note on scope.* This covers the MLflow 3 / Mosaic AI Agent Framework era. MLflow 2 `mlflow.evaluate(model_type="databricks-agent")` still appears in older docs — the modern entry point is `mlflow.genai.evaluate(...)` with explicit `scorers=[...]`. The exam tests the modern surface.

The pages that earn their keep on the exam:
- **Ch 4** — which judges need ground truth (the most-tested distinction).
- **Ch 9** — AI Gateway's four pillars.
- **Ch 11** — SME rubrics and rater calibration (don't average disputes; align them).
