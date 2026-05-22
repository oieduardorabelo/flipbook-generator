import { useEffect, useState } from "react";
import { api } from "../api";
import type { Project } from "../types";

export function Dashboard() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    api
      .listProjects()
      .then(setProjects)
      .catch((e) => setError(String(e)));
  };
  useEffect(load, []);

  return (
    <section className="view">
      <h1>Dashboard</h1>
      <p className="muted">All your flipbook projects, rendered at 1080×1080.</p>
      {error && <div className="error">{error}</div>}
      {!projects && !error && <div className="muted">Loading…</div>}
      {projects && projects.length === 0 && (
        <div className="empty">
          <p>No projects yet.</p>
          <a href="#/new" className="btn primary">
            + Create your first flipbook
          </a>
        </div>
      )}
      {projects && projects.length > 0 && (
        <ul className="card-grid">
          {projects.map((p) => {
            const cover = p.pages.find(
              (pg) => pg.kind === "cover" && pg.status === "done" && pg.imageFile,
            );
            const total = p.pages.filter((pg) => pg.kind === "chapter").length;
            const done = p.pages.filter(
              (pg) => pg.kind === "chapter" && pg.status === "done",
            ).length;

            const onDelete = async (e: React.MouseEvent) => {
              e.preventDefault();
              e.stopPropagation();
              const ok = window.confirm(
                `Delete "${p.name}"?\n\nThis removes the project and ${p.pages.length} generated image(s) from disk. This cannot be undone.`,
              );
              if (!ok) return;
              try {
                await api.deleteProject(p.id);
                setProjects((prev) => (prev ? prev.filter((x) => x.id !== p.id) : prev));
              } catch (err) {
                setError(String(err));
              }
            };

            return (
              <li key={p.id} className="card">
                <button
                  type="button"
                  className="card-delete"
                  title="Delete project"
                  aria-label={`Delete ${p.name}`}
                  onClick={onDelete}
                >
                  ✕
                </button>
                <a href={`#/project/${p.id}`} className="card-link">
                  <div className="thumb">
                    {cover ? (
                      <img
                        src={`/api/projects/${p.id}/images/${cover.imageFile}`}
                        alt=""
                      />
                    ) : (
                      <div className="thumb-placeholder">no cover</div>
                    )}
                  </div>
                  <div className="card-body">
                    <div className="card-title">{p.name}</div>
                    <div className="card-meta">
                      {total === 0 ? "no chapters" : `${done}/${total} chapters`}
                    </div>
                  </div>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
