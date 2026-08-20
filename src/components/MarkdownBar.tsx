"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from "react";
import styles from "./site.module.css";

/**
 * Formatting controls for the reply composer.
 *
 * It edits the textarea's value directly rather than owning the text, so typing
 * stays exactly as fast as typing. The selection is restored after each insert,
 * which is the difference between a control you can use twice in a row and one
 * that dumps you at the end of the message every time.
 *
 * It only produces the subset `src/emails/markdown.tsx` renders. A toolbar that
 * can write syntax the email cannot read is worse than no toolbar: the markers
 * arrive literally and only the recipient finds out.
 *
 * Two things a document editor has are deliberately not here. Arbitrary font
 * sizes, because a mail client re-scales body text anyway and the useful
 * distinction is heading against paragraph, which is what the size buttons do.
 * And uploading a photo, because there is nowhere to put one: the site has no
 * storage, so an image has to already be at a public URL.
 *
 * Three things about how it behaves are deliberate:
 *
 *   - **Every button shows its own effect.** B is bold, I is italic, U is
 *     underlined, code is monospaced. A toolbar of same-looking glyphs makes
 *     you read the labels; this one can be recognised without reading.
 *   - **The whole bar is one tab stop.** `role="toolbar"` promises arrow-key
 *     navigation, and without it there are fourteen tab stops between the
 *     subject line and the message. Left and Right move, Home and End jump,
 *     and Tab leaves for the textarea, which is where you were going.
 *   - **Asking for a link address is part of the page.** It used to be
 *     `window.prompt`, which is unstyled, unthemed, sits outside the document,
 *     and in some browsers is suppressed outright. The popover is the same
 *     furniture as everything else here.
 */

type Action = {
  label: string;
  hint: string;
  /** Ctrl or Cmd shortcut, where there is a conventional one. */
  key?: string;
  /** Wraps the selection. */
  wrap?: [string, string];
  /** Prefixes each selected line instead. */
  linePrefix?: string;
  /** Shifts each selected line by two spaces. */
  indent?: 1 | -1;
  /** Asks for a value first; the answer replaces {} in the wrapper. */
  prompt?: string;
  /** Used when nothing is selected, so a click is never a no-op. */
  placeholder: string;
  group: "text" | "block" | "insert";
  /** How the label is drawn, so a button looks like the thing it does. */
  face?: "bold" | "italic" | "underline" | "code";
};

const ACTIONS: Action[] = [
  { label: "B", hint: "Bold", key: "b", wrap: ["**", "**"], placeholder: "bold", group: "text", face: "bold" },
  { label: "I", hint: "Italic", key: "i", wrap: ["*", "*"], placeholder: "italic", group: "text", face: "italic" },
  { label: "U", hint: "Underline", key: "u", wrap: ["__", "__"], placeholder: "underline", group: "text", face: "underline" },
  { label: "{ }", hint: "Code", wrap: ["`", "`"], placeholder: "code", group: "text", face: "code" },

  { label: "H1", hint: "Large heading", linePrefix: "# ", placeholder: "Heading", group: "block" },
  { label: "H2", hint: "Heading", linePrefix: "## ", placeholder: "Heading", group: "block" },
  { label: "•", hint: "Bulleted list", linePrefix: "- ", placeholder: "item", group: "block" },
  { label: "“", hint: "Quote", linePrefix: "> ", placeholder: "quoted", group: "block" },
  { label: "→", hint: "Indent", indent: 1, placeholder: "item", group: "block" },
  { label: "←", hint: "Outdent", indent: -1, placeholder: "item", group: "block" },

  {
    label: "Link",
    hint: "Link",
    key: "k",
    wrap: ["[", "]({})"],
    prompt: "Link address",
    placeholder: "text",
    group: "insert",
  },
  {
    label: "Image",
    hint: "Image by URL",
    wrap: ["![", "]({})"],
    prompt: "Image address, which must already be online",
    placeholder: "description",
    group: "insert",
  },
];

/** Enough to be useful, few enough to stay one row. */
const EMOJI = [
  "\u{1F44B}", "\u{1F642}", "\u{1F389}", "\u{1F680}", "✅", "\u{1F44D}", "\u{1F64F}", "\u{1F4A1}",
  "\u{1F4CE}", "\u{1F4C5}", "⏱️", "\u{1F527}", "\u{1F41B}", "\u{1F4C8}", "\u{1F9EA}", "☕",
];

