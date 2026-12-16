Landing: announce Ting 0.7.35 Quicklinks

The Ting page announces every release (src/data/apps/ting.ts, locales en, ru, uk), so add 0.7.35. Take the facts from ting's docs/releases/v0.7.35.md on main (landed by the Ticket before; read it with `gh api repos/bobuk-io/ting/contents/docs/releases/v0.7.35.md -H 'Accept: application/vnd.github.raw'` or a sibling ../ting checkout at main). Follow docs/updating.md. Do not retake screenshots. Never run npm run deploy or cm deploy: the person presses «Выложить» of landing after the ting Deploy.

Criteria:
- In each of en, ru and uk: a first `features` item titled `Ting 0.7.35: Quicklinks` (what quicklinks are, Settings › Quicklinks, ⌘⇧K in launcha, an own hotkey per link, thanks to Pavel Alay), shaped like the 0.7.34 item.
- In each locale: a first `support` section `Ting 0.7.35: …` with the compatibility sentence of the release notes (what Ting 0.7.34 does with quicklinks).
- ru wording: «ведущая клавиша» for leader; Settings names stay as in the UI (Settings › Quicklinks).
- The copy never says that 0.7.35 can already be downloaded.
- scripts/site.test.mjs: a test `Ting 0.7.35 announces Quicklinks in every locale` modelled on the 0.7.31 test: apps/ting has `Ting 0.7.35` and `Quicklinks`, apps/ting/support has `Ting 0.7.35`, in every locale.
- `npm run build && npm test` is green. Commit: `docs(ting): announce 0.7.35 quicklinks`.

## Files

- `src/data/apps/ting.ts`
- `scripts/site.test.mjs`