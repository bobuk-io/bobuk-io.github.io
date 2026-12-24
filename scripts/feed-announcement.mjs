// Compares the version in an app's Sparkle feed with the releases its pages announce.
// The feed comes from the latest GitHub release at build time, so it can be minutes ahead of
// the site copy: the app's Deploy publishes the release, the copy lands with its own Ticket.
const parse = version => version.split('.').map(Number);
const compare = (a, b) => {
  const [left, right] = [parse(a), parse(b)];
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
};

/**
 * `pages` maps a page path to its HTML. A release is announced by a heading «<name> <version>»
 * or «<name> <version>: …». Returns the state of `version`:
 * - `announced`: every page announces it;
 * - `pending`: it is newer than every release on every page, so its copy has not landed yet;
 * - `missing`: some pages lack it although the copy already has it or a newer release.
 * `missing` lists the pages without it, `newest` is the newest announced release or null.
 */
export function feedAnnouncement(name, version, pages) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const heading = new RegExp(`>${escaped} (\\d+(?:\\.\\d+)+)[<:]`, 'g');
  const announced = Object.entries(pages).map(([path, html]) => [path, [...html.matchAll(heading)].map(match => match[1])]);
  const missing = announced.filter(([, versions]) => !versions.includes(version)).map(([path]) => path);
  const newest = announced.flatMap(([, versions]) => versions).sort(compare).at(-1) ?? null;
  if (!missing.length) return { state: 'announced', missing, newest };
  // Without any announced release the headings have changed: that is a failure, not a new release.
  const state = newest !== null && compare(version, newest) > 0 ? 'pending' : 'missing';
  return { state, missing, newest };
}
