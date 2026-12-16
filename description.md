Landing: lowkey 0.1.6 (js and list-frames)

Announce lowkey 0.1.6 on the site, following docs/updating.md («Релиз существующего приложения»). Keep the facts the same as in docs/releases/v0.1.6.md of the lowkey repository (landed by the Ticket before this one) and its README. Write every change in en, ru and uk.

- src/data/apps/lowkey.ts: in each locale, add a FAQ entry `lowkey 0.1.6` and a release section `lowkey 0.1.6: js and list-frames` (translated), above the 0.1.5 ones. Copy the form of the 0.1.5 entries. Content: `lowkeyctl <alias> js` and `list-frames` work only for a saved site whose switch "Allow scripts from lowkeyctl" is on in Settings › Sites. The switch is off by default. When it is on, any local process of the session can run JavaScript with that site's sign-in. Thank Alexander Ruliov (pull request #3). Settings, saved sites, profiles and input history from 0.1.5 stay compatible. Keep the English switch name "Allow scripts from lowkeyctl" in all three locales, the same as the other English Settings names on these pages.
- src/data/guides/lowkey.ts: after the `read [--json] [--timeout SECONDS]` row, add two command rows: `js CODE [--timeout MS] [--frame N] [--json]` and `list-frames [--json]`, without quotes in the command text. Use the same form as the `navigate URL` and `read` rows. Start each description with "Starting with lowkey 0.1.6:" / "Начиная с lowkey 0.1.6:" / "Починаючи з lowkey 0.1.6:" and name the switch "Allow scripts from lowkeyctl", which is off by default.
- scripts/site.test.mjs: add the test `lowkey 0.1.6 announces js and list-frames in every locale` above the 0.1.5 test and in the same form. For each locale (en, ru, uk), it checks the built pages:
  - On `apps/lowkey` and `apps/lowkey/support`: 'lowkey 0.1.6', 'list-frames' and 'Allow scripts from lowkeyctl' are on the page, and 'lowkey 0.1.6' comes before 'lowkey 0.1.5'.
  - On `apps/lowkey/support`: also 'js'.
  - On `apps/lowkey/lowkeyctl`: the rows `js CODE [--timeout MS] [--frame N] [--json]` and `list-frames [--json]` exist, found like in the 0.1.5 test. Each row has the locale's 'Starting with lowkey 0.1.6' text and 'Allow scripts from lowkeyctl'.
- The page must not say that 0.1.6 can already be downloaded or is out now. The GitHub Pages copy updates when this lands, before the Deploy of lowkey. bobuk.io itself is published only later, by the site's Deploy.
- Run `npm run build && npm test` (the new test must pass) and look at the changed lowkey pages in the build output. Do not run `npm run deploy`. Write lowkey in lowercase everywhere.

## Files

- `src/data/apps/lowkey.ts`
- `src/data/guides/lowkey.ts`
- `scripts/site.test.mjs`

## Plan check notes

A check of the plan found these problems before it was applied. Fix each one in your work: add the test a check filter points to, fix a check line, close the gap it names. In your Report add `## Plan check notes`: one line per note, what you did with it.

- Ticket 1 checks do not fail when src/data/apps/lowkey.ts is left unchanged
- Ticket 1 (Landing: lowkey 0.1.6 (js and list-frames)): add a check that verifies `src/data/apps/lowkey.ts` (or the built `dist/{,ru/,uk/}apps/lowkey/{,support/}index.html` pages) contains `lowkey 0.1.6` before `lowkey 0.1.5` along with `js`, `list-frames`, and `Allow scripts from lowkeyctl` in all three locales (and/or grep `scripts/site.test.mjs` for the `apps/lowkey`, `apps/lowkey/support`, and `lowkey 0.1.6`/`lowkey 0.1.5` order assertions).