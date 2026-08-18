import { profile } from "@/content/profile";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

export function About({ n }: { n: string }) {
  return (
    <SectionShell id="about" n={n} title="About">
      <p className={styles.lead}>{profile.aboutLead}</p>
      <div className={styles.facts}>
        {profile.facts.map((fact) => (
          <div key={fact.k} className={styles.fact}>
            <div className={styles.factKey}>{fact.k}</div>
            <div className={styles.factValue}>{fact.v}</div>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}
