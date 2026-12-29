import type { Locale } from '../i18n';

export interface ScreencastStep {
  label: string;
  caption: string;
}

export interface ScreencastCopy {
  summary: string;
  steps: [ScreencastStep, ScreencastStep, ScreencastStep];
  /** The demonstration shows a version that is not out: `badge` stands in place of the released version, `note` says what the download has. */
  upcoming?: { badge: string; note: string };
}

/**
 * The example of the Groundwork demonstration: the counts of the app's own demo Mac (`--demo --show plan`).
 * The check that remains and isn't selected is Developer Tools, done by hand. A check can have steps in
 * several places, so the places add up to more than `selected`.
 */
export const groundworkExample = { total: 27, remaining: 16, selected: 15, asYou: 11, asAdmin: 2, inTerminal: 2, afterwards: 4 };
const gwx = groundworkExample;

/**
 * Localized descriptions for the interactive mini-screencasts shown above the homepage catalog.
 * Facts match each app's README and release notes; UI inside Ting and Splash Finish stays English
 * (matching the shipping apps), while Groundwork follows the page language.
 */
export const screencasts: Record<string, Record<Locale, ScreencastCopy>> = {
  ting: {
    en: {
      summary: 'Leader key · selecta & launcha',
      steps: [
        { label: 'Leader', caption: 'Press Home or F13 — selecta opens with your bindings.' },
        { label: 'Sequence', caption: 'Tap w, then g — jump straight to GitHub from any layout.' },
        { label: 'launcha', caption: 'Double-tap leader to search apps or compute 2*(3+4).' },
      ],
    },
    ru: {
      summary: 'Ведущая клавиша · selecta и launcha',
      steps: [
        { label: 'Ведущая', caption: 'Нажмите Home или F13 — откроется selecta с вашими клавишами.' },
        { label: 'Цепочка', caption: 'Нажмите w, затем g — переход на GitHub в любой раскладке.' },
        { label: 'launcha', caption: 'Двойное нажатие — поиск приложений и расчёт 2*(3+4).' },
      ],
    },
    uk: {
      summary: 'Початкова клавіша · selecta і launcha',
      steps: [
        { label: 'Початкова', caption: 'Натисніть Home або F13 — відкриється selecta з вашими клавішами.' },
        { label: 'Послідовність', caption: 'Натисніть w, потім g — перехід на GitHub у будь-якій розкладці.' },
        { label: 'launcha', caption: 'Подвійне натискання — пошук застосунків і розрахунок 2*(3+4).' },
      ],
    },
  },
  'splash-finish': {
    en: {
      summary: 'One inbox for AI agents',
      steps: [
        { label: 'Inbox', caption: 'Claude Code and Codex report to one quiet macOS panel.' },
        { label: 'Question', caption: 'Pick an option with ⌘1…⌘9 right inside the card.' },
        { label: 'Return', caption: 'Submit sends the answer back and returns to the session.' },
      ],
    },
    ru: {
      summary: 'Единый инбокс для AI-агентов',
      steps: [
        { label: 'Инбокс', caption: 'Claude Code и Codex приходят в одну спокойную панель macOS.' },
        { label: 'Вопрос', caption: 'Выберите вариант через ⌘1…⌘9 прямо в карточке.' },
        { label: 'Возврат', caption: 'Ответ уходит агенту, а клик возвращает в нужную сессию.' },
      ],
    },
    uk: {
      summary: 'Єдиний інбокс для AI-агентів',
      steps: [
        { label: 'Інбокс', caption: 'Claude Code і Codex приходять в одну спокійну панель macOS.' },
        { label: 'Запитання', caption: 'Оберіть варіант через ⌘1…⌘9 просто в картці.' },
        { label: 'Повернення', caption: 'Відповідь іде агенту, а клік повертає до потрібної сесії.' },
      ],
    },
  },
  groundwork: {
    en: {
      summary: 'Checklist & plan for a new Mac',
      steps: [
        { label: 'Checklist', caption: `${gwx.remaining} of ${gwx.total} checks remain, ${gwx.selected} are selected. View plan runs nothing.` },
        { label: 'Plan', caption: 'A summary first, then every command in full, with a Copy button.' },
        { label: 'Run', caption: 'Only Run starts the changes. sudo asks for Touch ID or your password.' },
      ],
      upcoming: { badge: 'next version', note: 'Not released yet. In 0.1.0 the button says Fix…, and the plan has no summary.' },
    },
    ru: {
      summary: 'Чеклист и план для нового Mac',
      steps: [
        { label: 'Чеклист', caption: `Осталось ${gwx.remaining} пунктов из ${gwx.total}, выбрано ${gwx.selected}. «Посмотреть план» ничего не запускает.` },
        { label: 'План', caption: 'Сначала сводка, потом каждая команда целиком, с кнопкой «Копировать».' },
        { label: 'Запуск', caption: 'Изменения начинает только «Запустить». sudo спросит Touch ID или пароль.' },
      ],
      upcoming: { badge: 'следующая версия', note: 'Ещё не выпущено. В 0.1.0 кнопка называется «Исправить…», а сводки в плане нет.' },
    },
    uk: {
      summary: 'Чекліст і план для нового Mac',
      steps: [
        { label: 'Чекліст', caption: `Лишилося ${gwx.remaining} пунктів із ${gwx.total}, вибрано ${gwx.selected}. «Переглянути план» нічого не запускає.` },
        { label: 'План', caption: 'Спершу зведення, потім кожна команда повністю, з кнопкою «Копіювати».' },
        { label: 'Запуск', caption: 'Зміни починає лише «Запустити». sudo запитає Touch ID або пароль.' },
      ],
      upcoming: { badge: 'наступна версія', note: 'Ще не випущено. У 0.1.0 кнопка називається «Виправити…», а зведення у плані немає.' },
    },
  },
};

