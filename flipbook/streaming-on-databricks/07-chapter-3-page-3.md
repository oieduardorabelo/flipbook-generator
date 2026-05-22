## Chapter 3 — Lakeflow Declarative Pipelines: the framework

### Page 3.3 — Expectations and quality

**Left column — inline expectations**

```python
@dp.table
@dp.expect("valid_email", "email IS NOT NULL")
def silver_users():
    return spark.read.table("bronze_events")...
```

Expectations attach data-quality predicates directly to the table definition. Metrics flow to the pipeline event log and the pipeline UI.

**Right column — failure modes (decorator names)**

- **`@dp.expect`** — *warn*: failing rows are kept; the violation is logged and counted.
- **`@dp.expect_or_drop`** — failing rows are dropped from the output.
- **`@dp.expect_or_fail`** — pipeline halts on any violation. Use sparingly.
- **`@dp.expect_all` / `_or_drop` / `_or_fail`** — multi-rule variants that accept a dict of `{name: predicate}`.

**Quarantine is not a built-in mode.** It's a pattern you build yourself: a second table that materializes the rows where the predicate is *false*, alongside the main table that drops or keeps them.
