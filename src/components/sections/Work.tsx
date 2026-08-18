import { profile } from "@/content/profile";
import { newTab, newTabLabel } from "@/lib/links";
import type { WorkItem } from "@/content/types";
import { Icon } from "../Icon";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

function WorkBody({ item, n }: { item: WorkItem; n: string }) {
  return (
    <>
      <span className={styles.workNum} aria-hidden="true">
        {n}
      </span>
      <div>
        <div className={styles.workTitleRow}>
          <h3 className={styles.workTitle}>
            {item.title}
            {item.href && <Icon name="external" size={14} />}
          </h3>
          <span className={styles.workTag}>{item.tag}</span>
        </div>
        <p className={styles.workDesc}>{item.desc}</p>
        {item.stat && <div className={styles.workStat}>{item.stat}</div>}
        <div className={styles.workMeta}>{item.meta}</div>
      </div>
    </>
  );
}

export function Work({ n }: { n: string }) {
  return (
    <SectionShell id="work" n={n} title="Selected work">
      <div className={styles.workList}>
        {profile.work.map((item, i) => {
          const num = String(i + 1).padStart(2, "0");
          return item.href ? (
            <a
              key={item.title}
              className={styles.workItem}
              href={item.href}
              {...newTab(item.href)}
              aria-label={newTabLabel(`${item.title}, the repository`, item.href)}
            >
              <WorkBody item={item} n={num} />
            </a>
          ) : (
            <article key={item.title} className={styles.workItem}>
              <WorkBody item={item} n={num} />
            </article>
          );
        })}
      </div>

      <h3 className={styles.subHead}>Also building</h3>
      <div className={styles.cards}>
        {profile.sideProjects.map((p) => (
          <article key={p.title} className={styles.card}>
            <h4 className={styles.cardTitle}>{p.title}</h4>
            <p className={styles.cardDesc}>{p.desc}</p>
            <div className={styles.cardMeta}>{p.meta}</div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}
