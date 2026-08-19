# Portfolio-Vas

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
npm run build        # static export into out/, then a link check
npm run preview      # serve out/ the way the CDN will
```

Node 24, per `.nvmrc`. No environment variables needed to run it, no database,
no API keys.

Run **one** dev server at a time. Two `next dev` processes in this directory
share a build directory and overwrite each other's chunks, which shows up as a
page that renders stale, half-broken, or 500s with `Cannot find module
'./xyz.js'`. If that happens: stop every Node process, delete `.next-dev`, and
start once.

A production build and a dev server no longer collide: dev builds into
`.next-dev` and the production build into `.next`. That direction is forced,
not chosen. Under `output: "export"` Next treats any `distDir` other than
`.next` as the *export output* directory and pushes the intermediate build back
into `.next` regardless, so dev is the only one that can be moved.

### On your phone or another machine

```bash
npm run dev:lan          # binds 0.0.0.0 instead of localhost
```

Then open `http://<your-lan-ip>:3000` on the other device, on the same network.
Windows blocks the port on first run, so allow it once:

```powershell
New-NetFirewallRule -DisplayName "Portfolio-Vas dev 3000" -Direction Inbound `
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
panel, hide theirs entirely via `.pv-quiet-scroll`. A bar parked permanently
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

A choice is written to `localStorage` under `portfolio-vas.look.v1`. On the next visit,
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

## The frame is geometry, not measurement

Two columns are pinned to the window, a social strip and the identity rail, and
the article scrolls past them. Both are placed from one block of custom
properties at the end of `:root` in `globals.css`, and nothing in the layout
measures anything at runtime.

**The rail's box is described by the window alone.** It starts `--rail-y` below
the top of the window and is `--rail-h` tall, both derived from `100vh` and
nothing else. How long the article is, how tall the footer is, and how far down
the page you have scrolled appear nowhere in it, so it is the same box on every
load and at every scroll position. That decoupling is the whole fix: an earlier
version let the rail size itself against the document, and its height then
depended on what happened to be below it, which is what made it wander.

The footer is an ordinary block at the end of the article column. It carries no
layout weight, and it is not full width on purpose: beside a rail that stays
pinned for the length of the document, a bar across the whole page would slide
underneath it on the way past.

**The rail never moves when you scroll.** It is `position: sticky` at
`top: --rail-y`, and its resting place in the flow is put at the same offset by
a matching `margin-top`. Crossing the sticky threshold is therefore a no-op
rather than the one-frame jump it used to be.

**Spacing is a CSS function of the window height.** `--rail-u` is the unit every
gap inside the rail multiplies: `1px` is the design's full spacing, ramping down
to a floor on a short window so the column tightens instead of clipping. Below
the floor the rail scrolls on a hidden bar. It is a length rather than a ratio
only because `calc()` cannot divide a length by a length.

It used to be measured in JavaScript, and that was the bug: the measurement
landed a frame after paint, so every load drew the rail at the wrong spacing and
then visibly resettled, twice on a hard reload as the webfonts swapped in.
Solved in CSS it is correct in the first frame.

**Fitting may only take whitespace.** `--rail-u` never touches type, and only
vertical gaps read it. Horizontal metrics are constants: how wide the gap beside
the avatar is has nothing to do with how tall the window is.

**Density does not reach the rail at all.** Density is a reading preference for
the content column, where the long prose lives. The rail is fixed furniture: an
avatar, a name, and eight links, at one size, at every density. Its variables
are deliberately not multiplied by `--scale`, and the page's outer frame padding
is a constant too, so Roomy cannot start the page lower and shrink the rail
through the back door.

**The slack goes to the gaps.** The box is usually taller than its contents, and
the rail is a flex column with `justify-content: space-between`. That puts the
avatar on the top edge and the status card on the bottom edge, with the leftover
shared evenly between everything in between: the status card ends up as far off
the bottom of the window as the avatar is off the top. `--rail-cap` stops a very
tall monitor from stretching eight nav links over half a metre, and once it
bites, `--rail-y` grows so the whole column stays centred in the window.

**The scramble cannot move anything.** Every `[data-glitch]` target in the rail
is held to a single line, and the name is split one word per line rather than
left to wrap. The effect substitutes glyphs of other widths, so a block that
could rewrap would change its own height mid-animation and shove the rest of
the column around. Clipping a stray wide frame is invisible; a rail that
twitches every few seconds is not.

Below 980px none of this applies. The page becomes one column in ordinary
document flow and `--rail-u` is pinned at full spacing.

The whole rail fits without scrolling down to a **700px** viewport height, at
every density. Below that it holds at the `0.45` floor and scrolls internally.
Below 980px wide it stacks above the content, has the whole page to grow into,
and is never fitted at all.

