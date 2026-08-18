"use client";

import { profile } from "@/content/profile";
import { newTab, newTabLabel } from "@/lib/links";
import { Icon } from "./Icon";
import { SectionLink } from "./SectionLink";
import styles from "./site.module.css";

/**
 * The four links off the site, as their own column.
 *
 * A labelled landmark rather than a bare div: it is a distinct set of
 * navigation from the section list in the rail, and without a label the two
 * are announced identically. The same label is what the layout tests hold on
 * to, since the Contact section links to the same places.
 *
 * An entry pointing at a section scrolls there rather than navigating, so it
 * behaves like the rail's nav and leaves no fragment in the address bar.
 */
export function Socials() {
  return (
    <nav className={styles.socialsColumn} aria-label="Elsewhere">
      {profile.socials.map((s) =>
        s.href.startsWith("#") ? (
          <SectionLink
            key={s.label}
            className={styles.socialLink}
            to={s.href.slice(1)}
            aria-label={s.aria}
          >
            <Icon name={s.icon} />
          </SectionLink>
        ) : (
          <a
            key={s.label}
            className={styles.socialLink}
            href={s.href}
            aria-label={newTabLabel(s.aria, s.href)}
            {...newTab(s.href)}
          >
            <Icon name={s.icon} />
          </a>
        ),
      )}
    </nav>
  );
}
