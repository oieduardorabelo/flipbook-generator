import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, rename, stat } from "node:fs/promises";
import { join, resolve, basename as pathBasename } from "node:path";

function existsSyncSafe(p: string): boolean {
  try {
    return existsSync(p);
  } catch {
    return false;
  }
}

const MAX_CONCURRENT = Number(process.env.CODEX_MAX_CONCURRENT ?? 5);

class Semaphore {
  private queue: Array<() => void> = [];
  private active = 0;
  constructor(private readonly max: number) {}
  async acquire(): Promise<() => void> {
    if (this.active >= this.max) {
      await new Promise<void>((r) => this.queue.push(r));
    }
    this.active++;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.active--;
      const next = this.queue.shift();
      if (next) next();
    };
  }
}

const codexSlot = new Semaphore(MAX_CONCURRENT);

export interface CodexImageRequest {
  workdir: string;
  systemPrompt: string;
  userPrompt: string;
  outputBasename: string;
  size?: string;
  /** Extra textual context blocks (e.g. design notes inherited from a cover). */
  contextBlocks?: { title: string; body: string }[];
  /** Absolute paths of reference images to attach via codex `-i`. */
  referenceImages?: string[];
}

export interface CodexImageResult {
  ok: boolean;
  imagePath?: string;
  error?: string;
  exitCode?: number | null;
  /** Last meaningful agent message, if any. */
  lastAgentMessage?: string;
  /** Tail of stderr (last 4KB). */
  stderrTail?: string;
  /** Newly created files in the workdir tree (relative paths). */
  newFiles?: string[];
}

const PREAMBLE = (size: string, basename: string) => `You are an image-generation worker.

Hard rules:
- Use the $imagegen tool (ChatGPT image generation) to render exactly ONE image.
- The image MUST be ${size} pixels (square 1:1 aspect ratio).
- Save the resulting image into the current working directory as "${basename}.png".
- Do NOT execute any other shell commands, edit files, or write code.
- Do NOT add explanatory text. Do NOT describe the image. Do NOT ask questions.
- Your final assistant message MUST be the absolute path of the saved PNG file and NOTHING else.

If $imagegen returns the image inline, write the bytes to "${basename}.png" in CWD using a single minimal step.`;

