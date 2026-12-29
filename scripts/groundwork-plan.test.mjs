import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Groundwork's plan on the built home, app and support pages: View plan → summary → commands → Run, which
// comes after 0.1.0, next to the instructions of 0.1.0 itself, whose buttons say Fix. Labels come from the
// app's Localizable.strings. The release Ticket of that version drops the «not released» marks here and in the copy.
// Only Groundwork's own blocks of dist/ are read; the historical Fix label is allowed only next to «0.1.0».
const dist = new URL('../dist/', import.meta.url);
const plain = markup => markup.replace(/<[^>]*>/g, ' ').replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&#34;', '"')
  .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
const old = '0.1.0';

const copy = {
  en: {
    base: '', view: 'View plan', run: 'Run', cancel: 'Cancel', copyButton: 'Copy', fix: /\bFix\b/, mark: 'Not released yet, coming in the next version after 0.1.0',
    unreleased: 'not released yet', badge: 'next version', note: 'Not released yet. In 0.1.0 the button says Fix…, and the plan has no summary.',
    counts: '16 to go · 15 selected', byHand: 'by hand', caption: '16 of 27 checks remain, 15 are selected.', planTitle: 'Plan for 15 checks', selected: 'Selected: 15 of 16 remaining',
    places: ['As you 11', 'As administrator 2', 'In Ghostty 2', 'Afterwards 4'], administrator: 'Administrator rights: needed.', part: 'Your part: needed after Run.', admin: 'Steps as administrator',
    current: 'then press Fix, read the plan and press Run.', next: 'In the next version: View plan', onlyRun: 'only it starts the changes',
    summaryQuestion: 'What does the summary of the plan say?', summaryFacts: ['also the ones you unticked, the ones done by hand', 'these numbers overlap', 'Every command follows in full, with a Copy button'],
    selfQuestion: 'What will I have to do myself?', selfFacts: ['Touch ID or your password', 'an installer there may ask for your password by itself', 'you finish by hand', 'restart by themselves'],
    changeQuestion: 'What does it change without asking?', noChange: 'opening the plan, copying from it and Cancel change nothing',
    stays: 'A check stays open after Run', section: 'The plan in the next version', oldPlan: 'In 0.1.0 press Fix instead',
    shots: [['“Fix 15…”', '“Fix…”', '“Open” and “Mark done”'], ['“Fix 15 checks”', 'without a summary', 'Cancel and Run'], ['“Steps as administrator”', '“Done.”']],
  },
  ru: {
    base: 'ru/', view: 'Посмотреть план', run: 'Запустить', cancel: 'Отменить', copyButton: 'Копировать', fix: /«Исправить/, mark: 'Ещё не выпущено, появится в следующей версии после 0.1.0',
    unreleased: 'ещё не выпущенной', badge: 'следующая версия', note: 'Ещё не выпущено. В 0.1.0 кнопка называется «Исправить…», а сводки в плане нет.',
    counts: 'Осталось: 16 · выбрано: 15', byHand: 'вручную', caption: 'Осталось 16 пунктов из 27, выбрано 15.', planTitle: 'План для 15 проверок', selected: 'Выбрано: 15 из 16 оставшихся',
    places: ['От вашего имени 11', 'От имени администратора 2', 'В Ghostty 2', 'После этого 4'], administrator: 'Права администратора: нужны.', part: 'Ваше участие: понадобится после «Запустить».', admin: 'Шаги от имени администратора',
    current: 'нажмите «Исправить», прочитайте план и нажмите «Запустить».', next: 'В следующей версии: «Посмотреть план»', onlyRun: 'только она начинает изменения',
    summaryQuestion: 'Что говорит сводка плана?', summaryFacts: ['в том числе те, с которых вы сняли отметку, те, что делаются вручную', 'эти числа пересекаются', 'каждая команда целиком, с кнопкой «Копировать»'],
    selfQuestion: 'Что мне придётся сделать самому?', selfFacts: ['Touch ID или пароль', 'установщик там может сам спросить пароль', 'вы закончите вручную', 'перезапустятся сами'],
    changeQuestion: 'Что он меняет без спроса?', noChange: 'открытие плана, копирование из него и «Отменить» ничего не меняют',
    stays: 'Пункт не закрылся после «Запустить»', section: 'План в следующей версии', oldPlan: 'В 0.1.0 нажмите «Исправить»',
    shots: [['«Исправить: 15…»', '«Исправить…»', '«Открыть» и «Сделано»'], ['«Исправить проверки: 15»', 'без сводки', '«Отменить» и «Запустить»'], ['«Шаги от имени администратора»', '«Готово»']],
  },
  uk: {
    base: 'uk/', view: 'Переглянути план', run: 'Запустити', cancel: 'Скасувати', copyButton: 'Копіювати', fix: /«Виправити/, mark: 'Ще не випущено, з’явиться в наступній версії після 0.1.0',
    unreleased: 'ще не випущеній', badge: 'наступна версія', note: 'Ще не випущено. У 0.1.0 кнопка називається «Виправити…», а зведення у плані немає.',
    counts: 'Лишилося: 16 · вибрано: 15', byHand: 'вручну', caption: 'Лишилося 16 пунктів із 27, вибрано 15.', planTitle: 'План для 15 перевірок', selected: 'Вибрано: 15 з 16, що лишилися',
    places: ['Від вашого імені 11', 'Від імені адміністратора 2', 'У Ghostty 2', 'Після цього 4'], administrator: 'Права адміністратора: потрібні.', part: 'Ваша участь: знадобиться після «Запустити».', admin: 'Кроки від імені адміністратора',
    current: 'натисніть «Виправити», прочитайте план і натисніть «Запустити».', next: 'У наступній версії: «Переглянути план»', onlyRun: 'лише вона починає зміни',
    summaryQuestion: 'Що каже зведення плану?', summaryFacts: ['зокрема ті, з яких ви зняли позначку, ті, що робляться вручну', 'ці числа перетинаються', 'кожна команда повністю, з кнопкою «Копіювати»'],
    selfQuestion: 'Що мені доведеться зробити самостійно?', selfFacts: ['Touch ID або пароль', 'встановлювач там може сам запитати пароль', 'ви завершите вручну', 'перезапустяться самі'],
    changeQuestion: 'Що він змінює без запиту?', noChange: 'відкриття плану, копіювання з нього і «Скасувати» нічого не змінюють',
    stays: 'Пункт не закрився після «Запустити»', section: 'План у наступній версії', oldPlan: 'У 0.1.0 натисніть «Виправити»',
    shots: [['«Виправити: 15…»', '«Виправити…»', '«Відкрити» і «Зроблено»'], ['«Виправити перевірки: 15»', 'без зведення', '«Скасувати» та «Запустити»'], ['«Кроки від імені адміністратора»', '«Готово»']],
  },
};

