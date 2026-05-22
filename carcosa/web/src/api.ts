import type { Project, Page } from "./types";

async function jfetch<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!r.ok) {
    const text = await r.text().catch(() => "");
    throw new Error(`${r.status} ${r.statusText}${text ? ` — ${text}` : ""}`);
  }
  return r.json() as Promise<T>;
}

export const api = {
  listProjects: () =>
    jfetch<{ projects: Project[] }>("/api/projects").then((d) => d.projects),

  getProject: (id: string) =>
    jfetch<{ project: Project }>(`/api/projects/${id}`).then((d) => d.project),

  createProject: (input: { name: string; systemPrompt: string }) =>
    jfetch<{ project: Project }>("/api/projects", {
      method: "POST",
      body: JSON.stringify(input),
    }).then((d) => d.project),

  updateProject: (id: string, patch: { name?: string; systemPrompt?: string }) =>
    jfetch<{ project: Project }>(`/api/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }).then((d) => d.project),

  deleteProject: (id: string) =>
    jfetch<{ ok: boolean }>(`/api/projects/${id}`, { method: "DELETE" }),

  generateCover: (id: string, prompt: string) =>
    jfetch<{ page: Page }>(`/api/projects/${id}/cover`, {
      method: "POST",
      body: JSON.stringify({ prompt }),
    }).then((d) => d.page),

  generateChapters: (id: string, prompts: string[]) =>
    jfetch<{ pages: Page[] }>(`/api/projects/${id}/chapters`, {
      method: "POST",
      body: JSON.stringify({ prompts }),
    }).then((d) => d.pages),

  retryPage: (id: string, pageId: string) =>
    jfetch<{ page: Page }>(`/api/projects/${id}/pages/${pageId}/retry`, {
      method: "POST",
    }).then((d) => d.page),
};

export function imageUrl(projectId: string, file: string) {
  return `/api/projects/${projectId}/images/${file}`;
}
