import { expect, test } from "@playwright/test";
import { look, open } from "./look";

/**
 * Baseline images, so a layout change shows up as a diff rather than as
 * something you have to notice.
 *
 * These are deliberately thin: the geometry specs assert what the layout must
 * do, and asserting it twice in pixels would only make the suite brittle. What
 * these catch is the rest — a border that vanished in one preset, a colour that
 * stopped resolving, spacing that drifted somewhere nobody thought to measure.
 *
 * All of them run in a look with motion off and the backdrop disabled. The
 * canvas never settles on a fixed frame, and the scramble, ticker, and caret
 * would each differ between runs.
 *
 * Baselines are machine-specific, since text rasterisation is. Refresh them
 * with `npx playwright test --update-snapshots` after an intentional change,
 * and read the diff before committing it.
 */

const PRESETS = ["terminal", "editorial", "brutalist", "soft"];
const RAIL = '[aria-label="Identity and navigation"]';

test.describe("the rail, in every preset", () => {
  for (const preset of PRESETS) {
    test(preset, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, { preset });
      await expect(page.locator(RAIL)).toHaveScreenshot(`rail-${preset}.png`);
    });
  }
});

test.describe("the rail, at every density", () => {
  // The rail is meant to be identical across all three. A diff here is the
  // clearest possible statement that density has leaked into it.
  for (const density of ["compact", "regular", "roomy"]) {
    test(density, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, { density });
      await expect(page.locator(RAIL)).toHaveScreenshot(`rail-density-${density}.png`);
    });
  }
});

test.describe("the first screen", () => {
  for (const preset of PRESETS) {
    test(preset, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, { preset });
      await expect(page).toHaveScreenshot(`above-fold-${preset}.png`);
    });
  }

  test("on a short laptop window", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page);
    await expect(page).toHaveScreenshot("above-fold-short.png");
  });

  test("stacked, below the breakpoint", async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 900 });
    await open(page);
    await expect(page).toHaveScreenshot("above-fold-narrow.png");
  });
});

test.describe("the 404", () => {
  test("what a mistyped address looks like", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/does-not-exist?look=${look()}`);

    // The countdown is masked rather than waited out: it changes every second
    // by design, so it is the one thing on the page that cannot have a
    // baseline. Everything around it can.
    await expect(page).toHaveScreenshot("not-found.png", {
      mask: [page.locator("p").filter({ hasText: "Redirecting you back to home" })],
    });
  });
});

test.describe("the end of the page", () => {
  test("footer and the back-to-top link, scrolled into view", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(150);
    await expect(page).toHaveScreenshot("page-end.png");
  });
});
