/**
 * Fails the build if the site links to something that is not there.
 *
 * It asks the built server for every page and then asks it for everything
 * those pages reference, so it is checking what a visitor gets rather than
 * what the source says. That matters more now than it did as a static export:
 * with a route handler in the tree, "the file exists" and "the URL answers"
 * are no longer the same question.
 *
 *   node scripts/check-links.mjs              starts a server, checks internal links
 *   node scripts/check-links.mjs --external   also checks outbound URLs
 *   node scripts/check-links.mjs --url X      checks a server already running
 *
 * External checking is opt-in and deliberately not part of `npm run build`.
 * Those requests fail for reasons that have nothing to do with this repository,
 * and a build that breaks because GitHub was slow is a build nobody trusts.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkExternal = process.argv.includes("--external");
const urlArg = process.argv[process.argv.indexOf("--url") + 1];
const given = process.argv.includes("--url") ? urlArg : null;

/** Pages to start from. Everything else is discovered by following links. */
const ENTRIES = ["/", "/this-path-does-not-exist"];

/**
 * How long one request to the local server may take. A route that accepts the
 * connection and never answers would otherwise hold the build open with no
 * output until CI's job timeout.
 */
const REQUEST_MS = 10_000;

/** Sites that answer a bot with a challenge rather than the page. */
const EXTERNAL_OK = new Set([200, 301, 302, 303, 307, 308, 999]);

async function waitFor(base, ms = 90_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try {
      await fetch(base, { signal: AbortSignal.timeout(2000) });
      return true;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  return false;
}

let server = null;
let base = given;

if (!base) {
  // A free port chosen at run time, not a fixed one. A fixed port meant that
  // an orphan left behind by an earlier run answered the readiness probe, the
  // real spawn quietly lost the bind, and the check then validated a stale
  // build: it reported a stylesheet missing that the current build had simply
  // renamed.
  const port = await new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
  base = `http://127.0.0.1:${port}`;

  // No shell. On Windows `shell: true` puts a cmd.exe between us and the
  // server, so killing the child kills the shell and leaves the server behind:
  // that is what produced the orphans in the first place.
  server = spawn(
    process.execPath,
    [path.join(root, "node_modules", "next", "dist", "bin", "next"), "start", "--port", String(port)],
    { cwd: root, stdio: "ignore" },
  );

  if (!(await waitFor(base))) {
    server.kill();
    console.error("The server did not start, so nothing could be checked.");
    process.exit(1);
  }
}

const stop = () => server?.kill();
process.on("exit", stop);
process.on("SIGINT", () => {
  stop();
  process.exit(130);
});

const problems = [];
const external = new Map();
const checked = new Map();

/** One request per distinct URL, however many pages point at it. */
async function status(url) {
  if (checked.has(url)) return checked.get(url);
  const p = fetch(url, { redirect: "manual", signal: AbortSignal.timeout(REQUEST_MS) })
    .then((r) => {
      // Only the status is wanted. An unread body holds its socket open.
      r.body?.cancel().catch(() => {});
      return r.status;
    })
    .catch(() => 0);
  checked.set(url, p);
  return p;
}

let origin = null;

for (const entry of ENTRIES) {
  const where = entry;
  let res;
  let html;
  try {
    res = await fetch(base + entry, { signal: AbortSignal.timeout(REQUEST_MS) });
    html = await res.text();
  } catch (err) {
    problems.push(`${where}: the page did not load (${err.name})`);
    continue;
  }

  // The not-found page must say so rather than answering 200 for anything.
  if (entry !== "/" && res.status !== 404) {
    problems.push(`${where}: an unknown path answered ${res.status}, not 404`);
  }

  origin ??= html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const site = origin ? new URL(origin).origin : null;

  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const urls = new Set([...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]));

  const internal = [];
  for (const url of urls) {
    if (url.startsWith("#")) {
      // In-page links. The rail's nav and the section ids come from the same
      // array, so a mismatch means those two drifted.
      if (!ids.has(url.slice(1))) problems.push(`${where}: no element with id "${url.slice(1)}"`);
      continue;
    }
    if (/^(mailto:|tel:|data:)/.test(url)) continue;

    let local = url;
    if (/^https?:\/\//.test(url)) {
      // Absolute URLs back at the site are resolved against the server, not
      // fetched: the canonical and the OpenGraph image both name the deployed
      // origin, and before DNS points anywhere those read as broken.
      if (site && url.startsWith(site)) local = new URL(url).pathname || "/";
      else {
        if (checkExternal) external.set(url, (external.get(url) ?? new Set()).add(where));
        continue;
      }
    }

    if (local.startsWith("/")) internal.push([url, base + local]);
  }

  // Concurrently, as the external branch does. Each is bounded by REQUEST_MS.
  const codes = await Promise.all(internal.map(([, target]) => status(target)));
  internal.forEach(([url], i) => {
    const code = codes[i];
    if (code >= 400 || code === 0) problems.push(`${where}: ${url} answered ${code || "nothing"}`);
  });
}

if (checkExternal) {
  const results = await Promise.all(
    [...external.keys()].map(async (url) => {
      try {
        const res = await fetch(url, {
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
  for (const { url, status: code, error } of results) {
    if (EXTERNAL_OK.has(code)) console.log(`  ok   ${String(code).padEnd(5)} ${url}`);
    else problems.push(`${[...external.get(url)].join(", ")}: ${url} returned ${code || error}`);
  }
}

stop();

if (problems.length > 0) {
  console.error(`\n${problems.length} broken link${problems.length === 1 ? "" : "s"}:`);
  for (const p of problems) console.error(`  ${p}`);
  console.error("\nEither make the target exist, or stop linking to it.");
  process.exit(1);
}

console.log(`Links OK across ${ENTRIES.length} pages, ${checked.size} targets.`);
