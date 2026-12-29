import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// The Spotlight answer of the Ting FAQ: what launcha does today, and the preview of Return's action that
// comes after 0.12.0. Facts and labels come from Ting's README and LaunchaReturnAction.swift. When the
// version is out, its release Ticket removes the «not released» mark here and in the copy.
// The test reads the built pages in dist/, and only the one FAQ block.
const dist = new URL('../dist/', import.meta.url);
const plain = markup => markup.replace(/<[^>]*>/g, ' ').replaceAll('&#39;', "'").replaceAll('&quot;', '"')
  .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();

const copy = {
  en: {
    path: 'apps/ting/', question: 'How is it different from Spotlight?', mark: 'Not released yet, coming in the next version after 0.12.0:',
    current: [
      'selecta opens your fixed sequences without search', 'fast sequences skip the menu', 'app-name search, ranked by use through Ting',
      'Spotlight files appear below the apps for queries of three or more characters, or alone when no app matches',
      'Since 0.7.0 launcha also calculates: type 2*(3+4) and press Return to copy 14.',
    ],
    upcoming: [
      'the selected launcha row will show what Return does before you press it', 'An app or a file will show ↩ Open', 'a Shortcut ↩ Run',
      'an open window ↩ Switch to', 'a calculation ↩ Copy',
    ],
  },
  ru: {
    path: 'ru/apps/ting/', question: 'Чем отличается от Spotlight?', mark: 'Ещё не выпущено, появится в следующей версии после 0.12.0:',
    current: [
      'selecta открывает ваши постоянные последовательности без поиска', 'При быстром наборе меню не появляется',
      'launcha ищет приложения по имени и сортирует их по использованию через Ting',
      'Файлы из Spotlight появляются под приложениями для запросов от трёх символов, а если приложений нет — сразу',
      'С 0.7.0 launcha ещё и считает: наберите 2*(3+4) и нажмите Return, чтобы скопировать 14.',
    ],
    upcoming: [
      'выбранная строка launcha заранее покажет, что сделает Return', '↩ Open для приложения или файла',
      '↩ Run для команды из приложения «Команды» (Shortcuts)', '↩ Switch to для открытого окна', '↩ Copy для вычисления',
    ],
  },
  uk: {
    path: 'uk/apps/ting/', question: 'Чим відрізняється від Spotlight?', mark: 'Ще не випущено, з’явиться в наступній версії після 0.12.0:',
    current: [
      'selecta відкриває ваші сталі послідовності без пошуку', 'За швидкого набору меню не з’являється',
      'launcha шукає застосунки за назвою та сортує їх за використанням через Ting',
      'Файли зі Spotlight з’являються під застосунками для запитів від трьох символів, а якщо застосунків немає — одразу',
      'З 0.7.0 launcha ще й рахує: наберіть 2*(3+4) і натисніть Return, щоб скопіювати 14.',
    ],
    upcoming: [
      'вибраний рядок launcha заздалегідь покаже, що зробить Return', '↩ Open для застосунку або файлу',
      '↩ Run для команди із застосунку «Команди» (Shortcuts)', '↩ Switch to для відкритого вікна', '↩ Copy для обчислення',
    ],
  },
};

for (const [locale, { path, question, mark, current, upcoming }] of Object.entries(copy)) {
  test(`${locale}: the Spotlight answer previews Return's action as upcoming and keeps the current facts`, async () => {
    const html = await readFile(new URL(`${path}index.html`, dist), 'utf8');
    const blocks = [...html.matchAll(/<details\b[^>]*>[\s\S]*?<\/details>/g)].map(([markup]) => plain(markup))
      .filter(text => text.startsWith(question));
    assert.equal(blocks.length, 1, `${locale}: ${blocks.length} FAQ blocks «${question}»`);
    const parts = blocks[0].split(mark);
    assert.equal(parts.length, 2, `${locale}: the answer must say «${mark}» once`);
    const [before, after] = parts;
    for (const fact of current) assert.ok(before.includes(fact), `${locale}: the current part lacks «${fact}»`);
    for (const fact of upcoming) assert.ok(after.includes(fact), `${locale}: the upcoming part lacks «${fact}»`);
    assert.ok(!before.includes('↩'), `${locale}: the preview is described as already released`);
  });
}
