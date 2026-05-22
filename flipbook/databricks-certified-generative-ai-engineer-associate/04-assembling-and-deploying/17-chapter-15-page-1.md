## Chapter 15 — User-facing surfaces

### Page 15.1 — Databricks Apps, Slack, Teams, and the auth pattern that matters

**Left column — pick the surface for the audience**

- **Databricks Apps.** First-party hosted web apps (Streamlit, Gradio, Dash, Flask). Inherit workspace SSO, run as their own service principal, can be granted UC privileges. The default for internal tools and analyst-facing agents.
- **Slack / Teams bots.** Best for embedded conversational agents in collab tools. Implement as an external service that translates platform events into Model Serving calls. Use the platform's signing secret to validate inbound webhooks.
- **Custom web app.** Any framework that can call a REST endpoint — appropriate when the audience is external (customers) and SSO is not workspace-based.

The choice flows from *who is the user* and *where do they already work*.

**Right column — the auth pattern (exam-critical)**

When a Databricks App calls the agent endpoint, the request must be authenticated using the **App's service principal credentials**, *server-side* — never with a personal access token in the browser.

```python
# Inside the Databricks App backend
from databricks.sdk import WorkspaceClient
w = WorkspaceClient()  # picks up app SP creds automatically

resp = w.serving_endpoints.query(
    name="prod_ml-agents-support",
    inputs={"messages": [{"role": "user",
                          "content": user_msg}]},
)
return resp.predictions
```

Why it matters: a browser-side PAT leaks the user's full workspace permissions. App-SP server calls keep credentials in the backend and limit blast radius to the SP's grants.

For Slack/Teams: the same backend-only pattern, with the platform's signing secret used to authenticate the *inbound* webhook before the backend calls the agent.
