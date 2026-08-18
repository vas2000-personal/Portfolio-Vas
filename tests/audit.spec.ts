import { expect, test } from "@playwright/test";
import { look, open } from "./look";

/**
 * Whole-page checks that are not about any one feature.
 *
 * These are the things that break quietly: a console error only someone with
 * devtools open would see, a heading level skipped in one preset, a control
 * with no accessible name, text that fails contrast in the one theme nobody
 * uses. None of them show up by looking at the page.
 */

const PRESETS = ["terminal", "editorial", "brutalist", "soft"];

test("nothing logs an error or throws, in any preset", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => {
    // "Failed to load resource" carries no URL, so it cannot be told apart
    // from a real 404 here. The response listener below is what judges those.
    if (m.text().includes("Failed to load resource")) return;
    if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`exception: ${e.message}`));
  // Vercel injects the analytics scripts at its edge, so they exist only on a
  // deployment and 404 against a local export. Verified 200 in production.
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().includes("/_vercel/")) {
      problems.push(`${r.status()} ${r.url()}`);
    }
  });

  for (const preset of PRESETS) {
    await open(page, { preset });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(250);
  }
  expect(problems).toEqual([]);
});

test("the animated path is stable too", async ({ page }) => {
  // Everything that only runs with motion on: the scramble, the ticker, the
  // rail glitch, the pointer network, the custom cursor. Long enough for the
  // glitch's own interval to have fired at least once.
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => {
    // Same local-only 404s as above; the text alone does not name the URL, so
    // the request-level check in the previous test is what covers real ones.
    if (m.type() === "error" && !m.text().includes("Failed to load resource")) {
      problems.push(m.text());
    }
  });

  await page.goto(`/?look=${look({ motion: "full", backdrop: "network", cursor: "dot" })}`);
  await page.mouse.move(600, 400);
  await page.mouse.move(900, 600);
  await page.waitForTimeout(8000);
  expect(problems).toEqual([]);
});

test("no duplicate element ids", async ({ page }) => {
  await open(page);
  const dupes = await page.evaluate(() => {
    const seen = new Map<string, number>();
    for (const el of document.querySelectorAll("[id]")) {
      const id = el.id;
      seen.set(id, (seen.get(id) ?? 0) + 1);
    }
    return [...seen].filter(([, n]) => n > 1).map(([id]) => id);
  });
  expect(dupes).toEqual([]);
});

test("every image and control has an accessible name", async ({ page }) => {
  await open(page);
  const unnamed = await page.evaluate(() => {
    const named = (el: Element) =>
      (el.getAttribute("aria-label") ?? "").trim() ||
      (el.getAttribute("alt") ?? "").trim() ||
      (el.getAttribute("title") ?? "").trim() ||
      (el.textContent ?? "").trim() ||
      el.getAttribute("aria-labelledby");

    const out: string[] = [];
    for (const el of document.querySelectorAll("img")) {
      if (el.getAttribute("alt") === null) out.push(`img ${el.getAttribute("src")}`);
    }
    for (const el of document.querySelectorAll("a[href], button")) {
      if (el.getAttribute("aria-hidden") === "true") continue;
      if (!named(el)) out.push(`${el.tagName.toLowerCase()} ${el.outerHTML.slice(0, 70)}`);
    }
    return out;
  });
  expect(unnamed).toEqual([]);
});

test("heading levels do not skip, in any preset", async ({ page }) => {
  for (const preset of PRESETS) {
    await open(page, { preset });
    const levels = await page.evaluate(() =>
      [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => Number(h.tagName[1])),
    );
    expect(levels[0], `${preset}: first heading should be h1`).toBe(1);
    expect(levels.filter((l) => l === 1).length, `${preset}: exactly one h1`).toBe(1);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i] - levels[i - 1], `${preset}: jump at heading ${i}`).toBeLessThanOrEqual(1);
    }
  }
});

