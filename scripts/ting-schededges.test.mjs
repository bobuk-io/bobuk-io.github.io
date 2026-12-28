import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { feedAnnouncement } from './feed-announcement.mjs';

// What pull request #146 of bobuk-io/ting changes in My Schedule after 0.12.0. Facts come from its README,
// docs/CONFIGURING.md and docs/releases/unreleased.md. Until the release the site shows them in blocks of
// their own, marked as not released, and the blocks of 0.10.0–0.12.0 keep the behavior of their versions.
// Each fact is looked for only inside its block. When the version is out, its release Ticket turns the
// upcoming blocks into an announcement and updates this file.
// The test reads the built pages in dist/ and the release snapshot.
const latest = '0.12.0';
const dist = new URL('../dist/', import.meta.url);
const locales = ['en', 'ru', 'uk'];
const app = 'apps/ting', support = 'apps/ting/support';
const page = (locale, route) => readFile(new URL(`${locale === 'en' ? '' : locale + '/'}${route}/index.html`, dist), 'utf8');
const plain = markup => markup.replace(/<[^>]*>/g, ' ').replaceAll('&#39;', "'").replaceAll('&quot;', '"')
  .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();

const kinds = {
  feature: { route: app, tag: 'h2', end: '</div>' },
  faq: { route: app, tag: 'summary', end: '</details>' },
  support: { route: support, tag: 'h2', end: '</section>' },
};
/** The text of the one block whose heading starts with `heading`, up to the end of its own container. */
async function block(locale, kind, heading) {
  const { route, tag, end } = kinds[kind];
  const html = await page(locale, route);
  const parts = html.split(`<${tag}>${heading}`);
  assert.equal(parts.length, 2, `${locale} ${route}: ${parts.length - 1} blocks «${heading}»`);
  const stop = parts[1].indexOf(end);
  assert.ok(stop > 0, `${locale} ${route}: «${heading}» has no end`);
  return plain(`<${tag}>${heading}${parts[1].slice(0, stop)}`);
}
function assertFacts(text, facts, where) {
  assert.ok(facts.length > 0, `${where}: no facts to check`);
  for (const fact of facts) assert.ok(fact instanceof RegExp ? fact.test(text) : text.includes(fact), `${where} lost ${fact}`);
}