The one width-driven exception is the name. It is capped against the rail width
so the longest word plus its caret cannot overflow. That cap is constant across
window heights, and at Regular and below the density-chosen size always wins.

## Accessibility

- Content renders fully without JavaScript. The scroll reveal hides sections
  behind an `html.pv-js` guard that only the inline script sets, so a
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
    Name.tsx            the heading, split so the scramble cannot reflow it
    Socials.tsx         the fixed social strip, outermost column
    Footer.tsx          the closing line, and the gated back-to-top link
    RedirectHome.tsx    the 404 countdown
    Uptime.tsx          days since profile.since
    SectionLink.tsx     in-page links that scroll without dirtying the URL
    site.module.css     shared layout and section styling
    sections/           About, Work, Toolbox, Approach, Timeline, Credentials, Contact
  app/
    not-found.tsx       the 404 page
    robots.ts           /robots.txt, prerendered
    sitemap.ts          /sitemap.xml, prerendered
    manifest.ts         /manifest.webmanifest, prerendered
  content/
    profile.ts          ALL site content
    types.ts
  lib/
    site.ts             the deployed origin, in one place
    style-config.ts     the style vocabulary, URL codec, no-flash script
    scroll.ts           scroll plus focus, no fragment
  hooks/
    useScrollSpy.ts     which section the reader is in
    useScrolled.ts      gates controls that only work once you have scrolled
scripts/
  build-images.mjs      derives every served image from the master photo
  check-links.mjs       fails the build on a link to nothing
  resolve-export.mjs    host path resolution, shared by the checker and preview
  preview.mjs           serves out/ the way the CDN will
assets/
  headshot.png          the master photo. NOT served: see scripts/build-images
public/
  headshot-avatar.webp  generated. 8kB, versus 1.5MB for the master
  og.png                generated. the link preview card
  icon-192/512.png      generated. manifest icons
  apple-touch-icon.png  generated. iOS home screen
  Vasanth_Anbukumar_Resume.pdf
vercel.json             the same headers, for the Vercel deploy that is live
```

Everything in `public/` except the resume is generated by
`npm run images` from `assets/headshot.png`. The master is kept out of `public/`
deliberately: this is a static export, so anything in there is served exactly as
it sits, and a 1.5MB PNG behind a 65px avatar is not a trade worth making.

The avatar is `profile.avatar` in the content file: source, dimensions, and a
`focus` value that sets `object-position`. The source is a portrait photo in a
square frame, so `focus` pulls the crop up onto the face. Swap the photo and
adjust that one string. The frame takes the preset's radius, so it reads as a
rounded tile in Terminal, a hard square in Brutalist, and nearly a circle in
Soft.

## Tests

```bash
npm test                 # everything
npm run test:update      # accept new screenshot baselines
npm run test:ui          # pick through them interactively
```

Playwright builds and serves the app itself, so there is nothing to start
first. It builds into `.next-test/` on port 3100 rather than sharing `.next`
with a dev server: two Next processes rewriting the same chunks while the other
reads them makes the site serve 500s out of nowhere, and it is not obvious that
is what happened.

`tests/rail-geometry.spec.ts` is the important half. Every assertion in it is a
bug that actually shipped and was caught by eye, written down so it cannot come
back:

- the avatar is as far off the top of the window as the status card is off the
  bottom, at four window heights
- nothing in the rail is scrolled out of sight, at four window heights and in
  all three type sets
- the rail's box is identical at the top of the page and six thousand pixels
  down, and so is the social column's
- the rail's box is identical before and after the webfonts swap in
- the status card does not move while the name scramble runs
- compact, regular, and roomy render the rail identically

`tests/footer.spec.ts` covers the back-to-top link's gating, and that the
restyle dock does not land on top of it at four window widths.

`tests/visual.spec.ts` holds screenshot baselines: each preset in the look it
actually ships with, each density, a short window, the stacked layout, and the
end of the page. They run with motion off and the backdrop disabled, since a
canvas and three animations never produce the same frame twice.

Baselines are machine-specific, because text rasterisation is. Regenerate them
with `npm run test:update` after an intentional change, and look at the diff
before committing it.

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

## The resume

Two links point at `/Vasanth_Anbukumar_Resume.pdf`: the file icon in the social
strip and the `resume.pdf` chip in Contact. It is a plain file in `public/`,
served straight off the CDN with everything else.

It must be a **tailored** application copy. Never the master source-of-truth
file: that one carries the verification appendix, internal product names, and
compensation, none of which belong on a public URL.

To use a different filename, change the two `href` values in
`src/content/profile.ts` (`socials` and `channels`). To drop the link, remove
those two entries. Do not leave a link to a file that is not there: `npm run
build` fails on it, which is the point.

## Contact

A form that posts to `/api/contact`, which sends through Resend, and the
address beside it. Both, deliberately.

That route is the only thing on the site that runs per request; everything else
prerenders. It exists because an API key cannot be shipped to a browser, which
is the same reason this is no longer a static export.

Two variables, provisioned by the Resend integration on Vercel and read
server-side only. Neither is prefixed `NEXT_PUBLIC`, which is what keeps them
off the client:

```text
PORTFOLIO_EMAIL_RESEND_API_KEY        the key
PORTFOLIO_EMAIL_RESEND_EMAIL_DOMAIN   a domain verified for sending
```

That domain has to be `vas-anbu.dev`, the one DMARC is published on, and not
the `send.` subdomain Resend uses for bounces. Under `adkim=s` the DKIM signing
domain must equal the From domain exactly, so a From on the subdomain is
rejected outright rather than sent to spam. See the alignment note under Email.

Missing either variable returns 503 and the form says so. It never reports a
message as sent that was not, which is the entire reason this is a form rather
than a `mailto:`. There is no longer a build-time switch deciding whether the
form appears: it always does, because there is always somewhere for it to post.

The address stays on the page next to it, with a button that copies it, because
sending can fail for reasons neither end controls and one route out of this
section should depend on nothing working. A `mailto:` is deliberately not that
fallback: a browser with no registered mail client does nothing at all with
one, and does it silently.

Abuse handling is a honeypot field, length caps, and address validation. A bot
that fills the honeypot gets a success rather than an error, because telling it
otherwise only teaches whoever wrote it to stop filling the field. Real rate
limiting needs somewhere to keep a counter, which a serverless function does
not have; add it if the form ever attracts anything.

## Links

Nothing here is allowed to link to something that is not there. `npm run build`
runs `scripts/check-links.mjs` over the exported files after the build, and
fails if any `href` or `src` points at a path the export does not contain, or at
a `#fragment` with no matching element. A broken link cannot reach a deploy
without the build going red first.

