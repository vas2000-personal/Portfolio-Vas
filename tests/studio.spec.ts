import { expect, test } from "@playwright/test";

/**
 * The composer, and the link that opens it.
 *
 * These cover the wiring rather than the look: that a Reply button lands with
 * the recipient and the sender's own theme in place, that the credential does
 * not linger in the address bar, and that the two columns hold their shape.
 */

const LOOK = "editorial-amber-serif-roomy-off-none-native-snap";

test("a reply link prefills the recipient and subject", async ({ page }) => {
  await page.goto(`/studio?to=dana%40example.com&subject=Re%3A%20hello&grant=abc.def`);
  await expect(page.locator('input[type="email"]')).toHaveValue("dana@example.com");
  await expect(page.locator('input[type="text"]')).toHaveValue("Re: hello");
});

test("the credential does not stay in the address bar", async ({ page }) => {
  await page.goto(`/studio?to=dana%40example.com&subject=Re%3A%20hello&grant=abc.def`);
  await expect
    .poll(() => new URL(page.url()).searchParams.get("grant"))
    .toBeNull();
  // And it left no history entry to go back into.
  await expect.poll(() => new URL(page.url()).searchParams.get("to")).toBeNull();
});

test("the sender's look is carried over and applied", async ({ page }) => {
  await page.goto(`/studio?to=dana%40example.com&grant=abc.def&look=${LOOK}`);
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-preset", "editorial");
  await expect(html).toHaveAttribute("data-accent", "amber");
  await expect(html).toHaveAttribute("data-type", "serif");
  await expect(html).toHaveAttribute("data-density", "roomy");
});

test("the look survives the studio clearing its own parameters", async ({ page }) => {
  // The provider is a parent, so its effect runs after this component's.
  // Clearing the whole query string here would delete ?look before it applied.
  await page.goto(`/studio?to=dana%40example.com&grant=abc.def&look=${LOOK}`);
  await expect(page.locator("html")).toHaveAttribute("data-preset", "editorial");
  await expect.poll(() => new URL(page.url()).search).toBe("");
});

test("restyle is available here", async ({ page }) => {
  await page.goto("/studio");
  await expect(page.getByRole("button", { name: /restyle/i })).toBeVisible();
});

test("the two columns hold their shape, and nothing overflows sideways", async ({ page }) => {
  for (const [w, expected] of [
    [1536, 2],
    [1280, 2],
    [1024, 1],
  ] as [number, number][]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/studio");
    const cols = await page.evaluate(() => {
      const split = [...document.querySelectorAll("div")].find((d) =>
        d.className.includes("studioSplit"),
      )!;
      return getComputedStyle(split).gridTemplateColumns.split(" ").length;
    });
    expect(cols, `${w}px should be ${expected} column(s)`).toBe(expected);

    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over, `no sideways scroll at ${w}px`).toBeLessThanOrEqual(0);
  }
});
