import type { NavItem, Profile } from "./types";

/**
 * Single source of content for the whole site. Edit this file, not the
 * components.
 *
 * Content rules carried over from the master resume, worth keeping if you
 * extend this file:
 *   - No em-dashes. Use commas, colons, or pipes. An en dash is allowed in
 *     a date range, where it stands for "to" rather than punctuating a
 *     sentence.
 *   - No line-count or commit-share ownership percentages.
 *   - One statistic per role or project, and prefer independently verifiable
 *     ones (a public repo a reader can click and check).
 *   - Never name AI vendors. Write "coding agents".
 *   - Internal product names, infrastructure hostnames, and issue-tracker
 *     project keys never appear here. Use industry descriptors instead.
 *   - No latency, uptime, page-load, revenue, or user-count claims. No
 *     evidence exists for any of them.
 *   - Lead each bullet with a distinct verb.
 */
export const profile: Profile = {
  name: "Vasanth Anbukumar",
  eyebrow: "Software Engineer",
  eyebrowSub: "full-stack · backend · quality",
  avatar: {
    // Derived from assets/headshot.png by `npm run images`. The master is not
    // in public/ on purpose: anything in there is served as-is, unoptimised
    // and unresized, and the 1.5MB original for a 65px frame is not a trade
    // worth making.
    src: "/headshot-avatar.webp",
    alt: "Vasanth Anbukumar",
    width: 260,
    height: 462,
    // Portrait source in a square frame: pull the crop up so it lands on the
    // face instead of the centre of the chest.
    focus: "50% 22%",
  },
  tagline: "From data model to release gate.",
  blurb:
    "I build web applications end to end: the interfaces people use, the services behind them, the schemas underneath, and the tests that stop regressions from shipping.",

  status: "open to Software Engineer I roles",
  since: "2026-03-09",
  sinceLabel: "shipping",

  ticker: [
    "building admin tooling for a multi-tenant SaaS",
    "Rust services, PostgreSQL underneath",
    "end-to-end tests that gate the build",
    "auditing my own code on a schedule",
  ],

  socials: [
    {
      label: "GitHub",
      href: "https://github.com/vas2000-personal",
      aria: "GitHub profile",
      icon: "github",
    },
    {
      label: "LinkedIn",
      href: "https://linkedin.com/in/vasanth-anbukumar",
      aria: "LinkedIn profile",
      icon: "linkedin",
    },
    {
      // Not a mailto:. A browser with no registered mail client does nothing
      // at all when one is clicked, silently, and this is a navigation column:
      // the useful destination is the contact form, which always works.
      label: "Email",
      href: "#contact",
      aria: "Go to the contact form",
      icon: "mail",
    },
    {
      // Drop the tailored PDF at public/Vasanth_Anbukumar_Resume.pdf. Never the
      // master source-of-truth file: it carries the verification appendix.
      label: "Resume",
      href: "/Vasanth_Anbukumar_Resume.pdf",
      aria: "Download resume as PDF",
      icon: "file",
    },
  ],

  channels: [
    {
      // Routed by Cloudflare Email Routing onto the real inbox. It only
      // delivers once that is configured on the zone, so it goes live with the
      // domain rather than before it.
      label: "vas@vas-anbu.dev",
      href: "mailto:vas@vas-anbu.dev",
      aria: "Send an email",
      icon: "mail",
    },
    {
      label: "linkedin",
      href: "https://linkedin.com/in/vasanth-anbukumar",
      aria: "LinkedIn profile",
      icon: "linkedin",
    },
    {
      label: "github",
      href: "https://github.com/vas2000-personal",
      aria: "GitHub profile",
      icon: "github",
    },
    {
      label: "resume.pdf",
      href: "/Vasanth_Anbukumar_Resume.pdf",
      aria: "Download resume as PDF",
      icon: "file",
    },
  ],

  facts: [
    { k: "Focus", v: "Full-stack, backend, quality automation" },
    { k: "Based", v: "Troy, Michigan · open to relocation" },
    { k: "Now", v: "Junior Software Developer at Nice Guy IT" },
    { k: "Degree", v: "B.S. Computer Science, Eastern Michigan" },
    { k: "Studying", v: "M.S. Computer Science, Georgia Tech, in progress" },
    { k: "Languages", v: "English, Tamil, Spanish" },
  ],

  aboutLead:
    "I like owning a problem all the way down, from the screen someone clicks to the migration that made it possible.",

  work: [
    {
      title: "Website builder admin application",
      tag: "multi-tenant SaaS",
      desc: "The authoring surface for a multi-tenant website builder: a unified page builder, menu and widget builders, a media library, a rich text editor, and a submissions inbox. Publishing runs on draft and live snapshots with per-page history, autosave, and undo/redo, alongside a floating preview card with device presets, viewport clamping, and cross-window theme sync.",
      stat: "Grew the content widget catalog from 9 to 36 types",
      meta: "rust · webassembly · axum · postgresql",
    },
    {
      title: "Professional-services automation platform",
      tag: "product engineering",
      desc: "Billing and contracts with invoice generation from billable time, recurring invoices, and hour-balance consumption. A business-hours-aware SLA engine raises at-risk and breach notifications through a sweep worker. Scheduling expands RRULE recurrences into a dispatch view, and a knowledge base adds a publish lifecycle, version restore, and trigram search.",
      stat: "Authored and renumbered a 97-migration SQL tree",
      meta: "rust · axum · sqlx · postgresql",
    },
    {
      title: "Automated code-audit platform",
      tag: "internal tooling",
      desc: "Runs security, optimization, logic, and UI-consistency passes on a weekday rotation, files findings straight into the issue tracker, and keeps a standing coverage table. Every finding first passes an adversarial verification stage where independent coding agents try to refute it and default to refuted, so a machine-generated backlog stays credible instead of noisy.",
      stat: "409 verified findings across one multi-repository pass",
      meta: "coding agents · scheduled runs · issue-tracker integration",
    },
    {
      title: "Automated contract review system",
      tag: "self-directed",
      desc: "Compares executed contracts against approved templates clause by clause, pairing layout-aware OCR for scanned documents with automated risk scoring and human review of every flagged deviation. Findings trace to a specific page, paragraph, line, and span, and results land in an append-only log with cryptographic chaining.",
      stat: "118 Python files, roughly 29,000 lines, with tests and docs",
      meta: "python · tesseract ocr · rest api · document segmentation",
      // No `href`: the repository is not public, and the link 404'd. Work
      // items without one render as a plain card rather than a dead link, so
      // restoring it later is just adding the line back.
    },
    {
      title: "Vybe, music collaboration platform",
      tag: "capstone",
      desc: "Coordinated a seven-person team through a semester-long capstone while owning the backend: REST APIs and PostgreSQL models for social groups, shared playlists, account settings, and music-library workflows, plus Spotify and YouTube import and export and the authentication callbacks behind shared account access.",
      stat: "160 of the project's 323 commits",
      meta: "next.js · typescript · supabase · playwright",
      href: "https://github.com/COSC481W-2025Fall/Vybe",
    },
    {
      title: "Document vectorization service",
      tag: "retrieval",
      desc: "Ingests TXT, PDF, and DOCX files, chunks their content, generates embeddings, and stores and queries the vectors to power semantic search. Document loading runs in parallel and embedding calls are batched, with source metadata and ordering preserved so every retrieved chunk stays traceable to where it came from.",
      meta: "python · fastapi · qdrant · vector search",
    },
  ],

  demos: "https://demo.vas-anbu.dev",
  demosBlurb:
    "Eleven projects rebuilt to run in a browser: the screens, clickable, filled with " +
    "invented data, with nothing behind them that can be down. Two of them are games, so " +
    "the rules run as well as the interface.",

  sideProjects: [
    {
      title: "Eldercare",
      desc: "Care coordination for an aging parent's medications, appointments, and documents. One vertical in a multi-app suite: shared auth and storage, isolated Postgres schema, and a due-items endpoint a central hub aggregates.",
      meta: "next.js · fastapi · supabase",
    },
    {
      title: "RigWatch",
      desc: "A Windows system monitor and mesh-VPN tray app, migrated from a WinForms prototype to clean MVVM with a provider-based monitoring architecture. Driverless by design: no kernel drivers, no administrator rights.",
      meta: "avalonia · .net · c# · sqlite",
    },
    {
      title: "Amma",
      desc: "A local-first desktop assistant with automatic message correction, grounded knowledge search, and a text-first reader mode, structured as a monorepo with shared type contracts between client and backend.",
      meta: "tauri · react · typescript · fastapi",
    },
    {
      title: "FocusForge",
      desc: "A planner-first productivity app with optional game rewards, spanning a backend, a mobile client aligned to the same domain model, and a row-level-security schema.",
      meta: "fastapi · flutter · supabase",
    },
    {
      title: "This site",
      desc: "The page you are reading. One content file feeds it and four design languages resolve through CSS custom properties, so switching one repaints everything without re-rendering a component. A link check and a layout-geometry suite gate the build.",
      meta: "next.js · typescript · css custom properties · playwright",
      href: "https://github.com/vas2000-personal/Portfolio-Vas",
    },
  ],

  stack: [
    {
      group: "Languages",
      items: ["Rust", "TypeScript", "Python", "SQL", "C#", "Java", "JavaScript", "C/C++"],
    },
    {
      group: "Backend",
      items: ["axum", "SQLx", "FastAPI", "Flask", "REST design", "OAuth 2.0", "OIDC", "Row-level security"],
    },
    {
      group: "Frontend",
      items: ["React", "Next.js", "Dioxus/WASM", "Tailwind CSS", "Design tokens", "WCAG AA/AAA"],
    },
    {
      group: "Data",
      items: ["PostgreSQL", "Supabase", "SQLite", "SQL migrations", "Qdrant", "Embeddings", "RAG"],
    },
    {
      group: "Testing",
      items: ["Playwright", "Vitest", "Rust integration tests", "Clippy", "Contrast checks in CI"],
    },
    {
      group: "Infrastructure",
      items: ["Docker", "Docker Compose", "Traefik", "CI pipelines", "OCI publishing", "SOPS", "Linux"],
    },
  ],

  approach: [
    "I own problems end to end: the interface, the service behind it, the schema underneath, and the pipeline that ships it.",
    "Readable systems over clever ones. The next person to read the code is usually me, six months later.",
    "I care about the boring parts: migrations, validation at the edge, and tests that fail loudly before a user does.",
    "Automation earns trust by being falsifiable. A finding that cannot be substantiated gets discarded, not filed.",
  ],

  experience: [
    {
      dates: "Mar 2026 – present",
      role: "Junior Software Developer",
      org: "Nice Guy IT · Remote",
      bullets: [
        "Built and shipped the admin web application for a multi-tenant website-builder SaaS, covering content authoring tools, versioned publishing with page history, and live preview.",
        "Led engineering on a professional-services automation platform: set priorities in daily planning, owned the shared issue backlog other contributors worked from, and guided them through code review and merges.",
        "Designed billing, contract, scheduling, and SLA subsystems on PostgreSQL, covering recurring invoicing, contract hour balances, RRULE recurrence expansion, and business-hours-aware breach alerts.",
        "Secured sign-in across three products with Google OAuth 2.0 and OIDC, login rate limiting, explicit CORS and CSP policy, and constant-time verification of payment webhook signatures.",
        "Established automated testing from scratch, writing end-to-end specs in Playwright alongside Rust unit and integration tests, then gated CI on them so regressions failed the build.",
        "Automated recurring code review by building an internal audit platform that scans on a schedule and files findings to the issue tracker, discarding anything a verification pass cannot substantiate.",
        "Expanded a chat product from 2 to 24 theme combinations and authored a contrast verifier that asserts every palette and mode pairing in CI.",
        "Debugged end-to-end CI flakiness to root cause, headless browser crashes from shared-memory exhaustion, and fixed the cause rather than adding retries.",
      ],
    },
    {
      dates: "Jun 2025 – Mar 2026",
      role: "Software Analyst Intern",
      org: "Smartsoft International · Remote",
      bullets: [
        "Developed a Python and FastAPI service that ingests TXT, PDF, and DOCX files, chunks their content, generates embeddings, and stores and queries them in a vector database for semantic search.",
        "Parallelized document loading and batched embedding calls while preserving source metadata and ordering, so retrieval stayed traceable as throughput improved.",
        "Structured ingestion as modular loaders and endpoints, letting new document sources be added without rewriting the service.",
        "Contributed to code review, architecture discussions, and reliability work across backend and document-analysis workstreams.",
      ],
    },
  ],

  education: [
    {
      dates: "Fall 2026 – present",
      role: "M.S. Computer Science",
      org: "Georgia Institute of Technology · Online",
      bullets: [
        "4.0 GPA.",
        "Coursework: Knowledge-Based AI (CS 7637).",
      ],
    },
    {
      dates: "2023 – 2025",
      role: "B.S. Computer Science",
      org: "Eastern Michigan University · Ypsilanti, Michigan",
      bullets: [
        "Coursework: data structures and algorithms, operating systems, computer networks, big data analytics, neural networks and deep learning, web development, computer organization.",
        "College of Arts and Sciences Dean's List.",
      ],
    },
  ],

  credentials: [
    { year: "2026", name: "Certified Associate in Python Programming (PCAP)", org: "Python Institute" },
    { year: "2024", name: "College of Arts and Sciences Dean's List", org: "Eastern Michigan University" },
    { year: "2020", name: "Certified SOLIDWORKS Associate (CSWA)", org: "Dassault Systèmes" },
  ],

  contactLead: "Let's build something.",
  // Worded to hold whether or not the message form is rendered: it appears
  // only once a send path is configured, and copy naming a form the reader
  // cannot see reads as a bug. See lib/contact.ts.
  contactBody:
    "I'm looking for Software Engineer I and junior full-stack roles. Send a few lines about the problem and I'll get back to you.",
  contactEmail: "vas@vas-anbu.dev",

  footer: "Built by Vasanth Anbukumar",
};

export const NAV: NavItem[] = [
  { id: "about", n: "01", label: "About" },
  { id: "work", n: "02", label: "Selected work" },
  { id: "stack", n: "03", label: "Toolbox" },
  { id: "approach", n: "04", label: "Approach" },
  { id: "experience", n: "05", label: "Experience" },
  { id: "education", n: "06", label: "Education" },
  { id: "credentials", n: "07", label: "Credentials" },
  { id: "demos", n: "08", label: "Demos" },
  { id: "contact", n: "09", label: "Contact" },
];