export function applyAction(
  value: string,
  start: number,
  end: number,
  action: Action,
  answer?: string,
) {
  // Line-level actions expand to whole lines first: a marker applied to the
  // middle of a line produces something Markdown does not recognise.
  if (action.linePrefix || action.indent) {
    const from = value.lastIndexOf("\n", start - 1) + 1;
    const toRaw = value.indexOf("\n", end);
    const to = toRaw === -1 ? value.length : toRaw;
    const body = value.slice(from, to) || action.placeholder;

    const changed = body
      .split("\n")
      .map((line) => {
        if (action.indent === 1) return `  ${line}`;
        if (action.indent === -1) return line.replace(/^ {1,2}/, "");
        return line.startsWith(action.linePrefix!) ? line : action.linePrefix! + line;
      })
      .join("\n");

    return { value: value.slice(0, from) + changed + value.slice(to), start: from, end: from + changed.length };
  }

  const selected = value.slice(start, end) || action.placeholder;
  const [open, closeRaw] = action.wrap!;
  const close = answer !== undefined ? closeRaw.replace("{}", answer) : closeRaw;
  const next = value.slice(0, start) + open + selected + close + value.slice(end);

  return {
    value: next,
    // Selects the text rather than the syntax, so typing replaces the
    // placeholder instead of eating the markers around it.
    start: start + open.length,
    end: start + open.length + selected.length,
  };
}

function insertAt(value: string, start: number, end: number, text: string) {
  return { value: value.slice(0, start) + text + value.slice(end), start: start + text.length, end: start + text.length };
}

/** What the bar has open below it. Only ever one thing. */
type Panel = { kind: "emoji" } | { kind: "prompt"; action: Action };