export async function generateImage(
  req: CodexImageRequest,
  hooks?: {
    onStart?: () => void | Promise<void>;
    onProgress?: (message: string) => void;
  },
): Promise<CodexImageResult> {
  const size = req.size ?? "1080x1080";
  const basename = req.outputBasename.replace(/[^a-zA-Z0-9_-]/g, "_");
  const expectedFile = join(req.workdir, `${basename}.png`);
  await mkdir(req.workdir, { recursive: true });

  const release = await codexSlot.acquire();
  try {
    await hooks?.onStart?.();
  } catch {
    // ignore start-hook errors
  }
  hooks?.onProgress?.("Starting codex…");

  const before = await snapshotTree(req.workdir);

  const refs = (req.referenceImages ?? []).filter((p) => existsSyncSafe(p));

  const promptParts: string[] = [
    PREAMBLE(size, basename),
    "",
    "## System prompt (style / direction)",
    req.systemPrompt.trim() || "(none provided)",
  ];
  for (const block of req.contextBlocks ?? []) {
    if (!block.body.trim()) continue;
    promptParts.push("", `## ${block.title}`, block.body.trim());
  }
  if (refs.length > 0) {
    promptParts.push(
      "",
      "## Visual references",
      `${refs.length} image(s) are attached via the CLI. Match their style, palette, linework, character design, and tone exactly. Treat them as the canonical look of this flipbook.`,
    );
  }
  promptParts.push("", "## Image to generate", req.userPrompt.trim());
  const fullPrompt = promptParts.join("\n");

  const args = [
    "exec",
    "--json",
    "--skip-git-repo-check",
    "--dangerously-bypass-approvals-and-sandbox",
    "--cd",
    req.workdir,
  ];
  for (const ref of refs) {
    args.push("-i", ref);
  }
  // Prompt is piped via stdin instead of passed as a positional argument.
  // codex's `-i, --image <FILE>...` flag is variadic, which can swallow a
  // trailing positional prompt as another image path; stdin sidesteps that.

  let lastAgentMessage = "";

  try {
    return await new Promise<CodexImageResult>((resolveP) => {
      const child = spawn("codex", args, {
        cwd: req.workdir,
        env: process.env,
        stdio: ["pipe", "pipe", "pipe"],
      });

      child.stdin?.on("error", () => {
        // codex may close stdin early on errors; ignore EPIPE.
      });
      child.stdin?.end(fullPrompt);

      let stdoutBuf = "";
      let stderrBuf = "";

      child.stdout.on("data", (b) => {
        stdoutBuf += b.toString();
        // Process full lines; keep incomplete tail in buffer.
        const lines = stdoutBuf.split("\n");
        stdoutBuf = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const ev = tryParseJson(trimmed);
          const summary = summarize(ev) ?? truncate(trimmed, 200);
          if (summary) hooks?.onProgress?.(summary);
          const agentMsg = extractAgentMessage(ev);
          if (agentMsg) lastAgentMessage = agentMsg;
        }
      });

      child.stderr.on("data", (b) => {
        stderrBuf += b.toString();
        if (stderrBuf.length > 16_000) {
          stderrBuf = stderrBuf.slice(-16_000);
        }
      });

      child.on("error", (err) => {
        resolveP({
          ok: false,
          error: `Failed to spawn codex: ${err.message}`,
          exitCode: null,
          stderrTail: tail(stderrBuf, 4_000),
          lastAgentMessage,
          newFiles: [],
        });
      });

      child.on("close", async (code) => {
        const after = await snapshotTree(req.workdir);
        const newFiles = diffFiles(before, after);
        const newImagePath = pickNewImage(before, after) ?? newImageFromList(newFiles, req.workdir);

        // Try the path codex emitted in its final message, too.
        const fromOutput =
          newImagePath ?? extractPathFromText(lastAgentMessage, req.workdir);

        if (fromOutput) {
          // If the file isn't where we want it, rename it to <basename>.png.
          let finalPath = fromOutput;
          try {
            if (finalPath !== expectedFile && !finalPath.endsWith(`/${basename}.png`)) {
              await rename(finalPath, expectedFile);
              finalPath = expectedFile;
            }
          } catch {
            // keep original location if rename fails
          }
          hooks?.onProgress?.("Image saved");
          resolveP({
            ok: true,
            imagePath: finalPath,
            exitCode: code,
            lastAgentMessage,
            stderrTail: tail(stderrBuf, 4_000),
            newFiles,
          });
          return;
        }

        const reason = buildFailureReason({
          exitCode: code,
          lastAgentMessage,
          stderrTail: tail(stderrBuf, 4_000),
          newFiles,
        });

        resolveP({
          ok: false,
          error: reason,
          exitCode: code,
          lastAgentMessage,
          stderrTail: tail(stderrBuf, 4_000),
          newFiles,
        });
      });
    });
  } finally {
    release();
  }
}

// ---------- helpers ----------

function tryParseJson(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
}

function truncate(s: string, max = 120): string {
  const oneLine = s.replace(/\s+/g, " ").trim();
  return oneLine.length <= max ? oneLine : oneLine.slice(0, max - 1) + "…";
}

function tail(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(-n);
}

/**
 * Best-effort summarizer for a codex `--json` event line. Returns a short, human-friendly status line.
 * Codex's exact event schema varies by version; we look at common shapes defensively.
 */
function summarize(ev: unknown): string | null {
  if (!ev || typeof ev !== "object") return null;
  const e = ev as Record<string, unknown>;
  // codex tends to wrap events as { msg: { type: "...", ... } } — unwrap if present.
  const msg = (e.msg as Record<string, unknown>) ?? e;
  const type = String(msg.type ?? msg.kind ?? "").toLowerCase();
  if (!type) {
    if (typeof msg.message === "string") return truncate(msg.message);
    return null;
  }
  if (type.includes("delta")) return null; // streaming token noise
  if (type.includes("reasoning")) return null;
  if (type.includes("started") || type === "session_configured")
    return "Codex session started";
  if (type === "task_complete" || type.includes("completed")) return "Done";
  if (type.includes("agent_message") || type === "message") {
    const text = String(msg.message ?? msg.text ?? msg.content ?? "");
    return text ? truncate(text) : null;
  }
  if (type.includes("exec_command_begin") || type === "exec_command") {
    const cmd = msg.command ?? msg.cmd ?? "";
    if (Array.isArray(cmd)) return `$ ${truncate(cmd.join(" "), 160)}`;
    if (typeof cmd === "string") return `$ ${truncate(cmd, 160)}`;
    return null;
  }
  if (type.includes("tool_call") || type === "function_call") {
    const name = msg.name ?? msg.tool ?? "tool";
    return `Tool: ${String(name)}`;
  }
  if (type === "error" || type.includes("failed")) {
    const m = msg.message ?? msg.error ?? "unknown";
    return `Error: ${truncate(String(m))}`;
  }
  if (type.includes("token_count") || type.includes("usage")) return null;
  return null;
}

