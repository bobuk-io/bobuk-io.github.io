Document retained Ting panels in the three Micro-apps guides

Follow docs/updating.md and use the landed Ting docs/CONFIGURING.md as the source of truth.
- Update the English, Russian and Ukrainian Micro-apps guides in src/data/guides/ting.ts. Explain Settings → Micro-apps and microApps.keepPanelsFor, integer seconds from 0 to 180, default 0 and its existing focus-loss behavior.
- Explain that one hidden session keeps running and accumulating output, preserves results, form fields, answers and selections, and can receive a question or finish without taking focus. Describe return via the same hotkey or launcha without restarting, a fresh interval on the next focus loss, timeout with partial output, expiry and replacement by another micro-app. Explain explicit closing and approval refusal. Do not promise launcha query retention or announce a release.
- Extend scripts/site.test.mjs to verify the setting, limits, default and localized restore, timeout and reset instructions in each built guide. Inspect the local rendered pages at /apps/ting/micro-apps/, /ru/apps/ting/micro-apps/ and /uk/apps/ting/micro-apps/ for readable, consistent guidance. No live-site checks or deployment.

## Files

- `src/data/guides/ting.ts`
- `scripts/site.test.mjs`