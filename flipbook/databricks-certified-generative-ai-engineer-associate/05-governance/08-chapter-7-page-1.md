## Chapter 7 — Data source licensing

### Page 7.1 — Open vs commercial-restricted

**Left column — the license families**

Most public corpora carry one of:

- **CC-BY** — attribution only. Commercial AI training generally fine; you must credit the source.
- **CC-BY-SA** — attribution + share-alike (derivatives must use the same license). Risky for closed-weight commercial deployments because the "share-alike" obligation may attach to derivatives.
- **CC-BY-NC** — non-commercial only. **Cannot** be used in a corpus that feeds a commercial GenAI app. Per Creative Commons: *"the NonCommercial restriction… applies to all uses requiring permission under copyright"* — including the act of training, not just sharing the model.
- **CC-BY-ND** — no derivatives. CC's own guidance: *"CC-licensed work subject to the NoDerivatives restriction should not be used as training data."*
- **MIT / Apache 2.0** — fully permissive for code and (when applied to data) for commercial use.
- **Proprietary / ToS-restricted** — scraped sites, paywalled content, social platforms. Almost always off-limits without a license.

**Right column — the practical rule**

For a commercial GenAI app on Databricks:

| License        | Train on?       | RAG retrieval? |
|----------------|-----------------|----------------|
| CC-BY          | Yes (attribute) | Yes            |
| CC-BY-SA       | Caution         | Yes            |
| CC-BY-NC       | **No**          | **No**         |
| CC-BY-ND       | **No**          | Caution        |
| MIT / Apache 2 | Yes             | Yes            |
| Proprietary    | License first   | License first  |

Track licenses with **UC tags** (e.g., `license=cc-by-nc`) and use **lineage** to prove which sources fed which model. That's your audit story when legal asks.
