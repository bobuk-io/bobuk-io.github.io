import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Ting 0.7.33 is the release in the update feed: the deploy checks that its pages announce it.
const dist = new URL('../dist/', import.meta.url);
const html = path => readFile(new URL('.' + path + 'index.html', dist), 'utf8');
const pathFor = (locale, route) => `/${locale === 'en' ? '' : locale + '/'}${route}/`;

test('Ting 0.7.33 announces the two-thirds window commands and Calendar capture in every locale', async () => {
  for (const locale of ['en', 'ru', 'uk']) {
    const page = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['>Ting 0.7.33:', 'first-two-thirds', 'center-two-thirds', 'last-two-thirds', 'Calendar capture', 'Apple Calendar', '.ics']) {
      assert.ok(page.includes(text), `${locale}: missing ${text} on apps/ting`);
    }
    assert.ok(page.indexOf('>Ting 0.7.33:') < page.indexOf('>Ting 0.7.32:'), `${locale}: 0.7.33 must come before 0.7.32 on apps/ting`);
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['>Ting 0.7.33:', 'Calendar capture', 'Python 3']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on apps/ting/support`);
    }
    assert.ok(support.indexOf('>Ting 0.7.33:') < support.indexOf('>Ting 0.7.32:'), `${locale}: 0.7.33 must come before 0.7.32 on apps/ting/support`);
  }
});
