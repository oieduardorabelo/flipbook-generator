### Page 9.2 — Implementing the mitigation

**Left column — pipeline placement**

Mitigation lives in the **bronze → silver** layer of your medallion ingest, before the chunks ever reach the vector index:

```python
# silver layer: classify, then mitigate
from pyspark.sql import functions as F

bronze = spark.read.table("main.rag.bronze_docs")

scored = bronze.withColumn(
    "toxicity",
    F.expr("ai_classify(text, ARRAY('safe','toxic'))")
)

# 1) filter+remove the worst
clean = scored.filter("toxicity = 'safe'")

# 2) rewrite borderline (example using ai_query)
clean = clean.withColumn(
    "text",
    F.when(F.col("flag") == "biased",
           F.expr("ai_query('rewrite-endpoint', text)"))
     .otherwise(F.col("text"))
)

clean.write.mode("overwrite").saveAsTable("main.rag.silver_docs")
```

**Right column — what to log**

Whatever alternative you pick, log it. The audit story matters more than the perfect filter:

- **Per-record decision** — kept / filtered / rewritten / synthetic — written to a sidecar Delta table with the doc ID.
- **Source-level exclusion list** — which URIs / subreddits / vendors are blocked, with the policy reason.
- **Lineage tag** — UC tags on the silver table identifying the mitigation policy version (`mitigation_policy=v3`).

This pairs with Lakehouse Monitoring on the **inference table** so you can see whether the cleaned corpus actually reduced toxic outputs in production. If toxic completions stay flat after a corpus clean-up, the leak is in the model — not the data — and the guardrail (Ch. 5) becomes the right layer.
