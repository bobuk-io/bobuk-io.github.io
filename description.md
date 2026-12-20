Термин «ведущая клавиша» в руководстве о сохранённых панелях

The kept-panels restore bullet in the Ting Micro-apps guides uses the wrong term for the leader key. docs/updating.md:20 requires ru «ведущая клавиша» and uk «початкова клавіша»; the rest of the site follows it.

Places:
- src/data/guides/ting.ts:461 (ru): «...горячую клавишу launcha, двойное нажатие лидера или Open launcha...»
- src/data/guides/ting.ts:636 (uk): «...гарячу клавішу launcha, подвійне натискання лідера чи Open launcha...»

Criteria:
1. Replace «лидера» with «ведущей клавиши» and «лідера» with «початкової клавіші». Rephrase the sentence so it reads naturally with three routes: the same micro-app hotkey, the launcha hotkey or a double press of the leader key, and the Open launcha menu item. For example, ru: «...либо вызовите launcha: его горячей клавишей, двойным нажатием ведущей клавиши или пунктом Open launcha...». Do the same in uk. Keep the English text as it is unless it needs the same fix.
2. Keep the `restore` and `noRestart` prefixes that scripts/site.test.mjs checks (around lines 556-584) matching the new text. Update them only if the matched text changes.
3. Guard: in scripts/site.test.mjs, add an assertion that the built ru and uk pages apps/ting/micro-apps contain no «лидер» or «лідер» (any case), and that the kept-panels section contains «ведущ» (ru) and «початков» (uk).
4. Check the rendered /ru/apps/ting/micro-apps/ and /uk/apps/ting/micro-apps/ locally. No deploy.

Narrow test: npm run build && npm test

A Finding of the review after main of keeppanels#02.

Severity: medium
Place: src/data/guides/ting.ts:461

In the Russian (src/data/guides/ting.ts:461) and Ukrainian (src/data/guides/ting.ts:636) kept-panels guides, the restore bullet says «двойное нажатие лидера» and «подвійне натискання лідера». This breaks the explicit terminology rule in docs/updating.md (ru «ведущая клавиша», uk «початкова клавіша») that every other Ting page on the site follows, and reads awkwardly with «нажмите … двойное нажатие … или Open launcha» / «натисніть … подвійне натискання … чи Open launcha». Replace «лидера»/«лідера» with «ведущей клавиши»/«початкової клавіші» and smooth the phrasing so the action verb fits both shortcuts and the Open launcha menu item (updating scripts/site.test.mjs if the matched prefix changes).