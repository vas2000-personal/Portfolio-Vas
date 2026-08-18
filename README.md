# Facet

A personal portfolio with a live style switcher. One set of content, four
design languages, and a URL that carries whichever one you picked.

Built from the two prototypes in `../Portfolio Prototype` and
`../# Interactive Portfolio Style Switcher`: the identity rail, numbered
sections, scramble text, and pointer-reactive network came from there. Those
folders are reference material and are not imported by anything here.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```

Node 20 or newer. No environment variables, no database, no API keys.

Run **one** dev server at a time. Two `next dev` processes in this directory
share `.next` and overwrite each other's chunks, which shows up as a page that
renders stale, half-broken, or 500s with `Cannot find module './xyz.js'`. If
that happens: stop every Node process, delete `.next`, and start once.

### On your phone or another machine

```bash
npm run dev:lan          # binds 0.0.0.0 instead of localhost
```

Then open `http://<your-lan-ip>:3000` on the other device, on the same network.
Windows blocks the port on first run, so allow it once:

```powershell
New-NetFirewallRule -DisplayName "Facet dev 3000" -Direction Inbound `
  -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
```

Two things behave differently over a plain-HTTP LAN address, both by browser
design rather than anything here: **copy this look** cannot reach the clipboard
outside a secure context, so the panel falls back to showing the link in a
selectable field, and any install prompt or camera-style API stays unavailable.
Everything else, including the CSPRNG behind the glitch effect, works normally.

## The idea

Every colour, radius, border width, font, and spacing step on the page resolves
through a CSS custom property. Nothing is hard-coded in a component. Six
`data-*` attributes on `<html>` redefine those properties, so switching a style
repaints the entire site without re-rendering a single component.

| Knob | Values |
| --- | --- |
| Style | Terminal, Editorial, Brutalist, Soft |
| Accent | Cyan, Violet, Emerald, Amber, Rose, Blue |
| Type | Geometric, Mono, Serif |
| Density | Compact, Regular, Roomy |
| Motion | Full, Reduced, Off |
| Backdrop | Network, Grid, None |
| Cursor | Dot, Ring, Halo, Native |
| Cursor motion | Trail, Snap |

Switching **Style** also adopts that style's accent, type, and backdrop, because
those are part of its design language. Density and motion survive the change:
they are accessibility preferences, not decoration.

Scrollbars are part of the theme, not an escapee from it. Each style sets
`color-scheme`, so the browser paints the native scrollbar, the overscroll
gutter, and built-in form controls to match instead of dropping a bright chrome
bar down the edge of a near-black page. On top of that, each style defines its
own track, thumb, radius, and width: Terminal and Soft get a barely-there thin
bar, Editorial a near-square one, Brutalist a hard black square that runs the
full gutter. The thumb takes the accent colour on hover.

That applies to the **page** scrollbar, which people genuinely navigate by.
Inner regions that can scroll but rarely need to, the rail and the switcher
panel, hide theirs entirely via `.facet-quiet-scroll`. A bar parked permanently
inside a panel reads as chrome the design did not ask for.

The four styles are genuinely different, not one theme with the colours
inverted. Terminal is the dark original. Editorial is warm paper with serif
headlines and near-square corners. Brutalist is pure black on white, 2px
borders, offset shadows, monospaced throughout. Soft is low-contrast plum with
26px radii and a drop shadow.

### Sharing a look

**copy this look** in the panel produces a link carrying the current
configuration:

```text
?look=brutalist-blue-mono-roomy-reduced-grid
```

Order is style, accent, type, density, motion, backdrop. Useful for sending
someone the version you want them to see.

The parameter is **transport, not state**. On arrival the look is applied and
stored, and the parameter is then removed from the address bar with
`replaceState`, so it does not linger in the URL or in the back button. The
visitor keeps the look; the URL stays clean.

If the clipboard is unavailable, the panel shows the link in a selectable field
rather than pushing it into the address bar, which would contradict the same
rule.

### Persistence and the first paint

A choice is written to `localStorage` under `facet.look.v1`. On the next visit,
an inline script in `<head>` reads it and stamps the attributes onto `<html>`
*before* the first paint, so a stored look never flashes the default one first.
The script is generated from the same constants the React code uses
(`noFlashScript()` in `src/lib/style-config.ts`), so the two cannot drift.

Stored and URL values are both validated against the allowed set. Anything
unrecognised falls back to the default rather than reaching the DOM.

## The cursor

The native cursor is hidden and replaced with one drawn in the page. That is a
real risk: if the replacement ever fails to draw, the pointer is simply gone. So
the class that hides the native one is added by the component **after** it
mounts, and removed when it unmounts. No JavaScript, a coarse pointer, motion
off, or the Native option all keep the ordinary cursor.

It also has to carry the information the native cursor did, not just look like
something:

| Over | Cursor |
| --- | --- |
| Selectable text, anywhere | I-beam |
| Link or button | Ring opens and fills |
| Link that leaves the page | Wider dashed ring, labelled `github`, `email`, `pdf` |
| Everything else | Dot and ring |

Text detection asks each element whether it holds a non-empty text node, rather
than matching a list of tags. A tag list leaves gaps exactly where the small
print is: much of this page's subtext lives in divs and spans, and the pointer
targets whichever element is innermost.

Three behaviours are easy to get wrong and are handled deliberately:

- **Scrolling under a still pointer** fires no pointer event, so the state is
  re-resolved from `elementFromPoint` on scroll. Otherwise the cursor keeps
  whatever it was when the wheel started.
- **Clicking must never hide it.** A `mouseout` with a null `relatedTarget`
  looks like leaving the window but also fires when a click re-renders the
  control underneath, so it is confirmed against the viewport bounds first. A
  press also adopts the pointer position and forces visibility outright.
- **Changing a cursor option re-runs the effect.** Pointer position and
  "have we seen the pointer yet" live in a ref, not the effect closure, or the
  cursor would blank itself every time you clicked an option in the panel.

## The glitch

Rail elements are periodically distorted and resolved, one at a time. The
element is chosen by `pickIndex`, which draws from `crypto.getRandomValues` and
rejects the biased tail of the range rather than taking a raw modulo, so nothing
is quietly favoured over a long session. It also never picks the same element
twice in a row: a genuinely uniform draw over a dozen candidates repeats often
enough to look stuck rather than random.

The glyph noise itself stays on `Math.random`. It is texture, not a selection,
and nothing about it needs to be unbiased.

Candidates are marked with `data-glitch` in `Rail.tsx`. The original text is
read at the start of each pass rather than cached, so restoring can never stomp
a value React changed mid-flight, and the effect restores on unmount.

## Routing

There is one route, `/`, and the URL stays exactly that.

Section navigation does not write fragments. `SectionLink` keeps a real `href`
so it stays a link, focusable and openable in a new tab, but a plain click is
intercepted: it scrolls and moves focus to the section without touching the
address bar. Modified clicks are left to the browser, since a new tab is the one
case where the fragment genuinely is the destination.

The section elements are plain ids (`about`, `work`, `contact`), so a hand-typed
`#work` still deep-links on load. Nothing generates one.

