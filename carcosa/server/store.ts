import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { nanoid } from "nanoid";

export interface Page {
  id: string;
  kind: "cover" | "chapter";
  index: number;
  prompt: string;
  status: "pending" | "running" | "done" | "error";
  imageFile?: string;
  error?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  systemPrompt: string;
  createdAt: number;
  updatedAt: number;
  pages: Page[];
}

export interface DBShape {
  projects: Project[];
}

const DATA_ROOT = join(process.cwd(), "data");
const DB_FILE = join(DATA_ROOT, "db.json");
export const IMAGES_ROOT = join(DATA_ROOT, "images");

let writing: Promise<void> = Promise.resolve();

async function ensureDirs() {
  if (!existsSync(DATA_ROOT)) await mkdir(DATA_ROOT, { recursive: true });
  if (!existsSync(IMAGES_ROOT)) await mkdir(IMAGES_ROOT, { recursive: true });
}

async function readDB(): Promise<DBShape> {
  await ensureDirs();
  if (!existsSync(DB_FILE)) {
    return { projects: [] };
  }
  try {
    const raw = await readFile(DB_FILE, "utf8");
    return JSON.parse(raw) as DBShape;
  } catch {
    return { projects: [] };
  }
}

async function writeDB(db: DBShape): Promise<void> {
  writing = writing.then(async () => {
    await ensureDirs();
    await mkdir(dirname(DB_FILE), { recursive: true });
    await writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  });
  return writing;
}

export async function listProjects(): Promise<Project[]> {
  const db = await readDB();
  return [...db.projects].sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<Project | undefined> {
  const db = await readDB();
  return db.projects.find((p) => p.id === id);
}

export async function createProject(input: {
  name: string;
  systemPrompt: string;
}): Promise<Project> {
  const db = await readDB();
  const now = Date.now();
  const project: Project = {
    id: nanoid(10),
    name: input.name.trim() || "Untitled flipbook",
    systemPrompt: input.systemPrompt,
    createdAt: now,
    updatedAt: now,
    pages: [],
  };
  db.projects.push(project);
  await writeDB(db);
  await mkdir(projectImageDir(project.id), { recursive: true });
  return project;
}

export async function updateProject(
  id: string,
  patch: Partial<Pick<Project, "name" | "systemPrompt">>,
): Promise<Project | undefined> {
  const db = await readDB();
  const p = db.projects.find((x) => x.id === id);
  if (!p) return undefined;
  if (patch.name !== undefined) p.name = patch.name;
  if (patch.systemPrompt !== undefined) p.systemPrompt = patch.systemPrompt;
  p.updatedAt = Date.now();
  await writeDB(db);
  return p;
}

export async function deleteProject(id: string): Promise<boolean> {
  const db = await readDB();
  const before = db.projects.length;
  db.projects = db.projects.filter((p) => p.id !== id);
  if (db.projects.length === before) return false;
  await writeDB(db);
  await rm(projectImageDir(id), { recursive: true, force: true });
  return true;
}

export async function upsertPage(
  projectId: string,
  page: Page,
): Promise<Project | undefined> {
  const db = await readDB();
  const p = db.projects.find((x) => x.id === projectId);
  if (!p) return undefined;
  const idx = p.pages.findIndex((x) => x.id === page.id);
  page.updatedAt = Date.now();
  if (idx === -1) p.pages.push(page);
  else p.pages[idx] = page;
  p.pages.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "cover" ? -1 : 1;
    return a.index - b.index;
  });
  p.updatedAt = Date.now();
  await writeDB(db);
  return p;
}

export function newPage(input: {
  kind: Page["kind"];
  index: number;
  prompt: string;
}): Page {
  const now = Date.now();
  return {
    id: nanoid(10),
    kind: input.kind,
    index: input.index,
    prompt: input.prompt,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };
}

export function projectImageDir(projectId: string): string {
  return join(IMAGES_ROOT, projectId);
}
