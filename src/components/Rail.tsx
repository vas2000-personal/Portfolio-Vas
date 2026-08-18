"use client";

import Image from "next/image";
import { useMemo, useRef } from "react";
import { NAV, profile } from "@/content/profile";
import { useRailGlitch } from "@/hooks/useRailGlitch";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { useEffectiveMotion } from "./StyleProvider";
import { Ticker } from "./ScrambleText";
import { Name } from "./Name";
import { SectionLink } from "./SectionLink";
import { Uptime } from "./Uptime";
import styles from "./site.module.css";

/**
 * The identity column: who, what, where to, and what is happening now.
 *
 * Its size and position are entirely CSS, derived from the window and the fixed
 * footer. Nothing here measures anything. That is the point: this used to fit
 * itself by measuring after paint, which meant every load drew the rail once at
 * the wrong spacing and then visibly resettled, and a hard reload did it twice
 * as the webfonts swapped in. See the geometry block in globals.css.
 */
export function Rail() {
  const ids = useMemo(() => NAV.map((item) => item.id), []);
  const active = useScrollSpy(ids, "about");
  const railRef = useRef<HTMLElement>(null);

  // Random distortion passes over the rail, full motion only.
  useRailGlitch(railRef, useEffectiveMotion() === "full");

  return (
    <aside
      ref={railRef}
      className={`${styles.rail} facet-quiet-scroll`}
      aria-label="Identity and navigation"
    >
      <div className={styles.railHead}>
        <div className={styles.avatar}>
          <Image
            className={styles.avatarImg}
            src={profile.avatar.src}
            alt={profile.avatar.alt}
            width={profile.avatar.width}
            height={profile.avatar.height}
            style={{ objectPosition: profile.avatar.focus }}
            // Matches the frame in CSS exactly. Next multiplies this by the
            // device pixel ratio when it picks a source, so overstating it
            // just downloads a larger file for the same 65 pixels.
            sizes="65px"
            priority
          />
        </div>
        <div className={styles.eyebrow}>
          <div className={styles.eyebrowTop} data-glitch>
            {profile.eyebrow}
          </div>
          <div className={styles.eyebrowSub} data-glitch>
            {profile.eyebrowSub}
          </div>
        </div>
      </div>

      <Name />

      <p className={styles.tagline} data-glitch>
        {profile.tagline}
      </p>
      <p className={styles.blurb}>{profile.blurb}</p>

      <nav className={styles.nav} aria-label="Sections">
        {NAV.map((item) => (
          <SectionLink
            key={item.id}
            className={styles.navLink}
            to={item.id}
            aria-current={active === item.id ? "true" : undefined}
          >
            <span className={styles.navRule} aria-hidden="true" />
            <span className={styles.navNum} aria-hidden="true">
              {item.n}
            </span>
            <span className={styles.navLabel} data-glitch>
              {item.label}
            </span>
          </SectionLink>
        ))}
      </nav>

      <div className={styles.statusCard}>
        {profile.status && (
          <div className={styles.statusRow}>
            <span className={styles.statusDot} aria-hidden="true" />
            <span data-glitch>{profile.status}</span>
          </div>
        )}
        <div className={styles.statusMeta}>
          {profile.sinceLabel} <Uptime since={profile.since} />
        </div>
        <div className={styles.statusTicker} aria-hidden="true">
          &gt;&nbsp;
          <Ticker phrases={profile.ticker} />
        </div>
      </div>
    </aside>
  );
}
