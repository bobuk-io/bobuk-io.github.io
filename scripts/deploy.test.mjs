import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const feeds = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8')).filter((app) => app.feed).map((app) => app.slug);
const feedOf = (build) => `<?xml version="1.0"?>\n<rss><channel><item><sparkle:version>${build}</sparkle:version></item></channel></rss>\n`;

// curl stub: pages answer CURL_CODE; a feed answers CURL_FEED_CODE with CURL_FEED_BODY in the -o file.
const curlBody = `out=/dev/null; url=
while [ $# -gt 0 ]; do case "$1" in -o) out=$2; shift;; http*) url=$1;; esac; shift; done
case "$url" in
  */appcast.xml*) [ "$out" = /dev/null ] || printf '%s' "\${CURL_FEED_BODY-}" > "$out"; echo "\${CURL_FEED_CODE:-200}";;
  *) echo "\${CURL_CODE:-200}";;
esac`;

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'deploy-test-'));
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  const log = join(dir, 'calls.log');
  const stub = (name, body = '') => {
    const file = join(bin, name);
    writeFileSync(file, `#!/bin/sh\necho "${name} $*" >> "${log}"\n${body}\n`);
    chmodSync(file, 0o755);
    return file;
  };
  stub('npm');
  stub('rsync');
  stub('ssh');
  stub('curl', curlBody);
  // A built site whose feeds carry build 46.
  const dist = join(dir, 'dist');
  for (const slug of feeds) {
    mkdirSync(join(dist, 'apps', slug), { recursive: true });
    writeFileSync(join(dist, 'apps', slug, 'appcast.xml'), feedOf(46));
  }
  const ssStatic = stub('ss-static');
  const stackDir = join(dir, 'stack');
  mkdirSync(stackDir);
  writeFileSync(join(stackDir, 'static.toml'), '');
  const run = (env) =>
    spawnSync('sh', ['scripts/deploy.sh'], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        SS_STATIC: ssStatic,
        DEPLOY_STACK_DIR: stackDir,
        DEPLOY_STACK: 'teststack',
        DEPLOY_HOST: 'testhost',
        DIST_DIR: dist,
        CURL_FEED_BODY: feedOf(46),
        ...env,
      },
    });
  const calls = () => (existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean) : []);
  return { dir, dist, run, calls };
}

test('local: plain rsync path, ss-static sync, no ssh', () => {
  const { dir, dist, run, calls } = setup();
  const target = join(dir, 'public');
  mkdirSync(target);
  const r = run({ DEPLOY_PATH: target });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /deploy mode: local/);
  const c = calls();
  assert.ok(c.includes(`rsync -a --delete --delay-updates ${dist}/ ${target}`), c.join('\n'));
  assert.ok(c.some((l) => l.startsWith('ss-static sync teststack')), c.join('\n'));
  assert.ok(!c.some((l) => l.startsWith('ssh')), c.join('\n'));
});

test('ssh: host:path rsync, ssh called, ss-static not called directly', () => {
  const { dir, dist, run, calls } = setup();
  const target = join(dir, 'missing');
  const r = run({ DEPLOY_PATH: target });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /deploy mode: ssh/);
  const c = calls();
  assert.ok(c.includes(`rsync -a --delete --delay-updates ${dist}/ testhost:${target}`), c.join('\n'));
  assert.ok(c.some((l) => l.startsWith('ssh testhost ')), c.join('\n'));
  assert.ok(!c.some((l) => l.startsWith('ss-static')), c.join('\n'));
});

test('fail: a non-200 response makes the script exit non-zero', () => {
  const { dir, run } = setup();
  const target = join(dir, 'public');
  mkdirSync(target);
  const r = run({ DEPLOY_PATH: target, CURL_CODE: '500' });
  assert.notEqual(r.status, 0);
});

test('feeds: each feed of the catalog is checked live for the build from dist', () => {
  assert.ok(feeds.includes('ting') && feeds.includes('splash-finish'), feeds.join(', '));
  const { dir, run, calls } = setup();
  const target = join(dir, 'public');
  mkdirSync(target);
  const r = run({ DEPLOY_PATH: target });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const slug of feeds) {
    assert.match(r.stdout, new RegExp(`200 https://bobuk\\.io/apps/${slug}/appcast\\.xml build 46`));
    assert.ok(calls().some((l) => l.startsWith('curl ') && l.includes(`https://bobuk.io/apps/${slug}/appcast.xml?v=`)), slug);
  }
});

test('feeds: a live feed with another build fails the deploy', () => {
  const { dir, run } = setup();
  const target = join(dir, 'public');
  mkdirSync(target);
  const r = run({ DEPLOY_PATH: target, CURL_FEED_BODY: feedOf(45) });
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stdout, /appcast\.xml: expected build 46/);
});

test('feeds: a live feed that does not answer 200 fails the deploy', () => {
  const { dir, run } = setup();
  const target = join(dir, 'public');
  mkdirSync(target);
  const r = run({ DEPLOY_PATH: target, CURL_FEED_CODE: '404' });
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stdout, /404 https:\/\/bobuk\.io\/apps\/ting\/appcast\.xml: expected build 46/);
});

test('feeds: a feed missing from dist fails the deploy', () => {
  const { dir, dist, run } = setup();
  rmSync(join(dist, 'apps', 'ting'), { recursive: true });
  const target = join(dir, 'public');
  mkdirSync(target);
  const r = run({ DEPLOY_PATH: target });
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stdout, /no sparkle:version in .*apps\/ting\/appcast\.xml/);
});
