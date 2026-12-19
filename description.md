Document Ting completion feedback in the micro-app guide

Follow docs/updating.md. After Ting lands, update the guide in en, ru and uk. Describe the quick confirmation toast, Notification Center for confirmations after more than 3 s of execution excluding answer waits, and the toast fallback when notifications are disabled or permission is pending. Qualify the copy with the Ting version that will ship the change. Add a site test for the version qualifier and all three delivery cases in each built locale page. Inspect the changed pages in the local build. Release and Deploy are outside the Ticket.

## Files

- `src/data/guides/ting.ts`
- `scripts/site.test.mjs`