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
  // Scroll offsets are whole pixels but layout heights can be fractional, so the
  // footer can end a fraction of a pixel past the viewport; allow 1px of rounding.
  expect(footer.y + footer.height).toBeLessThanOrEqual(900 + 1);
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

/**
 * Links that leave the page open a new tab; links within it do not.
 *
 * The rule used to be `href.startsWith("http")`, written out separately in
 * three components, and it had drifted from what it meant: the resume is a PDF
 * on this origin, so it failed that test and replaced the page someone was
 * reading with a document viewer. This asserts the behaviour rather than the
 * predicate, so it holds however the predicate is written.
 */
test("anything that leaves the page opens a new tab, safely", async ({ page }) => {
  await open(page);

  const links = await page.evaluate(() =>
    [...document.querySelectorAll("a[href]")].map((a) => ({
      href: a.getAttribute("href") ?? "",
      target: a.getAttribute("target"),
      rel: a.getAttribute("rel") ?? "",
      label: a.getAttribute("aria-label") ?? "",
    })),
  );
  expect(links.length).toBeGreaterThan(5);

  for (const { href, target, rel, label } of links) {
    const leaves = /^https?:\/\//i.test(href) || /\.pdf$/i.test(href.split(/[?#]/)[0]);

    if (leaves) {
      expect(target, `${href} should open a new tab`).toBe("_blank");
      // Without noopener the opened page can navigate this one through
      // window.opener.
      expect(rel, `${href} needs noopener`).toContain("noopener");
      expect(label, `${href} should say it opens a new tab`).toContain("opens in a new tab");
    } else {
      // In-page anchors and mailto:. A blank tab for mailto: just leaves an
      // empty one behind after the mail client takes over.
      expect(target, `${href} should stay in this tab`).toBeNull();
    }
  }
});

test("the resume opens in a new tab from both places it is linked", async ({ page }) => {
  await open(page);

  const resume = page.locator('a[href$="Resume.pdf"]');
  // The social strip and the contact channels.
  await expect(resume).toHaveCount(2);
  for (const link of await resume.all()) {
    await expect(link).toHaveAttribute("target", "_blank");
  }
});