const read = path => readFile(new URL(`${path}index.html`, dist), 'utf8');
/** The one match of `pattern`, as markup. */
function one(html, pattern, what) {
  const found = html.match(new RegExp(pattern, 'g')) ?? [];
  assert.equal(found.length, 1, `${what}: ${found.length} blocks`);
  return found[0];
}
const has = (text, facts, what) => { for (const fact of facts) assert.ok(text.includes(fact), `${what}: no «${fact}» in «${text}»`); };
function inOrder(text, facts, what) {
  let from = 0;
  for (const fact of facts) {
    const at = text.indexOf(fact, from);
    assert.ok(at >= 0, `${what}: no «${fact}» after the previous part in «${text}»`);
    from = at + fact.length;
  }
}
/** Every sentence with the old button names its version. */
function oldLabelIsDated(text, c, what) {
  for (const sentence of text.split(/(?<=[.!?])\s+(?=[A-ZА-ЯІЇЄҐ])/)) if (c.fix.test(sentence)) assert.ok(sentence.includes(old), `${what}: the Fix button without ${old}: «${sentence}»`);
}

for (const [locale, c] of Object.entries(copy)) {
  test(`${locale}: the homepage demonstration goes View plan, summary, command, Run and says it is unreleased`, async () => {
    const card = one(await read(c.base), '<article[^>]*data-screencast="groundwork"[\\s\\S]*?</article>', 'demonstration');
    const frames = card.split(/(?=<div[^>]*data-cast-frame=")/).slice(1).map(part => plain(part.split('class="cast-steps"')[0]));
    assert.equal(frames.length, 3);
    inOrder(frames[0], [c.counts, c.view, c.byHand], 'checklist');
    inOrder(frames[1], [c.planTitle, c.selected, ...c.places, c.administrator, c.part, 'brew install git fd uv', c.copyButton, c.cancel, c.run], 'plan');
    has(frames[2], [c.admin], 'run');
    for (const frame of frames) assert.doesNotMatch(frame, c.fix, 'the old button in the new interface');
    const captions = [...card.matchAll(/<span data-caption-index="\d"[^>]*>([\s\S]*?)<\/span>/g)].map(match => plain(match[1]));
    assert.equal(captions.length, 3);
    has(captions[0], [c.caption, c.view], 'caption 1');
    has(captions[1], [c.copyButton], 'caption 2');
    has(captions[2], [c.run], 'caption 3');
    const strip = plain(one(card, '<div[^>]*class="window-strip[\\s\\S]*?</div>', 'strip'));
    has(strip, [c.badge], 'strip');
    assert.ok(!strip.includes(old), 'the strip gives the demonstration a released version');
    assert.equal(plain(one(card, '<p[^>]*class="cast-upcoming"[\\s\\S]*?</p>', 'note')), c.note);
  });

  test(`${locale}: the example counts of the demonstration add up`, () => {
    const numbers = text => text.match(/\d+/g).map(Number);
    const [remaining, selected] = numbers(c.counts);
    assert.deepEqual(numbers(c.selected), [selected, remaining]);
    assert.deepEqual(numbers(c.planTitle), [selected]);
    assert.equal(remaining - selected, 1, 'the one check done by hand');
    const places = c.places.map(place => numbers(place)[0]);
    assert.ok(places.every(count => count <= selected) && places.reduce((a, b) => a + b) >= selected);
  });

  test(`${locale}: the Groundwork page keeps the 0.1.0 steps apart from View plan`, async () => {
    const html = await read(`${c.base}apps/groundwork/`);
    const description = plain(one(html, `<section[^>]*class="product-hero[\\s\\S]*?</section>`, 'hero').match(/<\/h1><p[^>]*>([\s\S]*?)<\/p>/)[1]);
    has(description, [c.run, c.view, c.unreleased], 'description');
    oldLabelIsDated(description, c, 'description');

    const install = one(html, '<section[^>]*id="install"[\\s\\S]*?</section>', 'install');
    const steps = [...install.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3><p[^>]*>([\s\S]*?)<\/p>/g)].map(match => ({ title: plain(match[1]), text: plain(match[2]) }));
    const now = steps.filter(step => step.text.includes(c.current)), next = steps.filter(step => step.title.includes(c.next));
    assert.equal(now.length, 1);
    assert.equal(next.length, 1);
    assert.ok(now[0].text.includes(old) && !now[0].text.includes(c.view), 'the 0.1.0 step has the new button');
    assert.ok(next[0].text.startsWith(c.mark), 'the new step is not marked');
    inOrder(next[0].text, [c.view, c.copyButton, c.cancel, c.run, c.onlyRun], 'new step');
    assert.doesNotMatch(next[0].text, c.fix);

    const answers = [...html.matchAll(/<details\b[^>]*>[\s\S]*?<\/details>/g)].map(([markup]) => plain(markup));
    const answer = question => { const found = answers.filter(text => text.startsWith(question)); assert.equal(found.length, 1, question); return found[0].slice(question.length).trim(); };
    const summary = answer(c.summaryQuestion), self = answer(c.selfQuestion), change = answer(c.changeQuestion);
    assert.ok(summary.startsWith(c.mark) && self.startsWith(c.mark), 'the new answers are not marked');
    has(summary, [c.selected, ...c.summaryFacts], 'summary answer');
    has(self, [c.run, ...c.selfFacts], 'answer about the person');
    inOrder(change, [c.run, old, c.mark, c.view, c.noChange], 'answer about changes');
    for (const text of answers) oldLabelIsDated(text, c, 'FAQ');
  });

  test(`${locale}: support keeps both ways to the plan and dates the old one`, async () => {
    const html = await read(`${c.base}apps/groundwork/support/`);
    const sections = [...html.matchAll(/<section[^>]*><h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/g)].map(match => ({ title: plain(match[1]), text: plain(match[2]) }));
    const section = title => { const found = sections.filter(item => item.title === title); assert.equal(found.length, 1, title); return found[0].text; };
    const stays = section(c.stays), plan = section(c.section);
    has(stays, [old, c.view, c.unreleased, c.run], 'open check');
    oldLabelIsDated(stays, c, 'open check');
    assert.ok(plan.startsWith(c.mark), 'the new section is not marked');
    inOrder(plan, [c.oldPlan, c.view, c.copyButton, c.cancel, c.run], 'new plan');
    oldLabelIsDated(plan, c, 'new plan');
  });

  test(`${locale}: the screenshots are described as Groundwork 0.1.0 with its own labels`, async () => {
    for (const path of [c.base, `${c.base}apps/groundwork/`]) {
      const html = await read(path);
      for (const [index, name] of ['checklist', 'plan', 'terminal'].entries()) {
        const image = one(html, `<img[^>]*/shots/groundwork/${name}-${locale}\\.webp"[^>]*>`, `${path} ${name}`);
        const alt = plain(image.match(/\balt="([^"]*)"/)[1]);
        has(alt, [`Groundwork ${old}`, ...c.shots[index]], `${name} alt`);
        assert.ok(!alt.includes(c.view), `${name}: the old picture is described as the new interface`);
      }
      const captions = [...html.matchAll(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/g)].map(match => plain(match[1])).filter(text => text.includes(`Groundwork ${old}: `));
      assert.equal(captions.length, 3, `${path}: captions that name ${old}`);
    }
  });
}
