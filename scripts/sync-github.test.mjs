import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = (name, extra = {}) => ({
  name, private: false, visibility: 'public', owner: { login: 'bobuk-io' },
  archived: false, fork: false, pushed_at: '2026-11-01T00:00:00Z', ...extra,
});

// A local GitHub API: the repository list and the latest release of each repository.
async function withApi(routes, body) {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push({ url: req.url, auth: req.headers.authorization });
    const path = req.url.split('?')[0];
    const route = routes[path];
    if (!route) { res.writeHead(404); res.end('{}'); return; }
    res.writeHead(route.status ?? 200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(route.json));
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
    '/repos/bobuk-io/ting/releases/latest': { json: { tag_name: 'v0.8.0', published_at: '2026-12-01T00:00:00Z', html_url: 'https://github.com/bobuk-io/ting/releases/tag/v0.8.0' } },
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
