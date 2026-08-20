/**
 * Where the site lives, in one place.
 *
 * Absolute URLs are needed in three unrelated spots: the canonical link, the
 * OpenGraph image, and the sitemap. Each of them used to be free to disagree,
 * and a stale absolute URL is the kind of thing nobody notices until a link
 * preview renders blank.
 *
 * `NEXT_PUBLIC_SITE_URL` is read at build time, not at request time: every
 * page that uses it prerenders, so the value is baked into the output and
 * changing it later means rebuilding. Set it in the host's build environment.
 */
const FALLBACK = "https://vas-anbu.dev";

/** No trailing slash: everything here joins paths onto it. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? FALLBACK).replace(/\/+$/, "");

/** The hostname on its own, for anywhere the scheme would be noise. */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

/** The link preview card. Regenerate with `npm run images`. */
export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "Vasanth Anbukumar, Software Engineer: full-stack, backend, quality",
} as const;
