"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Backdrop } from "./Backdrop";
import { Cursor } from "./Cursor";
import { MarkdownBar, markdownShortcut } from "./MarkdownBar";
import { StyleSwitcher } from "./StyleSwitcher";
import { useStyle } from "./StyleProvider";
import styles from "./site.module.css";

/**
 * Composes a reply to someone who used the contact form, beside a preview of
 * the email it will actually send.
 *
 * The preview is rendered by the send endpoint itself, in a mode that hands
 * back the HTML instead of handing it to Resend. There is one template and one
 * render, so what is on screen and what arrives cannot drift; a separate
 * preview renderer would be a second thing to keep in step and would be wrong
 * exactly when it mattered.
 *
 * The token lives in session storage rather than local storage, so it is gone
 * when the tab closes instead of sitting on disk. It is sent as a header, never
 * in the URL, because a URL ends up in history, in logs, and in the referer of
 * anything the page loads.
 */
export function Studio() {
  const { config } = useStyle();
  const [token, setToken] = useState("");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("Re: your message");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [preview, setPreview] = useState("");
  const [grant, setGrant] = useState("");

  useEffect(() => {
    setToken(sessionStorage.getItem("pv-admin") ?? "");

    // Arrived from a Reply button in a notification. The link carries the
    // recipient, a subject, and a grant to answer that one address, so the
    // composer opens ready rather than asking for a key first.
    const params = new URLSearchParams(window.location.search);
    const linked = params.get("to") ?? "";
    if (linked) setTo(linked);
    const subjectParam = params.get("subject");
    if (subjectParam) setSubject(subjectParam);
    const g = params.get("grant") ?? "";
    if (g) setGrant(g);

    // Taken out of the address bar once read. The grant is scoped to one
    // recipient and it expires, but it is still a credential, and a URL is the
    // one place a credential gets copied, bookmarked, and handed to the next
    // page as a referer. replaceState leaves no history entry either.
    //
    // `look` is deliberately left behind. It is not a credential, and the style
    // provider above this component is what reads and removes it: parent
    // effects run after child ones, so clearing the whole query string here
    // would take it away before it had been applied.
    if (linked || g || subjectParam) {
      params.delete("to");
      params.delete("subject");
      params.delete("grant");
      const rest = params.toString();
      window.history.replaceState({}, "", window.location.pathname + (rest ? `?${rest}` : ""));
    }
  }, []);

  // The studio is taller than the window by design, so the page scrollbar the
  // site hides has to come back. Scoped to this route and removed on the way
  // out, so the site itself is unaffected.
  useEffect(() => {
    document.documentElement.classList.add("pv-scrollbar");
    return () => document.documentElement.classList.remove("pv-scrollbar");
  }, []);

  const remember = (value: string) => {
    setToken(value);
    if (value) sessionStorage.setItem("pv-admin", value);
    else sessionStorage.removeItem("pv-admin");
  };

  // Memoised so it is a stable dependency. Rebuilt every render it would
  // retrigger the preview on keystrokes of unrelated state.
  const style = useMemo(
    () => ({
      preset: config.preset,
      accent: config.accent,
      type: config.type,
      density: config.density,
    }),
    [config.preset, config.accent, config.type, config.density],
  );

  const post = useCallback(
    (payload: Record<string, unknown>) =>
      fetch("/api/reply", {
        method: "POST",
        headers: { "content-type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ ...payload, grant }),
      }),
    [token, grant],
  );

  // Re-rendered as you type, but only once you stop. Every keystroke would be a
  // request per character for a picture that changes by one letter.
  const timer = useRef<number | undefined>(undefined);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    window.clearTimeout(timer.current);
    if ((!token && !grant) || !message.trim()) {
      setPreview("");
      return;
    }
    timer.current = window.setTimeout(async () => {
      try {
        const res = await post({ to: to || "someone@example.com", subject, message, style, preview: true });
        const data = await res.json().catch(() => ({}));
        setPreview(res.ok && typeof data.html === "string" ? data.html : "");
      } catch {
        setPreview("");
      }
    }, 400);
    return () => window.clearTimeout(timer.current);
  }, [token, grant, to, subject, message, post, style]);

  const send = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await post({ to, subject, message, style });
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

  // Either credential will do. The grant only authorises the address it was
  // minted for, which the route checks; the field is left editable so a typo
  // is fixable, and changing it simply falls back to needing the token.
  const authed = token.length > 0 || grant.length > 0;
  const ready = authed && to.length > 0 && message.length > 0 && !busy;

  return (
    <main className={styles.page}>
      {/* The same furniture as the rest of the site. The switcher is not
          decoration here: the look it sets is the look the reply is sent in. */}
      <Backdrop />
      <Cursor />
      <StyleSwitcher />

      <div className={styles.shell}>
        <div className={styles.studio}>
          <header className={`${styles.sectionHead} ${styles.studioHead}`}>
            <span className={styles.sectionNum}>&#9679;</span>
            <h1 className={styles.sectionTitle}>Reply</h1>
            <span className={styles.sectionRule} />
          </header>

          <div className={styles.studioSplit}>
            <div>
              <p className={`${styles.contactBody} ${styles.studioIntro}`}>
                Sends from vas@vas-anbu.dev in the look on the right. Replies come back to the
                inbox, not here.
                {grant ? " Opened from a notification, so no token is needed." : ""}
              </p>

              <div className={styles.form}>
                <input
                  className={styles.field}
                  type="password"
                  placeholder={grant ? "Admin token (not needed)" : "Admin token"}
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
                <div className={styles.mdEditor}>
                  <MarkdownBar textareaRef={messageRef} onChange={setMessage} />
                  <textarea
                    id="pv-message"
                    ref={messageRef}
                    className={`${styles.field} ${styles.mdArea}`}
                    placeholder="Write the reply. A blank line starts a new paragraph."
                    rows={12}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => markdownShortcut(e, setMessage)}
                  />
                  <p className={styles.mdNote}>
                    <code>**bold**</code> <code>*italic*</code> <code>__underline__</code>{" "}
                    <code>`code`</code> <code>- list</code> <code>&gt; quote</code>{" "}
                    <code>## heading</code>. A blank line starts a paragraph.
                  </p>
                </div>

                <div className={styles.formActions}>
                  <button className={styles.submit} onClick={send} disabled={!ready}>
                    {busy ? "Sending..." : "Send reply"}
                  </button>
                  <p className={styles.formNote} role="status">
                    {result ??
                      `${config.preset} / ${config.accent} / ${config.type} / ${config.density}. Change it with restyle, bottom right.`}
                  </p>
                </div>
              </div>
            </div>

            <div className={styles.studioPreview}>
              <div className={styles.studioPreviewNote}>
                {preview
                  ? "As it will arrive"
                  : authed
                    ? "Write something to preview"
                    : "Enter the token to preview"}
              </div>
              {/* Only mounted once there is something to show. An iframe with
                  an empty srcDoc is a blank white document, which on a dark
                  preset is a bright rectangle where the email should be.

                  Sandboxed with no permissions at all: the preview is only
                  looked at, and the document inside it is assembled from text
                  typed into the page beside it. Nothing in it needs to run. */}
              {preview ? (
                <iframe
                  className={styles.studioFrame}
                  title="Email preview"
                  sandbox=""
                  srcDoc={preview}
                />
              ) : (
                <div className={`${styles.studioFrame} ${styles.studioEmpty}`}>
                  {authed
                    ? "The email appears here as you write."
                    : "Enter the admin token, or open this from a notification."}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
