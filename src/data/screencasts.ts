import type { Locale } from '../i18n';

export interface ScreencastStep {
  label: string;
  caption: string;
}

export interface ScreencastCopy {
  summary: string;
  steps: [ScreencastStep, ScreencastStep, ScreencastStep];
}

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
        { label: 'Checklist', caption: 'Inspect 27 checks and untick anything you want left alone.' },
        { label: 'Plan', caption: 'Read every defaults and tmutil command before anything runs.' },
        { label: 'Run', caption: 'Admin steps run with Touch ID in Groundwork’s own terminal.' },
      ],
    },
    ru: {
      summary: 'Чеклист и план для нового Mac',
      steps: [
        { label: 'Чеклист', caption: 'Проверьте 27 пунктов и снимите отметки с лишнего.' },
        { label: 'План', caption: 'Каждая команда defaults и tmutil видна до запуска.' },
        { label: 'Запуск', caption: 'Шаги администратора идут с Touch ID в своём терминале.' },
      ],
    },
    uk: {
      summary: 'Чекліст і план для нового Mac',
      steps: [
        { label: 'Чекліст', caption: 'Перегляньте 27 пунктів і зніміть позначки з зайвого.' },
        { label: 'План', caption: 'Кожну команду defaults і tmutil видно до запуску.' },
        { label: 'Запуск', caption: 'Кроки адміністратора йдуть із Touch ID у своєму терміналі.' },
      ],
    },
  },
};

export const groundworkUi: Record<Locale, {
  remaining: string;
  speed: string;
  spotlight: string;
  touchId: string;
  keyRepeat: string;
  hiddenFiles: string;
  fix: string;
  planTitle: string;
  asYou: string;
  cancel: string;
  run: string;
  adminTitle: string;
  done: string;
}> = {
  en: {
    remaining: '16 of 27 to go',
    speed: 'Speed & macOS for code',
    spotlight: 'Spotlight Privacy list',
    touchId: 'Touch ID for sudo',
    keyRepeat: 'Fast key repeat',
    hiddenFiles: 'Show hidden files',
    fix: 'Fix',
    planTitle: 'Plan · 15 checks',
    asYou: 'As you',
    cancel: 'Cancel',
    run: 'Run',
    adminTitle: 'Steps as administrator',
    done: 'Done.',
  },
  ru: {
    remaining: 'Осталось 16 из 27',
    speed: 'Скорость и macOS для кода',
    spotlight: 'Список Spotlight',
    touchId: 'Touch ID для sudo',
    keyRepeat: 'Быстрый повтор клавиш',
    hiddenFiles: 'Скрытые файлы',
    fix: 'Исправить',
    planTitle: 'План · 15 пунктов',
    asYou: 'От вашего имени',
    cancel: 'Отменить',
    run: 'Запустить',
    adminTitle: 'Шаги от администратора',
    done: 'Готово.',
  },
  uk: {
    remaining: 'Залишилось 16 із 27',
    speed: 'Швидкість і macOS для коду',
    spotlight: 'Список Spotlight',
    touchId: 'Touch ID для sudo',
    keyRepeat: 'Швидкий повтор клавіш',
    hiddenFiles: 'Приховані файли',
    fix: 'Виправити',
    planTitle: 'План · 15 пунктів',
    asYou: 'Від вашого імені',
    cancel: 'Скасувати',
    run: 'Запустити',
    adminTitle: 'Кроки від адміністратора',
    done: 'Готово.',
  },
};
