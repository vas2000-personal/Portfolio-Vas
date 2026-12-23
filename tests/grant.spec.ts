import { expect, test } from "@playwright/test";
import { signGrant, verifyGrant } from "../src/lib/grant";

/**
 * The grant is what a Reply button in a notification carries, and it is the
 * one credential on this site that travels in a URL. These are the properties
 * that make that acceptable.
 */

const SECRET = "a-test-secret-of-more-than-24-chars";

test("a grant authorises the address it was minted for", () => {
  const grant = signGrant("dana@example.com", SECRET);
  expect(verifyGrant(grant, "dana@example.com", SECRET)).toBe(true);
});

test("a grant cannot be replayed against a different address", () => {
  // The whole reason this is safe to put in a link: leaking it does not buy
  // the ability to mail anyone else.
  const grant = signGrant("dana@example.com", SECRET);
  expect(verifyGrant(grant, "someone@else.com", SECRET)).toBe(false);
  expect(verifyGrant(grant, "dana@example.com.evil.com", SECRET)).toBe(false);
  expect(verifyGrant(grant, "", SECRET)).toBe(false);
});

test("a grant is worthless under a different signing key", () => {
  // Rotating the admin token in the dashboard revokes every grant ever issued,
  // which is what makes rotation a complete answer rather than a partial one.
  const grant = signGrant("dana@example.com", SECRET);
  expect(verifyGrant(grant, "dana@example.com", "a-different-secret-over-24-chars")).toBe(false);
});

test("a grant expires", () => {
  const expired = signGrant("dana@example.com", SECRET, -1);
  expect(verifyGrant(expired, "dana@example.com", SECRET)).toBe(false);
});

test("the expiry cannot be extended without the key", () => {
  const grant = signGrant("dana@example.com", SECRET, -1);
  const [, signature] = grant.split(".");
  const forged = `${Date.now() + 86_400_000}.${signature}`;
  expect(verifyGrant(forged, "dana@example.com", SECRET)).toBe(false);
});

test("malformed input is rejected rather than throwing", () => {
  for (const junk of ["", ".", "abc", "abc.def", "12345", "..", "9999999999999."]) {
    expect(verifyGrant(junk, "dana@example.com", SECRET)).toBe(false);
  }
});

test("two grants for the same address differ, and both verify", () => {
  // They embed a timestamp, so they are not a stable identifier that could be
  // recognised across emails.
  const a = signGrant("dana@example.com", SECRET, 30);
  const b = signGrant("dana@example.com", SECRET, 31);
  expect(a).not.toBe(b);
  expect(verifyGrant(a, "dana@example.com", SECRET)).toBe(true);
  expect(verifyGrant(b, "dana@example.com", SECRET)).toBe(true);
});

test("the address binding ignores case and surrounding whitespace", () => {
  // A mail client or the studio form can hand the address back recased.
  const grant = signGrant("Dana@Example.com", SECRET);
  expect(verifyGrant(grant, "dana@example.com", SECRET)).toBe(true);
  expect(verifyGrant(grant, " DANA@EXAMPLE.COM ", SECRET)).toBe(true);
  expect(verifyGrant(grant, "dana@example.co", SECRET)).toBe(false);
});
