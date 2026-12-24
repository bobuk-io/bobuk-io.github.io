Document Ting search retention in English, Russian and Ukrainian

Follow docs/updating.md and use Ting's landed configuration documentation and unreleased notes as the source for the updated Ting page and privacy copy in src/data/apps/ting.ts.
- In en, ru and uk describe the same rules for launcha, Lingva, Emojja and Clipbawd. Settings › General › Keep search after closing is Off by default and allows up to 180 seconds. Each panel keeps its own search in memory only. Explain focus loss, hotkey, leader and panel switches, expiry, Esc, ⌘W, Close, result use, wake and unlock. Explain Lingva's immediate default clearing and Esc behavior. Keep existing translation service disclosures accurate and distinguish search retention from clipboard history. Do not imply Chatta is covered or announce a new release.
- Add a named test 'Ting search retention' in scripts/site.test.mjs that reads generated local HTML for all three locales and asserts the localized retention and clearing rules, setting location, four panel names, default, time limit and memory-only storage. Run npm run build && npm test, inspect the changed pages locally in all three locales and record the results in the Report. Do not deploy or check the live site.

## Files

- `src/data/apps/ting.ts`
- `scripts/site.test.mjs`