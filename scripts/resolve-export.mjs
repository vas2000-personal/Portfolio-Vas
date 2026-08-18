import { stat } from "node:fs/promises";
import path from "node:path";

/**
 * Maps a request path to a file in the static export, the way the host does.
 *
 * Shared by the preview server and the link checker on purpose. They ask the
 * same question, and two implementations of it would eventually disagree: the
 * checker would pass a link the server 404s, or the reverse, and neither
 * result would mean anything.
 *
 * Cloudflare Pages' order, which is also the common one: the exact file, then
 * `<path>.html`, then `<path>/index.html`. A bare "/" is index.html.
 */
export async function fileAt(candidate) {
  try {
    return (await stat(candidate)).isFile() ? candidate : null;
  } catch {
    return null;
  }
}

/**
 * Returns the file that would be served, or null for a 404.
 *
 * `dir` must be absolute. Paths that climb out of it resolve to null rather
 * than to a file: a URL should never be able to name something outside the
 * export, and the check costs nothing.
 */
export async function resolveExport(dir, pathname) {
  const decoded = decodeURIComponent(pathname);
  const clean = decoded.replace(/\/+$/, "") || "/index.html";
  const target = path.resolve(dir, `.${clean.startsWith("/") ? clean : `/${clean}`}`);
  if (target !== dir && !target.startsWith(dir + path.sep)) return null;

  return (
    (await fileAt(target)) ??
    (await fileAt(`${target}.html`)) ??
    (await fileAt(path.join(target, "index.html")))
  );
}