When a second page is needed it should be a real route under `src/app/`, not a
fragment on this one.

## The rail fits the window

The identity rail is pinned beside the content, so on a short window it would
otherwise run off the bottom. `useFitToViewport` measures it and writes a
`--rail-fit` factor that the rail's spacing sizes against.

**Density does not reach the rail at all.** Density is a reading preference for
the content column, where the long prose lives. The rail is fixed furniture: an
avatar, a name, and eight links, at one size, at every density. Its variables
are deliberately not multiplied by `--scale`, and the page's outer frame padding
is a constant too, so Roomy cannot start the page lower and shrink the rail
through the back door. Measured, Compact, Regular and Roomy render the rail
identically: same height, same 14px nav labels, same fit factor, at every
viewport.

**Fitting may only take whitespace.** The one thing that does move the rail is
`--rail-fit`, and it never touches type. When whitespace runs out the rail
scrolls on its own themed bar rather than shrinking text.

Two further details:

- **A sticky element has two heights**, its resting place in the flow and its
  pinned offset once scrolled. The fit is measured against whichever leaves less
  room, so it clips in neither state.
- **The factor is solved, not approached.** Since it only moves whitespace,
  height is affine in it: fixed text plus scaling spacing. Two probes at the ends
  of the range pin that line exactly; a couple of corrective passes absorb text
  rewrapping.

