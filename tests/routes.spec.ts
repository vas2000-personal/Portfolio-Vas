import { expect, test } from "@playwright/test";
import { POST as contact } from "../src/app/api/contact/route";
import { POST as reply } from "../src/app/api/reply/route";
import { signGrant } from "../src/lib/grant";

/**
 * The two mail routes, called as functions: no server, no network. Resend is
 * replaced by a stub fetch, so nothing here can send mail, and the variables
 * the routes read are set per test to dummies.
 *
 * The email templates carry a `@jsxImportSource react` pragma so this runner,
 * which otherwise compiles JSX for component testing, produces elements that
 * React's server renderer accepts.
 */

const ADMIN = "routes-spec-admin-token-not-a-secret";
const TO = "dana@example.com";

function req(url: string, body: string, headers: Record<string, string> = {}) {
  return new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
}

const postContact = (body: unknown, headers?: Record<string, string>) =>
  contact(req("/api/contact", typeof body === "string" ? body : JSON.stringify(body), headers));
const postReply = (body: unknown, headers?: Record<string, string>) =>
  reply(req("/api/reply", typeof body === "string" ? body : JSON.stringify(body), headers));

let realFetch: typeof fetch;
let sent: number;
test.beforeEach(() => {
  process.env.PORTFOLIO_EMAIL_RESEND_API_KEY = "re_test_not_a_key";
  process.env.PORTFOLIO_EMAIL_RESEND_EMAIL_DOMAIN = "example.com";
  process.env.PORTFOLIO_ADMIN_TOKEN = ADMIN;
  realFetch = globalThis.fetch;
  sent = 0;
  globalThis.fetch = async () => {
    sent++;
    return new Response("{}", { status: 200 });
  };
});
test.afterEach(() => {
  globalThis.fetch = realFetch;
});

test("a valid contact message is handed to Resend", async () => {
  const res = await postContact({ email: TO, message: "hi" });
  expect(res.status).toBe(200);
  expect(sent).toBe(1);
});

test("a JSON body that is not an object is a 400, not a crash", async () => {
  for (const body of ["null", "42", '"text"', "[]", "true"]) {
    const c = await postContact(body);
    expect(c.status, `contact ${body}`).toBe(400);
    expect(await c.json(), `contact ${body}`).toEqual({ ok: false, error: "Expected JSON." });
    const r = await postReply(body, { "x-admin-token": ADMIN });
    expect(r.status, `reply ${body}`).toBe(400);
    expect(await r.json(), `reply ${body}`).toEqual({ ok: false, error: "Expected JSON." });
  }
  expect(sent).toBe(0);
});

test("a granted reply preview renders without sending", async () => {
  const res = await postReply({
    to: TO,
    message: "hello",
    preview: true,
    grant: signGrant(TO, ADMIN),
  });
  expect(res.status).toBe(200);
  expect((await res.json()).html).toContain("hello");
  expect(sent).toBe(0);
});

test("an unauthorized reply is refused before its message is processed", async () => {
  // Whitespace followed by one other character is the worst case for a
  // trailing-whitespace pass. None of it should be looked at without a key.
  const message = " \t".repeat(50_000) + "x";
  const started = Date.now();
  const res = await postReply({ to: TO, message, grant: "forged.grant" });
  expect(res.status).toBe(401);
  expect(Date.now() - started).toBeLessThan(1000);
});

test("an oversized contact message is refused before it is cleaned", async () => {
  const message = " ".repeat(200_000) + "x";
  const started = Date.now();
  const res = await postContact({ email: TO, message });
  expect(res.status).toBe(400);
  expect((await res.json()).error).toBe("That message is too long to send.");
  expect(Date.now() - started).toBeLessThan(1000);
  expect(sent).toBe(0);
});

test("an oversized reply is refused before it is cleaned", async () => {
  const res = await postReply({ to: TO, message: " ".repeat(200_000) + "x" }, { "x-admin-token": ADMIN });
  expect(res.status).toBe(400);
  expect(sent).toBe(0);
});

test("a Resend timeout or network error is the documented JSON 502", async () => {
  for (const failure of [
    new DOMException("The operation was aborted due to timeout", "TimeoutError"),
    new TypeError("fetch failed"),
  ]) {
    globalThis.fetch = async () => {
      throw failure;
    };
    const c = await postContact({ email: TO, message: "hi" });
    expect(c.status, failure.name).toBe(502);
    expect(await c.json()).toEqual({ ok: false, error: "The message could not be sent." });
    const r = await postReply({ to: TO, message: "hi" }, { "x-admin-token": ADMIN });
    expect(r.status, failure.name).toBe(502);
    expect(await r.json()).toEqual({ ok: false, error: "The reply could not be sent." });
  }
});

test("an unreadable Resend error body still ends in a 502", async () => {
  globalThis.fetch = async () =>
    new Response(
      new ReadableStream({
        start(controller) {
          controller.error(new Error("connection reset"));
        },
      }),
      { status: 500 },
    );
  const c = await postContact({ email: TO, message: "hi" });
  expect(c.status).toBe(502);
  const r = await postReply({ to: TO, message: "hi" }, { "x-admin-token": ADMIN });
  expect(r.status).toBe(502);
});

test("a body that is not declared as JSON is a 415, so no-preflight cross-site posts fail", async () => {
  const body = JSON.stringify({ email: TO, to: TO, message: "hi" });
  for (const type of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data"]) {
    const c = await postContact(body, { "content-type": type });
    expect(c.status, type).toBe(415);
    const r = await postReply(body, { "content-type": type, "x-admin-token": ADMIN });
    expect(r.status, type).toBe(415);
  }
  expect(sent).toBe(0);
  // A charset parameter is still JSON.
  const ok = await postContact(body, { "content-type": "application/json; charset=utf-8" });
  expect(ok.status).toBe(200);
});
