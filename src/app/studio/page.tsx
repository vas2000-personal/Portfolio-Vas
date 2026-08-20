import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Studio } from "@/components/Studio";
import { verifyGrant } from "@/lib/grant";

/**
 * The reply composer, behind the same credential the send route checks.
 *
 * The gate is here, on the page, not on the controls inside it. A composer that
 * renders for anyone and refuses at the Send button still tells an unauthorised
 * visitor that a composer exists, what it is for, and which address it sends
 * from. This answers 404 instead: the site's own not-found page, with a real
 * 404 status, indistinguishable from a path that was never built.
 *
 * That means the page cannot be prerendered. It reads the query string on the
 * server and decides per request, which is the only place the grant can be
 * checked, since the signature has to be verified against a secret the browser
 * never sees.
 *
 * The way in is a Reply button in a contact notification, which carries a grant
 * minted for the one address that wrote in. There is deliberately no way to
 * present the admin token here: a token in a URL is a master key in browser
 * history, in referers, and in whatever indexes the mailbox. `npm run
 * reply-link` mints a link from the token instead, so the key stays where it is
 * and only the bounded capability travels.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false, nocache: true },
};

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

  const secret = process.env.PORTFOLIO_ADMIN_TOKEN;
  // Same rule as /api/reply: an unconfigured deployment is not a deployment
  // this page exists on. Nothing here is safe to render without a secret to
  // check the grant against, and "not configured" is itself a disclosure.
  if (!secret || secret.length < 24) notFound();

  const to = one(params.to);
  const grant = one(params.grant);
  if (!to || !grant || !verifyGrant(grant, to, secret)) notFound();

  return <Studio to={to} subject={one(params.subject) || "Re: your message"} grant={grant} />;
}
