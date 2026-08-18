import type { MetadataRoute } from "next";
import { profile } from "@/content/profile";

/**
 * Prerendered at build time rather than generated per request.
 *
 * Required under `output: "export"`, and correct regardless: there is no server
 * in the deployed site to run this on demand, so the only moment it can run is
 * the build.
 */
export const dynamic = "force-static";

/**
 * Metadata for the case where someone saves the site rather than bookmarks it.
 *
 * `display: "browser"` on purpose. The install criteria want standalone plus a
 * service worker, and this is a single static page: presenting it as an app
 * would promise offline behaviour and chrome-less navigation that do not
 * exist. What the manifest is actually here for is the name and the icon, so
 * a saved shortcut is not "vas-anbu.dev" next to a blank tile.
 *
 * `theme_color` is the Terminal preset, which is what the site opens in. The
 * <meta name="theme-color"> pair in layout.tsx tracks the visitor's scheme and
 * takes precedence in the browser UI; this is the fallback for surfaces that
 * only read the manifest.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${profile.name} · ${profile.eyebrow}`,
    short_name: profile.name.split(" ")[0],
    description: profile.tagline,
    start_url: "/",
    display: "browser",
    background_color: "#0a0b10",
    theme_color: "#0a0b10",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
