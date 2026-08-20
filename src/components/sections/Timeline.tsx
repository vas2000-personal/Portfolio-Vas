import type { Role, SectionId } from "@/content/types";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

/** Experience and Education share a shape, so they share a component. */
export function Timeline({
  id,
  n,
  title,
  entries,
}: {
  id: SectionId;
  n: string;
  title: string;
  entries: Role[];
}) {
  return (
    <SectionShell id={id} n={n} title={title}>
      <div className={styles.timeline}>
        {entries.map((entry) => (
          <article key={`${entry.org}-${entry.role}`} className={styles.entry}>
            <div className={styles.entryDates}>{entry.dates}</div>
            <div>
              <h3 className={styles.entryRole}>{entry.role}</h3>
              <div className={styles.entryOrg}>{entry.org}</div>
              {/* An entry with nothing to claim yet renders none. An empty
                  <ul> is a list announced as having no items, which is worse
                  than the absence it is standing in for. */}
              {entry.bullets.length > 0 && (
                <ul className={styles.bullets}>
                  {entry.bullets.map((bullet) => (
                    <li key={bullet} className={styles.bullet}>
                      <span className={styles.bulletMark} aria-hidden="true">
                        –
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}
