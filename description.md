Landing: announce Ting 0.7.37 (Switch Window, window layouts) and fix the permissions text in en, ru, uk

Update the Ting page of bobuk.io for Ting 0.7.37 in all three locales (en, ru, uk). Follow `docs/updating.md`. The facts must match ting's `docs/releases/v0.7.37.md` and README, which landed in ting#01; read them from the ting repository on main. Do not deploy. Do not retake screenshots.

Criteria, in `src/data/apps/ting.ts`:
- features: add a first item, «Ting 0.7.37: Switch Window and saved window layouts», in each locale, before the 0.7.36 item and in its style. It covers Switch Window, launcha finding open windows, and window layouts (#112, thanks to Serhiy Zabolotnyy). Keep the UI name «Switch Window» in English in every locale, as the page does with «Add Reminder».
- support: add a first section, «Ting 0.7.37: …», in each locale, before the 0.7.36 section. It says that settings are compatible with 0.7.36. It warns that 0.7.36 drops the layouts, the Switch Window hotkey and launcha's Open windows setting on save, so do not go back to 0.7.36 if you want to keep your layouts.
- FAQ «Do I need special permissions?» / «Нужны специальные разрешения?» / «Чи потрібні спеціальні дозволи?»: replace the opening claim that launcha needs no Accessibility. Today it reads: en «The leader and launcha need no Accessibility or Input Monitoring access.», ru «Для ведущей клавиши и launcha универсальный доступ и мониторинг ввода не нужны.», uk «Для початкової клавіші й launcha доступність і моніторинг вводу не потрібні.». New text: the leader needs neither. launcha searches open windows only when Accessibility is granted. Switch Window and window layouts need Accessibility. Screen Recording is not needed.
- Privacy paragraph «Permissions» in each locale: add that Switch Window, launcha's open-window search and window layouts read window titles and frames through Accessibility. Titles stay only in memory and are never written to disk, and Screen Recording is not needed. Name Screen Recording as en «Screen Recording», ru «запись экрана», uk «запис екрана» (any letter case).
- `scripts/site.test.mjs`: add the test «Ting 0.7.37 announces Switch Window and window layouts in every locale», modelled on the 0.7.36 test. For each of en, ru and uk:
  • apps/ting contains «Ting 0.7.37» and «Switch Window», and the first «Ting 0.7.37» comes before the first «Ting 0.7.36».
  • apps/ting/support contains «Ting 0.7.37», and the first «Ting 0.7.37» comes before the first «Ting 0.7.36».
  • apps/ting no longer contains the old FAQ sentence of that locale quoted above.
  • apps/ting/privacy contains «Switch Window» and, lowercased, the locale's Screen Recording name.
- Commit: `docs(ting): announce 0.7.37 switch window and layouts`.
- The Worker builds the site and opens apps/ting, apps/ting/support and apps/ting/privacy in dist for en, ru and uk. The Report says what the pages show. The build fetches feeds from GitHub, so it needs the network.

## Files

- `src/data/apps/ting.ts`
- `scripts/site.test.mjs`

## Plan check notes

A check of the plan found these problems before it was applied. Fix each one in your work: add the test a check filter points to, fix a check line, close the gap it names. In your Report add `## Plan check notes`: one line per note, what you did with it.

- Ticket 1 has a vacuous check that passes without the Privacy updates or privacy test assertions.
- Ticket 1 (Landing: announce Ting 0.7.37 (Switch Window, window layouts) and fix the permissions text in en, ru, uk): replace the always-passing `grep -q 'apps/ting/privacy' scripts/site.test.mjs` check with checks that verify `apps/ting/privacy` inside the new `Ting 0.7.37` test block (not anywhere in the file) and verify the new Privacy «Permissions» copy in `src/data/apps/ting.ts` (e.g. `Switch Window`, `Screen Recording`, `запись экрана`, `запис екрана`).