The whole rail fits without scrolling down to a **700px** viewport height, at
every density. Below that it holds at the `0.45` floor and scrolls internally.
Below 980px wide it stacks above the content, has the whole page to grow into,
and is never fitted at all.

The one width-driven exception is the name. It is capped against the rail width
so the longest word plus its caret cannot overflow. That cap is constant across
window heights, and at Regular and below the density-chosen size always wins.

## Accessibility

- Content renders fully without JavaScript. The scroll reveal hides sections
  behind an `html.facet-js` guard that only the inline script sets, so a
  no-JS visitor gets the whole page rather than a blank column.
- `prefers-reduced-motion: reduce` downgrades **Full** to **Reduced**
  automatically. The switcher cannot override the operating system.
- Every accent is contrast-checked against the scheme it appears in: light
  variants for the two light styles, light-on-dark variants for the two dark
  ones.
- The nav uses `aria-current`, the panel is a labelled dialog, Escape closes it
  and returns focus to the trigger, and form fields have real labels.
- One `@media print` block strips the switcher and backdrop and forces black on
  white.

## Layout

```text
src/
  app/
    layout.tsx          fonts, metadata, the no-flash script
    page.tsx            section order
    globals.css         all design tokens, presets, accents, density, motion
    icon.svg            favicon
  components/
    StyleProvider.tsx   config state, persistence, DOM attributes
    StyleSwitcher.tsx   the panel
    Backdrop.tsx        network canvas and grid, themed from live CSS vars
    Rail.tsx            identity column, avatar, scroll-spy nav
    Reveal.tsx          scroll reveal
    ScrambleText.tsx    name scramble and the phrase ticker
    Uptime.tsx          days since profile.since
    site.module.css     shared layout and section styling
    sections/           About, Work, Toolbox, Approach, Timeline, Credentials, Contact
  content/
    profile.ts          ALL site content
    types.ts
    SectionLink.tsx     in-page links that scroll without dirtying the URL
  lib/
    style-config.ts     the style vocabulary, URL codec, no-flash script
    scroll.ts           scroll plus focus, no fragment
  hooks/
    useScrollSpy.ts
    useFitToViewport.ts scales the rail to the window height
public/
  headshot.png          the avatar, also the OpenGraph image
```

The avatar is `profile.avatar` in the content file: source, dimensions, and a
`focus` value that sets `object-position`. The source is a portrait photo in a
square frame, so `focus` pulls the crop up onto the face. Swap the photo and
adjust that one string. The frame takes the preset's radius, so it reads as a
rounded tile in Terminal, a hard square in Brutalist, and nearly a circle in
Soft.

## Editing content

Everything readable on the site lives in `src/content/profile.ts`. Components
never contain copy. Section order and numbering come from the `NAV` array in the
same file: the rail and the section headers both read it, so they cannot
disagree.

That file carries the content rules from the master resume as a comment at the
top. Worth reading before adding anything: no em-dashes, no ownership
percentages, one statistic per entry and preferably a verifiable one, no AI
vendor names, no internal product names or issue-tracker keys, and no latency,
uptime, or user-count claims.

Deliberately absent, per those rules: the reAlity|check project (retired from
applications, and its repository carries open dependency advisories) and VITYA
MoldSim (contribution not yet confirmed, so no accomplishment bullets exist to
write). Both can be added to `profile.work` once that changes.

## Contact form

Composes a `mailto:` link and hands off to the visitor's mail client. No
backend, no API key, no silent delivery failures, and it works on any static
host. To move to a real service later, replace the `onSubmit` handler in
`src/components/sections/Contact.tsx` with a POST to a route handler.

## Deploying

`next build` produces a fully static route tree, so any host works. Vercel needs
no configuration. Add the resume PDF to `public/` first: see
`public/PUT_RESUME_HERE.md`.
