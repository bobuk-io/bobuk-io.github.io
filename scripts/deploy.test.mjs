import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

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
  stub('curl', 'echo "${CURL_CODE:-200}"');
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
        ...env,
      },
    });
  const calls = () => (existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean) : []);
  return { dir, run, calls };
}

test('local: plain rsync path, ss-static sync, no ssh', () => {
  const { dir, run, calls } = setup();
  const target = join(dir, 'public');
  mkdirSync(target);
  const r = run({ DEPLOY_PATH: target });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /deploy mode: local/);
  const c = calls();
  assert.ok(c.includes(`rsync -a --delete --delay-updates dist/ ${target}`), c.join('\n'));
  assert.ok(c.some((l) => l.startsWith('ss-static sync teststack')), c.join('\n'));
  assert.ok(!c.some((l) => l.startsWith('ssh')), c.join('\n'));
});

test('ssh: host:path rsync, ssh called, ss-static not called directly', () => {
  const { dir, run, calls } = setup();
  const target = join(dir, 'missing');
  const r = run({ DEPLOY_PATH: target });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /deploy mode: ssh/);
  const c = calls();
  assert.ok(c.includes(`rsync -a --delete --delay-updates dist/ testhost:${target}`), c.join('\n'));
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
