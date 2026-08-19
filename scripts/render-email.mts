/**
 * Renders the contact notification in every preset, for looking at.
 *
 * An email is the one thing in this project with no way to see it before it is
 * in someone's inbox, so this writes each look to a file. Run it after touching
 * the template:
 *
 *   npx tsx scripts/render-email.mts [outDir]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { render } from "@react-email/render";
import { ContactEmail } from "../src/emails/ContactEmail.js";
import { resolveStyle } from "../src/emails/theme.js";

const out = process.argv[2] ?? path.join(process.cwd(), ".email-preview");
mkdirSync(out, { recursive: true });

const LOOKS = [
  { preset: "terminal", accent: "cyan", type: "geometric", density: "regular" },
  { preset: "editorial", accent: "amber", type: "serif", density: "regular" },
  { preset: "brutalist", accent: "blue", type: "mono", density: "compact" },
  { preset: "soft", accent: "violet", type: "geometric", density: "roomy" },
];

const message =
  "Saw the admin tooling writeup and the Rust services behind it. We are rebuilding our own authoring surface and hitting exactly the autosave and undo problems you described.\n\nAre you open to a conversation in the next couple of weeks?";

for (const look of LOOKS) {
  const html = await render(
    ContactEmail({
      name: "Dana Okonkwo",
      email: "dana@example.com",
      message,
      receivedAt: new Date(Date.UTC(2026, 7, 19, 14, 32)),
      style: resolveStyle(look),
    }),
  );
  const file = path.join(out, `${look.preset}.html`);
  writeFileSync(file, html);
  console.log(`${look.preset.padEnd(10)} ${String(html.length).padStart(6)} bytes  ${file}`);
}
