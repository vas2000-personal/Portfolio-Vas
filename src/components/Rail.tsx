"use client";

import Image from "next/image";
import { useMemo, useRef } from "react";
import { NAV, profile } from "@/content/profile";
import { useFitToViewport } from "@/hooks/useFitToViewport";
import { useRailGlitch } from "@/hooks/useRailGlitch";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { useEffectiveMotion, useStyle } from "./StyleProvider";
import { Icon } from "./Icon";
import { ScrambleText, Ticker } from "./ScrambleText";
import { SectionLink } from "./SectionLink";
import { Uptime } from "./Uptime";
import styles from "./site.module.css";

export function Rail() {
  const ids = useMemo(() => NAV.map((item) => item.id), []);
  const active = useScrollSpy(ids, "about");
  const { config } = useStyle();
  const railRef = useRef<HTMLElement>(null);

  // Density, type set, and preset all change how tall the rail wants to be.
  useFitToViewport(railRef, `${config.density}-${config.type}-${config.preset}`);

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
            sizes="62px"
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

      <h1 className={styles.name}>
        <ScrambleText text={profile.name} />
        {/* Inside the heading rather than beside it, so it trails the last word
            and wraps with it instead of stranding on its own line. */}
        <span className={styles.caret} aria-hidden="true" />
      </h1>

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

      <div className={styles.socials}>
        {profile.socials.map((s) => (
          <a
            key={s.label}
            className={styles.socialLink}
            href={s.href}
            aria-label={s.aria}
            target={s.href.startsWith("http") ? "_blank" : undefined}
            rel={s.href.startsWith("http") ? "noreferrer noopener" : undefined}
          >
            <Icon name={s.icon} />
          </a>
        ))}
      </div>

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
