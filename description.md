Announce the Ting release in three languages

- After the Ting Ticket lands, read the final version, notes and README from Ting main and follow docs/updating.md. If the predecessor closed without preparing a release, close this Ticket without an announcement.
- In src/data/apps/ting.ts, put the landed version first in features and add its section above 0.7.37 in support for en, ru and uk. For 0.8.0, cover direct OpenAI-compatible Chatta, local models in Configure Ting, Poppa, Widga and the visible Settings and micro-app completion changes confirmed in the notes. Keep published version metadata sourced from GitHub.
- Use the Ting Report to confirm the first version with late completion notifications. For 0.8.0, update the completion heading and opening sentence from 0.7.38 to 0.8.0 in en, ru and uk, and update both expectations in the existing guide test. Keep the assertions for notification behavior.
- In scripts/site.test.mjs, add a test named `Ting <version> announcement leads the app and support pages`, using the landed version in the name. In that test, define `const announcement = 'Ting <version>';`, read both built routes for each locale, and compare their announcement headings. Use `current` for the index of the new heading and `previous` for 0.7.37, with an `assert.ok(current >= 0 && previous > current, …)` assertion. Also assert the key localized facts. Run the normal build and tests and the independent check of the built pages and test source. Publication goes through the Deploy button.

## Files

- `src/data/apps/ting.ts`
- `src/data/guides/ting.ts`
- `scripts/site.test.mjs`

## Plan check notes

A check of the plan found these problems before it was applied. Fix each one in your work: add the test a check filter points to, fix a check line, close the gap it names. In your Report add `## Plan check notes`: one line per note, what you did with it.

- Ticket 1's checks do not verify the required localized release facts and expect an undocumented rename of the existing guide test.
- Ticket 1 (Announce the Ting release in three languages): In the Node check, when `version === '0.8.0'`, also verify that the new `Ting 0.8.0:` announcement block on both `apps/ting` and `apps/ting/support` in all three locales (`en`, `ru`, `uk`) contains the key release facts (`Chatta`, `Configure Ting`, `Poppa`, `Widga`) and that the new test in `scripts/site.test.mjs` asserts them, because the current check passes even if those pages contain only a `Ting 0.8.0:` heading with empty or placeholder text and the new test checks only heading order.
- Ticket 1 (Announce the Ting release in three languages): State explicitly in the Ticket text that for `0.8.0` the existing guide test in [site.test.mjs](file:///Users/bobuk/GitHub/bobuk-io/landing/scripts/site.test.mjs#L472-L506) must be renamed from `Ting 0.7.38 documents micro-app completion toasts and notifications…` to `Ting 0.8.0 documents micro-app completion toasts and notifications…` and have `0.7.38` removed from its assertion message (not only its two expectations), since the check looks up the renamed test title and fails if `0.7.38` appears anywhere in its body.