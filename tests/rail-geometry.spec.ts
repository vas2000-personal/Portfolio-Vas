import { expect, test, type Page } from "@playwright/test";
import { open } from "./look";

/**
 * The rail's box is supposed to be a function of the window and nothing else.
 *
 * Every test here is that claim from a different angle: the same box before and
 * after the fonts load, at the top of the page and six thousand pixels down,
 * whatever the reader has set density to. They exist because each one is a
 * regression that actually happened, and each was found by eye rather than by
 * the suite.
 */

/** Window heights worth checking: laptop, common desktop, tall, and very tall. */
const HEIGHTS = [800, 900, 1000, 1400];

const RAIL = '[aria-label="Identity and navigation"]';
const AVATAR = `${RAIL} > div:first-child > div:first-child`;
const STATUS = `${RAIL} > div:last-child`;
const SOCIALS = 'nav[aria-label="Elsewhere"]';

async function boxOf(page: Page, selector: string) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return box;
}

test.describe("the rail sits symmetrically in the window", () => {
  for (const height of HEIGHTS) {
    test(`avatar is as far off the top as the status card is off the bottom at ${height}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height });
      await open(page);

      const avatar = await boxOf(page, AVATAR);
      const status = await boxOf(page, STATUS);

      const above = avatar.y;
      const below = height - (status.y + status.height);

      // A pixel of tolerance for the odd rounding, and no more: this is the
      // symmetry the whole layout is built around.
      expect(Math.abs(above - below)).toBeLessThanOrEqual(1);
    });
  }
});

test.describe("the rail fits without clipping", () => {
  for (const height of HEIGHTS) {
    test(`nothing is scrolled out of sight at ${height}px`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height });
      await open(page);

      const overflow = await page.locator(RAIL).evaluate((el) => el.scrollHeight - el.clientHeight);

      // The rail may scroll as a last resort, but not at any window height a
      // desktop visitor is plausibly using. If this fails, the ramp on
      // --rail-u in globals.css is not steep enough.
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("the status card is fully inside the window", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);

    const status = await boxOf(page, STATUS);
    expect(status.y + status.height).toBeLessThanOrEqual(900);
    expect(status.height).toBeGreaterThan(40);
  });
});

test.describe("the rail does not move", () => {
  test("scrolling the article leaves the rail exactly where it was", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);

    const before = await boxOf(page, RAIL);

    // Past the sticky threshold, then far enough that a release would show.
    for (const y of [1, 60, 200, 2000, 6000]) {
      await page.evaluate((to) => window.scrollTo(0, to), y);
      await page.waitForTimeout(60);
      const now = await boxOf(page, RAIL);
      expect(now.y, `rail moved vertically at scrollY=${y}`).toBeCloseTo(before.y, 0);
      expect(now.x, `rail moved horizontally at scrollY=${y}`).toBeCloseTo(before.x, 0);
      expect(now.height, `rail changed height at scrollY=${y}`).toBeCloseTo(before.height, 0);
    }
  });

  test("the social column does not move either", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);

    const before = await boxOf(page, SOCIALS);

    await page.evaluate(() => window.scrollTo(0, 3000));
    await page.waitForTimeout(60);
    const after = await boxOf(page, SOCIALS);

    expect(after.y).toBeCloseTo(before.y, 0);
    expect(after.x).toBeCloseTo(before.x, 0);
  });

  test("the socials sit left of the rail, clear of it", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);

    const socials = await boxOf(page, SOCIALS);
    const rail = await boxOf(page, RAIL);

    expect(socials.x + socials.width).toBeLessThanOrEqual(rail.x);
    // Centred on the same band as the rail, so the two read as one column.
    expect(socials.y + socials.height / 2).toBeCloseTo(rail.y + rail.height / 2, 0);
  });
});

test.describe("nothing resettles after first paint", () => {
  test("the rail is the same box before and after the webfonts swap in", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Deliberately not awaiting fonts.ready first: this is the reload shift.
    await page.goto("/?look=terminal-cyan-geometric-regular-off-none-native-snap", {
      waitUntil: "commit",
    });
    await page.locator(RAIL).waitFor();
    const first = await boxOf(page, RAIL);

    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    const settled = await boxOf(page, RAIL);

    expect(settled.y).toBeCloseTo(first.y, 0);
    expect(settled.height).toBeCloseTo(first.height, 0);
  });

  test("the name scramble does not move anything below it", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Motion on, so the scramble actually runs.
    await page.goto("/?look=terminal-cyan-geometric-regular-full-none-native-snap");
    await page.locator(RAIL).waitFor();

    const samples: number[] = [];
    for (let i = 0; i < 12; i++) {
      samples.push((await boxOf(page, STATUS)).y);
      await page.waitForTimeout(110);
    }

    // The scramble resolves over roughly a second. If any frame of it rewrapped
    // the heading, the status card below it would have jumped a whole line.
    expect(Math.max(...samples) - Math.min(...samples)).toBeLessThanOrEqual(1);
  });
});

test.describe("density does not reach the rail", () => {
  test("compact, regular, and roomy render the rail identically", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    const boxes: Record<string, { y: number; height: number; width: number }> = {};
    for (const density of ["compact", "regular", "roomy"]) {
      await open(page, { density });
      const box = await boxOf(page, RAIL);
      boxes[density] = { y: box.y, height: box.height, width: box.width };
    }

    expect(boxes.compact).toEqual(boxes.regular);
    expect(boxes.roomy).toEqual(boxes.regular);
  });
});

test.describe("the rail holds together in every type set", () => {
  // Mono is the widest, and the rail keeps a lot of text on a single line so
  // the periodic glitch cannot rewrap it. This is where that runs out of room.
  for (const type of ["geometric", "mono", "serif"]) {
    test(`${type} fits without clipping`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, { type });

      const overflow = await page.locator(RAIL).evaluate((el) => el.scrollHeight - el.clientHeight);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test(`${type} does not truncate the eyebrow`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, { type });

      // The one-line rules clip with an ellipsis rather than rewrapping. That
      // is the right failure mode, but it should never actually fire.
      const clipped = await page.locator(RAIL).evaluate((rail) =>
        [...rail.querySelectorAll<HTMLElement>("[data-glitch]")]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.textContent),
      );
      expect(clipped).toEqual([]);
    });
  }
});
