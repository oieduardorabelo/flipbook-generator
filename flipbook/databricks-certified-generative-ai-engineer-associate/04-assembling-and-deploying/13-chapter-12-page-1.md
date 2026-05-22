## Chapter 12 — CI/CD for GenAI apps

### Page 12.1 — What changes vs classical ML

**Left column — three pipelines, not one**

A GenAI app has three artifacts that change on different cadences:

- **Code & chain.** Like normal software — branch, PR, build, test, deploy.
- **Vector Search index.** Data changes, schema rarely changes. CI must be able to (re)build, sync, and validate freshness.
- **Prompts.** Plain strings, but versioned independently of code so non-engineers can iterate.

Each gets its own promotion path. Mixing them — e.g. baking a prompt into code so a wording change requires a full release — is the most common anti-pattern.

**Right column — the promotion checklist**

- **Code.** Run unit tests on retrievers, parsers, and tools in isolation (mock the LLM). Then run small eval suites against `mlflow.evaluate(model_type="databricks-agent")`.
- **VS index.** In CI: create a *staging* index name on each PR, run `index.sync()`, assert `index.describe().status.ready == True`, run a recall@k test against a frozen query set.
- **Prompt.** Bump the version in MLflow Prompt Registry; move the `staging` alias; run eval; if green, move the `production` alias. (See Ch. 13.)
- **Component tests.** Test the retriever alone (recall on a labeled set), the prompt alone (golden completions on a fixed model), and the tool functions alone (deterministic units). End-to-end is the *integration* test, not the only test.
- **Model promotion.** UC alias swap (`set_registered_model_alias("...","prod",version=N)`) — endpoint reconfig is a one-liner, not a redeploy.
