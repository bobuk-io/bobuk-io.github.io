import publicRepos from './public-repos.json';
import catalogEntries from './catalog.json';
import type { App, LocalizedCopy, PublicSnapshot } from './types';
export type { App } from './types';

// Each app has an entry in catalog.json and its copy in src/data/apps/<slug>.ts (default export).
// `npm run app:new` creates both; see docs/updating.md.
const copies = import.meta.glob<LocalizedCopy>('./apps/*.ts', { eager: true, import: 'default' });
for (const entry of catalogEntries) {
  if (!copies[`./apps/${entry.slug}.ts`]) throw new Error(`Missing src/data/apps/${entry.slug}.ts for ${entry.name} (catalog.json).`);
}
const orphans = Object.keys(copies).filter(path => !catalogEntries.some(entry => path === `./apps/${entry.slug}.ts`));
if (orphans.length) throw new Error(`No catalog.json entry for ${orphans.join(', ')}.`);

const snapshot = publicRepos as PublicSnapshot;

// Visibility: every active public repository, for the list of source code. It promises no build.
export interface Repository { name: string; url: string; }
/** Public repositories, installable or not: apps under their names in catalog.json order, then the rest. */
export const repositories: Repository[] = [
  ...catalogEntries.filter(entry => snapshot.repositories.includes(entry.repoName)).map(entry => ({ name: entry.name, url: entry.repo })),
  ...snapshot.repositories.filter(name => !catalogEntries.some(entry => entry.repoName === name))
    .map(name => ({ name, url: `https://github.com/${snapshot.organization}/${name}` })),
];

// Availability: only an app with a verified archive gets cards, pages, support links and metadata.
// `brew uninstall` stays in the copy without a cask: it still removes an installed copy.
const brewCommand = /brew (?:install|reinstall|upgrade|trust|fetch)\b[^.;,]*bobuk-io\/tap/;
/** Installable apps in priority order as curated in catalog.json (most important first). */
export const apps: App[] = catalogEntries.flatMap(entry => {
  if (!snapshot.repositories.includes(entry.repoName)) return [];
  const installation = snapshot.installation?.[entry.repoName];
  if (!installation) throw new Error(`No installation data for ${entry.repoName} in public-repos.json: run npm run sync:github.`);
  const { archive, cask } = installation;
  if (!archive) return [];
  const translations = copies[`./apps/${entry.slug}.ts`]({ cask: cask !== null });
  const stale = cask ? null : JSON.stringify(translations).match(brewCommand);
  if (stale) throw new Error(`src/data/apps/${entry.slug}.ts shows "${stale[0]}" without an available cask: put it under \`cask\`.`);
  return [{ ...entry, archive, cask, translations }];
});
/** Flagship apps highlighted in the homepage mini-screencast showcase. */
export const featuredApps = apps.filter(app => app.featured);

export interface Release { app: App; version: string; publishedAt: string; url: string; }
/** The latest published GitHub release of each installable app, newest first, from `npm run sync:github`. */
export const releases: Release[] = apps.flatMap(app => {
  const release = snapshot.releases[app.repoName];
  return release ? [{ app, version: release.tag.replace(/^v/, ''), publishedAt: release.publishedAt, url: release.url }] : [];
}).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
