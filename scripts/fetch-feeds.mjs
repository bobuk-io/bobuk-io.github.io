#!/usr/bin/env node
// Downloads the Sparkle feed of every app with "feed": true in src/data/catalog.json from its
// latest GitHub release into public/apps/<slug>/appcast.xml. It is the first step of
// `npm run build`; the feeds are not in git. The old file is deleted first, so a failed
// download never ships a stale feed. The build fails when a feed is missing or wrong.
//
// FEEDS_BASE_URL overrides https://github.com (tests use a local server); FEEDS_CATALOG and
// FEEDS_OUT_DIR override the catalog and the output directory.
import { readFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = (process.env.FEEDS_BASE_URL || 'https://github.com').replace(/\/+$/, '');
const catalogFile = process.env.FEEDS_CATALOG || join(root, 'src/data/catalog.json');
const outDir = process.env.FEEDS_OUT_DIR || join(root, 'public/apps');

/** Returns the reason the feed is refused, or null when it is a good feed of the repository. */
function checkFeed(body, repoName) {
  const text = body.replace(/^﻿/, '').trimStart();
  if (!text.startsWith('<?xml') || !/<rss\b[\s\S]*<\/rss>\s*$/.test(text)) return 'the body is not XML';
  if (!/<sparkle:version>\s*\d+\s*<\/sparkle:version>/.test(text)) return 'no sparkle:version';
  const urls = [...text.matchAll(/<enclosure\b[^>]*?\burl\s*=\s*["']([^"']*)["']/g)].map(match => match[1]);
  if (!urls.length) return 'no enclosure';
  const prefix = `https://github.com/bobuk-io/${repoName}/releases/download/`;
  const foreign = urls.find(url => !url.startsWith(prefix));
  if (foreign !== undefined) return `enclosure ${JSON.stringify(foreign)} is outside ${prefix}`;
  return null;
}

const apps = JSON.parse(readFileSync(catalogFile, 'utf8')).filter(app => app.feed === true);
const failures = [];
for (const app of apps) {
  const file = join(outDir, app.slug, 'appcast.xml');
  rmSync(file, { force: true });
  const url = `${base}/bobuk-io/${app.repoName}/releases/latest/download/appcast.xml`;
  try {
    const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(60_000) });
    if (response.status !== 200) throw new Error(`HTTP ${response.status}`);
    const body = await response.text();
    const problem = checkFeed(body, app.repoName);
    if (problem) throw new Error(problem);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, body);
    const build = body.match(/<sparkle:version>\s*(\d+)\s*</)[1];
    console.log(`feed ${app.slug}: build ${build} from ${url}`);
  } catch (error) {
    failures.push(`feed ${app.slug}: ${url}: ${error.message}`);
  }
}
if (failures.length) {
  for (const line of failures) console.error(line);
  process.exit(1);
}
