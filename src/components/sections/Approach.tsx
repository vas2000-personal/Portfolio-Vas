import { profile } from "@/content/profile";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

export function Approach({ n }: { n: string }) {
  return (
    <SectionShell id="approach" n={n} title="Approach">
      <div>
        {profile.approach.map((beat, i) => (
          <div key={beat} className={styles.beat}>
            <span className={styles.beatNum} aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <p className={styles.beatText}>{beat}</p>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}
