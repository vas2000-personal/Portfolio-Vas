import { profile } from "@/content/profile";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

export function Toolbox({ n }: { n: string }) {
  return (
    <SectionShell id="stack" n={n} title="Toolbox">
      <div>
        {profile.stack.map((group) => (
          <div key={group.group} className={styles.stackGroup}>
            <div className={styles.stackName}>{group.group}</div>
            <ul className={styles.tags}>
              {group.items.map((item) => (
                <li key={item} className={styles.tag}>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}
