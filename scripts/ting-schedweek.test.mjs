import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// My Schedule views and hidden titles, described before their release. Facts come from the README
// and docs/releases/unreleased.md of bobuk-io/ting. The test reads only the built pages in dist/.
const dist = new URL('../dist/', import.meta.url);
const pathFor = (locale, route) => `${locale === 'en' ? '' : locale + '/'}${route}/index.html`;
const plain = markup => markup.replace(/<[^>]*>/g, ' ').replaceAll('&#39;', "'").replaceAll('&quot;', '"')
  .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&').replace(/\s+/g, ' ');

const app = 'apps/ting', support = 'apps/ting/support', guide = 'apps/ting/micro-apps';
// Each block is found by its heading and ends with its own container, so a fact elsewhere does not count.
const blocks = {
  feature: { route: app, tag: 'h2', end: '</div>' },
  faq: { route: app, tag: 'summary', end: '</details>' },
  support: { route: support, tag: 'h2', end: '</section>' },
  guide: { route: guide, tag: 'h2', end: '</section>' },
};
const statuses = /Accepted, Tentative, Pending (or|или|або) Declined/;

const facts = {
  en: {
    feature: {
      heading: 'Coming in the next release: My Schedule by day, week, month and year',
      unreleased: 'Not released yet.', views: 'four views: Day, Week, Month and Year', initial: 'It starts in Week',
      date: 'changing the view keeps the date', navigation: 'Back, Forward and Today move the period',
      year: 'Year shows all 12 months, and a click on a date opens it in Day', control: 'Press H in the panel or click Titles to hide event titles until Ting quits',
      boundary: 'only inside My Schedule: it hides nothing in selecta, Calendar or meeting apps', sharing: 'Ting does not detect screen sharing',
      statuses, reported: 'when Calendar reports it', travel: 'Travel time is not available.',
    },
    faq: {
      heading: 'Can I hide event titles in My Schedule?',
      unreleased: 'in the next release, which is not out yet', control: 'Press H in the panel, on any keyboard layout, or click Titles.',
      session: 'stay hidden when you change the view or date, refresh, or close and reopen the panel, until Ting quits', restart: 'after a restart they are visible again',
      sharing: 'Ting does not detect screen sharing', boundary: 'nothing is hidden in selecta, Calendar or meeting apps',
    },
    support: {
      heading: 'My Schedule in the next release: views and hidden titles',
      unreleased: 'ready but not released yet; the version you can install now does not have them', views: 'Views: Day, Week, Month and Year.',
      initial: 'After Ting starts, the panel opens in Week', reopen: 'later it opens on today in the view you used last', date: 'Changing the view keeps the date.',
      navigation: 'Back, Forward and Today move the selected day, week, month or year', arrows: '← and → move the date by a day',
      year: 'Year shows all 12 months', open: 'click a date, or press Return, to open it in Day',
      control: 'press H in the panel, on any keyboard layout, or click Titles', hidden: 'Titles, locations and calendar names are hidden',
      visible: 'times, calendar colors, statuses and the meeting service stay visible',
      session: 'through view and date changes, refreshes and closing and reopening the panel until Ting quits', restart: 'a new Ting starts with titles visible',
      only: 'Hiding works only inside My Schedule.', boundary: 'It hides nothing in selecta, which has its own Hide event titles in Selecta setting, and nothing in Calendar or meeting apps',
      sharing: 'Ting does not detect screen sharing', statuses, reported: 'when Calendar reports it for you', unknown: 'a missing or unknown status shows nothing',
      travel: 'Travel time is not available: macOS has no public way', guess: 'Ting shows none and does not guess it', readOnly: 'Ting never creates, edits or deletes events',
    },
    guide: {
      heading: 'Built into Ting: My Schedule',
      builtIn: 'built into Ting, not a micro-app', install: 'nothing to install from the gallery', unreleased: 'coming in the next release and are not released yet',
      day: 'Day The events of one date with useful free gaps.', week: 'Week The first view after Ting starts: seven day columns', month: 'Month A calendar grid', year: 'Year All 12 months',
      open: 'Click a date, or press Return, to open it in Day', date: 'Changing the view keeps the date.', navigation: 'Back, Forward and Today move the selected day, week, month or year', arrows: '← and → move the date by a day',
      control: 'in the panel or click Titles to hide event titles, locations and calendar names',
      session: 'through view and date changes, refreshes and closing and reopening the panel, until Ting quits', restart: 'After a restart titles are visible again.',
      boundary: 'only inside My Schedule: it hides nothing in selecta, Calendar or meeting apps', sharing: 'Ting does not detect screen sharing',
      statuses, reported: 'when Calendar reports it', travel: 'Travel time is not available: macOS gives apps no public way to read it', guess: 'Ting does not guess it',
      readOnly: 'Ting never creates, edits or deletes events', storage: 'it stores no event contents',
    },
  },
  ru: {
    feature: {
      heading: 'В следующем релизе: My Schedule по дням, неделям, месяцам и годам',
      unreleased: 'Ещё не выпущено.', views: 'четыре вида: Day, Week, Month и Year', initial: 'Сначала открывается Week',
      date: 'при смене вида дата сохраняется', navigation: 'Back, Forward и Today листают период',
      year: 'Year показывает все 12 месяцев, и щелчок по дате открывает её в Day', control: 'Нажмите H в панели или кнопку Titles, чтобы скрыть названия событий до выхода из Ting',
      boundary: 'только внутри My Schedule: в selecta, Календаре и приложениях для встреч ничего не скрывается', sharing: 'демонстрацию экрана Ting не распознаёт',
      statuses, reported: 'если его сообщает Календарь', travel: 'Время в пути недоступно.',
    },
    faq: {
      heading: 'Можно ли скрыть названия событий в My Schedule?',
      unreleased: 'в следующем релизе, который ещё не вышел', control: 'Нажмите H в панели при любой раскладке или кнопку Titles.',
      session: 'остаются скрытыми при смене вида и даты, обновлении, закрытии и повторном открытии панели, пока вы не выйдете из Ting', restart: 'после перезапуска они снова видны',
      sharing: 'до демонстрации экрана: Ting её не распознаёт', boundary: 'в selecta, Календаре и приложениях для встреч ничего не скрывается',
    },
    support: {
      heading: 'My Schedule в следующем релизе: виды и скрытые названия',
      unreleased: 'готовы, но ещё не выпущены: в версии, которую можно установить сейчас, их нет', views: 'Виды: Day, Week, Month и Year.',
      initial: 'После запуска Ting панель открывается в виде Week', reopen: 'на сегодняшнем дне в том виде, который вы выбрали последним', date: 'При смене вида дата сохраняется.',
      navigation: 'Back, Forward и Today листают выбранный день, неделю, месяц или год', arrows: '← и → сдвигают дату на день',
      year: 'Year показывает все 12 месяцев', open: 'щёлкните дату или нажмите Return, чтобы открыть её в Day',
      control: 'нажмите H в панели при любой раскладке или кнопку Titles', hidden: 'Скрываются названия, места и имена календарей',
      visible: 'время, цвета календарей, статусы и сервис встречи остаются видны',
      session: 'при смене вида и даты, обновлении, закрытии и повторном открытии панели, пока вы не выйдете из Ting', restart: 'новый запуск Ting начинается с видимыми названиями',
      only: 'Скрытие работает только внутри My Schedule.', boundary: 'ничего не скрывает в selecta, где есть своя настройка Hide event titles in Selecta, а также в Календаре и приложениях для встреч',
      sharing: 'Ting не распознаёт демонстрацию экрана', statuses, reported: 'если Календарь сообщает его для вас', unknown: 'если статуса нет или он неизвестен, не показывается ничего',
      travel: 'Время в пути недоступно: в macOS нет открытого способа', guess: 'Ting его не показывает и не угадывает', readOnly: 'Ting никогда не создаёт, не меняет и не удаляет события',
    },
    guide: {
      heading: 'Встроено в Ting: My Schedule',
      builtIn: 'встроенная в Ting, а не микро-приложение', install: 'устанавливать из галереи нечего', unreleased: 'появятся в следующем релизе и ещё не выпущены',
      day: 'Day События одной даты и полезные свободные окна.', week: 'Week Первый вид после запуска Ting: семь колонок дней', month: 'Month Сетка месяца', year: 'Year Все 12 месяцев',
      open: 'Щёлкните дату или нажмите Return, чтобы открыть её в Day', date: 'При смене вида дата сохраняется.', navigation: 'Back, Forward и Today листают выбранный день, неделю, месяц или год', arrows: '← и → сдвигают дату на день',
      control: 'в панели или кнопку Titles, чтобы скрыть названия событий, места и имена календарей',
      session: 'при смене вида и даты, обновлении, закрытии и повторном открытии панели, пока вы не выйдете из Ting', restart: 'После перезапуска названия снова видны.',
      boundary: 'только внутри My Schedule: в selecta, Календаре и приложениях для встреч ничего не скрывается', sharing: 'демонстрацию экрана Ting не распознаёт',
      statuses, reported: 'если его сообщает Календарь', travel: 'Время в пути недоступно: macOS не даёт приложениям открытого способа его прочитать', guess: 'Ting его не угадывает',
      readOnly: 'Ting никогда не создаёт, не меняет и не удаляет события', storage: 'не хранит их содержимое',
    },
  },
  uk: {
    feature: {
      heading: 'У наступному релізі: My Schedule за днями, тижнями, місяцями й роками',
      unreleased: 'Ще не випущено.', views: 'чотири вигляди: Day, Week, Month і Year', initial: 'Спочатку відкривається Week',
      date: 'під час зміни вигляду дата зберігається', navigation: 'Back, Forward і Today гортають період',
      year: 'Year показує всі 12 місяців, і клацання на даті відкриває її в Day', control: 'Натисніть H у панелі або кнопку Titles, щоб приховати назви подій до виходу з Ting',
      boundary: 'лише всередині My Schedule: у selecta, Календарі та застосунках для зустрічей нічого не приховується', sharing: 'демонстрацію екрана Ting не розпізнає',
      statuses, reported: 'якщо його повідомляє Календар', travel: 'Час у дорозі недоступний.',
    },
    faq: {
      heading: 'Чи можна приховати назви подій у My Schedule?',
      unreleased: 'у наступному релізі, який ще не вийшов', control: 'Натисніть H у панелі за будь-якої розкладки або кнопку Titles.',
      session: 'лишаються прихованими під час зміни вигляду й дати, оновлення, закриття та повторного відкриття панелі, доки ви не вийдете з Ting', restart: 'після перезапуску їх знову видно',
      sharing: 'до демонстрації екрана: Ting її не розпізнає', boundary: 'в selecta, Календарі та застосунках для зустрічей нічого не приховується',
    },
    support: {
      heading: 'My Schedule у наступному релізі: вигляди й приховані назви',
      unreleased: 'готові, але ще не випущені: у версії, яку можна встановити зараз, їх немає', views: 'Вигляди: Day, Week, Month і Year.',
      initial: 'Після запуску Ting панель відкривається у вигляді Week', reopen: 'на сьогоднішньому дні в тому вигляді, який ви вибрали останнім', date: 'Під час зміни вигляду дата зберігається.',
      navigation: 'Back, Forward і Today гортають вибраний день, тиждень, місяць або рік', arrows: '← і → зсувають дату на день',
      year: 'Year показує всі 12 місяців', open: 'клацніть дату або натисніть Return, щоб відкрити її в Day',
      control: 'натисніть H у панелі за будь-якої розкладки або кнопку Titles', hidden: 'Приховуються назви, місця та імена календарів',
      visible: 'час, кольори календарів, статуси й сервіс зустрічі лишаються видимими',
      session: 'під час зміни вигляду й дати, оновлення, закриття та повторного відкриття панелі, доки ви не вийдете з Ting', restart: 'новий запуск Ting починається з видимими назвами',
      only: 'Приховування працює лише всередині My Schedule.', boundary: 'нічого не приховує в selecta, де є власне налаштування Hide event titles in Selecta, а також у Календарі та застосунках для зустрічей',
      sharing: 'Ting не розпізнає демонстрацію екрана', statuses, reported: 'якщо Календар повідомляє його для вас', unknown: 'якщо статусу немає або він невідомий, не показується нічого',
      travel: 'Час у дорозі недоступний: у macOS немає відкритого способу', guess: 'Ting його не показує й не вгадує', readOnly: 'Ting ніколи не створює, не змінює й не видаляє події',
    },
    guide: {
      heading: 'Вбудовано в Ting: My Schedule',
      builtIn: 'вбудована в Ting, а не мікрозастосунок', install: 'встановлювати з галереї нічого', unreleased: 'з’являться в наступному релізі й ще не випущені',
      day: 'Day Події однієї дати й корисні вільні проміжки.', week: 'Week Перший вигляд після запуску Ting: сім колонок днів', month: 'Month Сітка місяця', year: 'Year Усі 12 місяців',
      open: 'Клацніть дату або натисніть Return, щоб відкрити її в Day', date: 'Під час зміни вигляду дата зберігається.', navigation: 'Back, Forward і Today гортають вибраний день, тиждень, місяць або рік', arrows: '← і → зсувають дату на день',
      control: 'у панелі або кнопку Titles, щоб приховати назви подій, місця та імена календарів',
      session: 'під час зміни вигляду й дати, оновлення, закриття та повторного відкриття панелі, доки ви не вийдете з Ting', restart: 'Після перезапуску назви знову видно.',
      boundary: 'лише всередині My Schedule: у selecta, Календарі та застосунках для зустрічей нічого не приховується', sharing: 'демонстрацію екрана Ting не розпізнає',
      statuses, reported: 'якщо його повідомляє Календар', travel: 'Час у дорозі недоступний: macOS не дає застосункам відкритого способу його прочитати', guess: 'Ting його не вгадує',
      readOnly: 'Ting ніколи не створює, не змінює й не видаляє події', storage: 'не зберігає їхній вміст',
    },
  },
};