export function MarkdownBar({
  textareaRef,
  onChange,
}: {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
}) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [address, setAddress] = useState("https://");
  const barRef = useRef<HTMLDivElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  // The selection the action will be applied to, captured before the popover
  // took focus. A textarea forgets it once something else is focused, and the
  // insert would land at the start of the message instead of where you were.
  const held = useRef<[number, number]>([0, 0]);
  // Which button the arrow keys are on. One tab stop for the whole toolbar.
  const [focused, setFocused] = useState(0);

  // Anything that is not this toolbar closes it: a click elsewhere, Escape, or
  // focus moving away. A panel that can only be dismissed by the button that
  // opened it is one you end up clicking around.
  useEffect(() => {
    if (!panel) return;
    const onDown = (e: globalThis.MouseEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setPanel(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setPanel(null);
      textareaRef.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [panel, textareaRef]);

  // The address field is the reason the popover exists, so it gets the focus.
  useEffect(() => {
    if (panel?.kind === "prompt") addressRef.current?.select();
  }, [panel]);

  const commit = (result: { value: string; start: number; end: number }) => {
    const el = textareaRef.current;
    onChange(result.value);
    // After React has written the new value, or the selection is set against
    // the old one and lands in the wrong place.
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(result.start, result.end);
    });
  };

  const run = (action: Action) => {
    const el = textareaRef.current;
    if (!el) return;
    if (action.prompt) {
      held.current = [el.selectionStart, el.selectionEnd];
      setAddress("https://");
      setPanel({ kind: "prompt", action });
      return;
    }
    setPanel(null);
    commit(applyAction(el.value, el.selectionStart, el.selectionEnd, action));
  };

  const confirmAddress = () => {
    const el = textareaRef.current;
    if (!el || panel?.kind !== "prompt") return;
    const answer = address.trim();
    // Nothing typed is a cancel, not an empty link. An empty target renders as
    // its own literal text in the email, which reads as a bug in the message.
    if (!answer || answer === "https://") {
      setPanel(null);
      el.focus();
      return;
    }
    const [start, end] = held.current;
    setPanel(null);
    commit(applyAction(el.value, start, end, panel.action, answer));
  };

  /** Left and Right walk the bar, Home and End jump. Tab still leaves. */
  const onBarKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const buttons = [...(barRef.current?.querySelectorAll<HTMLButtonElement>("[data-md-button]") ?? [])];
    if (!buttons.length) return;
    const at = buttons.findIndex((b) => b === document.activeElement);
    if (at === -1) return;

    const go = (next: number) => {
      e.preventDefault();
      const i = (next + buttons.length) % buttons.length;
      setFocused(i);
      buttons[i].focus();
    };

    if (e.key === "ArrowRight") go(at + 1);
    else if (e.key === "ArrowLeft") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(buttons.length - 1);
  };

  const groups: Action["group"][] = ["text", "block", "insert"];
  const ordered = groups.flatMap((g) => ACTIONS.filter((a) => a.group === g));

  const buttonProps = (index: number) => ({
    type: "button" as const,
    "data-md-button": "",
    // Roving tabindex: the bar is one stop, and it remembers where you were.
    tabIndex: index === focused ? 0 : -1,
    onFocus: () => setFocused(index),
    // Keeps focus in the textarea, so the selection the action needs is still
    // there when the click lands.
    onMouseDown: (e: MouseEvent) => e.preventDefault(),
  });

  return (
    <div
      ref={barRef}
      className={styles.mdBar}
      role="toolbar"
      aria-label="Formatting"
      aria-controls="pv-message"
      onKeyDown={onBarKeyDown}
    >
      {groups.map((group, gi) => (
        <span key={group} className={styles.mdGroup}>
          {gi > 0 && <span className={styles.mdDivider} aria-hidden="true" />}
          {ACTIONS.filter((a) => a.group === group).map((action) => {
            const index = ordered.indexOf(action);
            const open = panel?.kind === "prompt" && panel.action === action;
            return (
              <button
                key={action.label}
                {...buttonProps(index)}
                className={styles.mdButton}
                data-face={action.face}
                data-open={open ? "true" : undefined}
                title={action.key ? `${action.hint} (Ctrl+${action.key.toUpperCase()})` : action.hint}
                aria-label={action.hint}
                aria-expanded={action.prompt ? open : undefined}
                onClick={() => run(action)}
              >
                {action.label}
              </button>
            );
          })}
        </span>
      ))}

      <span className={`${styles.mdGroup} ${styles.mdGroupEnd}`}>
        <button
          {...buttonProps(ordered.length)}
          className={styles.mdButton}
          data-open={panel?.kind === "emoji" ? "true" : undefined}
          title="Emoji"
          aria-label="Emoji"
          aria-expanded={panel?.kind === "emoji"}
          onClick={() => setPanel((p) => (p?.kind === "emoji" ? null : { kind: "emoji" }))}
        >
          {"\u{1F642}"}
        </button>
      </span>

      {panel?.kind === "emoji" && (
        <div className={styles.mdPopover} data-panel="emoji">
          <div className={styles.mdEmojiGrid}>
            {EMOJI.map((char) => (
              <button
                key={char}
                type="button"
                className={styles.mdEmojiButton}
                aria-label={`Insert ${char}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const el = textareaRef.current;
                  if (!el) return;
                  commit(insertAt(el.value, el.selectionStart, el.selectionEnd, char));
                  setPanel(null);
                }}
              >
                {char}
              </button>
            ))}
          </div>
        </div>
      )}

      {panel?.kind === "prompt" && (
        <div className={styles.mdPopover} data-panel="prompt">
          <label className={styles.mdPopoverLabel} htmlFor="pv-md-address">
            {panel.action.prompt}
          </label>
          <div className={styles.mdPopoverRow}>
            <input
              id="pv-md-address"
              ref={addressRef}
              className={styles.mdPopoverField}
              type="url"
              autoComplete="off"
              spellCheck={false}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  confirmAddress();
                }
              }}
            />
            <button type="button" className={styles.mdPopoverGo} onClick={confirmAddress}>
              Insert
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The keyboard half of the same actions, for the textarea's onKeyDown. */
export function markdownShortcut(
  event: KeyboardEvent<HTMLTextAreaElement>,
  onChange: (value: string) => void,
) {
  if (!event.ctrlKey && !event.metaKey) return;
  const action = ACTIONS.find((a) => a.key === event.key.toLowerCase());
  // Link needs an address, so it stays a click rather than silently inserting
  // an empty one.
  if (!action || action.prompt) return;

  event.preventDefault();
  const el = event.currentTarget;
  const result = applyAction(el.value, el.selectionStart, el.selectionEnd, action);
  onChange(result.value);
  requestAnimationFrame(() => el.setSelectionRange(result.start, result.end));
}
