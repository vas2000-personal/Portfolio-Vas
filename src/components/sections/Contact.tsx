"use client";

import { useEffect, useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import { encodeLook } from "@/lib/style-config";
import { CONTACT_ENDPOINT } from "@/lib/contact";
import { clearDraft, isEmptyDraft, loadDraft, saveDraft, type Draft } from "@/lib/draft";
import { newTab, newTabLabel } from "@/lib/links";
import { useStyle } from "../StyleProvider";
import { Icon } from "../Icon";
import { SectionShell } from "./SectionShell";
import styles from "../site.module.css";

/**
 * A form that posts to this app's own route, and the address beside it.
 *
 * Both, not one or the other. The form is the thing most people will use, but
 * sending can fail for reasons neither end controls, so the address is always
 * on the page as something that cannot fail. What is deliberately absent is a
 * mailto:, which does nothing at all in a browser with no registered mail
 * client, and does it silently.
 *
 * Every outcome is stated. A form that clears itself and says nothing is
 * indistinguishable from one that dropped the message.
 */
export function Contact({ n }: { n: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<"ok" | "failed" | null>(null);
  /** The server's reason, when it refused something the sender can fix. */
  const [refusal, setRefusal] = useState("");
  const [copied, setCopied] = useState(false);
  const { config } = useStyle();
  /** Honeypot. Never shown, never filled by a person. */
  const [company, setCompany] = useState("");
  /** Whether the fields were refilled from an unsent draft. */
  const [restored, setRestored] = useState(false);

  // Read back after mount, never during render: the server has no storage,
  // and filling the fields in the first render would not match its HTML.
  useEffect(() => {
    const draft = loadDraft();
    if (!draft) return;
    setName(draft.name);
    setEmail(draft.email);
    setMessage(draft.message);
    setRestored(true);
  }, []);

  /**
   * Updates one field and mirrors the draft. Saved from the change handler
   * rather than an effect, so the empty first render can never overwrite a
   * stored draft before it has been read back.
   */
  const edit = (field: keyof Draft, value: string) => {
    const next = { name, email, message, [field]: value };
    if (field === "name") setName(value);
    else if (field === "email") setEmail(value);
    else setMessage(value);
    saveDraft(next);
    // Emptying every field removes the stored draft, so the note saying it
    // came back would describe something that is no longer there.
    if (isEmptyDraft(next)) setRestored(false);
  };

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

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSending(true);
    setSent(null);
    setRefusal("");
    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        // The look they were reading in goes with it, so the notification
        // arrives themed the way they saw the site rather than the way it
        // happens to be configured by default.
        body: JSON.stringify({
          name,
          email,
          message,
          company,
          style: {
            preset: config.preset,
            accent: config.accent,
            type: config.type,
            density: config.density,
          },
          // The whole look, so the Reply button in the notification can open
          // the composer in it. The email only uses four of these; the other
          // four are motion and backdrop settings, which mean nothing in an
          // inbox but everything on the page the button leads to.
          look: encodeLook(config),
        }),
      });
      // A 4xx is about what was typed (an address with no TLD, a message of
      // only spaces), and the server says what. Shown as is, so the sender can
      // fix it rather than conclude the site is broken. A 5xx stays the
      // generic failure, which points at the address instead.
      if (!res.ok && res.status < 500) {
        const data = await res.json().catch(() => ({}));
        if (typeof data.error === "string") setRefusal(data.error);
      }
      setSent(res.ok ? "ok" : "failed");
      if (res.ok) {
        setMessage("");
        setName("");
        setRestored(false);
        clearDraft();
      }
    } catch {
      // Surfaced, never swallowed. Not knowing whether it sent is the failure
      // mode this whole section is arranged to avoid.
      setSent("failed");
    } finally {
      setSending(false);
    }
  };

  // The address is on the page in its own right below the form, so listing it
  // again as a chip would just be the same thing twice.
  const channels = profile.channels.filter((c) => !c.href.startsWith("mailto:"));

  return (
    <SectionShell id="contact" n={n} title="Contact">
      <p className={styles.contactLead}>{profile.contactLead}</p>
      <p className={styles.contactBody}>{profile.contactBody}</p>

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
          maxLength={120}
          value={name}
          onChange={(e) => edit("name", e.target.value)}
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
          maxLength={200}
          value={email}
          onChange={(e) => edit("email", e.target.value)}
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
          maxLength={6000}
          value={message}
          onChange={(e) => edit("message", e.target.value)}
        />

        {/* Positioned off-screen rather than display:none, since some bots skip
            fields they can tell are hidden. Out of the tab order and the
            accessibility tree, so nobody using the page ever reaches it. */}
        <div className={styles.honeypot} aria-hidden="true">
          <label htmlFor="pv-company">Company</label>
          <input
            id="pv-company"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>

        <div className={styles.formActions}>
          <button type="submit" className={styles.submit} disabled={sending}>
            {sending ? "Sending..." : "Send"}
          </button>
          {/* role="status" so the outcome is announced when it changes, not
              only shown to whoever can see it. */}
          <p className={styles.formNote} role="status">
            {sent === "ok" && "Sent. I'll reply to the address you gave."}
            {sent === "failed" &&
              (refusal || `That did not send. Email ${profile.contactEmail} instead.`)}
            {sent === null &&
              (restored ? "Your unsent draft is back." : "Goes straight to my inbox.")}
          </p>
        </div>
      </form>

      <div className={styles.channels}>
        <button type="button" className={styles.channel} onClick={copyAddress}>
          <Icon name={copied ? "check" : "mail"} size={15} />
          {copied ? "copied" : profile.contactEmail}
        </button>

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
