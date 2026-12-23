import { render } from "@react-email/render";
import { NextResponse } from "next/server";
import { ContactEmail } from "@/emails/ContactEmail";
import { resolveStyle } from "@/emails/theme";
import { profile } from "@/content/profile";
import { signGrant } from "@/lib/grant";
import { cleanBody, cleanHeader } from "@/lib/sanitize";
import { DEFAULT_CONFIG, decodeLook, encodeLook } from "@/lib/style-config";
import { SITE_URL } from "@/lib/site";

/**
 * Sends a contact message through Resend.
 *
 * This is the only thing on the site that runs per request. It exists because
 * an API key cannot be shipped to a browser, and a form that posts straight to
 * Resend from the client would be publishing one.
 *
 * The two variables are provisioned by the Resend integration on Vercel:
 *
 *   PORTFOLIO_EMAIL_RESEND_API_KEY        the key
 *   PORTFOLIO_EMAIL_RESEND_EMAIL_DOMAIN   a domain verified for sending
 *
 * Neither is prefixed NEXT_PUBLIC, which is what keeps them server-side. If
 * either is missing the route says so plainly rather than pretending to send:
 * the entire reason the form exists instead of a mailto: is that a sender
 * should never be left guessing whether their message went.
 */

export const runtime = "nodejs";
/** Reads a request body, so it can never be prerendered. */
export const dynamic = "force-dynamic";

/** Caps, so one request cannot post a novel or wedge the mail template. */
const LIMITS = { name: 120, email: 200, message: 6000 };

/** True for a string far past its cap, before any cleaning has run. */
const tooLong = (v: unknown, cap: number) => typeof v === "string" && v.length > cap * 2;

/** application/json, with or without parameters such as a charset. */
const isJson = (request: Request) =>
  (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() ===
  "application/json";

const bad = (message: string, status = 400) =>
  NextResponse.json({ ok: false, error: message }, { status });

export async function POST(request: Request) {
  const key = process.env.PORTFOLIO_EMAIL_RESEND_API_KEY;
  const domain = process.env.PORTFOLIO_EMAIL_RESEND_EMAIL_DOMAIN;
  if (!key || !domain) {
    // A misconfigured deployment, not a bad request.
    return bad("Sending is not configured on this deployment.", 503);
  }

  // A browser sends text/plain, form-encoded, and multipart bodies cross-site
  // without a CORS preflight, so accepting them would let any page post here
  // through its visitors. The real callers all declare JSON.
  if (!isJson(request)) return bad("Expected JSON.", 415);

  let body: Record<string, unknown> | null;
  try {
    body = await request.json();
  } catch {
    return bad("Expected JSON.");
  }
  // `null`, a number, a string, and an array all parse as JSON, and none of
  // them has fields to read. `null` in particular would throw on the first
  // property access and surface as a bare 500.
  if (!body || typeof body !== "object" || Array.isArray(body)) return bad("Expected JSON.");

  // Control characters are stripped, not just trimmed. `name` is written into
  // a mail subject, and a newline in a header is the oldest injection there is.
  // Resend takes JSON and encodes headers itself, so this is defence in depth
  // rather than the only thing standing there. The message is the exception:
  // it keeps its line breaks, which the template reads as paragraph and list
  // boundaries. See src/lib/sanitize.ts.
  // The caps are checked again on the cleaned values below. This first pass
  // is on the raw strings, so an oversized body is refused before any work is
  // done on it. Twice the cap, because cleaning can shrink a value that a
  // person typed honestly (CRLF folding, trailing blank lines).
  if (
    tooLong(body.name, LIMITS.name) ||
    tooLong(body.email, LIMITS.email) ||
    tooLong(body.message, LIMITS.message)
  ) {
    return bad("That message is too long to send.");
  }

  const str = cleanHeader;
  const name = str(body.name);
  const email = str(body.email);
  const message = cleanBody(body.message);

  // A field positioned off-screen and hidden from assistive technology, so a
  // person never sees it and never fills it. Anything that does is scripted.
  // Answered with a success, deliberately: telling a bot it was caught only
  // teaches whoever wrote it to stop filling the field.
  if (str(body.company)) return NextResponse.json({ ok: true });

  if (!email || !message) return bad("An email address and a message are required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return bad("That email address looks wrong.");
  if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message) {
    return bad("That message is too long to send.");
  }

  // The From address has to be on the domain DMARC is published for, not the
  // subdomain Resend bounces from: the policy on vas-anbu.dev is p=reject with
  // strict DKIM alignment, so a From anywhere else is rejected outright rather
  // than sent to spam.
  const from = `Portfolio <portfolio@${domain}>`;
  const who = name ? `${name} <${email}>` : email;
  const receivedAt = new Date();

  // Themed the way the sender had the site set when they wrote it. Narrowed
  // against the style vocabulary first, so nothing from the request reaches the
  // template except as a key that was found in a table.
  const style = resolveStyle(body.style);

  // Only when there is a key to sign with. Without one the email still sends,
  // it just offers the mail client alone, which needs nothing configured.
  const admin = process.env.PORTFOLIO_ADMIN_TOKEN;
  const subject = `Re: your message to ${SITE_URL.replace(/^https?:\/\//, "")}`;
  // Decoded through the vocabulary and re-encoded, so what ends up in the link
  // is built from values that were found in the allow-list rather than from
  // anything the request said.
  const look = encodeLook({ ...DEFAULT_CONFIG, ...decodeLook(str(body.look)) });

  const studioUrl =
    admin && admin.length >= 24
      ? `${SITE_URL}/studio?${new URLSearchParams({
          to: email,
          subject,
          grant: signGrant(email, admin),
          look,
        })}`
      : undefined;

  const html = await render(
    ContactEmail({ name, email, message, receivedAt, style, studioUrl }),
  );

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      // A hung upstream should fail, not hold the function open until the
      // platform kills it: the sender is watching a spinner the whole time, and
      // an abort gives them the honest 502 below instead of nothing.
      signal: AbortSignal.timeout(10_000),
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [profile.contactEmail],
        // So replying in the mail client answers the sender rather than the
        // sending domain, which nobody reads.
        reply_to: email,
        subject: `Portfolio: ${name || email}`,
        html,
        // Sent alongside the HTML, not instead of it. A client with HTML off, a
        // plain-text reader, and most spam filters all read this one, and a
        // message that exists only as markup looks empty to all three.
        text: [
          message,
          "",
          "---",
          `From: ${who}`,
          `Received: ${receivedAt.toUTCString()}`,
          "Sent from the contact form on vas-anbu.dev. Reply to answer the sender.",
        ].join("\n"),
      }),
    });
  } catch (error) {
    // An abort from the timeout, a DNS failure, a refused connection: fetch
    // rejects rather than returning a response, so without this the route
    // would throw past the 502 and answer a bare 500 page.
    console.error("the message did not reach resend", error instanceof Error ? error.name : error);
    return bad("The message could not be sent.", 502);
  }

  if (!response.ok) {
    // Logged with the status so a delivery failure is diagnosable from the
    // function logs, but not echoed to the sender: the body can name the
    // verified domain and the key's prefix.
    // Reading the body can fail too, and must not turn this into a 500.
    const detail = await response.text().catch(() => "(unreadable body)");
    console.error("resend rejected the message", response.status, detail);
    return bad("The message could not be sent.", 502);
  }

  return NextResponse.json({ ok: true });
}
