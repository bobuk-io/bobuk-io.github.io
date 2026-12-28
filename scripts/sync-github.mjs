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
// list, one per repository, and one or two per app for its cask.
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
const fail = message => { throw new Error(`${message} Snapshot was not modified.`); };
const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);
const repoPath = name => `repos/bobuk-io/${encodeURIComponent(name)}`;

/**
 * A lookup that decides what is public or can be installed. A 404 is a confirmed absence (null);
 * every other failure (rate limit, network, broken or unexpected body) stops the sync, so it
 * never looks like "there is no build".
 */
async function lookup(path, what) {
  const response = await api(path).catch(error => fail(`${what}: GitHub is unreachable (${error.message}).`));
  if (response.status === 404) return null;
  if (!response.ok) fail(`${what}: GitHub returned ${response.status || 'no valid response'}.`);
  const data = await response.json().catch(error => fail(`${what}: incomplete GitHub response (${error.message}).`));
  if (typeof data !== 'object' || data === null) fail(`${what}: unexpected GitHub response.`);
  return data;
}

/** A published release, or null for a missing one, a draft and a prerelease. */
async function publishedRelease(repoName, path) {
  const what = `${repoName} ${path}`;
  const release = await lookup(`${repoPath(repoName)}/${path}`, what);
  if (!release) return null;
  if (typeof release.draft !== 'boolean' || typeof release.prerelease !== 'boolean') fail(`${what}: draft or prerelease state is missing.`);
  if (release.draft || release.prerelease) return null;
  if (typeof release.tag_name !== 'string' || !release.tag_name || Number.isNaN(Date.parse(release.published_at))
    || typeof release.html_url !== 'string' || !release.html_url.startsWith(`https://github.com/bobuk-io/${repoName}/releases/`)
    || !Array.isArray(release.assets)) fail(`${what}: incomplete release.`);
  return release;
}

const plain = text => text.toLowerCase().replace(/[^a-z0-9]/g, '');
/**
 * The application archive of a release, or null. The release kit names it
 * <App>-<version>-universal.zip; GitHub's source archives, checksums, feeds and any other file
 * are not application builds. `name` narrows the search to the file a cask downloads.
 */
function applicationArchive(app, release, name) {
  const version = release.tag_name.replace(/^v/, '');
  const suffix = `-${version}-universal.zip`;
  const names = [app.name, app.slug, app.repoName].map(plain);
  for (const asset of release.assets) {
    const what = `${app.repoName} ${release.tag_name} asset`;
    if (!isObject(asset) || typeof asset.name !== 'string') fail(`${what}: incomplete asset.`);
    if (name !== undefined && asset.name !== name) continue;
    if (!asset.name.endsWith(suffix) || !names.includes(plain(asset.name.slice(0, -suffix.length)))) continue;
    if (typeof asset.state !== 'string' || !Number.isInteger(asset.size)) fail(`${what} ${asset.name}: state or size is missing.`);
    if (asset.state !== 'uploaded' || asset.size <= 0) continue;
    const url = `https://github.com/bobuk-io/${app.repoName}/releases/download/${encodeURIComponent(release.tag_name)}/${encodeURIComponent(asset.name)}`;
    if (asset.browser_download_url !== url) fail(`${what} ${asset.name}: unexpected download URL ${asset.browser_download_url}.`);
    // GitHub has no digest for files uploaded before mid-2025.
    const sha256 = asset.digest == null ? null : String(asset.digest).match(/^sha256:([0-9a-f]{64})$/)?.[1];
    if (sha256 === undefined) fail(`${what} ${asset.name}: unexpected digest ${asset.digest}.`);
    return { version, name: asset.name, url, sha256 };
  }
  return null;
}

/** Reads the few cask stanzas the release kit writes. Anything it cannot resolve is a failure, not an absence. */
function parseCask(source, token) {
  const text = source.replace(/^\s*#.*$/gm, '');
  const only = (pattern, stanza) => {
    const found = [...text.matchAll(pattern)];
    if (found.length !== 1) fail(`Cask ${token}: expected one ${stanza}, found ${found.length}.`);
    return found[0][1];
  };
  if (only(/^cask\s+"([^"]+)"\s+do\s*$/gm, 'cask header') !== token || !/^end\s*$/m.test(text)) fail(`Cask ${token}: incomplete or foreign cask file.`);
  const version = only(/^\s*version\s+"([^"]+)"\s*$/gm, 'version');
  const checksum = only(/^\s*sha256\s+("[0-9a-f]{64}"|:no_check)\s*$/gm, 'sha256');
  const url = only(/^\s{2}url\s+"([^"]+)"/gm, 'url').replaceAll('#{version}', version);
  if (url.includes('#{')) fail(`Cask ${token}: cannot resolve ${url}.`);
  const inactive = text.match(/^\s*(disable|deprecate)!/m)?.[1];
  return { version, url, sha256: checksum === ':no_check' ? null : checksum.slice(1, -1), inactive };
}

