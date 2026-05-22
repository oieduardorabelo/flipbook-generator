import {
  createApp,
  createError,
  eventHandler,
  getQuery,
  readBody,
  setHeader,
  toWebHandler
} from "h3";
import type { Dirent } from "node:fs";
import { lstat, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import {
  basename,
  dirname,
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep
} from "node:path";
import { homedir } from "node:os";

type MarkdownFile = {
  type: "file";
  name: string;
  path: string;
  relativePath: string;
  size: number;
  modifiedAt: string;
};

type MarkdownDirectory = {
  type: "directory";
  name: string;
  path: string;
  relativePath: string;
  children: MarkdownNode[];
  fileCount: number;
};

type MarkdownNode = MarkdownDirectory | MarkdownFile;

type HighlightScope = "document" | "folder";

type SavedHighlight = {
  id: string;
  text: string;
  scope: HighlightScope;
  filePath: string;
  fileName: string;
  folderPath: string;
  createdAt: string;
};

type AppState = {
  lastPath: string;
  fontSize: number;
  completedFiles: string[];
  highlights: SavedHighlight[];
};

const markdownExtensions = new Set([".md", ".markdown"]);
const ignoredDirectories = new Set([
  ".cache",
  ".git",
  ".next",
  ".turbo",
  ".venv",
  "build",
  "dist",
  "node_modules",
  "venv"
]);
const defaultState: AppState = {
  lastPath:
    "/Users/oieduardorabelo/Desktop/flipbook/databricks-certified-generative-ai-engineer-associate",
  fontSize: 18,
  completedFiles: [],
  highlights: []
};
const stateFilePath = resolve(process.cwd(), "data/state.json");

const app = createApp();

app.use(
  "/api/state",
  eventHandler(async (event) => {
    if (event.method === "GET") {
      setHeader(event, "Cache-Control", "no-store");
      return readState();
    }

    if (event.method === "PUT" || event.method === "POST") {
      const state = normalizeState(await readBody(event));
      await writeState(state);
      setHeader(event, "Cache-Control", "no-store");
      return state;
    }

    throw createError({
      statusCode: 405,
      statusMessage: "Method not allowed"
    });
  })
);

app.use(
  "/api/scan",
  eventHandler(async (event) => {
    const targetPath = normalizePath(String(getQuery(event).path ?? ""));
    const targetStat = await safeStat(targetPath);

    if (!targetStat) {
      throw createError({ statusCode: 404, statusMessage: "Path not found" });
    }

    if (!targetStat.isDirectory()) {
      throw createError({
        statusCode: 400,
        statusMessage: "Path must be a directory"
      });
    }

    const warnings: string[] = [];
    const root = await scanDirectory(targetPath, targetPath, warnings);
    const files = flattenFiles(root);

    setHeader(event, "Cache-Control", "no-store");

    return {
      root,
      files,
      warnings
    };
  })
);

app.use(
  "/api/file",
  eventHandler(async (event) => {
    const filePath = normalizePath(String(getQuery(event).path ?? ""));

    if (!isMarkdownFile(filePath)) {
      throw createError({
        statusCode: 400,
        statusMessage: "Only markdown files can be read"
      });
    }

    const fileStat = await safeStat(filePath);

    if (!fileStat || !fileStat.isFile()) {
      throw createError({ statusCode: 404, statusMessage: "File not found" });
    }

    const content = await readFile(filePath, "utf8");

    setHeader(event, "Cache-Control", "no-store");

    return {
      path: filePath,
      name: basename(filePath),
      content,
      size: fileStat.size,
      modifiedAt: fileStat.mtime.toISOString()
    };
  })
);

const apiHandler = toWebHandler(app);
const port = Number(process.env.PORT ?? 3001);
const distRoot = resolve(process.cwd(), "dist");

Bun.serve({
  port,
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api")) {
      return apiHandler(request);
    }

    if (process.env.NODE_ENV === "production") {
      return serveStatic(url.pathname);
    }

    return new Response("Markdown Reader API. Open http://127.0.0.1:5173", {
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
});

console.log(`H3 API listening on http://127.0.0.1:${port}`);

function normalizePath(input: string) {
  const trimmed = input.trim();

  if (!trimmed) {
    throw createError({ statusCode: 400, statusMessage: "Path is required" });
  }

  const expanded = trimmed === "~" ? homedir() : trimmed.replace(/^~(?=\/)/, homedir());

  if (!isAbsolute(expanded)) {
    throw createError({
      statusCode: 400,
      statusMessage: "Path must be absolute"
    });
  }

  return resolve(expanded);
}

async function scanDirectory(
  directoryPath: string,
  rootPath: string,
  warnings: string[]
): Promise<MarkdownDirectory> {
  let entries: Dirent<string>[];

  try {
    entries = await readdir(directoryPath, { withFileTypes: true });
  } catch (error) {
    warnings.push(`Cannot read ${directoryPath}: ${describeError(error)}`);
    entries = [];
  }

  const children: MarkdownNode[] = [];

  for (const entry of entries.sort(compareDirents)) {
    const fullPath = join(directoryPath, entry.name);

    if (entry.isSymbolicLink()) {
      continue;
    }

    if (entry.isDirectory()) {
      if (ignoredDirectories.has(entry.name)) {
        continue;
      }

      const childDirectory = await scanDirectory(fullPath, rootPath, warnings);

      if (childDirectory.fileCount > 0) {
        children.push(childDirectory);
      }

      continue;
    }

    if (!entry.isFile() || !isMarkdownFile(fullPath)) {
      continue;
    }

    const fileStat = await safeStat(fullPath);

    if (!fileStat?.isFile()) {
      continue;
    }

    children.push({
      type: "file",
      name: entry.name,
      path: fullPath,
      relativePath: relative(rootPath, fullPath),
      size: fileStat.size,
      modifiedAt: fileStat.mtime.toISOString()
    });
  }

  return {
    type: "directory",
    name: basename(directoryPath) || directoryPath,
    path: directoryPath,
    relativePath: relative(rootPath, directoryPath),
    children,
    fileCount: children.reduce(
      (total, child) => total + (child.type === "file" ? 1 : child.fileCount),
      0
    )
  };
}

function flattenFiles(directory: MarkdownDirectory): MarkdownFile[] {
  return directory.children.flatMap((child) =>
    child.type === "file" ? [child] : flattenFiles(child)
  );
}

function isMarkdownFile(filePath: string) {
  return markdownExtensions.has(extname(filePath).toLowerCase());
}

function compareDirents(left: Dirent<string>, right: Dirent<string>) {
  if (left.isDirectory() !== right.isDirectory()) {
    return left.isDirectory() ? -1 : 1;
  }

  return left.name.localeCompare(right.name, undefined, {
    numeric: true,
    sensitivity: "base"
  });
}

async function safeStat(filePath: string) {
  try {
    const fileStat = await lstat(filePath);
    return fileStat.isSymbolicLink() ? null : fileStat;
  } catch {
    return null;
  }
}

async function serveStatic(pathname: string) {
  const decodedPath = decodeURIComponent(pathname);
  const clientPath = decodedPath === "/" ? "/index.html" : decodedPath;
  const filePath = resolve(distRoot, `.${clientPath}`);

  if (!filePath.startsWith(`${distRoot}${sep}`)) {
    return new Response("Forbidden", { status: 403 });
  }

  const file = Bun.file(filePath);

  if (await file.exists()) {
    return new Response(file, {
      headers: { "Content-Type": file.type || "application/octet-stream" }
    });
  }

  const indexFile = Bun.file(join(distRoot, "index.html"));

  if (await indexFile.exists()) {
    return new Response(indexFile, {
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  }

  return new Response("Build missing. Run bun run build first.", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
}

async function readState(): Promise<AppState> {
  try {
    const rawState = await readFile(stateFilePath, "utf8");
    const state = normalizeState(JSON.parse(rawState));
    await writeState(state);
    return state;
  } catch {
    await writeState(defaultState);
    return defaultState;
  }
}

async function writeState(state: AppState) {
  await mkdir(dirname(stateFilePath), { recursive: true });
  await writeFile(stateFilePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

function normalizeState(value: unknown): AppState {
  const input = isRecord(value) ? value : {};

  return {
    lastPath:
      typeof input.lastPath === "string" && input.lastPath.trim()
        ? input.lastPath
        : defaultState.lastPath,
    fontSize: clampFontSize(Number(input.fontSize) || defaultState.fontSize),
    completedFiles: uniqueStrings(input.completedFiles),
    highlights: normalizeHighlights(input.highlights)
  };
}

function normalizeHighlights(value: unknown): SavedHighlight[] {
  if (!Array.isArray(value)) return [];

  const byPathAndText = new Map<string, SavedHighlight>();

  for (const item of value) {
    if (!isRecord(item)) continue;

    const id = typeof item.id === "string" ? item.id : crypto.randomUUID();
    const text = typeof item.text === "string" ? item.text.trim() : "";
    const filePath = typeof item.filePath === "string" ? item.filePath : "";
    const fileName = typeof item.fileName === "string" ? item.fileName : basename(filePath);
    const folderPath = typeof item.folderPath === "string" ? item.folderPath : "";
    const createdAt =
      typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString();

    if (!text || !filePath) continue;

    byPathAndText.set(`${filePath}\n${text}`, {
      id,
      text,
      scope: "document",
      filePath,
      fileName,
      folderPath,
      createdAt
    });
  }

  return [...byPathAndText.values()];
}

function uniqueStrings(value: unknown) {
  return Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === "string"))]
    : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function clampFontSize(value: number) {
  return Math.min(48, Math.max(14, Math.round(value)));
}

function describeError(error: unknown) {
  return error instanceof Error ? error.message : "unknown error";
}
