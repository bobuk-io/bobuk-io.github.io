# bobuk.io landing site rules

- The public catalog of the native bobuk-io apps: an Astro site in three locales, English (`/`),
  Russian (`/ru/`) and Ukrainian (`/uk/`). Write every change in all three; never leave one
  language behind. Keep facts equal to each app's README and release notes.
- The catalog is `src/data/catalog.json`, app copy `src/data/apps/<slug>.ts`, screenshots
  `public/images/shots/<slug>/` (lossless WebP, demo data only). How to announce a release, add
  an app (`npm run app:new`, `npm run app:shots`), rename or hide one: `docs/updating.md`.
- Checks: `npm run build && npm test`. `npm run sync:github` refreshes the public repository
  list and needs an authenticated `gh`; run it only when the task is about that list.
- Never run `npm run deploy`, never push and never publish from a Ticket. The site deploys with
  «Выложить» in CM (on oranges, `scripts/deploy.sh`); the deploy, push and release steps in
  `README.md` and `docs/updating.md` belong to that Deploy, not to a Ticket.