test("the document declares a language, title, and description", async ({ page }) => {
  await open(page);
  expect(await page.getAttribute("html", "lang")).toBe("en");
  expect((await page.title()).length).toBeGreaterThan(10);
  const desc = await page.getAttribute('meta[name="description"]', "content");
  expect(desc?.length ?? 0).toBeGreaterThan(50);
});

test("nothing scrolls sideways, at any width", async ({ page }) => {
  for (const w of [2560, 1920, 1536, 1366, 1280, 1024, 980, 820, 768, 480, 390, 320]) {
    await page.setViewportSize({ width: w, height: 900 });
    await open(page);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over, `horizontal overflow at ${w}px`).toBeLessThanOrEqual(0);
  }
});

test("body text meets AA contrast in every preset", async ({ page }) => {
  for (const preset of PRESETS) {
    await open(page, { preset });
    const results = await page.evaluate(() => {
      const lum = (rgb: number[] | string) => {
        const [r, g, b] = typeof rgb === "string"
          ? rgb.match(/[\d.]+/g)!.slice(0, 3).map(Number)
          : rgb;
        const f = (v: number) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      // Walks up compositing backgrounds, since most elements are transparent
      // over the page and several are barely-there tints. Treating a 3% alpha
      // fill as opaque reported the contact address at 1.00:1, because its own
      // colour is the same hue as that tint; what is actually behind it is the
      // page.
      const parse = (c: string) => {
        const n = c.match(/[\d.]+/g)!.map(Number);
        return { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] : 1 };
      };
      const bgOf = (el: Element): [number, number, number] => {
        let n: Element | null = el;
        let acc: [number, number, number] | null = null;
        let accA = 0;
        while (n) {
          const { r, g, b, a } = parse(getComputedStyle(n).backgroundColor);
          if (a > 0) {
            if (!acc) {
              acc = [r, g, b];
              accA = a;
            } else {
              const w = a * (1 - accA);
              acc = [acc[0] + (r - acc[0]) * w, acc[1] + (g - acc[1]) * w, acc[2] + (b - acc[2]) * w];
              accA += w;
            }
            if (accA >= 0.999) return acc;
          }
          n = n.parentElement;
        }
        return acc ?? [255, 255, 255];
      };

      const samples = ["p", "h1", "h2", "h3", "a", "li", "code"];
      const out: { sel: string; ratio: number; size: number }[] = [];
      for (const sel of samples) {
        for (const el of [...document.querySelectorAll(sel)].slice(0, 12)) {
          const cs = getComputedStyle(el);
          if (!(el.textContent ?? "").trim()) continue;
          if (cs.visibility === "hidden" || cs.opacity === "0") continue;
          const a = lum(cs.color);
          const b = lum(bgOf(el));
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          out.push({ sel, ratio: +ratio.toFixed(2), size: parseFloat(cs.fontSize) });
        }
      }
      return out;
    });

    for (const { sel, ratio, size } of results) {
      // AA: 3:1 for large text (18.66px bold or 24px), 4.5:1 otherwise.
      const need = size >= 24 ? 3 : 4.5;
      expect(ratio, `${preset}: ${sel} at ${size}px`).toBeGreaterThanOrEqual(need);
    }
  }
});

test("the page is readable with JavaScript disabled", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");

  // Server-rendered, so the content is in the HTML rather than assembled after
  // load. Anyone with a blocker, a slow connection, or a crawler sees it.
  await expect(page.getByRole("heading", { name: "Vasanth Anbukumar", level: 1 })).toBeAttached();
  const text = (await page.textContent("body")) ?? "";
  expect(text).toContain("Selected work");
  expect(text).toContain("vas@vas-anbu.dev");
  await ctx.close();
});

test("keyboard focus is visible and reaches the content", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Tab");

  const first = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const cs = getComputedStyle(el);
    return {
      text: (el.textContent ?? "").trim(),
      outline: cs.outlineWidth,
      style: cs.outlineStyle,
    };
  });
  // The skip link should be first, and it must show a focus ring.
  expect(first.text.toLowerCase()).toContain("skip");
  expect(parseFloat(first.outline)).toBeGreaterThan(0);
  expect(first.style).not.toBe("none");
});
