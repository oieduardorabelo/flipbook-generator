import { toNodeHandler } from "h3/node";
import { listen } from "listhen";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { createApiApp } from "./api.js";

const PORT = Number(process.env.PORT ?? 3030);
const isDev = process.env.NODE_ENV !== "production";

const apiApp = createApiApp();
const apiHandler = toNodeHandler(apiApp);

async function main() {
  if (isDev) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      root: "web",
      server: { middlewareMode: true },
      appType: "spa",
    });

    const handler = (req: IncomingMessage, res: ServerResponse) => {
      const url = req.url ?? "/";
      if (url.startsWith("/api/")) {
        apiHandler(req, res);
        return;
      }
      vite.middlewares(req, res);
    };
    await listen(handler, { port: PORT, showURL: true });
  } else {
    const distDir = join(process.cwd(), "dist", "web");
    const handler = (req: IncomingMessage, res: ServerResponse) => {
      const url = req.url ?? "/";
      if (url.startsWith("/api/")) {
        apiHandler(req, res);
        return;
      }
      const cleanUrl = url.split("?")[0] ?? "/";
      let filePath = join(distDir, cleanUrl === "/" ? "index.html" : cleanUrl);
      if (!existsSync(filePath) || !statSync(filePath).isFile()) {
        filePath = join(distDir, "index.html");
      }
      const ext = extname(filePath).toLowerCase();
      const ct: Record<string, string> = {
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".ico": "image/x-icon",
      };
      res.setHeader("Content-Type", ct[ext] ?? "application/octet-stream");
      createReadStream(filePath).pipe(res);
    };
    await listen(handler, { port: PORT, showURL: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
