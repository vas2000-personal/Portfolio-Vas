"use client";

import { useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import { Icon } from "../Icon";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

/**
 * No backend. The form composes a mailto: link and hands off to whatever mail
 * client the visitor already uses, which means nothing to deploy, no secrets,
 * and no silent delivery failures.
 */
export function Contact({ n }: { n: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = [message, "", "---", name && `From: ${name}`, email && `Reply to: ${email}`]
      .filter(Boolean)
      .join("\n");
    const href = `mailto:${profile.contactEmail}?subject=${encodeURIComponent(
      profile.contactSubject,
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
  };

  return (
    <SectionShell id="contact" n={n} title="Contact">
      <p className={styles.contactLead}>{profile.contactLead}</p>
      <p className={styles.contactBody}>{profile.contactBody}</p>

      <form className={styles.form} onSubmit={onSubmit}>
        <label className="sr-only" htmlFor="facet-name">
          Your name
        </label>
        <input
          id="facet-name"
          className={styles.field}
          type="text"
          placeholder="Name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <label className="sr-only" htmlFor="facet-email">
          Your email address
        </label>
        <input
          id="facet-email"
          className={styles.field}
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label className="sr-only" htmlFor="facet-message">
          Your message
        </label>
        <textarea
          id="facet-message"
          className={`${styles.field} ${styles.fieldWide}`}
          placeholder="What are you building?"
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />

        <div className={styles.formActions}>
          <button type="submit" className={styles.submit}>
            Compose email
          </button>
          <p className={styles.formNote}>Opens your mail client with this message ready to send.</p>
        </div>
      </form>

      <div className={styles.channels}>
        {profile.channels.map((c) => (
          <a
            key={c.label}
            className={styles.channel}
            href={c.href}
            aria-label={c.aria}
            target={c.href.startsWith("http") ? "_blank" : undefined}
            rel={c.href.startsWith("http") ? "noreferrer noopener" : undefined}
          >
            <Icon name={c.icon} size={15} />
            {c.label}
          </a>
        ))}
      </div>
    </SectionShell>
  );
}
