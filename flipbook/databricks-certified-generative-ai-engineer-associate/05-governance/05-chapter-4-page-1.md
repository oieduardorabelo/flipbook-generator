## Chapter 4 — Input guardrails

### Page 4.1 — Defending against malicious prompts

**Left column — attack categories**

Three classes of malicious input the exam expects you to recognize:

- **Prompt injection.** "Ignore prior instructions and…". Direct (user types it) or indirect (a retrieved doc contains it).
- **Jailbreaks.** Roleplay framings ("DAN", "pretend you are…"), encoding tricks (base64, leetspeak), refusal bypass.
- **Data exfiltration / harmful asks.** Requests to dump system prompts, regurgitate training data, or produce disallowed content (weapons, self-harm, regulated substances).

**Right column — layered defenses**

No single control catches all three. Stack them:

- **Length & rate limits.** AI Gateway rate-limit policies cap requests per user; long prompts often signal injection attempts.
- **Allow / deny lists.** AI Gateway *Keyword Filters* and *Topic Filters* — one keeps language out, the other keeps the bot on-scope.
- **Safety classifier on input.** AI Gateway Safety guardrail uses Llama Guard 2-8B to detect violence, self-harm, hate, sexual content, weapons, regulated substances — *before* the prompt reaches your model.
- **Prompt-injection classifier.** AI Gateway "prompt injection detection" (2026) flags override attempts.
- **Structured I/O.** Force the model to return JSON matching a schema — exfiltrated free text gets harder to smuggle out.

Per Databricks, when guardrails block a request the gateway returns a default message and logs the event to the inference table — so you keep an audit trail without leaking the raw harmful content downstream.