const read = new Set();
let checked = 0;

for (const locale of ['en', 'ru', 'uk']) for (const [name, { route, tag, end }] of Object.entries(blocks)) {
  test(`${locale} ${route}: the My Schedule ${name} block states every fact of the next Ting release`, async () => {
    const path = pathFor(locale, route);
    const page = await readFile(new URL(path, dist), 'utf8');
    read.add(path);
    const { heading, ...required } = facts[locale][name];
    const start = page.indexOf(`<${tag}>${heading}</${tag}>`);
    assert.ok(start >= 0, `${path}: no block «${heading}»`);
    const text = plain(page.slice(start, page.indexOf(end, start)));
    for (const [fact, expected] of Object.entries(required)) {
      const found = expected instanceof RegExp ? expected.test(text) : text.includes(expected);
      assert.ok(found, `${path}: the ${name} block lost the fact «${fact}»: ${expected}`);
      checked++;
    }
    assert.doesNotMatch(text, /\d+\.\d+/, `${path}: the ${name} block must not name a release number before the release`);
    if (name === 'guide') {
      assert.ok(page.includes('<section id="my-schedule">'), `${path}: the guide section has no anchor`);
      assert.match(text, /\sH\s/, `${path}: the guide does not name the H key`);
    }
  });
}

test('the facts were read from all nine built Ting pages', () => {
  assert.equal(read.size, 9, `read only ${[...read].join(', ')}`);
  assert.ok(checked > 0, 'no fact was checked');
});
