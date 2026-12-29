import type { LocalizedCopy } from '../types';
import type { Locale } from '../../i18n';
// Ahti: https://github.com/bobuk-io/ahti. Keep facts consistent with its README and release notes; write all three locales.
// Real windows of Ahti 0.2.0 on a made-up disk (AHTI_HOME); the app's UI follows the page language (AHTI_LANGUAGE).
const shot = (name: string, locale: Locale, width = 2360, height = 1486) => ({ src: `/images/shots/ahti/${name}-${locale}.webp`, width, height });
const copy: LocalizedCopy = ({ cask }) => ({
  en: {
    category: 'For a developer’s disk', tagline: 'Knows what a developer keeps.',
    description: 'A disk cleaner that understands a developer’s Mac. Ordinary cleaners see a big folder; Ahti sees builds of a project you left in spring, old toolchains, an emulator nobody starts, models you tried once and half a year of conversations with Codex.',
    shots: [
      { ...shot('map', 'en'), caption: 'Everything big on one map: size against time without use.', alt: 'The Ahti window with a map of dots: Xcode builds, a Rust target, node_modules, Android emulators, films and programs by size and time without use. An amber corner marks things over 1 GB untouched for half a year; the list on the right has 7 of 13 marked, 38.7 GB.' },
      { ...shot('agents', 'en'), caption: 'Codex from inside: chats by month, pictures, old versions.', alt: 'Inside the Codex folder: chats by month, pictures, logs and two old versions as dots and as a list, nothing marked. The line below says that settings, sign-in, memory and databases stay.' },
      { ...shot('settings', 'en', 960, 1646), caption: 'Themes, the agent for the chat and the key for Jev.', alt: 'Ahti’s settings: mode, theme and colors with a preview, the chat agent Codex with its model and effort, and an empty field for the Jev key.' },
    ],
    features: [
      { title: 'It speaks developer', text: 'node_modules, npm, Cargo, rustup, Go, uv, SwiftPM, DerivedData, Gradle, simulators, Android emulators and SDK, Ollama, LM Studio, Hugging Face, Homebrew: each opens into parts with names, not files.' },
      { title: 'It knows your AI agents', text: 'About thirty of them, Claude Code, Codex, Gemini, Cursor and pi among them: conversations by project or month, caches and old versions. Settings, logins, memory and skills stay.' },
      { title: 'It asks git first', text: 'Beside a project or worktree it says what would be lost: changes that are not committed, commits never pushed, stashes, .env files. Clones that share blocks count once, so “frees” means what it says.' },
      { title: 'Nothing goes by itself', text: 'Things go to the Trash when you press the button, and Command-Z brings them back. The space comes free when you empty the Trash. What only its own program can remove, such as a simulator, is deleted after a separate question.' },
    ],
    installNote: 'Requires macOS 14 or later. In English, Russian and Ukrainian.',
    steps: [
      ...(cask ? [{ title: 'Install with Homebrew', text: 'The tap installs the signed, notarized universal app. If Homebrew asks you to trust the cask, run brew trust --cask bobuk-io/tap/ahti and repeat.', command: 'brew install --cask bobuk-io/tap/ahti' }] : []),
      { title: cask ? 'Or download the ZIP' : 'Download the ZIP', text: 'Download the ZIP from GitHub Releases, unzip it and move Ahti.app to /Applications.' },
      { title: 'Let it see the disk', text: 'macOS asks for Desktop, Documents and Downloads. For the whole home folder turn Ahti on in System Settings › Privacy & Security › Full Disk Access.' },
      { title: 'Drag the corner', text: 'Everything bigger and older than the amber corner goes into the list. Look inside folders with a double-click, check the marks and move things to the Trash.' },
    ],
    faq: [
      { question: 'How is it different from other cleaners?', answer: 'It knows what lies on a developer’s disk and says it in words: whose build it is, which toolchain, which project a conversation belongs to, and what happens when it goes: it is built again, downloaded again, or lost for good.' },
      { question: 'What does it mark in advance?', answer: 'Caches and builds untouched for 7 days, and programs whose last launch is known. Personal and unclear things, models, simulators and toolchains are never marked, and inside a folder nothing is.' },
      { question: 'What does the agent in the chat do?', answer: 'Command-J opens a chat with Codex, Claude, Gemini or another agent you already have. Say what should go, and it adds things to the list and marks them. It removes nothing: that is always your click.' },
      { question: 'Can I get things back?', answer: 'From the Trash, yes: Command-Z or by hand, until you empty it; the space comes free only then. Parts removed by their own program (simctl, sdkmanager, uv, npm, Ollama) have no way back, so Ahti asks about them first.' },
      { question: 'Coming next: what will stand beside the removal button?', answer: 'Not released yet: this comes in the next version of Ahti, after 0.2.0. Beside the button you will see how many things are marked, such as “Marked 3 of 12”, about how much space comes free, and when: for the Trash, when you empty it. While Ahti still looks for clones, files that share space with others, the number is an upper bound and the text says “At most”. When clones hold a noticeable part, it also says how big the things look. A separate line names the strongest risk: first work that, as far as git knows, exists nowhere else, then personal things, unclear things and apps, and last what comes back by itself. Where a program deletes its own parts, the line says that they go past the Trash and that it cannot be undone. Ahti will still ask about them separately.' },
      { question: 'Coming next: why will some names on the map stand away from their points?', answer: 'Not released yet: this also comes after 0.2.0. On a dense map a name that does not fit beside its point moves a little away, and a thin slanted line leads from it to the point. An upright line with a foot means something else: it goes down to what the removal really frees when clones share the space. When there is still no room, the names of less important things are hidden first: zoom in, or hover over a point to read its full name.' },
      { question: 'How do I update it?', answer: (cask ? 'Run brew upgrade --cask bobuk-io/tap/ahti, or replace' : 'Replace') + ' the app with a new release. Ahti does not look for updates itself.' },
    ],
    supportIntro: 'When something is missing from the map, and what to send when something goes wrong.',
    support: [
      { title: 'Something is not on the map', paragraphs: [], items: ['The map shows files and folders of 200 MB or more.', 'When the line under the map says that folders are closed, turn on Full Disk Access for Ahti and read the disk again with Command-R.', 'Mail, messages, passwords, iCloud files, .ssh and .config are never listed.'] },
      { title: 'A thing cannot be removed', paragraphs: [], items: ['Close Steam, Final Cut or the Android emulator it belongs to.', 'Files an agent holds open, the version in use and conversations changed within the last hour stay.', 'The space may come back only after the Trash is emptied; local Time Machine snapshots can hold it for about a day more.'] },
      { title: 'Report a problem safely', paragraphs: ['Open an issue on GitHub with the Ahti and macOS versions and what you expected. When a tool or an agent is missing, name it and describe the layout of its folder. Remove user names, project names and keys from paths and screenshots. For security problems, follow SECURITY.md instead of a public issue.'] },
      { title: 'Uninstall', paragraphs: ['Your files are not touched. Add --zap to delete Ahti’s settings too.'], items: ['brew uninstall --cask bobuk-io/tap/ahti, or delete /Applications/Ahti.app.', 'If you used Jev, first press Delete beside its key in Settings.'] },
    ],
    privacyTitle: 'It looks at your disk and tells nobody', privacyIntro: 'Ahti reads names, sizes and dates to draw the map. It has no account, no analytics and no server of its own.',
    privacy: [
      { title: 'Data stored on the Mac', paragraphs: ['The theme and the choice of agent are kept in Ahti’s preferences. The chat agent has a working folder in ~/Library/Application Support/Ahti/agent. The Jev key is kept in Keychain. The conversations of your agents are not read: only their names, sizes and dates.'] },
      { title: 'Network requests', paragraphs: ['By itself Ahti sends nothing. On your click, the chat agent gets names, folders, sizes, dates and the state in git through your own account with it, with the home folder written as ~; it runs in a sandbox. Jev gets the name of an unclear folder, of the one above and up to twelve names inside. “Check with the git server” asks your repository’s server. No file content is sent.'] },
      { title: 'Deleting data', paragraphs: ['Delete the Jev key in Settings, then run brew uninstall --cask --zap bobuk-io/tap/ahti. What your agent keeps about the chat is in its own history.'] },
    ],
  },
  ru: {
    category: 'Для диска разработчика', tagline: 'Знает, что хранит разработчик.',
    description: 'Чистильщик диска, который понимает Mac разработчика. Обычные программы видят большую папку, а Ahti видит сборки проекта, заброшенного весной, старые тулчейны, эмулятор, который никто не запускает, модели, опробованные один раз, и полгода разговоров с Codex.',
    shots: [
      { ...shot('map', 'ru'), caption: 'Всё большое на одной карте: размер и время без дела.', alt: 'Окно Ahti с картой точек: сборки Xcode, target от Rust, node_modules, эмуляторы Android, фильмы и программы по размеру и времени без использования. Янтарный угол отделяет вещи больше 1 ГБ, которые не трогали полгода; в списке справа отмечено 7 из 13, 38,7 ГБ.' },
      { ...shot('agents', 'ru'), caption: 'Codex изнутри: разговоры по месяцам, картинки, старые версии.', alt: 'Внутри папки Codex: разговоры по месяцам, картинки, журналы и две старые версии точками и списком, ничего не отмечено. Строка внизу говорит, что настройки, вход, память и базы остаются.' },
      { ...shot('settings', 'ru', 960, 1646), caption: 'Темы, агент для чата и ключ для Jev.', alt: 'Настройки Ahti: режим, тема и цвета с образцом, агент для чата Codex с моделью и усилием, пустое поле для ключа Jev.' },
    ],
    features: [
      { title: 'Говорит на языке разработчика', text: 'node_modules, npm, Cargo, rustup, Go, uv, SwiftPM, DerivedData, Gradle, симуляторы, эмуляторы Android и SDK, Ollama, LM Studio, Hugging Face, Homebrew: каждая папка раскрывается на части с понятными именами, а не на файлы.' },
      { title: 'Знает ваших ИИ-агентов', text: 'Около тридцати, среди них Claude Code, Codex, Gemini, Cursor и pi: разговоры по проектам или месяцам, кэши и старые версии. Настройки, вход, память и навыки остаются.' },
      { title: 'Сначала спрашивает git', text: 'Рядом с проектом или worktree написано, что пропадёт: незакоммиченные изменения, неотправленные коммиты, stash, файлы .env. Клоны с общими блоками считаются один раз, поэтому «освободится» значит именно это.' },
      { title: 'Ничего не исчезает само', text: 'Вещи уходят в Корзину по вашему нажатию, а ⌘Z возвращает их. Место освободится, когда вы очистите Корзину. То, что умеет удалить только своя программа, например симулятор, удаляется после отдельного вопроса.' },
    ],
    installNote: 'Нужна macOS 14 или новее. Интерфейс на английском, русском и украинском.',
    steps: [
      ...(cask ? [{ title: 'Установите через Homebrew', text: 'Tap ставит подписанное и нотаризованное универсальное приложение. Если Homebrew просит доверить cask, выполните brew trust --cask bobuk-io/tap/ahti и повторите.', command: 'brew install --cask bobuk-io/tap/ahti' }] : []),
      { title: cask ? 'Или скачайте ZIP' : 'Скачайте ZIP', text: 'Скачайте ZIP из GitHub Releases, распакуйте и перенесите Ahti.app в /Applications.' },
      { title: 'Дайте увидеть диск', text: 'macOS спросит о Рабочем столе, Документах и Загрузках. Чтобы видеть всю домашнюю папку, включите Ahti в Системных настройках › Конфиденциальность и безопасность › Полный доступ к диску.' },
      { title: 'Потяните за угол', text: 'Всё, что больше и старше янтарного угла, попадает в список. Загляните в папки двойным щелчком, проверьте отметки и уберите лишнее в Корзину.' },
    ],
    faq: [
      { question: 'Чем он отличается от других чистильщиков?', answer: 'Он знает, что лежит на диске разработчика, и говорит об этом словами: чья это сборка, какой тулчейн, к какому проекту относится разговор и что будет, если это убрать: соберётся заново, скачается заново или пропадёт насовсем.' },
      { question: 'Что он отмечает заранее?', answer: 'Кэши и сборки, которые не трогали 7 дней, и программы, о которых известен последний запуск. Личное и непонятное, модели, симуляторы и тулчейны не отмечаются никогда, а внутри папок не отмечается ничего.' },
      { question: 'Что делает агент в чате?', answer: '⌘J открывает чат с Codex, Claude, Gemini или другим агентом, который у вас уже есть. Скажите, что убрать, и он добавит вещи в список и отметит их. Сам он ничего не удаляет: это всегда ваше нажатие.' },
      { question: 'Можно ли всё вернуть?', answer: 'Из Корзины — да: через ⌘Z или вручную, пока вы её не очистили; место освободится только после этого. Части, которые удаляет их собственная программа (simctl, sdkmanager, uv, npm, Ollama), вернуть нельзя, поэтому о них Ahti сначала спрашивает.' },
      { question: 'Скоро: что будет написано рядом с кнопкой удаления?', answer: 'Ещё не выпущено: это появится в следующей версии Ahti, после 0.2.0. Рядом с кнопкой будет видно, сколько вещей отмечено, например «Отмечено 3 из 12», сколько примерно места освободится и когда: для Корзины — когда вы её очистите. Пока Ahti ищет клоны, то есть файлы, которые делят место с другими, число показывает верхнюю границу, и рядом написано «Это самое большее». Если на клоны приходится заметная часть, будет указан и видимый размер вещей. Отдельная строка назовёт самый серьёзный риск: сначала работу, которой, по данным git, больше нигде нет, затем личное, непонятное и программы, а в конце то, что вернётся само. Если части удаляет их собственная программа, строка скажет, что они минуют Корзину и вернуть их нельзя. О них Ahti по-прежнему спросит отдельно.' },
      { question: 'Скоро: почему некоторые названия на карте будут стоять в стороне от точек?', answer: 'Ещё не выпущено: это тоже появится после 0.2.0. На плотной карте название, которому не хватило места рядом с точкой, встанет чуть в стороне, и к точке от него пойдёт тонкая наклонная линия. Вертикальная линия с чертой внизу означает другое: она ведёт вниз, к тому, сколько места на самом деле освободится, если его делят клоны. Если места всё равно мало, первыми скрываются названия менее важных вещей: приблизьте карту или наведите указатель на точку, чтобы прочитать полное название.' },
      { question: 'Как обновить?', answer: (cask ? 'Выполните brew upgrade --cask bobuk-io/tap/ahti или замените' : 'Замените') + ' приложение новым релизом. Сам Ahti обновления не ищет.' },
    ],
    supportIntro: 'Если чего-то нет на карте и что прислать, когда что-то пошло не так.',
    support: [
      { title: 'Чего-то нет на карте', paragraphs: [], items: ['На карте видны файлы и папки от 200 МБ.', 'Если строка под картой говорит, что папки закрыты, включите для Ahti полный доступ к диску и проверьте диск заново: ⌘R.', 'Почта, сообщения, пароли, файлы iCloud, .ssh и .config не показываются никогда.'] },
      { title: 'Вещь не убирается', paragraphs: [], items: ['Закройте Steam, Final Cut или эмулятор Android, которому она принадлежит.', 'Остаются файлы, открытые агентом, версия в работе и разговоры, которые менялись в последний час.', 'Место может вернуться только после очистки Корзины, а локальные снимки Time Machine держат его ещё около суток.'] },
      { title: 'Как безопасно сообщить о проблеме', paragraphs: ['Откройте issue на GitHub: версии Ahti и macOS и чего вы ожидали. Если не хватает инструмента или агента, назовите его и опишите, как устроена его папка. Уберите из путей и снимков имена пользователя, проектов и ключи. О проблемах безопасности пишите по SECURITY.md, а не в публичный issue.'] },
      { title: 'Удаление', paragraphs: ['Ваши файлы не затрагиваются. С --zap удалятся и настройки Ahti.'], items: ['brew uninstall --cask bobuk-io/tap/ahti или удалите /Applications/Ahti.app.', 'Если вы пользовались Jev, сначала нажмите «Удалить» рядом с его ключом в настройках.'] },
    ],
    privacyTitle: 'Смотрит на диск и никому не рассказывает', privacyIntro: 'Ahti читает имена, размеры и даты, чтобы нарисовать карту. У него нет аккаунта, аналитики и своего сервера.',
    privacy: [
      { title: 'Что хранится на Mac', paragraphs: ['Тема и выбор агента лежат в настройках Ahti. У агента для чата есть рабочая папка в ~/Library/Application Support/Ahti/agent. Ключ Jev хранится в Связке ключей. Разговоры ваших агентов Ahti не читает: только имена, размеры и даты.'] },
      { title: 'Сетевые запросы', paragraphs: ['Сам Ahti ничего не отправляет. По вашему нажатию агент в чате получает имена, папки, размеры, даты и состояние в git через ваш собственный аккаунт у него, домашняя папка при этом пишется как ~; работает он в песочнице. Jev получает имя непонятной папки, имя папки над ней и до двенадцати имён внутри. Проверка у git-сервера обращается к серверу вашего репозитория. Содержимое файлов не уходит.'] },
      { title: 'Удаление данных', paragraphs: ['Удалите ключ Jev в настройках, затем выполните brew uninstall --cask --zap bobuk-io/tap/ahti. То, что агент помнит о чате, остаётся в его собственной истории.'] },
    ],
  },
  uk: {
    category: 'Для диска розробника', tagline: 'Знає, що зберігає розробник.',
    description: 'Чистильник диска, який розуміє Mac розробника. Звичайні програми бачать велику папку, а Ahti бачить збірки проєкту, покинутого навесні, старі тулчейни, емулятор, який ніхто не запускає, моделі, випробувані один раз, і пів року розмов із Codex.',
    shots: [
      { ...shot('map', 'uk'), caption: 'Усе велике на одній карті: розмір і час без діла.', alt: 'Вікно Ahti з картою точок: збірки Xcode, target від Rust, node_modules, емулятори Android, фільми й програми за розміром і часом без використання. Бурштиновий кут відділяє речі понад 1 ГБ, яких не торкалися пів року; у списку праворуч позначено 7 із 13, 38,7 ГБ.' },
      { ...shot('agents', 'uk'), caption: 'Codex зсередини: розмови за місяцями, зображення, старі версії.', alt: 'Усередині папки Codex: розмови за місяцями, зображення, журнали й дві старі версії точками та списком, нічого не позначено. Рядок унизу каже, що налаштування, вхід, пам’ять і бази лишаються.' },
      { ...shot('settings', 'uk', 960, 1646), caption: 'Теми, агент для чату й ключ для Jev.', alt: 'Налаштування Ahti: режим, тема й кольори зі зразком, агент для чату Codex із моделлю та зусиллям, порожнє поле для ключа Jev.' },
    ],
    features: [
      { title: 'Говорить мовою розробника', text: 'node_modules, npm, Cargo, rustup, Go, uv, SwiftPM, DerivedData, Gradle, симулятори, емулятори Android і SDK, Ollama, LM Studio, Hugging Face, Homebrew: кожна папка розкривається на частини зі зрозумілими назвами, а не на файли.' },
      { title: 'Знає ваших ШІ-агентів', text: 'Близько тридцяти, серед них Claude Code, Codex, Gemini, Cursor і pi: розмови за проєктами або місяцями, кеші й старі версії. Налаштування, вхід, пам’ять і навички лишаються.' },
      { title: 'Спершу питає git', text: 'Поруч із проєктом або worktree написано, що зникне: незакомічені зміни, невідправлені коміти, stash, файли .env. Клони зі спільними блоками рахуються один раз, тож «звільниться» означає саме це.' },
      { title: 'Ніщо не зникає саме', text: 'Речі йдуть до Смітника за вашим натисканням, а ⌘Z повертає їх. Місце звільниться, коли ви очистите Смітник. Те, що вміє видалити лише власна програма, наприклад симулятор, видаляється після окремого запитання.' },
    ],
    installNote: 'Потрібна macOS 14 або новіша. Інтерфейс англійською, російською та українською.',
    steps: [
      ...(cask ? [{ title: 'Установіть через Homebrew', text: 'Tap ставить підписаний і нотаризований універсальний застосунок. Якщо Homebrew просить довірити cask, виконайте brew trust --cask bobuk-io/tap/ahti і повторіть.', command: 'brew install --cask bobuk-io/tap/ahti' }] : []),
      { title: cask ? 'Або завантажте ZIP' : 'Завантажте ZIP', text: 'Завантажте ZIP із GitHub Releases, розпакуйте й перенесіть Ahti.app до /Applications.' },
      { title: 'Дайте побачити диск', text: 'macOS запитає про Робочий стіл, Документи й Завантаження. Щоб бачити всю домашню папку, увімкніть Ahti в Системних параметрах › Приватність і безпека › Повний доступ до диска.' },
      { title: 'Потягніть за кут', text: 'Усе, що більше й старше за бурштиновий кут, потрапляє до списку. Зазирніть у папки подвійним клацанням, перевірте позначки й приберіть зайве до Смітника.' },
    ],
    faq: [
      { question: 'Чим він відрізняється від інших чистильників?', answer: 'Він знає, що лежить на диску розробника, і каже про це словами: чия це збірка, який тулчейн, до якого проєкту належить розмова і що буде, якщо це прибрати: збереться заново, завантажиться заново чи зникне назавжди.' },
      { question: 'Що він позначає заздалегідь?', answer: 'Кеші та збірки, яких не торкалися 7 днів, і програми, про які відомий останній запуск. Особисте й незрозуміле, моделі, симулятори й тулчейни не позначаються ніколи, а всередині папок не позначається нічого.' },
      { question: 'Що робить агент у чаті?', answer: '⌘J відкриває чат із Codex, Claude, Gemini або іншим агентом, який у вас уже є. Скажіть, що прибрати, і він додасть речі до списку й позначить їх. Сам він нічого не видаляє: це завжди ваше натискання.' },
      { question: 'Чи можна все повернути?', answer: 'Зі Смітника — так: через ⌘Z або вручну, доки ви його не очистили; місце звільниться лише після цього. Частини, які видаляє їхня власна програма (simctl, sdkmanager, uv, npm, Ollama), повернути не можна, тому про них Ahti спершу питає.' },
      { question: 'Незабаром: що буде написано поруч із кнопкою видалення?', answer: 'Ще не випущено: це з’явиться в наступній версії Ahti, після 0.2.0. Поруч із кнопкою буде видно, скільки речей позначено, наприклад «Позначено 3 із 12», скільки приблизно місця звільниться і коли: для Смітника — коли ви його очистите. Поки Ahti шукає клони, тобто файли, які ділять місце з іншими, число показує верхню межу, і поруч написано «Це щонайбільше». Якщо на клони припадає помітна частина, буде вказано й видимий розмір речей. Окремий рядок назве найсерйозніший ризик: спершу роботу, якої, за даними git, більше ніде немає, потім особисте, незрозуміле й програми, а наприкінці те, що повернеться саме. Якщо частини видаляє їхня власна програма, рядок скаже, що вони оминають Смітник і повернути їх не можна. Про них Ahti, як і раніше, запитає окремо.' },
      { question: 'Незабаром: чому деякі назви на карті стоятимуть осторонь від точок?', answer: 'Ще не випущено: це теж з’явиться після 0.2.0. На щільній карті назва, якій забракло місця поруч із точкою, стане трохи осторонь, і до точки від неї піде тонка похила лінія. Вертикальна лінія з рискою внизу означає інше: вона веде вниз, до того, скільки місця насправді звільниться, якщо його ділять клони. Якщо місця все одно мало, першими ховаються назви менш важливих речей: наблизьте карту або наведіть вказівник на точку, щоб прочитати повну назву.' },
      { question: 'Як оновити?', answer: (cask ? 'Виконайте brew upgrade --cask bobuk-io/tap/ahti або замініть' : 'Замініть') + ' застосунок новим релізом. Сам Ahti оновлень не шукає.' },
    ],
    supportIntro: 'Якщо чогось немає на карті й що надіслати, коли щось пішло не так.',
    support: [
      { title: 'Чогось немає на карті', paragraphs: [], items: ['На карті видно файли й папки від 200 МБ.', 'Якщо рядок під картою каже, що папки закриті, увімкніть для Ahti повний доступ до диска й перевірте диск заново: ⌘R.', 'Пошта, повідомлення, паролі, файли iCloud, .ssh і .config не показуються ніколи.'] },
      { title: 'Річ не прибирається', paragraphs: [], items: ['Закрийте Steam, Final Cut або емулятор Android, якому вона належить.', 'Лишаються файли, відкриті агентом, версія в роботі й розмови, що змінювалися за останню годину.', 'Місце може повернутися лише після очищення Смітника, а локальні знімки Time Machine тримають його ще близько доби.'] },
      { title: 'Як безпечно повідомити про проблему', paragraphs: ['Відкрийте issue на GitHub: версії Ahti й macOS і чого ви очікували. Якщо бракує інструмента чи агента, назвіть його й опишіть, як улаштована його папка. Приберіть зі шляхів і знімків імена користувача, проєктів і ключі. Про проблеми безпеки пишіть за SECURITY.md, а не в публічний issue.'] },
      { title: 'Видалення', paragraphs: ['Ваші файли не зачіпаються. З --zap видаляться й налаштування Ahti.'], items: ['brew uninstall --cask bobuk-io/tap/ahti або видаліть /Applications/Ahti.app.', 'Якщо ви користувалися Jev, спершу натисніть «Видалити» поруч із його ключем у налаштуваннях.'] },
    ],
    privacyTitle: 'Дивиться на диск і нікому не розповідає', privacyIntro: 'Ahti читає назви, розміри й дати, щоб намалювати карту. У нього немає акаунта, аналітики і власного сервера.',
    privacy: [
      { title: 'Що зберігається на Mac', paragraphs: ['Тема й вибір агента лежать у налаштуваннях Ahti. В агента для чату є робоча папка в ~/Library/Application Support/Ahti/agent. Ключ Jev зберігається у В’язці ключів. Розмов ваших агентів Ahti не читає: лише назви, розміри й дати.'] },
      { title: 'Мережеві запити', paragraphs: ['Сам Ahti нічого не надсилає. За вашим натисканням агент у чаті отримує назви, папки, розміри, дати й стан у git через ваш власний акаунт у нього, домашня папка при цьому пишеться як ~; працює він у пісочниці. Jev отримує назву незрозумілої папки, назву папки над нею й до дванадцяти назв усередині. Перевірка в git-сервера звертається до сервера вашого репозиторію. Вміст файлів не надсилається.'] },
      { title: 'Видалення даних', paragraphs: ['Видаліть ключ Jev у налаштуваннях, потім виконайте brew uninstall --cask --zap bobuk-io/tap/ahti. Те, що агент пам’ятає про чат, лишається в його власній історії.'] },
    ],
  },
});
export default copy;
