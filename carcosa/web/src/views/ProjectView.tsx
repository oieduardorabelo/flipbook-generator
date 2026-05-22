import { useEffect, useMemo, useRef, useState } from "react";
import { api, imageUrl } from "../api";
import type { Page, Project } from "../types";

interface Props {
  id: string;
}

export function ProjectView({ id }: Props) {
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [coverPrompt, setCoverPrompt] = useState("");
  const [chapterPrompts, setChapterPrompts] = useState<string[]>([""]);
  const [savingSystem, setSavingSystem] = useState(false);
  const [systemDraft, setSystemDraft] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const pollRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = async () => {
    try {
      const p = await api.getProject(id);
      setProject(p);
      setCoverPrompt((prev) =>
        prev || p.pages.find((x) => x.kind === "cover")?.prompt || prev,
      );
      setSystemDraft((prev) => (prev ? prev : p.systemPrompt));
      const existingChapters = p.pages
        .filter((x) => x.kind === "chapter")
        .sort((a, b) => a.index - b.index)
        .map((x) => x.prompt);
      if (existingChapters.length > 0) {
        setChapterPrompts((prev) => (prev.some((s) => s) ? prev : existingChapters));
      }
    } catch (err) {
      setError(String(err));
    }
  };

  useEffect(() => {
    load();
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const anyRunning = useMemo(
    () => project?.pages.some((p) => p.status === "running" || p.status === "pending"),
    [project],
  );

  useEffect(() => {
    if (anyRunning) {
      if (!pollRef.current) {
        pollRef.current = window.setInterval(load, 1200);
      }
    } else if (pollRef.current) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anyRunning]);

  if (error) return <div className="error">{error}</div>;
  if (!project) return <div className="muted">Loading…</div>;

  const cover = project.pages.find((p) => p.kind === "cover");
  const chapters = project.pages
    .filter((p) => p.kind === "chapter")
    .sort((a, b) => a.index - b.index);

  const onGenerateCover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coverPrompt.trim()) return;
    try {
      await api.generateCover(id, coverPrompt.trim());
      load();
    } catch (err) {
      setError(String(err));
    }
  };

  const onGenerateChapters = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompts = chapterPrompts.map((s) => s.trim()).filter(Boolean);
    if (prompts.length === 0) return;
    try {
      await api.generateChapters(id, prompts);
      load();
    } catch (err) {
      setError(String(err));
    }
  };

  const saveSystem = async () => {
    setSavingSystem(true);
    try {
      const p = await api.updateProject(id, { systemPrompt: systemDraft });
      setProject(p);
    } catch (err) {
      setError(String(err));
    } finally {
      setSavingSystem(false);
    }
  };

  const setChapterAt = (i: number, val: string) => {
    setChapterPrompts((prev) => {
      const next = [...prev];
      next[i] = val;
      return next;
    });
  };

  const addChapter = () => setChapterPrompts((p) => [...p, ""]);
  const removeChapter = (i: number) =>
    setChapterPrompts((p) => p.filter((_, idx) => idx !== i));

  const ingestMdFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) =>
      f.name.toLowerCase().endsWith(".md"),
    );
    if (files.length === 0) return;
    files.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
    );
    const texts = await Promise.all(files.map((f) => f.text()));
    setChapterPrompts((prev) => {
      const trimmed = [...prev];
      while (trimmed.length && !trimmed[trimmed.length - 1]?.trim()) trimmed.pop();
      return [...trimmed, ...texts];
    });
  };

  const onDropZoneDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setDragOver(true);
  };
  const onDropZoneDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };
  const onDropZoneDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) {
      await ingestMdFiles(e.dataTransfer.files);
    }
  };

  const coverDone = cover?.status === "done" && cover.imageFile;

  const onDeleteProject = async () => {
    const ok = window.confirm(
      `Delete "${project.name}"?\n\nThis removes the project and ${project.pages.length} generated image(s) from disk. This cannot be undone.`,
    );
    if (!ok) return;
    try {
      await api.deleteProject(id);
      location.hash = "#/";
    } catch (err) {
      setError(String(err));
    }
  };

  return (
    <section className="view project">
      <header className="project-head">
        <div>
          <h1>{project.name}</h1>
          <p className="muted">1080×1080 · {project.pages.length} pages</p>
        </div>
        <div className="head-actions">
          <a href="#/" className="btn">
            ← Dashboard
          </a>
          <button type="button" className="btn danger" onClick={onDeleteProject}>
            Delete project
          </button>
        </div>
      </header>

      <section className="block">
        <h2>System prompt</h2>
        <textarea
          rows={5}
          value={systemDraft}
          onChange={(e) => setSystemDraft(e.target.value)}
        />
        <div className="actions">
          <button
            className="btn"
            onClick={saveSystem}
            disabled={savingSystem || systemDraft === project.systemPrompt}
          >
            {savingSystem ? "Saving…" : "Save system prompt"}
          </button>
        </div>
      </section>

      <section className="block">
        <h2>Cover</h2>
        <form className="form" onSubmit={onGenerateCover}>
          <label className="field">
            <span>Cover prompt</span>
            <textarea
              rows={3}
              value={coverPrompt}
              onChange={(e) => setCoverPrompt(e.target.value)}
              placeholder="A lone figure looking up at the twin suns of Carcosa, ochre on black"
              required
            />
          </label>
          <div className="actions">
            <button type="submit" className="btn primary">
              {cover ? "Regenerate cover" : "Generate cover"}
            </button>
          </div>
        </form>
        {cover && <PageCard projectId={id} page={cover} onChange={load} />}
      </section>

      {coverDone && (
        <section className="block">
          <h2>Chapters</h2>
          <form className="form" onSubmit={onGenerateChapters}>
            <div
              className={`drop-zone${dragOver ? " is-over" : ""}`}
              onDragOver={onDropZoneDragOver}
              onDragLeave={onDropZoneDragLeave}
              onDrop={onDropZoneDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
            >
              <strong>Drop .md files here</strong> — each file becomes one chapter
              prompt (sorted by filename). Click to choose files.
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,text/markdown"
                multiple
                hidden
                onChange={async (e) => {
                  if (e.target.files) await ingestMdFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>
            {chapterPrompts.map((val, i) => (
              <div className="row" key={i}>
                <label className="field grow">
                  <span>Chapter {i + 1}</span>
                  <textarea
                    rows={2}
                    value={val}
                    onChange={(e) => setChapterAt(i, e.target.value)}
                    placeholder="Describe what happens / what we see on this page"
                  />
                </label>
                {chapterPrompts.length > 1 && (
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => removeChapter(i)}
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            <div className="actions space">
              <button type="button" className="btn" onClick={addChapter}>
                + Add chapter
              </button>
              <button type="submit" className="btn primary">
                Generate {chapterPrompts.filter((s) => s.trim()).length || ""} chapter(s)
                {" "}
                <span className="muted-inline">(max 5 in parallel)</span>
              </button>
            </div>
          </form>

          {chapters.length > 0 && (
            <div className="pages-grid">
              {chapters.map((p) => (
                <PageCard key={p.id} projectId={id} page={p} onChange={load} />
              ))}
            </div>
          )}
        </section>
      )}
    </section>
  );
}

function PageCard({
  projectId,
  page,
  onChange,
}: {
  projectId: string;
  page: Page;
  onChange?: () => void;
}) {
  const [retrying, setRetrying] = useState(false);
  const onRetry = async () => {
    setRetrying(true);
    try {
      await api.retryPage(projectId, page.id);
      onChange?.();
    } catch (err) {
      alert(`Retry failed: ${err}`);
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className={`page-card status-${page.status}`}>
      <div className="page-frame">
        {page.status === "done" && page.imageFile ? (
          <img src={imageUrl(projectId, page.imageFile)} alt="" />
        ) : page.status === "error" ? (
          <div className="page-state error-state">
            <div className="error-head">
              <strong>Error</strong>
              <button
                type="button"
                className="btn primary"
                onClick={onRetry}
                disabled={retrying}
              >
                {retrying ? "Retrying…" : "Retry"}
              </button>
            </div>
            <pre>{page.error}</pre>
          </div>
        ) : (
          <div className="page-state">
            <div className={page.status === "pending" ? "queued-dot" : "spinner"} />
            <span>
              {page.kind === "cover" ? "Cover" : `Chapter ${page.index}`} ·{" "}
              {page.status === "pending" ? "queued" : "rendering"}
            </span>
            {page.progress && <span className="progress-line">{page.progress}</span>}
          </div>
        )}
      </div>
      <div className="page-meta">
        <span className="tag">
          {page.kind === "cover" ? "Cover" : `Ch. ${page.index}`}
        </span>
        <p className="prompt">{page.prompt}</p>
      </div>
    </div>
  );
}
