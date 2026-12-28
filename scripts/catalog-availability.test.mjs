import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Builds the site from made-up snapshots in temporary copies of the sources, so each state of
// availability is seen in real HTML. The checked-in snapshot is only read, and `astro build`
// (without fetch-feeds) needs no network.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checkedIn = join(root, 'src/data/public-repos.json');
const originalBytes = readFileSync(checkedIn);
const catalog = JSON.parse(readFileSync(join(root, 'src/data/catalog.json'), 'utf8'));
const locales = ['en', 'ru', 'uk'];
const prefix = locale => locale === 'en' ? '/' : `/${locale}/`;
const temporary = [];
after(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
  assert.deepEqual(readFileSync(checkedIn), originalBytes, 'the checked-in snapshot is untouched');
});

const url = (repo, version, file) => `https://github.com/bobuk-io/${repo}/releases/download/v${version}/${file}-${version}-universal.zip`;
const archive = (repo, version, file) => ({ version, name: `${file}-${version}-universal.zip`, url: url(repo, version, file), sha256: 'a'.repeat(64) });
const cask = (token, repo, version, file) => ({ token, version, url: url(repo, version, file), sha256: 'a'.repeat(64) });
const none = { archive: null, cask: null };
function snapshot(repositories, installation, versions = {}) {
  return {
    organization: 'bobuk-io', repositories,
    updatedAt: Object.fromEntries(repositories.map(name => [name, '2026-12-01T00:00:00Z'])),
    releases: Object.fromEntries(Object.entries(versions).map(([name, version]) => [name, { tag: `v${version}`, publishedAt: '2026-12-01T00:00:00Z', url: `https://github.com/bobuk-io/${name}/releases/tag/v${version}` }])),
    installation,
  };
}

