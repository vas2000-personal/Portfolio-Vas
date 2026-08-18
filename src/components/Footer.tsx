"use client";

import { profile } from "@/content/profile";
import { useScrolled } from "@/hooks/useScrolled";
import { SectionLink } from "./SectionLink";
import styles from "./site.module.css";

/**
 * The line at the end of the article column.
 *
 * The year is read at render. On the server that is build time, which is close
 * enough for a copyright line and avoids shipping a hydration mismatch for the
 * sake of one digit that changes annually.
 */
export function Footer() {
  const scrolled = useScrolled(240);

  return (
    <footer className={styles.footer}>
      <span>
        {profile.footer} · {new Date().getFullYear()}
      </span>
      <SectionLink
        className={styles.footerLink}
        to="about"
        data-shown={scrolled ? "true" : "false"}
        // Hidden by `visibility`, so it is already out of the tab order. This
        // keeps it out of the accessibility tree as well while it is down,
        // rather than announcing a link that does nothing.
        aria-hidden={scrolled ? undefined : "true"}
        tabIndex={scrolled ? undefined : -1}
      >
        back to top ↑
      </SectionLink>
    </footer>
  );
}
