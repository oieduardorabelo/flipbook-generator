### Page 9.2 — Rate limits and guardrails in practice

**Left column — rate limiting**

Limits can be set at three scopes:

- **Endpoint** — *"the maximum QPM or TPM that the entire endpoint can handle."*
- **User (Default)** — *"a default per-user rate limit that applies to all users."*
- **Custom** — *"Individual users or service principals. These take priority over user group custom rate limits."*

Constraint: *"A maximum of 20 rate limits and up to 5 group-specific rate limits can be specified on an endpoint."*

Configured via the serving UI or REST API:

```json
{
  "rate_limits": [
    {"calls": 100, "renewal_period": "minute", "key": "user"},
    {"calls": 1000, "renewal_period": "minute", "key": "endpoint"}
  ]
}
```

This is the cheapest way to cap a runaway agent loop or a misbehaving client from draining your token budget.

**Right column — guardrails and usage tracking**

**Safety filter**: *"Select Safety to enable safeguards to prevent your model from interacting with unsafe and harmful content."* It rejects unsafe inputs and outputs at the gateway, before they reach your model or your user.

**PII**: *"Select to Block or Mask PII data such as names, addresses, credit card numbers."* Block stops the request; Mask redacts and continues.

**Usage tables** are auto-shared: *"system.serving.endpoint_usage, which captures token counts; system.serving.served_entities, which stores metadata."*

For external models you can attach a `usage_context` parameter (`Map[String, String]`) to tag requests by team, feature, or tenant — the tag flows into `endpoint_usage` so you can chargeback by application.
