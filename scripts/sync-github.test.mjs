import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = (name, extra = {}) => ({
  name, private: false, visibility: 'public', owner: { login: 'bobuk-io' },
  archived: false, fork: false, pushed_at: '2026-11-01T00:00:00Z', ...extra,
});

const digest = (letter) => letter.repeat(64);
const download = (name, tag, file) => `https://github.com/bobuk-io/${name}/releases/download/${tag}/${file}`;
const asset = (name, tag, file, extra = {}) => ({ name: file, state: 'uploaded', size: 1000, digest: `sha256:${digest('a')}`, browser_download_url: download(name, tag, file), ...extra });
const release = (name, tag, files, extra = {}) => ({
  tag_name: tag, draft: false, prerelease: false, published_at: '2026-12-01T00:00:00Z',
  html_url: `https://github.com/bobuk-io/${name}/releases/tag/${tag}`,
  zipball_url: `https://api.github.com/repos/bobuk-io/${name}/zipball/${tag}`,
  assets: files.map((file) => typeof file === 'string' ? asset(name, tag, file) : file), ...extra,
});
const caskSource = ({ token, name, prefix, version, sha256 = digest('a'), extra = '' }) => `cask "${token}" do
  version "${version}"
  sha256 "${sha256}"

  url "https://github.com/bobuk-io/${name}/releases/download/v#{version}/${prefix}-#{version}-universal.zip"
  name "${prefix}"
${extra}
  livecheck do
    url :url
    strategy :github_latest
  end

  app "${prefix}.app"
end
`;
const file = (text) => ({ type: 'file', encoding: 'base64', size: Buffer.byteLength(text), content: Buffer.from(text).toString('base64').replace(/.{60}/g, '$&\n') });
const casks = '/repos/bobuk-io/homebrew-tap/contents/Casks';
const tingArchive = 'Ting-0.8.0-universal.zip';
// One app with a published archive and a cask that points to it.
const tingRoutes = () => ({
  '/orgs/bobuk-io/repos': { json: [repo('ting'), repo('homebrew-tap')] },
  '/repos/bobuk-io/ting/releases/latest': { json: release('ting', 'v0.8.0', ['appcast.xml', 'SHA256SUMS.txt', tingArchive]) },
  [`${casks}/ting.rb`]: { json: file(caskSource({ token: 'ting', name: 'ting', prefix: 'Ting', version: '0.8.0' })) },
});

// A local GitHub API: the repository list, releases and cask files.
async function withApi(routes, body) {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push({ url: req.url, auth: req.headers.authorization });
    const path = req.url.split('?')[0];
    const route = routes[path];
    if (!route) { res.writeHead(404); res.end('{}'); return; }
    if (route.drop) { req.socket.destroy(); return; }
    res.writeHead(route.status ?? 200, { 'content-type': 'application/json' });
    res.end(route.body ?? JSON.stringify(route.json));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try { return await body(`http://127.0.0.1:${server.address().port}`, requests); }
  finally { server.close(); }
}

// Runs the sync without gh: an empty PATH, so neither gh nor any other tool can be found.
function sync(apiUrl, out) {
  const dir = mkdtempSync(join(tmpdir(), 'sync-github-bin-'));
  return new Promise((done) => {
    const child = spawn(process.execPath, ['scripts/sync-github.mjs'], {
      cwd: root,
      env: { PATH: dir, GITHUB_API_URL: apiUrl, SYNC_GITHUB_OUT: out },
    });
    let stdout = '', stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('close', (status) => done({ status, stdout, stderr }));
  });
}

const tempOut = () => join(mkdtempSync(join(tmpdir(), 'sync-github-')), 'public-repos.json');

