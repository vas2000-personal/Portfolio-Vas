import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Newsreader, Sora } from "next/font/google";
import { SectionLink } from "@/components/SectionLink";
import { StyleProvider } from "@/components/StyleProvider";
import { DEFAULT_CONFIG, domAttributes, noFlashScript } from "@/lib/style-config";
import { profile } from "@/content/profile";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sora = Sora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-sora", display: "swap" });
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});
const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-newsreader",
  display: "swap",
});

const description =
  "Vasanth Anbukumar builds full-stack web applications: admin interfaces, Rust and Python services, the databases underneath, and the tests that gate the build.";

// Absolute URLs for the OpenGraph image. Set NEXT_PUBLIC_SITE_URL at deploy
// time; the default is the domain on the resume.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://vas-anbu.dev";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${profile.name} · ${profile.eyebrow}`,
    template: `%s · ${profile.name}`,
  },
  description,
  authors: [{ name: profile.name }],
  openGraph: {
    title: `${profile.name} · ${profile.eyebrow}`,
    description,
    type: "profile",
    images: [
      {
        url: profile.avatar.src,
        width: profile.avatar.width,
        height: profile.avatar.height,
        alt: profile.avatar.alt,
      },
    ],
  },
  robots: { index: true, follow: true },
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
        <SectionLink className="sr-only" to="about">
          Skip to content
        </SectionLink>
        <StyleProvider>{children}</StyleProvider>
      </body>
    </html>
  );
}
