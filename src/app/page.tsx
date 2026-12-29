import { Backdrop } from "@/components/Backdrop";
import { Cursor } from "@/components/Cursor";
import { Footer } from "@/components/Footer";
import { Rail } from "@/components/Rail";
import { Socials } from "@/components/Socials";
import { StyleSwitcher } from "@/components/StyleSwitcher";
import { About } from "@/components/sections/About";
import { Approach } from "@/components/sections/Approach";
import { Contact } from "@/components/sections/Contact";
import { Credentials } from "@/components/sections/Credentials";
import { Demos } from "@/components/sections/Demos";
import { Timeline } from "@/components/sections/Timeline";
import { Toolbox } from "@/components/sections/Toolbox";
import { Work } from "@/components/sections/Work";
import { NAV, profile } from "@/content/profile";
import styles from "@/components/site.module.css";

/** Section numbers come from one place so the rail and the headers agree. */
const n = (id: string) => NAV.find((item) => item.id === id)?.n ?? "";

export default function Page() {
  return (
    // `id` and `tabIndex` are the skip link's landing spot: it moves focus
    // here, and focus only moves to an element that can take it.
    <main id="content" tabIndex={-1} className={styles.page}>
      <Backdrop />
      <Cursor />
      <StyleSwitcher />

      {/* Three columns, but only the last one is really in the flow. The
          socials are fixed and the rail's box is derived from the window, so
          the wrap's height is the article's height and nothing else. The
          footer can therefore sit at the end of the article, where it reads,
          without any of it reaching the rail. */}
      <div className={styles.shell}>
        <div className={styles.wrap}>
          <Socials />
          <Rail />

          <div className={styles.main}>
            <About n={n("about")} />
            <Work n={n("work")} />
            <Toolbox n={n("stack")} />
            <Approach n={n("approach")} />
            <Timeline id="experience" n={n("experience")} title="Experience" entries={profile.experience} />
            <Timeline id="education" n={n("education")} title="Education" entries={profile.education} />
            <Credentials n={n("credentials")} />
            <Demos n={n("demos")} />
            <Contact n={n("contact")} />
            <Footer />
          </div>
        </div>
      </div>
    </main>
  );
}