test('without gh the sync reads the public API anonymously and writes the snapshot', async () => {
  const out = tempOut();
  await withApi({
    '/orgs/bobuk-io/repos': { json: [repo('ting'), repo('old', { archived: true }), repo('lowkey')] },
    '/repos/bobuk-io/ting/releases/latest': { json: release('ting', 'v0.8.0', [tingArchive]) },
  }, async (api, requests) => {
    const r = await sync(api, out);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /anonymously/);
    assert.ok(requests.every((q) => q.auth === undefined), 'no credentials are sent');
  });
  const snapshot = JSON.parse(readFileSync(out, 'utf8'));
  assert.deepEqual(snapshot.repositories, ['lowkey', 'ting']);
  assert.equal(snapshot.updatedAt.ting, '2026-12-01T00:00:00Z');
  assert.equal(snapshot.updatedAt.lowkey, '2026-11-01T00:00:00Z');
  assert.deepEqual(snapshot.releases, { ting: { tag: 'v0.8.0', publishedAt: '2026-12-01T00:00:00Z', url: 'https://github.com/bobuk-io/ting/releases/tag/v0.8.0' } });
});

test('a private repository in the list fails the sync and keeps the snapshot', async () => {
  const out = tempOut();
  writeFileSync(out, 'previous\n');
  await withApi({
    '/orgs/bobuk-io/repos': { json: [repo('ting'), repo('secret', { private: true, visibility: 'private' })] },
  }, async (api) => {
    const r = await sync(api, out);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /visibility or owner could not be verified/);
  });
  assert.equal(readFileSync(out, 'utf8'), 'previous\n');
});

test('a failed repository list fails the sync and keeps the snapshot', async () => {
  const out = tempOut();
  await withApi({ '/orgs/bobuk-io/repos': { status: 403, json: { message: 'rate limit' } } }, async (api) => {
    const r = await sync(api, out);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /GitHub returned 403\. Snapshot was not modified\./);
  });
  assert.ok(!existsSync(out));
});

// Runs the sync over an existing snapshot and returns the new one; the old file must be replaced, not edited.
async function snapshotOf(routes) {
  const out = tempOut();
  writeFileSync(out, 'previous\n');
  const before = statSync(out).ino;
  let requests, result;
  await withApi(routes, async (api, seen) => { result = await sync(api, out); requests = seen; });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.notEqual(statSync(out).ino, before, 'the snapshot is a new file moved over the old one');
  assert.deepEqual(readdirSync(dirname(out)), ['public-repos.json'], 'no temporary file is left');
  return { snapshot: JSON.parse(readFileSync(out, 'utf8')), requests, ...result };
}
// The sync must fail with this diagnostic and leave the previous bytes alone.
async function refuses(routes, diagnostic, label) {
  const out = tempOut();
  const previous = '{ "previous":  "bytes" }';
  writeFileSync(out, previous);
  await withApi(routes, async (api) => {
    const r = await sync(api, out);
    assert.notEqual(r.status, 0, `${label}: the sync must fail`);
    assert.match(r.stderr, diagnostic, label);
    assert.match(r.stderr, /Snapshot was not modified\./, label);
  });
  assert.equal(readFileSync(out, 'utf8'), previous, label);
  assert.deepEqual(readdirSync(dirname(out)), ['public-repos.json'], label);
}

