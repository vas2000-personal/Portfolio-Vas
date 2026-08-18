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
 * One page, one entry.
 *
 * The sections are fragments on this document, not routes, so they do not
 * belong here: a sitemap lists URLs a crawler can fetch, and `#work` fetches
 * the same bytes as `/`. If a section ever becomes a real route under
 * `src/app/`, add it here at the same time.
 *
 * `lastModified` is build time, which for a site deployed from a commit is
 * exactly what it should mean.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
