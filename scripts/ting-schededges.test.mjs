import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { feedAnnouncement } from './feed-announcement.mjs';

// My Schedule in Ting 0.13.0 (pull request #146 of bobuk-io/ting) on the app, support and micro-apps pages.
// Facts come from its README, docs/CONFIGURING.md and docs/releases/v0.13.0.md; what 0.12.0 did comes from
// the sources of that version. Each fact is looked for only inside its block, and a current fact never in a
// sentence that names an older version, so history cannot stand in for it. The blocks of 0.10.0–0.12.0 keep
// the behavior of their versions.
// The test reads the built pages in dist/, the copy in src/data/ and the release snapshot.
// `latest` is the release that changed My Schedule; `announced` is the newest release on the pages.
const latest = '0.13.0', previous = '0.12.0', announced = '0.18.0';
// The start of an entry about the version after `announced`. A new release raises `announced`, and an old label then fails.
const after = announced.replaceAll('.', '\\.');
const later = {
  en: new RegExp(`^ *\\{ title: 'Coming next: [^']+', (?:text: |paragraphs: \\[)'Not released yet: [^.]+ the next version of Ting, after ${after}\\. `),
  ru: new RegExp(`^ *\\{ title: 'Скоро: [^']+', (?:text: |paragraphs: \\[)'Ещё не выпущено: [^.]+ следующей версии Ting, после ${after}\\. `),
  uk: new RegExp(`^ *\\{ title: 'Незабаром: [^']+', (?:text: |paragraphs: \\[)'Ще не випущено: [^.]+ наступн(?:ій версії|у версію) Ting, після ${after}\\. `),
};
const dist = new URL('../dist/', import.meta.url);
const locales = ['en', 'ru', 'uk'];
const app = 'apps/ting', support = 'apps/ting/support', guide = 'apps/ting/micro-apps';
const page = (locale, route) => readFile(new URL(`${locale === 'en' ? '' : locale + '/'}${route}/index.html`, dist), 'utf8');
const plain = markup => markup.replace(/<[^>]*>/g, ' ').replaceAll('&#39;', "'").replaceAll('&quot;', '"')
  .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();