test('availability: a cask, no cask, no release, no archive, a missing cask archive and a private repository', async () => {
  const { snapshot, requests } = await snapshotOf({
    '/orgs/bobuk-io/repos': { json: ['ting', 'splash-finish', 'groundwork', 'ahti', 'lowkey', 'homebrew-tap', 'BobukKit'].map((name) => repo(name)) },
    '/repos/bobuk-io/ting/releases/latest': { json: release('ting', 'v0.8.0', ['appcast.xml', tingArchive]) },
    [`${casks}/ting.rb`]: { json: file(caskSource({ token: 'ting', name: 'ting', prefix: 'Ting', version: '0.8.0' })) },
    '/repos/bobuk-io/splash-finish/releases/latest': { json: release('splash-finish', 'v0.4.1', ['SplashFinish-0.4.1-universal.zip']) },
    // groundwork has no release at all; its cask points to nothing.
    [`${casks}/groundwork.rb`]: { json: file(caskSource({ token: 'groundwork', name: 'groundwork', prefix: 'Groundwork', version: '0.1.0' })) },
    '/repos/bobuk-io/ahti/releases/latest': { json: release('ahti', 'v0.1.0', ['SHA256SUMS.txt', 'Ahti-0.1.0-source.zip', 'Ahti-0.1.0.tar.gz', asset('ahti', 'v0.1.0', 'Ahti-0.1.0-universal.zip', { state: 'starter', size: 0 })]) },
    '/repos/bobuk-io/lowkey/releases/latest': { json: release('lowkey', 'v0.1.7', ['lowkey-0.1.7-universal.zip']) },
    [`${casks}/lowkey.rb`]: { json: file(caskSource({ token: 'lowkey', name: 'lowkey', prefix: 'lowkey', version: '0.1.6' })) },
  });
  const tingUrl = download('ting', 'v0.8.0', tingArchive);
  assert.deepEqual(snapshot.installation, {
    ahti: { archive: null, cask: null },
    groundwork: { archive: null, cask: null },
    lowkey: { archive: { version: '0.1.7', name: 'lowkey-0.1.7-universal.zip', url: download('lowkey', 'v0.1.7', 'lowkey-0.1.7-universal.zip'), sha256: digest('a') }, cask: null },
    'splash-finish': { archive: { version: '0.4.1', name: 'SplashFinish-0.4.1-universal.zip', url: download('splash-finish', 'v0.4.1', 'SplashFinish-0.4.1-universal.zip'), sha256: digest('a') }, cask: null },
    ting: { archive: { version: '0.8.0', name: tingArchive, url: tingUrl, sha256: digest('a') }, cask: { token: 'ting', version: '0.8.0', url: tingUrl, sha256: digest('a') } },
  });
  // Visibility stays separate: every public repository is listed, HAScS is not public and is not asked about.
  assert.deepEqual(snapshot.repositories, ['BobukKit', 'ahti', 'groundwork', 'homebrew-tap', 'lowkey', 'splash-finish', 'ting']);
  assert.ok(requests.every(({ url }) => !/hascs/i.test(url)));
  assert.equal(snapshot.updatedAt.groundwork, '2026-11-01T00:00:00Z');
  assert.equal(snapshot.releases.groundwork, undefined);
  assert.equal(snapshot.releases.ahti.tag, 'v0.1.0');
});

test('drafts and prereleases are not published builds', async () => {
  for (const extra of [{ draft: true }, { prerelease: true }]) {
    const { snapshot } = await snapshotOf({ ...tingRoutes(), '/repos/bobuk-io/ting/releases/latest': { json: release('ting', 'v0.8.0', [tingArchive], extra) }, '/repos/bobuk-io/ting/releases/tags/v0.8.0': { json: release('ting', 'v0.8.0', [tingArchive], extra) } });
    assert.deepEqual(snapshot.installation.ting, { archive: null, cask: null });
    assert.equal(snapshot.releases.ting, undefined);
  }
});

test('a cask may point to an older published archive, but not to a foreign, disabled or different one', async () => {
  const cask = (options) => ({ json: file(caskSource({ token: 'ting', name: 'ting', prefix: 'Ting', version: '0.8.0', ...options })) });
  const older = { '/repos/bobuk-io/ting/releases/tags/v0.7.0': { json: release('ting', 'v0.7.0', ['Ting-0.7.0-universal.zip']) } };
  const { snapshot } = await snapshotOf({ ...tingRoutes(), ...older, [`${casks}/ting.rb`]: cask({ version: '0.7.0' }) });
  assert.equal(snapshot.installation.ting.cask.url, download('ting', 'v0.7.0', 'Ting-0.7.0-universal.zip'));
  assert.equal(snapshot.installation.ting.archive.version, '0.8.0');
  for (const [label, options] of [['foreign', { name: 'elsewhere' }], ['checksum', { sha256: digest('b') }],
    ['disabled', { extra: '  disable! date: "2026-12-01", because: :discontinued' }], ['deprecated', { extra: '  deprecate! date: "2026-12-01", because: :unmaintained' }]]) {
    const result = await snapshotOf({ ...tingRoutes(), [`${casks}/ting.rb`]: cask(options) });
    assert.equal(result.snapshot.installation.ting.cask, null, label);
    assert.equal(result.snapshot.installation.ting.archive.name, tingArchive, label);
    assert.match(result.stderr, /no Homebrew commands for Ting/, label);
  }
});

