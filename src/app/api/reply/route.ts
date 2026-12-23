import { timingSafeEqual } from "node:crypto";
import { render } from "@react-email/render";
import { NextResponse } from "next/server";
import { ReplyEmail } from "@/emails/ReplyEmail";
import { resolveStyle } from "@/emails/theme";
import { profile } from "@/content/profile";
import { verifyGrant } from "@/lib/grant";
import { cleanBody, cleanHeader } from "@/lib/sanitize";

/**
 * Sends a reply, as me, to an address given in the request.
 *
 * That sentence is the whole security problem: an open endpoint that sends
 * mail from a verified domain to anywhere is a spam relay, and it would be one
 * wearing this domain's reputation. So it is behind a shared secret, and if the
 * secret is not configured the route reports itself missing rather than
 * defaulting to open.
 *
 *   PORTFOLIO_ADMIN_TOKEN   long random string, set in Vercel only
 *
 * A shared secret is not much of an authentication system. It is proportionate
 * to one person sending occasional replies, and the blast radius is bounded:
 * the token is rotated from the dashboard, and nothing behind it can read
 * anything, only send. If this grows past that it wants a real session.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIMITS = { to: 200, subject: 200, message: 20_000 };

/** True for a string far past its cap, before any cleaning has run. */
const tooLong = (v: unknown, cap: number) => typeof v === "string" && v.length > cap * 2;

/** application/json, with or without parameters such as a charset. */
const isJson = (request: Request) =>
  (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() ===
  "application/json";

const bad = (message: string, status = 400) =>
  NextResponse.json({ ok: false, error: message }, { status });

/** Compared without leaking where it stopped matching. */
function tokenMatches(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  // timingSafeEqual throws on a length mismatch, which is a side channel of its
  // own, so the lengths are compared first and the result folded together.
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const key = process.env.PORTFOLIO_EMAIL_RESEND_API_KEY;
  const domain = process.env.PORTFOLIO_EMAIL_RESEND_EMAIL_DOMAIN;
  const admin = process.env.PORTFOLIO_ADMIN_TOKEN;

  // Not 503. An unconfigured token means this is not meant to be reachable at
  // all, and "not configured" would tell an unauthenticated caller both that
  // the endpoint exists and what it is waiting for.
  if (!admin || admin.length < 24) return bad("Not found.", 404);
  if (!key || !domain) return bad("Sending is not configured.", 503);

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

  // Only the recipient is read before authorization, because a grant is
  // checked against it. Everything else waits until the caller has shown a
  // key, so an anonymous request costs one header compare and one HMAC.
  const str = cleanHeader;
  const to = str(body.to);

  // Two ways in, and they authorise different things.
  //
  // The header is the master key: any recipient, no expiry. The grant is a
  // capability minted for one address when that address wrote in, and it is
  // checked against the recipient in this request, so it cannot be replayed
  // at anyone else. Whichever is presented, the answer is the same 401.
  const header = request.headers.get("x-admin-token") ?? "";
  const grant = typeof body.grant === "string" ? body.grant : "";
  const authorised =
    (header !== "" && tokenMatches(header, admin)) ||
    (grant !== "" && to !== "" && verifyGrant(grant, to, admin));
  if (!authorised) return bad("Not authorised.", 401);

  // Control characters out, the same as the contact route: `subject` is a mail
  // header, and a newline in one is the oldest injection there is. The message
  // keeps its line breaks: the Markdown renderer is built on them.
  // Raw lengths first, so an oversized body is refused before it is cleaned.
  // Twice the cap, since cleaning can honestly shrink a value. The cleaned
  // values are checked against the caps themselves below.
  if (tooLong(body.subject, LIMITS.subject) || tooLong(body.message, LIMITS.message)) {
    return bad("That is too long to send.");
  }
  const subject = str(body.subject) || "Re: your message";
  const message = cleanBody(body.message);

  if (!to || !message) return bad("A recipient and a message are required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) return bad("That recipient looks wrong.");
  if (to.length > LIMITS.to || subject.length > LIMITS.subject || message.length > LIMITS.message) {
    return bad("That is too long to send.");
  }

  const style = resolveStyle(body.style);
  const preview = body.preview === true;
  const html = await render(
    ReplyEmail({
      message,
      from: { name: profile.name, role: profile.eyebrow, site: "vas-anbu.dev" },
      replyTo: profile.contactEmail,
      sentAt: new Date(),
      style,
    }),
  );

  // Rendered by the same call that sends, so what the composer shows and what
  // the recipient gets cannot drift: there is one template and one render, and
  // the only difference is whether the result is handed back or handed to
  // Resend. A second "preview renderer" would be a second thing to keep in
  // step, and it would be wrong exactly when it mattered.
  if (preview) return NextResponse.json({ ok: true, html });

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      // Fail rather than hang. See the same note in the contact route.
      signal: AbortSignal.timeout(10_000),
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        // On the domain DMARC is published for, so strict DKIM alignment holds.
        from: `${profile.name} <vas@${domain}>`,
        to: [to],
        reply_to: profile.contactEmail,
        subject,
        html,
        text: `${message}\n\n---\n${profile.name}\n${profile.eyebrow}\nhttps://vas-anbu.dev`,
      }),
    });
  } catch (error) {
    // An abort from the timeout, a DNS failure, a refused connection: fetch
    // rejects rather than returning a response, so without this the route
    // would throw past the 502 and answer a bare 500 page.
    console.error("the reply did not reach resend", error instanceof Error ? error.name : error);
    return bad("The reply could not be sent.", 502);
  }

  if (!response.ok) {
    // Reading the body can fail too, and must not turn this into a 500.
    const detail = await response.text().catch(() => "(unreadable body)");
    console.error("resend rejected the reply", response.status, detail);
    return bad("The reply could not be sent.", 502);
  }

  return NextResponse.json({ ok: true });
}
