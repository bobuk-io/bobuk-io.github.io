import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// The three inbox commands on the built Splash Finish support pages, in the one section that explains them.
// Facts and command names come from the app's README («Use»). The behavior comes after 0.4.1: the release
// Ticket of that version drops the «not released» mark and moves `announced`, here and in the copy.
const dist = new URL('../dist/', import.meta.url);
const plain = markup => markup.replace(/<[^>]*>/g, ' ').replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&#34;', '"')
  .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
const announced = '0.4.0';
const commands = ['Hide Inbox', 'Dismiss Notification', 'Clear Completed'];

// Every value is the list of facts that one paragraph must hold; `start` is how that paragraph begins.
const copy = {
  en: {
    base: '', title: 'Hide the inbox, dismiss a notification, clear completed',
    mark: ['Not released yet: this comes in the next version after 0.4.1.', 'In 0.4.1, ⌘W and Backspace both clear the inbox.'],
    hide: ['⌘W (Command-W)', 'clears nothing and does not turn on Snooze', 'pending questions and answers you have typed or chosen but not sent all stay'],
    dismiss: ['Backspace outside text fields', 'Removes only the selected ordinary notification', 'While a pending question is selected, the action is unavailable'],
    clear: ['⇧⌘Backspace (Shift-Command-Backspace)', 'Removes only completed notifications', 'Requests for attention and pending questions stay'],
    questions: { start: 'None of the three answers, skips or closes a pending question.', facts: ['Only the buttons in its card', 'Submit sends your answer', 'Answer in … or Skip closes the card without one'] },
    fields: { start: 'In a text field, Backspace edits the text', facts: ['removes no notification', '⌘W and ⇧⌘Backspace work there too and leave your text alone'] },
    esc: { start: 'Esc still means Snooze', facts: ['until a new notification arrives or 15 minutes pass'] },
  },
  ru: {
    base: 'ru/', title: 'Скрыть инбокс, убрать уведомление, очистить завершённые',
    mark: ['Ещё не выпущено: появится в следующей версии после 0.4.1.', 'В 0.4.1 и ⌘W, и Backspace очищают инбокс.'],
    hide: ['⌘W (Command-W)', 'ничего не очищает и не включает Snooze', 'вопросы без ответа и ответы, которые вы ввели или выбрали, но не отправили, остаются'],
    dismiss: ['Backspace вне текстовых полей', 'Убирает только выбранное обычное уведомление', 'Пока выбран вопрос без ответа, действие недоступно'],
    clear: ['⇧⌘Backspace (Shift-Command-Backspace)', 'Убирает только завершённые уведомления', 'Запросы внимания и вопросы без ответа остаются'],
    questions: { start: 'Ни одно из трёх действий не отвечает на вопрос, не пропускает и не закрывает его.', facts: ['только кнопки в его карточке', 'Submit отправляет ваш ответ', 'Answer in … или Skip закрывает карточку без ответа'] },
    fields: { start: 'В текстовом поле Backspace правит текст', facts: ['не убирает уведомления', '⌘W и ⇧⌘Backspace работают и там, а ваш текст не трогают'] },
    esc: { start: 'Esc по-прежнему включает Snooze', facts: ['до нового уведомления или на 15 минут'] },
  },
  uk: {
    base: 'uk/', title: 'Сховати інбокс, прибрати сповіщення, очистити завершені',
    mark: ['Ще не випущено: з’явиться в наступній версії після 0.4.1.', 'У 0.4.1 і ⌘W, і Backspace очищають інбокс.'],
    hide: ['⌘W (Command-W)', 'нічого не очищає й не вмикає Snooze', 'запитання без відповіді та відповіді, які ви ввели або вибрали, але не надіслали, залишаються'],
    dismiss: ['Backspace поза текстовими полями', 'Прибирає лише вибране звичайне сповіщення', 'Поки вибрано запитання без відповіді, дія недоступна'],
    clear: ['⇧⌘Backspace (Shift-Command-Backspace)', 'Прибирає лише завершені сповіщення', 'Запити уваги та запитання без відповіді залишаються'],
    questions: { start: 'Жодна з трьох дій не відповідає на запитання, не пропускає і не закриває його.', facts: ['лише кнопки в його картці', 'Submit надсилає вашу відповідь', 'Answer in … або Skip закриває картку без відповіді'] },
    fields: { start: 'У текстовому полі Backspace редагує текст', facts: ['не прибирає сповіщення', '⌘W і ⇧⌘Backspace працюють і там, а ваш текст не чіпають'] },
    esc: { start: 'Esc, як і раніше, вмикає Snooze', facts: ['до нового сповіщення або на 15 хвилин'] },
  },
};

const read = path => readFile(new URL(`${path}index.html`, dist), 'utf8');
/** The paragraphs of the one support section with this title. */
function guidance(html, title) {
  const found = [...html.matchAll(/<section[^>]*><h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/g)].filter(match => plain(match[1]) === title);
  assert.equal(found.length, 1, `«${title}»: ${found.length} sections`);
  return [...found[0][2].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(match => plain(match[1]));
}
/** The one paragraph that begins with `start` holds every fact. */
function states(paragraphs, start, facts) {
  const found = paragraphs.filter(text => text.startsWith(start));
  assert.equal(found.length, 1, `«${start}»: ${found.length} paragraphs`);
  for (const fact of facts) assert.ok(found[0].includes(fact), `«${start}»: no «${fact}» in «${found[0]}»`);
}

for (const [locale, c] of Object.entries(copy)) {
  test(`${locale}: Splash Finish support explains hiding, dismissing and clearing as three actions`, async () => {
    const paragraphs = guidance(await read(`${c.base}apps/splash-finish/support/`), c.title);
    assert.equal(paragraphs.length, 7);
    states(paragraphs, c.mark[0], c.mark);
    for (const [i, facts] of [c.hide, c.dismiss, c.clear].entries()) states(paragraphs, `${commands[i]} — ${facts[0]}`, facts);
    for (const { start, facts } of [c.questions, c.fields, c.esc]) states(paragraphs, start, facts);
  });

  test(`${locale}: the inbox commands are not announced as a release`, async () => {
    const app = await read(`${c.base}apps/splash-finish/`), support = await read(`${c.base}apps/splash-finish/support/`);
    const headings = [...`${app}${support}`.matchAll(/<(h2|summary)[^>]*>([\s\S]*?)<\/\1>/g)].map(match => plain(match[2]));
    const versions = headings.flatMap(text => text.match(/\d+\.\d+\.\d+/g) ?? []);
    versions.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    assert.equal(versions.at(-1), announced, 'the newest announced version');
    assert.ok(!/\d/.test(c.title), 'the guidance title names a version');
    for (const name of commands) assert.ok(!plain(app).includes(name), `the app page presents «${name}» as available`);
  });
}

test('the Splash Finish source announces the same versions in all three languages', async () => {
  const source = await readFile(new URL('../src/data/apps/splash-finish.ts', import.meta.url), 'utf8');
  assert.equal(source.split(`title: 'Splash Finish ${announced}:`).length - 1, 3);
  const titles = source.match(/(?:title|question): ['"][^'"]*\d+\.\d+\.\d+/g).map(text => text.match(/\d+\.\d+\.\d+/)[0]);
  const count = titles.length / 3;
  assert.ok(Number.isInteger(count));
  for (const i of [1, 2]) assert.deepEqual(titles.slice(i * count, (i + 1) * count), titles.slice(0, count));
});
