import { NextResponse } from "next/server";
import { profile } from "@/content/profile";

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

const bad = (message: string, status = 400) =>
  NextResponse.json({ ok: false, error: message }, { status });

export async function POST(request: Request) {
  const key = process.env.PORTFOLIO_EMAIL_RESEND_API_KEY;
  const domain = process.env.PORTFOLIO_EMAIL_RESEND_EMAIL_DOMAIN;
  if (!key || !domain) {
    // A misconfigured deployment, not a bad request.
    return bad("Sending is not configured on this deployment.", 503);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return bad("Expected JSON.");
  }

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const name = str(body.name);
  const email = str(body.email);
  const message = str(body.message);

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

  const from = `Portfolio <portfolio@${domain}>`;
  const who = name ? `${name} <${email}>` : email;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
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
      text: [message, "", "---", `From: ${who}`, "Sent from the contact form."].join("\n"),
    }),
  });

  if (!response.ok) {
    // Logged with the status so a delivery failure is diagnosable from the
    // function logs, but not echoed to the sender: the body can name the
    // verified domain and the key's prefix.
    console.error("resend rejected the message", response.status, await response.text());
    return bad("The message could not be sent.", 502);
  }

  return NextResponse.json({ ok: true });
}
