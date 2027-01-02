import type { Guide } from '../types';
import type { Locale } from '../../i18n';
// Released examples target Ting 0.6.1; interactive steps were added in Ting 0.7.4.
// Facts come from FORMAT.md, CONFIGURING.md and the README of
// bobuk-io/ting; the YAML in the code blocks passes `ting-micro check`. Code is the same in every locale.

const format = 'https://github.com/bobuk-io/ting/blob/v0.7.16/docs/micro-apps/FORMAT.md';
const configuring = 'https://github.com/bobuk-io/ting/blob/v0.7.6/docs/CONFIGURING.md';

// The JavaScript section needs Ting 0.15.0. Its facts and its example come from JAVASCRIPT.md.
const javascript = 'https://github.com/bobuk-io/ting/blob/v0.15.0/docs/micro-apps/JAVASCRIPT.md';

const code = {
  script: `/*---
format: ting.app/1
name: Translate Clipboard
icon: globe
description: Translate the clipboard into German.
permissions: [clipboard.read, clipboard.write, lingva:translate]
---*/

async function run(ting) {
    const text = await ting.clipboard.read()
    await ting.clipboard.write(await ting.lingva.translate({ text, to: "de" }))
}`,
  scriptCheck: '/Applications/Ting.app/Contents/MacOS/ting-micro check translate-clipboard.js',
  lowkeyPDF: `format: ting.microapp/2
description: Save a demo page as PDF.
input: none
timeout: 60
steps:
  - lowkey: demo
    action: save-pdf
    file: ~/Desktop/demo-page.pdf
    timeout: 60`,
  lowkey: `format: ting.microapp/2
description: Show the state of a saved lowkey window.
input: none
steps:
  - lowkey: notes
    action: status
    as: json
output:
  to: [panel]
  as: code`,
  history: `format: ting.microapp/2
description: Show the preceding clipboard history entry
input: none
steps:
  - command: 'printf "%s" "$CLIP"'
    env:
      CLIP: \${clipboard[-2]}
output:
  to: [panel]`,
  interaction: `format: ting.microapp/2
description: Choose a question and write notes.
input: none
steps:
  - text: |
      What should change?
      What already works?
  - choose: Choose a question
    id: question
  - ask: Your notes
    placeholder: Enter details
    multiline: true
    required: false
  - text: |
      Question: \${steps.question}
      Notes: \${input}
output:
  to: [panel]`,
  request: `Write a new Ting micro-app: Leader t a should translate the
clipboard into German and copy the translation.`,
  prompt: `Change my Ting setup. Read /Applications/Ting.app/Contents/Resources/CONFIGURING.md
and follow it; for micro-apps it points to FORMAT.md. Check every file with
ting-micro before you finish. Never put API keys into files and never touch
~/Library/Application Support/Ting/.

My task:`,
  first: `format: ting.microapp/2
id: sort-lines
name: Sort lines
description: Sort the clipboard lines and drop duplicates.

input: clipboard
command: LC_ALL=en_US.UTF-8 sort -u
output:
  to: [clipboard, panel]
  as: text`,
  params: `params:
  - name: domain              # read as \${params.domain} or $TING_DOMAIN
    type: text
    required: true
    prompt: Domain
  - name: record
    type: choice
    required: false
    default: A
    choices: [A, AAAA, MX, TXT]

input: none
command: dig +noall +answer "$TING_DOMAIN" "$TING_RECORD"`,
  steps: `format: ting.microapp/2
name: Wikipedia summary
description: Show the Wikipedia summary of the clipboard word or title.

input: clipboard
steps:
  - url: https://en.wikipedia.org/api/rest_v1/page/summary/\${input|trim|url}
    id: page
  - json: extract
    id: extract
  - json: content_urls.desktop.page
    stdin: \${steps.page}
  - text: |
      \${steps.extract}

      \${input}
output:
  to: [panel]
  as: markdown`,
  ai: `steps:
  - ai: \${input}
    provider: anthropic
    model: claude-haiku-5-5
    key: \${keychain.anthropic}
    system: Answer in one short paragraph.`,
  python: `steps:
  - python: |
      import json, sys
      data = json.load(sys.stdin)
      print(json.dumps(data, indent=2, sort_keys=True, ensure_ascii=False))`,
  library: `# ~/.config/ting/micro/libs/translate.yaml
format: ting.microlib/1
description: Translate the input text with OpenAI.
params:
  - name: language
    type: text
    required: false
    default: English
input: clipboard
steps:
  - ai: \${input}
    id: translate
    provider: openai
    model: gpt-4.1-mini
    system: Translate the text into \${params.language}. Answer with the translation only.
output:
  to: [clipboard, panel]
  as: text`,
  inherit: `# ~/.config/ting/micro/translate-german.yaml
format: ting.microapp/2
inherit: translate
id: translate-german
name: Translate to German
description: Translate the clipboard text into German.
steps:
  - id: translate
    params:
      language: German`,
  call: `steps:
  - call: translate
    params:
      language: \${params.language}`,
  context: `format: ting.microapp/2
name: Sort selected lines
description: Sort the lines of the selected text and put them in place of the selection.
tools: [sort]

context: [selection]
input: none
steps:
  - command: LC_ALL=en_US.UTF-8 sort
    stdin: \${context.selection.text}
output:
  to: [app]`,
  keys: `input: clipboard
steps:
  - keys: cmd+t
  - paste: \${input|trim}
  - keys: return`,
  keychain: `security add-generic-password -s anthropic -a "$USER" -w`,
  cli: `MICRO=/Applications/Ting.app/Contents/MacOS/ting-micro
"$MICRO" check sort-lines.yaml
printf 'b\\na\\nb\\n' | "$MICRO" run sort-lines.yaml
"$MICRO" run dns-lookup.yaml --param domain=example.com --verbose
"$MICRO" run sort-selection.yaml --context "selection.text=$(printf 'b\\na')"
"$MICRO" check-config`,
  binding: `{ "key": "t", "label": "Translate", "items": [
  { "key": "a", "label": "Translate to German", "micro": "translate-german" }
]}`,
};

