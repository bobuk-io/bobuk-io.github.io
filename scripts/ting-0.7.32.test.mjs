import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Ting 0.7.32 is the release in the update feed: the deploy checks that its pages announce it.
const dist = new URL('../dist/', import.meta.url);
const html = path => readFile(new URL('.' + path + 'index.html', dist), 'utf8');
const pathFor = (locale, route) => `/${locale === 'en' ? '' : locale + '/'}${route}/`;

test('Ting 0.7.32 announces the My Schedule hotkey, window commands and the linked config in every locale', async () => {
  for (const locale of ['en', 'ru', 'uk']) {
    const page = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['>Ting 0.7.32:', 'Set Global Shortcut… (⌘⇧K)', 'maximize-height', 'maximize-width', 'Respect Stage Manager', 'proxy: none', 'Toggle macOS Theme']) {
      assert.ok(page.includes(text), `${locale}: missing ${text} on apps/ting`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['>Ting 0.7.32:', '~/.config/ting', 'schedule.hotkey', 'windowManagement.respectStageManager']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on apps/ting/support`);
    }
  }
});
