## Chapter 7 — Guardrails

### Page 7.1 — Input and output filtering

**Left column — defense in depth**

Guardrails sit at **four** points:

- **Pre-input.** Block prompt injection, abusive content, off-topic queries before the LLM sees them.
- **Retrieval.** Strip PII from indexed docs; tag sensitive sources.
- **Pre-output.** Llama Guard or a classifier on the model's draft response.
- **Post-output.** Final regex/PII redaction, length cap, JSON validation.

A failure at any layer should **fail closed** — return a safe template message, log the event.

**Right column — Databricks AI Gateway guardrails**

AI Gateway sits in front of any served endpoint and applies guardrails declaratively:

```python
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.serving import (
    AiGatewayConfig, AiGatewayGuardrails,
    AiGatewayGuardrailParameters, AiGatewayGuardrailPiiBehavior,
)

w.serving_endpoints.update_ai_gateway(
    name="my-endpoint",
    guardrails=AiGatewayGuardrails(
        input=AiGatewayGuardrailParameters(
            safety=True,
            pii=AiGatewayGuardrailPiiBehavior(behavior="BLOCK"),
            invalid_keywords=["competitor_x"],
        ),
        output=AiGatewayGuardrailParameters(safety=True),
    ),
)
```

Centralized, audited, swappable without redeploying the model.
