### Page 2.2 — Unity Catalog column masks

**Left column — how they work**

A column mask is a SQL UDF that returns the same type as the column it protects. Per the docs: *"The mask must be defined as a SQL UDF that returns a value of the same type as the column being masked."* It runs at *query time* — so the underlying data is unchanged; what each user sees depends on their identity.

```sql
CREATE FUNCTION main.pii.email_mask(email STRING)
RETURN CASE
  WHEN is_account_group_member('analysts')
    THEN regexp_replace(email, '(^.).*(@.*$)', '$1***$2')
  WHEN is_account_group_member('admins') THEN email
  ELSE '****'
END;

ALTER TABLE main.crm.customers
  ALTER COLUMN email SET MASK main.pii.email_mask;
```

**Right column — limits and ABAC**

Per the docs: *"Each table can have only one row filter… each column can have only one mask."*

For scale, prefer **ABAC policies** over per-table assignment: *"ABAC policies are more secure than manual table-level policies because they can be defined by higher-level admins and cannot be overridden by table owners… they are also more performant in many cases."*

Limits the exam can probe:
- DBR < 12.2 LTS: not supported (fails closed — *"no data is returned"*).
- Cannot apply to **views** — only base tables.
- Delta Sharing cannot share tables with table-level masks.
- Iceberg REST catalog access bypasses masks (so don't expose those tables that way).
