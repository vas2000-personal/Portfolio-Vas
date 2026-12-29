import { profile } from "@/content/profile";
import { newTab, newTabLabel } from "@/lib/links";
import { Icon } from "../Icon";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

/**
 * A way through to the working demos. It is a section rather than a line in
 * the work list because the demos cover a different set of things than the
 * work above, and burying the only interactive thing on the site inside a
 * card heading was asking people not to find it.
 */
export function Demos({ n }: { n: string }) {
  return (
    <SectionShell id="demos" n={n} title="Demos">
      <p className={styles.demosLede}>{profile.demosBlurb}</p>
      <a
        className={styles.demosLink}
        href={profile.demos}
        {...newTab(profile.demos)}
        aria-label={newTabLabel("The demo shelf", profile.demos)}
      >
        {profile.demos.replace(/^https?:\/\//, "")}
        <Icon name="external" size={13} />
      </a>
    </SectionShell>
  );
}
