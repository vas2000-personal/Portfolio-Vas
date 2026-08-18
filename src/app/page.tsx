import { Backdrop } from "@/components/Backdrop";
import { Cursor } from "@/components/Cursor";
import { Rail } from "@/components/Rail";
import { SectionLink } from "@/components/SectionLink";
import { StyleSwitcher } from "@/components/StyleSwitcher";
import { About } from "@/components/sections/About";
import { Approach } from "@/components/sections/Approach";
import { Contact } from "@/components/sections/Contact";
import { Credentials } from "@/components/sections/Credentials";
import { Timeline } from "@/components/sections/Timeline";
import { Toolbox } from "@/components/sections/Toolbox";
import { Work } from "@/components/sections/Work";
import { NAV, profile } from "@/content/profile";
import styles from "@/components/site.module.css";

/** Section numbers come from one place so the rail and the headers agree. */
const n = (id: string) => NAV.find((item) => item.id === id)?.n ?? "";

export default function Page() {
  return (
    <main className={styles.page}>
      <Backdrop />
      <Cursor />
      <StyleSwitcher />

      <div className={styles.shell}>
        <div className={styles.wrap}>
          <Rail />

          <div className={styles.main}>
            <About n={n("about")} />
            <Work n={n("work")} />
            <Toolbox n={n("stack")} />
            <Approach n={n("approach")} />
            <Timeline id="experience" n={n("experience")} title="Experience" entries={profile.experience} />
            <Timeline id="education" n={n("education")} title="Education" entries={profile.education} />
            <Credentials n={n("credentials")} />
            <Contact n={n("contact")} />

            <footer className={styles.footer}>
              <span>
                {profile.footer} · {new Date().getFullYear()}
              </span>
              <SectionLink className={styles.footerLink} to="about">
                back to top ↑
              </SectionLink>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
