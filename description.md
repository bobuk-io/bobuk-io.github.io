Landing: announce Ting 0.7.36 (Add Reminder)

The Ting page on landing announces every release. Announce Ting 0.7.36 in en, ru and uk, using the facts in ting's docs/releases/v0.7.36.md (landed by the previous Ticket). Do not deploy the site.

Criteria:
- src/data/apps/ting.ts, in each of en, ru and uk: the first features item is «Ting 0.7.36: Add Reminder», with a short description from the release notes (type a title, review it, Continue adds a reminder with no date to the default Apple Reminders list; needs the Automation permission for Reminders) and thanks to Serhiy Zabolotnyy. Follow the 0.7.35 Quicklinks entries.
- The first section of the support page in each locale is «Ting 0.7.36: …» about compatibility with 0.7.35. It says that the gallery's Add Reminder also works in Ting 0.7.29+, and that the new Automation prompt text comes with 0.7.36.
- scripts/site.test.mjs: a new test «Ting 0.7.36 announces Add Reminder in every locale», modelled on the 0.7.35 Quicklinks test. It checks for 'Ting 0.7.36' and 'Add Reminder' on apps/ting, and for 'Ting 0.7.36' on apps/ting/support, in every locale.
- `npm run build && npm test` pass. Look at the changed pages in all three locales.
- The diff touches only src/data/apps/ting.ts and scripts/site.test.mjs; no screenshots or guides change.

## Files

- `src/data/apps/ting.ts`
- `scripts/site.test.mjs`