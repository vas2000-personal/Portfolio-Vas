import type { ReactNode } from "react";
import { Reveal } from "../Reveal";
import type { SectionId } from "@/content/types";
import styles from "../site.module.css";

/**
 * Every section shares one frame: a numbered header, a hairline rule, and a
 * reveal on first scroll into view. `data-spy` is what the rail's scroll spy
 * watches.
 */
export function SectionShell({
  id,
  n,
  title,
  children,
}: {
  id: SectionId;
  n: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Reveal
      id={id}
      data-spy={id}
      className={styles.section}
      aria-labelledby={`${id}-title`}
      // Focusable only programmatically, so SectionLink can move focus here
      // after scrolling without adding a stop to the tab order.
      tabIndex={-1}
    >
      <header className={styles.sectionHead}>
        <span className={styles.sectionNum} aria-hidden="true">
          {n}
        </span>
        <h2 className={styles.sectionTitle} id={`${id}-title`}>
          {title}
        </h2>
        <span className={styles.sectionRule} aria-hidden="true" />
      </header>
      {children}
    </Reveal>
  );
}
