import { profile } from "@/content/profile";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

export function Credentials({ n }: { n: string }) {
  return (
    <SectionShell id="credentials" n={n} title="Credentials">
      <div className={styles.timeline}>
        {profile.credentials.map((c) => (
          <article key={c.name} className={styles.credential}>
            <div className={styles.entryDates}>{c.year}</div>
            <div>
              <h3 className={styles.credentialName}>{c.name}</h3>
              <div className={styles.credentialOrg}>{c.org}</div>
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}
