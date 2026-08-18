"use client";

import { profile } from "@/content/profile";
import { Icon } from "./Icon";
import styles from "./site.module.css";

/**
 * The four links off the site, as their own column.
 *
 * A labelled landmark rather than a bare div: it is a distinct set of
 * navigation from the section list in the rail, and without a label the two
 * are announced identically. The same label is what the layout tests hold on
 * to, since the Contact section links to the same places.
 */
export function Socials() {
  return (
    <nav className={styles.socialsColumn} aria-label="Elsewhere">
      {profile.socials.map((s) => (
        <a
          key={s.label}
          className={styles.socialLink}
          href={s.href}
          aria-label={s.aria}
          target={s.href.startsWith("http") ? "_blank" : undefined}
          rel={s.href.startsWith("http") ? "noreferrer noopener" : undefined}
        >
          <Icon name={s.icon} />
        </a>
      ))}
    </nav>
  );
}
