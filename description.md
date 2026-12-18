Починить выкладку landing

The deploy of landing failed on commit c1140cd91458849dae6ec8b9900eca1d80b6f529.

Failed check: npm test — Ting 0.7.37 from the update feed isn't announced on the site (site.test.mjs:1021)
Rollback: the rollback to c1140cd91458849dae6ec8b9900eca1d80b6f529 failed too
Failing line: AssertionError [ERR_ASSERTION]: The expression evaluated to a falsy value:

The main work of the deploy may have passed: look for the cause where this line failed (when that is another Repository of the Project, see the `Needs: repository` rule below).

Find the cause in the Repository and fix it, so the next deploy passes. Do not deploy yourself: the next deploy goes after this Ticket lands.

When the cause is in another Repository of the Project, change nothing here. Write in `## Gaps` a line `Needs: repository <name>` and a line with a short why, for example `Needs: repository kit` and `the deploy reads kit's old config`. CM then makes a Ticket in that Repository, and this Ticket waits for it.

When the failing line comes from the deploy command itself (a shell syntax error in the command, or a command or file in it that does not exist), the cause is CM's deploy setting, not the Repository. Change nothing in the Repository and write in `## Gaps` a line `Cause in: deploy command` with a short why. Never add a script or file to make the command pass.

When the cause is outside every Repository of the Project (a server, an account, a service), change nothing here and write in `## Gaps` a line `Cause in: <place>` with a short why. A Run that ends with no change and no `Needs: repository` line does not count as a fix: the Ticket goes to Parking and the next deploy still waits.

Criteria:
1. The next deploy of landing passes the step where it failed: npm test — Ting 0.7.37 from the update feed isn't announced on the site (site.test.mjs:1021).
2. The cause is fixed in the Repository, or `## Gaps` names it with a `Needs: repository` or `Cause in:` line.

End of the deploy log:

