import { expect, test } from "@playwright/test";
import { signGrant } from "../src/lib/grant";
import { STUDIO_TOKEN } from "./token";

/**
 * The composer, and the door in front of it.
 *
 * The gate is the important half. `/studio` is not a page with a locked control
 * on it; without a valid grant it is not a page at all, and these assert that
 * from the outside: the status, not just what is drawn. Everything after that
 * covers the wiring, that a Reply link lands with the recipient and the
 * sender's own theme in place, and that the credential it carried does not stay
 * in the address bar.
 */

const LOOK = "editorial-amber-serif-roomy-off-none-native-snap";
const WHO = "dana@example.com";

/** The link a Reply button in a notification produces. */
function studioLink(to = WHO, subject = "Re: hello", grant = signGrant(to, STUDIO_TOKEN)) {
  const params = new URLSearchParams({ to, subject, grant });
  return `/studio?${params}`;
}

test.describe("the door", () => {
  test("a bare visit is a 404, not a locked composer", async ({ page }) => {
    const response = await page.goto("/studio");
    expect(response?.status()).toBe(404);
    // And it says nothing about what is behind it.
    await expect(page.getByRole("heading", { name: /that page is not here/i })).toBeVisible();
    await expect(page.getByText(/reply/i)).toHaveCount(0);
  });

  test("a forged grant is a 404", async ({ page }) => {
    const response = await page.goto(`/studio?to=${encodeURIComponent(WHO)}&grant=abc.def`);
    expect(response?.status()).toBe(404);
  });

  test("a real grant for someone else is a 404", async ({ page }) => {
    // The signature is valid. It is just not valid for this recipient, which is
    // the property that makes the grant safe to put in a link at all.
    const grant = signGrant("someone@else.com", STUDIO_TOKEN);
    const response = await page.goto(`/studio?to=${encodeURIComponent(WHO)}&grant=${grant}`);
    expect(response?.status()).toBe(404);
  });

  test("an expired grant is a 404", async ({ page }) => {
    const grant = signGrant(WHO, STUDIO_TOKEN, -1);
    const response = await page.goto(studioLink(WHO, "Re: hello", grant));
    expect(response?.status()).toBe(404);
  });

  test("a grant signed with another secret is a 404", async ({ page }) => {
    const grant = signGrant(WHO, "a-different-secret-of-enough-length");
    const response = await page.goto(studioLink(WHO, "Re: hello", grant));
    expect(response?.status()).toBe(404);
  });
});

test("a reply link opens the composer, addressed and titled", async ({ page }) => {
  await page.goto(studioLink());
  await expect(page.getByRole("heading", { name: "Reply", level: 1 })).toBeVisible();
  // The recipient is stated, not offered: the grant authorises one address.
  await expect(page.getByText(WHO)).toBeVisible();
  await expect(page.locator('input[type="email"]')).toHaveCount(0);
  await expect(page.locator("#pv-subject")).toHaveValue("Re: hello");
});

test("no credential field is offered anywhere on the page", async ({ page }) => {
  await page.goto(studioLink());
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
});

test("the credential does not stay in the address bar", async ({ page }) => {
  await page.goto(studioLink());
  await expect.poll(() => new URL(page.url()).searchParams.get("grant")).toBeNull();
  // And it left no history entry to go back into.
  await expect.poll(() => new URL(page.url()).searchParams.get("to")).toBeNull();
});

test("the sender's look is carried over and applied", async ({ page }) => {
  await page.goto(`${studioLink()}&look=${LOOK}`);
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-preset", "editorial");
  await expect(html).toHaveAttribute("data-accent", "amber");
  await expect(html).toHaveAttribute("data-type", "serif");
  await expect(html).toHaveAttribute("data-density", "roomy");
});

test("the look survives the studio clearing its own parameters", async ({ page }) => {
  // The provider is a parent, so its effect runs after this component's.
  // Clearing the whole query string here would delete ?look before it applied.
  await page.goto(`${studioLink()}&look=${LOOK}`);
  await expect(page.locator("html")).toHaveAttribute("data-preset", "editorial");
  await expect.poll(() => new URL(page.url()).search).toBe("");
});

test("restyle is available here", async ({ page }) => {
  await page.goto(studioLink());
  await expect(page.getByRole("button", { name: /restyle/i })).toBeVisible();
});

