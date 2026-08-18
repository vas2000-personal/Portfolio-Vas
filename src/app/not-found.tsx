import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { Cursor } from "@/components/Cursor";
import { RedirectHome } from "@/components/RedirectHome";
import { ScrambleText } from "@/components/ScrambleText";
import { profile } from "@/content/profile";
import styles from "@/components/site.module.css";

export const metadata = {
  title: "Not found",
  // A 404 is not a page anyone should arrive at from a search result.
  robots: { index: false, follow: true },
};

/**
 * Served by the host for any path that is not in the export.
 *
 * It keeps the backdrop and the theme so a mistyped URL still looks like this
 * site rather than a bare host error, and it carries the same `id="content"`
 * landmark the skip link in the layout points at.
 *
 * No rail: the rail is a table of contents for a page that is not here, and
 * every one of its links would need somewhere to go back to.
 *
 * The heading is deliberately not scrambled. It is long enough to wrap, and
 * the effect substitutes glyphs of other widths, so it would re-break itself
 * mid-animation and shove the rest of the page around. The short mono lines
 * either side of it cannot.
 */
export default function NotFound() {
  return (
    <main id="content" tabIndex={-1} className={styles.page}>
      <Backdrop />
      <Cursor />

      <div className={styles.shell}>
        <div className={styles.notFound}>
          <p className={styles.notFoundCode}>
            <ScrambleText text="404" duration={620} />
          </p>
          <h1 className={styles.notFoundTitle}>That page is not here.</h1>
          <p className={styles.notFoundBody}>
            The link may be out of date, or the address may have a typo in it. Everything on this
            site lives on one page.
          </p>

          <RedirectHome />

          {/* The real control. The countdown is a convenience on top of it, so
              this still works with JavaScript off or the timer never firing. */}
          <Link className={styles.notFoundLink} href="/">
            Go to {profile.name.split(" ")[0]}&rsquo;s portfolio &rarr;
          </Link>
        </div>
      </div>
    </main>
  );
}