/** Builds a copy with this snapshot; `change` may edit the copy first. Returns its dist folder or the build error. */
async function build(data, change = () => {}) {
  const directory = mkdtempSync(join(tmpdir(), 'catalog-availability-'));
  temporary.push(directory);
  for (const name of ['src', 'package.json', 'astro.config.mjs', 'tsconfig.json']) cpSync(join(root, name), join(directory, name), { recursive: true });
  // A real folder with links inside keeps the caches of the build in the copy.
  mkdirSync(join(directory, 'node_modules'));
  for (const name of readdirSync(join(root, 'node_modules'))) if (name !== '.astro' && name !== '.vite') symlinkSync(join(root, 'node_modules', name), join(directory, 'node_modules', name));
  writeFileSync(join(directory, 'src/data/public-repos.json'), JSON.stringify(data));
  change(directory);
  const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', NODE_ENV: 'production' };
  delete env.SITE_URL;
  const { error, output } = await new Promise(done => execFile(process.execPath, [join(directory, 'node_modules/astro/bin/astro.mjs'), 'build'], { cwd: directory, env, timeout: 120000, maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => done({ error, output: stdout + stderr })));
  return { error, output, dist: join(directory, 'dist') };
}
const decode = text => text.replaceAll('&#38;', '&').replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
const page = (dist, path) => decode(readFileSync(join(dist, path, 'index.html'), 'utf8'));
const pages = dist => readdirSync(dist, { recursive: true }).map(String).filter(name => name.endsWith('.html'));
const part = (source, start, end) => { assert.ok(source.includes(start), `no ${start}`); return source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start))); };
const hrefs = source => [...source.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(match => match[1]);

// Ting and Ahti: archive and cask. Splash Finish: an archive only. Groundwork: a release without
// an archive. HAScS: no release. lowkey: private.
const available = { ting: 'cask', 'splash-finish': 'zip', ahti: 'cask' };
const mixed = snapshot(['HAScS', 'ahti', 'groundwork', 'homebrew-tap', 'splash-finish', 'ting'], {
  HAScS: none, groundwork: none,
  ahti: { archive: archive('ahti', '9.1.0', 'Ahti'), cask: cask('ahti', 'ahti', '9.1.0', 'Ahti') },
  'splash-finish': { archive: archive('splash-finish', '9.4.0', 'SplashFinish'), cask: null },
  ting: { archive: archive('ting', '9.9.9', 'Ting'), cask: cask('ting', 'ting', '9.9.8', 'Ting') },
}, { ahti: '9.1.0', groundwork: '9.0.1', 'splash-finish': '9.4.0', ting: '9.9.9' });

let site;
before(async () => { site = await build(mixed); assert.equal(site.error, null, site.output); });

test('only apps with a verified archive are in cards, screencasts, releases, support, routes and sitemap', () => {
  const slugs = Object.keys(available);
  const sitemap = readFileSync(join(site.dist, 'sitemap.xml'), 'utf8');
  for (const locale of locales) {
    const home = page(site.dist, prefix(locale));
    assert.deepEqual([...home.matchAll(/id="app-([^"]+)"/g)].map(match => match[1]), slugs, `${locale}: cards`);
    assert.deepEqual([...home.matchAll(/data-screencast="([^"]+)"/g)].map(match => match[1]), ['ting', 'splash-finish'], `${locale}: screencasts`);
    assert.deepEqual(hrefs(part(home, '<ol>', '</ol>')).sort(), ['ahti', 'splash-finish', 'ting'].map(name => mixed.releases[name].url).sort(), `${locale}: releases`);
    assert.deepEqual([...page(site.dist, `${prefix(locale)}support`).matchAll(/class="support-row" href="([^"]+)"/g)].map(match => match[1]), slugs.map(slug => `${prefix(locale)}apps/${slug}/support/`), `${locale}: support`);
    for (const { slug } of catalog) for (const section of ['', 'support/', 'privacy/']) {
      const route = `${prefix(locale)}apps/${slug}/${section}`;
      assert.equal(existsSync(join(site.dist, route, 'index.html')), slugs.includes(slug), route);
      assert.equal(sitemap.includes(`https://bobuk.io${route}</loc>`), slugs.includes(slug), `sitemap ${route}`);
    }
  }
});

test('a public app without a build keeps only its source link; a private app is nowhere', () => {
  for (const locale of locales) {
    const home = page(site.dist, prefix(locale));
    const list = part(home, 'id="source"', '</ul>');
    assert.deepEqual(hrefs(list).sort(), mixed.repositories.map(name => `https://github.com/bobuk-io/${name}`).sort(), locale);
    for (const name of ['groundwork', 'HAScS']) assert.deepEqual(hrefs(home).filter(href => href.toLowerCase().includes(name.toLowerCase())), [`https://github.com/bobuk-io/${name}`], `${locale}: ${name}`);
    assert.ok(!hrefs(home).some(href => href.includes('lowkey')), `${locale}: lowkey`);
    assert.ok(!list.includes('lowkey'), `${locale}: lowkey`);
  }
});

test('downloads and metadata use the archive; Homebrew commands need the cask', () => {
  for (const [slug, method] of Object.entries(available)) for (const locale of locales) {
    const label = `${locale} ${slug}`;
    const product = page(site.dist, `${prefix(locale)}apps/${slug}`);
    const { archive } = mixed.installation[slug];
    const install = part(product, 'id="install"', '</section>');
    assert.ok(hrefs(install).includes(archive.url), `${label}: download`);
    assert.ok(hrefs(product).includes('#install'), `${label}: install button`);
    const schema = JSON.parse(part(product, 'application/ld+json">', '</script>').replace('application/ld+json">', ''));
    assert.equal(schema.downloadUrl, archive.url, label);
    assert.equal(schema.softwareVersion, archive.version, label);
    assert.equal(install.includes(`<code id="command-0">brew install --cask bobuk-io/tap/${slug}</code>`), method === 'cask', `${label}: command`);
  }
  for (const file of pages(site.dist)) {
    const source = decode(readFileSync(join(site.dist, file), 'utf8'));
    assert.ok(!/\/releases\/latest"/.test(source), `${file}: releases/latest`);
    if (file.includes('apps/splash-finish/')) {
      assert.doesNotMatch(source, /brew (?:install|upgrade|trust)[^<.;]*bobuk-io\/tap/, `${file}: Homebrew without a cask`);
      if (/splash-finish\/index\.html$/.test(file)) assert.ok(source.includes('install.py | python3 -'), `${file}: the standalone installer stays`);
    }
  }
});

test('internal links and fragments lead to built pages', () => {
  for (const file of pages(site.dist)) {
    const base = new URL(file.replace(/index\.html$/, ''), 'https://bobuk.io/');
    for (const href of hrefs(readFileSync(join(site.dist, file), 'utf8'))) {
      const target = new URL(decode(href), base);
      if (target.host !== 'bobuk.io' || /\.\w+$/.test(target.pathname)) continue;
      const built = join(site.dist, target.pathname, 'index.html');
      assert.ok(existsSync(built), `${file}: ${href}`);
      if (target.hash) assert.ok(readFileSync(built, 'utf8').includes(`id="${target.hash.slice(1)}"`), `${file}: ${href}`);
    }
  }
});

test('without any build the homepage says so and still links every public repository', async () => {
  const data = snapshot(['HAScS', 'ahti', 'ting'], { HAScS: none, ahti: none, ting: none });
  const { error, output, dist } = await build(data);
  assert.equal(error, null, output);
  assert.deepEqual(pages(dist).filter(file => file.includes('apps')), []);
  for (const locale of locales) {
    const home = page(dist, prefix(locale));
    assert.ok(home.includes('class="empty"'), locale);
    assert.ok(!home.includes('#install') && !home.includes('/releases/') && !home.includes('brew '), locale);
    assert.equal(hrefs(part(home, 'id="source"', '</ul>')).length, 3, locale);
  }
});

test('the build refuses static Homebrew commands without a cask and a snapshot without availability', async () => {
  const data = snapshot(['HAScS'], { HAScS: { archive: archive('HAScS', '9.0.0', 'HAScS'), cask: null } }, { HAScS: '9.0.0' });
  const bypass = await build(data, directory => {
    const file = join(directory, 'src/data/apps/hascs.ts');
    const source = readFileSync(file, 'utf8');
    const changed = source.replace("(cask ? ' With Homebrew", "(true ? ' With Homebrew");
    assert.notEqual(changed, source);
    writeFileSync(file, changed);
  });
  assert.ok(bypass.error);
  assert.match(bypass.output, /hascs\.ts shows "brew install --cask bobuk-io\/tap" without an available cask/);
  const old = await build({ ...data, installation: {} });
  assert.ok(old.error);
  assert.match(old.output, /No installation data for HAScS/);
});
