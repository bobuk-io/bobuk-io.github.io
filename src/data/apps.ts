import publicRepos from './public-repos.json';
import catalogEntries from './catalog.json';
import type { Locale } from '../i18n';
import type { App, AppCopy } from './types';
export type { App } from './types';

// Each app has an entry in catalog.json and its copy in src/data/apps/<slug>.ts (default export).
// `npm run app:new` creates both; see docs/updating.md.
const copies = import.meta.glob<Record<Locale, AppCopy>>('./apps/*.ts', { eager: true, import: 'default' });
const catalog: App[] = catalogEntries.map(entry => {
  const translations = copies[`./apps/${entry.slug}.ts`];
  if (!translations) throw new Error(`Missing src/data/apps/${entry.slug}.ts for ${entry.name} (catalog.json).`);
  return { ...entry, translations };
});
const orphans = Object.keys(copies).filter(path => !catalogEntries.some(entry => path === `./apps/${entry.slug}.ts`));
if (orphans.length) throw new Error(`No catalog.json entry for ${orphans.join(', ')}.`);

const publicNames = new Set<string>(publicRepos.repositories);
/** Public apps in priority order as curated in catalog.json (most important first). */
export const apps = catalog.filter(app => publicNames.has(app.repoName));
/** Flagship public apps highlighted in the homepage mini-screencast showcase. */
export const featuredApps = apps.filter(app => app.featured);

export interface Release { app: App; version: string; publishedAt: string; url: string; }
const releaseSnapshot: Record<string, { tag: string; publishedAt: string; url: string } | undefined> = (publicRepos as { releases?: Record<string, { tag: string; publishedAt: string; url: string }> }).releases ?? {};
/** The latest published GitHub release of each public app, newest first, from `npm run sync:github`. */
export const releases: Release[] = apps.flatMap(app => {
  const release = releaseSnapshot[app.repoName];
  return release ? [{ app, version: release.tag.replace(/^v/, ''), publishedAt: release.publishedAt, url: release.url }] : [];
}).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
