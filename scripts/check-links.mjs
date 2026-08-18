/**
 * Fails the build if the site links to something that is not there.
 *
 * Runs over the exported files rather than the source, so it sees what a
 * visitor sees: every href and src in every page, resolved the way the host
 * resolves them.
 *
 *   node scripts/check-links.mjs              internal targets and anchors
 *   node scripts/check-links.mjs --external   also HEAD-checks outbound URLs
 *
 * External checking is opt-in and deliberately not part of `npm run build`.
 * Those requests fail for reasons that have nothing to do with this repository
 * (rate limits, bot walls, a flaky runner), and a build that breaks because
 * GitHub was slow is a build nobody trusts.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveExport } from "./resolve-export.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "out");
const checkExternal = process.argv.includes("--external");

/** Sites that answer a bot with a challenge rather than the page. */
const EXTERNAL_OK = new Set([200, 301, 302, 303, 307, 308, 999]);

async function walk(from) {
  const found = [];
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const full = path.join(from, entry.name);
    if (entry.isDirectory()) found.push(...(await walk(full)));
    else if (entry.name.endsWith(".html")) found.push(full);
  }
  return found;
}

const pages = await walk(dir);
if (pages.length === 0) {
  console.error("No exported pages found in out/. Run `next build` first.");
  process.exit(1);
}

/**
 * The site's own origin, taken from the canonical link it just built.
 *
 * Absolute URLs pointing back at the site are checked against the export, not
 * over the network: the canonical and the OpenGraph image both name the
 * deployed origin, and before the domain is live those would read as broken
 * outbound links when the files are sitting right there.
 */
const canonical = (await readFile(pages[0], "utf8")).match(
  /<link rel="canonical" href="([^"]+)"/,
);
const origin = canonical ? new URL(canonical[1]).origin : null;

const problems = [];
const external = new Map();

for (const page of pages) {
  const html = await readFile(page, "utf8");
  const where = path.relative(dir, page);
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const urls = new Set([...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]));

  for (const url of urls) {
    if (url.startsWith("#")) {
      // In-page links. The rail's nav is generated from NAV, and the section
      // ids from the same array, so a mismatch here means those two drifted.
      if (!ids.has(url.slice(1))) problems.push(`${where}: no element with id "${url.slice(1)}"`);
      continue;
    }

    if (/^(mailto:|tel:|data:)/.test(url)) continue;

    let local = url;
    if (/^https?:\/\//.test(url)) {
      if (origin && url.startsWith(origin)) {
        // Same site. Fall through and resolve it against the export.
        local = new URL(url).pathname || "/";
      } else {
        if (checkExternal) external.set(url, (external.get(url) ?? new Set()).add(where));
        continue;
      }
    }

    if (local.startsWith("/")) {
      // Query strings are cache-busting, not part of the path on a static host.
      // Resolved through the host's own rules, so "/" finds index.html rather
      // than a directory.
      const hit = await resolveExport(dir, local.split(/[?#]/)[0]);
      if (!hit) problems.push(`${where}: ${url} is not in the export`);
    }
  }
}

if (checkExternal) {
  const results = await Promise.all(
    [...external.keys()].map(async (url) => {
      try {
        const res = await fetch(url, {
          method: "GET",
          redirect: "follow",
          headers: { "user-agent": "Mozilla/5.0 (link check)" },
          signal: AbortSignal.timeout(20_000),
        });
        return { url, status: res.status };
      } catch (err) {
        return { url, status: 0, error: err.message };
      }
    }),
  );

  for (const { url, status, error } of results) {
    const label = status || error;
    if (EXTERNAL_OK.has(status)) console.log(`  ok   ${String(label).padEnd(5)} ${url}`);
    else problems.push(`${[...external.get(url)].join(", ")}: ${url} returned ${label}`);
  }
}

if (problems.length > 0) {
  console.error(`\n${problems.length} broken link${problems.length === 1 ? "" : "s"}:`);
  for (const p of problems) console.error(`  ${p}`);
  console.error("\nEither make the target exist, or stop linking to it.");
  process.exit(1);
}

console.log(`Links OK across ${pages.length} page${pages.length === 1 ? "" : "s"}.`);
