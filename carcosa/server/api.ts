import {
  createApp,
  createRouter,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseStatus,
  setHeader,
  createError,
} from "h3";
import { createReadStream, existsSync } from "node:fs";
import { basename, join } from "node:path";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import {
  createProject,
  deleteProject,
  getProject,
  IMAGES_ROOT,
  listProjects,
  newPage,
  Page,
  projectImageDir,
  updateProject,
  upsertPage,
} from "./store.js";
import { generateImage } from "./codex.js";

/** In-memory live progress per page id. Cleared on done/error. */
const progressByPageId = new Map<string, string>();

function setPageProgress(pageId: string, message: string) {
  progressByPageId.set(pageId, message);
}
function clearPageProgress(pageId: string) {
  progressByPageId.delete(pageId);
}
function attachProgress<T extends { pages: Page[] }>(project: T): T {
  for (const p of project.pages) {
    const msg = progressByPageId.get(p.id);
    if (msg && (p.status === "running" || p.status === "pending")) {
      (p as Page & { progress?: string }).progress = msg;
    }
  }
  return project;
}

export function createApiApp() {
  const app = createApp();
  const router = createRouter();

  router.get(
    "/api/health",
    defineEventHandler(() => ({ ok: true })),
  );

  router.get(
    "/api/projects",
    defineEventHandler(async () => {
      const projects = (await listProjects()).map(attachProgress);
      return { projects };
    }),
  );

  router.post(
    "/api/projects",
    defineEventHandler(async (event) => {
      const body = await readBody<{ name?: string; systemPrompt?: string }>(event);
      const project = await createProject({
        name: body?.name ?? "",
        systemPrompt: body?.systemPrompt ?? "",
      });
      setResponseStatus(event, 201);
      return { project };
    }),
  );

  router.get(
    "/api/projects/:id",
    defineEventHandler(async (event) => {
      const id = getRouterParam(event, "id")!;
      const project = await getProject(id);
      if (!project) throw createError({ statusCode: 404, statusMessage: "Not found" });
      return { project: attachProgress(project) };
    }),
  );

  router.patch(
    "/api/projects/:id",
    defineEventHandler(async (event) => {
      const id = getRouterParam(event, "id")!;
      const body = await readBody<{ name?: string; systemPrompt?: string }>(event);
      const project = await updateProject(id, body ?? {});
      if (!project) throw createError({ statusCode: 404, statusMessage: "Not found" });
      return { project };
    }),
  );

  router.delete(
    "/api/projects/:id",
    defineEventHandler(async (event) => {
      const id = getRouterParam(event, "id")!;
      const ok = await deleteProject(id);
      if (!ok) throw createError({ statusCode: 404, statusMessage: "Not found" });
      return { ok: true };
    }),
  );

  router.post(
    "/api/projects/:id/cover",
    defineEventHandler(async (event) => {
      const id = getRouterParam(event, "id")!;
      const body = await readBody<{ prompt: string }>(event);
      if (!body?.prompt?.trim())
        throw createError({ statusCode: 400, statusMessage: "Missing prompt" });
      const project = await getProject(id);
      if (!project) throw createError({ statusCode: 404, statusMessage: "Not found" });

      const existing = project.pages.find((p) => p.kind === "cover");
      const page: Page = existing
        ? { ...existing, prompt: body.prompt, status: "pending", error: undefined }
        : { ...newPage({ kind: "cover", index: 0, prompt: body.prompt }), status: "pending" };

      await upsertPage(id, page);
      runPageGeneration(id, page).catch(() => {});
      return { page };
    }),
  );

  router.post(
    "/api/projects/:id/chapters",
    defineEventHandler(async (event) => {
      const id = getRouterParam(event, "id")!;
      const body = await readBody<{ prompts: string[] }>(event);
      const prompts = (body?.prompts ?? []).map((s) => (s ?? "").trim()).filter(Boolean);
      if (prompts.length === 0)
        throw createError({ statusCode: 400, statusMessage: "No prompts" });

      const project = await getProject(id);
      if (!project) throw createError({ statusCode: 404, statusMessage: "Not found" });

      const created: Page[] = [];
      for (let i = 0; i < prompts.length; i++) {
        const existing = project.pages.find(
          (p) => p.kind === "chapter" && p.index === i + 1,
        );
        const next: Page = existing
          ? {
              ...existing,
              prompt: prompts[i]!,
              status: "pending",
              error: undefined,
            }
          : {
              ...newPage({ kind: "chapter", index: i + 1, prompt: prompts[i]! }),
              status: "pending",
            };
        await upsertPage(id, next);
        created.push(next);
      }
      // fire and forget – run all in parallel
      Promise.all(created.map((p) => runPageGeneration(id, p))).catch(() => {});
      return { pages: created };
    }),
  );

  router.post(
    "/api/projects/:id/pages/:pageId/retry",
    defineEventHandler(async (event) => {
      const id = getRouterParam(event, "id")!;
      const pageId = getRouterParam(event, "pageId")!;
      const project = await getProject(id);
      if (!project) throw createError({ statusCode: 404, statusMessage: "Not found" });
      const page = project.pages.find((p) => p.id === pageId);
      if (!page) throw createError({ statusCode: 404, statusMessage: "Page not found" });
      if (page.status === "running" || page.status === "pending") {
        throw createError({
          statusCode: 409,
          statusMessage: "Page is already in progress",
        });
      }
      const next: Page = { ...page, status: "pending", error: undefined };
      await upsertPage(id, next);
      runPageGeneration(id, next).catch(() => {});
      return { page: next };
    }),
  );

  router.get(
    "/api/projects/:id/pages/:pageId",
    defineEventHandler(async (event) => {
      const id = getRouterParam(event, "id")!;
      const pageId = getRouterParam(event, "pageId")!;
      const project = await getProject(id);
      if (!project) throw createError({ statusCode: 404, statusMessage: "Not found" });
      const page = project.pages.find((p) => p.id === pageId);
      if (!page) throw createError({ statusCode: 404, statusMessage: "Not found" });
      return { page };
    }),
  );

  router.get(
    "/api/projects/:id/images/:file",
    defineEventHandler(async (event) => {
      const id = getRouterParam(event, "id")!;
      const file = basename(getRouterParam(event, "file")!);
      const path = join(projectImageDir(id), file);
      if (!existsSync(path)) throw createError({ statusCode: 404 });
      const s = await stat(path);
      const ext = file.split(".").pop()?.toLowerCase() ?? "png";
      const ct =
        ext === "jpg" || ext === "jpeg"
          ? "image/jpeg"
          : ext === "webp"
            ? "image/webp"
            : "image/png";
      setHeader(event, "Content-Type", ct);
      setHeader(event, "Content-Length", String(s.size));
      setHeader(event, "Cache-Control", "public, max-age=31536000, immutable");
      return Readable.toWeb(createReadStream(path)) as ReadableStream;
    }),
  );

  app.use(router);
  return app;
}

