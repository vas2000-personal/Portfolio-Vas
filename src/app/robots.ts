import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Prerendered at build time. Nothing in it varies per request. */
export const dynamic = "force-static";

/**
 * The site is public, so this mostly points crawlers at the sitemap rather
 * than keeping them out.
 *
 * The exception is /studio, which is a reply composer rather than part of the
 * site. Disallowing it keeps it out of results; it is not what keeps it shut.
 * That is the token the route behind it checks on every request, because a
 * robots rule is a request, and the crawlers worth worrying about ignore it.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/studio", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