test('without a public tap no app has a cask', async () => {
  const { snapshot } = await snapshotOf({ ...tingRoutes(), '/orgs/bobuk-io/repos': { json: [repo('ting')] } });
  assert.equal(snapshot.installation.ting.cask, null);
  assert.equal(snapshot.installation.ting.archive.name, tingArchive);
});

test('a GitHub failure at any availability stage fails the sync and keeps the snapshot byte for byte', async () => {
  const older = { [`${casks}/ting.rb`]: { json: file(caskSource({ token: 'ting', name: 'ting', prefix: 'Ting', version: '0.7.0' })) } };
  const stages = {
    'repository list': ['/orgs/bobuk-io/repos', {}],
    'latest release': ['/repos/bobuk-io/ting/releases/latest', {}],
    cask: [`${casks}/ting.rb`, {}],
    'release of the cask': ['/repos/bobuk-io/ting/releases/tags/v0.7.0', older],
  };
  const failures = {
    'rate limit 403': { status: 403, json: { message: 'API rate limit exceeded' } }, 'rate limit 429': { status: 429, json: {} },
    'server error': { status: 502, json: {} }, 'network error': { drop: true }, 'cut off body': { body: '{"tag_name": "v0.' }, 'wrong shape': { json: 'ok' },
  };
  for (const [stage, [path, routes]] of Object.entries(stages)) for (const [failure, answer] of Object.entries(failures)) {
    await refuses({ ...tingRoutes(), ...routes, [path]: answer }, /GitHub/, `${stage}, ${failure}`);
  }
});

test('incomplete or malformed availability data fails the sync and keeps the snapshot', async () => {
  const latest = (json) => ({ '/repos/bobuk-io/ting/releases/latest': { json } });
  const cask = (json) => ({ [`${casks}/ting.rb`]: { json } });
  const good = caskSource({ token: 'ting', name: 'ting', prefix: 'Ting', version: '0.8.0' });
  const cases = {
    'empty repository list': [{ '/orgs/bobuk-io/repos': { json: [] } }, /no public repositories/],
    'no draft state': [latest(release('ting', 'v0.8.0', [tingArchive], { draft: undefined })), /draft or prerelease state is missing/],
    'no assets': [latest(release('ting', 'v0.8.0', [], { assets: undefined })), /incomplete release/],
    'asset without state': [latest(release('ting', 'v0.8.0', [asset('ting', 'v0.8.0', tingArchive, { state: undefined })])), /state or size is missing/],
    'foreign asset URL': [latest(release('ting', 'v0.8.0', [asset('ting', 'v0.8.0', tingArchive, { browser_download_url: 'https://example.invalid/Ting.zip' })])), /unexpected download URL/],
    'short cask file': [cask({ ...file(good), size: 5000 }), /incomplete file/],
    'cask without a version': [cask(file(good.replace(/ {2}version.*\n/, ''))), /expected one version/],
    'cask of another app': [cask(file(good.replace('cask "ting"', 'cask "other"'))), /foreign cask file/],
    'cask URL with unknown parts': [cask(file(good.replace('v#{version}', 'v#{version.major}'))), /cannot resolve/],
  };
  for (const [label, [routes, diagnostic]] of Object.entries(cases)) await refuses({ ...tingRoutes(), ...routes }, diagnostic, label);
});

test('a failed release lookup of a repository outside the catalog keeps its previous date', async () => {
  const out = tempOut();
  writeFileSync(out, JSON.stringify({ updatedAt: { BobukKit: '2026-10-01T00:00:00Z' }, releases: { BobukKit: { tag: 'v1' } } }));
  await withApi({ ...tingRoutes(), '/orgs/bobuk-io/repos': { json: [repo('ting'), repo('BobukKit'), repo('homebrew-tap')] }, '/repos/bobuk-io/BobukKit/releases/latest': { status: 403, json: {} } }, async (api) => {
    const r = await sync(api, out);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /Could not read the latest BobukKit release/);
  });
  const snapshot = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(snapshot.updatedAt.BobukKit, '2026-10-01T00:00:00Z');
  assert.deepEqual(snapshot.releases.BobukKit, { tag: 'v1' });
  assert.deepEqual(Object.keys(snapshot.installation), ['ting']);
});