async function runPageGeneration(projectId: string, page: Page) {
  const project = await getProject(projectId);
  if (!project) return;
  const dir = projectImageDir(projectId);
  const basenameOut = `${page.kind}_${String(page.index).padStart(3, "0")}_${page.id}`;

  const contextBlocks: { title: string; body: string }[] = [];
  const referenceImages: string[] = [];
  if (page.kind === "chapter") {
    const cover = project.pages.find((p) => p.kind === "cover");
    if (cover?.prompt?.trim()) {
      contextBlocks.push({
        title: "Established design (from the cover)",
        body: `The cover for this flipbook was rendered with this prompt:\n> ${cover.prompt.trim()}\n\nMatch its style, palette, character design, and tone. Stay consistent with the cover.`,
      });
    }
    if (cover?.status === "done" && cover.imageFile) {
      referenceImages.push(join(dir, cover.imageFile));
    }
  }

  setPageProgress(page.id, "Queued");

  try {
    const result = await generateImage(
      {
        workdir: dir,
        systemPrompt: project.systemPrompt,
        userPrompt: page.prompt,
        outputBasename: basenameOut,
        size: "1080x1080",
        contextBlocks,
        referenceImages,
      },
      {
        onStart: async () => {
          setPageProgress(page.id, "Starting codex…");
          await upsertPage(projectId, { ...page, status: "running", error: undefined });
        },
        onProgress: (msg) => setPageProgress(page.id, msg),
      },
    );
    clearPageProgress(page.id);
    if (result.ok && result.imagePath) {
      await upsertPage(projectId, {
        ...page,
        status: "done",
        imageFile: basename(result.imagePath),
        error: undefined,
      });
    } else {
      await upsertPage(projectId, {
        ...page,
        status: "error",
        error: result.error ?? "Unknown error",
      });
    }
  } catch (err) {
    clearPageProgress(page.id);
    await upsertPage(projectId, {
      ...page,
      status: "error",
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export { IMAGES_ROOT };
