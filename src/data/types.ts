import type { Locale } from '../i18n';
/** `link` is one external link after the text, such as the credit a data source asks for. Paragraphs are plain text. */
export interface Section { title: string; paragraphs: string[]; items?: string[]; link?: { text: string; href: string }; }
/** A real screenshot of the released app with demo data. `alt` describes it; `caption` is the short visible line. */
export interface Shot { src: string; width: number; height: number; alt: string; caption: string; }
/**
 * A block of a guide page. Text may hold `inline code` in backticks.
 * `code` is shown as is in a dark block; `table` rows are cells, the first row is the header.
 */
export type GuideBlock = string | { code: string } | { list: string[] } | { steps: string[] } | { table: string[][] };
export interface GuideSection { title: string; id: string; blocks: GuideBlock[]; }
/** An optional documentation page of an app, at apps/<slug>/<slug of the guide>. */
export interface Guide { slug: string; nav: string; eyebrow: string; title: string; intro: string; sections: GuideSection[]; }
export interface AppCopy {
  category: string;
  tagline: string;
  description: string;
  features: { title: string; text: string }[];
  installNote: string;
  steps: { title: string; text: string; command?: string; scriptUrl?: string }[];
  faq: { question: string; answer: string }[];
  supportIntro: string;
  support: Section[];
  privacyTitle: string;
  privacyIntro: string;
  privacy: Section[];
  shots: Shot[];
  guide?: Guide;
}
/** What the copy may offer now: `cask` is true when `brew install` works. The archive always exists for a rendered app. */
export interface InstallOptions { cask: boolean; }
/** The copy of an app in every locale. Text with a `brew` command goes in only when `cask` is true (src/data/apps.ts checks it). */
export type LocalizedCopy = (options: InstallOptions) => Record<Locale, AppCopy>;
/** The verified application archive of the latest published release. `sha256` is null when GitHub gives no digest. */
export interface Archive { version: string; name: string; url: string; sha256: string | null; }
/** An active Homebrew cask that points to a published archive. */
export interface Cask { token: string; version: string; url: string; sha256: string | null; }
/** Installation availability of a public repository; null is a confirmed absence. Visibility alone says nothing about it. */
export interface Installation { archive: Archive | null; cask: Cask | null; }
/** src/data/public-repos.json, written by `npm run sync:github`. */
export interface PublicSnapshot {
  organization: string;
  /** Visibility: every active public repository, installable or not. */
  repositories: string[];
  updatedAt: Record<string, string>;
  releases: Record<string, { tag: string; publishedAt: string; url: string }>;
  /** Availability: one entry for each catalog app with a public repository. */
  installation: Record<string, Installation>;
}
/** An installable app: a public repository with a verified archive. */
export interface App {
  slug: string;
  repoName: string;
  name: string;
  repo: string;
  platform: string;
  icon: string;
  /** Accent of the app's window on the site: the line on top of its window. A hex color from its icon. */
  accent: string;
  /** PNG used for social previews and structured data; falls back to the icon. */
  socialImage?: string;
  appStoreUrl?: string;
  /** The site serves its Sparkle feed at /apps/<slug>/appcast.xml, taken at build time from the latest GitHub release (scripts/fetch-feeds.mjs). */
  feed?: boolean;
  /** Shown in the homepage mini-screencast showcase above the full catalog. */
  featured?: boolean;
  companions: string[];
  archive: Archive;
  cask: Cask | null;
  translations: Record<Locale, AppCopy>;
}