const kinds = {
  feature: { route: app, tag: 'h2', end: '</div>' },
  faq: { route: app, tag: 'summary', end: '</details>' },
  support: { route: support, tag: 'h2', end: '</section>' },
  guide: { route: guide, tag: 'h2', end: '</section>' },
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
/** The parts of a text between full stops, question marks and semicolons. */
const statements = text => text.split(/(?<=[.?!;])\s/);
const namesOlder = statement => /\b0\.(?:\d|1[0-2])\.\d+/.test(statement);
/** What a text says of the current version: without the statements that name an older one. */
const currentOnly = text => statements(text).filter(statement => !namesOlder(statement)).join(' ');
const has = (text, fact) => fact instanceof RegExp ? fact.test(text) : text.includes(fact);
function assertFacts(text, facts, where) {
  assert.ok(facts.length > 0, `${where}: no facts to check`);
  for (const fact of facts) assert.ok(has(text, fact), `${where} lost ${fact}`);
}
/** Each comparison: a current statement, then at once the statement about 0.12.0. */
function assertComparisons(text, pairs, where) {
  const list = statements(text);
  for (const [name, now, then] of pairs) {
    const found = list.some((statement, index) => then.test(statement) && statement.includes(previous)
      && list.slice(Math.max(index - 2, 0), index).some(before => now.test(before) && !namesOlder(before)));
    assert.ok(found, `${where} has no ${previous} comparison beside the current ${name}`);
  }
}

const setting = 'Settings › My Schedule › Double-click on an event';
const hoursSetting = 'Settings › My Schedule › Day and Week';
const banner = 'Titles hidden · H to show';
const dropped = ['schedule.doubleClick', 'schedule.dayStartsAt', 'schedule.hoursShown'];
const labels = ['↩ Open', '↩ Run', '↩ Switch to', '↩ Copy', '↩ Toggle', '↩ Show error'];
const thanks = ['Pavel Alay', 'pull request #146'];
const copy = {
  en: {
    compare: {
      double: ['double-click', /double-click.*opens the event in Calendar|opens the event in Calendar/i, /in 0\.12\.0 it opened the details/i],
      hours: ['hours', /keeps its height and place from week to week/, /in 0\.12\.0 (?:the hours stretched to fit the events|they did not scroll: they showed 9:00 to 18:00, stretched to fit the events)/i],
      titles: ['hidden-title sign', /crossed-out eye/, /line/],
    },
    current: [
      ['feature', `Ting ${latest}:`, ['double', 'hours', 'titles'], [
        'open with 9:00 to midnight and scroll through all 24 hours', 'keeps its height and place from week to week', '↑ 2 or ↓ 1 at the top or bottom edge of a day',
        'wholly out of view', 'scrolls to the nearest one without opening it', 'A double-click opens the event in Calendar', 'now Space does that', setting, 'join the meeting instead',
        'a crossed-out eye appears beside the title and nothing moves', 'right pane can be made wider or narrower', ...labels, ...thanks]],
      ['faq', 'Which views and keys does My Schedule have?</', [], [
        'In 0.18.0', 'T also brings back the hours they open with', 'Space opens the details of an event, Return joins its meeting, and a double-click opens it in Calendar', '⌘↑ and ⌘↓ go to the first and the last one']],
      ['faq', 'Can I hide event titles in My Schedule?</', ['titles'], [
        'In 0.18.0', 'nothing moves', 'A crossed-out eye beside the title of every view', '⌘O and a double-click set to Calendar do nothing then, since Calendar would show the event']],
      ['faq', 'What does a double-click on an event do in My Schedule?</', ['double'], [
        'It opens the event in Calendar', 'now Space does that', `To join the meeting with a double-click instead, choose that in ${setting}`, 'Return joins the meeting',
        'While titles are hidden with H, a double-click set to Calendar does nothing, just like ⌘O, since Calendar would show the event']],
      ['faq', 'Which hours do Day and Week show, and where are the other events?</', ['hours'], [
        'open with 9:00 to midnight and scroll through all 24 hours', hoursSetting, 'T brings these hours back', 'top and bottom edges of each day', '↑ 2 or ↓ 1', 'wholly out of view',
        'also those behind the all-day events', 'A click scrolls to the nearest one and opens nothing', 'only a direction and a count, never a title']],
      ['support', `Ting ${latest}:`, ['double', 'hours', 'titles'], [
        'it opens the event in Calendar', 'now Space does that', 'Return still joins the meeting', setting, 'after H, a double-click set to Calendar does nothing, just like ⌘O', 'If you set it to join, it still joins',
        'open with 9:00 to midnight and scroll through all 24 hours', 'An hour keeps its height and place from week to week', hoursSetting, 'from 6 to 24', 'T also brings these hours back',
        'each day column has its own marks', '↑ 2 at the top edge', 'also behind the all-day events', '↓ 1 at the bottom edge', 'An event you can see in part does not count',
        'scrolls to the nearest of these events and opens nothing', 'only a direction and a count, also in tooltips and for VoiceOver', 'a crossed-out eye beside the title of the view', 'The place of the eye is always kept',
        'each “Busy” takes the lines of its event', 'drag the line beside it to make it wider or narrower', 'a double-click on the line brings its own width back',
        'the pane lists the selected day when no event is selected', 'at most two rows', '“+2 more”', 'there or in Month, lists the day in the pane', 'free time looks like an event', 'with its start and length',
        'the box at the top still says whether you are free', 'With no more events today, the box names the next one', 'The small month marks the day the list is scrolled to', 'the other views open on that day',
        'Today is amber in the list', 'Scrolling the list redraws less', 'Month has a dot for each event of a day', 'Year now lists all-day events', '⌘↑ and ⌘↓ go to its first and last event',
        '⌘↓ from an all-day event goes to the first timed event', 'are toasts', 'They name neither the event nor the meeting service', ...labels, 'The footer, the ⌘K list and VoiceOver name the same action',
        'What Return does has not changed', ...thanks]],
      ['support', 'My Schedule: views, keys and hidden titles</', [], [
        'This section describes 0.18.0', 'T also brings back the hours they open with', '⌘↑ and ⌘↓ go to the first and the last event', 'its list has all-day events too', hoursSetting, 'opens nothing',
        'Space on an event shows its place', '⌘O or a double-click opens the event in Calendar', setting, 'brings its own width back', 'a crossed-out eye beside the title, which every view shows then',
        '⌘O and a double-click set to Calendar do nothing then']],
      ['guide', 'Built into Ting: My Schedule</', ['double', 'hours', 'titles'], [
        'about 0.18.0', 'open with 9:00 to midnight and scroll through all 24 hours', hoursSetting, '↑ 2 or ↓ 1', 'behind the all-day events', 'scrolls to the nearest one and opens nothing',
        /Space on an event shows its details/, 'A double-click opens the event in Calendar', setting, 'make the pane wider or narrower', 'list the selected day', 'at most two rows of all-day events',
        'A crossed-out eye beside the title of every view', 'in a place always kept for it', /⌘O and a double-click set to Calendar do nothing/, 'Messages are toasts']],
    ],
    drops: /when 0\.12\.0 saves them it drops/,
    history: [
      ['feature', 'Ting 0.12.0:', ['Space or a double-click opens the details of an event', 'Day (D) is now an hour grid of one to five days', 'H hides everything but the time']],
      ['support', 'Ting 0.12.0:', ['A double-click now opens the details of an event; Return or the button in the details joins the meeting', 'Year no longer marks days with events']],
      ['feature', 'Ting 0.11.0:', ['Swap Keyboard Layouts is new in the App Gallery', 'A micro-app can now name its author']],
      ['support', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['feature', 'Ting 0.10.0:', ['In 0.10.0 and 0.11.0, My Schedule has four views', 'It starts in Week', 'hide event titles until Ting quits']],
      ['support', 'Ting 0.10.0:', ['This section describes only 0.10.0 and 0.11.0', 'a new Ting starts with titles visible', 'click a date, or press Return, to open it in Day']],
    ],
    onlyCurrent: [/↑ 2|↓ 1/, /double-click[^.]*Calendar/i, /crossed-out eye/i, /9:00/, /#146/, /Double-click on an event/, /↩ /],
    upcoming: [/not (?:yet )?released/i, /coming (?:next|soon)/i, /(?:next|upcoming|future) (?:version|release)/i, /(?:Day and Week|double-click|crossed-out eye|launcha row|\bmarks?)\b[^.;]* will /i],
    wasUpcoming: ['Not released yet: this comes in the next version of Ting, after 0.12.0.', 'This is not released yet.', 'Coming next: what will change in My Schedule',
      'The next version will show a crossed-out eye instead of that line', 'Day and Week will open with 9:00 to midnight', 'A double-click will open the event in Calendar', 'the selected launcha row will show what Return does'],
  },
  ru: {
    compare: {
      double: ['double-click', /открывает событие в Календаре/i, /в 0\.12\.0 он открывал подробности/i],
      hours: ['hours', /место каждого часа не меняются от недели к неделе/, /в 0\.12\.0 (?:часы растягивались под события|они не прокручивались: показывали время с 9:00 до 18:00 и растягивали его под события)/i],
      titles: ['hidden-title sign', /перечёркнутый глаз/, /строка/],
    },
    current: [
      ['feature', `Ting ${latest}:`, ['double', 'hours', 'titles'], [
        'открываются с 9:00 до полуночи и прокручиваются на все 24 часа', 'высота и место каждого часа не меняются от недели к неделе', '↑ 2 или ↓ 1 у верхнего или нижнего края дня',
        'совсем не видно', 'прокручивает к ближайшему и не открывает его', 'Двойной щелчок открывает событие в Календаре', 'теперь их показывает пробел', setting, 'выбрать подключение к встрече',
        'рядом с заголовком появляется перечёркнутый глаз и ничего не сдвигается', 'Правую панель можно сделать шире или уже', ...labels, ...thanks]],
      ['faq', 'Какие виды и клавиши есть в My Schedule?</', [], [
        'В версии 0.18.0', 'T ещё и возвращает часы, с которых они открываются', 'Пробел открывает подробности события, Return подключает к встрече, а двойной щелчок открывает событие в Календаре', '⌘↑ и ⌘↓ переходят к первому и последнему']],
      ['faq', 'Можно ли скрыть названия событий в My Schedule?</', ['titles'], [
        'В версии 0.18.0', 'ничего не сдвинется', 'в каждом виде говорит перечёркнутый глаз рядом с заголовком', '⌘O и двойной щелчок, настроенный на Календарь, в это время ничего не делают: Календарь показал бы событие']],
      ['faq', 'Что делает двойной щелчок по событию в My Schedule?</', ['double'], [
        'Открывает событие в Календаре', 'теперь их открывает пробел', `Если двойной щелчок должен подключать к встрече, выберите это в ${setting}`, 'Return подключает к встрече',
        'Пока названия скрыты клавишей H, двойной щелчок, настроенный на Календарь, ничего не делает, как и ⌘O: Календарь показал бы событие']],
      ['faq', 'Какие часы показывают Day и Week и где остальные события?</', ['hours'], [
        'открываются с 9:00 до полуночи и прокручиваются на все 24 часа', hoursSetting, 'T возвращает к этим часам', 'У верхнего и нижнего края каждого дня', '↑ 2 или ↓ 1', 'совсем не видно',
        'в том числе за событиями на весь день', 'Щелчок прокручивает к ближайшему и ничего не открывает', 'только направление и число, названий в них нет']],
      ['support', `Ting ${latest}:`, ['double', 'hours', 'titles'], [
        'Двойной щелчок открывает событие в Календаре', 'теперь их открывает пробел', 'К встрече по-прежнему подключает Return', setting, 'после H двойной щелчок, настроенный на Календарь, ничего не делает, как и ⌘O', 'он работает и тогда',
        'открываются с 9:00 до полуночи и прокручиваются на все 24 часа', 'Высота и место каждого часа не меняются от недели к неделе', hoursSetting, 'от 6 до 24', 'T тоже возвращает к этим часам',
        'у каждой колонки дня свои отметки', '↑ 2 у верхнего края', 'в том числе за событиями на весь день', '↓ 1 у нижнего', 'Событие, которое видно хотя бы частично, не считается',
        'прокручивает к ближайшему из этих событий и ничего не открывает', 'только направление и число, в том числе в подсказках и для VoiceOver', 'перечёркнутый глаз рядом с заголовком вида', 'Место для глаза занято всегда',
        'каждый блок «Busy» занимает столько же строк, сколько его событие', 'чтобы сделать панель шире или уже', 'двойной щелчок по линии возвращает обычную ширину',
        'список событий выбранного дня, если событие не выбрано', 'не больше двух строк', '«+2 more»', 'там или в Month, открывает список дня в панели', 'свободное время выглядит как событие', 'с началом и длительностью',
        'блок наверху всё равно говорит, свободны ли вы', 'Когда событий на сегодня больше нет, блок называет следующее', 'Маленький месяц отмечает день, до которого прокручен список', 'другие виды открываются на этом дне',
        'Сегодняшний день в списке янтарный', 'При прокрутке списка перерисовывается меньше', 'есть точка для каждого события', 'Year теперь показывает в списке события на весь день', '⌘↑ и ⌘↓ переходят к первому и последнему событию',
        '⌘↓ с события на весь день переходит к первому событию со временем', 'теперь всплывают', 'Они не называют ни событие, ни сервис встречи', ...labels, 'То же действие называют нижняя строка, список ⌘K и VoiceOver',
        'Само действие Return не изменилось', ...thanks]],
      ['support', 'My Schedule: виды, клавиши и скрытые названия</', [], [
        'Этот раздел описывает 0.18.0', 'T ещё и возвращает часы, с которых они открываются', '⌘↑ и ⌘↓ переходят к первому и последнему событию', 'в его списке есть и события на весь день', hoursSetting, 'ничего не открывает',
        'пробел на событии показывает место', '⌘O или двойной щелчок открывает событие в Календаре', setting, 'возвращает обычную ширину', 'перечёркнутый глаз рядом с заголовком — его тогда показывает каждый вид',
        '⌘O и двойной щелчок, настроенный на Календарь, в это время ничего не делают']],
      ['guide', 'Встроено в Ting: My Schedule</', ['double', 'hours', 'titles'], [
        'о версии 0.18.0', 'открываются с 9:00 до полуночи и прокручиваются на все 24 часа', hoursSetting, '↑ 2 или ↓ 1', 'за событиями на весь день', 'прокручивает к ближайшему и ничего не открывает',
        /Пробел на событии показывает подробности/, 'Двойной щелчок открывает событие в Календаре', setting, 'сделать панель шире или уже', 'список выбранного дня', 'не больше двух строк',
        'в каждом виде говорит перечёркнутый глаз рядом с заголовком', 'место для него занято всегда', /⌘O и двойной щелчок, настроенный на Календарь, ничего не делают/, 'Сообщения всплывают']],
    ],
    drops: /0\.12\.0 при сохранении теряет/,
    history: [
      ['feature', 'Ting 0.12.0:', ['Пробел или двойной щелчок открывает подробности события', 'Day (D) — теперь почасовая сетка на 1–5 дней', 'H скрывает всё, кроме времени']],
      ['support', 'Ting 0.12.0:', ['Двойной щелчок теперь открывает подробности события, а к встрече подключает Return или кнопка в подробностях', 'Year больше не отмечает дни с событиями']],
      ['feature', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['support', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['feature', 'Ting 0.10.0:', ['В версиях 0.10.0 и 0.11.0 в My Schedule четыре вида', 'Сначала открывается Week', 'до выхода из Ting']],
      ['support', 'Ting 0.10.0:', ['Этот раздел описывает только 0.10.0 и 0.11.0', 'новый запуск Ting начинается с видимыми названиями', 'щёлкните дату или нажмите Return, чтобы открыть её в Day']],
    ],
    onlyCurrent: [/↑ 2|↓ 1/, /двойной щелчок[^.]*Календар/i, /перечёркнутый глаз/i, /9:00/, /#146/, /Double-click on an event/, /↩ /],
    upcoming: [/ещё не выпущен/i, /не выпущен[оа]?(?![а-яё])/i, /(?:^|[^а-яё])скоро:/i, /(?:следующ|будущ)[а-яё]+ (?:верси|релиз)/i, /буд(?:ет|ут) (?:открывать|прокручивать|показывать|отмечать|подключать)/i, /(?:заменит|появится) перечёркнутый глаз/i, /строка launcha заранее покажет/i],
    wasUpcoming: ['Ещё не выпущено: это появится в следующей версии Ting, после 0.12.0.', 'Это ещё не выпущено.', 'Скоро: что изменится в My Schedule', 'В следующей версии вместо этой надписи будет перечёркнутый глаз',
      'Day и Week будут открываться с 9:00 до полуночи', 'Двойной щелчок будет открывать событие в Календаре', 'выбранная строка launcha заранее покажет, что сделает Return', 'строку текста заменит перечёркнутый глаз'],
  },
  uk: {
    compare: {
      double: ['double-click', /відкриває подію в Календарі/i, /у 0\.12\.0 воно відкривало подробиці/i],
      hours: ['hours', /місце кожної години не змінюються від тижня до тижня/, /у 0\.12\.0 (?:години розтягувалися під події|вони не прокручувалися: показували час з 9:00 до 18:00 і розтягували його під події)/i],
      titles: ['hidden-title sign', /перекреслене око/, /рядок/],
    },
    current: [
      ['feature', `Ting ${latest}:`, ['double', 'hours', 'titles'], [
        'відкриваються з 9:00 до опівночі й прокручуються на всі 24 години', 'висота й місце кожної години не змінюються від тижня до тижня', '↑ 2 або ↓ 1 біля верхнього чи нижнього краю дня',
        'зовсім не видно', 'прокручує до найближчої та не відкриває її', 'Подвійне клацання відкриває подію в Календарі', 'тепер їх показує пробіл', setting, 'вибрати під’єднання до зустрічі',
        'поруч із заголовком з’являється перекреслене око й ніщо не зсувається', 'Праву панель можна зробити ширшою або вужчою', ...labels, ...thanks]],
      ['faq', 'Які вигляди та клавіші є в My Schedule?</', [], [
        'У версії 0.18.0', 'T ще й повертає години, з яких вони відкриваються', 'Пробіл відкриває подробиці події, Return під’єднує до зустрічі, а подвійне клацання відкриває подію в Календарі', '⌘↑ і ⌘↓ переходять до першої та останньої']],
      ['faq', 'Чи можна приховати назви подій у My Schedule?</', ['titles'], [
        'У версії 0.18.0', 'ніщо не зсунеться', 'в кожному вигляді каже перекреслене око поруч із заголовком', '⌘O і подвійне клацання, налаштоване на Календар, у цей час нічого не роблять: Календар показав би подію']],
      ['faq', 'Що робить подвійне клацання на події в My Schedule?</', ['double'], [
        'Відкриває подію в Календарі', 'тепер їх відкриває пробіл', `Якщо подвійне клацання має під’єднувати до зустрічі, виберіть це в ${setting}`, 'Return під’єднує до зустрічі',
        'Поки назви приховано клавішею H, подвійне клацання, налаштоване на Календар, нічого не робить, як і ⌘O: Календар показав би подію']],
      ['faq', 'Які години показують Day і Week і де решта подій?</', ['hours'], [
        'відкриваються з 9:00 до опівночі й прокручуються на всі 24 години', hoursSetting, 'T повертає до цих годин', 'Біля верхнього й нижнього краю кожного дня', '↑ 2 або ↓ 1', 'зовсім не видно',
        'також за подіями на весь день', 'Клацання прокручує до найближчої й нічого не відкриває', 'лише напрямок і число, назв у них немає']],
      ['support', `Ting ${latest}:`, ['double', 'hours', 'titles'], [
        'Подвійне клацання відкриває подію в Календарі', 'тепер їх відкриває пробіл', 'До зустрічі, як і раніше, під’єднує Return', setting, 'після H подвійне клацання, налаштоване на Календар, нічого не робить, як і ⌘O', 'воно працює й тоді',
        'відкриваються з 9:00 до опівночі й прокручуються на всі 24 години', 'Висота й місце кожної години не змінюються від тижня до тижня', hoursSetting, 'від 6 до 24', 'T теж повертає до цих годин',
        'кожна колонка дня має власні позначки', '↑ 2 біля верхнього краю', 'також за подіями на весь день', '↓ 1 біля нижнього', 'Подія, яку видно хоча б частково, не рахується',
        'прокручує до найближчої з цих подій і нічого не відкриває', 'лише напрямок і число, також у підказках і для VoiceOver', 'перекреслене око поруч із заголовком вигляду', 'Місце для ока зайняте завжди',
        'кожен блок «Busy» займає стільки ж рядків, скільки його подія', 'щоб зробити панель ширшою або вужчою', 'подвійне клацання на лінії повертає звичайну ширину',
        'список подій вибраного дня, якщо подію не вибрано', 'не більше двох рядків', '«+2 more»', 'там або в Month, відкриває список дня в панелі', 'вільний час виглядає як подія', 'з початком і тривалістю',
        'блок угорі все одно каже, чи ви вільні', 'Коли подій на сьогодні більше немає, блок називає наступну', 'Маленький місяць позначає день, до якого прокручено список', 'інші вигляди відкриваються на цьому дні',
        'Сьогоднішній день у списку бурштиновий', 'Під час прокручування списку перемальовується менше', 'має крапку для кожної події', 'Year тепер показує у списку події на весь день', '⌘↑ і ⌘↓ переходять до першої та останньої події',
        '⌘↓ з події на весь день переходить до першої події з часом', 'тепер спливають', 'Вони не називають ні події, ні сервісу зустрічі', ...labels, 'Ту саму дію називають нижній рядок, список ⌘K і VoiceOver',
        'Сама дія Return не змінилася', ...thanks]],
      ['support', 'My Schedule: вигляди, клавіші та приховані назви</', [], [
        'Цей розділ описує 0.18.0', 'T ще й повертає години, з яких вони відкриваються', '⌘↑ і ⌘↓ переходять до першої та останньої події', 'в його списку є й події на весь день', hoursSetting, 'нічого не відкриває',
        'пробіл на події показує місце', '⌘O або подвійне клацання відкриває подію в Календарі', setting, 'повертає звичайну ширину', 'перекреслене око поруч із заголовком — його тоді показує кожен вигляд',
        '⌘O і подвійне клацання, налаштоване на Календар, у цей час нічого не роблять']],
      ['guide', 'Вбудовано в Ting: My Schedule</', ['double', 'hours', 'titles'], [
        'про версію 0.18.0', 'відкриваються з 9:00 до опівночі й прокручуються на всі 24 години', hoursSetting, '↑ 2 або ↓ 1', 'за подіями на весь день', 'прокручує до найближчої й нічого не відкриває',
        /Пробіл на події показує подробиці/, 'Подвійне клацання відкриває подію в Календарі', setting, 'зробити панель ширшою або вужчою', 'список вибраного дня', 'не більше двох рядків',
        'в кожному вигляді каже перекреслене око поруч із заголовком', 'місце для нього зайняте завжди', /⌘O і подвійне клацання, налаштоване на Календар, нічого не роблять/, 'Повідомлення спливають']],
    ],
    drops: /0\.12\.0 під час збереження втрачає/,
    history: [
      ['feature', 'Ting 0.12.0:', ['Пробіл або подвійне клацання відкриває подробиці події', 'Day (D) — тепер погодинна сітка на 1–5 днів', 'H приховує все, крім часу']],
      ['support', 'Ting 0.12.0:', ['Подвійне клацання тепер відкриває подробиці події, а до зустрічі під’єднує Return або кнопка в подробицях', 'Year більше не позначає дні з подіями']],
      ['feature', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['support', 'Ting 0.11.0:', ['Swap Keyboard Layouts']],
      ['feature', 'Ting 0.10.0:', ['У версіях 0.10.0 і 0.11.0 My Schedule має чотири вигляди', 'Спочатку відкривається Week', 'до виходу з Ting']],
      ['support', 'Ting 0.10.0:', ['Цей розділ описує лише 0.10.0 і 0.11.0', 'новий запуск Ting починається з видимими назвами', 'клацніть дату або натисніть Return, щоб відкрити її в Day']],
    ],
    onlyCurrent: [/↑ 2|↓ 1/, /подвійне клацання[^.]*Календар/i, /перекреслене око/i, /9:00/, /#146/, /Double-click on an event/, /↩ /],
    upcoming: [/ще не випущен/i, /не випущен[оа]?(?![а-яіїєґ])/i, /незабаром:/i, /(?:наступн|майбутн)[а-яіїєґ]+ (?:версі|реліз)/i, /(?:відкриватим|прокручуватим|робитим|показуватим)(?:е|уть)/i, /(?:замінить|з’явиться) перекреслене око/i, /рядок launcha заздалегідь покаже/i],
    wasUpcoming: ['Ще не випущено: це з’явиться в наступній версії Ting, після 0.12.0.', 'Це ще не випущено.', 'Незабаром: що зміниться в My Schedule', 'У наступній версії замість цього напису буде перекреслене око',
      'Day і Week відкриватимуться з 9:00 до опівночі', 'Подвійне клацання відкриватиме подію в Календарі', 'вибраний рядок launcha заздалегідь покаже, що зробить Return', 'рядок тексту замінить перекреслене око'],
  },
};

for (const locale of locales) {
  const { compare, current, drops, history, onlyCurrent } = copy[locale];

  for (const [kind, heading, comparisons, facts] of current) test(`${locale} ${kind} «${heading.replace('</', '')}» describes ${latest}`, async () => {
    const where = `${locale}: the ${kind} block «${heading}»`;
    const text = await block(locale, kind, heading);
    assertFacts(currentOnly(text), facts, where);
    assertComparisons(text, comparisons.map(name => compare[name]), where);
    assert.ok(!currentOnly(text).includes(banner), `${where} gives the line of ${previous} as the current one`);
  });

  test(`${locale}: the ${latest} support section names the settings that ${previous} drops`, async () => {
    const text = await block(locale, 'support', `Ting ${latest}:`);
    const statement = text.search(drops);
    assert.ok(statement >= 0, `${locale}: no statement about settings dropped by ${previous}`);
    for (const key of dropped) assert.ok(text.slice(statement).includes(key), `${locale}: ${key}`);
  });

  for (const [kind, heading, facts] of history) test(`${locale} ${kind} «${heading}» keeps the behavior of its version`, async () => {
    const where = `${locale}: the ${kind} block «${heading}»`;
    const text = await block(locale, kind, heading);
    assertFacts(text, facts, where);
    for (const pattern of onlyCurrent) assert.doesNotMatch(text, pattern, `${where} has the behavior of ${latest}`);
  });

  test(`${locale}: history alone does not satisfy the current checks`, async () => {
    const old = [];
    for (const [kind, heading] of history) old.push(await block(locale, kind, heading));
    for (const [kind, heading, , facts] of current) {
      const text = await block(locale, kind, heading);
      const comparisons = statements(text).filter(namesOlder).join(' ');
      assert.throws(() => assertFacts(currentOnly(`${old.join(' ')} ${comparisons}`), facts, heading), `${locale}: history passes for «${heading}»`);
    }
    for (const [name, ...pair] of Object.values(compare)) {
      assert.throws(() => assertComparisons(old.join(' '), [[name, ...pair]], locale), `${locale}: history passes for the ${name} comparison`);
    }
  });

  test(`${locale}: Ting ${announced} is the first feature and the first support section`, async () => {
    const first = { [app]: /<section class="features wrap"><div><span class="index">01<\/span><h2>([^<]*)/, [support]: /<h1>.*?<h2>([^<]*)/s };
    for (const [route, pattern] of Object.entries(first)) {
      const html = await page(locale, route);
      assert.ok(html.match(pattern)?.[1].startsWith(`Ting ${announced}: `), `${locale} ${route} leads with «${html.match(pattern)?.[1]}»`);
      const order = [...html.matchAll(/<h2>Ting (\d+\.\d+\.\d+):/g)].map(match => match[1]);
      assert.deepEqual(order.slice(0, 9), [announced, '0.17.0', '0.16.1', '0.16.0', '0.15.0', '0.14.0', '0.13.1', latest, previous], `${locale} ${route}: the order of the releases`);
    }
  });

  test(`${locale}: no text calls the current My Schedule or launcha upcoming`, async () => {
    const { upcoming, wasUpcoming } = copy[locale];
    // The patterns still find the words the site used before the release.
    for (const sample of wasUpcoming) assert.ok(upcoming.some(pattern => pattern.test(sample)), `${locale}: nothing finds «${sample}»`);
    for (const pattern of upcoming) assert.ok(wasUpcoming.some(sample => pattern.test(sample)), `${locale}: ${pattern} finds no sample`);
    const texts = {};
    for (const file of ['apps/ting.ts', 'guides/ting.ts']) {
      const source = await readFile(new URL(`../src/data/${file}`, import.meta.url), 'utf8');
      const start = source.indexOf(`\n  ${locale}: {`), end = source.indexOf('\n  },', start);
      assert.ok(start > 0 && end > start, `${file}: no ${locale} copy`);
      // One entry a line: only those about My Schedule or launcha.
      // An entry that opens as news for after the newest release is about later changes, not about the current version.
      const lines = source.slice(start, end).split('\n').filter(line => /My Schedule|launcha|Day (?:and|и|і) Week/.test(line) && !later[locale].test(line));
      assert.ok(lines.length > 0, `${file}: no ${locale} text about My Schedule`);
      for (const [index, line] of lines.entries()) texts[`src/data/${file} ${locale} ${index}`] = line;
    }
    for (const [kind, heading] of current) texts[`${kind} «${heading}»`] = await block(locale, kind, heading);
    for (const [where, text] of Object.entries(texts)) for (const pattern of upcoming) {
      assert.doesNotMatch(text, pattern, `${where} still calls ${latest} upcoming`);
    }
  });
}

test('the announced version is released, and the snapshot agrees with the pages', async () => {
  const feed = await readFile(new URL('apps/ting/appcast.xml', dist), 'utf8');
  const released = feed.match(/sparkle:shortVersionString>([^<]+)</)?.[1];
  assert.ok(released, 'the Ting feed has no version');
  const pages = {};
  for (const locale of locales) for (const route of [app, support]) pages[`${locale} ${route}`] = await page(locale, route);
  // The feed comes from the latest GitHub release at build time. Only a version it has may follow the latest
  // one here, so a real release does not stop the site's Deploy before its own copy lands.
  for (const [path, html] of Object.entries(pages)) {
    const { state, newest } = feedAnnouncement('Ting', released, { [path]: html });
    assert.ok([announced, released].includes(newest), `${path} announces Ting ${newest}, which is not released`);
    assert.ok(state === 'announced' || state === 'pending', `${path} announces Ting ${newest}, but the feed has ${released}`);
    assert.equal(feedAnnouncement('Ting', announced, { [path]: html }).state, 'announced', `${path} does not announce Ting ${announced}`);
    if (released !== newest) assert.equal(state, 'pending', `${path} is ahead of the feed`);
  }
  const { releases, installation } = JSON.parse(await readFile(new URL('../src/data/public-repos.json', import.meta.url), 'utf8'));
  const published = releases.ting.tag.replace(/^v/, '');
  // The Deploy syncs the snapshot before it builds; until then it may stay at the release before.
  assert.ok([previous, latest, announced, released].includes(published), `the snapshot publishes Ting ${published}`);
  assert.ok(releases.ting.url.endsWith(`/releases/tag/v${published}`), `the snapshot links to ${releases.ting.url}`);
  assert.equal(installation.ting.archive.version, published, 'the snapshot offers another archive');
  for (const locale of locales) {
    const shown = pages[`${locale} ${app}`].match(/<div class="window-strip">.*?<span class="mono">([^<]+)<\/span>/s)?.[1];
    assert.equal(shown?.replace(/^v/, ''), published, `${locale}: the Ting window shows another version`);
  }
});
