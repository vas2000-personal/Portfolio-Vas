import { expect, test } from "@playwright/test";
import { open } from "./look";

/**
 * "Back to top" is offered only when it would do something.
 *
 * At the top of the page it is a control that cannot act, so it is hidden
 * rather than shown and ignored, and it is hidden in a way that takes it out of
 * the tab order and the accessibility tree at the same time.
 */

const BACK = 'footer a:has-text("back to top")';
const RAIL = '[aria-label="Identity and navigation"]';

test("the link is hidden until the page has been scrolled", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);

  const link = page.locator(BACK);
  await expect(link).toHaveAttribute("data-shown", "false");
  await expect(link).toBeHidden();
  // Hidden from assistive technology too, not just painted out.
  await expect(link).toHaveAttribute("aria-hidden", "true");
  await expect(link).toHaveAttribute("tabindex", "-1");

  await page.evaluate(() => window.scrollTo(0, 1200));
  await expect(link).toHaveAttribute("data-shown", "true");
  await expect(link).toBeVisible();
  await expect(link).not.toHaveAttribute("aria-hidden", "true");
});

test("the link returns to the top and hides itself again", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.locator(BACK)).toBeVisible();
  await page.locator(BACK).click();

  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(60);
  await expect(page.locator(BACK)).toBeHidden();
});

test("the footer ends the article column and does not run under the rail", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);

  const footer = (await page.locator("footer").boundingBox())!;
  const rail = (await page.locator(RAIL).boundingBox())!;

  expect(footer.x).toBeGreaterThanOrEqual(rail.x + rail.width);
});

test("the end of the page is reachable and fully visible", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(120);

  const footer = (await page.locator("footer").boundingBox())!;
  expect(footer.y + footer.height).toBeLessThanOrEqual(900);
  expect(footer.y).toBeGreaterThan(0);
});

test("no part of the page scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the restyle dock does not cover the back-to-top link", async ({ page }) => {
  // Worst case is a narrow desktop window: the dock is pinned to the window
  // while the article column is centred, so they overlap by more, not less,
  // as the window shrinks.
  for (const width of [1920, 1440, 1280, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(120);

    const link = (await page.locator(BACK).boundingBox())!;
    const dock = (await page.locator('button:has-text("restyle")').boundingBox())!;

    const overlaps =
      link.x < dock.x + dock.width &&
      dock.x < link.x + link.width &&
      link.y < dock.y + dock.height &&
      dock.y < link.y + link.height;

    expect(overlaps, `link and dock overlap at ${width}px wide`).toBe(false);
  }
});
