/**
 * Renders both emails in every preset, for looking at.
 *
 * An email is the one thing in this project with no way to see it before it is
 * in someone's inbox, so this writes each look to a file. Run it after touching
 * either template:
 *
 *   npx tsx --tsconfig scripts/tsconfig.email.json scripts/render-email.mts [outDir]
 *
 * The tsconfig is not optional. The root one sets `jsx: preserve` because Next
 * compiles JSX itself; tsx has no such step and would fall back to
 * React.createElement, which fails on files that never import React.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { render } from "@react-email/render";
import { ContactEmail } from "../src/emails/ContactEmail.js";
import { ReplyEmail } from "../src/emails/ReplyEmail.js";
import { resolveStyle } from "../src/emails/theme.js";

const out = process.argv[2] ?? path.join(process.cwd(), ".email-preview");
mkdirSync(out, { recursive: true });

const LOOKS = [
  { preset: "terminal", accent: "cyan", type: "geometric", density: "regular" },
  { preset: "editorial", accent: "amber", type: "serif", density: "regular" },
  { preset: "brutalist", accent: "blue", type: "mono", density: "compact" },
  { preset: "soft", accent: "violet", type: "geometric", density: "roomy" },
];

const INBOUND = [
  "Saw the admin tooling writeup and the Rust services behind it. We are rebuilding our own authoring surface and hitting exactly the autosave and undo problems you described.",
  "Are you open to a conversation in the next couple of weeks?",
].join("\n\n");

const OUTBOUND = [
  "Thanks for reaching out, and for the detail. The autosave and undo work is the part I spent longest on, so I am glad it read clearly.",
  "I am open to a conversation. Any afternoon next week works, and I am happy to walk through how the per-page history is modelled if that would help.",
].join("\n\n");

for (const look of LOOKS) {
  const style = resolveStyle(look);

  const notification = await render(
    ContactEmail({
      name: "Dana Okonkwo",
      email: "dana@example.com",
      message: INBOUND,
      receivedAt: new Date(Date.UTC(2026, 7, 19, 14, 32)),
      style,
    }),
  );
  writeFileSync(path.join(out, `${look.preset}.html`), notification);

  const reply = await render(
    ReplyEmail({
      message: OUTBOUND,
      from: { name: "Vasanth Anbukumar", role: "Software Engineer", site: "vas-anbu.dev" },
      replyTo: "vas@vas-anbu.dev",
      sentAt: new Date(Date.UTC(2026, 7, 19, 16, 5)),
      style,
    }),
  );
  writeFileSync(path.join(out, `${look.preset}-reply.html`), reply);

  console.log(
    `${look.preset.padEnd(10)} notification ${String(notification.length).padStart(6)}  reply ${String(reply.length).padStart(6)}`,
  );
}
