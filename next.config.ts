import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Every route here prerenders: no route handlers, no middleware, nothing
  // that reads a request. So the build emits plain files into out/ and the
  // host is a CDN rather than a Node process. Nothing to keep warm, nothing
  // to patch, and the deploy is a directory upload.
  output: "export",

  // The other half of that trade. With no server there is no image optimizer
  // at request time, so whatever sits in public/ is byte for byte what a
  // visitor downloads. `npm run images` is what makes that safe: it derives
  // correctly sized assets from assets/headshot.png ahead of time, so this
  // flag means "already optimised", not "unoptimised".
  images: { unoptimized: true },

  // Keeps the dev server's build output away from the production one, so a
  // build (your own, or the one `npm test` runs) cannot tear down a dev server
  // you have open in another terminal. Two Next processes rewriting the same
  // chunks while the other reads them makes the site serve 500s out of nowhere,
  // with errors that point at missing files rather than at the cause.
  //
  // It has to be done in this direction. Under `output: "export"` Next treats a
  // distDir other than ".next" as the *export output* directory and forces the
  // intermediate build back into ".next" regardless (see hasCustomExportOutput
  // in next/dist/export/utils). So a custom distDir cannot move a production
  // build off ".next"; only dev can be moved off it.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  // Pin the trace root to this project. Without it Next walks up and finds an
  // unrelated lockfile in the home directory.
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
