/**
 * Derives every image the site serves from the one master photo.
 *
 *   assets/headshot.png            the source. Deliberately outside public/:
 *                                  it is 1.5MB, and nothing should be able to
 *                                  request it from the deployed site.
 *   public/headshot-avatar.webp    the rail avatar
 *   public/og.png                  the link preview card
 *   public/icon-192.png            manifest icon
 *   public/icon-512.png            manifest icon
 *   public/apple-touch-icon.png    what iOS uses when the site is saved to a
 *                                  home screen. It ignores the manifest and
 *                                  will not render SVG, so it needs its own
 *                                  raster or it falls back to a screenshot.
 *
 * Run it with `npm run images` after swapping the photo. The outputs are
 * committed, so a normal build and deploy never runs this.
 *
 * It exists because the site is a static export: there is no image
 * optimizer at request time, so whatever is in public/ is exactly what a
 * visitor downloads. Serving the master file for a 65px avatar would have
 * meant 1.5MB for a thumbnail.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(root, "assets", "headshot.png");
const ICON = path.join(root, "src", "app", "icon.svg");
const PUBLIC = path.join(root, "public");

/**
 * Where the face sits in the frame, as a fraction of the vertical overflow
 * once the photo is cropped square. The same value the site passes to
 * `object-position`, kept in step by hand: the source is a portrait in a
 * square frame, so without it the crop lands on a chest.
 */
const FOCUS_Y = 0.22;

/** Terminal preset, which is what the site opens in. */
const BG = "#0a0b10";
const ACCENT = "#67e8f9";
const TEXT = "#f4f6fb";
const MUTED = "#909aad";
const BODY = "#e6e8ee";

/**
 * The rail displays this in a 65px square at up to 4x pixel density, and CSS
 * crops it, so the file stays the full portrait rather than a baked-in square.
 * That keeps `profile.avatar.focus` a live knob: change the string, no
 * regeneration.
 */
const AVATAR_W = 260;

const OG_W = 1200;
const OG_H = 630;
const PHOTO = 380;

/** Crops the portrait to a square, honouring FOCUS_Y. */
async function squareCrop(size) {
  const meta = await sharp(SOURCE).metadata();
  const side = Math.min(meta.width, meta.height);
  const top = Math.round((meta.height - side) * FOCUS_Y);
  const left = Math.round((meta.width - side) / 2);

  return sharp(SOURCE)
    .extract({ left, top, width: side, height: side })
    .resize(size, size, { fit: "cover" })
    .toBuffer();
}

/** An SVG rounded rectangle, used as an alpha mask. */
const roundedMask = (size, radius) =>
  Buffer.from(
    `<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="#fff"/></svg>`,
  );

async function buildAvatar() {
  const meta = await sharp(SOURCE).metadata();
  const height = Math.round((AVATAR_W / meta.width) * meta.height);

  const out = path.join(PUBLIC, "headshot-avatar.webp");
  const info = await sharp(SOURCE)
    .resize(AVATAR_W, height, { fit: "inside" })
    .webp({ quality: 82 })
    .toFile(out);

  return { out, info, width: AVATAR_W, height };
}

async function buildOg() {
  const photo = await squareCrop(PHOTO);
  const rounded = await sharp(photo)
    .composite([{ input: roundedMask(PHOTO, 18), blend: "dest-in" }])
    .png()
    .toBuffer();

  const x = 540;
  // Fonts here are whatever the machine running this has. The output is a
  // committed PNG, so this resolves once rather than on every build, and the
  // stack is ordered to land on something humanist wherever it runs.
  const sans = "Segoe UI, Inter, Helvetica Neue, Arial, sans-serif";
  const mono = "Cascadia Mono, Consolas, DejaVu Sans Mono, monospace";

  const overlay = Buffer.from(`<svg width="${OG_W}" height="${OG_H}">
    <rect width="${OG_W}" height="${OG_H}" fill="${BG}"/>
    <rect x="0" y="${OG_H - 6}" width="${OG_W}" height="6" fill="${ACCENT}" opacity="0.9"/>
    <text x="${x}" y="200" font-family="${mono}" font-size="20" letter-spacing="3.4"
          fill="${MUTED}">SOFTWARE ENGINEER</text>
    <text x="${x}" y="292" font-family="${sans}" font-size="64" font-weight="700"
          fill="${TEXT}">Vasanth</text>
    <text x="${x}" y="358" font-family="${sans}" font-size="64" font-weight="700"
          fill="${TEXT}">Anbukumar</text>
    <rect x="${x}" y="392" width="80" height="3" fill="${ACCENT}"/>
    <text x="${x}" y="447" font-family="${sans}" font-size="27"
          fill="${BODY}">From data model to release gate.</text>
    <text x="${x}" y="489" font-family="${mono}" font-size="21"
          fill="${ACCENT}">full-stack · backend · quality</text>
  </svg>`);

  const out = path.join(PUBLIC, "og.png");
  const info = await sharp(overlay)
    .composite([{ input: rounded, left: 96, top: 145 }])
    // Quantised. The card is a photo on a flat field, so a 256-colour palette
    // is indistinguishable from full depth here and a quarter of the size.
    // PNG rather than JPEG because most of the frame is text on flat colour,
    // which is where JPEG rings worst.
    .png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 })
    .toFile(out);

  return { out, info, width: OG_W, height: OG_H };
}

/**
 * Rasterises the favicon for the places that will not take an SVG.
 *
 * Rendered at 4x and scaled down rather than drawn straight at the target
 * size: the glyph is two thick strokes with round caps, and rasterising those
 * directly at 192px leaves the joins visibly chewed.
 */
async function buildIcons() {
  const sizes = [
    { size: 192, name: "icon-192.png" },
    { size: 512, name: "icon-512.png" },
    { size: 180, name: "apple-touch-icon.png" },
  ];

  const results = [];
  for (const { size, name } of sizes) {
    const out = path.join(PUBLIC, name);
    const info = await sharp(ICON, { density: 72 * 4 })
      .resize(size, size, { fit: "contain", background: BG })
      // Flattened onto the icon's own background. A transparent home-screen
      // icon gets composited onto whatever the OS feels like, usually white,
      // and the mark is drawn for a dark tile.
      .flatten({ background: BG })
      .png({ compressionLevel: 9 })
      .toFile(out);
    results.push({ out, info, width: size, height: size });
  }
  return results;
}

await mkdir(PUBLIC, { recursive: true });

const report = ({ out, info, width, height }) =>
  console.log(`${path.relative(root, out).padEnd(30)} ${width}x${height}  ${(info.size / 1024).toFixed(1)} kB`);

for (const build of [buildAvatar, buildOg]) {
  report(await build());
}

for (const icon of await buildIcons()) {
  report(icon);
}
