"use client";

import { useState, type KeyboardEvent, type RefObject } from "react";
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
 * storage, so an image has to already be at a public URL. See INSERT_IMAGE.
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
};

const ACTIONS: Action[] = [
  { label: "B", hint: "Bold", key: "b", wrap: ["**", "**"], placeholder: "bold", group: "text" },
  { label: "I", hint: "Italic", key: "i", wrap: ["*", "*"], placeholder: "italic", group: "text" },
  { label: "U", hint: "Underline", key: "u", wrap: ["__", "__"], placeholder: "underline", group: "text" },
  { label: "</>", hint: "Code", wrap: ["`", "`"], placeholder: "code", group: "text" },

  { label: "H1", hint: "Large heading", linePrefix: "# ", placeholder: "Heading", group: "block" },
  { label: "H2", hint: "Heading", linePrefix: "## ", placeholder: "Heading", group: "block" },
  { label: "•", hint: "Bulleted list", linePrefix: "- ", placeholder: "item", group: "block" },
  { label: "❝", hint: "Quote", linePrefix: "> ", placeholder: "quoted", group: "block" },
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
    label: "Img",
    hint: "Image by URL",
    wrap: ["![", "]({})"],
    prompt: "Image address, which must already be online",
    placeholder: "description",
    group: "insert",
  },
];

/** Enough to be useful, few enough to stay one row. */
const EMOJI = [
  "👋", "🙂", "🎉", "🚀", "✅", "👍", "🙏", "💡",
  "📎", "📅", "⏱️", "🔧", "🐛", "📈", "🧪", "☕",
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

export function MarkdownBar({
  textareaRef,
  onChange,
}: {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
}) {
  const [emojiOpen, setEmojiOpen] = useState(false);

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
    let answer: string | undefined;
    if (action.prompt) {
      answer = window.prompt(action.prompt, "https://") ?? undefined;
      if (!answer) return;
    }
    commit(applyAction(el.value, el.selectionStart, el.selectionEnd, action, answer));
  };

  const groups: Action["group"][] = ["text", "block", "insert"];

  return (
    <div className={styles.mdBar} role="toolbar" aria-label="Formatting" aria-controls="pv-message">
      {groups.map((group, gi) => (
        <span key={group} className={styles.mdGroup}>
          {gi > 0 && <span className={styles.mdDivider} aria-hidden="true" />}
          {ACTIONS.filter((a) => a.group === group).map((action) => (
            <button
              key={action.label}
              type="button"
              className={styles.mdButton}
              title={action.key ? `${action.hint} (Ctrl+${action.key.toUpperCase()})` : action.hint}
              aria-label={action.hint}
              // Keeps focus in the textarea, so the selection the action needs
              // is still there when the click lands.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => run(action)}
            >
              {action.label}
            </button>
          ))}
        </span>
      ))}

      <span className={styles.mdGroup}>
        <button
          type="button"
          className={styles.mdButton}
          title="Emoji"
          aria-label="Emoji"
          aria-expanded={emojiOpen}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setEmojiOpen((v) => !v)}
        >
          🙂
        </button>
      </span>

      {emojiOpen && (
        <div className={styles.mdEmoji}>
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
                setEmojiOpen(false);
              }}
            >
              {char}
            </button>
          ))}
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
