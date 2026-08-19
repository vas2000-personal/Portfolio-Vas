"use client";

import { useEffect, useState } from "react";
import { Backdrop } from "./Backdrop";
import { Cursor } from "./Cursor";
import { StyleSwitcher } from "./StyleSwitcher";
import { useStyle } from "./StyleProvider";
import styles from "./site.module.css";

/**
 * Composes a reply to someone who used the contact form, in the same visual
 * language the site uses.
 *
 * The token lives in session storage rather than local storage, so it is gone
 * when the tab closes instead of sitting on disk indefinitely. It is sent as a
 * header, never in the URL, because a URL ends up in history, in logs, and in
 * the referer of anything the page loads.
 */
export function Studio() {
  const { config } = useStyle();
  const [token, setToken] = useState("");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("Re: your message");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    setToken(sessionStorage.getItem("pv-admin") ?? "");
  }, []);

  const remember = (value: string) => {
    setToken(value);
    if (value) sessionStorage.setItem("pv-admin", value);
    else sessionStorage.removeItem("pv-admin");
  };

  const send = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/reply", {
        method: "POST",
        headers: { "content-type": "application/json", "x-admin-token": token },
        body: JSON.stringify({
          to,
          subject,
          message,
          // The reply is themed with whatever look the studio is in, so what
          // is on screen while writing is what the recipient receives.
          style: {
            preset: config.preset,
            accent: config.accent,
            type: config.type,
            density: config.density,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setResult("Sent.");
        setMessage("");
      } else {
        setResult(data.error ?? `Failed (${res.status}).`);
      }
    } catch {
      setResult("Failed to reach the server.");
    } finally {
      setBusy(false);
    }
  };

  const ready = token.length > 0 && to.length > 0 && message.length > 0 && !busy;

  return (
    <main className={styles.page}>
      {/* The same furniture as the rest of the site. The switcher is not
          decoration here: the look it sets is the look the reply is sent in,
          so without it the note below has nothing to point at. */}
      <Backdrop />
      <Cursor />
      <StyleSwitcher />

      <div className={styles.shell}>
        <div className={styles.studio}>
          <header className={styles.sectionHead}>
            <span className={styles.sectionNum}>&#9679;</span>
            <h1 className={styles.sectionTitle}>Reply</h1>
            <span className={styles.sectionRule} />
          </header>

          <p className={styles.contactBody}>
            Sends from vas@vas-anbu.dev in the look selected below. Replies come back to the inbox,
            not here.
          </p>

          <div className={styles.form}>
            <input
              className={styles.field}
              type="password"
              placeholder="Admin token"
              autoComplete="off"
              value={token}
              onChange={(e) => remember(e.target.value)}
            />
            <input
              className={styles.field}
              type="email"
              placeholder="Recipient"
              autoComplete="off"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
            <input
              className={`${styles.field} ${styles.fieldSpan}`}
              type="text"
              placeholder="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <textarea
              className={`${styles.field} ${styles.fieldWide}`}
              placeholder="Write the reply. A blank line starts a new paragraph."
              rows={12}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />

            <div className={styles.formActions}>
              <button className={styles.submit} onClick={send} disabled={!ready}>
                {busy ? "Sending..." : "Send reply"}
              </button>
              <p className={styles.formNote} role="status">
                {result ??
                  `Sends as ${config.preset} / ${config.accent} / ${config.type} / ${config.density}. Change it with restyle, bottom right.`}
              </p>
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}