It reads the export rather than the source, so it checks what a visitor
actually gets, and it resolves paths through the same module the preview server
uses (`scripts/resolve-export.mjs`) so the two can never disagree about what
exists.

```bash
npm run links     # the same check, plus a HEAD request to every outbound URL
```

Outbound checking is opt-in and deliberately not part of the build. Those
requests fail for reasons that have nothing to do with this repository, and a
build that breaks because GitHub was slow is a build nobody trusts. Run it
before a deploy.

Absolute URLs pointing back at the site are resolved against the export instead
of fetched, so the canonical link and the OpenGraph image do not read as broken
before the domain is live.

**Two things this already caught**, both of which had shipped: the
skip-to-content link in the root layout pointed at `#about`, which does not
exist on the 404 page, and one work item linked a repository that is not public.
The first became `#content`, a landmark every page renders. The second lost its
`href`: work items without one render as a plain card, so removing a link is a
one-line change rather than a layout problem.

## Not found

Any path that is not in the export gets `404.html`, with a real 404 status. It
says so, then carries the visitor home after a countdown.

The status matters. Rewriting every unknown path to the home page with a 200,
which is the usual one-line catch-all, hides typos from visitors and merges
every bad URL into the canonical one for crawlers. This keeps the honest status
and does the redirect from the page instead.

The countdown is a convenience on top of a real link, not the only way through,
which is what keeps it from being a WCAG timing problem: it works with the
timer stopped or JavaScript off. It uses `location.replace`, so the bad address
does not enter history and going back does not land you in the redirect again.

## Deploying

Vercel, and now specifically Vercel: `/api/contact` needs somewhere to run, so
a plain CDN is no longer enough. Every page still prerenders, so what the edge
serves is static HTML; only that one route runs on demand.

Add the resume PDF to `public/` first: see `public/PUT_RESUME_HERE.md`.

### The domain

The site is built for `vas-anbu.dev`, the address printed on the resume. It
does not resolve yet.

1. Register the domain, or add it to Cloudflare if you want the DNS there.
2. In the Vercel project: **Settings → Domains**, add `vas-anbu.dev`. Vercel
   gives you the record to create.
3. Point the record at Vercel from wherever the DNS lives. If the zone is on
   Cloudflare, set that record to **DNS only**, not proxied: proxying in front
   of Vercel means two CDNs in series and breaks certificate issuing.

**Keeping DNS on Cloudflare while hosting on Vercel is fine, and is what the
contact address needs.** Cloudflare Email Routing works off MX records on the
zone and has nothing to do with where the site is served from, so
`vas@vas-anbu.dev` is unaffected by hosting on Vercel. Set it up under **Email
→ Email Routing** and point it at the real inbox. Until that exists, mail to
that address bounces.

### Email

`vas@vas-anbu.dev` is delivered by Cloudflare Email Routing, which is free and
needs the zone on Cloudflare. It has nothing to do with where the site is
hosted: it works off MX records, so the site staying on Vercel is irrelevant
to it.

