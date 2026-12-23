import { expect, test } from "@playwright/test";

/**
 * The contact form's outcomes. The test server has no Resend key, so the
 * route is stood in for: what is under test is what the form tells the sender.
 */

async function submit(page: import("@playwright/test").Page, email: string) {
  await page.goto("/");
  await page.locator("#pv-email").fill(email);
  await page.locator("#pv-message").fill("Hello there.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
}

test("a validation refusal is shown, so the sender can fix it", async ({ page }) => {
  await page.route("/api/contact", (route) =>
    route.fulfill({ status: 400, json: { ok: false, error: "That email address looks wrong." } }),
  );
  await submit(page, "dana@example");
  await expect(page.getByRole("status").filter({ hasText: "That email address looks wrong." })).toBeVisible();
});

test("a server failure points at the address instead", async ({ page }) => {
  await page.route("/api/contact", (route) =>
    route.fulfill({ status: 502, json: { ok: false, error: "The message could not be sent." } }),
  );
  await submit(page, "dana@example.com");
  await expect(page.getByRole("status").filter({ hasText: /That did not send\. Email/ })).toBeVisible();
});

test("an unsent draft survives a reload, and is gone once it sends", async ({ page }) => {
  await page.route("/api/contact", (route) => route.fulfill({ status: 200, json: { ok: true } }));
  await page.goto("/");
  await page.locator("#pv-name").fill("Dana");
  await page.locator("#pv-email").fill("dana@example.com");
  await page.locator("#pv-message").fill("A long message.\n\nWith two paragraphs.");

  await page.reload();
  await expect(page.locator("#pv-name")).toHaveValue("Dana");
  await expect(page.locator("#pv-email")).toHaveValue("dana@example.com");
  await expect(page.locator("#pv-message")).toHaveValue("A long message.\n\nWith two paragraphs.");
  await expect(page.getByRole("status").filter({ hasText: "Your unsent draft is back." })).toBeVisible();

  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: /^Sent\./ })).toBeVisible();

  await page.reload();
  await expect(page.locator("#pv-message")).toHaveValue("");
  await expect(page.locator("#pv-name")).toHaveValue("");
});

test("a failed send keeps the draft", async ({ page }) => {
  await page.route("/api/contact", (route) => route.fulfill({ status: 502, json: { ok: false } }));
  await submit(page, "dana@example.com");
  await expect(page.getByRole("status").filter({ hasText: /That did not send/ })).toBeVisible();
  await page.reload();
  await expect(page.locator("#pv-message")).toHaveValue("Hello there.");
});

test("the draft belongs to the tab, not the browser", async ({ page, context }) => {
  await page.goto("/");
  await page.locator("#pv-message").fill("Only in this tab.");
  const other = await context.newPage();
  await other.goto("/");
  // Hydrated and settled, so the restore effect has had its chance to run.
  await other.waitForLoadState("networkidle");
  await expect(other.getByRole("status").filter({ hasText: "Goes straight to my inbox." })).toBeVisible();
  await expect(other.locator("#pv-message")).toHaveValue("");
});

test("clearing a restored draft drops the restore note", async ({ page }) => {
  await page.goto("/");
  await page.locator("#pv-name").fill("Dana");
  await page.locator("#pv-message").fill("Never mind.");
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "Your unsent draft is back." })).toBeVisible();

  await page.locator("#pv-name").fill("");
  await page.locator("#pv-message").fill("");
  await expect(page.getByRole("status").filter({ hasText: "Goes straight to my inbox." })).toBeVisible();
});
