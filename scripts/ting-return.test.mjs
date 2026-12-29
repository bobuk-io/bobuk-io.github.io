import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// The Spotlight answer of the Ting FAQ: what launcha does, and since 0.13.0 the action of Return on the
// selected result. Facts and labels come from Ting's README, docs/releases/v0.13.0.md and
// LaunchaReturnAction.swift.
// The test reads the built pages in dist/, and only the one FAQ block.
const dist = new URL('../dist/', import.meta.url);
const plain = markup => markup.replace(/<[^>]*>/g, ' ').replaceAll('&#39;', "'").replaceAll('&quot;', '"')
  .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();

const copy = {
  en: {
    path: 'apps/ting/', question: 'How is it different from Spotlight?', mark: 'Since 0.13.0 the selected launcha result says what Return will do before you press it:',
    current: [
      'selecta opens your fixed sequences without search', 'fast sequences skip the menu', 'app-name search, ranked by use through Ting',
      'Spotlight files appear below the apps for queries of three or more characters, or alone when no app matches',
      'Since 0.7.0 launcha also calculates: type 2*(3+4) and press Return to copy 14.',
    ],
    returns: [
      '↩ Open for an app, a file or a link', '↩ Run for a shortcut or a micro-app', '↩ Switch to for an open window',
      '↩ Copy for a calculation', '↩ Toggle for a widget', '↩ Show error for a micro-app file that does not work',
    ],
  },
  ru: {
    path: 'ru/apps/ting/', question: 'Чем отличается от Spotlight?', mark: 'С 0.13.0 выбранная строка launcha заранее показывает, что сделает Return:',
    current: [
      'selecta открывает ваши постоянные последовательности без поиска', 'При быстром наборе меню не появляется',
      'launcha ищет приложения по имени и сортирует их по использованию через Ting',
      'Файлы из Spotlight появляются под приложениями для запросов от трёх символов, а если приложений нет — сразу',
      'С 0.7.0 launcha ещё и считает: наберите 2*(3+4) и нажмите Return, чтобы скопировать 14.',
    ],
    returns: [
      '↩ Open для приложения, файла или ссылки', '↩ Run для команды из приложения «Команды» (Shortcuts) или микро-приложения', '↩ Switch to для открытого окна',
      '↩ Copy для вычисления', '↩ Toggle для виджета', '↩ Show error для файла микро-приложения, который не работает',
    ],
  },
  uk: {
    path: 'uk/apps/ting/', question: 'Чим відрізняється від Spotlight?', mark: 'З 0.13.0 вибраний рядок launcha заздалегідь показує, що зробить Return:',
    current: [
      'selecta відкриває ваші сталі послідовності без пошуку', 'За швидкого набору меню не з’являється',
      'launcha шукає застосунки за назвою та сортує їх за використанням через Ting',
      'Файли зі Spotlight з’являються під застосунками для запитів від трьох символів, а якщо застосунків немає — одразу',
      'З 0.7.0 launcha ще й рахує: наберіть 2*(3+4) і натисніть Return, щоб скопіювати 14.',
    ],
    returns: [
      '↩ Open для застосунку, файлу або посилання', '↩ Run для команди із застосунку «Команди» (Shortcuts) або мікрозастосунку', '↩ Switch to для відкритого вікна',
      '↩ Copy для обчислення', '↩ Toggle для віджета', '↩ Show error для файлу мікрозастосунку, який не працює',
    ],
  },
};

for (const [locale, { path, question, mark, current, returns }] of Object.entries(copy)) {
  test(`${locale}: the Spotlight answer names Return's action as released and keeps the other facts`, async () => {
    const html = await readFile(new URL(`${path}index.html`, dist), 'utf8');
    const blocks = [...html.matchAll(/<details\b[^>]*>[\s\S]*?<\/details>/g)].map(([markup]) => plain(markup))
      .filter(text => text.startsWith(question));
    assert.equal(blocks.length, 1, `${locale}: ${blocks.length} FAQ blocks «${question}»`);
    const parts = blocks[0].split(mark);
    assert.equal(parts.length, 2, `${locale}: the answer must say «${mark}» once`);
    const [before, after] = parts;
    for (const fact of current) assert.ok(before.includes(fact), `${locale}: the part before it lacks «${fact}»`);
    for (const fact of returns) assert.ok(after.includes(fact), `${locale}: the part about Return lacks «${fact}»`);
    assert.doesNotMatch(blocks[0], /not released|next version|не выпущен|следующей версии|не випущен|наступній версії/i, `${locale}: the answer calls Return's action upcoming`);
  });
}
