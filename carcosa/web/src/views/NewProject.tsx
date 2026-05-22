import { useState } from "react";
import { api } from "../api";

export function NewProject() {
  const [name, setName] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const project = await api.createProject({ name, systemPrompt });
      location.hash = `#/project/${project.id}`;
    } catch (err) {
      setError(String(err));
      setBusy(false);
    }
  };

  return (
    <section className="view">
      <h1>New flipbook project</h1>
      <p className="muted">
        Pick a name and define the visual system prompt that will steer every page.
      </p>
      <form onSubmit={submit} className="form">
        <label className="field">
          <span>Project name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="The Yellow King"
            required
          />
        </label>
        <label className="field">
          <span>System prompt (style direction, recurring characters, palette…)</span>
          <textarea
            rows={8}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="Pen-and-ink graphic novel, monochrome with a single ochre accent, brutalist panels, recurring protagonist with hooded cloak…"
          />
        </label>
        {error && <div className="error">{error}</div>}
        <div className="actions">
          <a href="#/" className="btn">
            Cancel
          </a>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? "Creating…" : "Create project"}
          </button>
        </div>
      </form>
    </section>
  );
}