const guides: Record<Locale, Guide> = {
  en: {
    slug: 'micro-apps', nav: 'Micro-apps', eyebrow: 'Micro-apps', title: 'Micro-apps: your own tools behind a key',
    intro: 'A micro-app is a small YAML file that Ting runs from a key: it reads the clipboard or what you were working on, asks for a few values, runs shell or Python code, HTTP requests or an AI model, and shows, copies or pastes the result. The easiest way to get one is to ask a coding agent to write it for you.',
    sections: [
      { id: 'agent', title: 'Ask a coding agent (recommended)', blocks: [
        'You do not have to learn the format. A coding agent such as Claude Code, Codex or pi reads the format guide shipped inside Ting.app, writes the file, checks it with `ting-micro` and puts it in place. It can also add the key binding to your `config.json`.',
        { steps: [
          'In the Ting menu-bar menu, choose Copy Agent Prompt (also in Settings › Advanced). It copies a ready text with the paths of your Mac.',
          'Start your agent in a terminal and paste the text.',
          'After the last line, “My task:”, write what you want in plain words: which key, what goes in, what should happen and where the result goes.',
          'Let the agent work. It writes the file in a temporary folder, checks it until `ting-micro check` reports `ok`, moves it into `~/.config/ting/micro/`, and checks `config.json` with `ting-micro check-config`.',
          'Press the key. Ting shows the full file once; Command-Return approves it, Esc refuses.',
        ] },
        'A request can be as short as this:',
        { code: code.request },
        'Without Copy Agent Prompt, start the agent with this text and add your task:',
        { code: code.prompt },
        'Tips for good results:',
        { list: [
          'Name the key sequence, for example “Leader t a”. The agent asks before it replaces a binding you already have.',
          'Say where the result goes: copied to the clipboard, shown in the panel, or both.',
          'Never paste an API key into the chat. Keep keys in your shell environment or the keychain (see “Keys and secrets”) and tell the agent their names.',
          'Ask it to reuse a library when you want a family of similar tools, such as one translate key per language.',
          'The agent should ask you before it tries a micro-app that calls a paid API or changes files.',
        ] },
        `The full guides the agent follows are CONFIGURING.md (${configuring}) and FORMAT.md (${format}).`,
      ] },
      { id: 'first', title: 'Your first micro-app by hand', blocks: [
        'Save this as `~/.config/ting/micro/sort-lines.yaml`. Ting loads the folder at once; there is nothing to restart.',
        { code: code.first },
        { steps: [
          'Open Settings › Bindings, choose + › Micro-app and pick Sort lines, or start it by name from launcha.',
          'Copy a few lines and press the key. The first time, approve the file with Command-Return.',
          'The sorted lines are on the clipboard and in the panel.',
        ] },
        'If the file has a mistake, Ting does not use it: the menu-bar menu warns, Settings › Advanced lists the problem with its line, and `~/.config/ting/micro-errors.log` holds it.',
      ] },
      { id: 'file', title: 'The file', blocks: [
        { table: [
          ['Key', 'Meaning'],
          ['`format`', 'Always `ting.microapp/2`.'],
          ['`id`, `name`', 'The id is kebab-case (`sort-lines`), by default the file name. The name is shown in menus.'],
          ['`description`', 'One line, required.'],
          ['`params`', 'Values Ting asks for before the run: `text` or `choice`. Required ones are always shown; optional ones need a `default` and sit behind Command-O.'],
          ['`input`', '`clipboard` (the text goes to the first step) or `none`.'],
          ['`context`', 'What Ting reads at the start: `app`, `finder`, `browser`, `selection`, `window` (see “What you were working on”).'],
          ['`command` or `steps`', 'One shell command, or a list of steps (below).'],
          ['`output`', '`to: [clipboard, panel]` (or `app`: pasted into the app you came from) and `as: markdown | console | text | code`. Without `output`, nothing is shown or copied.'],
          ['`timeout`', 'Seconds for the whole run: 60 by default, at most 300.'],
          ['`tools`', 'Programs the code needs on PATH, such as `[dig, jq]`.'],
          ['`hidden`, `remember`', '`hidden: true` keeps it out of launcha; `remember: false` does not offer the last values.'],
        ] },
        'Parameters reach shell and Python code as environment variables: `domain` becomes `$TING_DOMAIN`.',
        { code: code.params },
      ] },
      { id: 'steps', title: 'Steps', blocks: [
        'Instead of one `command`, a micro-app can run a list of `steps`. The output of each step is the input of the next one, like a shell pipe; the output of the last step is the result. A failing step stops the run and the panel shows which step failed and why.',
        { table: [
          ['Step', 'Does'],
          ['`command`', 'Shell code for `/bin/sh -c`: input on stdin, result on stdout.'],
          ['`python`', 'Python code for `python3` (standard library; needs the Xcode Command Line Tools).'],
          ['`url`', 'An HTTP request: `method`, `query`, `headers`, `body` (text or JSON) or `form`. The output is the response body.'],
          ['`ai`', 'A message to `openai` or `anthropic`, or any OpenAI-compatible server through `base_url` (Ollama, LM Studio, OpenRouter). The answer streams into the panel.'],
          ['`text`', 'Text with variables.'],
          ['`json`', 'A field of the input JSON, such as `items.0.name`. Since 0.14.0 `entries: true` turns an object into a list and `map` picks what each item becomes, for example for `choose`.'],
          ['`open`', 'Opens a URL or a file, optionally in a given `app`.'],
          ['`notify`', 'Shows a notification.'],
          ['`call`', 'Runs a library (see “Libraries”). Since 0.14.0 also `lingva:translate` and `lingva:languages`, with the languages, engine and key of Settings › Lingva, which must be on.'],
          ['`keys`', 'Presses keys in the app you came from, such as `cmd+t` or `[cmd+a, return]`.'],
          ['`paste`', 'Pastes text into that app and puts the clipboard back.'],
        ] },
        'Every step can have an `id` (later steps read its output as `${steps.ID}`), its own `stdin`, `timeout` and `params`. `stream: true` lets a `command` or `python` step read the output of the step before it while it comes.',
        'This micro-app asks Wikipedia for the clipboard word and shows the summary with its link:',
        { code: code.steps },
        'An AI step and a Python step:',
        { code: code.ai },
        { code: code.python },
      ] },
      { id: 'lowkey', title: 'Read a lowkey window’s status', blocks: [
        'Requires a Ting build whose bundled FORMAT.md lists the lowkey step, and lowkey with lowkeyctl in /Applications. Replace notes with your saved alias. This example reports window state without opening a page. To list controls in an already-open window, change status to inspect. Starting with Ting 0.7.16 and lowkey 0.1.2, the second example exports an open demo site to A4 PDF using print styles. It requires the saved origin, never overwrites an existing file, and does not load lazy content or expand virtualized lists.',
        { code: code.lowkey },
        { code: code.lowkeyPDF },
      ] },
      { id: 'interactive', title: 'Ting 0.7.4: choose and ask', blocks: [
        'Ting 0.7.4 adds these interactive steps. Use the FORMAT.md shipped with your installed Ting to check which steps it supports.',
        '`choose` shows a filterable list from the previous step: one nonempty line per option, or a JSON array of strings or objects with title, optional subtitle and string value. It passes the chosen value to the next step. Up/Down selects, Return confirms; even one option needs confirmation. An empty list stops the run.',
        '`ask` requests text at that point in the run. It accepts default (with variables), placeholder, multiline and required. The default is an empty, required, single-line field. Set default: ${input} explicitly to edit the previous output. Return continues; with multiline: true, Return adds a line and Command-Return continues.',
        'Both answers can be read later as ${steps.ID} when the step has an id. Esc cancels the whole run, answers are not remembered, and waiting pauses execution timeouts, including in libraries. These steps require the Ting panel: ting-micro check validates them, but ting-micro run rejects the file before any step runs.',
        { code: code.interaction },
      ] },
      { id: 'completion', title: 'Ting 0.9.1: when a run finishes', blocks: [
        'Starting with Ting 0.9.1, what shows after a successful run depends on the micro-app file, not on how long the run took:',
        { table: [
          ['File', 'At the end'],
          ['`output` to `clipboard`', 'A “Copied” toast, or “No output” when there is nothing to copy.'],
          ['`output` to `app` only', 'The pasted text and no toast, or “No output” when there is nothing to paste.'],
          ['`running_panel: toast`, no `output`', 'The spinner turns into a ✓.'],
          ['Default Running panel, no `output`', 'Nothing: the run ends silently.'],
          ['`output` to `panel`', 'The result panel, no toast.'],
        ] },
        'A banner notification comes only from a `notify` step. Long runs no longer get an automatic entry in Notification Center; to get one, make `notify` the last step.',
        'Settings › Micro-apps › Result panel and limits › Keep final toast on screen sets how long the ✓, “Copied” and “No output” stay. In the config file it is `microApps.keepToastsFor`: whole seconds from 0 to 30, default 3. The countdown starts at your next pointer movement, click or key press.',
        { list: [
          'At 0 (Off) none of these final toasts show. The spinner, warnings and errors still do.',
          'A copy you make by hand in a panel always shows an ordinary “Copied” toast, even at 0: Return in a result, or Command-Return on an option with `copy`.',
          'While the spinner of `running_panel: toast` is on screen, Ting’s other short notifications are held back. The ✓ holds nothing back: warnings and errors show next to it, and those already on screen stay when a run finishes.',
        ] },
        'A cancelled run confirms nothing, and a failed run opens the error panel. “Not pasted. The result is on the clipboard.” is a warning toast that stays 6 seconds after your next input.',
        'Ting 0.8.0 and 0.9.0 work differently: the confirmation depends on the length of the run, and this setting is not there yet.',
      ] },
      { id: 'keep-panels', title: 'Keep a panel after focus loss', blocks: [
        'Settings › Micro-apps › Result panel and limits › Keep panel after focus loss sets how long a micro-app panel stays alive after you click elsewhere. In the config file it is `microApps.keepPanelsFor`: whole seconds from 0 to 180, default 0; values outside the range are clamped. The stepper moves in 5-second steps and shows Off at 0.',
        'At 0 focus loss works as before: a form, question or result panel closes, and a running micro-app keeps running and brings its result to the front.',
        'Above 0 the Running, result, form and question panels hide instead, and Ting keeps that one flow in memory:',
        { list: [
          'The run goes on and keeps collecting its output. A question or the result arrives without showing a window or taking focus.',
          'The result, typed form values, a typed answer and the selected choice stay as they were.',
          'To return, press the same micro-app hotkey, or the launcha hotkey, the leader double tap or Open launcha: the kept panel shows again as it is now, without restarting the run or opening launcha.',
          'The countdown stops when the panel returns; the next focus loss starts a full new interval.',
          'The micro-app’s own `timeout` still stops the run; its panel then shows the partial output with the timeout note.',
          'When the time runs out, or another micro-app starts, the kept flow is dropped: its run stops and an open question is cancelled.',
        ] },
        'Esc, ⌘W and the close button close the panel without keeping it. An approval panel always closes on focus loss, and the run is not approved. A result that goes only to the clipboard or the app is delivered as before and ends the kept flow. Kept panels are never saved to disk.',
      ] },
      { id: 'clipboard-history', title: 'Ting 0.7.6: Clipbawd history', blocks: [
        'Use ${clipboard[-1]} for the newest entry, ${clipboard[-2]} for the preceding entry and ${clipboard[-3]} for the third newest. Only negative integers are accepted. Use the full ${clipboard[-1]} syntax, not $clipboard[-1].',
        'Starting with Ting 0.7.17, Settings has searchable sidebar navigation. Micro-app errors, the folder, Copy Agent Prompt and Accessibility move to Settings › Micro-apps; the menu command moves to Tools › Copy Agent Prompt. Clipbawd gains opt-in history between launches, with defaults of 100 entries, 50 MiB and 30 days. History snapshots can include videos; video entries fail explicitly in text templates, like images.',
        'An approved run takes a fixed snapshot after its parameter form; copying during the run does not change the indices. Text, links and colors give text; files give newline-separated paths. Images, missing entries, disabled history and headless ting-micro run fail explicitly. Indices count images too, without skipping them. Clipbawd exclusions still apply; the approval panel identifies history access.',
        'Use templates in step fields or env:, never interpolate history into shell or Python code. Quote the shell variable. Filters work too: ${clipboard[-1]|trim|url}.',
        { code: code.history },
      ] },
      { id: 'variables', title: 'Variables', blocks: [
        'Every value of a step, except shell and Python code, can hold variables:',
        { table: [
          ['Variable', 'Value'],
          ['`${input}`', 'The input of the step.'],
          ['`${params.NAME}`', 'A parameter.'],
          ['`${steps.ID}`', 'The output of an earlier step.'],
          ['`${NAME}`', 'A variable of your login shell, such as `${OPENAI_API_KEY}`.'],
          ['`${keychain.SERVICE}`', 'A password from your login keychain.'],
          ['`${context.SOURCE.FIELD}`', 'A value of the context, such as `${context.app.name}`.'],
        ] },
        'Filters after `|`: `url` (percent-encode), `json` (escape for a JSON string), `trim`, `base64`. For example `${input|trim|url}`.',
        'Ting never puts text into shell or Python code. The code reads the same values from the environment: `$TING_NAME` for parameters, `$TING_STEP_ID` for step outputs, `$TING_CONTEXT_SOURCE_FIELD` for the context, and the variables you set with `env:`. This keeps clipboard text from becoming a command.',
      ] },
      { id: 'context', title: 'What you were working on', blocks: [
        'Since Ting 0.6.0 a micro-app can read the moment it starts: list the sources in `context:`, and Ting reads only those, before the parameter panel. Steps read a value as `${context.SOURCE.FIELD}`, code as `$TING_CONTEXT_SOURCE_FIELD`.',
        { table: [
          ['Source', 'Values', 'Permission'],
          ['`app`', '`name`, `bundle`, `path`, `pid` of the active app', 'none'],
          ['`finder`', '`selection` (one path per line) and `folder` of the front Finder window, also when Finder is in the background', 'Automation for Finder'],
          ['`browser`', '`url`, `title` of the front tab and `name` of the browser: Safari, Chrome, Arc, Brave, Edge, Vivaldi or Chromium', 'Automation for the browser'],
          ['`selection`', '`text`: the selected text; where Accessibility gives none, Ting presses Command-C and puts the clipboard back', 'Accessibility'],
          ['`window`', '`title` and `document` of the front window', 'Accessibility'],
        ] },
        'A micro-app can also send input to the app you came from: `keys` presses keys, `paste` pastes text, and `output` with `to: [app]` pastes the result. This one sorts the selected lines in place:',
        { code: code.context },
        'And this one opens a new browser tab and searches there for the clipboard text:',
        { code: code.keys },
        'macOS asks once to let Ting control Finder or the browser; without that, the micro-app does not start and the panel says what to allow. Without Accessibility, Ting opens a window that shows how to turn it on: drag the Ting icon from it into System Settings › Privacy & Security › Accessibility. From macOS 27.3, add Ting in Privacy & Security › System & App Protection Override instead. Settings › Micro-apps shows whether Ting has Accessibility, not which apps it may reach.',
      ] },
      { id: 'chosen-apps', title: 'When Ting may reach only chosen apps', blocks: [
        'From macOS 27.3, Choose Apps in System Settings › Privacy & Security › System & App Protection Override can limit Ting to the apps you choose. A micro-app that uses `keys`, `paste`, `to: [app]`, `selection` or `window` then needs the app you start it from on that list:',
        { steps: [
          'Click ⓘ next to Ting and add the destination app, for example your editor.',
          'Choose At Any Time for it. With Ask First, macOS asks you first, and that first paste or key may be lost.',
          'Run the micro-app again from that app. Restart Ting if the change has no effect, and after you cut full access down to chosen apps while it runs.',
        ] },
        'Accessibility trust and global posting access are different things: macOS can trust Ting and still not let it send keys to every app. Since 0.16.1 Ting checks both, shows such access as Limited in Settings › Micro-apps and sends `keys`, `paste`, `to: [app]` and its Command-C directly to the app you came from. On macOS 27.3 only Command-V is confirmed to arrive this way, by @bakurin; other keys and Command-C are not confirmed yet.',
        'Ting cannot tell whether a key arrived and does not name a blocked app or warn you in advance, so a finished run does not confirm that the text was pasted. A paste that does nothing or a clipboard that did not change does not prove that access is denied either.',
      ] },
      { id: 'libraries', title: 'Libraries', blocks: [
        'Steps that several micro-apps share live once in `~/.config/ting/micro/libs/NAME.yaml`, with `format: ting.microlib/1`. A library has no key and is not listed in launcha.',
        { code: code.library },
        'Inherit a library to make a variant that differs only in values. This file is the library with German fixed, so it asks nothing:',
        { code: code.inherit },
        'Or run a library as one step with `call` and pass its parameters:',
        { code: code.call },
        'A micro-app is approved together with its libraries. When you change a library, Ting asks you again for every micro-app that uses it.',
      ] },
      { id: 'secrets', title: 'Keys and secrets', blocks: [
        'Never write an API key into a micro-app file. Ting runs steps with the environment of your login shell, so a key exported in your shell profile works as `${OPENAI_API_KEY}` or `${ANTHROPIC_API_KEY}`; the `ai` step uses those two by default. Or keep the key in the keychain:',
        { code: code.keychain },
        'and read it as `${keychain.anthropic}`. Do not type secrets into parameters that Ting remembers: remembered values are stored as plain text.',
      ] },
      { id: 'terminal', title: 'Check and run in the terminal', blocks: [
        '`ting-micro` inside Ting.app checks and runs micro-apps without the panels. `run` reads the input from stdin and prints the result; it never touches the clipboard, your config or the approvals. `open` and `notify` steps run only with `--allow-effects`. It reads no context: give values with `--context app.name=Safari`. `keys` and `paste` steps never send anything there. Since 0.14.0 `calls` lists what a `call` step can use, and `calls NAME` describes one; `run` refuses the Lingva calls.',
        { code: code.cli },
        '`check-config` checks `config.json`: JSON errors, keys used twice, bad URLs and micro-app ids that do not load. A micro-app binding looks like this:',
        { code: code.binding },
      ] },
      { id: 'javascript', title: 'JavaScript micro-apps', blocks: [
        'This needs Ting 0.15.0 or newer. Ting 0.14.0 and older ignore `.js` files.',
        'A micro-app can also be one JavaScript file in `~/.config/ting/micro/`, next to the YAML files. Use it for loops, conditions and error handling. For a command, an HTTP request or a short pipeline stay with YAML: a script cannot start programs or reach the network. This is `translate-clipboard.js`; the file name is the ID and must be kebab-case:',
        { code: code.script },
        'The lines between `/*---` and `---*/` are YAML, and Ting reads them without running the file. `format`, `name`, `description` and `permissions` are required; write `permissions: []` when the script needs none. Ting then calls the function `run`. There is no `import`, `fetch` or timer.',
        'Permissions and services belong to Ting. The script only asks, and Ting does the work after it checks the call against the permissions of the approved file. A call without its permission fails. Questions (`ting.ask`, `ting.choose`) and the result (`ting.show`) need no permission.',
        { table: [
          ['Permission', 'What Ting does for the script'],
          ['`clipboard.read`', 'Reads the text of the clipboard.'],
          ['`clipboard.write`', 'Replaces the clipboard.'],
          ['`notify`', 'Shows a notification.'],
          ['`lingva:translate`', 'Translates text with the engine of Settings › Lingva, which must be on.'],
          ['`lingva:languages`', 'Lists the languages of Lingva.'],
        ] },
        { list: [
          'Approval covers the whole file. Ting shows it with its permissions before the first run, and again after any change of the file. A script that translates is approved for the current translation engine: another engine asks again.',
          'When a `.yaml` file has the same ID, Ting uses the YAML file and ignores the script, also while the YAML file has errors. Settings › Micro-apps names the ignored script.',
        ] },
        'Each run gets a separate helper process, `ting-micro`, with its own JavaScript engine. It ends with the run, also when you press Esc or Ting quits. Its limits:',
        { table: [
          ['Limit', 'Value'],
          ['CPU time', '5 seconds in all for the process. Waiting for Ting takes none.'],
          ['JavaScript heap', '64 MiB for values and code. The process itself needs some more.'],
          ['Stack', '1 MiB'],
          ['`timeout`', 'An independent timeout for the whole run, 60 seconds by default. The time while a question is open does not count.'],
        ] },
        'The helper is not a sandbox. It runs with your user permissions, so a flaw in the JavaScript engine could give hostile code the rights of your account. Approve only scripts you trust.',
        'Check a script in the terminal:',
        { code: code.scriptCheck },
        '`check` reads the metadata and the JavaScript syntax and runs nothing, so it does not find a wrong name or a missing permission. `ting-micro run` refuses scripts: they run only in Ting. A widget cannot use a script, and libraries stay YAML.',
        `All calls and limits are in JAVASCRIPT.md (${javascript}).`,
      ] },
      { id: 'safety', title: 'Safety', blocks: [
        'A micro-app runs as you, with your full rights and no sandbox: it can read and change your files, use the network and start programs. That is why Ting runs a file only after you approve its exact text, and asks again after any change of the file or of a library it uses. Approve only what you understand, and keep `~/.config/ting/` writable only by your account. A micro-app that presses keys or pastes can do in the app in front what you can do with the keyboard: approve it as carefully as code.',
      ] },
      { id: 'my-schedule', title: 'Built into Ting: My Schedule', blocks: [
        'My Schedule is a calendar panel built into Ting, not a micro-app: there is no file to write and nothing to install from the gallery. Open it from launcha, Ting’s menu, a selecta binding or its hotkey. This section is about 0.18.0; for 0.10.0, 0.11.0 and 0.12.0 see the Ting support page.',
        { table: [
          ['View', 'Key', 'Shows'],
          ['Schedule', '`S`', 'A list of days without an end, with the free time between events in green. The first view.'],
          ['Day', '`D`', 'An hour grid of one to five days that scrolls through the whole day; `+` and `−` change the number.'],
          ['Week', '`W`', 'Seven day columns over the same hours, with at most two rows of all-day events above.'],
          ['Month', '`M`', 'A calendar grid with events in the days.'],
          ['Year', '`Y`', 'All 12 months, without marks on days with events.'],
        ] },
        { list: [
          'Changing the view keeps the date. `T` goes to today, `⌘←` and `⌘→` go back and forward by the view’s period (four weeks in Month, a year in Year), and `⌘R` refreshes. These keys and `H` replace the Back, Today, Forward, Titles and Refresh buttons.',
          'Day and Week open with 9:00 to midnight and scroll through all 24 hours, and an hour keeps its height and place from week to week. In 0.12.0 they did not scroll: they showed 9:00 to 18:00, stretched to fit the events. Settings › My Schedule › Day and Week sets other hours, and `T` brings them back.',
          'A mark such as ↑\u00a02 or ↓\u00a01 at the top or bottom edge of a day counts its events wholly out of view there, also those behind the all-day events. A click scrolls to the nearest one and opens nothing.',
          'In Month and Year, `←` and `→` move the date by a day, `↑` and `↓` by a week, and a click picks a date. `Space` or `Return` shows the events of that date; `S`, `D` or `W` opens it in another view. In the list of that date, `⌘↑` and `⌘↓` go to the first and the last event.',
          '`Space` on an event shows its details: the place, your reply, the people invited and the notes. `Return` joins the meeting.',
          'A double-click opens the event in Calendar, as `⌘O` does. In 0.12.0 it opened the details. Settings › My Schedule › Double-click on an event can make it join the meeting instead.',
          'Drag the header to move the panel; a double-click on it brings the panel back to its own place. While the panel is open, a window hotkey from Settings › Windows moves it too, and Restore undoes that.',
          'Drag the line beside the right pane to make the pane wider or narrower; a double-click on the line brings its own width back. With no event selected, Day and Week list the selected day there.',
          'Press `H` in the panel to hide event titles: every event becomes a grey “Busy” with its time. Titles stay hidden, also after a restart, until you press `H` again. A crossed-out eye beside the title of every view says so, in a place always kept for it, so nothing moves. In 0.12.0 it was the line “Titles hidden · H to show”.',
          'While titles are hidden, `Return` still joins the selected meeting, but `⌘O` and a double-click set to Calendar do nothing, since Calendar would show the event. Messages are toasts, and the message names neither the event nor the meeting service.',
          'Hiding works only inside My Schedule: it hides nothing in selecta, Calendar or meeting apps, and Ting does not detect screen sharing.',
          'Your own status shows as Accepted, Tentative, Not answered or Declined when Calendar reports it.',
          'Travel time is not available: macOS gives apps no public way to read it, and Ting does not guess it.',
        ] },
        'The panel is read-only: Ting never creates, edits or deletes events, and it stores no event contents.',
      ] },
    ],
  },
  ru: {
    slug: 'micro-apps', nav: 'Микро-приложения', eyebrow: 'Микро-приложения', title: 'Микро-приложения: свои инструменты на клавише',
    intro: 'Микро-приложение — небольшой YAML-файл, который Ting запускает по клавише. Он читает буфер обмена или то, с чем вы работали, спрашивает несколько значений, выполняет код оболочки или Python, HTTP-запросы или обращается к модели ИИ и показывает, копирует или вставляет результат. Проще всего получить такой файл — попросить агента для программирования написать его.',
    sections: [
      { id: 'agent', title: 'Попросите агента (рекомендуем)', blocks: [
        'Изучать формат не обязательно. Агент, например Claude Code, Codex или pi, читает руководство по формату внутри Ting.app, пишет файл, проверяет его через `ting-micro` и кладёт на место. Он также может добавить привязку клавиши в ваш `config.json`.',
        { steps: [
          'В меню Ting в строке меню выберите Copy Agent Prompt (эта кнопка есть и в Settings › Advanced). Ting скопирует готовый текст с путями вашего Mac.',
          'Запустите агента в терминале и вставьте текст.',
          'После последней строки «My task:» напишите задачу обычными словами: какая клавиша, что подаётся на вход, что должно произойти и куда деть результат.',
          'Дождитесь, пока агент закончит. Он пишет файл во временной папке, проверяет его, пока `ting-micro check` не ответит `ok`, переносит в `~/.config/ting/micro/` и проверяет `config.json` командой `ting-micro check-config`.',
          'Нажмите клавишу. Ting один раз покажет весь файл: Command-Return одобряет, Esc отказывает.',
        ] },
        'Запрос может быть совсем коротким:',
        { code: code.request },
        'Без Copy Agent Prompt запустите агента с этим текстом и допишите задачу:',
        { code: code.prompt },
        'Как получить хороший результат:',
        { list: [
          'Назовите последовательность клавиш, например «Leader t a». Если она уже занята, агент спросит перед заменой.',
          'Скажите, куда деть результат: скопировать в буфер обмена, показать в панели или и то и другое.',
          'Никогда не вставляйте API-ключ в чат. Храните ключи в окружении оболочки или в связке ключей (см. «Ключи и секреты») и назовите агенту их имена.',
          'Если нужно семейство похожих инструментов, например перевод на разные языки, попросите использовать библиотеку.',
          'Агент должен спросить вас, прежде чем запускать микро-приложение, которое обращается к платному API или меняет файлы.',
        ] },
        `Полные руководства, по которым работает агент: CONFIGURING.md (${configuring}) и FORMAT.md (${format}). Они на английском.`,
      ] },
      { id: 'first', title: 'Первое микро-приложение вручную', blocks: [
        'Сохраните этот текст в `~/.config/ting/micro/sort-lines.yaml`. Ting сразу загружает папку, ничего перезапускать не нужно.',
        { code: code.first },
        { steps: [
          'Откройте Settings › Bindings, выберите + › Micro-app и укажите Sort lines. Или запустите его по имени из launcha.',
          'Скопируйте несколько строк и нажмите клавишу. В первый раз одобрите файл клавишами Command-Return.',
          'Отсортированные строки окажутся в буфере обмена и в панели.',
        ] },
        'Файл с ошибкой Ting не использует: меню в строке меню предупреждает, Settings › Advanced показывает ошибку с номером строки, а `~/.config/ting/micro-errors.log` хранит её.',
      ] },
      { id: 'file', title: 'Файл', blocks: [
        { table: [
          ['Ключ', 'Значение'],
          ['`format`', 'Всегда `ting.microapp/2`.'],
          ['`id`, `name`', 'id пишется в kebab-case (`sort-lines`), по умолчанию это имя файла. name показывается в меню.'],
          ['`description`', 'Одна строка, обязательно.'],
          ['`params`', 'Значения, которые Ting спрашивает перед запуском: `text` или `choice`. Обязательные видны всегда; необязательным нужен `default`, они открываются по Command-O.'],
          ['`input`', '`clipboard` (текст идёт на вход первому шагу) или `none`.'],
          ['`context`', 'Что Ting читает при запуске: `app`, `finder`, `browser`, `selection`, `window` (см. «С чем вы работали»).'],
          ['`command` или `steps`', 'Одна команда оболочки или список шагов (ниже).'],
          ['`output`', '`to: [clipboard, panel]` (или `app`: вставить в приложение, из которого вы пришли) и `as: markdown | console | text | code`. Без `output` ничего не показывается и не копируется.'],
          ['`timeout`', 'Время всего запуска в секундах: по умолчанию 60, максимум 300.'],
          ['`tools`', 'Программы, которые нужны коду в PATH, например `[dig, jq]`.'],
          ['`hidden`, `remember`', '`hidden: true` скрывает из launcha; `remember: false` не предлагает прошлые значения.'],
        ] },
        'В код оболочки и Python параметры попадают как переменные окружения: `domain` становится `$TING_DOMAIN`.',
        { code: code.params },
      ] },
      { id: 'steps', title: 'Шаги', blocks: [
        'Вместо одной `command` микро-приложение может выполнять список `steps`. Вывод каждого шага идёт на вход следующему, как в конвейере оболочки; вывод последнего шага — результат. Если шаг завершился ошибкой, запуск останавливается, а панель показывает, какой шаг упал и почему.',
        { table: [
          ['Шаг', 'Что делает'],
          ['`command`', 'Код для `/bin/sh -c`: вход через stdin, результат в stdout.'],
          ['`python`', 'Код для `python3` (стандартная библиотека; нужны Xcode Command Line Tools).'],
          ['`url`', 'HTTP-запрос: `method`, `query`, `headers`, `body` (текст или JSON) или `form`. Вывод — тело ответа.'],
          ['`ai`', 'Сообщение для `openai` или `anthropic` или любого OpenAI-совместимого сервера через `base_url` (Ollama, LM Studio, OpenRouter). Ответ появляется в панели по мере поступления.'],
          ['`text`', 'Текст с переменными.'],
          ['`json`', 'Поле входного JSON, например `items.0.name`. С 0.14.0 `entries: true` превращает объект в список, а `map` выбирает, чем станет каждый элемент, например для `choose`.'],
          ['`open`', 'Открывает URL или файл, при желании в указанном приложении (`app`).'],
          ['`notify`', 'Показывает уведомление.'],
          ['`call`', 'Запускает библиотеку (см. «Библиотеки»). С 0.14.0 также `lingva:translate` и `lingva:languages` — с языками, сервисом перевода и ключом из Settings › Lingva; Lingva должна быть включена.'],
          ['`keys`', 'Нажимает клавиши в приложении, из которого вы пришли, например `cmd+t` или `[cmd+a, return]`.'],
          ['`paste`', 'Вставляет текст в это приложение и возвращает буфер обмена.'],
        ] },
        'У каждого шага может быть `id` (следующие шаги читают его вывод как `${steps.ID}`), свои `stdin`, `timeout` и `params`. С `stream: true` шаг `command` или `python` читает вывод предыдущего шага по мере поступления.',
        'Это микро-приложение ищет слово из буфера обмена в Википедии и показывает краткое описание со ссылкой:',
        { code: code.steps },
        'Шаг ИИ и шаг Python:',
        { code: code.ai },
        { code: code.python },
      ] },
      { id: 'lowkey', title: 'Проверить состояние окна lowkey', blocks: [
        'Нужна сборка Ting, в которой FORMAT.md описывает шаг lowkey, и приложение lowkey с утилитой lowkeyctl в /Applications. Замените notes своим алиасом. Пример покажет состояние окна, не открывая страницу. Чтобы получить список элементов уже открытой страницы, замените status на inspect. Начиная с Ting 0.7.16 и lowkey 0.1.2, второй пример сохраняет открытый демо-сайт в PDF формата A4 со стилями печати. Нужен сохранённый origin. Существующий файл не перезаписывается. Отложенный контент не загружается, виртуальные списки не раскрываются.',
        { code: code.lowkey },
        { code: code.lowkeyPDF },
      ] },
      { id: 'interactive', title: 'Ting 0.7.4: choose и ask', blocks: [
        'В Ting 0.7.4 появились эти интерактивные шаги. Доступные шаги проверяйте по FORMAT.md внутри установленного Ting.',
        '`choose` показывает список из предыдущего шага с фильтром: один вариант на непустую строку или JSON-массив строк либо объектов с title, необязательным subtitle и строковым value. Следующий шаг получает выбранное значение. Стрелки выбирают, Return подтверждает. Даже один вариант требует подтверждения; пустой список останавливает запуск.',
        '`ask` запрашивает текст в нужном месте сценария. Он принимает default (с переменными), placeholder, multiline и required. По умолчанию поле пустое, обязательное и однострочное. Для редактирования предыдущего вывода явно укажите default: ${input}. Return продолжает; при multiline: true он добавляет строку, а Command-Return продолжает.',
        'Если указан id, ответ доступен позже как ${steps.ID}. Esc отменяет весь запуск. Ответы не запоминаются; ожидание приостанавливает таймауты выполнения, в том числе внутри библиотек. Нужна панель Ting: ting-micro check проверяет такие файлы, но ting-micro run отклоняет их до выполнения первого шага.',
        { code: code.interaction },
      ] },
      { id: 'completion', title: 'Ting 0.9.1: когда запуск закончился', blocks: [
        'Начиная с Ting 0.9.1 то, что показывается после успешного запуска, зависит от файла микро-приложения, а не от длительности запуска:',
        { table: [
          ['Файл', 'В конце'],
          ['`output` в `clipboard`', 'Тост «Copied» или «No output», если копировать нечего.'],
          ['`output` только в `app`', 'Вставленный текст без тоста или «No output», если вставлять нечего.'],
          ['`running_panel: toast`, без `output`', 'Спиннер превращается в ✓.'],
          ['Обычная панель Running, без `output`', 'Ничего: запуск заканчивается молча.'],
          ['`output` в `panel`', 'Панель результата, без тоста.'],
        ] },
        'Баннер уведомления приходит только от шага `notify`. Долгие запуски больше не создают автоматическую запись в Центре уведомлений; если она нужна, сделайте `notify` последним шагом.',
        'Settings › Micro-apps › Result panel and limits › Keep final toast on screen задаёт, сколько держатся ✓, «Copied» и «No output». В файле настроек это `microApps.keepToastsFor`: целое число секунд от 0 до 30, по умолчанию 3. Отсчёт начинается со следующего движения указателя, щелчка или нажатия клавиши.',
        { list: [
          'При 0 (Off) эти финальные тосты не показываются. Спиннер, предупреждения и ошибки остаются.',
          'Копирование вручную в панели всегда показывает обычный тост «Copied», даже при 0: Return в результате или Command-Return на варианте с `copy`.',
          'Пока на экране спиннер `running_panel: toast`, другие короткие уведомления Ting придерживаются. ✓ ничего не придерживает: предупреждения и ошибки показываются рядом с ним, а те, что уже на экране, остаются после окончания запуска.',
        ] },
        'Отменённый запуск ничего не подтверждает, а запуск с ошибкой открывает панель ошибки. «Not pasted. The result is on the clipboard.» — тост-предупреждение, который держится 6 секунд после вашего следующего действия.',
        'Ting 0.8.0 и 0.9.0 работает иначе: подтверждение зависит от длительности запуска, а этой настройки ещё нет.',
      ] },
      { id: 'keep-panels', title: 'Панель после потери фокуса', blocks: [
        'Settings › Micro-apps › Result panel and limits › Keep panel after focus loss задаёт, сколько панель микро-приложения живёт после щелчка в другом месте. В файле настроек это `microApps.keepPanelsFor`: целое число секунд от 0 до 180, по умолчанию 0; значения вне диапазона приводятся к границе. Переключатель меняет значение шагами по 5 секунд и при 0 показывает Off.',
        'При 0 потеря фокуса работает как раньше: панель формы, вопроса или результата закрывается, а запущенное микро-приложение продолжает работу и выводит результат на передний план.',
        'Больше 0 — панели Running, результата, формы и вопроса вместо этого скрываются, и Ting держит в памяти этот один сценарий:',
        { list: [
          'Запуск продолжается и копит вывод. Вопрос или результат приходит, не показывая окно и не забирая фокус.',
          'Результат, введённые значения формы, набранный ответ и выбранный вариант сохраняются.',
          'Чтобы вернуться, нажмите ту же горячую клавишу микро-приложения либо вызовите launcha: его горячей клавишей, двойным нажатием ведущей клавиши или пунктом Open launcha. Сохранённая панель снова появится в текущем состоянии, без перезапуска и без открытия launcha.',
          'Когда панель возвращается, отсчёт останавливается; следующая потеря фокуса начинает полный новый интервал.',
          'Собственный `timeout` микро-приложения по-прежнему останавливает запуск; тогда панель показывает частичный вывод с пометкой о таймауте.',
          'Когда время вышло или запустилось другое микро-приложение, сохранённый сценарий сбрасывается: запуск останавливается, а открытый вопрос отменяется.',
        ] },
        'Esc, ⌘W и кнопка закрытия закрывают панель, не сохраняя её. Панель одобрения при потере фокуса всегда закрывается, и запуск не одобряется. Результат, который идёт только в буфер обмена или в приложение, доставляется как раньше и завершает сохранённый сценарий. Сохранённые панели никогда не записываются на диск.',
      ] },
      { id: 'clipboard-history', title: 'Ting 0.7.6: история Clipbawd', blocks: [
        'Используйте ${clipboard[-1]} для последней записи, ${clipboard[-2]} для предыдущей и ${clipboard[-3]} для третьей с конца. Допустимы только отрицательные целые числа. Нужна полная запись ${clipboard[-1]}, а не $clipboard[-1].',
        'Начиная с Ting 0.7.17 в Settings есть боковая навигация и поиск. Ошибки микро-приложений, папка, Copy Agent Prompt и универсальный доступ перенесены в Settings › Micro-apps; команда меню — в Tools › Copy Agent Prompt. Clipbawd может хранить историю между запусками по желанию: по умолчанию 100 записей, 50 MiB и 30 дней. Снимки истории могут содержать видео; текстовые шаблоны явно отклоняют такие записи, как и изображения.',
        'Одобренный запуск получает неизменный снимок после формы параметров; копирование во время выполнения не меняет индексы. Текст, ссылки и цвета возвращают текст, файлы — пути через перевод строки. Изображения, отсутствующие записи, выключенная история и консольный ting-micro run дают явную ошибку. Индексы учитывают и изображения, не пропуская их. Исключения Clipbawd действуют; панель одобрения сообщает о чтении истории.',
        'Используйте шаблоны в полях шагов или env:, не вставляйте историю в код shell или Python. Берите переменную shell в кавычки. Работают и фильтры: ${clipboard[-1]|trim|url}.',
        { code: code.history },
      ] },
      { id: 'variables', title: 'Переменные', blocks: [
        'Любое значение шага, кроме кода оболочки и Python, может содержать переменные:',
        { table: [
          ['Переменная', 'Значение'],
          ['`${input}`', 'Вход шага.'],
          ['`${params.NAME}`', 'Параметр.'],
          ['`${steps.ID}`', 'Вывод одного из предыдущих шагов.'],
          ['`${NAME}`', 'Переменная вашей оболочки входа, например `${OPENAI_API_KEY}`.'],
          ['`${keychain.SERVICE}`', 'Пароль из вашей связки ключей.'],
          ['`${context.SOURCE.FIELD}`', 'Значение контекста, например `${context.app.name}`.'],
        ] },
        'Фильтры после `|`: `url` (кодирование для URL), `json` (экранирование для строки JSON), `trim`, `base64`. Например, `${input|trim|url}`.',
        'Ting никогда не подставляет текст в код оболочки и Python. Код читает те же значения из окружения: `$TING_NAME` для параметров, `$TING_STEP_ID` для вывода шагов, `$TING_CONTEXT_SOURCE_FIELD` для контекста и переменные, заданные в `env:`. Так текст из буфера обмена не может стать командой.',
      ] },
      { id: 'context', title: 'С чем вы работали', blocks: [
        'С Ting 0.6.0 микро-приложение может узнать, что было на экране при запуске: перечислите источники в `context:`, и Ting прочитает только их, до панели параметров. Шаги читают значение как `${context.SOURCE.FIELD}`, код — как `$TING_CONTEXT_SOURCE_FIELD`.',
        { table: [
          ['Источник', 'Значения', 'Разрешение'],
          ['`app`', '`name`, `bundle`, `path`, `pid` активного приложения', 'не нужно'],
          ['`finder`', '`selection` (по пути на строку) и `folder` переднего окна Finder, даже если Finder в фоне', 'автоматизация для Finder'],
          ['`browser`', '`url`, `title` передней вкладки и `name` браузера: Safari, Chrome, Arc, Brave, Edge, Vivaldi или Chromium', 'автоматизация для браузера'],
          ['`selection`', '`text`: выделенный текст; если универсальный доступ его не отдаёт, Ting нажимает Command-C и возвращает буфер обмена', 'универсальный доступ'],
          ['`window`', '`title` и `document` переднего окна', 'универсальный доступ'],
        ] },
        'Микро-приложение может и отправлять ввод в приложение, из которого вы пришли: `keys` нажимает клавиши, `paste` вставляет текст, а `output` с `to: [app]` вставляет результат. Это микро-приложение сортирует выделенные строки на месте:',
        { code: code.context },
        'А это открывает новую вкладку браузера и ищет там текст из буфера обмена:',
        { code: code.keys },
        'macOS один раз спросит, можно ли Ting управлять Finder или браузером; без этого микро-приложение не запускается, а панель говорит, что нужно разрешить. Без универсального доступа Ting открывает окно, которое показывает, как его включить: перетащите иконку Ting из окна в список универсального доступа в настройках конфиденциальности и безопасности. С macOS 27.3 вместо этого добавьте Ting в Privacy & Security › System & App Protection Override. Settings › Micro-apps показывает, есть ли у Ting универсальный доступ, но не к каким приложениям он может обращаться.',
      ] },
      { id: 'chosen-apps', title: 'Если Ting доступны только выбранные приложения', blocks: [
        'С macOS 27.3 вариант Choose Apps в System Settings › Privacy & Security › System & App Protection Override (названия — как в английской macOS) ограничивает Ting выбранными приложениями. Тогда для микро-приложения с `keys`, `paste`, `to: [app]`, `selection` или `window` в этом списке должно быть приложение, из которого вы его запускаете:',
        { steps: [
          'Нажмите ⓘ рядом с Ting и добавьте приложение-получатель, например свой редактор.',
          'Выберите для него At Any Time. С Ask First macOS сначала спросит вас, и эта первая вставка или клавиша может пропасть.',
          'Запустите микро-приложение из этого приложения ещё раз. Перезапустите Ting, если изменение не подействовало или если вы сузили полный доступ до выбранных приложений, пока он работал.',
        ] },
        'Доверие универсального доступа и право отправлять клавиши глобально — разные вещи: macOS может доверять Ting и всё же не давать ему отправлять клавиши любому приложению. С версии 0.16.1 Ting проверяет и то и другое, показывает такой доступ как Limited в Settings › Micro-apps и отправляет `keys`, `paste`, `to: [app]` и свой Command-C прямо в приложение, из которого вы пришли. На macOS 27.3 подтверждено только, что так доходит Command-V, это измерения @bakurin; другие клавиши и Command-C пока не подтверждены.',
        'Ting не знает, дошла ли клавиша, и не называет заблокированное приложение и не предупреждает заранее, поэтому завершённый запуск не подтверждает, что текст вставлен. Если вставка ничего не сделала или буфер обмена не изменился, это тоже не доказывает, что доступ запрещён.',
      ] },
      { id: 'libraries', title: 'Библиотеки', blocks: [
        'Шаги, общие для нескольких микро-приложений, хранятся один раз в `~/.config/ting/micro/libs/NAME.yaml` с `format: ting.microlib/1`. У библиотеки нет клавиши, и в launcha её нет.',
        { code: code.library },
        'Чтобы сделать вариант, который отличается только значениями, унаследуйте библиотеку. Этот файл — та же библиотека с немецким языком, поэтому он ничего не спрашивает:',
        { code: code.inherit },
        'Или запустите библиотеку как один шаг через `call` и передайте ей параметры:',
        { code: code.call },
        'Микро-приложение одобряется вместе с его библиотеками. После изменения библиотеки Ting снова спросит про каждое микро-приложение, которое её использует.',
      ] },
      { id: 'secrets', title: 'Ключи и секреты', blocks: [
        'Никогда не пишите API-ключ в файл микро-приложения. Ting выполняет шаги с окружением вашей оболочки входа, поэтому ключ, экспортированный в профиле оболочки, доступен как `${OPENAI_API_KEY}` или `${ANTHROPIC_API_KEY}`; шаг `ai` по умолчанию берёт именно их. Или храните ключ в связке ключей:',
        { code: code.keychain },
        'и читайте его как `${keychain.anthropic}`. Не вводите секреты в параметры, которые Ting запоминает: запомненные значения хранятся обычным текстом.',
      ] },
      { id: 'terminal', title: 'Проверка и запуск в терминале', blocks: [
        '`ting-micro` внутри Ting.app проверяет и запускает микро-приложения без панелей. `run` читает вход из stdin и печатает результат; он не трогает буфер обмена, конфигурацию и одобрения. Шаги `open` и `notify` выполняются только с `--allow-effects`. Контекст он не читает: значения задаются через `--context app.name=Safari`. Шаги `keys` и `paste` там ничего не отправляют. С 0.14.0 `calls` перечисляет, что доступно шагу `call`, а `calls NAME` описывает один вызов; вызовы Lingva `run` отклоняет.',
        { code: code.cli },
        '`check-config` проверяет `config.json`: ошибки JSON, повторные клавиши, плохие URL и id микро-приложений, которые не загружаются. Привязка микро-приложения выглядит так:',
        { code: code.binding },
      ] },
      { id: 'javascript', title: 'Микро-приложения на JavaScript', blocks: [
        'Нужен Ting 0.15.0 или новее. Ting 0.14.0 и более ранние версии файлы `.js` игнорируют.',
        'Микро-приложением может быть и один файл JavaScript в `~/.config/ting/micro/`, рядом с файлами YAML. Он нужен для циклов, условий и обработки ошибок. Для команды, HTTP-запроса или короткой цепочки шагов оставайтесь с YAML: скрипт не может запускать программы и выходить в сеть. Вот `translate-clipboard.js`; имя файла — это ID, оно пишется в kebab-case:',
        { code: code.script },
        'Строки между `/*---` и `---*/` — это YAML, Ting читает их, не запуская файл. Обязательны `format`, `name`, `description` и `permissions`; если разрешения не нужны, напишите `permissions: []`. Затем Ting вызывает функцию `run`. `import`, `fetch` и таймеров нет.',
        'Разрешения и сервисы принадлежат Ting. Скрипт только просит, а Ting сверяет вызов с разрешениями одобренного файла и делает работу сам. Вызов без разрешения завершается ошибкой. Для вопросов (`ting.ask`, `ting.choose`) и результата (`ting.show`) разрешения не нужны.',
        { table: [
          ['Разрешение', 'Что Ting делает для скрипта'],
          ['`clipboard.read`', 'Читает текст из буфера обмена.'],
          ['`clipboard.write`', 'Заменяет содержимое буфера обмена.'],
          ['`notify`', 'Показывает уведомление.'],
          ['`lingva:translate`', 'Переводит текст через сервис из Settings › Lingva; Lingva должна быть включена.'],
          ['`lingva:languages`', 'Выдаёт список языков Lingva.'],
        ] },
        { list: [
          'Одобряется весь файл. Ting показывает его вместе с разрешениями перед первым запуском и снова — после любого изменения файла. Скрипт, который переводит, одобряется для текущего сервиса перевода: если выбрать другой, Ting спросит снова.',
          'Если у файла `.yaml` такой же ID, Ting берёт файл YAML и пропускает скрипт, даже когда в файле YAML есть ошибки. Пропущенный скрипт назван в Settings › Micro-apps.',
        ] },
        'Каждый запуск получает отдельный вспомогательный процесс `ting-micro` со своим движком JavaScript. Процесс завершается вместе с запуском, в том числе когда вы нажимаете Esc или закрываете Ting. Его пределы:',
        { table: [
          ['Предел', 'Значение'],
          ['Процессорное время', '5 секунд на весь процесс. Ожидание ответа Ting не считается.'],
          ['Куча JavaScript', '64 МиБ для значений и кода. Самому процессу нужно немного больше.'],
          ['Стек', '1 МиБ'],
          ['`timeout`', 'Независимый тайм-аут всего запуска, по умолчанию 60 секунд. Время, пока открыт вопрос, не считается.'],
        ] },
        'Вспомогательный процесс — не песочница. Он работает с правами вашей учётной записи, поэтому ошибка в движке JavaScript может дать враждебному коду все ваши права. Одобряйте только скрипты, которым доверяете.',
        'Проверьте скрипт в терминале:',
        { code: code.scriptCheck },
        '`check` читает метаданные и проверяет синтаксис JavaScript, но ничего не запускает, поэтому неверное имя или недостающее разрешение не найдёт. `ting-micro run` скрипты отклоняет: они работают только в Ting. Виджет использовать скрипт не может, а библиотеки остаются в YAML.',
        `Все вызовы и пределы описаны в JAVASCRIPT.md (${javascript}).`,
      ] },
      { id: 'safety', title: 'Безопасность', blocks: [
        'Микро-приложение работает от вашего имени, со всеми вашими правами и без песочницы: оно может читать и менять файлы, работать с сетью и запускать программы. Поэтому Ting запускает файл только после того, как вы одобрите именно этот текст, и спрашивает снова после любого изменения файла или его библиотеки. Одобряйте только то, что понимаете, и оставьте запись в `~/.config/ting/` только своей учётной записи. Микро-приложение, которое нажимает клавиши или вставляет текст, может сделать в переднем приложении всё, что вы делаете клавиатурой: одобряйте его так же внимательно, как код.',
      ] },
      { id: 'my-schedule', title: 'Встроено в Ting: My Schedule', blocks: [
        'My Schedule — панель календаря, встроенная в Ting, а не микро-приложение: файл писать не нужно, и устанавливать из галереи нечего. Откройте её из launcha, меню Ting, привязки selecta или своей горячей клавишей. Этот раздел — о версии 0.18.0; о версиях 0.10.0, 0.11.0 и 0.12.0 — на странице поддержки Ting.',
        { table: [
          ['Вид', 'Клавиша', 'Что показывает'],
          ['Schedule', '`S`', 'Бесконечный список дней и свободное время между событиями, зелёным. Открывается первым.'],
          ['Day', '`D`', 'Почасовая сетка на 1–5 дней с прокруткой на весь день; `+` и `−` меняют число дней.'],
          ['Week', '`W`', 'Семь колонок дней с теми же часами, события на весь день — сверху, не больше двух строк.'],
          ['Month', '`M`', 'Сетка месяца с событиями внутри дней.'],
          ['Year', '`Y`', 'Все 12 месяцев, без отметок на днях с событиями.'],
        ] },
        { list: [
          'При смене вида дата сохраняется. `T` переходит на сегодня, `⌘←` и `⌘→` листают назад и вперёд на период вида (четыре недели в Month, год в Year), `⌘R` обновляет. Эти клавиши и `H` заменяют кнопки Back, Today, Forward, Titles и Refresh.',
          'Day и Week открываются с 9:00 до полуночи и прокручиваются на все 24 часа, а высота и место каждого часа не меняются от недели к неделе. В 0.12.0 они не прокручивались: показывали время с 9:00 до 18:00 и растягивали его под события. Другие часы задаются в Settings › My Schedule › Day and Week, а `T` возвращает к ним.',
          'Отметка вроде ↑\u00a02 или ↓\u00a01 у верхнего или нижнего края дня показывает, сколько его событий там совсем не видно, в том числе за событиями на весь день. Щелчок прокручивает к ближайшему и ничего не открывает.',
          'В Month и Year `←` и `→` сдвигают дату на день, `↑` и `↓` — на неделю, щелчок выбирает дату. Пробел или `Return` показывают события этой даты; `S`, `D` или `W` открывают её в другом виде. В списке этой даты `⌘↑` и `⌘↓` переходят к первому и последнему событию.',
          'Пробел на событии показывает подробности: место, ваш ответ, приглашённых и заметки. `Return` подключает к встрече.',
          'Двойной щелчок открывает событие в Календаре, как и `⌘O`. В 0.12.0 он открывал подробности. В Settings › My Schedule › Double-click on an event вместо этого можно выбрать подключение к встрече.',
          'Панель можно перетащить за заголовок; двойной щелчок по нему возвращает её на обычное место. Пока панель открыта, её двигают и хоткеи окон из Settings › Windows, а Restore это отменяет.',
          'Потяните линию рядом с правой панелью, чтобы сделать панель шире или уже; двойной щелчок по линии возвращает обычную ширину. Если событие не выбрано, Day и Week показывают там список выбранного дня.',
          'Нажмите `H` в панели, чтобы скрыть названия событий: каждое станет серым блоком «Busy» со временем. Названия остаются скрытыми и после перезапуска, пока вы снова не нажмёте `H`. Об этом в каждом виде говорит перечёркнутый глаз рядом с заголовком; место для него занято всегда, поэтому ничего не сдвигается. В 0.12.0 это была строка «Titles hidden · H to show».',
          'При скрытых названиях `Return` по-прежнему подключает к выбранной встрече, а `⌘O` и двойной щелчок, настроенный на Календарь, ничего не делают: Календарь показал бы событие. Сообщения всплывают, и ни одно сообщение не называет ни событие, ни сервис встречи.',
          'Скрытие работает только внутри My Schedule: в selecta, Календаре и приложениях для встреч ничего не скрывается, а демонстрацию экрана Ting не распознаёт.',
          'Ваш статус показан как Accepted, Tentative, Not answered или Declined, если его сообщает Календарь.',
          'Время в пути недоступно: macOS не даёт приложениям открытого способа его прочитать, а Ting его не угадывает.',
        ] },
        'Панель только читает календарь: Ting никогда не создаёт, не меняет и не удаляет события и не хранит их содержимое.',
      ] },
    ],
  },
  uk: {
    slug: 'micro-apps', nav: 'Мікрозастосунки', eyebrow: 'Мікрозастосунки', title: 'Мікрозастосунки: власні інструменти на клавіші',
    intro: 'Мікрозастосунок — невеликий YAML-файл, який Ting запускає клавішею. Він читає буфер обміну або те, з чим ви працювали, запитує кілька значень, виконує код оболонки чи Python, HTTP-запити або звертається до моделі ШІ та показує, копіює чи вставляє результат. Найпростіше отримати такий файл — попросити агента для програмування написати його.',
    sections: [
      { id: 'agent', title: 'Попросіть агента (рекомендуємо)', blocks: [
        'Вивчати формат не обов’язково. Агент, наприклад Claude Code, Codex або pi, читає посібник із формату всередині Ting.app, пише файл, перевіряє його через `ting-micro` і кладе на місце. Він також може додати прив’язку клавіші у ваш `config.json`.',
        { steps: [
          'У меню Ting у рядку меню виберіть Copy Agent Prompt (ця кнопка є і в Settings › Advanced). Ting скопіює готовий текст зі шляхами вашого Mac.',
          'Запустіть агента в терміналі та вставте текст.',
          'Після останнього рядка «My task:» напишіть завдання звичайними словами: яка клавіша, що подається на вхід, що має статися й куди подіти результат.',
          'Дочекайтеся, поки агент закінчить. Він пише файл у тимчасовій папці, перевіряє його, доки `ting-micro check` не відповість `ok`, переносить у `~/.config/ting/micro/` і перевіряє `config.json` командою `ting-micro check-config`.',
          'Натисніть клавішу. Ting один раз покаже весь файл: Command-Return схвалює, Esc відмовляє.',
        ] },
        'Запит може бути зовсім коротким:',
        { code: code.request },
        'Без Copy Agent Prompt запустіть агента з цим текстом і допишіть завдання:',
        { code: code.prompt },
        'Як отримати добрий результат:',
        { list: [
          'Назвіть послідовність клавіш, наприклад «Leader t a». Якщо вона вже зайнята, агент запитає перед заміною.',
          'Скажіть, куди подіти результат: скопіювати в буфер обміну, показати в панелі чи і те, і те.',
          'Ніколи не вставляйте API-ключ у чат. Зберігайте ключі в середовищі оболонки або у зв’язці ключів (див. «Ключі та секрети») і назвіть агентові їхні імена.',
          'Якщо потрібна родина схожих інструментів, наприклад переклад різними мовами, попросіть використати бібліотеку.',
          'Агент має запитати вас, перш ніж запускати мікрозастосунок, який звертається до платного API або змінює файли.',
        ] },
        `Повні посібники, за якими працює агент: CONFIGURING.md (${configuring}) і FORMAT.md (${format}). Вони англійською.`,
      ] },
      { id: 'first', title: 'Перший мікрозастосунок вручну', blocks: [
        'Збережіть цей текст у `~/.config/ting/micro/sort-lines.yaml`. Ting одразу завантажує папку, нічого перезапускати не треба.',
        { code: code.first },
        { steps: [
          'Відкрийте Settings › Bindings, виберіть + › Micro-app і вкажіть Sort lines. Або запустіть його за назвою з launcha.',
          'Скопіюйте кілька рядків і натисніть клавішу. Першого разу схваліть файл клавішами Command-Return.',
          'Відсортовані рядки опиняться в буфері обміну та в панелі.',
        ] },
        'Файл із помилкою Ting не використовує: меню в рядку меню попереджає, Settings › Advanced показує помилку з номером рядка, а `~/.config/ting/micro-errors.log` зберігає її.',
      ] },
      { id: 'file', title: 'Файл', blocks: [
        { table: [
          ['Ключ', 'Значення'],
          ['`format`', 'Завжди `ting.microapp/2`.'],
          ['`id`, `name`', 'id пишеться в kebab-case (`sort-lines`), за замовчуванням це ім’я файлу. name показується в меню.'],
          ['`description`', 'Один рядок, обов’язково.'],
          ['`params`', 'Значення, які Ting запитує перед запуском: `text` або `choice`. Обов’язкові видно завжди; необов’язковим потрібен `default`, вони відкриваються за Command-O.'],
          ['`input`', '`clipboard` (текст іде на вхід першому крокові) або `none`.'],
          ['`context`', 'Що Ting читає під час запуску: `app`, `finder`, `browser`, `selection`, `window` (див. «З чим ви працювали»).'],
          ['`command` або `steps`', 'Одна команда оболонки або список кроків (нижче).'],
          ['`output`', '`to: [clipboard, panel]` (або `app`: вставити в застосунок, з якого ви прийшли) і `as: markdown | console | text | code`. Без `output` нічого не показується й не копіюється.'],
          ['`timeout`', 'Час усього запуску в секундах: за замовчуванням 60, щонайбільше 300.'],
          ['`tools`', 'Програми, потрібні коду в PATH, наприклад `[dig, jq]`.'],
          ['`hidden`, `remember`', '`hidden: true` приховує з launcha; `remember: false` не пропонує минулі значення.'],
        ] },
        'У код оболонки та Python параметри потрапляють як змінні середовища: `domain` стає `$TING_DOMAIN`.',
        { code: code.params },
      ] },
      { id: 'steps', title: 'Кроки', blocks: [
        'Замість однієї `command` мікрозастосунок може виконувати список `steps`. Вивід кожного кроку йде на вхід наступному, як у конвеєрі оболонки; вивід останнього кроку — результат. Якщо крок завершився помилкою, запуск зупиняється, а панель показує, який крок упав і чому.',
        { table: [
          ['Крок', 'Що робить'],
          ['`command`', 'Код для `/bin/sh -c`: вхід через stdin, результат у stdout.'],
          ['`python`', 'Код для `python3` (стандартна бібліотека; потрібні Xcode Command Line Tools).'],
          ['`url`', 'HTTP-запит: `method`, `query`, `headers`, `body` (текст або JSON) чи `form`. Вивід — тіло відповіді.'],
          ['`ai`', 'Повідомлення для `openai` або `anthropic` чи будь-якого OpenAI-сумісного сервера через `base_url` (Ollama, LM Studio, OpenRouter). Відповідь з’являється в панелі в міру надходження.'],
          ['`text`', 'Текст зі змінними.'],
          ['`json`', 'Поле вхідного JSON, наприклад `items.0.name`. З 0.14.0 `entries: true` перетворює об’єкт на список, а `map` вибирає, чим стане кожен елемент, наприклад для `choose`.'],
          ['`open`', 'Відкриває URL або файл, за бажання у вказаному застосунку (`app`).'],
          ['`notify`', 'Показує сповіщення.'],
          ['`call`', 'Запускає бібліотеку (див. «Бібліотеки»). З 0.14.0 також `lingva:translate` і `lingva:languages` — з мовами, сервісом перекладу та ключем із Settings › Lingva; Lingva має бути ввімкнена.'],
          ['`keys`', 'Натискає клавіші в застосунку, з якого ви прийшли, наприклад `cmd+t` або `[cmd+a, return]`.'],
          ['`paste`', 'Вставляє текст у цей застосунок і повертає буфер обміну.'],
        ] },
        'Кожен крок може мати `id` (наступні кроки читають його вивід як `${steps.ID}`), власні `stdin`, `timeout` і `params`. З `stream: true` крок `command` або `python` читає вивід попереднього кроку в міру надходження.',
        'Цей мікрозастосунок шукає слово з буфера обміну у Вікіпедії та показує короткий опис із посиланням:',
        { code: code.steps },
        'Крок ШІ та крок Python:',
        { code: code.ai },
        { code: code.python },
      ] },
      { id: 'lowkey', title: 'Перевірити стан вікна lowkey', blocks: [
        'Потрібна збірка Ting, у якій FORMAT.md описує крок lowkey, і застосунок lowkey з утилітою lowkeyctl у /Applications. Замініть notes своїм аліасом. Приклад покаже стан вікна, не відкриваючи сторінку. Щоб отримати список елементів уже відкритої сторінки, замініть status на inspect. Починаючи з Ting 0.7.16 і lowkey 0.1.2, другий приклад зберігає відкритий демо-сайт у PDF формату A4 зі стилями друку. Потрібен збережений origin. Наявний файл не перезаписується. Відкладений вміст не завантажується, віртуальні списки не розгортаються.',
        { code: code.lowkey },
        { code: code.lowkeyPDF },
      ] },
      { id: 'interactive', title: 'Ting 0.7.4: choose та ask', blocks: [
        'У Ting 0.7.4 з’явилися ці інтерактивні кроки. Доступні кроки перевіряйте за FORMAT.md усередині встановленого Ting.',
        '`choose` показує список із попереднього кроку з фільтром: один варіант на непорожній рядок або JSON-масив рядків чи об’єктів із title, необов’язковим subtitle та рядковим value. Наступний крок отримує вибране значення. Стрілки вибирають, Return підтверджує. Навіть один варіант потребує підтвердження; порожній список зупиняє запуск.',
        '`ask` запитує текст у потрібному місці сценарію. Він приймає default (зі змінними), placeholder, multiline та required. За замовчуванням поле порожнє, обов’язкове й однорядкове. Для редагування попереднього виводу явно вкажіть default: ${input}. Return продовжує; з multiline: true він додає рядок, а Command-Return продовжує.',
        'Якщо вказано id, відповідь доступна пізніше як ${steps.ID}. Esc скасовує весь запуск. Відповіді не запам’ятовуються; очікування призупиняє таймаути виконання, зокрема всередині бібліотек. Потрібна панель Ting: ting-micro check перевіряє такі файли, але ting-micro run відхиляє їх до виконання першого кроку.',
        { code: code.interaction },
      ] },
      { id: 'completion', title: 'Ting 0.9.1: коли запуск завершився', blocks: [
        'Починаючи з Ting 0.9.1 те, що показується після успішного запуску, залежить від файлу мікрозастосунку, а не від тривалості запуску:',
        { table: [
          ['Файл', 'Наприкінці'],
          ['`output` у `clipboard`', 'Тост «Copied» або «No output», якщо копіювати нічого.'],
          ['`output` лише в `app`', 'Вставлений текст без тосту або «No output», якщо вставляти нічого.'],
          ['`running_panel: toast`, без `output`', 'Спінер перетворюється на ✓.'],
          ['Звичайна панель Running, без `output`', 'Нічого: запуск завершується мовчки.'],
          ['`output` у `panel`', 'Панель результату, без тосту.'],
        ] },
        'Банер сповіщення надходить лише від кроку `notify`. Довгі запуски більше не створюють автоматичного запису в Центрі сповіщень; якщо він потрібен, зробіть `notify` останнім кроком.',
        'Settings › Micro-apps › Result panel and limits › Keep final toast on screen задає, скільки тримаються ✓, «Copied» і «No output». У файлі налаштувань це `microApps.keepToastsFor`: ціле число секунд від 0 до 30, за замовчуванням 3. Відлік починається з наступного руху вказівника, клацання чи натискання клавіші.',
        { list: [
          'При 0 (Off) ці фінальні тости не показуються. Спінер, попередження й помилки лишаються.',
          'Копіювання вручну в панелі завжди показує звичайний тост «Copied», навіть при 0: Return у результаті або Command-Return на варіанті з `copy`.',
          'Поки на екрані спінер `running_panel: toast`, інші короткі сповіщення Ting притримуються. ✓ нічого не притримує: попередження й помилки показуються поруч із ним, а ті, що вже на екрані, лишаються після завершення запуску.',
        ] },
        'Скасований запуск нічого не підтверджує, а запуск із помилкою відкриває панель помилки. «Not pasted. The result is on the clipboard.» — тост-попередження, що тримається 6 секунд після вашої наступної дії.',
        'Ting 0.8.0 і 0.9.0 працює інакше: підтвердження залежить від тривалості запуску, а цього налаштування ще немає.',
      ] },
      { id: 'keep-panels', title: 'Панель після втрати фокуса', blocks: [
        'Settings › Micro-apps › Result panel and limits › Keep panel after focus loss задає, скільки панель мікрозастосунку живе після клацання деінде. У файлі налаштувань це `microApps.keepPanelsFor`: ціле число секунд від 0 до 180, за замовчуванням 0; значення поза діапазоном зводяться до межі. Перемикач змінює значення кроками по 5 секунд і при 0 показує Off.',
        'При 0 втрата фокуса працює як раніше: панель форми, запитання чи результату закривається, а запущений мікрозастосунок продовжує роботу й виводить результат на передній план.',
        'Більше 0 — панелі Running, результату, форми й запитання натомість ховаються, і Ting тримає в пам’яті цей один сценарій:',
        { list: [
          'Запуск триває й накопичує вивід. Запитання чи результат приходить, не показуючи вікно й не забираючи фокус.',
          'Результат, введені значення форми, набрана відповідь і вибраний варіант зберігаються.',
          'Щоб повернутися, натисніть ту саму гарячу клавішу мікрозастосунку або викличте launcha: його гарячою клавішею, подвійним натисканням початкової клавіші чи пунктом Open launcha. Збережена панель знову з’явиться в поточному стані, без перезапуску й без відкриття launcha.',
          'Коли панель повертається, відлік зупиняється; наступна втрата фокуса починає повний новий інтервал.',
          'Власний `timeout` мікрозастосунку й надалі зупиняє запуск; тоді панель показує частковий вивід із позначкою про таймаут.',
          'Коли час минув або запустився інший мікрозастосунок, збережений сценарій скидається: запуск зупиняється, а відкрите запитання скасовується.',
        ] },
        'Esc, ⌘W і кнопка закриття закривають панель, не зберігаючи її. Панель схвалення при втраті фокуса завжди закривається, і запуск не схвалюється. Результат, що йде лише в буфер обміну чи в застосунок, доставляється як раніше й завершує збережений сценарій. Збережені панелі ніколи не записуються на диск.',
      ] },
      { id: 'clipboard-history', title: 'Ting 0.7.6: історія Clipbawd', blocks: [
        'Використовуйте ${clipboard[-1]} для найновішого запису, ${clipboard[-2]} для попереднього та ${clipboard[-3]} для третього з кінця. Дозволені лише від’ємні цілі числа. Потрібен повний запис ${clipboard[-1]}, а не $clipboard[-1].',
        'Починаючи з Ting 0.7.17 у Settings є бічна навігація та пошук. Помилки мікрозастосунків, папку, Copy Agent Prompt і доступність перенесено до Settings › Micro-apps; команда меню — до Tools › Copy Agent Prompt. Clipbawd може зберігати історію між запусками за бажанням: за замовчуванням 100 записів, 50 MiB і 30 днів. Знімки історії можуть містити відео; текстові шаблони явно відхиляють такі записи, як і зображення.',
        'Схвалений запуск отримує незмінний знімок після форми параметрів; копіювання під час виконання не змінює індекси. Текст, посилання й кольори повертають текст, файли — шляхи через новий рядок. Зображення, відсутні записи, вимкнена історія та консольний ting-micro run дають явну помилку. Індекси враховують і зображення, не пропускаючи їх. Виключення Clipbawd діють; панель схвалення повідомляє про читання історії.',
        'Використовуйте шаблони в полях кроків чи env:, не вставляйте історію в код shell або Python. Беріть змінну shell у лапки. Працюють і фільтри: ${clipboard[-1]|trim|url}.',
        { code: code.history },
      ] },
      { id: 'variables', title: 'Змінні', blocks: [
        'Будь-яке значення кроку, крім коду оболонки та Python, може містити змінні:',
        { table: [
          ['Змінна', 'Значення'],
          ['`${input}`', 'Вхід кроку.'],
          ['`${params.NAME}`', 'Параметр.'],
          ['`${steps.ID}`', 'Вивід одного з попередніх кроків.'],
          ['`${NAME}`', 'Змінна вашої оболонки входу, наприклад `${OPENAI_API_KEY}`.'],
          ['`${keychain.SERVICE}`', 'Пароль із вашої зв’язки ключів.'],
          ['`${context.SOURCE.FIELD}`', 'Значення контексту, наприклад `${context.app.name}`.'],
        ] },
        'Фільтри після `|`: `url` (кодування для URL), `json` (екранування для рядка JSON), `trim`, `base64`. Наприклад, `${input|trim|url}`.',
        'Ting ніколи не підставляє текст у код оболонки та Python. Код читає ті самі значення із середовища: `$TING_NAME` для параметрів, `$TING_STEP_ID` для виводу кроків, `$TING_CONTEXT_SOURCE_FIELD` для контексту і змінні, задані в `env:`. Так текст із буфера обміну не може стати командою.',
      ] },
      { id: 'context', title: 'З чим ви працювали', blocks: [
        'З Ting 0.6.0 мікрозастосунок може дізнатися, що було на екрані під час запуску: перелічіть джерела в `context:`, і Ting прочитає лише їх, до панелі параметрів. Кроки читають значення як `${context.SOURCE.FIELD}`, код — як `$TING_CONTEXT_SOURCE_FIELD`.',
        { table: [
          ['Джерело', 'Значення', 'Дозвіл'],
          ['`app`', '`name`, `bundle`, `path`, `pid` активного застосунку', 'не потрібен'],
          ['`finder`', '`selection` (по шляху на рядок) і `folder` переднього вікна Finder, навіть якщо Finder у фоні', 'автоматизація для Finder'],
          ['`browser`', '`url`, `title` передньої вкладки й `name` браузера: Safari, Chrome, Arc, Brave, Edge, Vivaldi або Chromium', 'автоматизація для браузера'],
          ['`selection`', '`text`: виділений текст; якщо доступність його не віддає, Ting натискає Command-C і повертає буфер обміну', 'доступність'],
          ['`window`', '`title` і `document` переднього вікна', 'доступність'],
        ] },
        'Мікрозастосунок може й надсилати введення в застосунок, з якого ви прийшли: `keys` натискає клавіші, `paste` вставляє текст, а `output` з `to: [app]` вставляє результат. Цей мікрозастосунок сортує виділені рядки на місці:',
        { code: code.context },
        'А цей відкриває нову вкладку браузера й шукає там текст із буфера обміну:',
        { code: code.keys },
        'macOS один раз запитає, чи можна Ting керувати Finder або браузером; без цього мікрозастосунок не запускається, а панель каже, що треба дозволити. Без доступності Ting відкриває вікно, яке показує, як її ввімкнути: перетягніть іконку Ting із вікна до списку доступності в налаштуваннях приватності й безпеки. З macOS 27.3 натомість додайте Ting у Privacy & Security › System & App Protection Override. Settings › Micro-apps показує, чи має Ting доступність, але не до яких застосунків він може звертатися.',
      ] },
      { id: 'chosen-apps', title: 'Якщо Ting доступні лише вибрані застосунки', blocks: [
        'З macOS 27.3 варіант Choose Apps у System Settings › Privacy & Security › System & App Protection Override (назви — як в англійській macOS) обмежує Ting вибраними застосунками. Тоді для мікрозастосунку з `keys`, `paste`, `to: [app]`, `selection` або `window` у цьому списку має бути застосунок, з якого ви його запускаєте:',
        { steps: [
          'Натисніть ⓘ поруч із Ting і додайте застосунок-отримувач, наприклад свій редактор.',
          'Виберіть для нього At Any Time. З Ask First macOS спершу запитає вас, і це перше вставлення або клавіша може зникнути.',
          'Запустіть мікрозастосунок із цього застосунку ще раз. Перезапустіть Ting, якщо зміна не подіяла або якщо ви звузили повний доступ до вибраних застосунків, поки він працював.',
        ] },
        'Довіра доступності й право надсилати клавіші глобально — різні речі: macOS може довіряти Ting і все ж не давати йому надсилати клавіші будь-якому застосунку. З версії 0.16.1 Ting перевіряє і те, і те, показує такий доступ як Limited у Settings › Micro-apps і надсилає `keys`, `paste`, `to: [app]` і свій Command-C прямо в застосунок, з якого ви прийшли. На macOS 27.3 підтверджено лише, що так доходить Command-V, це виміри @bakurin; інші клавіші й Command-C поки не підтверджено.',
        'Ting не знає, чи дійшла клавіша, і не називає заблокований застосунок і не попереджає заздалегідь, тому завершений запуск не підтверджує, що текст вставлено. Якщо вставлення нічого не зробило або буфер обміну не змінився, це теж не доводить, що доступ заборонено.',
      ] },
      { id: 'libraries', title: 'Бібліотеки', blocks: [
        'Кроки, спільні для кількох мікрозастосунків, зберігаються один раз у `~/.config/ting/micro/libs/NAME.yaml` з `format: ting.microlib/1`. Бібліотека не має клавіші, і в launcha її немає.',
        { code: code.library },
        'Щоб зробити варіант, який відрізняється лише значеннями, успадкуйте бібліотеку. Цей файл — та сама бібліотека з німецькою мовою, тому він нічого не запитує:',
        { code: code.inherit },
        'Або запустіть бібліотеку як один крок через `call` і передайте їй параметри:',
        { code: code.call },
        'Мікрозастосунок схвалюється разом із його бібліотеками. Після зміни бібліотеки Ting знову запитає про кожен мікрозастосунок, який її використовує.',
      ] },
      { id: 'secrets', title: 'Ключі та секрети', blocks: [
        'Ніколи не пишіть API-ключ у файл мікрозастосунку. Ting виконує кроки із середовищем вашої оболонки входу, тому ключ, експортований у профілі оболонки, доступний як `${OPENAI_API_KEY}` або `${ANTHROPIC_API_KEY}`; крок `ai` за замовчуванням бере саме їх. Або зберігайте ключ у зв’язці ключів:',
        { code: code.keychain },
        'і читайте його як `${keychain.anthropic}`. Не вводьте секрети в параметри, які Ting запам’ятовує: запам’ятовані значення зберігаються звичайним текстом.',
      ] },
      { id: 'terminal', title: 'Перевірка й запуск у терміналі', blocks: [
        '`ting-micro` усередині Ting.app перевіряє й запускає мікрозастосунки без панелей. `run` читає вхід зі stdin і друкує результат; він не чіпає буфер обміну, конфігурацію та схвалення. Кроки `open` і `notify` виконуються лише з `--allow-effects`. Контекст він не читає: значення задаються через `--context app.name=Safari`. Кроки `keys` і `paste` там нічого не надсилають. З 0.14.0 `calls` перелічує, що доступно кроку `call`, а `calls NAME` описує один виклик; виклики Lingva `run` відхиляє.',
        { code: code.cli },
        '`check-config` перевіряє `config.json`: помилки JSON, повторні клавіші, погані URL та id мікрозастосунків, які не завантажуються. Прив’язка мікрозастосунку виглядає так:',
        { code: code.binding },
      ] },
      { id: 'javascript', title: 'Мікрозастосунки на JavaScript', blocks: [
        'Потрібен Ting 0.15.0 або новіший. Ting 0.14.0 і старіші файли `.js` ігнорують.',
        'Мікрозастосунком може бути й один файл JavaScript у `~/.config/ting/micro/`, поруч із файлами YAML. Він потрібен для циклів, умов і обробки помилок. Для команди, HTTP-запиту чи короткого ланцюжка кроків залишайтеся з YAML: скрипт не може запускати програми й виходити в мережу. Ось `translate-clipboard.js`; ім’я файлу — це ID, воно пишеться в kebab-case:',
        { code: code.script },
        'Рядки між `/*---` і `---*/` — це YAML, Ting читає їх, не запускаючи файл. Обов’язкові `format`, `name`, `description` і `permissions`; якщо дозволи не потрібні, напишіть `permissions: []`. Потім Ting викликає функцію `run`. `import`, `fetch` і таймерів немає.',
        'Дозволи й сервіси належать Ting. Скрипт лише просить, а Ting звіряє виклик із дозволами схваленого файлу й робить роботу сам. Виклик без дозволу завершується помилкою. Для запитань (`ting.ask`, `ting.choose`) і результату (`ting.show`) дозволи не потрібні.',
        { table: [
          ['Дозвіл', 'Що Ting робить для скрипту'],
          ['`clipboard.read`', 'Читає текст із буфера обміну.'],
          ['`clipboard.write`', 'Замінює вміст буфера обміну.'],
          ['`notify`', 'Показує сповіщення.'],
          ['`lingva:translate`', 'Перекладає текст через сервіс із Settings › Lingva; Lingva має бути ввімкнена.'],
          ['`lingva:languages`', 'Видає список мов Lingva.'],
        ] },
        { list: [
          'Схвалюється весь файл. Ting показує його разом із дозволами перед першим запуском і знову — після будь-якої зміни файлу. Скрипт, який перекладає, схвалюється для поточного сервісу перекладу: якщо вибрати інший, Ting запитає знову.',
          'Якщо файл `.yaml` має такий самий ID, Ting бере файл YAML і пропускає скрипт, навіть коли у файлі YAML є помилки. Пропущений скрипт названо в Settings › Micro-apps.',
        ] },
        'Кожен запуск отримує окремий допоміжний процес `ting-micro` із власним рушієм JavaScript. Процес завершується разом із запуском, зокрема коли ви натискаєте Esc або закриваєте Ting. Його межі:',
        { table: [
          ['Межа', 'Значення'],
          ['Процесорний час', '5 секунд на весь процес. Очікування відповіді Ting не враховується.'],
          ['Купа JavaScript', '64 МіБ для значень і коду. Самому процесу потрібно трохи більше.'],
          ['Стек', '1 МіБ'],
          ['`timeout`', 'Незалежний тайм-аут усього запуску, за замовчуванням 60 секунд. Час, поки відкрите запитання, не враховується.'],
        ] },
        'Допоміжний процес — не пісочниця. Він працює з правами вашого облікового запису, тому помилка в рушії JavaScript може дати ворожому коду всі ваші права. Схвалюйте лише скрипти, яким довіряєте.',
        'Перевірте скрипт у терміналі:',
        { code: code.scriptCheck },
        '`check` читає метадані й перевіряє синтаксис JavaScript, але нічого не запускає, тому хибного імені чи відсутнього дозволу не знайде. `ting-micro run` скрипти відхиляє: вони працюють лише в Ting. Віджет використовувати скрипт не може, а бібліотеки залишаються в YAML.',
        `Усі виклики й межі описано в JAVASCRIPT.md (${javascript}).`,
      ] },
      { id: 'safety', title: 'Безпека', blocks: [
        'Мікрозастосунок працює від вашого імені, з усіма вашими правами й без пісочниці: він може читати та змінювати файли, працювати з мережею й запускати програми. Тому Ting запускає файл лише після того, як ви схвалите саме цей текст, і запитує знову після будь-якої зміни файлу чи його бібліотеки. Схвалюйте лише те, що розумієте, і залиште запис у `~/.config/ting/` лише своєму обліковому запису. Мікрозастосунок, який натискає клавіші чи вставляє текст, може зробити в передньому застосунку все, що ви робите клавіатурою: схвалюйте його так само уважно, як код.',
      ] },
      { id: 'my-schedule', title: 'Вбудовано в Ting: My Schedule', blocks: [
        'My Schedule — панель календаря, вбудована в Ting, а не мікрозастосунок: файл писати не потрібно, і встановлювати з галереї нічого. Відкрийте її з launcha, меню Ting, прив’язки selecta або власною гарячою клавішею. Цей розділ — про версію 0.18.0; про версії 0.10.0, 0.11.0 і 0.12.0 — на сторінці підтримки Ting.',
        { table: [
          ['Вигляд', 'Клавіша', 'Що показує'],
          ['Schedule', '`S`', 'Нескінченний список днів і вільний час між подіями, зеленим. Відкривається першим.'],
          ['Day', '`D`', 'Погодинна сітка на 1–5 днів із прокручуванням на весь день; `+` і `−` змінюють кількість днів.'],
          ['Week', '`W`', 'Сім колонок днів із тими самими годинами, події на весь день — угорі, не більше двох рядків.'],
          ['Month', '`M`', 'Сітка місяця з подіями всередині днів.'],
          ['Year', '`Y`', 'Усі 12 місяців, без позначок на днях із подіями.'],
        ] },
        { list: [
          'Під час зміни вигляду дата зберігається. `T` переходить на сьогодні, `⌘←` і `⌘→` гортають назад і вперед на період вигляду (чотири тижні в Month, рік у Year), `⌘R` оновлює. Ці клавіші та `H` замінюють кнопки Back, Today, Forward, Titles і Refresh.',
          'Day і Week відкриваються з 9:00 до опівночі й прокручуються на всі 24 години, а висота й місце кожної години не змінюються від тижня до тижня. У 0.12.0 вони не прокручувалися: показували час з 9:00 до 18:00 і розтягували його під події. Інші години задаються в Settings › My Schedule › Day and Week, а `T` повертає до них.',
          'Позначка на кшталт ↑\u00a02 або ↓\u00a01 біля верхнього чи нижнього краю дня показує, скільки його подій там зовсім не видно, також за подіями на весь день. Клацання прокручує до найближчої й нічого не відкриває.',
          'У Month і Year `←` і `→` зсувають дату на день, `↑` і `↓` — на тиждень, клацання вибирає дату. Пробіл або `Return` показують події цієї дати; `S`, `D` або `W` відкривають її в іншому вигляді. У списку цієї дати `⌘↑` і `⌘↓` переходять до першої та останньої події.',
          'Пробіл на події показує подробиці: місце, вашу відповідь, запрошених і нотатки. `Return` під’єднує до зустрічі.',
          'Подвійне клацання відкриває подію в Календарі, як і `⌘O`. У 0.12.0 воно відкривало подробиці. У Settings › My Schedule › Double-click on an event натомість можна вибрати під’єднання до зустрічі.',
          'Панель можна перетягнути за заголовок; подвійне клацання на ньому повертає її на звичайне місце. Поки панель відкрита, її рухають і гарячі клавіші вікон із Settings › Windows, а Restore це скасовує.',
          'Потягніть лінію поруч із правою панеллю, щоб зробити панель ширшою або вужчою; подвійне клацання на лінії повертає звичайну ширину. Якщо подію не вибрано, Day і Week показують там список вибраного дня.',
          'Натисніть `H` у панелі, щоб приховати назви подій: кожна стане сірим блоком «Busy» із часом. Назви лишаються прихованими й після перезапуску, доки ви знову не натиснете `H`. Про це в кожному вигляді каже перекреслене око поруч із заголовком; місце для нього зайняте завжди, тому ніщо не зсувається. У 0.12.0 це був рядок «Titles hidden · H to show».',
          'З прихованими назвами `Return` і далі під’єднує до вибраної зустрічі, а `⌘O` і подвійне клацання, налаштоване на Календар, нічого не роблять: Календар показав би подію. Повідомлення спливають, і жодне повідомлення не називає ні події, ні сервісу зустрічі.',
          'Приховування працює лише всередині My Schedule: у selecta, Календарі та застосунках для зустрічей нічого не приховується, а демонстрацію екрана Ting не розпізнає.',
          'Ваш статус показано як Accepted, Tentative, Not answered або Declined, якщо його повідомляє Календар.',
          'Час у дорозі недоступний: macOS не дає застосункам відкритого способу його прочитати, а Ting його не вгадує.',
        ] },
        'Панель лише читає календар: Ting ніколи не створює, не змінює й не видаляє події та не зберігає їхній вміст.',
      ] },
    ],
  },
};
export default guides;
