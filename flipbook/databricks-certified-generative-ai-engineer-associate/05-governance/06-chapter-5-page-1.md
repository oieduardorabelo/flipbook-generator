## Chapter 5 — Output guardrails

### Page 5.1 — Llama Guard and the gateway policy

**Left column — what Llama Guard does**

Per the Databricks blog: *"Databricks currently uses Llama Guard 2-8B as the safety filter."* It's a fine-tuned Llama classifier that scores text against six default categories:

- Violence and Hate
- Sexual Content
- Criminal Planning
- Guns and Illegal Weapons
- Regulated or Controlled Substances
- Suicide & Self Harm

You can run it two ways: managed (flip the *Safety* toggle on an AI Gateway endpoint) or self-hosted (deploy from Marketplace onto a Provisioned Throughput endpoint and call it as a pre/post-processor).

**Right column — gateway guardrails config**

AI Gateway guardrails are configured per endpoint and run on **input**, **output**, or both. The shape:

```json
{
  "guardrails": {
    "input": {
      "safety": { "valid_topics": ["finance"] },
      "pii":    { "behavior": "BLOCK" },
      "invalid_keywords": ["password", "ssn"]
    },
    "output": {
      "safety": {},
      "pii": { "behavior": "MASK" }
    }
  }
}
```

PII behaviors: `BLOCK` rejects the request, `MASK` replaces with `<EMAIL>`, `<SSN>`, etc. Limits to remember: batch size ≤ 16, no streaming for output guardrails, no text-to-image, not supported on custom-model endpoints. All decisions land in **inference tables** for monitoring.
