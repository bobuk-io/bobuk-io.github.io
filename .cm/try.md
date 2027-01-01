# How to try the landing site

The site is static (Astro). All its data is in the repository, so it needs no made-up data, no account and no configuration.

## 1. Start and stop

Run from the root of a clean copy.

- `npm ci --ignore-scripts` (ran): installs the packages.
- `npm run dev -- --port 4398` (ran): serves the site at `http://127.0.0.1:4398/` from the sources, without a build.
- `npm run build` (ran): downloads the update feeds of Ting and Splash Finish from GitHub, checks the types and writes `dist/`.
- `npx astro preview --host 127.0.0.1 --port 4399` (ran): serves the built `dist/`.
- `npm test` (ran): reads the built pages in `dist/`, so build first. It takes a few seconds.

Stop a server with Ctrl-C. When an agent starts it, Astro may put the server in the background and return at once. Then stop it
with `npx astro dev stop` or `npx astro preview stop` (ran).

To remove what these commands made, delete `node_modules/`, `dist/`, `.astro/` and `public/apps/*/appcast.xml` (not run). Git ignores all of them.

Never run `npm run deploy`: it publishes the site.

## 2. What a person can see

- The catalog: `/` in English, `/ru/` in Russian, `/uk/` in Ukrainian. The links EN, RU and UK at the top change the language.
- An app: `/apps/<slug>/`, its help at `/apps/<slug>/support/` and its privacy page at `/apps/<slug>/privacy/`; the same under `/ru/` and `/uk/`.
- Slugs: `ting`, `splash-finish`, `hascs`, `groundwork`, `ahti`, `lowkey`.
- On an app page the first feature cards are always open. The rest are behind "All updates": click it. Each question lower on the page opens with a click.
- What is not released yet says so itself: the text, or the sentence about it, starts with "Not released yet" ("Ещё не выпущено", "Ще не випущено"), and the title
  mostly starts with "Coming next" ("Скоро", "Незабаром"). Released features have no such mark; Ahti has none at all now.

## 3. What to expect, and the limits

- The three languages say the same. Pages have no sideways scroll at 1280 and at 390 points of width.
- Versions and download links come from `src/data/public-repos.json`, a saved snapshot. They can be older than the newest release.
- `npm run build` needs the network for the feeds. `npm run dev` does not fetch them.
- `npm run sync:github` changes the snapshot and needs GitHub (not run). It is not needed to look at the site.
