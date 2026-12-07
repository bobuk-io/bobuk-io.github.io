import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'fetch-feeds.mjs');

const feed = (repo, { version = '<sparkle:version>46</sparkle:version>', url } = {}) => `<?xml version="1.0" standalone="yes"?>
<rss xmlns:sparkle="http://www.andymatuschak.org/xml-namespaces/sparkle" version="2.0">
    <channel>
        <title>Test</title>
        <item>
            <title>1.2.3</title>
            ${version}
            <sparkle:shortVersionString>1.2.3</sparkle:shortVersionString>
            <enclosure url="${url ?? `https://github.com/bobuk-io/${repo}/releases/download/v1.2.3/Test-1.2.3-universal.zip`}" length="1" type="application/octet-stream" sparkle:edSignature="sig"/>
        </item>
    </channel>
</rss>
`;

/**
 * Serves `routes` (path → { status, body }) on a local port, runs fetch-feeds.mjs against it
 * with a catalog of `apps` and a temporary output directory, and returns its result.
 */
async function run(apps, routes) {
  const dir = mkdtempSync(join(tmpdir(), 'fetch-feeds-test-'));
  const catalog = join(dir, 'catalog.json');
  writeFileSync(catalog, JSON.stringify(apps));
  const out = join(dir, 'apps');
  // An old feed of every app: the script must delete it whatever happens next.
  for (const app of apps) {
    mkdirSync(join(out, app.slug), { recursive: true });
    writeFileSync(join(out, app.slug, 'appcast.xml'), 'OLD');
  }
  const requests = [];
  const server = createServer((req, res) => {
    requests.push(req.url);
    const route = routes[req.url];
    if (route?.redirect) {
      res.writeHead(302, { location: route.redirect }).end();
      return;
    }
    res.writeHead(route?.status ?? 404, { 'content-type': 'application/octet-stream' }).end(route?.body ?? 'Not Found');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const result = await new Promise(resolve => {
    const child = spawn(process.execPath, [script], {
      env: { ...process.env, FEEDS_BASE_URL: base, FEEDS_CATALOG: catalog, FEEDS_OUT_DIR: out },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => (stdout += chunk));
    child.stderr.on('data', chunk => (stderr += chunk));
    child.on('close', status => resolve({ status, stdout, stderr }));
  });
  server.close();
  const file = slug => join(out, slug, 'appcast.xml');
  return { ...result, requests, file, read: slug => readFileSync(file(slug), 'utf8') };
}

const ting = { slug: 'ting', repoName: 'ting', feed: true };
const path = repo => `/bobuk-io/${repo}/releases/latest/download/appcast.xml`;

test('a good feed is downloaded from the latest release, following the redirect', async () => {
  const r = await run([ting, { slug: 'hascs', repoName: 'HAScS' }], {
    [path('ting')]: { redirect: '/assets/appcast.xml' },
    '/assets/appcast.xml': { status: 200, body: feed('ting') },
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.read('ting'), feed('ting'));
  assert.match(r.stdout, /feed ting: build 46/);
  assert.deepEqual(r.requests, [path('ting'), '/assets/appcast.xml'], 'an app without feed is not fetched');
  assert.equal(r.read('hascs'), 'OLD', 'an app without feed is left alone');
});

test('the repository name, not the slug, makes the URL and the enclosure prefix', async () => {
  const app = { slug: 'splash', repoName: 'splash-finish', feed: true };
  const r = await run([app], { [path('splash-finish')]: { status: 200, body: feed('splash-finish') } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.read('splash'), feed('splash-finish'));
});

const refusals = [
  ['not 200', { status: 404, body: 'Not Found' }, /HTTP 404/],
  ['a server error', { status: 500, body: feed('ting') }, /HTTP 500/],
  ['not XML', { status: 200, body: '<!DOCTYPE html><html><body>release</body></html>' }, /not XML/],
  ['an empty body', { status: 200, body: '' }, /not XML/],
  ['no sparkle:version', { status: 200, body: feed('ting', { version: '' }) }, /no sparkle:version/],
  ['a foreign enclosure', { status: 200, body: feed('ting', { url: 'https://evil.example/bobuk-io/ting/releases/download/v1.2.3/Ting.zip' }) }, /outside https:\/\/github\.com\/bobuk-io\/ting\/releases\/download\//],
  ['an empty enclosure url', { status: 200, body: feed('ting', { url: '' }) }, /outside/],
  ['an enclosure of another repository', { status: 200, body: feed('ting', { url: 'https://github.com/bobuk-io/lowkey/releases/download/v1/x.zip' }) }, /outside/],
];

for (const [name, route, message] of refusals) {
  test(`refuses ${name}: the build fails and the old feed is gone`, async () => {
    const r = await run([ting], { [path('ting')]: route });
    assert.notEqual(r.status, 0, r.stdout);
    assert.match(r.stderr, message);
    assert.ok(!existsSync(r.file('ting')), 'the old or refused feed must not stay');
  });
}

test('one bad feed fails the build even when another is good', async () => {
  const sf = { slug: 'splash-finish', repoName: 'splash-finish', feed: true };
  const r = await run([ting, sf], {
    [path('ting')]: { status: 200, body: feed('ting') },
    [path('splash-finish')]: { status: 404 },
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /feed splash-finish/);
  assert.equal(r.read('ting'), feed('ting'));
});
