## Chapter 5 — Multi-stage reasoning and tool order

### Page 5.2 — Ordering tools and reasoning patterns

**Left column — the patterns**

- **ReAct (reason + act).** Agent alternates *thought → tool call → observation → thought* until it has the answer. The default for tool-calling agents. Best when the number of steps isn't known up front.
- **Planner-Executor.** A planner LLM emits an explicit step list; an executor runs each step. Better when steps are expensive (calls to slow APIs) or must be auditable.
- **Sequential chain.** Hard-coded order. Use when you *know* the steps — e.g., always extract entities, always look them up, always summarize.

The exam objective is *"define and order tools that gather knowledge or take actions for multi-stage reasoning."* The grading signal: are *knowledge-gathering* tools called *before* *action-taking* tools? Look up the customer's account *before* you cancel their order. Retrieve the policy *before* you draft the reply.

**Right column — a worked ordering**

Insurance-claim agent. The naive ordering (alphabetical by tool name) is wrong:

```
WRONG: approve_claim → get_policy → get_claim_history → fraud_check
RIGHT: get_claim_history → get_policy → fraud_check → approve_claim
```

Three principles emerge:

1. **Read before write.** All knowledge-gathering tools come before any action tool.
2. **Cheap before expensive.** Vector lookups before LLM-judge calls before external API calls.
3. **Filtering before fanout.** A guardrail/eligibility check before tools that branch into many calls.

For a Supervisor (Ch. 6), the ordering is between *agents*, not raw tools — same principles apply, one level up.
