import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
// Only explicitly verified public repositories enter the snapshot (checked below), whichever
// way the data comes. With a logged-in gh (a developer machine, GitHub Actions with GH_TOKEN)
// the requests go through `gh api`, and credentials stay inside gh. Without gh or its login
// (the Deploy on oranges) they go anonymously to the public REST API: everything the snapshot
// needs is public, and the anonymous limit (60 requests an hour) covers one request for the
// list plus one per repository.
// GITHUB_API_URL overrides https://api.github.com and SYNC_GITHUB_OUT the snapshot file (tests).
const apiBase = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/+$/, '');
const viaGh = await execFileAsync('gh', ['auth', 'status', '--hostname', 'github.com'], { timeout: 20000 })
  .then(() => true, () => false);
console.log(viaGh ? 'GitHub API via gh.' : 'GitHub API anonymously (gh is not installed or not logged in).');
const api = viaGh ? async path => {
  try {
    const { stdout } = await execFileAsync('gh', ['api', path], {
      timeout: 20000, maxBuffer: 8 * 1024 * 1024,
    });
    const data = JSON.parse(stdout);
    return { ok: true, status: 200, json: async () => data };
  } catch (error) {
    const status = Number(error.stderr?.match(/HTTP (\d{3})/)?.[1]) || 0;
    return { ok: false, status };
  }
} : path => fetch(`${apiBase}/${path}`, {
  headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'bobuk-io-landing' },
  signal: AbortSignal.timeout(20000),
});
const repositories = [];
const pushedAt = {};
for (let page = 1; ; page++) {
  const response = await api(`orgs/bobuk-io/repos?type=public&per_page=100&page=${page}`);
  if (!response.ok) throw new Error(`GitHub returned ${response.status}. Snapshot was not modified.`);
  const batch = await response.json();
  if (!Array.isArray(batch)) throw new Error('Unexpected GitHub response. Snapshot was not modified.');
  for (const repo of batch) {
    if (repo.private !== false || repo.visibility !== 'public' || repo.owner?.login?.toLowerCase() !== 'bobuk-io') {
      throw new Error('Repository visibility or owner could not be verified. Snapshot was not modified.');
    }
    if (!repo.archived && !repo.fork) { repositories.push(repo.name); pushedAt[repo.name] = repo.pushed_at; }
  }
  if (batch.length < 100) break;
}
const target = process.env.SYNC_GITHUB_OUT || fileURLToPath(new URL('../src/data/public-repos.json', import.meta.url));
const previous = await readFile(target, 'utf8').then(JSON.parse).catch(() => ({}));

// The homepage lists the most recently updated app first: the date of its latest published
// release (drafts and prereleases excluded), or the last push for a repository without releases.
// Visibility above is critical; these dates are not. If a release lookup fails (for example,
// a rate limit), keep the previous date rather than fail the deploy.
// The same lookup feeds the "Latest releases" window on the homepage: tag, date and link of the
// latest published release. A failed lookup keeps the previous entry.
const updatedAt = {};
const releases = {};
for (const name of repositories) {
  const response = await api(`repos/bobuk-io/${encodeURIComponent(name)}/releases/latest`).catch(() => null);
  const release = response?.ok ? await response.json().catch(() => null) : null;
  if (release?.published_at) {
    updatedAt[name] = release.published_at;
    if (typeof release.tag_name === 'string' && typeof release.html_url === 'string' && release.html_url.startsWith('https://github.com/bobuk-io/')) {
      releases[name] = { tag: release.tag_name, publishedAt: release.published_at, url: release.html_url };
    }
  } else if (response?.status === 404) updatedAt[name] = pushedAt[name];
  else {
    updatedAt[name] = previous.updatedAt?.[name] ?? pushedAt[name];
    if (previous.releases?.[name]) releases[name] = previous.releases[name];
    console.warn(`Could not read the latest ${name} release (${response?.status ?? 'network error'}); using ${updatedAt[name]}.`);
  }
}
const temporary = `${target}.tmp`;
try {
  repositories.sort();
  const snapshot = {
    organization: 'bobuk-io', repositories,
    updatedAt: Object.fromEntries(repositories.map(name => [name, updatedAt[name]])),
    releases: Object.fromEntries(repositories.filter(name => releases[name]).map(name => [name, releases[name]])),
  };
  await writeFile(temporary, JSON.stringify(snapshot, null, 2) + '\n');
  await rename(temporary, target);
} finally { await rm(temporary, { force: true }); }
console.log(`Verified ${repositories.length} public repositories: ${repositories.join(', ') || '(none)'}.`);
console.log('Only apps listed in src/data/catalog.json become product pages.');
