import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Ting 0.7.37 is the release in the update feed: the deploy checks that its pages announce it.
const dist = new URL('../dist/', import.meta.url);
const html = path => readFile(new URL('.' + path + 'index.html', dist), 'utf8');
const pathFor = (locale, route) => `/${locale === 'en' ? '' : locale + '/'}${route}/`;

test('Ting 0.7.37 announces Switch Window and window layouts in every locale', async () => {
  for (const locale of ['en', 'ru', 'uk']) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const facts = route === 'apps/ting' ? ['Save Current Windows', 'Open windows'] : ['launcha.windows', 'windowManagement.layouts'];
      for (const text of ['>Ting 0.7.37:', 'Switch Window', ...facts]) {
        assert.ok(page.includes(text), `${locale}: missing ${text} on ${route}`);
      }
      assert.ok(page.indexOf('>Ting 0.7.37:') < page.indexOf('>Ting 0.7.36:'), `${locale}: 0.7.37 must come before 0.7.36 on ${route}`);
    }
  }
});
