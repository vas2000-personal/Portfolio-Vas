import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Prerendered at build time rather than generated per request.
 *
 * Required under `output: "export"`, and correct regardless: there is no server
 * in the deployed site to run this on demand, so the only moment it can run is
 * the build.
 */
export const dynamic = "force-static";

/**
 * Everything is public and there is nothing to hide, so this is mostly here to
 * point crawlers at the sitemap rather than to keep them out.
 *
 * Emitted as a static /robots.txt at build time, which is what the export
 * needs: there is no server to generate it on request.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
