/**
 * Mints a studio link for one address, from the admin token.
 *
 * The composer is reached by clicking Reply in a contact notification, and that
 * is the only way in by design: `/studio` verifies the grant in the URL on the
 * server and answers 404 to everything else. This is the way in when there is
 * no notification to click, because the grant expired, because the message came
 * some other way, or because you are looking at the composer locally.
 *
 * It is deliberately not a field on the page. The admin token is a master key,
 * and a master key in a URL is a master key in browser history, in referers,
 * and in whatever indexes the page. So the token stays here, in a terminal, and
 * only the bounded capability it signs travels: permission to email one address
 * for 30 days, which is the same thing the notification's button carries.
 *
 *   node scripts/reply-link.mts dana@example.com ["Re: something"]
 *
 * The token comes from PORTFOLIO_ADMIN_TOKEN. Copy it from the host's
 * environment settings rather than keeping a second copy of it anywhere.
 */
import { signGrant } from "../src/lib/grant.ts";
import { SITE_URL } from "../src/lib/site.ts";

const [to, subject] = process.argv.slice(2);
const secret = process.env.PORTFOLIO_ADMIN_TOKEN ?? "";

function die(message: string): never {
  console.error(message);
  process.exit(1);
}

if (!to) die("Usage: node scripts/reply-link.mts <address> [subject]");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) die(`Not an address: ${to}`);
// The same floor the route and the page enforce. A short secret is not a
// configuration choice, it is a signing key nobody should be able to guess.
if (secret.length < 24) {
  die("PORTFOLIO_ADMIN_TOKEN is not set, or is shorter than 24 characters.");
}

const url = new URL("/studio", SITE_URL);
url.searchParams.set("to", to);
if (subject) url.searchParams.set("subject", subject);
url.searchParams.set("grant", signGrant(to, secret));

console.log(url.toString());
console.log("\nGood for 30 days, for that address only. Rotating the token revokes it.");
