## Chapter 3 — The compaction toolkit

### Page 3.3 — Predictive Optimization (PO)

**Left column — what it is**

Generally available. PO runs three operations on Unity Catalog managed tables on a schedule it decides:

- `OPTIMIZE`
- `VACUUM`
- `ANALYZE`

Per the docs: *"Predictive optimization runs `ANALYZE`, `OPTIMIZE`, and `VACUUM` operations using serverless compute for jobs. Your account is billed for this compute using a serverless jobs SKU."*

This is the closest thing to "set it and forget it" for the small files problem on UC managed tables.

**Right column — eligibility and rollout**

- **UC managed tables only.** *"Predictive optimization does not run on the following table types: Tables loaded to a workspace as Delta Sharing recipients [and] External tables."*
- **Default-on for accounts created on or after Nov 11, 2024.**
- **Existing accounts:** *"Databricks began enabling existing accounts on May 7, 2025. This rollout is gradual and is expected to complete by April 2026."*

If you're on a non-UC table, on an external table, or in an account still mid-rollout, you fall back to OPTIMIZE + auto compaction on your schedule.
