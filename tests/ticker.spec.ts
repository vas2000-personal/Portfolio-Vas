import { expect, test } from "@playwright/test";
import { look } from "./look";

/**
 * The status ticker scrambles into a phrase, holds it, and moves on. The hold
 * is the long part, and nothing on screen changes during it, so nothing
 * should be written then either.
 */
test("the ticker never rewrites the text it already shows", async ({ page }) => {
  await page.goto(`/?look=${look({ motion: "full" })}`);
  const result = await page.evaluate(async () => {
    const span = document.querySelector('[class*="statusTicker"] span');
    if (!span) return null;
    let previous = span.textContent;
    let writes = 0;
    let redundant = 0;
    const seen = new Set<string>();
    const observer = new MutationObserver(() => {
      writes++;
      if (span.textContent === previous) redundant++;
      previous = span.textContent;
      seen.add(previous ?? "");
    });
    observer.observe(span, { childList: true, characterData: true, subtree: true });
    // Longer than one scramble plus one hold, so both phases are covered.
    await new Promise((r) => setTimeout(r, 4500));
    observer.disconnect();
    return { writes, redundant, distinct: seen.size };
  });
  expect(result, "the ticker span is on the page").not.toBeNull();
  // It did animate: this is not passing because nothing ran.
  expect(result!.writes).toBeGreaterThan(5);
  expect(result!.redundant).toBe(0);
});
