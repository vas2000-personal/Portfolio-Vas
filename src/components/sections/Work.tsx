import { profile } from "@/content/profile";
import { newTab, newTabLabel } from "@/lib/links";
import type { SideProject, WorkItem } from "@/content/types";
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

/**
 * A side-project card, linked when there is somewhere to link to.
 *
 * Same rule as the work items above: an entry without an `href` renders as a
 * plain card rather than a dead link, so a repository going private is one
 * line removed rather than a broken destination left on the page.
 */
function SideCard({ project }: { project: SideProject }) {
  const body = (
    <>
      <h4 className={styles.cardTitle}>
        {project.title}
        {project.href && <Icon name="external" size={13} />}
      </h4>
      <p className={styles.cardDesc}>{project.desc}</p>
      <div className={styles.cardMeta}>{project.meta}</div>
    </>
  );

  return project.href ? (
    <a
      className={styles.card}
      href={project.href}
      {...newTab(project.href)}
      aria-label={newTabLabel(`${project.title}, the repository`, project.href)}
    >
      {body}
    </a>
  ) : (
    <article className={styles.card}>{body}</article>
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

      <h3 className={styles.subHead}>
        Also building
        <a
          className={styles.demoLink}
          href={profile.demos}
          {...newTab(profile.demos)}
          aria-label={newTabLabel("Interactive demos of these projects", profile.demos)}
        >
          Demo
        </a>
      </h3>
      <div className={styles.cards}>
        {profile.sideProjects.map((p) => (
          <SideCard key={p.title} project={p} />
        ))}
      </div>
    </SectionShell>
  );
}
