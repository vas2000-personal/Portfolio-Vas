import type { Metadata } from "next";
import { Studio } from "@/components/Studio";

/**
 * The reply composer. Not linked from anywhere on the site, and kept out of
 * every index: `robots.ts` disallows it, and this asks crawlers that reach it
 * anyway not to keep it. Neither is a security control, which is why the route
 * behind it authenticates on every request rather than trusting the obscurity.
 */
export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false, nocache: true },
};

export default function StudioPage() {
  return <Studio />;
}