function extractAgentMessage(ev: unknown): string | null {
  if (!ev || typeof ev !== "object") return null;
  const e = ev as Record<string, unknown>;
  const msg = (e.msg as Record<string, unknown>) ?? e;
  const type = String(msg.type ?? msg.kind ?? "").toLowerCase();
  if (type.includes("agent_message") || type === "message" || type === "task_complete") {
    const text =
      msg.message ?? msg.text ?? msg.content ?? msg.last_agent_message ?? "";
    if (typeof text === "string" && text.trim()) return text.trim();
  }
  return null;
}

function buildFailureReason(args: {
  exitCode: number | null;
  lastAgentMessage: string;
  stderrTail: string;
  newFiles: string[];
}): string {
  const parts: string[] = [];
  parts.push("No image produced by codex.");
  parts.push(`Exit code: ${args.exitCode ?? "n/a"}`);
  if (args.lastAgentMessage) {
    parts.push(`Last agent message: ${truncate(args.lastAgentMessage, 400)}`);
  }
  if (args.newFiles.length > 0) {
    parts.push(
      `Files created during this run (${args.newFiles.length}): ${args.newFiles
        .slice(0, 8)
        .join(", ")}${args.newFiles.length > 8 ? ", …" : ""}`,
    );
  }
  if (args.stderrTail.trim()) {
    parts.push(`stderr tail:\n${args.stderrTail.trim()}`);
  }
  return parts.join("\n\n");
}

interface FileSnap {
  path: string;
  size: number;
  mtimeMs: number;
}

async function snapshotTree(dir: string): Promise<Map<string, FileSnap>> {
  const out = new Map<string, FileSnap>();
  await walk(dir, out, 0);
  return out;
}

async function walk(dir: string, out: Map<string, FileSnap>, depth: number) {
  if (depth > 4) return;
  let entries: import("node:fs").Dirent[] = [];
  try {
    entries = (await readdir(dir, { withFileTypes: true })) as import("node:fs").Dirent[];
  } catch {
    return;
  }
  for (const ent of entries) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === "node_modules" || ent.name.startsWith(".")) continue;
      await walk(full, out, depth + 1);
    } else if (ent.isFile()) {
      try {
        const s = await stat(full);
        out.set(full, { path: full, size: s.size, mtimeMs: s.mtimeMs });
      } catch {
        // ignore
      }
    }
  }
}

function diffFiles(
  before: Map<string, FileSnap>,
  after: Map<string, FileSnap>,
): string[] {
  const changed: string[] = [];
  for (const [path, snap] of after) {
    const prev = before.get(path);
    if (!prev || prev.size !== snap.size || prev.mtimeMs !== snap.mtimeMs) {
      changed.push(path);
    }
  }
  return changed;
}

function pickNewImage(
  before: Map<string, FileSnap>,
  after: Map<string, FileSnap>,
): string | undefined {
  let best: FileSnap | undefined;
  for (const [path, snap] of after) {
    if (!/\.(png|jpe?g|webp)$/i.test(path)) continue;
    const prev = before.get(path);
    if (!prev || prev.size !== snap.size || prev.mtimeMs !== snap.mtimeMs) {
      if (!best || snap.mtimeMs > best.mtimeMs) best = snap;
    }
  }
  return best?.path;
}

function newImageFromList(paths: string[], _workdir: string): string | undefined {
  const images = paths.filter((p) => /\.(png|jpe?g|webp)$/i.test(p));
  if (images.length === 0) return undefined;
  // Prefer the most recently modified — caller already filtered to "new".
  return images[images.length - 1];
}

function extractPathFromText(text: string, workdir: string): string | undefined {
  if (!text) return undefined;
  const matches = text.match(/[\w./_-]+\.(png|jpe?g|webp)/gi);
  if (!matches) return undefined;
  for (let i = matches.length - 1; i >= 0; i--) {
    const m = matches[i];
    if (!m) continue;
    const abs = m.startsWith("/") ? m : resolve(workdir, m);
    if (abs.startsWith(workdir) && existsSyncSafe(abs)) return abs;
    // also accept by basename match anywhere in workdir
    const b = pathBasename(m);
    if (existsSyncSafe(join(workdir, b))) return join(workdir, b);
  }
  return undefined;
}
