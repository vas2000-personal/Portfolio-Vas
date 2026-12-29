export type IconName =
  | "github"
  | "linkedin"
  | "mail"
  | "file"
  | "external"
  | "sliders"
  | "close"
  | "check"
  | "link"
  | "arrow";

export type Link = {
  label: string;
  href: string;
  aria: string;
  icon: IconName;
};

export type Fact = { k: string; v: string };

export type WorkItem = {
  title: string;
  tag: string;
  desc: string;
  /** One verifiable statistic at most, per the resume style rules. */
  stat?: string;
  meta: string;
  href?: string;
};

export type SideProject = {
  title: string;
  desc: string;
  meta: string;
  href?: string;
};

export type StackGroup = { group: string; items: string[] };

export type Role = {
  dates: string;
  role: string;
  org: string;
  bullets: string[];
};

export type Credential = {
  year: string;
  name: string;
  org: string;
};

export type SectionId =
  | "about"
  | "work"
  | "stack"
  | "approach"
  | "experience"
  | "education"
  | "credentials"
  | "demos"
  | "contact";

export type NavItem = { id: SectionId; n: string; label: string };

export type Avatar = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** CSS object-position, so the crop lands on the face rather than the centre. */
  focus: string;
};

export type Profile = {
  name: string;
  eyebrow: string;
  eyebrowSub: string;
  tagline: string;
  blurb: string;
  avatar: Avatar;
  status: string | null;
  /** ISO date the status line counts from. */
  since: string;
  sinceLabel: string;
  ticker: string[];
  socials: Link[];
  channels: Link[];
  facts: Fact[];
  aboutLead: string;
  work: WorkItem[];
  sideProjects: SideProject[];
  /** Where the interactive demos of this work live. */
  demos: string;
  demosBlurb: string;
  stack: StackGroup[];
  approach: string[];
  experience: Role[];
  education: Role[];
  credentials: Credential[];
  contactLead: string;
  contactBody: string;
  contactEmail: string;
  footer: string;
};
