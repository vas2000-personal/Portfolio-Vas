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
 * Everything here assumes it is being read by someone who got past the gate in
 * `app/studio/page.tsx`. There is no credential field and no locked state,
 * because an unauthorised visitor never reaches this component: the page
 * answers 404 before rendering it. The grant is passed down only so the send
 * request can carry it back.
 *
 * The recipient is shown rather than offered. A grant authorises exactly the
 * address it was minted for, so a field inviting you to change it would be
 * offering something that cannot work, and would fail at the Send button
 * rather than at the point of the mistake.
 */
export function Studio({
  to,
  subject: initialSubject,
  grant,
}: {
  to: string;
  subject: string;
  grant: string;
}) {
  const { config } = useStyle();
  const [subject, setSubject] = useState(initialSubject);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [preview, setPreview] = useState("");
  // Why there is no preview, when the endpoint said. Otherwise a refused
  // preview (a subject past its cap, say) just blanks with no reason given.
  const [previewError, setPreviewError] = useState("");

  // The recipient, the subject, and the grant arrived in the query string and
  // were read on the server. They are taken out of the address bar once the
  // page is up: the grant is scoped to one recipient and it expires, but it is
  // still a credential, and a URL is the one place a credential gets copied,
  // bookmarked, and handed to the next page as a referer. replaceState leaves
  // no history entry either.
  //
  // `look` is deliberately left behind. It is not a credential, and the style
  // provider above this component is what reads and removes it: parent effects
  // run after child ones, so clearing the whole query string here would take
  // it away before it had been applied.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("to") && !params.has("subject") && !params.has("grant")) return;
    params.delete("to");
    params.delete("subject");
    params.delete("grant");
    const rest = params.toString();
    window.history.replaceState({}, "", window.location.pathname + (rest ? `?${rest}` : ""));
  }, []);

  // The studio is taller than the window by design, so the page scrollbar the
  // site hides has to come back. Scoped to this route and removed on the way
  // out, so the site itself is unaffected.
  useEffect(() => {
    document.documentElement.classList.add("pv-scrollbar");
    return () => document.documentElement.classList.remove("pv-scrollbar");
  }, []);

  // Leaving with a reply written loses more than the text. The grant was taken
  // out of the address bar above, so a reload or a closed tab comes back to a
  // 404, and the only way in again is the Reply link in the notification. So
  // the browser's own "leave this page?" prompt guards a written, unsent reply.
  // Only the message counts: the subject arrives prefilled, and nothing is
  // lost by leaving a subject behind. A successful send clears the message,
  // which drops the guard with it.
  const unsent = message.trim().length > 0;
  useEffect(() => {
    if (!unsent) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Older engines show the prompt only when returnValue is set.
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [unsent]);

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
    (payload: Record<string, unknown>, signal?: AbortSignal) =>
      fetch("/api/reply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...payload, to, grant }),
        signal,
      }),
    [to, grant],
  );

  // Re-rendered as you type, but only once you stop. Every keystroke would be a
  // request per character for a picture that changes by one letter.
  const timer = useRef<number | undefined>(undefined);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!message.trim()) {
      setPreview("");
      setPreviewError("");
      return;
    }
    // One controller per run. The cleanup aborts it, so an answer for text
    // that has since changed (or been sent and cleared) is dropped rather than
    // landing late and replacing the newer preview.
    const controller = new AbortController();
    timer.current = window.setTimeout(async () => {
      try {
        const res = await post({ subject, message, style, preview: true }, controller.signal);
        const data = await res.json().catch(() => ({}));
        if (controller.signal.aborted) return;
        const ok = res.ok && typeof data.html === "string";
        setPreview(ok ? data.html : "");
        setPreviewError(ok ? "" : typeof data.error === "string" ? data.error : "");
      } catch {
        if (controller.signal.aborted) return;
        setPreview("");
        setPreviewError("");
      }
    }, 400);
    return () => {
      window.clearTimeout(timer.current);
      controller.abort();
    };
  }, [subject, message, post, style]);

  const send = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await post({ subject, message, style });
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

  const ready = message.trim().length > 0 && !busy;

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
              </p>

              <div className={styles.form}>
                {/* Shown, not offered: see the note on the component. */}
                <div className={styles.studioTo}>
                  <span className={styles.studioToLabel}>Replying to</span>
                  <span className={styles.studioToValue}>{to}</span>
                </div>

                <label className="sr-only" htmlFor="pv-subject">
                  Subject
                </label>
                <input
                  id="pv-subject"
                  className={`${styles.field} ${styles.fieldSpan}`}
                  type="text"
                  placeholder="Subject"
                  // The cap /api/reply enforces, for the same reason as the
                  // message's below.
                  maxLength={200}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />

                <div className={styles.mdEditor}>
                  <label className="sr-only" htmlFor="pv-message">
                    Your reply
                  </label>
                  <MarkdownBar textareaRef={messageRef} onChange={setMessage} />
                  <textarea
                    id="pv-message"
                    ref={messageRef}
                    className={`${styles.field} ${styles.mdArea}`}
                    placeholder="Write the reply. A blank line starts a new paragraph."
                    rows={12}
                    // The same cap /api/reply enforces. Stated here, or the
                    // limit is only discovered by being refused at Send with
                    // the message already written.
                    maxLength={20_000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => markdownShortcut(e, setMessage)}
                  />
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
                {preview ? "As it will arrive" : "Preview"}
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
                  {previewError || "The email appears here as you write."}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
