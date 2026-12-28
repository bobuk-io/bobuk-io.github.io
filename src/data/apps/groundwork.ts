import type { LocalizedCopy } from '../types';
import type { Locale } from '../../i18n';
// Groundwork: https://github.com/bobuk-io/groundwork. Keep facts consistent with its README and release notes; write all three locales.
// Real windows of Groundwork 0.1.0 on its made-up demo Mac (--demo); the app UI follows the page language.
const shot = (name: string, locale: Locale, width: number, height: number) => ({ src: `/images/shots/groundwork/${name}-${locale}.webp`, width, height });
// Only the cask links the groundwork command; a copy from the ZIP runs by its full path (README).
const report = (cask: boolean) => cask ? 'groundwork --check' : '/Applications/Groundwork.app/Contents/MacOS/Groundwork --check';
const copy: LocalizedCopy = ({ cask }) => ({
  en: {
    category: 'For a new Mac', tagline: 'A new Mac, ready for code.',
    description: 'A checklist that makes a Mac ready for code. Open it, look at what it found, untick what you want left alone and press Fix: a plan shows every change before anything runs.',
    shots: [
      { ...shot('checklist', 'en', 1520, 1436), caption: 'What is left to do, check by check.', alt: 'The Groundwork window: 16 checks to go out of 27, grouped into Speed and macOS for code, each with a Fix button; the Developer Tools check shows Ghostty and Zed tiles to drag into System Settings.' },
      { ...shot('plan', 'en', 1200, 1091), caption: 'Every command, before anything runs.', alt: 'The plan to fix 15 checks: under “As you”, the tmutil and defaults commands Groundwork will run, with Cancel and Run buttons.' },
      { ...shot('terminal', 'en', 1200, 795), caption: 'Administrator steps in its own small terminal.', alt: 'The “Steps as administrator” terminal after sudo: three folders added to Spotlight’s Privacy list, Touch ID for sudo turned on, and “Done.”' },
    ],
    features: [
      { title: 'A faster Mac for builds', text: 'Code, caches and agents’ folders go on Spotlight’s Privacy list, caches that come back by themselves leave Time Machine, and your terminal and editor go on the Developer Tools list.' },
      { title: 'macOS set up for code', text: 'File extensions and hidden files shown, fast key repeat, no smart quotes or autocorrect, Touch ID for sudo, expanded save dialogs, screenshots in their own folder.' },
      { title: 'Tools, git and dotfiles', text: 'The Command Line Tools, Homebrew and your formulae and casks; git’s name, email and defaults, an SSH key, GitHub CLI signed in, your dotfiles cloned and installed.' },
      { title: 'Nothing runs unseen', text: 'Any check can be unticked for good. The plan shows each command and where it runs: as you, as administrator in Groundwork’s own terminal, in your terminal, or by your hand in System Settings.' },
    ],
    installNote: 'Requires macOS 14 or later. In English, Russian and Ukrainian, following the Mac’s language.',
    steps: [
      ...(cask ? [{ title: 'Install with Homebrew', text: 'The tap installs the signed, notarized universal app and links the groundwork command. If Homebrew refuses an untrusted tap, run brew trust bobuk-io/tap once and repeat.', command: 'brew install --cask bobuk-io/tap/groundwork' }] : []),
      { title: cask ? 'Or download the ZIP' : 'Download the ZIP', text: 'Download the ZIP from GitHub Releases, unzip it and move Groundwork.app to /Applications.' },
      { title: 'Look, untick, fix', text: 'Open Groundwork and read what it found. Untick what you want left alone, choose your terminal and editor in Settings, then press Fix, read the plan and press Run.' },
      { title: 'Or just the report', text: 'The command prints the same checklist in the terminal and changes nothing.', command: report(cask) },
    ],
    faq: [
      { question: 'What does it change without asking?', answer: 'Nothing. Checks only look. Fix opens a plan with every command, and nothing changes until you press Run. An unticked check stays alone in every later run.' },
      { question: 'Why does it ask for Full Disk Access?', answer: 'Only for Spotlight’s Privacy list. On macOS 26 even root needs Full Disk Access to write that list, and only a program Groundwork starts itself carries Groundwork’s access. A panel beside System Settings shows where to drag the app.' },
      { question: 'Does it keep my password?', answer: 'No. Administrator steps run with sudo in Groundwork’s own terminal, where you see every line. sudo asks for Touch ID or your password there; the password goes to sudo only.' },
      { question: 'Why must I mark Developer Tools done by hand?', answer: 'macOS lets only you put apps on that list. Groundwork opens the place in System Settings, shows your terminal and editor to drag in, and you mark it done.' },
    ],
    supportIntro: 'When a check stays open, and what to send when something goes wrong.',
    support: [
      { title: 'A check stays open after Fix', paragraphs: [], items: ['Press Check again: some changes, like Spotlight’s list, take a few seconds to settle.', 'For Spotlight, turn Groundwork on in System Settings › Privacy & Security › Full Disk Access first, then press Fix again.', 'Fast key repeat takes effect after you log out and back in.', 'Run ' + report(cask) + ' in a terminal: it prints what each check sees.'] },
      { title: 'Report a problem safely', paragraphs: ['Open an issue on GitHub with the macOS version, the check’s name and what ' + report(cask) + ' prints for it. Remove your user name, email, host names and keys from paths and output. For security problems, follow SECURITY.md instead of a public issue.'] },
      { title: 'Uninstall', paragraphs: ['Nothing Groundwork changed on the Mac is undone by removing it.'], items: ['brew uninstall --cask groundwork, or delete /Applications/Groundwork.app.', 'Delete ~/.config/groundwork to remove its settings.'] },
    ],
    privacyTitle: 'It looks at your Mac and keeps it there', privacyIntro: 'Groundwork reads the state of this Mac to show the checklist. It has no account, no analytics and no server of its own.',
    privacy: [
      { title: 'Data stored on the Mac', paragraphs: ['Your choices (unticked checks, terminal, editor, formulae, casks, folders) are kept in ~/.config/groundwork/config.json. Administrator steps go to a script in your temporary folder that is deleted after it runs. Passwords are never stored.'] },
      { title: 'Network requests', paragraphs: ['Groundwork sends nothing about you anywhere. The steps you run may use the network: the Homebrew installer and brew install download software, gh auth login signs in to GitHub, and your dotfiles are cloned from the repository you give.'] },
      { title: 'Deleting data', paragraphs: ['Delete ~/.config/groundwork and the app. Changes already made to macOS settings stay, as the plan said.'] },
    ],
  },
  ru: {
    category: 'Для нового Mac', tagline: 'Новый Mac, готовый к коду.',
    description: 'Чеклист, который готовит Mac к работе с кодом. Откройте, посмотрите, что он нашёл, снимите отметки с того, что трогать не нужно, и нажмите «Исправить»: план покажет каждое изменение до запуска.',
    shots: [
      { ...shot('checklist', 'ru', 1520, 1436), caption: 'Что осталось сделать — по пунктам.', alt: 'Окно Groundwork: осталось 16 пунктов из 27, они разбиты на «Скорость» и «macOS для кода», у каждого кнопка «Исправить»; у пункта про инструменты разработчика — плитки Ghostty и Zed, которые перетаскиваются в Системные настройки.' },
      { ...shot('plan', 'ru', 1200, 1088), caption: 'Каждая команда — до того, как что-то запустится.', alt: 'План исправления 15 пунктов: в разделе «От вашего имени» — команды tmutil и defaults, которые выполнит Groundwork, и кнопки «Отменить» и «Запустить».' },
      { ...shot('terminal', 'ru', 1200, 794), caption: 'Шаги от администратора — в собственном маленьком терминале.', alt: 'Терминал «Шаги от имени администратора» после sudo: три папки добавлены в список «Конфиденциальность» Spotlight, Touch ID для sudo включён, внизу «Готово».' },
    ],
    features: [
      { title: 'Mac быстрее на сборках', text: 'Код, кэши и папки агентов уходят в список «Конфиденциальность» Spotlight, кэши, которые восстанавливаются сами, — из Time Machine, а терминал и редактор попадают в «Инструменты разработчика».' },
      { title: 'macOS под код', text: 'Видны расширения и скрытые файлы, быстрый повтор клавиш, без «умных» кавычек и автозамены, Touch ID для sudo, развёрнутые окна сохранения, скриншоты в своей папке.' },
      { title: 'Инструменты, git и dotfiles', text: 'Command Line Tools, Homebrew и ваш список формул и cask; имя, почта и настройки git, SSH-ключ, вход в GitHub CLI, ваши dotfiles склонированы и установлены.' },
      { title: 'Ничего не запускается втихую', text: 'С любого пункта можно снять отметку навсегда. План показывает каждую команду и где она выполнится: от вашего имени, от администратора в терминале Groundwork, в вашем терминале или вашими руками в Системных настройках.' },
    ],
    installNote: 'Нужна macOS 14 или новее. На английском, русском и украинском — по языку Mac.',
    steps: [
      ...(cask ? [{ title: 'Установите через Homebrew', text: 'Tap ставит подписанное и нотаризованное универсальное приложение и команду groundwork. Если Homebrew отказывается от недоверенного tap, один раз выполните brew trust bobuk-io/tap и повторите.', command: 'brew install --cask bobuk-io/tap/groundwork' }] : []),
      { title: cask ? 'Или скачайте ZIP' : 'Скачайте ZIP', text: 'Скачайте ZIP из GitHub Releases, распакуйте и перенесите Groundwork.app в /Applications.' },
      { title: 'Посмотрите, снимите отметки, исправьте', text: 'Откройте Groundwork и прочитайте, что он нашёл. Снимите отметки с того, что трогать не нужно, выберите терминал и редактор в настройках, нажмите «Исправить», прочитайте план и нажмите «Запустить».' },
      { title: 'Или только отчёт', text: 'Команда печатает тот же чеклист в терминале и ничего не меняет.', command: report(cask) },
    ],
    faq: [
      { question: 'Что он меняет без спроса?', answer: 'Ничего. Проверки только смотрят. «Исправить» открывает план со всеми командами, и ничего не меняется, пока вы не нажмёте «Запустить». Пункт без отметки не трогается ни в одном следующем запуске.' },
      { question: 'Зачем ему полный доступ к диску?', answer: 'Только для списка «Конфиденциальность» Spotlight. В macOS 26 даже root нужен полный доступ к диску, чтобы записать этот список, а доступ Groundwork есть лишь у программы, которую он запустил сам. Панель рядом с Системными настройками показывает, куда перетащить приложение.' },
      { question: 'Он хранит мой пароль?', answer: 'Нет. Шаги от администратора выполняются через sudo в собственном терминале Groundwork, где видна каждая строка. sudo спрашивает Touch ID или пароль там же; пароль уходит только в sudo.' },
      { question: 'Почему «Инструменты разработчика» нужно отметить вручную?', answer: 'macOS разрешает добавлять приложения в этот список только вам. Groundwork открывает нужное место в Системных настройках, показывает терминал и редактор, которые надо туда перетащить, а вы отмечаете пункт выполненным.' },
    ],
    supportIntro: 'Если пункт не закрывается и что прислать, когда что-то пошло не так.',
    support: [
      { title: 'Пункт не закрылся после «Исправить»', paragraphs: [], items: ['Нажмите «Проверить снова»: некоторые изменения, например список Spotlight, применяются несколько секунд.', 'Для Spotlight сначала включите Groundwork в Системных настройках › Конфиденциальность и безопасность › Полный доступ к диску, потом снова нажмите «Исправить».', 'Быстрый повтор клавиш заработает после выхода из системы и нового входа.', 'Выполните ' + report(cask) + ' в терминале: он напечатает, что видит каждая проверка.'] },
      { title: 'Как безопасно сообщить о проблеме', paragraphs: ['Откройте issue на GitHub: версия macOS, название пункта и то, что печатает для него ' + report(cask) + '. Уберите из путей и вывода имя пользователя, почту, имена хостов и ключи. О проблемах безопасности пишите по SECURITY.md, а не в публичный issue.'] },
      { title: 'Удаление', paragraphs: ['Удаление Groundwork не отменяет того, что он изменил на Mac.'], items: ['brew uninstall --cask groundwork или удалите /Applications/Groundwork.app.', 'Удалите ~/.config/groundwork, чтобы стереть его настройки.'] },
    ],
    privacyTitle: 'Смотрит на ваш Mac и оставляет всё на нём', privacyIntro: 'Groundwork читает состояние этого Mac, чтобы показать чеклист. У него нет аккаунта, аналитики и своего сервера.',
    privacy: [
      { title: 'Что хранится на Mac', paragraphs: ['Ваш выбор (снятые отметки, терминал, редактор, формулы, cask, папки) хранится в ~/.config/groundwork/config.json. Шаги от администратора записываются в скрипт во временной папке и удаляются после запуска. Пароли не сохраняются.'] },
      { title: 'Сетевые запросы', paragraphs: ['Groundwork никуда не отправляет данные о вас. Сеть могут использовать шаги, которые вы запускаете: установщик Homebrew и brew install скачивают программы, gh auth login входит в GitHub, dotfiles клонируются из указанного вами репозитория.'] },
      { title: 'Удаление данных', paragraphs: ['Удалите ~/.config/groundwork и приложение. Уже сделанные изменения настроек macOS остаются, как и было сказано в плане.'] },
    ],
  },
  uk: {
    category: 'Для нового Mac', tagline: 'Новий Mac, готовий до коду.',
    description: 'Чекліст, який готує Mac до роботи з кодом. Відкрийте, подивіться, що він знайшов, зніміть позначки з того, що чіпати не треба, і натисніть «Виправити»: план покаже кожну зміну до запуску.',
    shots: [
      { ...shot('checklist', 'uk', 1520, 1436), caption: 'Що лишилося зробити — по пунктах.', alt: 'Вікно Groundwork: лишилося 16 пунктів із 27, вони поділені на «Швидкість» і «macOS для коду», у кожного кнопка «Виправити»; у пункту про інструменти розробника — плитки Ghostty і Zed, які перетягуються в Системні параметри.' },
      { ...shot('plan', 'uk', 1200, 1090), caption: 'Кожна команда — до того, як щось запуститься.', alt: 'План виправлення 15 пунктів: у розділі «Від вашого імені» — команди tmutil і defaults, які виконає Groundwork, і кнопки «Скасувати» та «Запустити».' },
      { ...shot('terminal', 'uk', 1200, 795), caption: 'Кроки від адміністратора — у власному маленькому терміналі.', alt: 'Термінал «Кроки від імені адміністратора» після sudo: три папки додано до списку «Приватність» Spotlight, Touch ID для sudo увімкнено, внизу «Готово».' },
    ],
    features: [
      { title: 'Mac швидший на збірках', text: 'Код, кеші й папки агентів ідуть до списку «Приватність» Spotlight, кеші, що відновлюються самі, — з Time Machine, а термінал і редактор потрапляють до «Інструментів розробника».' },
      { title: 'macOS під код', text: 'Видно розширення і приховані файли, швидке повторення клавіш, без «розумних» лапок і автозаміни, Touch ID для sudo, розгорнуті вікна збереження, знімки екрана у своїй папці.' },
      { title: 'Інструменти, git і dotfiles', text: 'Command Line Tools, Homebrew і ваш список формул і cask; ім’я, пошта й налаштування git, SSH-ключ, вхід у GitHub CLI, ваші dotfiles склоновані й установлені.' },
      { title: 'Нічого не запускається потай', text: 'З будь-якого пункту можна зняти позначку назавжди. План показує кожну команду і де вона виконається: від вашого імені, від адміністратора в терміналі Groundwork, у вашому терміналі чи вашими руками в Системних параметрах.' },
    ],
    installNote: 'Потрібна macOS 14 або новіша. Англійською, російською та українською — за мовою Mac.',
    steps: [
      ...(cask ? [{ title: 'Установіть через Homebrew', text: 'Tap ставить підписаний і нотаризований універсальний застосунок і команду groundwork. Якщо Homebrew відмовляється від недовіреного tap, один раз виконайте brew trust bobuk-io/tap і повторіть.', command: 'brew install --cask bobuk-io/tap/groundwork' }] : []),
      { title: cask ? 'Або завантажте ZIP' : 'Завантажте ZIP', text: 'Завантажте ZIP із GitHub Releases, розпакуйте й перенесіть Groundwork.app до /Applications.' },
      { title: 'Подивіться, зніміть позначки, виправте', text: 'Відкрийте Groundwork і прочитайте, що він знайшов. Зніміть позначки з того, що чіпати не треба, виберіть термінал і редактор у налаштуваннях, натисніть «Виправити», прочитайте план і натисніть «Запустити».' },
      { title: 'Або лише звіт', text: 'Команда друкує той самий чекліст у терміналі й нічого не змінює.', command: report(cask) },
    ],
    faq: [
      { question: 'Що він змінює без запиту?', answer: 'Нічого. Перевірки лише дивляться. «Виправити» відкриває план з усіма командами, і нічого не змінюється, доки ви не натиснете «Запустити». Пункт без позначки не чіпається в жодному наступному запуску.' },
      { question: 'Навіщо йому повний доступ до диска?', answer: 'Лише для списку «Приватність» Spotlight. У macOS 26 навіть root потрібен повний доступ до диска, щоб записати цей список, а доступ Groundwork має лише програма, яку він запустив сам. Панель поруч із Системними параметрами показує, куди перетягнути застосунок.' },
      { question: 'Він зберігає мій пароль?', answer: 'Ні. Кроки від адміністратора виконуються через sudo у власному терміналі Groundwork, де видно кожен рядок. sudo питає Touch ID або пароль там само; пароль іде лише до sudo.' },
      { question: 'Чому «Інструменти розробника» треба позначити вручну?', answer: 'macOS дозволяє додавати застосунки до цього списку лише вам. Groundwork відкриває потрібне місце в Системних параметрах, показує термінал і редактор, які треба туди перетягнути, а ви позначаєте пункт виконаним.' },
    ],
    supportIntro: 'Якщо пункт не закривається і що надіслати, коли щось пішло не так.',
    support: [
      { title: 'Пункт не закрився після «Виправити»', paragraphs: [], items: ['Натисніть «Перевірити знову»: деякі зміни, як-от список Spotlight, застосовуються кілька секунд.', 'Для Spotlight спершу увімкніть Groundwork у Системних параметрах › Приватність і безпека › Повний доступ до диска, потім знову натисніть «Виправити».', 'Швидке повторення клавіш запрацює після виходу із системи й нового входу.', 'Виконайте ' + report(cask) + ' у терміналі: він надрукує, що бачить кожна перевірка.'] },
      { title: 'Як безпечно повідомити про проблему', paragraphs: ['Відкрийте issue на GitHub: версія macOS, назва пункту і те, що друкує для нього ' + report(cask) + '. Приберіть зі шляхів і виводу ім’я користувача, пошту, імена хостів і ключі. Про проблеми безпеки пишіть за SECURITY.md, а не в публічний issue.'] },
      { title: 'Видалення', paragraphs: ['Видалення Groundwork не скасовує того, що він змінив на Mac.'], items: ['brew uninstall --cask groundwork або видаліть /Applications/Groundwork.app.', 'Видаліть ~/.config/groundwork, щоб стерти його налаштування.'] },
    ],
    privacyTitle: 'Дивиться на ваш Mac і лишає все на ньому', privacyIntro: 'Groundwork читає стан цього Mac, щоб показати чекліст. У нього немає акаунта, аналітики і власного сервера.',
    privacy: [
      { title: 'Що зберігається на Mac', paragraphs: ['Ваш вибір (зняті позначки, термінал, редактор, формули, cask, папки) зберігається в ~/.config/groundwork/config.json. Кроки від адміністратора записуються у скрипт у тимчасовій папці й видаляються після запуску. Паролі не зберігаються.'] },
      { title: 'Мережеві запити', paragraphs: ['Groundwork нікуди не надсилає даних про вас. Мережу можуть використовувати кроки, які ви запускаєте: інсталятор Homebrew і brew install завантажують програми, gh auth login входить у GitHub, dotfiles клонуються з указаного вами репозиторію.'] },
      { title: 'Видалення даних', paragraphs: ['Видаліть ~/.config/groundwork і застосунок. Уже зроблені зміни налаштувань macOS лишаються, як і було сказано в плані.'] },
    ],
  },
});
export default copy;
