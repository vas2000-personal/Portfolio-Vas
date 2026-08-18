/**
 * Serves the static export the way the host will.
 *
 * `next start` cannot run an exported build, and the point of previewing is to
 * look at the artifact that actually ships rather than a second rendering of
 * it. This is deliberately dumb for the same reason: no rewrites, no fallback
 * to index.html, no directory listing. If a path 404s here it will 404 on the
 * CDN, which is the whole value of running it.
 *
 * Path resolution is shared with the link checker (scripts/resolve-export.mjs)
 * so the two cannot disagree about what exists. A miss falls through to the
 * 404 page, with a real 404 status.
 *
 *   node scripts/preview.mjs [--port 4173] [--dir out]
 *
 * It does not read public/_headers. Those are applied by the host, and
 * duplicating the parser here would mean maintaining a second implementation
 * of something only the CDN's version of matters.
 */
import { createReadStream } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fileAt, resolveExport } from "./resolve-export.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};

const port = Number(arg("port", 4173));
const dir = path.resolve(root, arg("dir", "out"));

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
};

const server = createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { allow: "GET, HEAD" }).end();
    return;
  }

  const { pathname } = new URL(req.url, "http://localhost");
  const hit = await resolveExport(dir, pathname);
  const file = hit ?? (await fileAt(path.join(dir, "404.html")));

  if (!file) {
    res.writeHead(404, { "content-type": "text/plain" }).end("404");
    return;
  }

  res.writeHead(hit ? 200 : 404, {
    "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
  });

  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(file).pipe(res);
});

if (!(await fileAt(path.join(dir, "index.html")))) {
  console.error(`No export found at ${path.relative(root, dir)}. Run \`npm run build\` first.`);
  process.exit(1);
}

server.listen(port, () => {
  console.log(`Serving ${path.relative(root, dir)} on http://localhost:${port}`);
});