/** The Homebrew cask of an app when `brew install` can use it now, or null. */
async function availableCask(app, latest) {
  const token = app.slug;
  const unavailable = reason => { console.warn(`Cask ${token}: ${reason}; no Homebrew commands for ${app.name}.`); return null; };
  if (!repositories.includes('homebrew-tap')) return unavailable('there is no active public homebrew-tap');
  const file = await lookup(`${repoPath('homebrew-tap')}/contents/Casks/${token}.rb`, `Cask ${token}`);
  if (!file) return unavailable('not in the tap');
  if (file.type !== 'file' || file.encoding !== 'base64' || typeof file.content !== 'string') fail(`Cask ${token}: unexpected file response.`);
  const bytes = Buffer.from(file.content, 'base64');
  if (!bytes.length || bytes.length !== file.size) fail(`Cask ${token}: incomplete file (${bytes.length} of ${file.size} bytes).`);
  const { inactive, ...cask } = parseCask(bytes.toString('utf8'), token);
  if (inactive) return unavailable(`marked ${inactive}!`);
  const [, repoName, tag, name] = cask.url.match(/^https:\/\/github\.com\/bobuk-io\/([^/]+)\/releases\/download\/([^/]+)\/([^/?#]+)$/) ?? [];
  if (repoName?.toLowerCase() !== app.repoName.toLowerCase()) return unavailable(`${cask.url} is not a release file of ${app.repoName}`);
  // The cask may still point to an older release than the latest one: brew then installs that one.
  const release = decodeURIComponent(tag) === latest?.tag_name ? latest : await publishedRelease(app.repoName, `releases/tags/${tag}`);
  const archive = release && applicationArchive(app, release, decodeURIComponent(name));
  if (!archive) return unavailable(`${cask.url} is not a published archive`);
  if (cask.sha256 && archive.sha256 && cask.sha256 !== archive.sha256) return unavailable(`its SHA-256 is not that of ${archive.name}`);
  return { token, ...cask };
}

const repositories = [];
const pushedAt = {};
for (let page = 1; ; page++) {
  const batch = await lookup(`orgs/bobuk-io/repos?type=public&per_page=100&page=${page}`, 'Repository list');
  if (!Array.isArray(batch)) fail('Repository list: unexpected GitHub response.');
  for (const repo of batch) {
    if (repo.private !== false || repo.visibility !== 'public' || repo.owner?.login?.toLowerCase() !== 'bobuk-io') {
      throw new Error('Repository visibility or owner could not be verified. Snapshot was not modified.');
    }
    if (!repo.archived && !repo.fork) { repositories.push(repo.name); pushedAt[repo.name] = repo.pushed_at; }
  }
  if (batch.length < 100) break;
}
// This site's own repository is public, so an empty list is never a real answer.
if (!repositories.length) fail('GitHub returned no public repositories.');
const target = process.env.SYNC_GITHUB_OUT || fileURLToPath(new URL('../src/data/public-repos.json', import.meta.url));
const previous = await readFile(target, 'utf8').then(JSON.parse).catch(() => ({}));

// The homepage lists the most recently updated app first: the date of its latest published
// release (drafts and prereleases excluded), or the last push for a repository without releases.
// The same lookup feeds the "Latest releases" window on the homepage: tag, date and link of the
// latest published release.
// For an app of the catalog it also decides whether the app can be installed (`installation`:
// the archive of the latest release and the Homebrew cask, null when GitHub confirms there is
// none), so a failure stops the sync. For any other repository only a date is at stake: a failed
// lookup keeps the previous date and entry rather than fail the deploy.
const catalog = JSON.parse(await readFile(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const updatedAt = {};
const releases = {};
const installation = {};
for (const name of repositories) {
  const app = catalog.find(entry => entry.repoName === name);
  if (app) {
    const release = await publishedRelease(name, 'releases/latest');
    updatedAt[name] = release?.published_at ?? pushedAt[name];
    if (release) releases[name] = { tag: release.tag_name, publishedAt: release.published_at, url: release.html_url };
    const archive = release && applicationArchive(app, release);
    if (!archive) console.warn(`${name}: ${release ? `${release.tag_name} has no application archive` : 'no published release'}; ${app.name} stays out of the installation catalog.`);
    installation[name] = { archive, cask: await availableCask(app, release) };
    continue;
  }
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
    installation: Object.fromEntries(repositories.filter(name => installation[name]).map(name => [name, installation[name]])),
  };
  await writeFile(temporary, JSON.stringify(snapshot, null, 2) + '\n');
  await rename(temporary, target);
} finally { await rm(temporary, { force: true }); }
console.log(`Verified ${repositories.length} public repositories: ${repositories.join(', ') || '(none)'}.`);
const installable = Object.keys(installation).filter(name => installation[name].archive);
console.log(`Installable apps: ${installable.map(name => `${name} ${installation[name].archive.version}${installation[name].cask ? ' (ZIP, Homebrew)' : ' (ZIP)'}`).join(', ') || '(none)'}.`);
console.log('Only installable apps listed in src/data/catalog.json become product pages.');
