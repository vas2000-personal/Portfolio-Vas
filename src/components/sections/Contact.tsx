"use client";

import { useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import { CAN_SEND, CONTACT_ENDPOINT } from "@/lib/contact";
import { newTab, newTabLabel } from "@/lib/links";
import { Icon } from "../Icon";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

/**
 * Two shapes, picked by whether a send path is configured. See lib/contact.ts.
 *
 * With none, which is today, this is the address and a button that puts it on
 * the clipboard. That is the only version that works on every machine. A
 * mailto: does nothing at all in a browser with no registered mail client, and
 * does it silently, so on webmail it would leave the primary call to action on
 * the page looking broken. And a message form with nowhere to post is worse
 * than no form: it takes what someone wrote and loses it.
 *
 * Set NEXT_PUBLIC_CONTACT_ENDPOINT and the form comes back, posting there.
 */
export function Contact({ n }: { n: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<"ok" | "failed" | null>(null);
  const [copied, setCopied] = useState(false);

  /**
   * Puts the address on the clipboard.
   *
   * The clipboard needs a secure context, so it is unavailable over a
   * plain-HTTP LAN address. The address sits beside the button as selectable
   * text for exactly that case, which is what makes this safe to fail quietly.
   */
  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(profile.contactEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  /** Only reachable once CONTACT_ENDPOINT is set. */
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSending(true);
    setSent(null);
    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      setSent(res.ok ? "ok" : "failed");
      if (res.ok) setMessage("");
    } catch {
      // Surfaced, never swallowed. Not knowing whether it sent is the failure
      // mode this whole section is arranged to avoid.
      setSent("failed");
    } finally {
      setSending(false);
    }
  };

  // The address is its own call to action below, so listing it again as a chip
  // would just be the same thing twice.
  const channels = CAN_SEND
    ? profile.channels
    : profile.channels.filter((c) => !c.href.startsWith("mailto:"));

  return (
    <SectionShell id="contact" n={n} title="Contact">
      <p className={styles.contactLead}>{profile.contactLead}</p>
      <p className={styles.contactBody}>{profile.contactBody}</p>

      {CAN_SEND ? (
        <form className={styles.form} onSubmit={onSubmit}>
          <label className="sr-only" htmlFor="pv-name">
            Your name
          </label>
          <input
            id="pv-name"
            className={styles.field}
            type="text"
            placeholder="Name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <label className="sr-only" htmlFor="pv-email">
            Your email address
          </label>
          <input
            id="pv-email"
            className={styles.field}
            type="email"
            placeholder="Email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label className="sr-only" htmlFor="pv-message">
            Your message
          </label>
          <textarea
            id="pv-message"
            className={`${styles.field} ${styles.fieldWide}`}
            placeholder="What are you building?"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <div className={styles.formActions}>
            <button type="submit" className={styles.submit} disabled={sending}>
              {sending ? "Sending..." : "Send"}
            </button>
            <p className={styles.formNote} role="status">
              {sent === "ok" && "Sent. I'll reply to the address above."}
              {sent === "failed" && `That did not send. Email ${profile.contactEmail} instead.`}
              {sent === null && "Goes straight to my inbox."}
            </p>
          </div>
        </form>
      ) : (
        <div className={styles.addressRow}>
          <button type="button" className={styles.submit} onClick={copyAddress}>
            <Icon name={copied ? "check" : "mail"} size={16} />
            {copied ? "Copied" : "Copy email address"}
          </button>
          {/* Selectable, and shown rather than hidden behind the button: the
              clipboard is unavailable in an insecure context, and this is what
              still works there. */}
          <code className={styles.addressText}>{profile.contactEmail}</code>
        </div>
      )}

      <div className={styles.channels}>
        {channels.map((c) => (
          <a
            key={c.label}
            className={styles.channel}
            href={c.href}
            aria-label={newTabLabel(c.aria, c.href)}
            {...newTab(c.href)}
          >
            <Icon name={c.icon} size={15} />
            {c.label}
          </a>
        ))}
      </div>

      {/* Announced, not only shown: the button swapping its own label is
          invisible to a screen reader. */}
      <span className="sr-only" aria-live="polite">
        {copied ? "Email address copied to the clipboard" : ""}
      </span>
    </SectionShell>
  );
}
