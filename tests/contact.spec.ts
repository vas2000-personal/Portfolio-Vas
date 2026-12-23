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
