import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedAnnouncement } from './feed-announcement.mjs';

const page = (...versions) => versions.map(version => `<h3>Ting ${version}: news</h3>`).join('');

test('a release newer than all site copy is pending and does not fail the deploy', () => {
  // The deploy of aa5cc08: the feed already had 0.9.1, the copy ended at 0.9.0.
  const pages = { '/apps/ting/': page('0.9.0', '0.8.0'), '/ru/apps/ting/': page('0.9.0') };
  assert.deepEqual(feedAnnouncement('Ting', '0.9.1', pages), {
    state: 'pending', missing: ['/apps/ting/', '/ru/apps/ting/'], newest: '0.9.0',
  });
});

test('versions compare as numbers', () => {
  assert.equal(feedAnnouncement('Ting', '0.10.0', { a: page('0.9.1') }).state, 'pending');
  assert.equal(feedAnnouncement('Ting', '0.9.0', { a: page('0.10.0') }).state, 'missing');
});

test('a release announced on every page is announced, also below newer copy', () => {
  assert.equal(feedAnnouncement('Ting', '0.9.1', { a: page('0.9.1'), b: '<b>Ting 0.9.1</b>' }).state, 'announced');
  assert.equal(feedAnnouncement('Ting', '0.9.0', { a: page('0.9.1', '0.9.0') }).state, 'announced');
});

test('a release announced on some pages only is missing on the others', () => {
  const result = feedAnnouncement('Ting', '0.9.1', { en: page('0.9.1', '0.9.0'), uk: page('0.9.0') });
  assert.equal(result.state, 'missing');
  assert.deepEqual(result.missing, ['uk']);
});

test('pages without any announced release are missing, not pending', () => {
  assert.equal(feedAnnouncement('Ting', '0.9.1', { a: '<p>nothing</p>' }).state, 'missing');
});