```text
✔ refuses no sparkle:version: the build fails and the old feed is gone (65.295907ms)
✔ refuses a foreign enclosure: the build fails and the old feed is gone (65.077208ms)
✔ refuses an empty enclosure url: the build fails and the old feed is gone (63.51442ms)
✔ refuses an enclosure of another repository: the build fails and the old feed is gone (63.996333ms)
✔ one bad feed fails the build even when another is good (92.127332ms)
✔ Splash Finish documents both install methods, updater ownership and removal in every locale (9.966517ms)
✔ Splash Finish feed serves signed versioned GitHub archives (0.793857ms)
✔ Ting shows how to set a second leader in every locale (3.140913ms)
✔ Ting documents Homebrew installation, updates and safe removal in every locale (1.054806ms)
✔ every page has correct language, metadata, one h1, and working local links/assets/anchors (57.705811ms)
✔ language alternatives preserve page identity and canonical language (4.015651ms)
✔ only verified public apps appear in each language; private apps leave no routes (1.038234ms)
✔ all products have their own translated content, structured data, and store URLs (2.205691ms)
✔ Splash Finish release and upgrade instructions are available in every locale (0.670426ms)
✔ Splash Finish 0.4.0 announces answering Claude Code, Codex and MCP questions in the card in every locale (0.829644ms)
✔ Splash Finish 0.3.18 announces Oh My Pi (OMP) and Agterm session links in every locale (0.552004ms)
✔ Splash Finish 0.3.17, Ting 0.7.19, lowkey 0.1.3 and HAScS 0.3.4 announce BobukKit 0.5.0 updates in every locale (1.514367ms)
✔ Splash Finish 0.3.16 announces Antigravity, Copilot CLI, Codex async questions and Snooze in every locale (0.533239ms)
✔ Ting 0.7.18 documents fuzzy search, Clipbawd image previews and ⌘, Settings in every locale (0.906328ms)
✔ Splash Finish 0.3.15 announces the snooze fix in every locale (0.546534ms)
✔ Splash Finish 0.3.14 announces the BobukKit window in every locale (0.471252ms)
✔ HAScS 0.3.3 announces shared localized hints in every locale (0.457367ms)
✔ lowkey 0.1.6 announces js and list-frames in every locale (0.943487ms)
✔ lowkey 0.1.5 announces navigate and read in every locale (0.948416ms)
✔ lowkey 0.1.4 announces the Save as PDF button and the Q glyph in every locale (0.691766ms)
✔ lowkey has lowercase branding and complete public release facts in every locale (0.979084ms)
✔ Ting 0.7.16 documents native lowkey PDF steps in every locale (0.580107ms)
✔ lowkey guide documents PDF export in every locale (0.317124ms)
✔ Splash Finish 0.3.12 documents Rex setup in every locale (0.586359ms)
✔ UI copy is translated, not just the language selector (0.756026ms)
✔ Ting documents release 0.3.1 panel spacing and local launcha data in every locale (2.067382ms)
✔ Ting documents release 0.4.0 micro-apps and their security model in every locale (1.992683ms)
✔ Ting 0.7.36 announces Add Reminder in every locale (0.87578ms)
✔ Ting 0.7.35 announces Quicklinks in every locale (1.23852ms)
✔ Ting 0.7.31 announces meeting servers and redrawn output in every locale (0.583593ms)
✔ Ting 0.7.30 announces Emojja and the Micro-app Gallery in every locale (0.618028ms)
✔ Ting 0.7.29 explains that a broken config.json is never overwritten in every locale (0.666829ms)
✔ Ting 0.7.28 and Splash Finish 0.3.19 explain brew trust for Homebrew updates in every locale (1.006926ms)
✔ Ting documents release 0.7.27 extended key capture in every locale (1.273205ms)
✔ Ting documents release 0.7.26 My Schedule and Calendar access in every locale (1.063743ms)
✔ Ting documents release 0.7.25 window hotkey crash fix in every locale (0.700703ms)
✔ Ting documents release 0.7.24 window management, its permission and files beside apps in every locale (1.517141ms)
✔ Ting documents release 0.7.0 calculator and the bobuk.io feed in every locale (1.143471ms)
✔ Ting update feed is served at apps/ting/appcast.xml and points to signed GitHub archives (0.272962ms)
✔ Ting documents release 0.6.1 Accessibility window in every locale (0.793336ms)
✔ Ting documents release 0.6.0 context, keys and paste in every locale (1.406374ms)
✔ Ting documents release 0.5.1 performance and aligned keycaps in every locale (2.010947ms)
✔ Ting documents release 0.5.0 steps, libraries and ting-micro in every locale (1.427394ms)
✔ Ting has a micro-app guide in every locale that recommends coding agents (1.62792ms)
✔ Ting has localized launcher copy and screenshots without HAScS claims (0.929572ms)
✔ every public app shows a screenshot carousel on the homepage and its own page (2.392942ms)
✔ the homepage lists apps in catalog priority order and shows flagship mini-screencasts above them (0.743763ms)
✔ no scaffold placeholders reach the built site (4.010021ms)
✔ Ting 0.7.3 announces the launcher menu gear in every locale (0.659515ms)
✔ Ting 0.7.11 documents the selecta delay in every locale (0.490929ms)
✔ Ting 0.7.10 documents reopening 1Password in every locale (0.693239ms)
✔ Ting 0.7.9 documents lowkey actions and preview in every locale (0.595806ms)
✔ Ting 0.7.8 documents lowkey integration, privacy and Purr in every locale (1.099209ms)
✔ Ting 0.7.7 documents empty new bindings and explicit saving in every locale (0.747951ms)
✔ Ting 0.7.17 documents searchable settings and opt-in clipboard retention in every locale (0.494345ms)
✔ Ting 0.7.6 documents Clipbawd and negative history indices in every locale (0.802453ms)
✔ Ting 0.7.5 announces shortcuts and other new features in all locales (0.526997ms)
✔ Ting 0.7.4 documents interactive steps and sound in every locale (0.965769ms)
✔ Ting 0.7.4 announces Homebrew updates in every locale (0.638846ms)
✔ Ukrainian home page closing text says "розберемося" (0.184395ms)
✔ Reviewed site copy uses the agreed wording in every locale (5.7715ms)
✔ Ukrainian pages use the agreed terms (3.225441ms)
✖ Ting announces the version in its update feed in every locale (3.799175ms)
✔ Ting 0.7.14 documents Finder and Safari search in every locale (1.431231ms)
✔ every app window uses its catalog accent and the top priority app gets the wide window (0.578443ms)
✔ the latest releases come from the GitHub snapshot, newest first (0.682358ms)
✔ the homepage does not state how many apps there are in its copy (0.723224ms)
✔ app pages show the four newest updates and keep the rest under All updates (1.566414ms)
✔ without gh the sync reads the public API anonymously and writes the snapshot (112.762741ms)
✔ a private repository in the list fails the sync and keeps the snapshot (73.273259ms)
✔ a failed repository list fails the sync and keeps the snapshot (67.061835ms)
✔ Ting 0.7.32 announces the My Schedule hotkey, window commands and the linked config in every locale (6.415786ms)
✔ Ting 0.7.33 announces the two-thirds window commands and Calendar capture in every locale (7.942777ms)
✔ Ting 0.7.34 announces resizing My Schedule in every locale (8.016174ms)
ℹ tests 92
ℹ suites 0
ℹ pass 91
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 820.42269

✖ failing tests:

test at scripts/site.test.mjs:1021:1
✖ Ting announces the version in its update feed in every locale (3.799175ms)
  AssertionError [ERR_ASSERTION]: The expression evaluated to a falsy value:
  
    assert.ok(page.includes(`>Ting ${version}<`) || page.includes(`>Ting ${version}:`))
  
      at TestContext.<anonymous> (file:///home/bobuk/cm/eed9eca0/deploy/r6/scripts/site.test.mjs:1028:14)
      at async Test.run (node:internal/test_runner/test:1409:7)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: true,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: '==',
    diff: 'simple'
  }
[cm] exit code 1
[cm] the deploy agent: rollback
```