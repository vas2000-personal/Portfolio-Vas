import { expect, test } from "@playwright/test";
import { look } from "./look";

/**
 * A mistyped address should say so and then get out of the way.
 *
 * The status matters as much as the page: serving the home page with a 200 for
 * every unknown path would hide typos from visitors and merge every bad URL
 * into the canonical one for crawlers. So the host answers 404, and the page
 * itself carries the visitor home.
 */

const BAD = "/does-not-exist";

test("an unknown path answers 404 rather than quietly serving the home page", async ({ page }) => {
  const response = await page.goto(`${BAD}?look=${look()}`);
  expect(response?.status()).toBe(404);
});

test("the 404 page says what happened and that it is redirecting", async ({ page }) => {
  await page.goto(`${BAD}?look=${look()}`);

  await expect(page.getByText("404", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "That page is not here." })).toBeVisible();
  await expect(page.getByText(/Redirecting you back to home/)).toBeVisible();
});

test("it carries the visitor home on its own", async ({ page }) => {
  await page.goto(`${BAD}?look=${look()}`);

  // The countdown is five seconds; allow for the page settling around it.
  await page.waitForURL("**/", { timeout: 15_000 });
  // The rail's h1, which only the real page renders.
  await expect(page.getByRole("heading", { name: "Vasanth Anbukumar", level: 1 })).toBeVisible();
});

test("the bad address is not left in history, so back does not trap you", async ({ page }) => {
  await page.goto(`/?look=${look()}`);
  await page.goto(`${BAD}?look=${look()}`);
  await page.waitForURL("**/", { timeout: 15_000 });

  // `replace` dropped the 404 from history, so this returns to the first visit
  // rather than bouncing through the redirect again.
  await page.goBack();
  expect(new URL(page.url()).pathname).toBe("/");
});

test("the link out works without waiting for the timer", async ({ page }) => {
  await page.goto(`${BAD}?look=${look()}`);

  // Motion is off in this look, so the scramble has already resolved.
  await page.getByRole("link", { name: /portfolio/i }).click();
  await expect(page).toHaveURL(/\/(\?.*)?$/);
});

test("nothing on the 404 page is itself a dead link", async ({ page }) => {
  const response = await page.goto(`${BAD}?look=${look()}`);
  expect(response?.status()).toBe(404);

  const targets = await page.evaluate(() =>
    [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
  );

  for (const href of targets) {
    if (!href || !href.startsWith("/")) continue;
    const res = await page.request.get(href);
    expect(res.status(), `${href} from the 404 page`).toBeLessThan(400);
  }
});