const setting = 'Settings › My Schedule › Double-click on an event';
const banner = 'Titles hidden · H to show';
const copy = {
  en: {
    unreleased: /not released yet/i,
    oldDoubleClick: /double-click[^.]* opens the details/i,
    upcoming: [
      ['feature', 'Coming next: My Schedule with scrolling hours, marks for events out of view and a new double-click', [
        'after 0.12.0', 'open with 9:00 to midnight and scroll through the whole day', 'an hour will keep its height and place from week to week',
        '↑ 2 or ↓ 1 at the top or bottom edge of a day', 'count its events out of view', 'a click will scroll to the nearest one',
        'A double-click will open the event in Calendar, no longer the details: Space shows those', setting, 'join the meeting instead',
        'a crossed-out eye beside the title will replace the line of text, and nothing will move', '#146']],
      ['faq', 'What will a double-click on an event do in the next version of Ting?', [
        'In the next version it will open the event in Calendar, and Space will still open the details', setting, 'To join the meeting with a double-click instead',
        'While titles are hidden with H, a double-click set to Calendar will do nothing, just like ⌘O']],
      ['faq', 'How will the next version of Ting show events out of view and hidden titles in My Schedule?', [
        'scroll through the whole day', 'an hour will keep its height and place from week to week', 'top and bottom edges of each day', '↑ 2 or ↓ 1',
        'wholly out of view', 'a click will scroll to the nearest one', 'only a direction and a count, never a title', 'a crossed-out eye will appear beside the title of the view, in a place always kept for it']],
      ['support', 'Coming next: what will change in My Schedule', [
        'after 0.12.0 (pull request #146)', 'it will open the event in Calendar, no longer the details. Space will still open the details', setting,
        'after H, a double-click set to Calendar will do nothing, just like ⌘O', 'open with 9:00 to midnight and scroll through all 24 hours', 'An hour will keep its height and place from week to week',
        'Settings › My Schedule › Day and Week', 'each day column will have its own marks', '↑ 2 at the top edge', '↓ 1 at the bottom edge', 'An event you can see in part does not count',
        'scroll to the nearest of these events and open nothing', 'a crossed-out eye beside the title of the view', 'Its place is always kept', 'only a direction and a count, also in tooltips and for VoiceOver, so they give away no titles']],
    ],
    current: [
      ['faq', 'Which views and keys does My Schedule have?', ['In 0.12.0', 'Space or a double-click opens the details', 'The next version will change the double-click']],
      ['faq', 'Can I hide event titles in My Schedule?', ['In 0.12.0', banner, 'The next version will show a crossed-out eye instead of that line']],
      ['support', 'My Schedule: views, keys and hidden titles', ['This section describes 0.12.0', 'Space or a double-click on an event shows', 'A double-click does not join', banner, 'see «Coming next: what will change in My Schedule» above']],
    ],
    history: [
      ['feature', 'Ting 0.12.0:', ['Space or a double-click opens the details of an event', 'Day (D) is now an hour grid of one to five days', 'H hides everything but the time']],
      ['support', 'Ting 0.12.0:', ['A double-click now opens the details of an event; Return or the button in the details joins the meeting', 'Year no longer marks days with events']],
      ['feature', 'Ting 0.11.0:', ['Swap Keyboard Layouts is new in the App Gallery', 'A micro-app can now name its author']],
      ['support', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['feature', 'Ting 0.10.0:', ['In 0.10.0 and 0.11.0, My Schedule has four views', 'It starts in Week', 'hide event titles until Ting quits']],
      ['support', 'Ting 0.10.0:', ['This section describes only 0.10.0 and 0.11.0', 'a new Ting starts with titles visible', 'click a date, or press Return, to open it in Day']],
    ],
    onlyUpcoming: [/↑ 2|↓ 1/, /double-click[^.]*Calendar/i, /crossed-out eye/i, /#146/, /Double-click on an event/],
  },
  ru: {
    unreleased: /ещё не выпущено/i,
    oldDoubleClick: /двойной щелчок[^.]* открыва(?:ет|ют) подробности/i,
    upcoming: [
      ['feature', 'Скоро: My Schedule с прокруткой часов, отметками событий за краем и новым двойным щелчком', [
        'после 0.12.0', 'открываться с 9:00 до полуночи и прокручиваться на весь день', 'высота и место каждого часа не будут меняться от недели к неделе',
        '↑ 2 или ↓ 1 у верхнего или нижнего края дня', 'сколько его событий там не видно', 'щелчок по ней прокрутит к ближайшему',
        'Двойной щелчок будет открывать событие в Календаре, а не подробности: их показывает пробел', setting, 'выбрать подключение к встрече',
        'строку текста заменит перечёркнутый глаз рядом с заголовком, и ничего не сдвинется', '#146']],
      ['faq', 'Что будет делать двойной щелчок по событию в следующей версии Ting?', [
        'В следующей версии он будет открывать событие в Календаре, а подробности по-прежнему откроет пробел', setting, 'Если двойной щелчок должен подключать к встрече',
        'Пока названия скрыты клавишей H, двойной щелчок, настроенный на Календарь, ничего не будет делать, как и ⌘O']],
      ['faq', 'Как следующая версия Ting покажет события за краем и скрытые названия в My Schedule?', [
        'прокручиваться на весь день', 'высота и место каждого часа не будут меняться от недели к неделе', 'У верхнего и нижнего края каждого дня', '↑ 2 или ↓ 1',
        'совсем не видно', 'щелчок прокрутит к ближайшему', 'только направление и число, названий в них нет', 'рядом с заголовком вида появится перечёркнутый глаз. Место для него занято всегда']],
      ['support', 'Скоро: что изменится в My Schedule', [
        'после 0.12.0 (pull request #146)', 'Двойной щелчок будет открывать событие в Календаре, а не подробности. Подробности по-прежнему откроет пробел', setting,
        'после H двойной щелчок, настроенный на Календарь, ничего не будет делать, как и ⌘O', 'открываться с 9:00 до полуночи и прокручиваться на все 24 часа', 'Высота и место каждого часа не будут меняться от недели к неделе',
        'Settings › My Schedule › Day and Week', 'у каждой колонки дня будут свои отметки', '↑ 2 у верхнего края', '↓ 1 у нижнего', 'Событие, которое видно хотя бы частично, не считается',
        'прокрутит к ближайшему из этих событий и ничего не откроет', 'перечёркнутый глаз рядом с заголовком вида', 'Место для него занято всегда', 'только направление и число, в том числе в подсказках и для VoiceOver, поэтому названий они не выдают']],
    ],
    current: [
      ['faq', 'Какие виды и клавиши есть в My Schedule?', ['В версии 0.12.0', 'Пробел или двойной щелчок открывают подробности', 'В следующей версии двойной щелчок изменится']],
      ['faq', 'Можно ли скрыть названия событий в My Schedule?', ['В версии 0.12.0', banner, 'В следующей версии вместо этой надписи будет перечёркнутый глаз']],
      ['support', 'My Schedule: виды, клавиши и скрытые названия', ['Этот раздел описывает 0.12.0', 'пробел или двойной щелчок по событию показывают', 'Двойной щелчок не подключает к встрече', banner, 'смотрите «Скоро: что изменится в My Schedule» выше']],
    ],
    history: [
      ['feature', 'Ting 0.12.0:', ['Пробел или двойной щелчок открывает подробности события', 'Day (D) — теперь почасовая сетка на 1–5 дней', 'H скрывает всё, кроме времени']],
      ['support', 'Ting 0.12.0:', ['Двойной щелчок теперь открывает подробности события, а к встрече подключает Return или кнопка в подробностях', 'Year больше не отмечает дни с событиями']],
      ['feature', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['support', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['feature', 'Ting 0.10.0:', ['В версиях 0.10.0 и 0.11.0 в My Schedule четыре вида', 'Сначала открывается Week', 'до выхода из Ting']],
      ['support', 'Ting 0.10.0:', ['Этот раздел описывает только 0.10.0 и 0.11.0', 'новый запуск Ting начинается с видимыми названиями', 'щёлкните дату или нажмите Return, чтобы открыть её в Day']],
    ],
    onlyUpcoming: [/↑ 2|↓ 1/, /двойной щелчок[^.]*Календар/i, /перечёркнутый глаз/i, /#146/, /Double-click on an event/],
  },
  uk: {
    unreleased: /ще не випущено/i,
    oldDoubleClick: /подвійне клацання[^.]* відкрива(?:є|ють) подробиці/i,
    upcoming: [
      ['feature', 'Незабаром: My Schedule із прокручуванням годин, позначками подій за краєм і новим подвійним клацанням', [
        'після 0.12.0', 'відкриватимуться з 9:00 до опівночі й прокручуватимуться на весь день', 'висота й місце кожної години не змінюватимуться від тижня до тижня',
        '↑ 2 або ↓ 1 біля верхнього чи нижнього краю дня', 'скільки його подій там не видно', 'клацання на ній прокрутить до найближчої',
        'Подвійне клацання відкриватиме подію в Календарі, а не подробиці: їх показує пробіл', setting, 'вибрати під’єднання до зустрічі',
        'рядок тексту замінить перекреслене око поруч із заголовком, і ніщо не зсунеться', '#146']],
      ['faq', 'Що робитиме подвійне клацання на події в наступній версії Ting?', [
        'У наступній версії воно відкриватиме подію в Календарі, а подробиці, як і раніше, відкриє пробіл', setting, 'Якщо подвійне клацання має під’єднувати до зустрічі',
        'Поки назви приховано клавішею H, подвійне клацання, налаштоване на Календар, нічого не робитиме, як і ⌘O']],
      ['faq', 'Як наступна версія Ting покаже події за краєм і приховані назви в My Schedule?', [
        'прокручуватимуться на весь день', 'висота й місце кожної години не змінюватимуться від тижня до тижня', 'Біля верхнього й нижнього краю кожного дня', '↑ 2 або ↓ 1',
        'зовсім не видно', 'клацання прокрутить до найближчої', 'лише напрямок і число, назв у них немає', 'поруч із заголовком вигляду з’явиться перекреслене око. Місце для нього зайняте завжди']],
      ['support', 'Незабаром: що зміниться в My Schedule', [
        'після 0.12.0 (pull request #146)', 'Подвійне клацання відкриватиме подію в Календарі, а не подробиці. Подробиці, як і раніше, відкриє пробіл', setting,
        'після H подвійне клацання, налаштоване на Календар, нічого не робитиме, як і ⌘O', 'відкриватимуться з 9:00 до опівночі й прокручуватимуться на всі 24 години', 'Висота й місце кожної години не змінюватимуться від тижня до тижня',
        'Settings › My Schedule › Day and Week', 'кожна колонка дня матиме власні позначки', '↑ 2 біля верхнього краю', '↓ 1 біля нижнього', 'Подія, яку видно хоча б частково, не рахується',
        'прокрутить до найближчої з цих подій і нічого не відкриє', 'перекреслене око поруч із заголовком вигляду', 'Місце для нього зайняте завжди', 'лише напрямок і число, також у підказках і для VoiceOver, тому назв вони не видають']],
    ],
    current: [
      ['faq', 'Які вигляди та клавіші є в My Schedule?', ['У версії 0.12.0', 'Пробіл або подвійне клацання відкривають подробиці', 'У наступній версії подвійне клацання зміниться']],
      ['faq', 'Чи можна приховати назви подій у My Schedule?', ['У версії 0.12.0', banner, 'У наступній версії замість цього напису буде перекреслене око']],
      ['support', 'My Schedule: вигляди, клавіші та приховані назви', ['Цей розділ описує 0.12.0', 'пробіл або подвійне клацання на події показують', 'Подвійне клацання не під’єднує до зустрічі', banner, 'дивіться «Незабаром: що зміниться в My Schedule» вище']],
    ],
    history: [
      ['feature', 'Ting 0.12.0:', ['Пробіл або подвійне клацання відкриває подробиці події', 'Day (D) — тепер погодинна сітка на 1–5 днів', 'H приховує все, крім часу']],
      ['support', 'Ting 0.12.0:', ['Подвійне клацання тепер відкриває подробиці події, а до зустрічі під’єднує Return або кнопка в подробицях', 'Year більше не позначає дні з подіями']],
      ['feature', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['support', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['feature', 'Ting 0.10.0:', ['У версіях 0.10.0 і 0.11.0 My Schedule має чотири вигляди', 'Спочатку відкривається Week', 'до виходу з Ting']],
      ['support', 'Ting 0.10.0:', ['Цей розділ описує лише 0.10.0 і 0.11.0', 'новий запуск Ting починається з видимими назвами', 'клацніть дату або натисніть Return, щоб відкрити її в Day']],
    ],
    onlyUpcoming: [/↑ 2|↓ 1/, /подвійне клацання[^.]*Календар/i, /перекреслене око/i, /#146/, /Double-click on an event/],
  },
};

for (const locale of locales) {
  const { unreleased, oldDoubleClick, upcoming, current, history, onlyUpcoming } = copy[locale];

  for (const [kind, heading, facts] of upcoming) test(`${locale} upcoming ${kind} «${heading}» has its facts and is marked as not released`, async () => {
    const where = `${locale}: the upcoming ${kind} block «${heading}»`;
    const text = await block(locale, kind, `${heading}</`);
    assertFacts(text, facts, where);
    assert.match(text, unreleased, `${where} does not say that it is not released`);
    assert.ok(!text.includes(banner), `${where} still has the old line «${banner}»`);
    const versions = new Set(text.match(/\d+\.\d+\.\d+/g) ?? []);
    assert.deepEqual([...versions], [latest], `${where} may name only ${latest}`);
    for (const sentence of text.split(/(?<=[.?!])\s/)) {
      if (oldDoubleClick.test(sentence)) assert.ok(sentence.includes(latest), `${where} gives the old double-click as the new one: ${sentence}`);
    }
  });

  for (const [kind, heading, facts] of current) test(`${locale} ${kind} «${heading}» describes ${latest} and points to the upcoming block`, async () => {
    const where = `${locale}: the ${kind} block «${heading}»`;
    const text = await block(locale, kind, `${heading}</`);
    assertFacts(text, facts, where);
    assert.doesNotMatch(text, /↑ 2|↓ 1|#146|Double-click on an event/, `${where} mixes in the upcoming behavior`);
  });

  for (const [kind, heading, facts] of history) test(`${locale} ${kind} «${heading}» keeps the behavior of its version`, async () => {
    const where = `${locale}: the ${kind} block «${heading}»`;
    const text = await block(locale, kind, heading);
    assertFacts(text, facts, where);
    for (const pattern of onlyUpcoming) assert.doesNotMatch(text, pattern, `${where} has upcoming behavior`);
  });
}

test('the upcoming behavior does not announce a release or change the published version', async () => {
  const feed = await readFile(new URL('apps/ting/appcast.xml', dist), 'utf8');
  const released = feed.match(/sparkle:shortVersionString>([^<]+)</)?.[1];
  assert.ok(released, 'the Ting feed has no version');
  const pages = {};
  for (const locale of locales) for (const route of [app, support]) pages[`${locale} ${route}`] = await page(locale, route);
  // The feed comes from the latest GitHub release at build time. Only a version it has may follow 0.12.0,
  // so a real release does not stop the site's Deploy before its own copy lands.
  const allowed = [latest, released];
  for (const [path, html] of Object.entries(pages)) {
    const { newest } = feedAnnouncement('Ting', released, { [path]: html });
    assert.ok(allowed.includes(newest), `${path} announces Ting ${newest}, which is not released`);
    for (const [, heading] of html.matchAll(/<(?:h[1-3]|summary)>([^<]*)</g)) {
      if (/#146|Coming next|Скоро:|Незабаром:/.test(heading)) assert.doesNotMatch(heading, /\d+\.\d+/, `${path}: an upcoming heading names a version: ${heading}`);
    }
  }
  const { releases } = JSON.parse(await readFile(new URL('../src/data/public-repos.json', import.meta.url), 'utf8'));
  const published = releases.ting.tag.replace(/^v/, '');
  assert.ok(allowed.includes(published), `the snapshot publishes Ting ${published}`);
  assert.ok(releases.ting.url.endsWith(`/releases/tag/v${published}`), `the snapshot links to ${releases.ting.url}`);
  for (const locale of locales) {
    const shown = pages[`${locale} ${app}`].match(/<div class="window-strip">.*?<span class="mono">([^<]+)<\/span>/s)?.[1];
    assert.equal(shown?.replace(/^v/, ''), published, `${locale}: the Ting window shows another version`);
  }
});