In the dashboard, on this zone: **Email → Email Routing → Get started**.

1. Add a **destination address**, the real inbox mail should land in.
   Cloudflare emails it a verification link. Until that link is clicked the
   destination is unverified and mail to it is dropped, silently, which is the
   usual reason this looks broken after setup.
2. Add a **custom address**: `vas` forwarding to that destination.
3. Accept the DNS records it offers. It adds three MX records and an SPF TXT
   record (`v=spf1 include:_spf.mx.cloudflare.net ~all`). The MX hostnames are
   generated per zone, so they will not match anyone else's.

Custom addresses are under **Routing rules**, not in the setup wizard, and
they cannot be created until Email Routing is enabled and a destination is
verified.

Then add DMARC by hand, which Email Routing does not create. Nothing sends from
this domain, so the strictest policy is also the safe one and it stops the
domain being spoofed outright:

```text
TXT   _dmarc   v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s; rua=mailto:dmarc@vas-anbu.dev
```

`rua` points at this domain deliberately, and any address on it will do. DMARC
only delivers aggregate reports to an address on *another* domain if that
domain publishes an authorization record for this one, which no mail provider
does for a stranger, so a Gmail address there silently receives nothing. A
separate `dmarc` custom address is worth having over reusing `vas`, only
because every large mailbox provider sends a report daily and they are XML
attachments nobody reads by hand.

### Sending, and the alignment it depends on

Resend sends for this domain now, so the warning below is live rather than
hypothetical. Its records are on the zone: a DKIM key at `resend._domainkey`,
and SPF plus a bounce MX on `send.vas-anbu.dev`.

DKIM is what makes it work. Resend signs as `d=vas-anbu.dev`, which under
`adkim=s` has to equal the From domain exactly, so the From address must be
`@vas-anbu.dev`.

SPF does not align and cannot: the return path is on `send.vas-anbu.dev` and
`aspf=s` demands an exact match, so it fails by construction. DMARC still
passes, because either mechanism aligning is enough. But that leaves DKIM as a
single point of failure. Rotate the key, or let Resend's record fall out of the
zone, and mail from this domain hard-bounces with nothing to catch it.
Relaxing `aspf=s` to `aspf=r` would let the subdomain align too and give it two
independent ways to pass, at no meaningful cost to strictness.

**`p=reject` is safe only while nothing sends from this domain, and it stops
being safe the moment something does.** A sending service authenticates as
itself, so its mail fails DMARC alignment until its DKIM record is published
here and its domain is verified with it. With `p=reject` the failure mode is
not a spam folder, it is a hard bounce. Before pointing any sender at this
domain: add its DKIM record, verify the domain in that service, drop this to
`p=quarantine`, watch the reports until they show the sender passing, and only
then put it back.

**Do not use the DNS "Email Record Creator" wizard for the SPF record.** It is
the flow for a domain that sends no mail at all and it writes `v=spf1 -all`,
which collides with the record Email Routing adds. A domain may have only one
SPF record; two make SPF fail to evaluate at all rather than making it
stricter. Let Email Routing own that record.

DKIM is not part of this. It signs outgoing mail, and nothing here sends any.
The wizard's `*._domainkey` record, which revokes every selector not explicitly
defined, is harmless to keep: a real selector added later overrides it.

**Email Routing receives; it does not send.** That is the part worth knowing
before relying on it: mail to `vas@vas-anbu.dev` is forwarded to the inbox, but
replying from that inbox goes out under the inbox's own address, not this one.
Making replies come from `vas@vas-anbu.dev` needs an SMTP relay configured
under Gmail's "Send mail as", using credentials from whichever sending service
gets set up. That is also the point at which the DMARC policy above needs the
sender's DKIM added, and is worth relaxing to `p=quarantine` until the sender
is verified as aligned.

### Environment

One variable, and only at build time:

```bash
NEXT_PUBLIC_SITE_URL=https://vas-anbu.dev
```

It is baked into the canonical link, the OpenGraph URLs, `robots.txt`, and
`sitemap.xml`. A static export has no server left to read it afterwards, so
**changing it means rebuilding**. Set it in the project's environment
variables. Unset, everything falls back to the constant in `src/lib/site.ts`.
See `.env.example`.

`NEXT_PUBLIC_CONTACT_ENDPOINT` is the other one, and it is deliberately unset:
see [Contact](#contact).

### Headers

This is the one place the hosts differ, and it is worth knowing which file is
live, because the wrong one fails silently.

- **`vercel.json`** is read by Vercel. This is the one in effect.
- **Security headers live in `vercel.json`.** A `public/_headers` file used to
  sit beside it; that is a Cloudflare Pages and Netlify convention which Vercel
  never reads, so it was declaring a policy that was not being applied. It has
  been deleted rather than left to look reassuring.