/** Labels inside the Groundwork demonstration, as in the app's Localizable.strings (the rows of the checklist and `yourPart` are shortened). */
export const groundworkUi: Record<Locale, {
  counts: string;
  spotlight: string;
  touchId: string;
  keyRepeat: string;
  developerTools: string;
  byHand: string;
  viewPlan: string;
  planTitle: string;
  selected: string;
  places: { label: string; checks: number }[];
  administrator: string;
  yourPart: string;
  copy: string;
  cancel: string;
  run: string;
  adminTitle: string;
  done: string;
}> = {
  en: {
    counts: `${gwx.remaining} to go · ${gwx.selected} selected`,
    spotlight: 'Spotlight Privacy list',
    touchId: 'Touch ID for sudo',
    keyRepeat: 'Fast key repeat',
    developerTools: 'Developer Tools',
    byHand: 'by hand',
    viewPlan: 'View plan',
    planTitle: `Plan for ${gwx.selected} checks`,
    selected: `Selected: ${gwx.selected} of ${gwx.remaining} remaining`,
    places: [
      { label: 'As you', checks: gwx.asYou },
      { label: 'As administrator', checks: gwx.asAdmin },
      { label: 'In Ghostty', checks: gwx.inTerminal },
      { label: 'Afterwards', checks: gwx.afterwards },
    ],
    administrator: 'Administrator rights: needed.',
    yourPart: 'Your part: needed after Run.',
    copy: 'Copy',
    cancel: 'Cancel',
    run: 'Run',
    adminTitle: 'Steps as administrator',
    done: 'Done.',
  },
  ru: {
    counts: `Осталось: ${gwx.remaining} · выбрано:\u00a0${gwx.selected}`,
    spotlight: 'Список Spotlight',
    touchId: 'Touch ID для sudo',
    keyRepeat: 'Быстрый повтор клавиш',
    developerTools: 'Инструменты разработчика',
    byHand: 'вручную',
    viewPlan: 'Посмотреть план',
    planTitle: `План для ${gwx.selected} проверок`,
    selected: `Выбрано: ${gwx.selected} из ${gwx.remaining} оставшихся`,
    places: [
      { label: 'От вашего имени', checks: gwx.asYou },
      { label: 'От имени администратора', checks: gwx.asAdmin },
      { label: 'В Ghostty', checks: gwx.inTerminal },
      { label: 'После этого', checks: gwx.afterwards },
    ],
    administrator: 'Права администратора: нужны.',
    yourPart: 'Ваше участие: понадобится после «Запустить».',
    copy: 'Копировать',
    cancel: 'Отменить',
    run: 'Запустить',
    adminTitle: 'Шаги от имени администратора',
    done: 'Готово.',
  },
  uk: {
    counts: `Лишилося: ${gwx.remaining} · вибрано:\u00a0${gwx.selected}`,
    spotlight: 'Список Spotlight',
    touchId: 'Touch ID для sudo',
    keyRepeat: 'Швидке повторення клавіш',
    developerTools: 'Інструменти розробника',
    byHand: 'вручну',
    viewPlan: 'Переглянути план',
    planTitle: `План для ${gwx.selected} перевірок`,
    selected: `Вибрано: ${gwx.selected} з ${gwx.remaining}, що лишилися`,
    places: [
      { label: 'Від вашого імені', checks: gwx.asYou },
      { label: 'Від імені адміністратора', checks: gwx.asAdmin },
      { label: 'У Ghostty', checks: gwx.inTerminal },
      { label: 'Після цього', checks: gwx.afterwards },
    ],
    administrator: 'Права адміністратора: потрібні.',
    yourPart: 'Ваша участь: знадобиться після «Запустити».',
    copy: 'Копіювати',
    cancel: 'Скасувати',
    run: 'Запустити',
    adminTitle: 'Кроки від імені адміністратора',
    done: 'Готово.',
  },
};
