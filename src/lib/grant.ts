import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * A capability to reply to one person, carried in a link.
 *
 * The studio's admin token is a master key: it authorises sending from a
 * verified domain to any address, which is the whole reason it is guarded. A
 * link in an email cannot carry that. A URL ends up in browser history, in
 * referers, and in whatever indexes the mailbox, and this particular URL is
 * sitting in an inbox indefinitely.
 *
 * So the link carries something much smaller: permission to email exactly the
 * address that already wrote in, and only for a while. If it leaks, what leaks
 * is the ability to send one message to one person who was already in a
 * conversation. That is a bounded loss rather than an open relay.
 *
 * The signing key is the admin token, which stays on the server. Sharing the
 * key is deliberate: it means revoking the master key revokes every grant, so
 * rotating it in the dashboard is a complete answer rather than a partial one.
 */

const SEP = ".";
const DEFAULT_TTL_DAYS = 30;

/**
 * The address as it is bound into a signature.
 *
 * Trimmed and lowercased, so a grant minted for `Dana@Example.com` still
 * verifies when the studio or a mail client hands back `dana@example.com`.
 * Only the binding is normalized; the route still sends to the address as
 * given. Local parts are technically case-sensitive, but no real mailbox
 * relies on that, and the loss is bounded to the same person.
 */
export function normalizeAddress(to: string): string {
  return to.trim().toLowerCase();
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** `<expiry>.<signature>`, where the address is authenticated but not carried. */
export function signGrant(to: string, secret: string, ttlDays = DEFAULT_TTL_DAYS): string {
  const expires = Date.now() + ttlDays * 86_400_000;
  // The address is in the signed payload but not in the token, because the
  // request states it anyway. Signing it is what binds the two together: a
  // grant for one recipient cannot be replayed against another.
  return `${expires}${SEP}${sign(`${normalizeAddress(to)}|${expires}`, secret)}`;
}

export function verifyGrant(token: string, to: string, secret: string): boolean {
  const [rawExpiry, signature] = token.split(SEP);
  const expires = Number(rawExpiry);
  if (!Number.isFinite(expires) || !signature) return false;
  if (Date.now() > expires) return false;

  const given = Buffer.from(signature);
  const matches = (address: string) => {
    const expected = Buffer.from(sign(`${address}|${expires}`, secret));
    // timingSafeEqual throws on a length mismatch, which is a side channel of
    // its own, so lengths are compared first and folded into the result.
    return expected.length === given.length && timingSafeEqual(expected, given);
  };
  // The raw form is still accepted so links minted before normalization, for
  // an address with capitals in it, keep working until they expire.
  const normalized = normalizeAddress(to);
  return matches(normalized) || (to !== normalized && matches(to));
}