test("the two columns hold their shape, and nothing overflows sideways", async ({ page }) => {
  for (const [w, expected] of [
    [1536, 2],
    [1280, 2],
    [1024, 1],
  ] as [number, number][]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(studioLink());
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

test.describe("the preview", () => {
  // The test server has no Resend key, so /api/reply is stood in for here.
  // What is under test is the composer's handling of the answers, in
  // particular the order they arrive in.
  const html = (text: string) => `<!doctype html><p>${text}</p>`;

  test("a slow answer for older text never replaces a newer preview", async ({ page }) => {
    await page.route("/api/reply", async (route) => {
      const body = route.request().postDataJSON();
      if (body.message === "first") await new Promise((r) => setTimeout(r, 1500));
      await route.fulfill({ json: { ok: true, html: html(body.message) } });
    });
    await page.goto(studioLink());
    await page.locator("#pv-message").fill("first");
    // Past the debounce, so the request for "first" is in flight.
    await page.waitForTimeout(600);
    await page.locator("#pv-message").fill("second");
    const frame = page.getByTitle("Email preview");
    await expect(frame).toHaveAttribute("srcdoc", /second/);
    // And it stays that way once the slow answer has landed.
    await page.waitForTimeout(1500);
    await expect(frame).toHaveAttribute("srcdoc", /second/);
  });

  test("a preview still in flight at Send does not come back afterwards", async ({ page }) => {
    await page.route("/api/reply", async (route) => {
      const body = route.request().postDataJSON();
      if (body.preview) {
        await new Promise((r) => setTimeout(r, 1500));
        await route.fulfill({ json: { ok: true, html: html(body.message) } }).catch(() => {});
      } else {
        await route.fulfill({ json: { ok: true } });
      }
    });
    await page.goto(studioLink());
    await page.locator("#pv-message").fill("hello");
    await page.waitForTimeout(600);
    await page.getByRole("button", { name: "Send reply" }).click();
    await expect(page.getByText("Sent.")).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(page.getByTitle("Email preview")).toHaveCount(0);
    await expect(page.locator("#pv-message")).toHaveValue("");
  });
});

test("the subject is capped where the endpoint caps it", async ({ page }) => {
  await page.goto(studioLink());
  await expect(page.locator("#pv-subject")).toHaveAttribute("maxlength", "200");
});

test("a refused preview says why instead of going blank", async ({ page }) => {
  await page.route("/api/reply", (route) =>
    route.fulfill({ status: 400, json: { ok: false, error: "That is too long to send." } }),
  );
  await page.goto(studioLink());
  await page.locator("#pv-message").fill("hello");
  await expect(page.getByText("That is too long to send.")).toBeVisible();
});

test.describe("an unsent reply", () => {
  // Leaving /studio costs more than the text. The grant was taken out of the
  // address bar on arrival, so a reload or a closed tab is a 404 on the way
  // back, and the only way in again is the Reply link in the notification.
  // These close the page with beforeunload enabled and watch for the prompt.
  const closeAndWatch = async (page: import("@playwright/test").Page) => {
    let asked = false;
    page.on("dialog", async (dialog) => {
      if (dialog.type() === "beforeunload") asked = true;
      await dialog.accept();
    });
    const closed = page.waitForEvent("close");
    await page.close({ runBeforeUnload: true });
    await closed;
    return asked;
  };

  test("asks before the page is left with a reply written", async ({ page }) => {
    await page.route("/api/reply", (route) => route.fulfill({ json: { ok: true, html: "<p>x</p>" } }));
    await page.goto(studioLink());
    await page.locator("#pv-message").click();
    await page.keyboard.type("half a thought");
    expect(await closeAndWatch(page)).toBe(true);
  });

  test("does not ask when nothing has been written", async ({ page }) => {
    await page.goto(studioLink());
    // A subject edit alone is not worth a prompt: it arrived prefilled.
    await page.locator("#pv-subject").click();
    await page.keyboard.type("!");
    await page.locator("#pv-message").click();
    await page.keyboard.type("   ");
    expect(await closeAndWatch(page)).toBe(false);
  });

  test("does not ask once the reply has been sent", async ({ page }) => {
    await page.route("/api/reply", (route) => route.fulfill({ json: { ok: true, html: "<p>x</p>" } }));
    await page.goto(studioLink());
    await page.locator("#pv-message").click();
    await page.keyboard.type("all done");
    await page.getByRole("button", { name: "Send reply" }).click();
    await expect(page.getByText("Sent.")).toBeVisible();
    expect(await closeAndWatch(page)).toBe(false);
  });
});
