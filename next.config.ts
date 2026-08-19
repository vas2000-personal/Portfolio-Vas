import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Not a static export any more. The contact form posts to a route handler
  // that holds a Resend API key, and a key cannot live in a static site: there
  // is no server to keep it on. Every page here still prerenders, so what
  // Vercel serves is the same static HTML from its edge; the only thing that
  // runs on demand is /api/contact.

  // Images are still pre-derived rather than optimised per request. The avatar
  // is generated at exactly the size it is displayed (`npm run images`), so
  // there is nothing left for an optimizer to do and this avoids paying for
  // one. It means "already optimised", not "unoptimised".
  images: { unoptimized: true },

  // Keeps the dev server's build output away from the production one, so a
  // build (your own, or the one `npm test` runs) cannot tear down a dev server
  // you have open in another terminal. Two Next processes rewriting the same
  // chunks while the other reads them makes the site serve 500s out of nowhere,
  // with errors that point at missing files rather than at the cause.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  // Pin the trace root to this project. Without it Next walks up and finds an
  // unrelated lockfile in the home directory.
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
