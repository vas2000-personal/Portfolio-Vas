import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SectionLink } from "@/components/SectionLink";
import { StyleProvider } from "@/components/StyleProvider";
import { DEFAULT_CONFIG, domAttributes, noFlashScript } from "@/lib/style-config";
import { OG_IMAGE, SITE_URL } from "@/lib/site";
import { profile } from "@/content/profile";
import "./globals.css";

/* Self-hosted rather than fetched from Google while the site builds. Every
   one of these is a variable font, so a single file covers the whole span of
   weights the stylesheet sets, and the build no longer depends on reaching
   fonts.googleapis.com - which is what had been failing CI and the occasional
   deploy. The ranges are the weights actually used, so nothing outside them
   can be synthesised by accident. */
const inter = localFont({
  src: "./fonts/inter.woff2",
  weight: "400 700",
  variable: "--font-inter",
  display: "swap",
});
const sora = localFont({
  src: "./fonts/sora.woff2",
  weight: "500 700",
  variable: "--font-sora",
  display: "swap",
});
const jetbrains = localFont({
  src: "./fonts/jetbrains.woff2",
  weight: "400 700",
  variable: "--font-jetbrains",
  display: "swap",
});
const newsreader = localFont({
  src: "./fonts/newsreader.woff2",
  weight: "400 600",
  variable: "--font-newsreader",
  display: "swap",
});

const description =
  "Vasanth Anbukumar builds full-stack web applications: admin interfaces, Rust and Python services, the databases underneath, and the tests that gate the build.";

const title = `${profile.name} · ${profile.eyebrow}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s · ${profile.name}` },
  description,
  authors: [{ name: profile.name }],
  creator: profile.name,
  // One page, so the canonical is unconditional. It exists to collapse the
  // query strings the style switcher hands out: every ?look= permutation is
  // the same document, and without this each shared link is a separate URL to
  // a crawler.
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    type: "profile",
    url: SITE_URL,
    siteName: profile.name,
    locale: "en_US",
    // A purpose-built card rather than the bare headshot: a portrait crops
    // badly to 1.91:1, which is the ratio every platform renders at.
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [OG_IMAGE.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0b10" },
    { media: "(prefers-color-scheme: light)", color: "#faf7f0" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      // Server-rendered defaults. The inline script below replaces these with
      // the visitor's stored look before the first paint.
      {...domAttributes(DEFAULT_CONFIG)}
      className={`${inter.variable} ${sora.variable} ${jetbrains.variable} ${newsreader.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashScript() }} />
      </head>
      <body>
        {/* Targets the <main> every page renders, not a section of the home
            page: this is in the shared layout, so pointing it at "about" left
            it dangling on the 404. */}
        <SectionLink className="sr-only" to="content">
          Skip to content
        </SectionLink>
        <StyleProvider>{children}</StyleProvider>

        {/* Both report to same-origin paths that Vercel injects at the edge
            (/_vercel/...), so the Content-Security-Policy stays as tight as it
            was: no external origin has to be allowed for either. They are inert
            anywhere other than a Vercel deployment, including locally. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
