import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { feedAnnouncement } from './feed-announcement.mjs';
const dist = new URL('../dist/', import.meta.url);
const locales = ['en', 'ru', 'uk'];
const catalog = JSON.parse(await readFile(new URL('../src/data/catalog.json', import.meta.url))).map(app => ({ slug: app.slug, repo: app.repoName, name: app.name }));
const snapshot = JSON.parse(await readFile(new URL('../src/data/public-repos.json', import.meta.url)));
// Visibility (a public repository) and availability (a published archive, a working cask) are separate facts of the snapshot.
const isPublic = repo => snapshot.repositories.includes(repo);
const installable = repo => isPublic(repo) && Boolean(snapshot.installation[repo]?.archive);
const hasCask = repo => installable(repo) && Boolean(snapshot.installation[repo].cask);
const active = catalog.filter(app => installable(app.repo));
const pathFor = (locale, route = '') => `/${locale === 'en' ? '' : locale + '/'}${route ? route + '/' : ''}`;
async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory() ? htmlFiles(new URL(entry.name + '/', directory)) : entry.name.endsWith('.html') ? [new URL(entry.name, directory)] : []))).flat();
}
const html = path => readFile(new URL('.' + path + 'index.html', dist), 'utf8');

test('Splash Finish documents both install methods, updater ownership and removal in every locale', async () => {
  if (!hasCask('splash-finish')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/splash-finish'));
    for (const text of ['0.3.13', 'brew install --cask bobuk-io/tap/splash-finish',
      'brew trust --cask bobuk-io/tap/splash-finish', 'brew upgrade --cask --greedy bobuk-io/tap/splash-finish',
      'Update Splash Finish via Homebrew', 'Sparkle', 'https://bobuk.io/apps/splash-finish/appcast.xml',
      'install.py', 'python3 -']) assert.ok(app.includes(text), `${locale}: ${text}`);
    const support = await html(pathFor(locale, 'apps/splash-finish/support'));
    for (const text of ['brew uninstall --cask bobuk-io/tap/splash-finish', '--zap', 'splash-finish install-skills']) {
      assert.ok(support.includes(text), `${locale}: ${text}`);
    }
    const privacy = await html(pathFor(locale, 'apps/splash-finish/privacy'));
    for (const text of ['bobuk.io/apps/splash-finish/appcast.xml', 'Homebrew', 'GitHub']) {
      assert.ok(privacy.includes(text), `${locale}: ${text}`);
    }
  }
});

test('Splash Finish feed serves signed versioned GitHub archives', async () => {
  const feed = await readFile(new URL('./apps/splash-finish/appcast.xml', dist), 'utf8');
  assert.match(feed, /^<\?xml/);
  assert.match(feed, /sparkle:version>\d+</);
  const version = feed.match(/sparkle:shortVersionString>([^<]+)</)?.[1];
  assert.ok(version);
  const urls = [...feed.matchAll(/<enclosure\b[^>]*\burl="([^"]+)"/g)].map(match => match[1]);
  assert.ok(urls.length > 0);
  for (const url of urls) assert.ok(url.startsWith('https://github.com/bobuk-io/splash-finish/releases/download/v'));
  assert.ok(urls[0].endsWith(`/v${version}/SplashFinish-${version}-universal.zip`));
  assert.match(feed, /sparkle:edSignature="[^"]+"/);
});

// Ahti is public and has an archive. Without its pages the tests below must fail and not pass in silence.
const noAhti = 'Ahti must be installable in public-repos.json, or its pages are not built';

test('Ahti documents what it knows, Homebrew, the Trash and its three languages in every locale', async () => {
  assert.ok(installable('ahti'), noAhti);
  const brew = hasCask('ahti') ? ['brew install --cask bobuk-io/tap/ahti', 'brew trust --cask bobuk-io/tap/ahti', 'brew upgrade --cask bobuk-io/tap/ahti'] : [];
  const languages = { en: 'In English, Russian and Ukrainian', ru: 'на английском, русском и украинском', uk: 'англійською, російською та українською' };
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ahti'));
    for (const text of [...brew,
      'node_modules', 'DerivedData', 'Claude Code', 'Codex', 'git', 'simctl', languages[locale],
      ...['map', 'applications', 'processes', 'duplicates', 'agents', 'settings'].map(name => `/images/shots/ahti/${name}-${locale}.webp`)]) assert.ok(app.includes(text), `${locale}: missing ${text}`);
    const support = await html(pathFor(locale, 'apps/ahti/support'));
    for (const text of ['brew uninstall --cask bobuk-io/tap/ahti', '--zap', 'SECURITY.md']) assert.ok(support.includes(text), `${locale}: support missing ${text}`);
    const privacy = await html(pathFor(locale, 'apps/ahti/privacy'));
    for (const text of ['Application Support/Ahti/agent', 'Jev', '--zap']) assert.ok(privacy.includes(text), `${locale}: privacy missing ${text}`);
  }
});

test('Ahti names the button that deletes the Jev key as the app does in every locale', async () => {
  assert.ok(installable('ahti'), noAhti);
  const steps = { en: 'first press Delete beside its key', ru: 'сначала нажмите «Удалить» рядом с его ключом', uk: 'спершу натисніть «Видалити» поруч із його ключем' };
  for (const locale of locales) {
    const support = await html(pathFor(locale, 'apps/ahti/support'));
    assert.ok(support.includes(steps[locale]), `${locale}: uninstall step missing ${steps[locale]}`);
  }
});

test('Ahti map and removal: displaced names, estimates, risks and the Trash in every locale', async () => {
  assert.ok(installable('ahti'), noAhti);
  const facts = {
    en: {
      removal: ['What stands beside the removal button?', ['“Marked 3 of 12”', 'about how much space comes free', 'for the Trash, when you empty it',
        'looks for clones', 'the number is an upper bound', '“At most”', 'how big the things look', 'A separate line names the strongest risk', 'git', 'personal things',
        'they go past the Trash and that it cannot be undone', 'still asks about them separately']],
      map: ['Why do some names on the map stand away from their points?', ['a thin slanted line leads from it to the point', 'An upright line with a foot means something else', 'less important things are hidden first']],
      back: ['Can I get things back?', ['From the Trash, yes: Command-Z', 'until you empty it; the space comes free only then', 'simctl, sdkmanager, uv, npm, Ollama', 'have no way back, so Ahti asks about them first']],
      card: ['Command-Z brings them back', 'The space comes free when you empty the Trash', 'is deleted after a separate question'],
    },
    ru: {
      removal: ['Что написано рядом с кнопкой удаления?', ['«Отмечено 3 из 12»', 'сколько примерно места освободится', 'для Корзины — когда вы её очистите',
        'ищет клоны', 'число показывает верхнюю границу', '«Это самое большее»', 'видимый размер вещей', 'Отдельная строка называет самый серьёзный риск', 'git', 'личное',
        'они минуют Корзину и вернуть их нельзя', 'по-прежнему спрашивает отдельно']],
      map: ['Почему некоторые названия на карте стоят в стороне от точек?', ['к точке от него идёт тонкая наклонная линия', 'Вертикальная линия с чертой внизу означает другое', 'первыми скрываются названия менее важных вещей']],
      back: ['Можно ли всё вернуть?', ['Из Корзины — да: через ⌘Z', 'пока вы её не очистили; место освободится только после этого', 'simctl, sdkmanager, uv, npm, Ollama', 'вернуть нельзя, поэтому о них Ahti сначала спрашивает']],
      card: ['⌘Z возвращает их', 'Место освободится, когда вы очистите Корзину', 'удаляется после отдельного вопроса'],
    },
    uk: {
      removal: ['Що написано поруч із кнопкою видалення?', ['«Позначено 3 із 12»', 'скільки приблизно місця звільниться', 'для Смітника — коли ви його очистите',
        'шукає клони', 'число показує верхню межу', '«Це щонайбільше»', 'видимий розмір речей', 'Окремий рядок називає найсерйозніший ризик', 'git', 'особисте',
        'вони оминають Смітник і повернути їх не можна', 'як і раніше, питає окремо']],
      map: ['Чому деякі назви на карті стоять осторонь від точок?', ['до точки від неї йде тонка похила лінія', 'Вертикальна лінія з рискою внизу означає інше', 'першими ховаються назви менш важливих речей']],
      back: ['Чи можна все повернути?', ['Зі Смітника — так: через ⌘Z', 'доки ви його не очистили; місце звільниться лише після цього', 'simctl, sdkmanager, uv, npm, Ollama', 'повернути не можна, тому про них Ahti спершу питає']],
      card: ['⌘Z повертає їх', 'Місце звільниться, коли ви очистите Смітник', 'видаляється після окремого запитання'],
    },
  };
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ahti'));
    const { removal, map, back, card } = facts[locale];
    for (const [question, texts] of [removal, map, back]) {
      const answers = app.split(`<summary>${question}</summary>`);
      assert.equal(answers.length, 2, `${locale}: Ahti must ask "${question}" once`);
      const answer = answers[1].split('</details>')[0];
      for (const text of texts) assert.ok(answer.includes(text), `${locale}: "${question}" missing "${text}"`);
    }
    const cards = app.split('<section class="features wrap">')[1]?.split('</section>')[0];
    assert.ok(cards, `${locale}: Ahti has no feature cards`);
    for (const text of card) assert.ok(cards.includes(text), `${locale}: Ahti feature cards missing "${text}"`);
  }
});

test('Ahti 0.3.0: builds, removed apps, Docker cache, What Grew, duplicates, removal of apps and CPU and Memory are released and give their limits in every locale', async () => {
  assert.ok(installable('ahti'), noAhti);
  // Facts of the README and of the release notes of 0.2.2, 0.2.3 and 0.3.0.
  const history = 'Application Support/Ahti/history';
  const docker = ['docker builder prune', 'Docker Desktop, OrbStack, Colima, Lima', 'Docker Offload'];
  const facts = {
    en: {
      cards: { 'It looks before it marks': ['Docker'], 'Exact duplicates': ['exactly the same contents', 'only on your click', 'only on this Mac', 'marks nothing in advance', 'at least one file of every group'],
        'Removing apps': ['provably its own', 'separately, and none is chosen in advance', 'go to the Trash and can come back', 'deleted for good after a question'],
        'CPU and memory': ['RSS', 'PID', 'only to look at', 'needs no scan of the disk'] },
      intro: ['An ordinary scan reads names, sizes and dates', 'Only the search for duplicates, which you start yourself, reads the contents of files, and only on this Mac'],
      faq: {
        'What do the four buttons at the top do?': ['Map (Command-1)', 'Duplicates (Command-D)', 'Applications (Command-U)', 'CPU and Memory (Command-P)'],
        'What’s new in 0.3.0?': ['Applications and CPU and Memory', '0.2.3', '0.2.2'],
        'How does Ahti check a build before it marks it?': ['Seven days', 'files that git keeps there', '*-keypair.json', 'cannot be read', 'git gives no answer', 'stays unmarked too', 'You can still mark it yourself', 'nothing moves until you answer'],
        'What does “App removed” mean?': ['~/Library/Containers', 'neither on this Mac nor running', 'proves nothing', 'never marked in advance', 'It goes to the Trash', 'Command-Z brings it back'],
        'How does Ahti clean the Docker build cache?': [...docker, '200 MB', 'After a separate question', 'deleted for good, past the Trash and with no way back', 'the next builds take longer', 'Images, containers and volumes stay', 'is not contacted, not even to measure'],
        'What does What Grew show?': ['nothing to compare yet', 'not what a removal would free', '“Cannot be compared”', 'stays on this Mac', '20 scans and 50 MB', 'One scan or all of them can be deleted', 'Agents and Jev never get the history'],
        'How does Ahti search for duplicates?': ['Command-D', 'only when you press Find Duplicates', '10 MB or more', 'not by the space it takes', 'Write another size', 'The 200 MB of the map do not matter', 'byte by byte to the end', 'Stop ends the search', 'nothing is shown'],
        'Where does Ahti look for duplicates?': ['builds, caches, folders of AI agents', 'A file that git keeps in a repository or a worktree is never offered', 'when git gives no answer', 'never downloaded', '“Not compared”'],
        'How does Ahti remove extra copies?': ['Nothing is marked in advance', 'by hand', 'the oldest file, the newest one or those in a folder you pick', 'At least one file of every group always stays', '(a hard link) does not count as a copy', 'compares the whole contents again', 'What has changed stays where it is', 'only to the Trash', 'Command-Z', 'never over a file that has taken the place'],
        'How much space does removing duplicates free?': ['estimate', 'once the Trash is empty', 'not a promise', 'Blocks shared with a clone', '“not known”', 'by less, or later', 'snapshots'],
        'Which apps does Ahti offer to remove?': ['/Applications and ~/Applications', 'right inside these two', 'Apple’s own apps and Ahti itself', 'is called unknown'],
        'Which files of an app does Ahti find?': ['six places of ~/Library', 'exactly the identifier of this app', 'Shared containers', 'no files are offered at all', 'settings, caches with logs, and data', 'nothing is chosen in advance', 'does not find every trace'],
        'How does an app go to the Trash and come back?': ['A running app stays', 'Ahti does not close it', 'until you empty the Trash', 'never over something that has taken the place'],
        'What if Homebrew installed the app?': ['a question of its own', 'cannot be undone', 'at exactly this path', 'brew uninstall --cask NAME', 'the very Homebrew that owns the app', 'no --zap', 'does not trust a cask for you', 'fails, is stopped or takes too long', 'does not move the app to the Trash instead', '“Way unknown”'],
        'What does CPU and Memory show?': ['RSS', 'PID', 'between two measurements', '100% is one core', 'more than 100%', 'not the memory of the whole system', '“Not available”', 'ends no process and frees no memory'],
        'When does CPU and Memory measure?': ['About every two seconds', 'does not depend on the scan of the disk', 'closed, minimized, hidden', 'stops at once', 'nothing is measured in the background', '“Measuring…”', 'the old numbers go'],
      },
      support: [['Builds, removed apps, Docker and What Grew', ['got no answer from git', '“App removed”', 'under 200 MB', 'when that disk shrinks', '“Cannot be compared”']],
        ['Duplicates', ['10 MB at first', '“Not compared”', 'at least one always stays', 'has changed since the search', 'does not overwrite it', 'The number is an estimate', 'a very short moment remains']],
        ['Removing apps', ['press Try Again', '“Way unknown”', '“Not offered”', 'does not move the app to the Trash instead', 'does not find every trace']],
        ['CPU and Memory', ['“Measuring…”', 'more than 100%', '“Not available”', 'RSS', '“No measurement”']]],
      privacy: [['Data stored on the Mac', [history, 'no file content', '20 scans and 50 MB', 'never leaves the Mac', 'agents and Jev do not get it']],
        ['What a scan asks about removed apps and Docker', ['~/Library/Containers', 'only through a local Docker']],
        ['What the search for duplicates reads', ['the one place where Ahti reads what is inside your files', 'short samples first, then the whole contents', 'only when you press Find Duplicates', 'only on this Mac', 'Contents, samples and results are not saved', 'not sent to Jev, chat agents or any other service', 'never downloaded']],
        ['What removing apps reads', ['Info.plist', 'never your documents', 'goes to no agent', 'unless you choose them', 'only after your yes']],
        ['What CPU and Memory reads', ['in memory only', 'No snapshots are saved', 'none are sent to chat agents, Jev or any other service']]],
      removal: ['Uninstall', 'Add --zap to delete Ahti’s settings and the saved scans too'], deletion: ['Deleting data', 'One saved scan or all of them can be deleted in What Grew'],
    },
    ru: {
      cards: { 'Сначала смотрит, потом отмечает': ['Docker'], 'Одинаковые файлы': ['полностью одинаковым содержимым', 'только по вашему нажатию', 'только на этом Mac', 'ничего не отмечает заранее', 'хотя бы один файл в каждой группе'],
        'Удаление программ': ['точно известно, что они её', 'выбираются отдельно, и заранее не выбрано ничего', 'уходит в Корзину, и их можно вернуть', 'удаляется навсегда после отдельного вопроса'],
        'Процессор и память': ['RSS', 'PID', 'только для просмотра', 'не требует проверки диска'] },
      intro: ['Обычная проверка диска читает имена, размеры и даты', 'Содержимое файлов читает только поиск одинаковых файлов', 'только на этом Mac'],
      faq: {
        'Что делают четыре кнопки вверху?': ['«Карта» (⌘1)', '«Одинаковые файлы» (⌘D)', '«Программы» (⌘U)', '«Процессор и память» (⌘P)'],
        'Что нового в 0.3.0?': ['«Программы» и «Процессор и память»', '0.2.3', '0.2.2'],
        'Как Ahti проверяет сборку, прежде чем отметить её?': ['7 дней', 'файлы, которые хранит git', '*-keypair.json', 'не удалось прочитать', 'git не ответил', 'отметки тоже нет', 'Отметить такую сборку можно самостоятельно', 'до ответа ничего не трогает'],
        'Что означает «Программа удалена»?': ['~/Library/Containers', 'на этом Mac её нет и она не запущена', 'ничего не доказывают', 'заранее она не отмечается никогда', 'Она уходит в Корзину', '⌘Z возвращает её'],
        'Как Ahti чистит кэш сборок Docker?': [...docker, '200 МБ', 'После отдельного вопроса', 'удаляется навсегда, минуя Корзину, вернуть его нельзя', 'следующие сборки пройдут дольше', 'Образы, контейнеры и тома остаются', 'не обращается даже для измерения'],
        'Что показывает «Что выросло»?': ['сравнивать пока не с чем', 'а не то, сколько освободит удаление', '«Нельзя сравнить»', 'остаётся на этом Mac', '20 проверок и 50 МБ', 'Одну проверку или все сразу можно удалить', 'Агенты и Jev историю не получают никогда'],
        'Как Ahti ищет одинаковые файлы?': ['⌘D', 'только когда вы нажмёте «Найти одинаковые»', 'от 10 МБ', 'а не место, которое он занимает', 'Порог можно изменить', 'Граница карты в 200 МБ здесь не действует', 'байт за байтом до конца', '«Остановить» сразу прерывает поиск', 'ничего не показывается'],
        'Где Ahti ищет одинаковые файлы?': ['сборки, кэши, папки ИИ-агентов', 'Файл, который git хранит в репозитории или worktree, не предлагается никогда', 'если git не ответил', 'никогда не скачивается', '«Не сравнивались»'],
        'Как Ahti убирает лишние копии?': ['Заранее ничего не отмечено', 'вручную', 'самый старый файл, самый новый или файлы из указанной папки', 'Хотя бы один файл каждой группы остаётся всегда', '(жёсткая ссылка) копией не считается', 'снова целиком сравнивает содержимое', 'То, что изменилось, остаётся на месте', 'только в Корзину', '⌘Z', 'никогда не перезаписывает файл'],
        'Сколько места освободит удаление одинаковых файлов?': ['оценка', 'после очистки Корзины', 'не обещание', 'Блоки, общие с клоном', '«неизвестно»', 'меньше или позже', 'снимки диска'],
        'Какие программы Ahti предлагает удалить?': ['/Applications и ~/Applications', 'лежащих прямо в них', 'программ Apple и самого Ahti', '«неизвестно»'],
        'Какие файлы программы находит Ahti?': ['шесть мест в ~/Library', 'точно идентификатором этой программы', 'Общие контейнеры', 'файлы не предлагаются вовсе', 'настройки, кэши с журналами и данные', 'заранее не выбрано ничего', 'Все следы программы так не найти'],
        'Как программа уходит в Корзину и как её вернуть?': ['Запущенная программа останется', 'Ahti её не закрывает', 'пока вы не очистили Корзину', 'никогда не перезаписывает'],
        'Что, если программу поставил Homebrew?': ['с отдельным вопросом', 'отменить его нельзя', 'именно по этому пути', 'brew uninstall --cask ИМЯ', 'того самого Homebrew, которому принадлежит программа', 'ни --zap', 'не доверяет cask за вас', 'не справился, был остановлен или работал слишком долго', 'не убирает программу в Корзину взамен', '«Способ неизвестен»'],
        'Что показывает «Процессор и память»?': ['RSS', 'PID', 'между двумя измерениями', '100% — это одно ядро', 'больше 100%', 'не память всей системы', '«Недоступно»', 'не завершает процессы и не освобождает память'],
        'Когда «Процессор и память» измеряет?': ['Примерно раз в две секунды', 'От проверки диска он не зависит', 'закрыто, свёрнуто, скрыто', 'сразу прекращаются', 'в фоне ничего не измеряется', '«Измеряю…»', 'старые числа исчезают'],
      },
      support: [['Сборки, удалённые программы, Docker и «Что выросло»', ['не получил ответа от git', '«Программа удалена»', 'меньше 200 МБ', 'когда этот диск уменьшится', '«Нельзя сравнить»']],
        ['Одинаковые файлы', ['сначала это 10 МБ', '«Не сравнивались»', 'хотя бы один остаётся всегда', 'изменились после поиска', 'не перезаписывает его', 'Число — это оценка', 'очень короткий миг']],
        ['Удаление программ', ['«Попробовать снова»', '«Способ неизвестен»', '«Не предлагается»', 'в Корзину взамен Ahti программу не убирает', 'все следы Ahti не находит']],
        ['«Процессор и память»', ['«Измеряю…»', 'больше 100%', '«Недоступно»', 'RSS', '«Нет измерения»']]],
      privacy: [['Что хранится на Mac', [history, 'не содержимое файлов', '20 проверок и 50 МБ', 'не покидает Mac', 'агенты и Jev её не получают']],
        ['Что проверка узнаёт об удалённых программах и Docker', ['~/Library/Containers', 'только через локальный Docker']],
        ['Что читает поиск одинаковых файлов', ['единственное место, где Ahti читает, что у ваших файлов внутри', 'сначала короткие образцы, затем целиком содержимое', 'только когда вы нажмёте «Найти одинаковые»', 'только на этом Mac', 'Содержимое, образцы и результаты не сохраняются', 'не отправляются ни Jev, ни агентам в чате, ни другим сервисам', 'никогда не скачивается']],
        ['Что читает удаление программ', ['Info.plist', 'никогда не ваши документы', 'не попадает ни к агентам', 'если вы их не выбрали', 'только после вашего согласия']],
        ['Что читает «Процессор и память»', ['только в памяти', 'Снимки не сохраняются', 'не отправляются ни агентам в чате, ни Jev, ни другим сервисам']]],
      removal: ['Удаление', 'С --zap удалятся и настройки Ahti, и сохранённые проверки диска'], deletion: ['Удаление данных', 'Одну сохранённую проверку или все сразу можно удалить'],
    },
    uk: {
      cards: { 'Спершу дивиться, потім позначає': ['Docker'], 'Однакові файли': ['повністю однаковим вмістом', 'лише за вашим натисканням', 'лише на цьому Mac', 'нічого не позначає заздалегідь', 'хоча б один файл у кожній групі'],
        'Видалення програм': ['точно відомо, що вони її', 'вибираються окремо, і заздалегідь не вибрано нічого', 'іде до Смітника, і їх можна повернути', 'видаляється назавжди після окремого запитання'],
        'Процесор і пам’ять': ['RSS', 'PID', 'лише для перегляду', 'не потребує перевірки диска'] },
      intro: ['Звичайна перевірка диска читає назви, розміри й дати', 'Вміст файлів читає лише пошук однакових файлів', 'лише на цьому Mac'],
      faq: {
        'Що роблять чотири кнопки вгорі?': ['«Карта» (⌘1)', '«Однакові файли» (⌘D)', '«Програми» (⌘U)', '«Процесор і пам’ять» (⌘P)'],
        'Що нового в 0.3.0?': ['«Програми» та «Процесор і пам’ять»', '0.2.3', '0.2.2'],
        'Як Ahti перевіряє збірку, перш ніж позначити її?': ['7 днів', 'файли, які зберігає git', '*-keypair.json', 'не вдалося прочитати', 'git не відповів', 'позначки теж немає', 'Позначити таку збірку можна самостійно', 'до відповіді нічого не чіпає'],
        'Що означає «Програму видалено»?': ['~/Library/Containers', 'на цьому Mac її немає і вона не запущена', 'нічого не доводять', 'заздалегідь вона не позначається ніколи', 'Вона йде до Смітника', '⌘Z повертає її'],
        'Як Ahti чистить кеш збірок Docker?': [...docker, '200 МБ', 'Після окремого запитання', 'видаляється назавжди, оминаючи Смітник, повернути його не можна', 'наступні збірки триватимуть довше', 'Образи, контейнери й томи залишаються', 'не звертається навіть для вимірювання'],
        'Що показує «Що виросло»?': ['порівнювати поки немає з чим', 'а не те, скільки звільнить видалення', '«Не можна порівняти»', 'лишається на цьому Mac', '20 перевірок і 50 МБ', 'Одну перевірку або всі одразу можна видалити', 'Агенти й Jev не отримують історію ніколи'],
        'Як Ahti шукає однакові файли?': ['⌘D', 'лише коли ви натиснете «Знайти однакові»', 'від 10 МБ', 'а не місце, яке він займає', 'Поріг можна змінити', 'Межа карти у 200 МБ тут не діє', 'байт за байтом до кінця', '«Зупинити» одразу перериває пошук', 'нічого не показується'],
        'Де Ahti шукає однакові файли?': ['збірки, кеші, папки ШІ-агентів', 'Файл, який git зберігає в репозиторії або worktree, не пропонується ніколи', 'якщо git не відповів', 'ніколи не завантажується', '«Не порівнювалися»'],
        'Як Ahti прибирає зайві копії?': ['Заздалегідь нічого не позначено', 'вручну', 'найстаріший файл, найновіший або файли з указаної папки', 'Хоча б один файл кожної групи залишається завжди', '(жорстке посилання) копією не вважається', 'знову повністю порівнює вміст', 'Те, що змінилося, залишається на місці', 'лише до Смітника', '⌘Z', 'ніколи не перезаписує файл'],
        'Скільки місця звільнить видалення однакових файлів?': ['оцінка', 'після очищення Смітника', 'не обіцянка', 'Блоки, спільні з клоном', '«невідомо»', 'менше або пізніше', 'знімки диска'],
        'Які програми Ahti пропонує видалити?': ['/Applications і ~/Applications', 'лежать просто в них', 'програм Apple і самого Ahti', '«невідомо»'],
        'Які файли програми знаходить Ahti?': ['шість місць у ~/Library', 'точно ідентифікатором цієї програми', 'Спільні контейнери', 'файли не пропонуються зовсім', 'налаштування, кеші з журналами й дані', 'заздалегідь не вибрано нічого', 'Усіх слідів програми так не знайти'],
        'Як програма йде до Смітника і як її повернути?': ['Запущена програма лишиться', 'Ahti її не закриває', 'доки ви не очистили Смітник', 'ніколи не перезаписує'],
        'Що, якщо програму встановив Homebrew?': ['з окремим запитанням', 'скасувати її не можна', 'саме за цим шляхом', 'brew uninstall --cask НАЗВА', 'того самого Homebrew, якому належить програма', 'ні --zap', 'не довіряє cask замість вас', 'не впорався, був зупинений або працював надто довго', 'не прибирає програму до Смітника натомість', '«Спосіб невідомий»'],
        'Що показує «Процесор і пам’ять»?': ['RSS', 'PID', 'між двома вимірюваннями', '100% — це одне ядро', 'понад 100%', 'не пам’ять усієї системи', '«Недоступно»', 'не завершує процеси й не звільняє пам’ять'],
        'Коли «Процесор і пам’ять» вимірює?': ['Приблизно раз на дві секунди', 'Від перевірки диска він не залежить', 'закрите, згорнуте, приховане', 'одразу припиняються', 'у фоні нічого не вимірюється', '«Вимірюю…»', 'старі числа зникають'],
      },
      support: [['Збірки, видалені програми, Docker і «Що виросло»', ['не отримав відповіді від git', '«Програму видалено»', 'менший за 200 МБ', 'коли цей диск зменшиться', '«Не можна порівняти»']],
        ['Однакові файли', ['спершу це 10 МБ', '«Не порівнювалися»', 'хоча б один залишається завжди', 'змінилися після пошуку', 'не перезаписує його', 'Число — це оцінка', 'дуже коротка мить']],
        ['Видалення програм', ['«Спробувати знову»', '«Спосіб невідомий»', '«Не пропонується»', 'до Смітника натомість Ahti програму не прибирає', 'усіх слідів Ahti не знаходить']],
        ['«Процесор і пам’ять»', ['«Вимірюю…»', 'понад 100%', '«Недоступно»', 'RSS', '«Немає вимірювання»']]],
      privacy: [['Що зберігається на Mac', [history, 'не вміст файлів', '20 перевірок і 50 МБ', 'не залишає Mac', 'агенти й Jev її не отримують']],
        ['Що перевірка дізнається про видалені програми й Docker', ['~/Library/Containers', 'лише через локальний Docker']],
        ['Що читає пошук однакових файлів', ['єдине місце, де Ahti читає, що у ваших файлах усередині', 'спершу короткі зразки, потім повністю вміст', 'лише коли ви натиснете «Знайти однакові»', 'лише на цьому Mac', 'Вміст, зразки й результати не зберігаються', 'не надсилаються ні Jev, ні агентам у чаті, ні іншим сервісам', 'ніколи не завантажується']],
        ['Що читає видалення програм', ['Info.plist', 'ніколи не ваші документи', 'не потрапляє ні до агентів', 'якщо ви їх не вибрали', 'лише після вашої згоди']],
        ['Що читає «Процесор і пам’ять»', ['лише в пам’яті', 'Знімки не зберігаються', 'не надсилаються ні агентам у чаті, ні Jev, ні іншим сервісам']]],
      removal: ['Видалення', 'З --zap видаляться й налаштування Ahti, і збережені перевірки диска'], deletion: ['Видалення даних', 'Одну збережену перевірку або всі одразу можна видалити'],
    },
  };
  for (const locale of locales) {
    const { cards, intro, faq, support, privacy, removal, deletion } = facts[locale];
    const app = await html(pathFor(locale, 'apps/ahti'));
    const help = await html(pathFor(locale, 'apps/ahti/support'));
    const data = await html(pathFor(locale, 'apps/ahti/privacy'));
    const check = (page, open, close, texts) => {
      const blocks = page.split(open);
      assert.equal(blocks.length, 2, `${locale}: "${open}" must stand once`);
      const block = blocks[1].split(close)[0];
      for (const text of texts) assert.ok(block.includes(text), `${locale}: "${open}" missing "${text}"`);
    };
    for (const [title, texts] of Object.entries(cards)) check(app, `<h2>${title}</h2>`, '</div>', texts);
    for (const [question, texts] of Object.entries(faq)) check(app, `<summary>${question}</summary>`, '</details>', texts);
    for (const page of [app, help, data]) assert.doesNotMatch(page, /Coming next|Not released yet|Скоро[:,]|Ещё не выпущено|Незабаром[:,]|Ще не випущено/i, `${locale}: everything on the pages of Ahti is released`);
    for (const [title, texts] of support) check(help, `<h2>${title}</h2>`, '</section>', texts);
    check(help, `<h2>${removal[0]}</h2>`, '</section>', [removal[1]]);
    check(data, '<p class="lead">', '</p>', intro);
    for (const [title, texts] of privacy) check(data, `<h2>${title}</h2>`, '</section>', texts);
    check(data, `<h2>${deletion[0]}</h2>`, '</section>', [deletion[1]]);
  }
});

test('Ting shows how to set a second leader in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ting'));
    const support = await html(pathFor(locale, 'apps/ting/support'));
    assert.ok(app.includes('Ting 0.7.15'), locale);
    assert.ok(support.includes('Settings › General › Second leader'), locale);
  }
});

test('Ting documents Homebrew installation, updates and safe removal in every locale', async () => {
  if (!hasCask('ting')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ting'));
    for (const command of ['brew install --cask bobuk-io/tap/ting', 'brew trust --cask bobuk-io/tap/ting', 'brew upgrade --cask --greedy bobuk-io/tap/ting']) {
      assert.ok(app.includes(command), `${locale}: missing ${command}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    assert.ok(support.includes('brew uninstall --cask bobuk-io/tap/ting'), locale);
    assert.ok(support.includes('--zap'), locale);
  }
});

test('every page has correct language, metadata, one h1, and working local links/assets/anchors', async () => {
  for (const file of await htmlFiles(dist)) {
    const source = await readFile(file, 'utf8');
    const relative = file.pathname.slice(dist.pathname.length);
    const language = relative.startsWith('ru/') ? 'ru' : relative.startsWith('uk/') ? 'uk' : 'en';
    assert.equal((source.match(/<h1[\s>]/g) || []).length, 1, relative);
    assert.ok(source.includes(`<html lang="${language}"`), relative);
    assert.match(source, /<meta name="description"/);
    assert.match(source, /rel="canonical"/);
    for (const [, raw] of source.matchAll(/(?:href|src)="([^"\s]+)"/g)) {
      if (!raw.startsWith('/') && !raw.startsWith('#')) continue;
      const url = new URL(raw, new URL(relative.replace(/index\.html$/, ''), 'https://test.invalid/'));
      const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
      const target = new URL('.' + path, dist);
      await access(target);
      if (url.hash && path.endsWith('.html')) {
        assert.ok((await readFile(target, 'utf8')).includes(`id="${url.hash.slice(1)}"`), `Missing anchor ${raw} from ${relative}`);
      }
    }
  }
});

test('language alternatives preserve page identity and canonical language', async () => {
  const routes = ['', 'support', ...active.flatMap(app => ['', '/support', '/privacy'].map(suffix => `apps/${app.slug}${suffix}`))];
  for (const route of routes) for (const locale of locales) {
    const source = await html(pathFor(locale, route));
    for (const alternate of [...locales, 'x-default']) {
      const url = pathFor(alternate === 'x-default' ? 'en' : alternate, route);
      const tag = source.match(new RegExp(`<link rel="alternate" hreflang="${alternate}" href="([^"]+)"`));
      assert.ok(tag, `${locale} ${route} missing ${alternate}`);
      assert.equal(new URL(tag[1]).pathname, url);
      if (alternate !== 'x-default') assert.ok(source.includes(`href="${url}" lang="${alternate}" hreflang="${alternate}"`));
    }
    const canonical = source.match(/rel="canonical" href="([^"]+)"/)[1];
    assert.equal(new URL(canonical).pathname, pathFor(locale, route));
  }
});

const decoded = text => text.replaceAll('&#38;', '&').replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
const between = (source, start, end) => source.includes(start) ? source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start))) : '';
const anchors = source => [...source.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(match => decoded(match[1]));

test('only installable public apps are in the catalog, support, releases, sitemap and routes of each language', async () => {
  const slugs = active.map(app => app.slug);
  const sitemap = await readFile(new URL('sitemap.xml', dist), 'utf8');
  for (const locale of locales) {
    const homepage = await html(pathFor(locale));
    const cards = [...homepage.matchAll(/id="app-([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(cards, slugs, `${locale}: homepage cards`);
    const support = await html(pathFor(locale, 'support'));
    assert.deepEqual([...support.matchAll(/class="support-row" href="([^"]+)"/g)].map(match => match[1]), slugs.map(slug => pathFor(locale, `apps/${slug}/support`)), `${locale}: support navigation`);
    const pages = (await htmlFiles(new URL('.' + pathFor(locale, 'apps'), dist)).catch(error => {
      if (error.code === 'ENOENT') return [];
      throw error;
    })).map(file => file.pathname.split('/apps/')[1].split('/')[0]);
    assert.deepEqual([...new Set(pages)].sort(), [...slugs].sort(), `${locale}: routes`);
    for (const app of catalog) {
      assert.equal(sitemap.includes(pathFor(locale, `apps/${app.slug}`) + '</loc>'), slugs.includes(app.slug), `${locale} ${app.slug}: sitemap`);
      // A public app without a build keeps its name in the repository list; a private one is nowhere.
      assert.equal(homepage.includes(app.name), isPublic(app.repo), `${locale}: ${app.name}`);
    }
    assert.ok(!homepage.includes('apps.apple.com'));
  }
});

test('every public repository keeps its source link on the homepage of each language', async () => {
  const urls = snapshot.repositories.map(name => `https://github.com/bobuk-io/${name}`).sort();
  for (const locale of locales) {
    const list = between(await html(pathFor(locale)), 'id="source"', '</ul>');
    assert.deepEqual(anchors(list).sort(), urls, locale);
  }
  for (const app of active) for (const locale of locales) {
    assert.ok(anchors(await html(pathFor(locale, `apps/${app.slug}`))).includes(`https://github.com/bobuk-io/${app.repo}`), `${locale} ${app.slug}: source link`);
  }
});

test('downloads and Homebrew commands follow the verified archive and cask in every language', async () => {
  for (const app of active) for (const locale of locales) {
    const { archive, cask } = snapshot.installation[app.repo];
    const label = `${locale} ${app.slug}`;
    const page = await html(pathFor(locale, `apps/${app.slug}`));
    const install = between(page, 'id="install"', '</section>');
    assert.ok(install, `${label}: #install`);
    assert.ok(archive.url.startsWith(`https://github.com/bobuk-io/${app.repo}/releases/download/`) && archive.url.endsWith('.zip'), `${label}: ${archive.url}`);
    assert.ok(anchors(install).includes(archive.url), `${label}: direct download`);
    const schema = JSON.parse(page.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(schema.downloadUrl, archive.url, label);
    assert.equal(schema.softwareVersion, archive.version, label);
    assert.equal(decoded(install).includes(`brew install --cask bobuk-io/tap/${app.slug}`), Boolean(cask), `${label}: Homebrew command`);
  }
  const archives = active.map(app => snapshot.installation[app.repo].archive.url);
  for (const file of await htmlFiles(dist)) {
    const source = decoded(await readFile(file, 'utf8'));
    for (const url of anchors(source)) {
      assert.ok(!/\/releases\/latest\b/.test(url), `${file.pathname}: ${url} is not a verified archive`);
      if (url.includes('/releases/download/')) assert.ok(archives.includes(url), `${file.pathname}: ${url}`);
    }
    for (const [, token] of source.matchAll(/brew install (?:--\w+ )*bobuk-io\/tap\/([a-z0-9-]+)/g)) {
      assert.ok(hasCask(catalog.find(app => app.slug === token)?.repo), `${file.pathname}: brew install of ${token} without a cask`);
    }
  }
});

test('Ahti has one catalog entry in each language and it opens its own pages', async () => {
  assert.ok(installable('ahti'), noAhti);
  for (const locale of locales) {
    const homepage = await html(pathFor(locale));
    const page = pathFor(locale, 'apps/ahti');
    assert.equal(homepage.split('id="app-ahti"').length - 1, 1, locale);
    const start = homepage.lastIndexOf('<article', homepage.indexOf('id="app-ahti"'));
    assert.deepEqual(anchors(homepage.slice(start, homepage.indexOf('</article>', start))), [page, `${page}#install`], locale);
    const nav = between(await html(page), 'class="wrap product-nav"', '</nav>');
    for (const route of [page, `${page}support/`, `${page}privacy/`]) {
      assert.ok(anchors(nav).includes(route), `${locale}: ${route}`);
      assert.match(await html(route), /<h1[\s>]/);
    }
  }
});

test('all products have their own translated content, structured data, and store URLs', async () => {
  const sitemap = await readFile(new URL('sitemap.xml', dist), 'utf8');
  for (const app of active) for (const locale of locales) {
    const root = pathFor(locale, `apps/${app.slug}`);
    const source = await html(root);
    const schema = JSON.parse(source.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(schema['@type'], 'SoftwareApplication');
    assert.equal(schema.name, app.name);
    assert.equal(schema.inLanguage, locale);
    for (const route of ['support', 'privacy']) {
      const page = await html(root + route + '/');
      assert.ok(sitemap.includes(root + route + '/'));
      assert.ok(page.includes(app.name));
      if (app.slug === 'hascs') {
        assert.ok(page.includes('Keychain') || page.includes('ключ'));
        assert.ok(!page.includes('splash-finish uninstall-skills'));
      }
    }
  }
  assert.match(sitemap, /hreflang="uk"/);
  assert.match(await readFile(new URL('robots.txt', dist), 'utf8'), /Sitemap:/);
});

test('Splash Finish release and upgrade instructions are available in every locale', async () => {
  if (!installable('splash-finish')) return;
  for (const locale of locales) {
    for (const section of ['', '/support']) {
      const source = await html(pathFor(locale, `apps/splash-finish${section}`));
      assert.ok(source.includes('0.3.8'), `${locale}${section}: release version`);
      assert.ok(source.includes('/jewter') || section === '/support');
      assert.ok(source.includes('SPLASH_FINISH_DISABLED=1'), `${locale}${section}: worker opt-out`);
      assert.ok(source.includes('splash-finish install-skills'), `${locale}${section}: integration refresh`);
      assert.ok(source.includes('/reload'), `${locale}${section}: pi reload`);
    }
  }
});

test('Splash Finish 0.4.0 announces answering Claude Code, Codex and MCP questions in the card in every locale', async () => {
  if (!installable('splash-finish')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/splash-finish'));
    for (const text of ['0.4.0', 'ask_choice', 'codex queue']) {
      assert.ok(app.includes(text), `${locale}: missing ${text}`);
    }
    assert.ok(app.includes('AskUserQuestion') || app.includes('--questions on'), `${locale}: missing Claude Code questions`);
    assert.ok(app.indexOf('0.4.0?') < app.indexOf('0.3.19?'), `${locale}: 0.4.0 must come first`);
    const support = await html(pathFor(locale, 'apps/splash-finish/support'));
    for (const text of ['0.4.0', '127.0.0.1']) {
      assert.ok(support.includes(text), `${locale}: support missing ${text}`);
    }
    const privacy = await html(pathFor(locale, 'apps/splash-finish/privacy'));
    assert.ok(privacy.includes('127.0.0.1'), `${locale}: privacy missing 127.0.0.1`);
    assert.ok(privacy.includes('ask_choice') || privacy.includes('MCP'), `${locale}: privacy missing ask_choice or MCP`);
  }
});

test('Splash Finish 0.3.18 announces Oh My Pi (OMP) and Agterm session links in every locale', async () => {
  if (!installable('splash-finish')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/splash-finish'));
    for (const text of ['0.3.18', 'Oh My Pi (OMP)', '--agent omp', 'agterm://']) {
      assert.ok(app.includes(text), `${locale}: missing ${text}`);
    }
    assert.ok(app.indexOf('0.3.18?') < app.indexOf('0.3.17?'), `${locale}: 0.3.18 must come first`);
    const support = await html(pathFor(locale, 'apps/splash-finish/support'));
    for (const text of ['0.3.18', 'OMP_PROFILE', 'PI_CONFIG_DIR', 'agterm://session/']) {
      assert.ok(support.includes(text), `${locale}: support missing ${text}`);
    }
  }
});

test('Splash Finish 0.3.17, Ting 0.7.19, lowkey 0.1.3 and HAScS 0.3.4 announce BobukKit 0.5.0 updates in every locale', async () => {
  for (const locale of locales) {
    if (installable('splash-finish')) {
      const app = await html(pathFor(locale, 'apps/splash-finish'));
      const support = await html(pathFor(locale, 'apps/splash-finish/support'));
      for (const text of ['0.3.17', 'BobukKit 0.5.0', 'More colors', 'Auto']) {
        assert.ok(app.includes(text), `${locale}: splash-finish missing ${text}`);
      }
      assert.ok(app.indexOf('0.3.17?') < app.indexOf('0.3.16?'), `${locale}: 0.3.17 must come first`);
      assert.ok(support.includes('0.3.17') && support.includes('More colors'), `${locale}: splash-finish support missing 0.3.17`);
    }
    if (installable('ting')) {
      const app = await html(pathFor(locale, 'apps/ting'));
      const support = await html(pathFor(locale, 'apps/ting/support'));
      for (const text of ['Ting 0.7.19', 'More colors', 'Catppuccin', 'Kanagawa']) {
        assert.ok(app.includes(text), `${locale}: ting missing ${text}`);
      }
      assert.ok(support.includes('Ting 0.7.19') && support.includes('BobukKit 0.5.0'), `${locale}: ting support missing 0.7.19`);
    }
    if (installable('lowkey')) {
      const app = await html(pathFor(locale, 'apps/lowkey'));
      const support = await html(pathFor(locale, 'apps/lowkey/support'));
      for (const text of ['lowkey 0.1.3', 'BobukKit 0.5.0', 'More colors', '⌘L']) {
        assert.ok(app.includes(text), `${locale}: lowkey missing ${text}`);
      }
      assert.ok(support.includes('lowkey 0.1.3') && support.includes('More colors'), `${locale}: lowkey support missing 0.1.3`);
    }
    if (installable('HAScS')) {
      const app = await html(pathFor(locale, 'apps/hascs'));
      const support = await html(pathFor(locale, 'apps/hascs/support'));
      assert.ok(app.includes('0.3.4') && app.includes('BobukKit 0.5.0'), `${locale}: hascs missing 0.3.4`);
      assert.ok(support.includes('HAScS 0.3.4') && support.includes('BobukKit 0.5.0'), `${locale}: hascs support missing 0.3.4`);
    }
  }
});

test('Splash Finish 0.3.16 announces Antigravity, Copilot CLI, Codex async questions and Snooze in every locale', async () => {
  if (!installable('splash-finish')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/splash-finish'));
    for (const text of ['0.3.16', 'Antigravity', 'Copilot CLI', 'ask_question', 'Unsnooze']) {
      assert.ok(app.includes(text), `${locale}: missing ${text}`);
    }
    assert.ok(app.indexOf('0.3.16?') < app.indexOf('0.3.15?'), `${locale}: 0.3.16 must come first`);
    const support = await html(pathFor(locale, 'apps/splash-finish/support'));
    for (const text of ['0.3.16', 'ANTIGRAVITY_CONFIG_DIR', 'COPILOT_HOME', 'Unsnooze']) {
      assert.ok(support.includes(text), `${locale}: support missing ${text}`);
    }
  }
});

test('Ting 0.7.18 documents fuzzy search, Clipbawd image previews and ⌘, Settings in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['Ting 0.7.18', 'Rank by apps you use', 'Clipbawd', 'PNG', '⌘,']) {
      assert.ok(app.includes(text), `${locale}: missing ${text}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Ting 0.7.18', 'app-usage.json', 'Keys &amp; Launch', 'PNG', '⌘,']) {
      assert.ok(support.includes(text), `${locale}: support missing ${text}`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    assert.ok(privacy.includes('app-usage.json'), `${locale}: privacy missing app-usage.json`);
  }
});

test('Splash Finish 0.3.15 announces the snooze fix in every locale', async () => {
  if (!installable('splash-finish')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/splash-finish'));
    for (const text of ['0.3.15', 'Snooze', '⌘C', '/Applications', 'BobukKit']) {
      assert.ok(app.includes(text), `${locale}: missing ${text}`);
    }
    assert.ok(app.indexOf('0.3.15?') < app.indexOf('0.3.14?'), `${locale}: 0.3.15 must come first`);
  }
});

test('Splash Finish 0.3.14 announces the BobukKit window in every locale', async () => {
  if (!installable('splash-finish')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/splash-finish'));
    for (const text of ['0.3.14', 'BobukKit', 'Ting', 'lowkey']) {
      assert.ok(app.includes(text), `${locale}: missing ${text}`);
    }
    assert.ok(app.indexOf('0.3.14') < app.indexOf('0.3.13'), `${locale}: 0.3.14 must come first`);
  }
});

test('HAScS 0.3.3 announces shared localized hints in every locale', async () => {
  if (!installable('HAScS')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/hascs'));
    for (const text of ['0.3.3', 'BobukKit', 'Keychain']) {
      assert.ok(app.includes(text), `${locale}: HAScS missing ${text}`);
    }
  }
});

test('lowkey address result and profile in every locale', async () => {
  if (!installable('lowkey')) return;
  // The preview is not released: it is announced for after 0.1.7. The routing it shows already ships.
  const facts = {
    en: {
      preview: ['Coming next: how will I see what Return opens, and in which profile?', [
        'Not released yet: this comes in the next version of lowkey, after 0.1.7', 'before you press Return: the action and the profile',
        'If Command-Return does something else, it will have its own line', 'or its alias if there is no title, and never the domain', 'two saved profiles on the same domain',
        'the one profile that all windows opened by address use', 'no tabs and no permanent address bar']],
      routes: ['What do Return, Command-Return and Command-Shift-L open?', [
        'Command-L with an alias shows the site’s existing window, even a hidden one; if the site has no window, it opens a new one. Command-Return does the same.',
        'Command-L with an address replaces the page of an ordinary window, and Command-Return opens a new ordinary window instead',
        'From a saved-site window, or with no window, both keys open a new ordinary window',
        'in the current window and keeps its exact profile, also in popups; Command-Return does the same',
        'It never switches to the alias’s own profile', 'already works in the released version']],
      features: ['Coming next, not released yet: the panel will show what Return opens and in which profile', 'with Return or Command-Return'],
    },
    ru: {
      preview: ['Скоро: как увидеть, что откроет Return и в каком профиле?', [
        'Ещё не выпущено: это появится в следующей версии lowkey, после 0.1.7', 'ещё до нажатия Return: действие и профиль',
        'Если Command-Return делает другое, для него будет своя строка', 'а без названия — по алиасу, но никогда по домену', 'два сохранённых профиля на одном домене',
        'один общий профиль всех окон, открытых по адресу', 'без вкладок и постоянной адресной строки']],
      routes: ['Что открывают Return, Command-Return и Command-Shift-L?', [
        'Command-L с алиасом показывает уже открытое окно сайта, даже скрытое; если окна нет, открывает новое. Command-Return делает то же самое.',
        'Command-L с адресом заменяет страницу обычного окна, а Command-Return вместо этого открывает новое обычное окно',
        'Из окна сохранённого сайта, а также когда окон нет, и Return, и Command-Return открывают новое обычное окно',
        'в текущем окне и сохраняет именно его профиль, в том числе во всплывающих окнах; Command-Return делает то же самое',
        'На собственный профиль алиаса lowkey при этом не переключается', 'уже работает в выпущенной версии']],
      features: ['Скоро, ещё не выпущено: панель покажет, что откроет Return и в каком профиле', 'и по Return, и по Command-Return'],
    },
    uk: {
      preview: ['Незабаром: як побачити, що відкриє Return і в якому профілі?', [
        'Ще не випущено: це з’явиться в наступній версії lowkey, після 0.1.7', 'ще до натискання Return: дію та профіль',
        'Якщо Command-Return робить інше, для нього буде окремий рядок', 'а без назви — аліас, але ніколи не домен', 'два збережені профілі на одному домені',
        'один спільний профіль усіх вікон, відкритих за адресою', 'без вкладок і постійного адресного рядка']],
      routes: ['Що відкривають Return, Command-Return і Command-Shift-L?', [
        'Command-L з аліасом показує вже відкрите вікно сайту, навіть приховане; якщо вікна немає, відкриває нове. Command-Return робить те саме.',
        'Command-L з адресою замінює сторінку звичайного вікна, а Command-Return натомість відкриває нове звичайне вікно',
        'З вікна збереженого сайту, а також коли вікон немає, і Return, і Command-Return відкривають нове звичайне вікно',
        'в поточному вікні та зберігає саме його профіль, зокрема у спливних вікнах; Command-Return робить те саме',
        'На власний профіль аліаса lowkey при цьому не перемикається', 'вже працює у випущеній версії']],
      features: ['Незабаром, ще не випущено: панель покаже, що відкриє Return і в якому профілі', 'і за Return, і за Command-Return'],
    },
  };
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/lowkey'));
    const { preview, routes, features } = facts[locale];
    for (const [[question, texts], labels] of [[preview, ['replace this page · shared ordinary profile', 'profile “Mail (work)”']], [routes, []]]) {
      const answer = app.split(`<summary>${question}</summary>`)[1]?.split('</details>')[0];
      assert.ok(answer, `${locale}: lowkey has no question "${question}"`);
      for (const text of [...texts, ...labels]) assert.ok(answer.includes(text), `${locale}: "${question}" missing "${text}"`);
    }
    const cards = app.split('<section class="features wrap">')[1]?.split('</section>')[0];
    assert.ok(cards, `${locale}: lowkey has no feature cards`);
    for (const text of features) assert.ok(cards.includes(text), `${locale}: lowkey feature cards missing "${text}"`);
  }
});

test('lowkey 0.1.6 announces js and list-frames in every locale', async () => {
  if (!installable('lowkey')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/lowkey'));
    const support = await html(pathFor(locale, 'apps/lowkey/support'));
    const guide = await html(pathFor(locale, 'apps/lowkey/lowkeyctl'));
    for (const [name, page, extra] of [['lowkey', app, []], ['lowkey support', support, ['js']]]) {
      for (const text of ['lowkey 0.1.6', 'list-frames', 'Allow scripts from lowkeyctl', ...extra]) {
        assert.ok(page.includes(text), `${locale}: ${name} missing ${text}`);
      }
      assert.ok(page.indexOf('lowkey 0.1.6') < page.indexOf('lowkey 0.1.5'), `${locale}: ${name} lists 0.1.5 before 0.1.6`);
    }
    const since = { en: 'Starting with lowkey 0.1.6', ru: 'Начиная с lowkey 0.1.6', uk: 'Починаючи з lowkey 0.1.6' }[locale];
    for (const command of ['js CODE [--timeout MS] [--frame N] [--json]', 'list-frames [--json]']) {
      const row = guide.split('<tr').find(part => part.includes(`>${command}<`));
      assert.ok(row, `${locale}: lowkeyctl guide has no row for ${command}`);
      assert.ok(row.includes(since), `${locale}: lowkeyctl ${command} row missing "${since}"`);
      assert.ok(row.includes('Allow scripts from lowkeyctl'), `${locale}: lowkeyctl ${command} row missing the switch name`);
    }
  }
});

test('lowkey 0.1.5 announces navigate and read in every locale', async () => {
  if (!installable('lowkey')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/lowkey'));
    const support = await html(pathFor(locale, 'apps/lowkey/support'));
    const guide = await html(pathFor(locale, 'apps/lowkey/lowkeyctl'));
    for (const text of ['lowkey 0.1.5', 'navigate', 'BobukKit 0.17.3']) {
      assert.ok(app.includes(text), `${locale}: lowkey missing ${text}`);
    }
    for (const text of ['lowkey 0.1.5', 'navigate', 'read --json']) {
      assert.ok(support.includes(text), `${locale}: lowkey support missing ${text}`);
    }
    for (const text of ['navigate URL', 'read [--json]']) {
      assert.ok(guide.includes(text), `${locale}: lowkeyctl guide missing ${text}`);
    }
    const since = { en: 'Starting with lowkey 0.1.5', ru: 'Начиная с lowkey 0.1.5', uk: 'Починаючи з lowkey 0.1.5' }[locale];
    for (const command of ['navigate URL', 'read [--json] [--timeout SECONDS]']) {
      const row = guide.split('<tr').find(part => part.includes(`>${command}<`));
      assert.ok(row, `${locale}: lowkeyctl guide has no row for ${command}`);
      assert.ok(row.includes(since), `${locale}: lowkeyctl ${command} row missing "${since}"`);
    }
  }
});

test('lowkey 0.1.4 announces the Save as PDF button and the Q glyph in every locale', async () => {
  if (!installable('lowkey')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/lowkey'));
    const support = await html(pathFor(locale, 'apps/lowkey/support'));
    for (const text of ['lowkey 0.1.4', 'PDF', 'BobukKit 0.16.0']) {
      assert.ok(app.includes(text), `${locale}: lowkey missing ${text}`);
    }
    for (const text of ['lowkey 0.1.4', 'pdfButton', 'Save as PDF button']) {
      assert.ok(support.includes(text), `${locale}: lowkey support missing ${text}`);
    }
  }
});

test('lowkey has lowercase branding and complete public release facts in every locale', async () => {
  if (!installable('lowkey')) return;
  const entry = catalog.find(app => app.slug === 'lowkey');
  assert.equal(entry?.name, 'lowkey');
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/lowkey'));
    const support = await html(pathFor(locale, 'apps/lowkey/support'));
    const privacy = await html(pathFor(locale, 'apps/lowkey/privacy'));
    for (const text of ['0.1.2', 'save-pdf', 'Tint', 'lowkeyctl', 'lowkey.app', '/Applications', 'Command-Shift-L', 'GitHub Releases', 'SHA-256', ...(hasCask('lowkey') ? ['Homebrew'] : [])]) {
      assert.ok(app.includes(text), `${locale}: missing lowkey fact ${text}`);
    }
    for (const text of ['~/.config/lowkey/config.json', 'Library/Application Support/Lowkey/history.json', 'WebKit']) {
      assert.ok(support.includes(text), `${locale}: lowkey support missing ${text}`);
      assert.ok(privacy.includes(text), `${locale}: lowkey privacy missing ${text}`);
    }
    assert.ok(!app.includes('TODO(landing)'), `${locale}: unfinished lowkey copy`);
  }
});

test('Ting 0.7.16 documents native lowkey PDF steps in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ting'));
    const guide = await html(pathFor(locale, 'apps/ting/micro-apps'));
    for (const text of ['0.7.16', '0.1.2', 'save-pdf']) {
      assert.ok(app.includes(text), `${locale}: missing PDF release ${text}`);
      assert.ok(guide.includes(text), `${locale}: missing PDF guide ${text}`);
    }
    for (const text of ['demo-page.pdf', 'timeout: 60', 'A4']) {
      assert.ok(guide.includes(text), `${locale}: missing PDF example ${text}`);
    }
  }
});

test('lowkey guide documents PDF export in every locale', async () => {
  if (!installable('lowkey')) return;
  for (const locale of locales) {
    const guide = await html(pathFor(locale, 'apps/lowkey/lowkeyctl'));
    for (const text of ['save-pdf', 'Save as PDF', 'A4', '0.1.2']) {
      assert.ok(guide.includes(text), `${locale}: missing PDF fact ${text}`);
    }
  }
});

test('Splash Finish 0.3.12 documents Rex setup in every locale', async () => {
  if (!installable('splash-finish')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/splash-finish'));
    assert.ok(app.includes('0.3.12'), `${locale}: Rex release version`);
    for (const text of ['Rex', 'Remote Control', 'splash-finish install-skills', '/reload']) {
      assert.ok(app.includes(text), `${locale}: missing ${text}`);
    }
    const support = await html(pathFor(locale, 'apps/splash-finish/support'));
    assert.ok(support.includes('Rex CLI') && support.includes('Remote Control'), `${locale}: Rex requirements`);
  }
});

test('UI copy is translated, not just the language selector', async () => {
  const expected = { en: ['Less noise.', 'Support'], ru: ['Меньше шума.', 'Поддержка'], uk: ['Менше шуму.', 'Підтримка'] };
  for (const locale of locales) {
    const source = await html(pathFor(locale));
    for (const text of expected[locale]) assert.ok(source.includes(text));
    for (const other of locales.filter(other => other !== locale)) assert.ok(!source.includes(expected[other][0]));
  }
});


test('Ting documents release 0.3.1 panel spacing and local launcha data in every locale', async () => {
  if (!installable('ting')) return;
  const headings = {
    en: 'launcha — Ting 0.3.0',
    ru: 'launcha — Ting 0.3.0',
    uk: 'launcha — Ting 0.3.0',
  };
  for (const locale of locales) {
    const source = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of [headings[locale], 'selecta', '/System/Applications', '~/Desktop',
      '~/Library', 'Spotlight', 'Command-Return', 'Show panel title',
      '~/Library/Application Support/Ting/launcha-history.json', 'launcha-consent.json']) {
      assert.ok(source.includes(text), `${locale}: missing ${text}`);
    }
    const app = await html(pathFor(locale, 'apps/ting'));
    assert.ok(app.includes('Ting 0.3.3') && app.includes('Ting 0.3.2') && app.includes('Ting 0.3.1') && app.includes('launcha'));
    assert.ok(source.includes('Ting 0.3.3') && source.includes('Ting 0.3.2'));
    assert.ok(source.includes('playSound') && source.includes('Play a “ting” when opening an app, link or file'));
    assert.ok(app.includes('Check for Updates'));
    assert.ok(source.includes('0.3.1'));
    assert.ok(source.includes('amber top rule') || source.includes('янтарной полосой') || source.includes('бурштиновою смугою'));
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['launcha-history.json', 'launcha-consent.json', '~/Library', 'Desktop']) {
      assert.ok(privacy.includes(text), `${locale}: missing privacy fact ${text}`);
    }
    // Check the historical release sections, not unrelated previews of future versions.
    const released = [...source.matchAll(/<section>[\s\S]*?<\/section>/g)]
      .map(match => match[0]).filter(section => section.includes('Ting 0.3.'));
    assert.ok(released.length > 0, `${locale}: missing released 0.3.x sections`);
    for (const section of released) assert.doesNotMatch(section, /unreleased|ещё не выпущено|ще не випущено/);
  }
});

test('Ting documents release 0.4.0 micro-apps and their security model in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ting'));
    assert.ok(app.includes('Ting 0.4.0'), `${locale}: missing 0.4.0 on the app page`);
    for (const text of ['~/.config/ting/micro/', 'Copy Agent Prompt', 'Ting --check', '60']) {
      assert.ok(app.includes(text), `${locale}: missing ${text} on the app page`);
    }
    assert.doesNotMatch(app, /Not yet\. Actions open apps or URLs only|Пока нет: только приложения и URL|Поки ні: лише застосунки та URL/);
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Ting 0.4.0', 'FORMAT.md', 'Command-Return', 'micro-errors.log', 'Copy Agent Prompt', 'Ting --check', 'config.json']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on the support page`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['/bin/sh -c', 'micro-approvals.json', 'micro-values.json', 'remember: false', 'TING_*', '~/Library/Application Support/Ting/', 'Sparkle']) {
      assert.ok(privacy.includes(text), `${locale}: missing privacy fact ${text}`);
    }
  }
});

// How the pages say that a feature waits for the next version.
const notReleased = /not released|next version|coming next|не выпущен|следующей версии|скоро:|не випущен|наступн(?:ій|у) версі|незабаром:/i;

// Facts come from docs/CONFIGURING.md and docs/releases/v0.15.0.md of Ting.
test('Ting explains the Scratchpad list keys of 0.15.0 in every locale', async () => {
  if (!installable('ting')) return;
  const keys = ['Return', 'Backspace', 'Tab', 'Shift-Tab', 'Option-Tab', 'Option-Return', 'listIndents', 'false'];
  const facts = {
    en: {
      'apps/ting': ['Scratchpad lists from the keyboard', [
        'This needs Ting 0.15.0 or newer.', 'Return starts the next item, and Return or Backspace on an empty item clears it',
        'or all selected lines, in and out', 'Option-Tab still types a tab and Option-Return a plain new line', 'whether listIndents is on or off: this setting is false by default and only aligns wrapped lines',
        'Quotes and dashes stay as you type them', 'a plain text file', 'The numbers you typed stay too, and the items after a moved one are not renumbered']],
      'apps/ting/support': ['Scratchpad: list keys', [
        'This needs Ting 0.15.0 or newer.', 'it starts the next item', 'Return or Backspace (⌫) on an empty item clears the line',
        'indent and outdent the item, or all selected lines', 'Option-Tab types a tab, and Option-Return a plain new line', 'The default is false', 'The list keys do not depend on this setting',
        'quotes and dashes stay as typed', 'a plain text file', 'Any numbers you typed stay, and the items after a moved one are not renumbered']],
    },
    ru: {
      'apps/ting': ['Списки в Scratchpad с клавиатуры', [
        'Нужен Ting 0.15.0 или новее.', 'Return начинает следующий пункт, а Return или Backspace на пустом пункте очищает его',
        'или все выделенные строки вправо и обратно', 'Option-Tab по-прежнему вставляет табуляцию, а Option-Return — обычную новую строку', 'настройкой listIndents: по умолчанию она равна false и только выравнивает перенесённые строки',
        'Кавычки и тире остаются такими, как вы их набрали', 'обычным текстовым файлом', 'номера тоже сохраняются, и пункты после сдвинутого не перенумеровываются']],
      'apps/ting/support': ['Scratchpad: клавиши для списков', [
        'Нужен Ting 0.15.0 или новее.', 'он начинает следующий пункт', 'Return или Backspace (⌫) на пустом пункте очищает строку',
        'увеличивают и уменьшают отступ пункта или сразу всех выделенных строк', 'Option-Tab вставляет табуляцию, а Option-Return — обычную новую строку', 'По умолчанию значение false', 'от этой настройки не зависят',
        'кавычки и тире остаются такими, как набраны', 'обычным текстовым файлом', 'номера сохраняются, и пункты после сдвинутого не перенумеровываются']],
    },
    uk: {
      'apps/ting': ['Списки в Scratchpad із клавіатури', [
        'Потрібен Ting 0.15.0 або новіший.', 'Return починає наступний пункт, а Return чи Backspace на порожньому пункті очищає його',
        'або всі виділені рядки праворуч і назад', 'Option-Tab, як і раніше, вставляє табуляцію, а Option-Return — звичайний новий рядок', 'налаштуванням listIndents: за замовчуванням воно дорівнює false і лише вирівнює перенесені рядки',
        'Лапки й тире залишаються такими, як ви їх набрали', 'звичайним текстовим файлом', 'номери теж зберігаються, і пункти після зсунутого не перенумеровуються']],
      'apps/ting/support': ['Scratchpad: клавіші для списків', [
        'Потрібен Ting 0.15.0 або новіший.', 'він починає наступний пункт', 'Return або Backspace (⌫) на порожньому пункті очищає рядок',
        'збільшують і зменшують відступ пункту або одразу всіх виділених рядків', 'Option-Tab вставляє табуляцію, а Option-Return — звичайний новий рядок', 'За замовчуванням значення false', 'від цього налаштування не залежать',
        'лапки й тире залишаються такими, як набрані', 'звичайним текстовим файлом', 'номери зберігаються, і пункти після зсунутого не перенумеровуються']],
    },
  };
  for (const locale of locales) {
    for (const [route, [title, texts]] of Object.entries(facts[locale])) {
      const page = await html(pathFor(locale, route));
      // Only the new section counts: it ends where the next heading starts.
      const section = page.split(`<h2>${title}</h2>`)[1]?.split('<h2')[0];
      assert.ok(section, `${locale}: no section "${title}" on ${route}`);
      assert.doesNotMatch(section, notReleased, `${locale}: "${title}" on ${route} calls a released feature upcoming`);
      for (const text of [...keys, ...texts]) assert.ok(section.includes(text), `${locale}: "${title}" on ${route} is missing "${text}"`);
    }
  }
});

// Facts come from docs/micro-apps/JAVASCRIPT.md, SECURITY.md and docs/releases/v0.15.0.md of Ting.
// This test must never pass without looking at the pages, so it has no early return.
test('Ting JavaScript micro-apps need 0.15.0 or newer in every locale', async () => {
  assert.ok(installable('ting'), 'Ting must be installable: its pages hold the facts of this test');
  // The facts of each page, in the words of each locale.
  const facts = {
    en: {
      'apps/ting': ['Micro-apps in JavaScript', [
        'This needs Ting 0.15.0 or newer.', 'one .js file', 'Ting does this work itself and refuses a call that is not in the list', 'the whole file for approval',
        'asks again after any change of the file or, for a script that translates, of the translation engine', 'the same ID, the YAML file wins', 'separate helper process, ting-micro',
        '5 seconds of CPU time', '64 MiB JavaScript heap', '1 MiB stack', 'independent timeout', 'not a sandbox', 'with your user permissions', 'Widgets and the ting-micro run command refuse scripts']],
      'apps/ting/micro-apps': ['JavaScript micro-apps', [
        'This needs Ting 0.15.0 or newer.', 'Permissions and services belong to Ting', 'Approval covers the whole file', 'again after any change of the file',
        'another engine asks again', 'has the same ID, Ting uses the YAML file', 'separate helper process, ting-micro', '5 seconds in all', '64 MiB', '1 MiB', 'independent timeout', 'not a sandbox', 'with your user permissions',
        'the JavaScript syntax and runs nothing', 'ting-micro run refuses scripts', 'A widget cannot use a script']],
      'apps/ting/privacy': ['JavaScript micro-apps', [
        'This needs Ting 0.15.0 or newer.', 'approve the whole file', 'after any change of the file', 'after a change of the translation engine', 'belong to Ting, not to the script',
        'separate helper process, ting-micro', '5 seconds of CPU time', '64 MiB JavaScript heap', '1 MiB stack', 'independent timeout', 'not a sandbox', 'with your user permissions']],
    },
    ru: {
      'apps/ting': ['Микро-приложения на JavaScript', [
        'Нужен Ting 0.15.0 или новее.', 'один файл .js', 'Всё это делает сам Ting, и вызов, которого нет в списке, он отклоняет', 'для одобрения весь файл',
        'после любого изменения файла, а если скрипт переводит — то и после смены сервиса перевода', 'такой же ID, работает файл YAML', 'отдельный вспомогательный процесс ting-micro',
        '5 секунд процессорного времени', '64 МиБ памяти для JavaScript (куча)', 'стек 1 МиБ', 'независимый тайм-аут', 'не песочница', 'с правами вашей учётной записи', 'Виджеты и команда ting-micro run скрипты отклоняют']],
      'apps/ting/micro-apps': ['Микро-приложения на JavaScript', [
        'Нужен Ting 0.15.0 или новее.', 'Разрешения и сервисы принадлежат Ting', 'Одобряется весь файл', 'после любого изменения файла',
        'если выбрать другой, Ting спросит снова', 'такой же ID, Ting берёт файл YAML', 'отдельный вспомогательный процесс ting-micro', '5 секунд на весь процесс', '64 МиБ', '1 МиБ', 'Независимый тайм-аут', 'не песочница', 'с правами вашей учётной записи',
        'синтаксис JavaScript, но ничего не запускает', 'ting-micro run скрипты отклоняет', 'Виджет использовать скрипт не может']],
      'apps/ting/privacy': ['Микро-приложения на JavaScript', [
        'Нужен Ting 0.15.0 или новее.', 'одобрите весь файл', 'после любого изменения файла', 'после смены сервиса перевода', 'принадлежат Ting, а не скрипту',
        'отдельный вспомогательный процесс ting-micro', '5 секунд процессорного времени', '64 МиБ памяти для JavaScript (куча)', 'стек 1 МиБ', 'независимый тайм-аут', 'не песочница', 'с правами вашей учётной записи']],
    },
    uk: {
      'apps/ting': ['Мікрозастосунки на JavaScript', [
        'Потрібен Ting 0.15.0 або новіший.', 'один файл .js', 'Усе це робить сам Ting, і виклик, якого немає в списку, він відхиляє', 'для схвалення весь файл',
        'після будь-якої зміни файлу, а якщо скрипт перекладає — то й після зміни сервісу перекладу', 'такий самий ID, працює файл YAML', 'окремий допоміжний процес ting-micro',
        '5 секунд процесорного часу', '64 МіБ пам’яті для JavaScript (купа)', 'стек 1 МіБ', 'незалежний тайм-аут', 'не пісочниця', 'з правами вашого облікового запису', 'Віджети й команда ting-micro run скрипти відхиляють']],
      'apps/ting/micro-apps': ['Мікрозастосунки на JavaScript', [
        'Потрібен Ting 0.15.0 або новіший.', 'Дозволи й сервіси належать Ting', 'Схвалюється весь файл', 'після будь-якої зміни файлу',
        'якщо вибрати інший, Ting запитає знову', 'такий самий ID, Ting бере файл YAML', 'окремий допоміжний процес ting-micro', '5 секунд на весь процес', '64 МіБ', '1 МіБ', 'Незалежний тайм-аут', 'не пісочниця', 'з правами вашого облікового запису',
        'синтаксис JavaScript, але нічого не запускає', 'ting-micro run скрипти відхиляє', 'Віджет використовувати скрипт не може']],
      'apps/ting/privacy': ['Мікрозастосунки на JavaScript', [
        'Потрібен Ting 0.15.0 або новіший.', 'схвалите весь файл', 'після будь-якої зміни файлу', 'після зміни сервісу перекладу', 'належать Ting, а не скрипту',
        'окремий допоміжний процес ting-micro', '5 секунд процесорного часу', '64 МіБ пам’яті для JavaScript (купа)', 'стек 1 МіБ', 'незалежний тайм-аут', 'не пісочниця', 'з правами вашого облікового запису']],
    },
  };
  for (const locale of locales) {
    for (const [route, [title, texts]] of Object.entries(facts[locale])) {
      // Each part starts with its heading; tags go away, so `code` in a sentence does not split it.
      const [, ...sections] = (await html(pathFor(locale, route))).split('<h2>');
      const own = sections.filter(section => section.startsWith(`${title}</h2>`));
      assert.equal(own.length, 1, `${locale}: one section "${title}" on ${route}`);
      const text = own[0].replace(/<[^>]+>/g, '');
      assert.doesNotMatch(text, notReleased, `${locale}: "${title}" on ${route} calls a released feature upcoming`);
      for (const fact of texts) assert.ok(text.includes(fact), `${locale}: "${title}" on ${route} is missing "${fact}"`);
      for (const section of sections.filter(section => /^Ting \d/.test(section) && !section.startsWith('Ting 0.15.0:'))) {
        assert.doesNotMatch(section, /JavaScript|ting\.app\/1/, `${locale}: a version before 0.15.0 on ${route} must not announce JavaScript micro-apps`);
      }
    }
  }
});

// Facts come from README.md, docs/CONFIGURING.md and docs/releases/v0.16.0.md of Ting.
// This test must never pass without looking at the pages, so it has no early return.
test('Ting My Schedule placement and Restore need 0.16.0 or newer in every locale', async () => {
  assert.ok(installable('ting'), 'Ting must be installable: its pages hold the facts of this test');
  const names = ['My Schedule', 'Settings › Windows', 'Restore', 'Next Display'];
  const facts = {
    en: {
      'apps/ting': ['Move My Schedule and bring it back with Restore', [
        'This needs Ting 0.16.0 or newer.', 'Drag the header of My Schedule to move the panel', 'a double-click on the header brings it back to its own position and keeps its size',
        'act on it instead of the window behind it, without Accessibility permission', 'the size and position from before the first window command, also after you close the panel or restart Ting',
        'If you drag or resize the panel or double-click its header, Restore starts afresh', 'on the current display, the one under the pointer; it does not remember a display chosen with Next Display']],
      'apps/ting/support': ['My Schedule: move and restore', [
        'This needs Ting 0.16.0 or newer.', 'drag the header to move the panel', 'A double-click on the header resets the position only',
        'moves or resizes the panel, not the window behind it. This does not need Accessibility permission', 'the size and position from before the first window command, also after you close the panel or restart Ting',
        'the next window command starts a new Restore sequence', 'on the current display, the one under the pointer', 'Ting does not remember that display']],
    },
    ru: {
      'apps/ting': ['Перемещение My Schedule и возврат через Restore', [
        'Нужен Ting 0.16.0 или новее.', 'можно перетащить за заголовок', 'двойной щелчок по заголовку возвращает её на обычное место и сохраняет размер',
        'управляют ею, а не окном позади, и без универсального доступа', 'размер и положение, которые были до первой команды окна, даже если закрыть панель или перезапустить Ting',
        'Если перетащить панель, изменить её размер или дважды щёлкнуть по заголовку, отсчёт для Restore начинается заново', 'на текущем дисплее, то есть там, где указатель: дисплей, выбранный через Next Display, не запоминается']],
      'apps/ting/support': ['My Schedule: перемещение и Restore', [
        'Нужен Ting 0.16.0 или новее.', 'перетащите панель за заголовок', 'Двойной щелчок по заголовку сбрасывает только положение',
        'а окно позади не трогает. Универсальный доступ для этого не нужен', 'размер и положение, которые были до первой команды окна, даже если закрыть панель или перезапустить Ting',
        'следующая команда окна начинает новый отсчёт для Restore', 'на текущем дисплее, то есть там, где указатель', 'Ting этот дисплей не запоминает']],
    },
    uk: {
      'apps/ting': ['Переміщення My Schedule і повернення через Restore', [
        'Потрібен Ting 0.16.0 або новіший.', 'можна перетягнути за заголовок', 'подвійне клацання на заголовку повертає її на звичайне місце й зберігає розмір',
        'керують нею, а не вікном позаду, і без дозволу на доступність', 'розмір і положення, які були до першої команди вікна, навіть якщо закрити панель або перезапустити Ting',
        'Якщо перетягнути панель, змінити її розмір або двічі клацнути на заголовку, відлік для Restore починається заново', 'на поточному дисплеї, тобто там, де вказівник: дисплей, вибраний через Next Display, не запам’ятовується']],
      'apps/ting/support': ['My Schedule: переміщення і Restore', [
        'Потрібен Ting 0.16.0 або новіший.', 'перетягніть панель за заголовок', 'Подвійне клацання на заголовку скидає лише положення',
        'а вікна позаду не зачіпає. Дозвіл на доступність для цього не потрібен', 'розмір і положення, які були до першої команди вікна, навіть якщо закрити панель або перезапустити Ting',
        'наступна команда вікна починає новий відлік для Restore', 'на поточному дисплеї, тобто там, де вказівник', 'Ting цей дисплей не запам’ятовує']],
    },
  };
  for (const locale of locales) {
    for (const [route, [title, texts]] of Object.entries(facts[locale])) {
      // Only the new section counts: it ends where the next heading starts.
      const [, ...sections] = (await html(pathFor(locale, route))).split('<h2>');
      const own = sections.filter(section => section.startsWith(`${title}</h2>`));
      assert.equal(own.length, 1, `${locale}: one section "${title}" on ${route}`);
      assert.doesNotMatch(own[0], notReleased, `${locale}: "${title}" on ${route} calls a released feature upcoming`);
      for (const text of [...names, ...texts]) assert.ok(own[0].includes(text), `${locale}: "${title}" on ${route} is missing "${text}"`);
    }
  }
});

test('Ting 0.17.0 announcement has its facts and limits on the app and support pages', async () => {
  assert.ok(installable('ting'), 'Ting must be installable: its pages hold the facts of this test');
  const facts = {
    'apps/ting': {
      en: ['🟢 unmuted, 🔴 muted, ? unavailable', 'simulated microphone only', 'can make you audible', 'writable main mute switch', 'optional Widga block', '@Disconnecter'],
      ru: ['🟢 включён, 🔴 выключен, ? недоступно', 'только с имитацией микрофона', 'вас могут услышать', 'общий выключатель звука', 'Необязательный блок Widga', '@Disconnecter'],
      uk: ['🟢 увімкнено, 🔴 вимкнено, ? недоступно', 'лише з імітацією мікрофона', 'вас можуть почути', 'загальний вимикач звуку', 'Необов’язковий блок Widga', '@Disconnecter'],
    },
    'apps/ting/support': {
      en: ['simulated microphone only', 'no physical device is confirmed yet', 'can make you audible', 'changes nothing and shows an error', 'do not record, change gain', 'can lag behind a change', 'Settings are compatible with 0.16.1'],
      ru: ['только с имитацией микрофона', 'ни одно настоящее устройство пока не подтверждено', 'вас могут услышать', 'ничего не меняет и показывает ошибку', 'не записывают звук, не меняют усиление', 'может отставать от изменения', 'Настройки совместимы с 0.16.1'],
      uk: ['лише з імітацією мікрофона', 'жодного справжнього пристрою поки не підтверджено', 'вас можуть почути', 'нічого не змінює й показує помилку', 'не записують звук, не змінюють підсилення', 'може відставати від зміни', 'Налаштування сумісні з 0.16.1'],
    },
  };
  for (const locale of locales) {
    for (const [route, texts] of Object.entries(facts)) {
      const [, section] = (await html(pathFor(locale, route))).split('<h2>Ting 0.17.0:');
      assert.ok(section?.includes('<h2>Ting 0.16.1:'), `${locale}: Ting 0.17.0 must come before Ting 0.16.1 on ${route}`);
      const own = section.split('<h2')[0];
      for (const text of ['Toggle Microphone', 'Microphone Status', 'App Gallery', 'Xcode', 'Command Line Tools', ...texts[locale]]) assert.ok(own.includes(text), `${locale}: Ting 0.17.0 on ${route}: ${text}`);
    }
  }
});

test('Ting 0.16.1 announcement has its facts and limits on the app and support pages', async () => {
  assert.ok(installable('ting'), 'Ting must be installable: its pages hold the facts of this test');
  const facts = {
    'apps/ting': {
      en: ['directly to the app you started from', 'must be on your list', 'cannot warn you in advance', 'could not try this on macOS 27.3 ourselves', 'only ⌘V is confirmed'],
      ru: ['прямо в приложение, из которого вы начали', 'должно быть в вашем списке', 'не может предупредить заранее', 'не смогли попробовать это на macOS 27.3', 'подтверждена только ⌘V'],
      uk: ['прямо в застосунок, з якого ви почали', 'має бути у вашому списку', 'не може попередити заздалегідь', 'не змогли спробувати це на macOS 27.3', 'підтверджено лише ⌘V'],
    },
    'apps/ting/support': {
      en: ['not as Allowed', '#160', 'are not confirmed yet', 'Settings are compatible with 0.16.0'],
      ru: ['а не Allowed', '#160', 'пока не подтверждены', 'Настройки совместимы с 0.16.0'],
      uk: ['а не Allowed', '#160', 'поки не підтверджено', 'Налаштування сумісні з 0.16.0'],
    },
  };
  for (const locale of locales) {
    for (const [route, texts] of Object.entries(facts)) {
      const [, section] = (await html(pathFor(locale, route))).split('<h2>Ting 0.16.1:');
      assert.ok(section?.includes('<h2>Ting 0.16.0:'), `${locale}: Ting 0.16.1 must come before Ting 0.16.0 on ${route}`);
      const own = section.split('<h2')[0];
      for (const text of ['Choose Apps', 'Limited', 'How to Allow an App…', '@bakurin', ...texts[locale]]) assert.ok(own.includes(text), `${locale}: Ting 0.16.1 on ${route}: ${text}`);
    }
  }
});

test('Ting 0.16.0 announcement has its facts on the app and support pages', async () => {
  assert.ok(installable('ting'), 'Ting must be installable: its pages hold the facts of this test');
  const facts = {
    'apps/ting': {
      en: ['by its header', 'also after a restart', 'Maximize', 'Restore', 'launcha', 'straight columns', 'Pavel Alay'],
      ru: ['за заголовок', 'в том числе после перезапуска', 'Maximize', 'Restore', 'launcha', 'ровными столбцами', 'Pavel Alay'],
      uk: ['за заголовок', 'також після перезапуску', 'Maximize', 'Restore', 'launcha', 'рівними стовпцями', 'Pavel Alay'],
    },
    'apps/ting/support': {
      en: ['Settings › Windows', 'no longer center a panel you moved', 'the same icon column at any text size', 'Settings are compatible with 0.15.0'],
      ru: ['Settings › Windows', 'больше не возвращают перемещённую панель в центр', 'столбец значков во всех строках одинаковый', 'Настройки совместимы с 0.15.0'],
      uk: ['Settings › Windows', 'більше не повертають переміщену панель у центр', 'стовпець значків у всіх рядках однаковий', 'Налаштування сумісні з 0.15.0'],
    },
  };
  for (const locale of locales) {
    for (const [route, texts] of Object.entries(facts)) {
      const [, section] = (await html(pathFor(locale, route))).split('<h2>Ting 0.16.0:');
      assert.ok(section?.includes('<h2>Ting 0.15.0:'), `${locale}: Ting 0.16.0 must come before Ting 0.15.0 on ${route}`);
      const own = section.split('<h2')[0];
      for (const text of texts[locale]) assert.ok(own.includes(text), `${locale}: Ting 0.16.0 on ${route}: ${text}`);
    }
  }
});

test('Ting 0.15.0 announcement has its facts on the app and support pages', async () => {
  if (!installable('ting')) return;
  const facts = {
    'apps/ting': ['JavaScript', '.js', 'Scratchpad', 'system: audio', 'choose', 'quetz', 'Pavel Alay'],
    'apps/ting/support': ['Scratchpad', 'Return', 'Shift-Tab', 'system: audio', 'HDMI', '.js', 'Settings › Micro-apps', 'ting-micro check', 'choose', 'scratchpad.listIndents'],
  };
  for (const locale of locales) {
    for (const [route, texts] of Object.entries(facts)) {
      const page = await html(pathFor(locale, route));
      const [, section] = page.split('<h2>Ting 0.15.0:');
      assert.ok(section?.includes('<h2>Ting 0.14.0:'), `${locale}: Ting 0.15.0 must come before Ting 0.14.0 on ${route}`);
      const own = section.split('<h2')[0];
      for (const text of texts) assert.ok(own.includes(text), `${locale}: Ting 0.15.0 on ${route}: ${text}`);
    }
    assert.ok((await html(pathFor(locale, 'apps/ting/privacy'))).includes('system: audio'), `${locale}: the privacy page names the audio source`);
  }
});

test('Ting 0.14.0 announcement has its facts on the app and support pages', async () => {
  if (!installable('ting')) return;
  const facts = {
    'apps/ting': ['Refresh Now', 'Menu bar', 'Settings › Widga', 'menuBar', 'layout.yaml', 'Lingva', 'choose', 'JSON', 'ting-micro calls', 'Disconnecter', 'quetz'],
    'apps/ting/support': ['menuBar', 'lingva:translate', 'lingva:languages', 'Settings › Lingva', 'entries: true', 'map', 'choose', 'ting-micro calls NAME', '--libs DIR', 'widga.hiddenMenuBar'],
  };
  for (const locale of locales) {
    for (const [route, texts] of Object.entries(facts)) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf('<h2>Ting 0.14.0:');
      const previous = page.indexOf('<h2>Ting 0.13.1:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.14.0 must come before Ting 0.13.1 on ${route}`);
      for (const text of texts) assert.ok(page.slice(current, previous).includes(text), `${locale}: Ting 0.14.0 on ${route}: ${text}`);
    }
    const guide = await html(pathFor(locale, 'apps/ting/micro-apps'));
    for (const text of ['lingva:translate', 'entries: true', 'calls NAME']) assert.ok(guide.includes(text), `${locale}: the micro-apps guide: ${text}`);
  }
});

test('Ting 0.13.1 announcement has its facts on the app and support pages', async () => {
  const own = { en: 'on its own date', ru: 'на своей дате', uk: 'на своїй даті' };
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf('<h2>Ting 0.13.1:');
      const previous = page.indexOf('<h2>Ting 0.13.0:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.13.1 must come before Ting 0.13.0 on ${route}`);
      for (const text of ['Scratchpad', 'other version', own[locale], 'macOS 27', 'Clipbawd', 'clipboard', 'pasteboard']) {
        assert.ok(page.slice(current, previous).includes(text), `${locale}: Ting 0.13.1 on ${route}: ${text}`);
      }
    }
  }
});

test('Ting 0.13.0 announcement comes before Ting 0.12.0 on the app and support pages', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf('<h2>Ting 0.13.0:');
      const previous = page.indexOf('<h2>Ting 0.12.0:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.13.0 must come before Ting 0.12.0 on ${route}`);
      for (const text of ['My Schedule', 'launcha', '↩ Switch to', 'Pavel Alay', '#146']) {
        assert.ok(page.slice(current, previous).includes(text), `${locale}: Ting 0.13.0 on ${route}: ${text}`);
      }
    }
  }
});

test('Ting 0.12.0 announcement comes before Ting 0.11.0 on the app and support pages', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf('Ting 0.12.0:');
      const previous = page.indexOf('Ting 0.11.0:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.12.0 must come before Ting 0.11.0 on ${route}`);
      assert.ok(page.slice(current, previous).includes('My Schedule'), `${locale}: Ting 0.12.0 on ${route}`);
    }
  }
});

test('Ting 0.11.0 announcement leads the app and support pages', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf('Ting 0.11.0:');
      const previous = page.indexOf('Ting 0.10.0:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.11.0 must come before Ting 0.10.0 on ${route}`);
      assert.ok(page.slice(current, previous).includes('Swap Keyboard Layouts'), `${locale}: Ting 0.11.0 on ${route}`);
    }
  }
});

test('Ting 0.10.0 announcement leads the app and support pages', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf('Ting 0.10.0:');
      const previous = page.indexOf('Ting 0.9.3:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.10.0 must come before Ting 0.9.3 on ${route}`);
      assert.ok(page.slice(current, previous).includes('Scratchpad'), `${locale}: Ting 0.10.0 on ${route}`);
    }
  }
});

test('Ting 0.9.3 announcement leads the app and support pages', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf('Ting 0.9.3:');
      const previous = page.indexOf('Ting 0.9.2:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.9.3 must come before Ting 0.9.2 on ${route}`);
      assert.ok(page.slice(current, previous).includes('Settings › Chatta'), `${locale}: Ting 0.9.3 on ${route}`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    assert.ok(privacy.includes('Chatta Without History'), `${locale}: Chatta Without History on the privacy page`);
  }
});

test('Ting 0.9.2 announcement leads the app and support pages', async () => {
  if (!installable('ting')) return;
  const facts = {
    'apps/ting': ['Scratchpad', 'Chatta', '~/.config/ting/scratchpad.md', 'Reverse'],
    'apps/ting/support': ['other version', 'UTF-8', '~/.config/ting/scratchpad.md'],
    'apps/ting/privacy': ['~/.config/ting/scratchpad.md'],
  };
  for (const locale of locales) {
    for (const [route, texts] of Object.entries(facts)) {
      const page = await html(pathFor(locale, route));
      if (route.endsWith('privacy')) {
        for (const text of texts) assert.ok(page.includes(text), `${locale}: missing ${text} on ${route}`);
        continue;
      }
      const current = page.indexOf('Ting 0.9.2:');
      const previous = page.indexOf('Ting 0.9.1:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.9.2 must come before Ting 0.9.1 on ${route}`);
      const block = page.slice(current, previous);
      for (const text of texts) assert.ok(block.includes(text), `${locale}: missing ${text} in the Ting 0.9.2 announcement on ${route}`);
    }
  }
});

test('Ting 0.9.1 announcement leads the app and support pages', async () => {
  if (!installable('ting')) return;
  const facts = {
    'apps/ting': {
      en: ['Kill Process', 'Quit Apps', 'Command-9', 'Keep search after closing', 'Keep final toast on screen', '180 seconds', 'Trash'],
      ru: ['Kill Process', 'Quit Apps', 'Command-9', 'Keep search after closing', 'Keep final toast on screen', '180 секунд', 'Корзину'],
      uk: ['Kill Process', 'Quit Apps', 'Command-9', 'Keep search after closing', 'Keep final toast on screen', '180 секунд', 'Смітника'],
    },
    'apps/ting/support': {
      en: ['administrator password', 'keepSearchFor', '~/.config/ting/micro/', 'Trash'],
      ru: ['пароль администратора', 'keepSearchFor', '~/.config/ting/micro/', 'Корзину'],
      uk: ['пароль адміністратора', 'keepSearchFor', '~/.config/ting/micro/', 'Смітника'],
    },
  };
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf('Ting 0.9.1:');
      const previous = page.indexOf('Ting 0.9.0:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.9.1 must come before Ting 0.9.0 on ${route}`);
      const block = page.slice(current, previous);
      for (const text of ['Uninstall Application', ...facts[route][locale]]) {
        assert.ok(block.includes(text), `${locale}: missing ${text} in the Ting 0.9.1 announcement on ${route}`);
      }
    }
  }
});

test('Ting 0.9.0 announcement leads the app and support pages', async () => {
  if (!installable('ting')) return;
  const facts = {
    'apps/ting': {
      en: ['Quit Apps', 'Kill Process', 'Use Lingva', 'multiple: true', '180 seconds', 'Pavel Alay and lmn451'],
      ru: ['Quit Apps', 'Kill Process', 'Use Lingva', 'multiple: true', '180 секунд', 'Pavel Alay и lmn451'],
      uk: ['Quit Apps', 'Kill Process', 'Use Lingva', 'multiple: true', '180 секунд', 'Pavel Alay і lmn451'],
    },
    'apps/ting/support': {
      en: ['Command-Return', 'microApps.keepPanelsFor', 'Do not go back to 0.8.0'],
      ru: ['Command-Return', 'microApps.keepPanelsFor', 'Не возвращайтесь на 0.8.0'],
      uk: ['Command-Return', 'microApps.keepPanelsFor', 'Не повертайтеся на 0.8.0'],
    },
  };
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf('Ting 0.9.0:');
      const previous = page.indexOf('Ting 0.8.0:');
      assert.ok(current >= 0 && previous > current, `${locale}: Ting 0.9.0 must come before Ting 0.8.0 on ${route}`);
      const block = page.slice(current, previous);
      for (const text of ['App Gallery', 'Lingva', ...facts[route][locale]]) {
        assert.ok(block.includes(text), `${locale}: missing ${text} in the Ting 0.9.0 announcement on ${route}`);
      }
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    assert.ok(privacy.includes('Lingva') && privacy.includes('DeepL'), `${locale}: missing Lingva on the privacy page`);
  }
});

test('Ting 0.8.0 announcement leads the app and support pages', async () => {
  if (!installable('ting')) return;
  const announcement = 'Ting 0.8.0';
  const shared = ['Chatta', 'Configure Ting', 'Poppa', 'Widga', 'Local API model', 'OpenAI-compatible API'];
  const facts = {
    'apps/ting': {
      en: ['Apply Change', 'Fire Poppa', 'Use Widga', 'running_panel: toast', 'system notification', 'Settings forms stay centered'],
      ru: ['OpenAI-совместимым API', 'Apply Change', 'Fire Poppa', 'Use Widga', 'running_panel: toast', 'системным уведомлением', 'формы Settings остаются по центру'],
      uk: ['OpenAI-сумісним API', 'Apply Change', 'Fire Poppa', 'Use Widga', 'running_panel: toast', 'системним сповіщенням', 'форми Settings залишаються по центру'],
    },
    'apps/ting/support': {
      en: ['Local Network access', 'ting-widgets check', 'one system notification', 'chatta.openAICompatible', 'Do not go back to 0.7.37'],
      ru: ['доступ к локальной сети', 'ting-widgets check', 'одно системное уведомление', 'chatta.openAICompatible', 'Не возвращайтесь на 0.7.37'],
      uk: ['доступ до локальної мережі', 'ting-widgets check', 'одне системне сповіщення', 'chatta.openAICompatible', 'Не повертайтеся на 0.7.37'],
    },
  };
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      const current = page.indexOf(`${announcement}:`);
      const previous = page.indexOf('Ting 0.7.37:');
      assert.ok(current >= 0 && previous > current, `${locale}: ${announcement} must come before Ting 0.7.37 on ${route}`);
      const block = page.slice(current, previous);
      for (const text of [...shared, ...facts[route][locale]]) {
        assert.ok(block.includes(text), `${locale}: missing ${text} in the ${announcement} announcement on ${route}`);
      }
    }
  }
});

test('Ting micro-app completion toasts of 0.9.1 in every locale', async () => {
  if (!installable('ting')) return;
  // Facts: README "When a run finishes" and FORMAT.md "How a run ends" of bobuk-io/ting.
  const cases = {
    en: {
      title: 'Ting 0.9.1: when a run finishes',
      release: 'Starting with Ting 0.9.1',
      anyLength: 'depends on the micro-app file, not on how long the run took',
      copied: 'A “Copied” toast, or “No output” when there is nothing to copy.',
      pasted: 'The pasted text and no toast, or “No output” when there is nothing to paste.',
      check: 'The spinner turns into a ✓.',
      silentDefault: 'Nothing: the run ends silently.',
      silentResult: 'The result panel, no toast.',
      notifyOnly: 'A banner notification comes only from a notify step.',
      noLongRunEntry: 'Long runs no longer get an automatic entry in Notification Center',
      range: 'whole seconds from 0 to 30, default 3',
      countdown: 'The countdown starts at your next pointer movement, click or key press.',
      zero: 'At 0 (Off) none of these final toasts show. The spinner, warnings and errors still do.',
      manualCopy: 'A copy you make by hand in a panel always shows an ordinary “Copied” toast, even at 0',
      spinner: 'is on screen, Ting’s other short notifications are held back.',
      alongside: 'The ✓ holds nothing back: warnings and errors show next to it',
    },
    ru: {
      title: 'Ting 0.9.1: когда запуск закончился',
      release: 'Начиная с Ting 0.9.1',
      anyLength: 'зависит от файла микро-приложения, а не от длительности запуска',
      copied: 'Тост «Copied» или «No output», если копировать нечего.',
      pasted: 'Вставленный текст без тоста или «No output», если вставлять нечего.',
      check: 'Спиннер превращается в ✓.',
      silentDefault: 'Ничего: запуск заканчивается молча.',
      silentResult: 'Панель результата, без тоста.',
      notifyOnly: 'Баннер уведомления приходит только от шага notify.',
      noLongRunEntry: 'Долгие запуски больше не создают автоматическую запись в Центре уведомлений',
      range: 'целое число секунд от 0 до 30, по умолчанию 3',
      countdown: 'Отсчёт начинается со следующего движения указателя, щелчка или нажатия клавиши.',
      zero: 'При 0 (Off) эти финальные тосты не показываются. Спиннер, предупреждения и ошибки остаются.',
      manualCopy: 'Копирование вручную в панели всегда показывает обычный тост «Copied», даже при 0',
      spinner: 'другие короткие уведомления Ting придерживаются.',
      alongside: '✓ ничего не придерживает: предупреждения и ошибки показываются рядом с ним',
    },
    uk: {
      title: 'Ting 0.9.1: коли запуск завершився',
      release: 'Починаючи з Ting 0.9.1',
      anyLength: 'залежить від файлу мікрозастосунку, а не від тривалості запуску',
      copied: 'Тост «Copied» або «No output», якщо копіювати нічого.',
      pasted: 'Вставлений текст без тосту або «No output», якщо вставляти нічого.',
      check: 'Спінер перетворюється на ✓.',
      silentDefault: 'Нічого: запуск завершується мовчки.',
      silentResult: 'Панель результату, без тосту.',
      notifyOnly: 'Банер сповіщення надходить лише від кроку notify.',
      noLongRunEntry: 'Довгі запуски більше не створюють автоматичного запису в Центрі сповіщень',
      range: 'ціле число секунд від 0 до 30, за замовчуванням 3',
      countdown: 'Відлік починається з наступного руху вказівника, клацання чи натискання клавіші.',
      zero: 'При 0 (Off) ці фінальні тости не показуються. Спінер, попередження й помилки лишаються.',
      manualCopy: 'Копіювання вручну в панелі завжди показує звичайний тост «Copied», навіть при 0',
      spinner: 'інші короткі сповіщення Ting притримуються.',
      alongside: '✓ нічого не притримує: попередження й помилки показуються поруч із ним',
    },
  };
  // The 0.8.0 rules: a 3-second execution cutoff and an automatic banner after a longer run.
  const outdated = {
    en: [/3 seconds of execution/i, /quick run|longer run/i, /(?:more|longer) than 3 seconds|3 seconds or less/i, /one notification in Notification Center/i, /Execution time/i],
    ru: [/3 секунды? выполнения/i, /быстрый запуск|долгий запуск/i, /(?:не )?(?:больше|дольше) 3 секунд/i, /одно уведомление в Центре уведомлений/i, /Время выполнения/i],
    uk: [/3 секунди? виконання/i, /швидкий запуск|довгий запуск/i, /(?:не більше|понад|довше) 3 секунд/i, /одне сповіщення в Центрі сповіщень/i, /Час виконання/i],
  };
  for (const locale of locales) {
    const guide = await html(pathFor(locale, 'apps/ting/micro-apps'));
    const markup = guide.match(/<section id="completion"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(markup, `${locale}: missing the completion section`);
    const section = markup.replace(/<[^>]+>/g, '');
    for (const [name, text] of Object.entries(cases[locale])) {
      assert.ok(section.includes(text), `${locale}: missing the ${name} rule in the completion guide`);
    }
    for (const text of ['Settings › Micro-apps › Result panel and limits › Keep final toast on screen', 'microApps.keepToastsFor', 'running_panel: toast']) {
      assert.ok(section.includes(text), `${locale}: missing ${text} in the completion guide`);
    }
    for (const pattern of outdated[locale]) {
      assert.doesNotMatch(section, pattern, `${locale}: the completion guide still describes the 0.8.0 cutoff or automatic banner`);
    }
  }
});

test('Ting micro-apps guide documents kept panels after focus loss in every locale', async () => {
  if (!installable('ting')) return;
  const cases = {
    en: {
      limits: 'whole seconds from 0 to 180, default 0',
      off: 'At 0 focus loss works as before',
      memory: 'Ting keeps that one flow in memory',
      quiet: 'without showing a window or taking focus',
      fields: 'typed form values, a typed answer and the selected choice stay',
      restore: 'press the same micro-app hotkey, or the launcha hotkey',
      noRestart: 'without restarting the run or opening launcha',
      reset: 'the next focus loss starts a full new interval',
      timeout: 'shows the partial output with the timeout note',
      expiry: 'When the time runs out, or another micro-app starts, the kept flow is dropped',
      close: 'Esc, ⌘W and the close button close the panel without keeping it',
      approval: 'An approval panel always closes on focus loss, and the run is not approved',
    },
    ru: {
      limits: 'целое число секунд от 0 до 180, по умолчанию 0',
      off: 'При 0 потеря фокуса работает как раньше',
      memory: 'Ting держит в памяти этот один сценарий',
      quiet: 'не показывая окно и не забирая фокус',
      fields: 'введённые значения формы, набранный ответ и выбранный вариант сохраняются',
      restore: 'нажмите ту же горячую клавишу микро-приложения либо вызовите launcha',
      noRestart: 'без перезапуска и без открытия launcha',
      reset: 'следующая потеря фокуса начинает полный новый интервал',
      timeout: 'панель показывает частичный вывод с пометкой о таймауте',
      expiry: 'Когда время вышло или запустилось другое микро-приложение, сохранённый сценарий сбрасывается',
      close: 'Esc, ⌘W и кнопка закрытия закрывают панель, не сохраняя её',
      approval: 'Панель одобрения при потере фокуса всегда закрывается, и запуск не одобряется',
    },
    uk: {
      limits: 'ціле число секунд від 0 до 180, за замовчуванням 0',
      off: 'При 0 втрата фокуса працює як раніше',
      memory: 'Ting тримає в пам’яті цей один сценарій',
      quiet: 'не показуючи вікно й не забираючи фокус',
      fields: 'введені значення форми, набрана відповідь і вибраний варіант зберігаються',
      restore: 'натисніть ту саму гарячу клавішу мікрозастосунку або викличте launcha',
      noRestart: 'без перезапуску й без відкриття launcha',
      reset: 'наступна втрата фокуса починає повний новий інтервал',
      timeout: 'панель показує частковий вивід із позначкою про таймаут',
      expiry: 'Коли час минув або запустився інший мікрозастосунок, збережений сценарій скидається',
      close: 'Esc, ⌘W і кнопка закриття закривають панель, не зберігаючи її',
      approval: 'Панель схвалення при втраті фокуса завжди закривається, і запуск не схвалюється',
    },
  };
  for (const locale of locales) {
    const guide = await html(pathFor(locale, 'apps/ting/micro-apps'));
    assert.ok(guide.includes('id="keep-panels"'), `${locale}: missing the kept panels section`);
    for (const text of ['Settings › Micro-apps › Result panel and limits › Keep panel after focus loss', 'microApps.keepPanelsFor', 'timeout']) {
      assert.ok(guide.includes(text), `${locale}: missing ${text} in the kept panels guide`);
    }
    for (const [name, text] of Object.entries(cases[locale])) {
      assert.ok(guide.includes(text), `${locale}: missing the ${name} rule in the kept panels guide`);
    }
    const section = guide.slice(guide.indexOf('id="keep-panels"'), guide.indexOf('id="clipboard-history"'));
    assert.ok(section.length > 0, `${locale}: kept panels section is not before Clipbawd history`);
    assert.doesNotMatch(section, /Ting \d+\.\d+/, `${locale}: kept panels section must not announce a release`);
    if (locale !== 'en') {
      const leaderTerm = { ru: { wrong: /лидер/i, right: 'ведущ' }, uk: { wrong: /лідер/i, right: 'початков' } }[locale];
      assert.doesNotMatch(guide, leaderTerm.wrong, `${locale}: the micro-apps guide must call the leader key by the site term`);
      assert.ok(section.includes(leaderTerm.right), `${locale}: kept panels section must name the leader key «${leaderTerm.right}…»`);
    }
  }
});

test('Ting 0.7.37 announces Switch Window and window layouts in every locale', async () => {
  if (!installable('ting')) return;
  const oldFaq = {
    en: 'The leader and launcha need no Accessibility or Input Monitoring access.',
    ru: 'Для ведущей клавиши и launcha универсальный доступ и мониторинг ввода не нужны.',
    uk: 'Для початкової клавіші й launcha доступність і моніторинг вводу не потрібні.',
  };
  const screenRecording = { en: 'screen recording', ru: 'запись экрана', uk: 'запис екрана' };
  for (const locale of locales) {
    const page = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['Ting 0.7.37', 'Switch Window']) {
      assert.ok(page.includes(text), `${locale}: missing ${text} on apps/ting`);
    }
    assert.ok(page.indexOf('Ting 0.7.37') < page.indexOf('Ting 0.7.36'), `${locale}: 0.7.37 must come before 0.7.36 on apps/ting`);
    assert.ok(!page.includes(oldFaq[locale]), `${locale}: old permissions FAQ sentence is still on apps/ting`);
    const support = await html(pathFor(locale, 'apps/ting/support'));
    assert.ok(support.includes('Ting 0.7.37'), `${locale}: missing Ting 0.7.37 on apps/ting/support`);
    assert.ok(support.indexOf('Ting 0.7.37') < support.indexOf('Ting 0.7.36'), `${locale}: 0.7.37 must come before 0.7.36 on apps/ting/support`);
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    assert.ok(privacy.includes('Switch Window'), `${locale}: missing Switch Window on apps/ting/privacy`);
    assert.ok(privacy.toLowerCase().includes(screenRecording[locale]), `${locale}: missing Screen Recording on apps/ting/privacy`);
  }
});

test('Ting 0.7.36 announces Add Reminder in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const page = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['Ting 0.7.36', 'Add Reminder']) {
      assert.ok(page.includes(text), `${locale}: missing ${text} on apps/ting`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    assert.ok(support.includes('Ting 0.7.36'), `${locale}: missing Ting 0.7.36 on apps/ting/support`);
  }
});

test('Ting 0.7.35 announces Quicklinks in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const page = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['Ting 0.7.35', 'Quicklinks']) {
      assert.ok(page.includes(text), `${locale}: missing ${text} on apps/ting`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    assert.ok(support.includes('Ting 0.7.35'), `${locale}: missing Ting 0.7.35 on apps/ting/support`);
  }
});

test('Ting 0.7.31 announces meeting servers and redrawn output in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const page = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['Ting 0.7.31', 'Meeting servers', 'output.terminal']) {
      assert.ok(page.includes(text), `${locale}: missing ${text} on apps/ting`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    assert.ok(support.includes('Ting 0.7.31'), `${locale}: missing Ting 0.7.31 on apps/ting/support`);
  }
});

test('Ting 0.7.30 announces Emojja and the Micro-app Gallery in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const page = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['Ting 0.7.30', 'Emojja', 'Browse Gallery']) {
      assert.ok(page.includes(text), `${locale}: missing ${text} on apps/ting`);
    }
  }
});

test('Ting 0.7.29 explains that a broken config.json is never overwritten in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const page = await html(pathFor(locale, 'apps/ting'));
    assert.ok(page.includes('Ting 0.7.29'), `${locale}: missing Ting 0.7.29 on apps/ting`);
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Ting 0.7.29', 'config.json', 'ting-micro check-config', 'io.bobuk.ting']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on apps/ting/support`);
    }
  }
});

test('Ting 0.7.28 and Splash Finish 0.3.19 explain brew trust for Homebrew updates in every locale', async () => {
  const apps = [['ting', 'Ting 0.7.28', 'brew trust --cask bobuk-io/tap/ting'], ['splash-finish', '0.3.19', 'brew trust --cask bobuk-io/tap/splash-finish']];
  for (const [slug, release, trustCask] of apps) {
    if (!hasCask(slug)) continue;
    for (const locale of locales) {
      const page = await html(pathFor(locale, `apps/${slug}`));
      assert.ok(page.includes(release), `${locale}: missing ${release} on apps/${slug}`);
      assert.ok(page.includes('brew trust bobuk-io/tap'), `${locale}: apps/${slug} does not say how to trust the tap`);
      const support = await html(pathFor(locale, `apps/${slug}/support`));
      for (const text of [release, 'Trust and Update', trustCask, 'Refusing to load cask', 'auto_updates']) {
        assert.ok(support.includes(text), `${locale}: missing ${text} on apps/${slug}/support`);
      }
    }
  }
});

test('Ting documents release 0.7.27 extended key capture in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      assert.ok((await html(pathFor(locale, route))).includes('Ting 0.7.27'), `${locale}: missing 0.7.27 on ${route}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Extended key capture (HID)', 'extendedKeys', 'Stop', 'Again', 'F21–F24', 'Karabiner-Elements', 'key10']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on the support page`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    assert.ok(privacy.includes('Extended key capture'), `${locale}: the privacy page does not explain Input Monitoring`);
    assert.ok((await html(pathFor(locale, 'apps/ting'))).includes('0.7.27'), `${locale}: the permissions answer does not mention extended keys`);
  }
});

test('Ting documents release 0.7.26 My Schedule and Calendar access in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      assert.ok((await html(pathFor(locale, route))).includes('Ting 0.7.26'), `${locale}: missing 0.7.26 on ${route}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['My Schedule', 'Settings › My Schedule', 'Allow Calendar Access', 'Google Meet', 'Zoom']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on the support page`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['My Schedule', 'Allow Calendar Access']) {
      assert.ok(privacy.includes(text), `${locale}: missing privacy fact ${text}`);
    }
    assert.ok((await html(pathFor(locale, 'apps/ting'))).includes('0.7.26'), `${locale}: the permissions answer does not mention My Schedule`);
  }
});

test('Ting documents release 0.7.25 window hotkey crash fix in every locale', async () => {
  if (!hasCask('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      assert.ok((await html(pathFor(locale, route))).includes('Ting 0.7.25'), `${locale}: missing 0.7.25 on ${route}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Settings', 'Check for Updates…', 'brew upgrade --cask --greedy bobuk-io/tap/ting']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on the support page`);
    }
  }
});

test('Ting documents release 0.7.24 window management, its permission and files beside apps in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      assert.ok((await html(pathFor(locale, route))).includes('Ting 0.7.24'), `${locale}: missing 0.7.24 on ${route}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Settings › Windows', 'left-half', 'Settings › Micro-apps', '⌘↓', 'Search iCloud Drive', 'Text size', 'Send with', 'pnpm', 'fnm', '⇧Return']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on the support page`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['iCloud Drive', 'Search iCloud Drive']) {
      assert.ok(privacy.includes(text), `${locale}: missing privacy fact ${text}`);
    }
    const page = await html(pathFor(locale, 'apps/ting'));
    assert.ok(page.includes('0.7.24'), `${locale}: the permissions answer does not mention window commands`);
  }
});

test('Ting documents release 0.7.0 calculator and the bobuk.io feed in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      assert.ok((await html(pathFor(locale, route))).includes('Ting 0.7.0'), `${locale}: missing 0.7.0 on ${route}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['2*(3+4)', '1,5 × 4', 'Calculate in launcha', 'calculator', 'https://bobuk.io/apps/ting/appcast.xml']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on the support page`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['https://bobuk.io/apps/ting/appcast.xml', 'bobuk.io']) {
      assert.ok(privacy.includes(text), `${locale}: missing privacy fact ${text}`);
    }
    assert.ok(!privacy.includes('this website uses GitHub Pages'), `${locale}: the site is hosted at bobuk.io`);
  }
});

test('Ting update feed is served at apps/ting/appcast.xml and points to signed GitHub archives', async () => {
  const feed = await readFile(new URL('./apps/ting/appcast.xml', dist), 'utf8');
  assert.match(feed, /^<\?xml/);
  assert.match(feed, /sparkle:version>\d+</, 'no build number');
  const version = feed.match(/sparkle:shortVersionString>([^<]+)</)?.[1];
  assert.ok(version, 'no version');
  const urls = [...feed.matchAll(/<enclosure\b[^>]*\burl="([^"]+)"/g)].map(match => match[1]);
  assert.ok(urls.length >= 1, 'no archive');
  for (const url of urls) assert.ok(url.startsWith('https://github.com/bobuk-io/ting/releases/download/v'), url);
  assert.ok(urls[0].endsWith(`/v${version}/Ting-${version}-universal.zip`), urls[0]);
  assert.match(feed, /sparkle:edSignature="[^"]+"/, 'the archive is not signed for Sparkle');
});

test('Ting documents release 0.6.1 Accessibility window in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      assert.ok((await html(pathFor(locale, route))).includes('Ting 0.6.1'), `${locale}: missing 0.6.1 on ${route}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Open Accessibility Settings', 'Settings › Advanced', 'Allow…', 'Check for Updates…']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on the support page`);
    }
    const guide = await html(pathFor(locale, 'apps/ting/micro-apps'));
    for (const text of ['v0.7.6', 'Settings › Advanced']) {
      assert.ok(guide.includes(text), `${locale}: missing ${text} on the guide page`);
    }
  }
});

test('Ting documents release 0.6.0 context, keys and paste in every locale', async () => {
  // No silent return: without Ting in the snapshot nothing below would be checked.
  assert.ok(installable('ting'), 'Ting must be installable in public-repos.json, or its pages are not built');
  const pane = 'System &amp; App Protection Override';
  // Facts come from «Accessibility for chosen apps only (macOS 27.3)» in the README of Ting.
  const chosen = {
    en: {
      title: 'Accessibility for chosen apps only (macOS 27.3)', question: 'Paste or keys do nothing with Choose Apps on macOS 27.3', guide: 'When Ting may reach only chosen apps',
      since: 'Since 0.16.1', confirmed: 'not confirmed yet', restart: 'cut full access down to chosen apps',
      fix: /(?:directly|straight) to the app you|only to the process of the app you/, limit: 'keys for an app you did not choose still do not arrive',
      app: ['Ting may reach only the apps you choose', 'does not name a blocked app and cannot tell whether a key arrived'],
      support: ['not which apps it may reach', 'With Choose Apps Ting can have the first without the second', 'macOS does not report whether a key arrived', 'did not change does not prove that access is denied', 'Add each app that should get pasted text or keys'],
      privacy: ['Accessibility trust does not show which apps those are', 'never asks for access to all apps by itself', 'macOS does not report whether they arrived'],
      micro: ['add the destination app', 'Accessibility trust and global posting access are different things', 'does not confirm that the text was pasted', 'did not change does not prove that access is denied'],
      wrong: /tested (?:on|with) macOS 27|Ting (?:names|detects|warns about) (?:a|the) blocked|guarantee|(?:can|may) reach (?:every|any|all) app/i,
    },
    ru: {
      title: 'Универсальный доступ только для выбранных приложений (macOS 27.3)', question: 'На macOS 27.3 выбрано Choose Apps', guide: 'Если Ting доступны только выбранные приложения',
      since: 'С версии 0.16.1', confirmed: 'пока не подтверждены', restart: 'сузили полный доступ до выбранных приложений',
      fix: /прямо в приложение, из которого|только в процесс приложения/, limit: 'в невыбранное приложение клавиши по-прежнему не дойдут',
      app: ['Ting может обращаться только к выбранным приложениям', 'не называет заблокированное приложение и не знает, дошла ли клавиша'],
      support: ['но не говорит, к каким приложениям', 'При Choose Apps первое может быть без второго', 'macOS не сообщает, дошла ли клавиша', 'не изменился, это не доказывает, что доступ запрещён', 'Добавьте каждое приложение, которое должно получать вставленный текст или клавиши'],
      privacy: ['Доверие универсального доступа не показывает, какие это приложения', 'никогда не запрашивает доступ ко всем приложениям', 'macOS не сообщает, дошли ли они'],
      micro: ['добавьте приложение-получатель', 'право отправлять клавиши глобально — разные вещи', 'не подтверждает, что текст вставлен', 'не изменился, это тоже не доказывает, что доступ запрещён'],
      wrong: /(?:проверен|протестирован)\S* на macOS 27|Ting (?:называет|обнаруживает|предупреждает о) заблокированн|гарантир|может обращаться (?:к любому|ко всем)/i,
    },
    uk: {
      title: 'Доступність лише для вибраних застосунків (macOS 27.3)', question: 'На macOS 27.3 вибрано Choose Apps', guide: 'Якщо Ting доступні лише вибрані застосунки',
      since: 'З версії 0.16.1', confirmed: 'поки не підтверджено', restart: 'звузили повний доступ до вибраних застосунків',
      fix: /прямо в застосунок, з якого|лише в процес застосунку/, limit: 'до невибраного застосунку клавіші, як і раніше, не дійдуть',
      app: ['Ting може звертатися лише до вибраних застосунків', 'не називає заблокований застосунок і не знає, чи дійшла клавіша'],
      support: ['але не каже, до яких застосунків', 'З Choose Apps перше може бути без другого', 'macOS не повідомляє, чи дійшла клавіша', 'не змінився, це не доводить, що доступ заборонено', 'Додайте кожен застосунок, який має отримувати вставлений текст або клавіші'],
      privacy: ['Довіра доступності не показує, які це застосунки', 'ніколи не запитує доступу до всіх застосунків', 'macOS не повідомляє, чи вони дійшли'],
      micro: ['додайте застосунок-отримувач', 'право надсилати клавіші глобально — різні речі', 'не підтверджує, що текст вставлено', 'не змінився, це теж не доводить, що доступ заборонено'],
      wrong: /(?:перевірен|протестован)\S* на macOS 27|Ting (?:називає|виявляє|попереджає про) заблокован|гаранту|може звертатися до (?:будь-якого|всіх)/i,
    },
  };
  const permissions = {
    en: ['Accessibility', 'Automation'],
    ru: ['универсальный доступ', 'автоматизаци'],
    uk: ['доступність', 'автоматизаці'],
  };
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      assert.ok((await html(pathFor(locale, route))).includes('Ting 0.6.0'), `${locale}: missing 0.6.0 on ${route}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['${context.finder.selection}', '$TING_CONTEXT_FINDER_SELECTION', 'keys: [cmd+a, return]', 'to: [app]', '--context', 'Command-C']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on the support page`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['TING_CONTEXT_*', 'Command-C', ...permissions[locale]]) {
      assert.ok(privacy.includes(text), `${locale}: missing privacy fact ${text}`);
    }
    const guide = await html(pathFor(locale, 'apps/ting/micro-apps'));
    for (const text of ['context: [selection]', '${context.SOURCE.FIELD}', '$TING_CONTEXT_SOURCE_FIELD', 'keys: cmd+t', 'to: [app]', '--context']) {
      assert.ok(guide.includes(text), `${locale}: missing ${text} on the guide page`);
    }

    const access = chosen[locale];
    const current = {
      app: (await html(pathFor(locale, 'apps/ting'))).split('<details').find(part => part.includes(access.question)),
      support: support.split('<section').find(part => part.includes(`<h2>${access.title}</h2>`)),
      privacy: privacy.split('<section').find(part => part.includes(`<h2>${access.title.replace(' (macOS 27.3)', '')}</h2>`)),
      micro: guide.split('<section').find(part => part.includes(`<h2>${access.guide}</h2>`)),
    };
    for (const [page, part] of Object.entries(current)) {
      assert.ok(part, `${locale}: no Choose Apps guidance on the ${page} page`);
      const shared = ['Choose Apps', pane, 'macOS 27.3', access.since, ...(page === 'privacy' ? [] : ['Limited', access.restart]), ...(['support', 'micro'].includes(page) ? [access.confirmed, '@bakurin'] : [])];
      for (const text of [...shared, ...access[page]]) {
        assert.ok(part.includes(text), `${locale}: missing ${text} in the Choose Apps guidance of the ${page} page`);
      }
      assert.doesNotMatch(part, access.wrong, `${locale}: wrong access claim on the ${page} page`);
      assert.doesNotMatch(part, notReleased, `${locale}: the ${page} page calls the released routing fix upcoming`);
      // The version that ships the routing fix stands before it in the same paragraph, the limit to chosen apps after it.
      const fixes = part.split('</p>').filter(text => access.fix.test(text));
      assert.ok(fixes.length, `${locale}: no routing fix on the ${page} page`);
      for (const text of fixes) {
        const [before, after] = text.split(access.fix);
        assert.ok(before.includes(access.since), `${locale}: the routing fix names no version on the ${page} page`);
        // The guide names the list of chosen apps in a paragraph of its own, checked above.
        if (page !== 'micro') assert.ok(after.includes(access.limit), `${locale}: missing the limit to chosen apps on the ${page} page`);
      }
    }
    for (const text of ['Ask First', 'At Any Time']) for (const page of ['support', 'micro']) assert.ok(current[page].includes(text), `${locale}: missing ${text} on the ${page} page`);
    assert.ok(current.support.includes('How to Allow an App…'), `${locale}: missing the button of Settings`);
    // The row of Settings that shows the access is on Micro-apps since 0.7.17.
    const context = guide.split('<section').find(part => part.includes('id="context"'));
    assert.ok(context.includes('Settings › Micro-apps') && !context.includes('Settings › Advanced'), `${locale}: the guide sends people to the old place of the Accessibility row`);
  }
});

test('Ting documents release 0.5.1 performance and aligned keycaps in every locale', async () => {
  if (!installable('ting')) return;
  const facts = {
    en: ['preloads app icons', 'activated directly', 'system shadow', 'same minimum width'],
    ru: ['заранее загружает иконки', 'активируются напрямую', 'системную тень', 'одинаковую минимальную ширину'],
    uk: ['заздалегідь завантажує іконки', 'активуються напряму', 'системну тінь', 'однакову мінімальну ширину'],
  };
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      assert.ok((await html(pathFor(locale, route))).includes('Ting 0.5.1'), `${locale}: missing 0.5.1 on ${route}`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const fact of facts[locale]) assert.ok(support.includes(fact), `${locale}: missing ${fact}`);
  }
});

test('Ting documents release 0.5.0 steps, libraries and ting-micro in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['Ting 0.5.0', 'Python', 'Ollama', 'ting-micro']) {
      assert.ok(app.includes(text), `${locale}: missing ${text} on the app page`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Ting 0.5.0', '~/.config/ting/micro/libs/', 'call', 'inherit', 'check-config', 'CONFIGURING.md', '300']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} on the support page`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['url', 'ai', '300', 'ting-micro check']) {
      assert.ok(privacy.includes(text), `${locale}: missing privacy fact ${text}`);
    }
  }
});

test('Ting has a micro-app guide in every locale that recommends coding agents', async () => {
  if (!installable('ting')) return;
  const nav = { en: 'Micro-apps', ru: 'Микро-приложения', uk: 'Мікрозастосунки' };
  for (const locale of locales) {
    const guide = await html(pathFor(locale, 'apps/ting/micro-apps'));
    for (const text of ['Copy Agent Prompt', 'Claude Code', 'Codex', 'My task:', 'ting.microapp/2', 'ting.microlib/1',
      'inherit: translate', 'call: translate', '${steps.ID}', '${keychain.SERVICE}', 'ting-micro', 'check-config',
      'security add-generic-password', '--allow-effects', 'Command-Return', 'CONFIGURING.md', 'FORMAT.md']) {
      assert.ok(guide.includes(text), `${locale}: missing ${text} on the guide page`);
    }
    for (const page of ['apps/ting', 'apps/ting/support', 'apps/ting/privacy']) {
      assert.ok((await html(pathFor(locale, page))).includes(`href="${pathFor(locale, 'apps/ting/micro-apps').replace(/index\.html$/, '')}`) || (await html(pathFor(locale, page))).includes(nav[locale]), `${locale}: ${page} does not link the guide`);
    }
  }
});

test('Ting has localized launcher copy and screenshots without HAScS claims', async () => {
  if (!installable('ting')) return;
  const expected = { en: 'Your next app. A few keys away.', ru: 'Нужное приложение. Парой клавиш.', uk: 'Потрібний застосунок. Парою клавіш.' };
  for (const locale of locales) {
    const source = await html(pathFor(locale, 'apps/ting'));
    assert.ok(source.includes(expected[locale]));
    assert.ok(source.includes('/images/ting-icon.png'));
    assert.ok(source.includes('/images/shots/ting/selecta.webp'));
    assert.ok(source.includes('~/.config/ting/config.json'));
    assert.ok(source.includes('Home') && source.includes('F13'));
    assert.ok(!source.includes('Home Assistant'));
    assert.ok(!source.includes('apps.apple.com'));
    if (locale === 'uk') {
      assert.ok(source.includes('Темна чи світла тема — на вибір.'));
      assert.ok(!source.includes('Світла чи темна тема'));
    }
    for (const section of ['support', 'privacy']) {
      const page = await html(pathFor(locale, `apps/ting/${section}`));
      assert.ok(page.includes('~/.config/ting/'));
      assert.ok(page.includes('https://github.com/bobuk-io/ting/security/advisories/new'));
      assert.ok(!page.includes('Home Assistant'));
    }
  }
});

test('every public app shows a screenshot carousel on the homepage and its own page', async () => {
  const shots = source => [...source.matchAll(/<li class="shot-slide"[^>]*>[\s\S]*?<img src="([^"]+)"[^>]*alt="([^"]*)"[\s\S]*?<figcaption>([^<]+)<\/figcaption>/g)];
  for (const locale of locales) {
    const homepage = await html(pathFor(locale));
    assert.equal((homepage.match(/aria-roledescription="carousel"/g) || []).length, active.length, `${locale}: one carousel per app`);
    for (const app of active) {
      const page = await html(pathFor(locale, `apps/${app.slug}`));
      for (const [where, source] of [['home', homepage], ['page', page]]) {
        const slides = shots(where === 'home' ? source.slice(source.indexOf(`id="app-${app.slug}"`)) : source).filter(([, src]) => src.startsWith(`/images/shots/${app.slug}/`));
        assert.ok(slides.length >= 3, `${locale} ${where} ${app.slug}: ${slides.length} screenshots`);
        for (const [, src, alt, caption] of slides) {
          assert.ok(alt.length > 20 && caption.trim().length > 5, `${locale} ${app.slug}: ${src} needs alt and caption`);
          if (app.slug === 'hascs') assert.ok(src.endsWith(`-${locale}.webp`), `${locale}: HAScS screenshots follow the page language`);
        }
      }
    }
  }
});

test('the homepage lists apps in catalog priority order and shows flagship mini-screencasts above them', async () => {
  const fullCatalog = JSON.parse(await readFile(new URL('../src/data/catalog.json', import.meta.url)));
  const expected = active.map(app => app.slug);
  const featured = fullCatalog.filter(app => app.featured && installable(app.repoName)).map(app => app.slug);
  for (const locale of locales) {
    const homepage = await html(pathFor(locale));
    const order = active.map(app => [app.slug, homepage.indexOf(`id="app-${app.slug}"`)]).sort((a, b) => a[1] - b[1]).map(([slug]) => slug);
    assert.deepEqual(order, expected, `${locale}: homepage priority order`);
    const appsIndex = homepage.indexOf('id="apps"');
    assert.ok(appsIndex > 0, `${locale}: missing #apps section`);
    for (const slug of featured) {
      const castIndex = homepage.indexOf(`data-screencast="${slug}"`);
      assert.ok(castIndex > 0 && castIndex < appsIndex, `${locale}: ${slug} mini-screencast must appear above #apps`);
    }
  }
});

test('no scaffold placeholders reach the built site', async () => {
  for (const file of await htmlFiles(dist)) {
    const source = await readFile(file, 'utf8');
    assert.ok(!source.includes('TODO(landing)'), `${file.pathname.slice(dist.pathname.length)} still has TODO(landing) text from npm run app:new`);
  }
});


test('Ting 0.7.3 announces the launcher menu gear in every locale', async () => {
  if (!installable('ting')) return;
  const position = { en: 'bottom-right', ru: 'справа внизу', uk: 'праворуч унизу' };
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const source = await html(pathFor(locale, route));
      for (const text of ['Ting 0.7.3', position[locale], 'selecta', 'launcha', 'Settings', 'Check for Updates']) {
        assert.ok(source.includes(text), `${locale}: missing ${text} on ${route}`);
      }
    }
  }
});

test('Ting 0.7.11 documents the selecta delay in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    assert.ok((await html(pathFor(locale, 'apps/ting'))).includes('Ting 0.7.11'));
    assert.match(await html(pathFor(locale, 'apps/ting/support')), /Show menu after/);
  }
});

test('Ting 0.7.10 documents reopening 1Password in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      assert.match(await html(pathFor(locale, route)), /Ting 0\.7\.10[^<]*1Password/);
    }
  }
});

test('Ting 0.7.9 documents lowkey actions and preview in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ting'));
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Ting 0.7.9', 'lowkey', 'preview']) assert.ok(app.includes(text), `${locale}: missing ${text}`);
    for (const text of ['lowkeyctl', 'action: inspect', '--allow-effects']) assert.ok(support.includes(text), `${locale}: missing ${text}`);
  }
});

test('Ting 0.7.8 documents lowkey integration, privacy and Purr in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const app = await html(pathFor(locale, 'apps/ting'));
    const support = await html(pathFor(locale, 'apps/ting/support'));
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['Ting 0.7.8', 'lowkey', 'Open', 'Toggle', 'BobukKit', 'Purr']) {
      assert.ok(app.includes(text), `${locale}: Ting 0.7.8 missing ${text}`);
    }
    for (const text of ['lowkey://alias/open', 'lowkey://alias/toggle', 'Purr', 'PATH']) {
      assert.ok(support.includes(text), `${locale}: Ting support missing ${text}`);
    }
    for (const text of ['~/.config/lowkey/config.json', 'cookies', 'io.bobuk.lowkey']) {
      assert.ok(privacy.includes(text), `${locale}: Ting privacy missing ${text}`);
    }
  }
});

test('Ting 0.7.7 documents empty new bindings and explicit saving in every locale', async () => {
  if (!installable('ting')) return;
  const localized = {
    en: ['starts empty', 'leaves no new binding'],
    ru: ['начинается без клавиш', 'отменяет создание привязки'],
    uk: ['починається без клавіш', 'скасовує створення прив’язки'],
  };
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      for (const text of ['Ting 0.7.7', 'Done', 'Cancel', 'Escape']) {
        assert.ok(page.includes(text), `${locale}: missing ${text} on ${route}`);
      }
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of localized[locale]) {
      assert.ok(support.includes(text), `${locale}: missing ${text} in binding support`);
    }
  }
});

test('Ting 0.7.17 documents searchable settings and opt-in clipboard retention in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Ting 0.7.17', 'Keys &amp; Launch', 'Micro-apps', 'Tools', 'Retention limits', '100', '50 MiB', '30', '32 MiB', 'MP4/MOV/M4V', 'Keep history between launches']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} in upcoming clipboard/settings copy`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['~/Library/Application Support/Ting/Clipbawd/', 'Clear History', 'Use Clipbawd']) {
      assert.ok(privacy.includes(text), `${locale}: missing ${text} in upcoming history privacy copy`);
    }
  }
});

test('Ting 0.7.6 documents Clipbawd and negative history indices in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const page = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['Ting 0.7.6', 'Clipbawd', 'Use Clipbawd', 'launcha', '${clipboard[-1]}', '${clipboard[-2]}', 'env:', 'Safari', 'Shift-Command-Delete']) {
      assert.ok(page.includes(text), `${locale}: missing ${text} in Clipbawd copy`);
    }
    const guide = await html(pathFor(locale, 'apps/ting/micro-apps'));
    for (const text of ['Ting 0.7.6', '${clipboard[-1]}', '${clipboard[-2]}', '${clipboard[-3]}', 'env:', '$CLIP', 'ting-micro run']) {
      assert.ok(guide.includes(text), `${locale}: missing ${text} in the history guide`);
    }
    const privacy = await html(pathFor(locale, 'apps/ting/privacy'));
    for (const text of ['Clipbawd', 'DNS rebinding', 'Secure Keyboard Entry']) {
      assert.ok(privacy.includes(text), `${locale}: missing ${text} in history privacy copy`);
    }
    assert.ok((await html(pathFor(locale, 'apps/ting/support'))).includes('Ting 0.7.6'));
  }
});

test('Ting 0.7.5 announces shortcuts and other new features in all locales', async () => {
  if (!installable('ting')) return;
  const localized = { en: ['links', 'converter'], ru: ['ссылки', 'конвертер'], uk: ['посилання', 'конвертер'] };
  for (const locale of locales) {
    const page = await html(pathFor(locale, 'apps/ting'));
    for (const text of ['Ting 0.7.5', 'Command-Shift-K', 'Set Global Shortcut', 'Remove Global Shortcut', 'appHotkeys', 'config.json', ...localized[locale]]) {
      assert.ok(page.includes(text), `${locale}: missing ${text} on Ting 0.7.5 page`);
    }
    assert.ok(!page.includes('not yet in a published release'), `${locale}: stale unreleased shortcut copy`);
  }
});

test('Ting 0.7.4 documents interactive steps and sound in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    const guide = await html(pathFor(locale, 'apps/ting/micro-apps'));
    for (const text of ['Ting 0.7.4', 'choose', 'ask', 'placeholder', 'multiline', 'required', '${steps.ID}', 'Command-Return']) {
      assert.ok(guide.includes(text), `${locale}: missing ${text} in the interactive guide`);
    }
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of ['Ting 0.7.4', 'choose', 'ask', 'soundVolume', 'Purr', '0.5']) {
      assert.ok(support.includes(text), `${locale}: missing ${text} in support`);
    }
    assert.ok((await html(pathFor(locale, 'apps/ting'))).includes('choose'));
  }
});

test('Ting 0.7.4 announces Homebrew updates in every locale', async () => {
  if (!hasCask('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const source = await html(pathFor(locale, route));
      for (const text of ['Ting 0.7.4', 'Update Ting via Homebrew', 'brew upgrade --cask --greedy bobuk-io/tap/ting', 'Sparkle']) {
        assert.ok(source.includes(text), `${locale}: missing ${text} on ${route}`);
      }
    }
  }
});

test('Ukrainian home page closing text says "розберемося"', async () => {
  const source = await html('/uk/');
  assert.ok(source.includes('А якщо щось пішло не так — розберемося.'));
  assert.ok(!source.includes('розберімося'));
});

test('Reviewed site copy uses the agreed wording in every locale', async () => {
  const shared = {
    ru: ['Инструмент для конкретной задачи.', 'Не универсальный трансформер на все случаи жизни, а компактный инструмент, которому есть место в повседневности.', 'Код — не тайна.', 'У каждого приложения свои инструкции, информация о данных и отдельная страница поддержки.', 'Посмотреть'],
    uk: ['Інструмент для конкретної справи.', 'Не універсальний трансформер на всі випадки життя, а компактний інструмент, якому є місце у повсякденні.', 'Код — не таємниця.', 'Кожен застосунок має свої інструкції, інформацію про дані та окрему сторінку підтримки.', 'Ознайомитися'],
  };
  const apps = {
    ting: {
      ru: ['Нужное приложение. Парой клавиш.', 'откроется приложение или URL либо запустится микро-приложение.'],
      uk: ['Потрібний застосунок. Парою клавіш.', 'Лаунчер для macOS через початкову клавішу. Натисніть початкову клавішу, а далі — призначену клавішу або послідовність для запуску застосунку, URL або мікрозастосунку. Наприклад: Home, потім w, g — і ви на GitHub. Натисніть початкову клавішу двічі, щоб відкрити пошук застосунків launcha.'],
    },
    lowkey: {
      ru: ['Компактный браузер для macOS на системном WebKit. Без вкладок и постоянной адресной строки: сохранённые сайты открываются по алиасу, каждый с отдельным профилем и авторизацией.'],
      uk: ['Компактний браузер для macOS на системному WebKit. Без вкладок і постійного адресного рядка: збережені сайти відкриваються за аліасом, кожен з окремим профілем і авторизацією.'],
    },
    hascs: { ru: ['Нажмите номер, чтобы запустить сцену.'], uk: ['Натисніть номер, щоб запустити сцену.'] },
    'splash-finish': {
      en: ['One tidy inbox for Claude Code, Codex, GitHub Copilot CLI, Antigravity (agy), pi, and Oh My Pi (OMP). Know when work is done or an agent needs a decision, then return to the right session.'],
      ru: ['Один чистый инбокс для Claude Code, Codex, GitHub Copilot CLI, Antigravity (agy), pi и Oh My Pi (OMP). Узнавайте, что работа закончена или что агенту нужно ваше решение, — и возвращайтесь к нужной сессии.'],
      uk: ['Один чистий інбокс для Claude Code, Codex, GitHub Copilot CLI, Antigravity (agy), pi та Oh My Pi (OMP). Дізнавайтеся, що роботу завершено або що агенту потрібне ваше рішення, — і повертайтесь до потрібної сесії.'],
    },
  };
  for (const locale of ['ru', 'uk']) {
    const home = await html(pathFor(locale));
    for (const text of shared[locale]) assert.ok(home.includes(text), `${locale} home: ${text}`);
  }
  for (const [slug, byLocale] of Object.entries(apps)) {
    const repo = catalog.find(app => app.slug === slug)?.repo ?? slug;
    if (!installable(repo)) continue;
    for (const [locale, texts] of Object.entries(byLocale)) {
      const page = await html(pathFor(locale, `apps/${slug}`));
      for (const text of texts) assert.ok(page.includes(text), `${locale} ${slug}: ${text}`);
    }
  }
  const old = ['Кількома клавішами', 'Несколькими клавишами', 'Познайомитися', 'Познакомиться', 'тихий інбокс', 'тихий инбокс', 'quiet inbox',
    'Одна справа. Добре.', 'Одна задача. Хорошо.', 'комбайн', 'Код — не секрет.', 'Натисніть цифру', 'Нажмите цифру',
    'невеликий мікрозастосунок', 'небольшое микро-приложение', 'Невеликий браузер', 'Небольшой браузер'];
  for (const file of await htmlFiles(dist)) {
    const source = await readFile(file, 'utf8');
    for (const text of old) assert.ok(!source.includes(text), `${file.pathname}: ${text}`);
  }
});

test('Ukrainian pages use the agreed terms', async () => {
  const unescape = text => text.replaceAll('&#39;', "'").replaceAll('&#x27;', "'").replaceAll('&amp;', '&');
  const files = (await htmlFiles(new URL('uk/', dist))).filter(file => file.pathname.includes('/uk/'));
  assert.ok(files.length > 0, 'no built Ukrainian pages');
  for (const file of files) {
    const page = await readFile(file, 'utf8');
    assert.doesNotMatch(page, /типов|сполучен/i, `old term in ${file.pathname}`);
  }
  if (!installable('ting')) return;
  const ting = unescape(await html('/uk/apps/ting/'));
  for (const text of ['За замовчуванням selecta з’являється одразу', 'відтворює звуковий сигнал', 'вікно закривається самостійно', 'показує, що саме мікрозастосунок читає й надсилає', 'зокрема кирилицею']) {
    assert.ok(ting.includes(text), `missing: ${text}`);
  }
  for (const text of ['Новий типовий звук', 'явно вибраний звук не змінюється', 'закривається саме', 'зокрема українською та російською']) {
    assert.ok(!ting.includes(text), `still present: ${text}`);
  }
});

test('Ting announces the version in its update feed in every locale', async t => {
  if (!installable('ting')) return;
  const feed = await readFile(new URL('./apps/ting/appcast.xml', dist), 'utf8');
  const version = feed.match(/sparkle:shortVersionString>([^<]+)</)?.[1];
  assert.ok(version);
  const pages = {};
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) pages[pathFor(locale, route)] = await html(pathFor(locale, route));
  }
  const { state, missing, newest } = feedAnnouncement('Ting', version, pages);
  // A release published before its copy lands must not block the deploy that serves its feed.
  if (state === 'pending') return t.skip(`WARNING: Ting ${version} is released, but the site copy ends at ${newest}: announce it in src/data/apps/ting.ts`);
  assert.equal(state, 'announced', `Ting ${version} is not announced on ${missing.join(', ')}`);
});

test('Ting 0.7.14 documents Finder and Safari search in every locale', async () => {
  if (!installable('ting')) return;
  for (const locale of locales) {
    for (const route of ['apps/ting', 'apps/ting/support']) {
      const page = await html(pathFor(locale, route));
      assert.match(page, /Ting 0\.7\.14<[^>]+>\s*<p[^>]*>[^<]*Finder[^<]*Safari/);
    }
  }
});

test('every app window uses its catalog accent and the top priority app gets the wide window', async () => {
  const accents = Object.fromEntries(JSON.parse(await readFile(new URL('../src/data/catalog.json', import.meta.url))).map(app => [app.slug, app.accent]));
  const topPriority = active[0];
  for (const locale of locales) {
    const homepage = await html(pathFor(locale));
    for (const app of active) {
      assert.match(accents[app.slug] ?? '', /^#[0-9a-fA-F]{6}$/, `${app.slug}: accent in catalog.json`);
      const window = homepage.slice(0, homepage.indexOf(`id="app-${app.slug}"`)).lastIndexOf('<article');
      const tag = homepage.slice(window, homepage.indexOf('>', window));
      assert.ok(tag.includes(`--accent: ${accents[app.slug]}`), `${locale} ${app.slug}: window accent`);
      assert.equal(tag.includes('wide'), app.slug === topPriority.slug, `${locale} ${app.slug}: wide window`);
    }
  }
});

test('the latest releases come from the GitHub snapshot, newest first', async () => {
  const releases = Object.entries(snapshot.releases ?? {}).filter(([repo]) => active.some(app => app.repo === repo))
    .sort((a, b) => Date.parse(b[1].publishedAt) - Date.parse(a[1].publishedAt));
  for (const locale of locales) {
    const homepage = await html(pathFor(locale));
    const positions = releases.map(([, release]) => homepage.indexOf(`href="${release.url}"`));
    assert.ok(positions.every(position => position > 0), `${locale}: every release is linked`);
    assert.deepEqual([...positions].sort((a, b) => a - b), positions, `${locale}: newest release first`);
    for (const [repo, release] of releases) {
      const name = active.find(app => app.repo === repo).name;
      assert.ok(homepage.includes(`${name} ${release.tag.replace(/^v/, '')}`), `${locale}: ${name} version`);
    }
  }
});

test('the homepage does not state how many apps there are in its copy', async () => {
  for (const locale of locales) {
    const text = (await html(pathFor(locale))).replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(text, /\b(four|four small|четыре|чотири)\b/i, `${locale}: app count in copy`);
  }
});

test('app pages show the four newest updates and keep the rest under All updates', async () => {
  for (const app of active) for (const locale of locales) {
    const page = await html(pathFor(locale, `apps/${app.slug}`));
    const visible = page.slice(page.indexOf('<section class="features'), page.indexOf('</section>', page.indexOf('<section class="features')));
    assert.ok((visible.match(/<h2>/g) || []).length <= 4, `${locale} ${app.slug}: at most four visible updates`);
    const hidden = page.includes('class="more-features');
    const total = (page.match(/<span class="index">/g) || []).length;
    assert.equal(hidden, total > 4, `${locale} ${app.slug}: All updates only for long histories`);
  }
});

test('Ting search retention', async () => {
  if (!installable('ting')) return;
  const facts = {
    en: {
      question: 'Can Ting keep my search after a panel closes?', section: 'Searches kept after closing',
      both: ['launcha, Lingva, Emojja and Clipbawd', 'is Off by default and allows up to 180 seconds', 'in memory only', 'versions after 0.9.0',
        'Esc, ⌘W, Close and using a result clear that panel’s search at once; a wake or an unlock clears all four',
        'With the setting Off, Lingva clears its text and translation as soon as it closes', 'Esc always clears them'],
      page: ['Each panel keeps its own search', 'you click elsewhere, press its hotkey or the leader, or switch to another Ting panel', 'before the time runs out', 'after that the panel opens empty'],
      privacy: ['each keep their own search', 'a click elsewhere, the panel’s hotkey, the leader or a switch to another Ting panel keeps the search until the time runs out', 'never written to disk',
        'Clipbawd’s clipboard history has its own storage settings', 'does not change what Lingva sends to DeepL or Google', 'by default clears them when you open Lingva 15 minutes or more later'],
      service: 'With DeepL or Google it sends the text in its field to that service after each pause in typing',
    },
    ru: {
      question: 'Может ли Ting сохранить поиск после закрытия панели?', section: 'Поиск, сохранённый после закрытия',
      both: ['launcha, Lingva, Emojja и Clipbawd', 'выключена (Off), максимум — 180 секунд', 'только в памяти', 'версиях новее 0.9.0',
        'Esc, ⌘W, Close и использование результата сразу стирают поиск этой панели, а выход Mac из сна или разблокировка — поиск всех четырёх',
        'Если настройка выключена, Lingva стирает текст и перевод сразу при закрытии', 'Esc стирает их всегда'],
      page: ['Каждая панель хранит свой поиск отдельно', 'щелчка в другом месте, своей горячей клавиши, ведущей клавиши или перехода в другую панель Ting', 'пока время не вышло', 'Когда время вышло, панель открывается пустой'],
      privacy: ['каждая панель — отдельно', 'при щелчке в другом месте, нажатии горячей клавиши панели или ведущей клавиши и при переходе в другую панель Ting поиск сохраняется, пока не выйдет время', 'никогда не записывается на диск',
        'У истории буфера обмена Clipbawd свои настройки хранения', 'не меняет и того, что Lingva отправляет в DeepL или Google', 'по умолчанию стираются, когда вы открываете Lingva через 15 минут или позже'],
      service: 'С DeepL или Google она отправляет текст из своего поля выбранному сервису после каждой паузы в наборе',
    },
    uk: {
      question: 'Чи може Ting зберегти пошук після закриття панелі?', section: 'Пошук, збережений після закриття',
      both: ['launcha, Lingva, Emojja і Clipbawd', 'вимкнене (Off), максимум — 180 секунд', 'лише в пам’яті', 'версіях, новіших за 0.9.0',
        'Esc, ⌘W, Close і використання результату одразу стирають пошук цієї панелі, а вихід Mac зі сну або розблокування — пошук усіх чотирьох',
        'Якщо налаштування вимкнене, Lingva стирає текст і переклад одразу під час закриття', 'Esc стирає їх завжди'],
      page: ['Кожна панель зберігає свій пошук окремо', 'клацання деінде, свою гарячу клавішу, початкову клавішу або перехід до іншої панелі Ting', 'доки час не вийшов', 'Коли час вийшов, панель відкривається порожньою'],
      privacy: ['кожна панель — окремо', 'після клацання деінде, натискання гарячої клавіші панелі чи початкової клавіші та переходу до іншої панелі Ting пошук зберігається, доки не вийде час', 'ніколи не записується на диск',
        'Історія буфера обміну Clipbawd має власні налаштування зберігання', 'не змінює й того, що Lingva надсилає до DeepL або Google', 'за замовчуванням стираються, коли ви відкриваєте Lingva через 15 хвилин або пізніше'],
      service: 'З DeepL або Google вона надсилає текст зі свого поля вибраному сервісу після кожної паузи в наборі',
    },
  };
  // The text of one answer or section: from its heading to the end of its container.
  const block = (page, heading, end, label) => {
    const start = page.indexOf(heading);
    assert.ok(start >= 0, `${label}: ${heading}`);
    return page.slice(start, page.indexOf(end, start));
  };
  for (const locale of locales) {
    const { question, section, both, page, privacy, service } = facts[locale];
    const answer = block(await html(pathFor(locale, 'apps/ting')), question, '</details>', locale);
    const privacyPage = await html(pathFor(locale, 'apps/ting/privacy'));
    const retention = block(privacyPage, section, '</section>', locale);
    for (const [name, text, own] of [['page', answer, page], ['privacy', retention, privacy]]) {
      for (const fact of ['Settings › General › Keep search after closing', ...both, ...own]) assert.ok(text.includes(fact), `${locale} ${name}: ${fact}`);
      assert.ok(!text.includes('Chatta'), `${locale} ${name}: Chatta is not covered`);
    }
    assert.ok(privacyPage.includes(service), `${locale}: translation service disclosure`);
  }
});

test('Ting Chatta history', async () => {
  if (!installable('ting')) return;
  const facts = {
    en: {
      since: 'tarting with 0.9.2', question: 'Does Chatta keep my conversations?', support: 'Chatta: saved conversations', privacy: 'Chatta history',
      page: ['Each conversation is separate and saved on this Mac', 'after a restart Chatta reopens the last one', 'searches their titles, questions and answers',
        '⌘N starts a new chat and keeps the previous one', 'Deletion asks first and cannot be undone', 'Opening or searching a chat sends nothing',
        'its earlier messages go to the agent or API provider with your question', 'other chats are never included',
        'asks before it sends an earlier conversation to another agent or API address'],
      help: ['After a restart Chatta reopens the last chat', 'finds text in titles, questions and answers', 'Delete… asks first, then removes only that chat',
        'The text received so far stays in its own chat, marked Interrupted', 'Attachments are not saved, only their names',
        'agrees to send its earlier messages with your next question', 'Another model at the same address does not ask',
        'prompts you sent since Ting started, not whole conversations', 'Configure Ting and the chatta: steps of micro-apps are not saved'],
      data: ['the names of attachments', 'Ting does not save the contents of attachments, your API key, reasoning, tool calls or tool approvals', 'Only your user can read the files; they are not encrypted, and your backups include them',
        'Opening or searching a chat sends nothing', 'an API address gets them with every request, a local ACP agent once', 'Other chats are never included',
        'Chatta asks for your confirmation first; if you refuse, nothing of that chat is sent', 'may keep its own copy',
        'removes the file of that chat. It cannot be undone', 'a backup can still hold a deleted chat',
        'Configure Ting and the chatta: steps of micro-apps are separate', 'Prompt recall with ↑ and ↓ is separate too', 'in memory until you quit Ting'],
      removal: 'saved Chatta conversations',
    },
    ru: {
      since: 'ачиная с версии 0.9.2', question: 'Сохраняет ли Chatta мои чаты?', support: 'Chatta: сохранённые чаты', privacy: 'История Chatta',
      page: ['Каждый чат — отдельный и сохраняется на этом Mac', 'после перезапуска Chatta снова открывает последний', 'ищет по названиям, вопросам и ответам',
        '⌘N начинает новый чат и сохраняет предыдущий', 'Перед удалением Ting просит подтверждения; отменить удаление нельзя', 'Когда вы открываете чат или ищете в чатах, ничего не отправляется',
        'его прежние сообщения уходят агенту или API-провайдеру вместе с вашим вопросом', 'другие чаты туда никогда не попадают',
        'Прежде чем отправить старый чат другому агенту или на другой адрес API, Chatta спрашивает'],
      help: ['После перезапуска Chatta снова открывает последний чат', 'находит текст в названиях, вопросах и ответах', 'Delete… сначала просит подтверждения, затем удаляет только этот чат',
        'Уже полученный текст останется в своём чате с пометкой Interrupted', 'Вложения не сохраняются, только их имена',
        'разрешает отправить прежние сообщения вместе со следующим вопросом', 'О другой модели на том же адресе Chatta не спрашивает',
        'запросы, отправленные после запуска Ting, а не целые чаты', 'Configure Ting и шаги chatta: в микро-приложениях в историю чатов не сохраняются'],
      data: ['имена вложений', 'Содержимое вложений, ваш ключ API, рассуждения модели, вызовы инструментов и разрешения на них Ting не сохраняет', 'Читать файлы может только ваша учётная запись; они не зашифрованы и попадают в ваши резервные копии',
        'Когда вы открываете чат или ищете в чатах, ничего не отправляется', 'на адрес API — с каждым запросом, локальному ACP-агенту — один раз', 'Другие чаты туда никогда не попадают',
        'Chatta сначала просит подтверждения; если вы откажетесь, из этого чата ничего не отправится', 'может хранить свою копию',
        'удаляет файл этого чата. Отменить это нельзя', 'в резервной копии удалённый чат может остаться',
        'Configure Ting и шаги chatta: в микро-приложениях работают отдельно', 'История запросов по ↑ и ↓ — тоже отдельная', 'остаются в памяти, пока вы не закроете Ting'],
      removal: 'сохранённых чатов Chatta',
    },
    uk: {
      since: 'очинаючи з версії 0.9.2', question: 'Чи зберігає Chatta мої чати?', support: 'Chatta: збережені чати', privacy: 'Історія Chatta',
      page: ['Кожен чат — окремий і зберігається на цьому Mac', 'після перезапуску Chatta знову відкриває останній', 'шукає в назвах, запитаннях і відповідях',
        '⌘N починає новий чат і зберігає попередній', 'Перед видаленням Ting просить підтвердження; скасувати видалення не можна', 'Коли ви відкриваєте чат або шукаєте в чатах, нічого не надсилається',
        'його попередні повідомлення надсилаються агенту або API-провайдеру разом із вашим запитанням', 'інші чати туди ніколи не потрапляють',
        'Перш ніж надіслати старий чат іншому агенту або на іншу адресу API, Chatta запитує'],
      help: ['Після перезапуску Chatta знову відкриває останній чат', 'знаходить текст у назвах, запитаннях і відповідях', 'Delete… спочатку просить підтвердження, а потім видаляє лише цей чат',
        'Уже отриманий текст залишиться у своєму чаті з позначкою Interrupted', 'Вкладення не зберігаються, лише їхні імена',
        'дозволяє надіслати попередні повідомлення разом із наступним запитанням', 'Про іншу модель на тій самій адресі Chatta не запитує',
        'запити, надіслані після запуску Ting, а не цілі чати', 'Configure Ting і кроки chatta: у мікрозастосунках до історії чатів не зберігаються'],
      data: ['імена вкладень', 'Вміст вкладень, ваш ключ API, міркування моделі, виклики інструментів і дозволи на них Ting не зберігає', 'Читати файли може лише ваш обліковий запис; вони не зашифровані й потрапляють до ваших резервних копій',
        'Коли ви відкриваєте чат або шукаєте в чатах, нічого не надсилається', 'на адресу API — з кожним запитом, локальному ACP-агенту — один раз', 'Інші чати туди ніколи не потрапляють',
        'Chatta спершу просить підтвердження; якщо ви відмовитеся, з цього чату нічого не надішлеться', 'може зберігати власну копію',
        'видаляє файл цього чату. Скасувати це не можна', 'в резервній копії видалений чат може залишитися',
        'Configure Ting і кроки chatta: у мікрозастосунках працюють окремо', 'Історія запитів за ↑ і ↓ — теж окрема', 'залишаються в пам’яті, доки ви не закриєте Ting'],
      removal: 'збережених чатів Chatta',
    },
  };
  // The control names of the app are English in every locale.
  const controls = ['⌃⌘S', '⌘N', 'Rename…', 'Delete…'];
  const prompts = ['Stay', 'Stop and Switch', 'Interrupted', 'Continue with …', 'Use …', 'Don’t Send, New Chat'];
  for (const locale of locales) {
    const { since, question, support, privacy, page, help, data, removal } = facts[locale];
    const parts = [
      ['apps/ting', question, '</details>', [...controls, ...page]],
      ['apps/ting/support', support, '</section>', [...controls, ...prompts, ...help]],
      ['apps/ting/privacy', privacy, '</section>', ['~/Library/Application Support/Ting/chatta-history/', 'Delete…', ...data]],
    ];
    for (const [route, heading, end, texts] of parts) {
      const source = await html(pathFor(locale, route));
      const start = source.indexOf(heading);
      assert.ok(start >= 0, `${locale} ${route}: ${heading}`);
      const block = source.slice(start, source.indexOf(end, start));
      for (const text of [since, ...texts]) assert.ok(block.includes(text), `${locale} ${route}: ${text}`);
      if (route !== 'apps/ting') assert.ok(source.includes(removal), `${locale} ${route}: ${removal}`);
    }
  }
});

// The source copy is read directly, so this runs even when the catalog hides Ting. The feature needs 0.14.0.
test('Ting explains the Widga menu bar status of 0.14.0 in every locale', async () => {
  const source = await readFile(new URL('../src/data/apps/ting.ts', import.meta.url), 'utf8');
  const actions = ['Refresh Now', 'Review Approval…', 'Allow Accessibility…', 'Reload Widga'];
  const facts = {
    en: {
      question: 'Can a Widga widget show its status in the menu bar?', title: 'Widga: a widget’s status in the menu bar',
      answer: ['Yes, in 0.14.0 or newer', 'Refresh Now', 'Hiding the item does not stop the widget’s sources; disabling the widget does'],
      mark: 'This needs Ting 0.14.0 or newer.', fields: ['It has four fields', 'block is required', 'at least one of icon and text'],
      limits: 'Any other field is an error: the item has no colors, progress bars, charts, click actions or menu rows of its own.', deferred: /colou?r|progress|chart|click action|menu rows/i,
      states: ['waiting for its first result', 'the update failed', 'overdue when more than two intervals pass', 'approval or Accessibility access is missing'],
      approval: 'opening the menu or choosing Refresh Now never approves anything',
      visibility: ['its own Menu bar checkbox in Settings › Widga', 'does not depend on Ting’s own menu bar icon or on the widget’s place on the desktop', 'desktop: false'],
      hiding: ['only the item goes away: the source keeps running', 'the source stops, unless another enabled widget uses it'], reuse: 'with the same source, schedule and approval as the block',
    },
    ru: {
      question: 'Может ли виджет Widga показывать статус в строке меню?', title: 'Widga: статус виджета в строке меню',
      answer: ['Да, в версии 0.14.0 и новее', 'Refresh Now', 'Если скрыть элемент, источники виджета продолжат работать; если выключить виджет — остановятся'],
      mark: 'Нужен Ting 0.14.0 или новее.', fields: ['Полей четыре', 'block обязателен', 'хотя бы одно из полей icon и text'],
      limits: 'Любое другое поле — ошибка: своих цветов, индикаторов прогресса, графиков, действий по щелчку и строк меню у элемента нет.', deferred: /цвет|прогресс|график|действи[а-я]+ по щелчку|строк меню/i,
      states: ['ждёт первого результата', 'обновление не удалось', 'считается просроченным, если результата нет дольше двух интервалов', 'нет одобрения или универсального доступа'],
      approval: 'ни открытие меню, ни Refresh Now ничего не одобряют',
      visibility: ['свой флажок Menu bar в Settings › Widga', 'не зависит ни от значка самого Ting в строке меню, ни от виджета на рабочем столе', 'desktop: false'],
      hiding: ['исчезнет только элемент: источник продолжит работать', 'источник остановится, если им не пользуется другой включённый виджет'], reuse: 'с тем же источником, расписанием и одобрением, что у блока',
    },
    uk: {
      question: 'Чи може віджет Widga показувати статус у рядку меню?', title: 'Widga: статус віджета в рядку меню',
      answer: ['Так, у версії 0.14.0 і новіших', 'Refresh Now', 'Якщо приховати елемент, джерела віджета працюватимуть далі; якщо вимкнути віджет — зупиняться'],
      mark: 'Потрібен Ting 0.14.0 або новіший.', fields: ['Полів чотири', 'block обов’язкове', 'хоча б одне з полів icon і text'],
      limits: 'Будь-яке інше поле — помилка: власних кольорів, індикаторів прогресу, графіків, дій за клацанням і рядків меню елемент не має.', deferred: /кольор|прогрес|графік|ді[йїя] за клацанням|рядків меню/i,
      states: ['чекає на перший результат', 'оновлення не вдалося', 'вважається простроченим, якщо результату немає довше за два інтервали', 'немає схвалення або не надано доступність'],
      approval: 'ні відкриття меню, ні Refresh Now нічого не схвалюють',
      visibility: ['власний прапорець Menu bar у Settings › Widga', 'не залежить ні від значка самого Ting у рядку меню, ні від віджета на робочому столі', 'desktop: false'],
      hiding: ['зникне лише елемент: джерело працюватиме далі', 'джерело зупиниться, якщо ним не користується інший увімкнений віджет'], reuse: 'з тим самим джерелом, розкладом і схваленням, що й у блоку',
    },
  };
  const between = (text, start, end, label) => {
    const from = text.indexOf(start);
    assert.ok(from >= 0, `${label}: ${start}`);
    const to = text.indexOf(end, from);
    assert.ok(to > from, `${label}: no end of «${start}»`);
    return text.slice(from, to);
  };
  for (const locale of locales) {
    const f = facts[locale];
    const copy = between(source, `\n  ${locale}: {`, '\n  },', locale);
    const answer = between(copy, `question: '${f.question}'`, '\n', locale);
    const section = between(copy, `title: '${f.title}'`, '\n      ] }', locale);
    for (const text of f.answer) assert.ok(answer.includes(text), `${locale} answer: ${text}`);
    const all = [f.mark, 'menuBar', 'icon', 'text', 'tooltip', ...f.fields, f.limits, ...f.states, ...actions, f.approval, ...f.visibility, ...f.hiding, f.reuse];
    for (const text of all) assert.ok(section.includes(text), `${locale} section: ${text}`);
    // The one sentence that names the deferred features denies them; nothing else may mention them.
    assert.doesNotMatch(answer + section.replace(f.limits, ''), f.deferred, `${locale}: a deferred feature`);
    assert.doesNotMatch(answer + section, /not released|next version|не выпущен|следующей версии|не випущен|наступній версії/i, `${locale}: a released feature is called upcoming`);
    if (!installable('ting')) continue;
    assert.ok((await html(pathFor(locale, 'apps/ting'))).includes(f.question), `${locale}: the app page`);
    const support = await html(pathFor(locale, 'apps/ting/support'));
    for (const text of [f.title, f.mark, f.limits, f.approval, ...f.hiding]) assert.ok(support.includes(text), `${locale} support page: ${text}`);
  }
});

test('Ting calculation source privacy in every locale', async () => {
  if (!installable('ting')) return;
  const facts = {
    en: {
      section: 'Clipbawd history',
      texts: ['tarting with 0.9.3', 'a calculator or converter result from launcha', 'shows the expression you typed, such as 1 mi to km, as its source instead of the app in front',
        'The expression stays as long as the history item', 'also on disk, without encryption, when Keep history between launches is on',
        'removing the item, Clear History or turning Use Clipbawd off removes it', 'While Clipbawd is off, the expression is not kept',
        'An excluded app or a private browser window in front does not stop Clipbawd from keeping such a launcha result',
        'Secure Keyboard Entry and ignored prefixes of the value still apply',
        'skips copies marked secret, copies during Secure Keyboard Entry, copies from excluded apps, text with an ignored prefix and copies from private windows it can detect',
        'Safari private windows are not detected'],
    },
    ru: {
      section: 'История Clipbawd',
      texts: ['ачиная с версии 0.9.3', 'из launcha результат калькулятора или конвертера', 'показывает его источником набранное вами выражение, например 1 mi to km, а не приложение на переднем плане',
        'Выражение хранится столько же, сколько сама запись истории', 'если включена настройка Keep history between launches — ещё и на диске, без шифрования',
        'удаление записи, Clear History или выключение Use Clipbawd удаляет его', 'Пока Clipbawd выключен, выражение не сохраняется',
        'Исключённое приложение или приватное окно браузера на переднем плане не мешает Clipbawd сохранить такой результат из launcha',
        'Secure Keyboard Entry и игнорируемые префиксы значения по-прежнему действуют',
        'пропускает копии с меткой секрета, копии при Secure Keyboard Entry, копии из исключённых приложений, текст с игнорируемым префиксом и копии из приватных окон, которые может распознать',
        'Приватные окна Safari не распознаются'],
    },
    uk: {
      section: 'Історія Clipbawd',
      texts: ['очинаючи з версії 0.9.3', 'з launcha результат калькулятора або конвертера', 'показує його джерелом набраний вами вираз, наприклад 1 mi to km, а не застосунок на передньому плані',
        'Вираз зберігається стільки ж, скільки сам запис історії', 'якщо ввімкнене налаштування Keep history between launches — ще й на диску, без шифрування',
        'видалення запису, Clear History або вимкнення Use Clipbawd видаляє його', 'Поки Clipbawd вимкнений, вираз не зберігається',
        'Виключений застосунок або приватне вікно браузера на передньому плані не заважає Clipbawd зберегти такий результат із launcha',
        'Secure Keyboard Entry та ігноровані префікси значення й далі діють',
        'пропускає копії з позначкою секрету, копії під час Secure Keyboard Entry, копії з виключених застосунків, текст з ігнорованим префіксом і копії з приватних вікон, які може розпізнати',
        'Приватні вікна Safari не розпізнаються'],
    },
  };
  // No skip here: a missing page must fail the test.
  for (const locale of locales) {
    const { section, texts } = facts[locale];
    const page = await html(pathFor(locale, 'apps/ting/privacy'));
    const start = page.indexOf(section);
    assert.ok(start >= 0, `${locale}: ${section}`);
    const block = page.slice(start, page.indexOf('</section>', start));
    for (const text of texts) assert.ok(block.includes(text), `${locale}: ${text}`);
  }
});

// My Schedule in the released Ting 0.18.0. Facts come from its README and docs/releases/v0.13.0.md of
// bobuk-io/ting; what changed since 0.12.0 is in ting-schededges.test.mjs. A block whose heading names a version («Ting 0.10.0: …»)
// is history: its text never counts here, neither for a required fact nor as an old instruction.
const plainText = markup => markup.replace(/<[^>]*>/g, ' ').replaceAll('&#39;', "'").replaceAll('&quot;', '"')
  .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
/** The text blocks of a built page: a heading or a FAQ question and what follows it up to the next one. */
const textBlocks = page => page.slice(page.indexOf('<main'), page.indexOf('</main>'))
  .split(/(?=<h[1-3]\b|<summary\b)/).slice(1)
  .map(block => ({ heading: plainText(block.match(/^<(h[1-3]|summary)\b[^>]*>(.*?)<\/\1>/s)?.[2] ?? ''), text: plainText(block) }));
const isHistory = ({ heading }) => /Ting \d+\.\d+\.\d+/.test(heading);
const currentSchedule = page => textBlocks(page).filter(block => !isHistory(block) && block.text.includes('My Schedule'));

const allButtons = /Back, (?:Today, )?Forward, (?:Today, )?Titles (?:and|и|і) Refresh/;
const scheduleFacts = {
  en: {
    'apps/ting': {
      'Which views and keys does My Schedule have?': ['In 0.18.0', 'S is Schedule, a list of days', 'D is Day, an hour grid', 'T goes to today, ⌘← and ⌘→ go back and forward, and ⌘R refreshes', 'these keys and H replace', allButtons, 'a double-click opens it in Calendar', 'Return joins', 'In Month and Year, arrows or a click pick a date', 'Year does not mark days with events'],
      'Can I hide event titles in My Schedule?': ['In 0.18.0', 'also after a restart, until you press H again', 'A crossed-out eye beside the title of every view', 'Return still joins the selected meeting', 'nothing is hidden in selecta, Calendar or meeting apps'],
    },
    'apps/ting/support': { 'My Schedule: views, keys and hidden titles': ['This section describes 0.18.0', 'Schedule (S) is a list of days', 'Day (D) is an hour grid of one to five days', allButtons, 'buttons are gone', '⌘← for Back, T for Today, ⌘→ for Forward, H for Titles and ⌘R for Refresh', 'Dates in Month and Year: ← and → move the date by a day, ↑ and ↓ by a week, and a click picks a date', 'four weeks in Month and by a year in Year', 'Space shows the events of that date', 'Year does not mark days with events', '⌘O or a double-click opens the event in Calendar', 'also after a restart, until you press H again', 'a crossed-out eye beside the title', 'Return still joins the meeting of the selected event while titles are hidden', 'the message names neither the event nor the meeting service', 'It hides nothing in selecta', 'nothing in Calendar or meeting apps', 'Not answered'] },
    'apps/ting/privacy': { 'My Schedule': ['after 0.11.0', 'it never creates, changes or deletes events', 'Only then does Ting load the people invited, with their replies, and the notes of that one event', 'clears them from memory when you close the details or the panel, or hide titles', 'no event contents on disk', 'only as My Schedule shows them', 'Ting still reads the events, and nothing changes in Calendar, meeting apps or selecta'] },
    'apps/ting/micro-apps': { 'Built into Ting: My Schedule': ['This section is about 0.18.0', 'Schedule S A list of days', 'Day D An hour grid of one to five days that scrolls', 'Year Y All 12 months, without marks on days with events', /These keys and H replace the Back, Today, Forward, Titles and Refresh buttons/, /In Month and Year, ← and → move the date by a day, ↑ and ↓ by a week, and a click picks a date/, 'A double-click opens the event in Calendar', 'also after a restart, until you press H again', 'A crossed-out eye beside the title of every view', 'Return still joins the selected meeting', 'the message names neither the event nor the meeting service'] },
  },
  ru: {
    'apps/ting': {
      'Какие виды и клавиши есть в My Schedule?': ['В версии 0.18.0', 'S — Schedule, список дней', 'D — Day, почасовая сетка', 'T переходит на сегодня, ⌘← и ⌘→ листают назад и вперёд, ⌘R обновляет', 'эти клавиши и H заменяют', allButtons, 'двойной щелчок открывает событие в Календаре', 'Return подключает к встрече', 'В Month и Year дату выбирают стрелками или щелчком', 'Year не отмечает дни с событиями'],
      'Можно ли скрыть названия событий в My Schedule?': ['В версии 0.18.0', 'скрытыми и после перезапуска, пока вы снова не нажмёте H', 'в каждом виде говорит перечёркнутый глаз', 'Return по-прежнему подключает к выбранной встрече', 'в selecta, Календаре и приложениях для встреч ничего не скрывается'],
    },
    'apps/ting/support': { 'My Schedule: виды, клавиши и скрытые названия': ['Этот раздел описывает 0.18.0', 'Schedule (S) — бесконечный список дней', 'Day (D) — почасовая сетка на 1–5 дней', allButtons, 'больше нет', '⌘← вместо Back, T вместо Today, ⌘→ вместо Forward, H вместо Titles и ⌘R вместо Refresh', 'Даты в Month и Year: ← и → сдвигают дату на день, ↑ и ↓ — на неделю, щелчок выбирает дату', 'четыре недели в Month и по году в Year', 'Пробел показывает события этой даты', 'Year не отмечает дни с событиями', '⌘O или двойной щелчок открывает событие в Календаре', 'скрытыми и после перезапуска, пока вы снова не нажмёте H', 'перечёркнутый глаз рядом с заголовком', 'Return и при скрытых названиях подключает к встрече выбранного события', 'сообщение не называет ни событие, ни сервис встречи', 'Оно ничего не скрывает в selecta', 'а также в Календаре и приложениях для встреч', 'Not answered'] },
    'apps/ting/privacy': { 'My Schedule': ['после 0.11.0', 'он никогда не создаёт, не меняет и не удаляет события', 'Только тогда Ting загружает для показа приглашённых с их ответами и заметки этого одного события', 'удаляет их из памяти, когда вы закрываете подробности или панель либо скрываете названия', 'Содержимое событий Ting на диске не хранит', 'только в самой панели My Schedule', 'Ting по-прежнему читает события, а в Календаре, приложениях для встреч и selecta, где есть своя настройка, ничего не меняется'] },
    'apps/ting/micro-apps': { 'Встроено в Ting: My Schedule': ['Этот раздел — о версии 0.18.0', 'Schedule S Бесконечный список дней', 'Day D Почасовая сетка на 1–5 дней с прокруткой', 'Year Y Все 12 месяцев, без отметок на днях с событиями', /Эти клавиши и H заменяют кнопки Back, Today, Forward, Titles и Refresh/, /В Month и Year ← и → сдвигают дату на день, ↑ и ↓ — на неделю, щелчок выбирает дату/, 'Двойной щелчок открывает событие в Календаре', 'скрытыми и после перезапуска, пока вы снова не нажмёте H', 'в каждом виде говорит перечёркнутый глаз', 'Return по-прежнему подключает к выбранной встрече', 'сообщение не называет ни событие, ни сервис встречи'] },
  },
  uk: {
    'apps/ting': {
      'Які вигляди та клавіші є в My Schedule?': ['У версії 0.18.0', 'S — Schedule, список днів', 'D — Day, погодинна сітка', 'T переходить на сьогодні, ⌘← і ⌘→ гортають назад і вперед, ⌘R оновлює', 'ці клавіші та H замінюють', allButtons, 'подвійне клацання відкриває подію в Календарі', 'Return під’єднує до зустрічі', 'У Month і Year дату вибирають стрілками або клацанням', 'Year не позначає дні з подіями'],
      'Чи можна приховати назви подій у My Schedule?': ['У версії 0.18.0', 'прихованими й після перезапуску, доки ви знову не натиснете H', 'в кожному вигляді каже перекреслене око', 'Return і далі під’єднує до вибраної зустрічі', 'в selecta, Календарі та застосунках для зустрічей нічого не приховується'],
    },
    'apps/ting/support': { 'My Schedule: вигляди, клавіші та приховані назви': ['Цей розділ описує 0.18.0', 'Schedule (S) — нескінченний список днів', 'Day (D) — погодинна сітка на 1–5 днів', allButtons, 'більше немає', '⌘← замість Back, T замість Today, ⌘→ замість Forward, H замість Titles і ⌘R замість Refresh', 'Дати в Month і Year: ← і → зсувають дату на день, ↑ і ↓ — на тиждень, клацання вибирає дату', 'чотири тижні в Month і по року в Year', 'Пробіл показує події цієї дати', 'Year не позначає дні з подіями', '⌘O або подвійне клацання відкриває подію в Календарі', 'прихованими й після перезапуску, доки ви знову не натиснете H', 'перекреслене око поруч із заголовком', 'Return і з прихованими назвами під’єднує до зустрічі вибраної події', 'повідомлення не називає ні події, ні сервісу зустрічі', 'Воно нічого не приховує в selecta', 'а також у Календарі та застосунках для зустрічей', 'Not answered'] },
    'apps/ting/privacy': { 'My Schedule': ['після 0.11.0', 'він ніколи не створює, не змінює й не видаляє події', 'Лише тоді Ting завантажує для показу запрошених з їхніми відповідями та нотатки цієї однієї події', 'видаляє їх із пам’яті, коли ви закриваєте подробиці чи панель або приховуєте назви', 'Вміст подій Ting на диску не зберігає', 'лише в самій панелі My Schedule', 'Ting і далі читає події, а в Календарі, застосунках для зустрічей і selecta, де є власне налаштування, нічого не змінюється'] },
    'apps/ting/micro-apps': { 'Вбудовано в Ting: My Schedule': ['Цей розділ — про версію 0.18.0', 'Schedule S Нескінченний список днів', 'Day D Погодинна сітка на 1–5 днів із прокручуванням', 'Year Y Усі 12 місяців, без позначок на днях із подіями', /Ці клавіші та H замінюють кнопки Back, Today, Forward, Titles і Refresh/, /У Month і Year ← і → зсувають дату на день, ↑ і ↓ — на тиждень, клацання вибирає дату/, 'Подвійне клацання відкриває подію в Календарі', 'прихованими й після перезапуску, доки ви знову не натиснете H', 'в кожному вигляді каже перекреслене око', 'Return і далі під’єднує до вибраної зустрічі', 'повідомлення не називає ні події, ні сервісу зустрічі'] },
  },
};
/** What Ting 0.7.26–0.11.0 did, in the words the site used for it. */
const oldSchedule = {
  en: [/until Ting quits/i, /after a restart (titles|they) are visible/i, /a new Ting starts with titles visible/i, /click Titles/i, /Back, Forward and Today move/i, /double-click joins/i, /(starts? in|opens in) Week|first view after Ting starts/i, /to open it in Day|opens it in Day/i, /marks the dates|have events marked/i, /\bPending\b/, /four views/i, /looks at event notes only to find/i, /meeting service stay visible/i],
  ru: [/не выйдете из Ting|до выхода из Ting/i, /после перезапуска (названия|они) снова видны/i, /с видимыми названиями/i, /кнопку Titles/i, /Back, Forward и Today листают/i, /двойной щелчок подключают/i, /открывается (в виде )?Week|Первый вид после запуска/i, /открыть её в Day|открывает её в Day/i, /отмечает даты|с отметками на датах/i, /\bPending\b/, /четыре вида/i, /заметки событий только ради/i, /сервис встречи остаются видны/i],
  uk: [/не вийдете з Ting|до виходу з Ting/i, /після перезапуску (назви|їх) знову видно/i, /з видимими назвами/i, /кнопку Titles/i, /Back, Forward і Today гортають/i, /подвійне клацання під’єднують/i, /відкривається (у вигляді )?Week|Перший вигляд після запуску/i, /відкрити її в Day|відкриває її в Day/i, /позначає дати|з позначками на датах/i, /\bPending\b/, /чотири вигляди/i, /нотатки подій лише заради/i, /сервіс зустрічі лишаються видимими/i],
};

for (const locale of locales) for (const [route, sections] of Object.entries(scheduleFacts[locale])) {
  test(`${locale} ${route}: the current My Schedule text has the behavior of 0.18.0 and no older instruction`, async () => {
    const blocks = currentSchedule(await html(pathFor(locale, route)));
    let checked = 0;
    for (const [heading, facts] of Object.entries(sections)) {
      const found = blocks.filter(block => block.heading === heading);
      assert.equal(found.length, 1, `${locale} ${route}: ${found.length} current blocks «${heading}»`);
      for (const fact of facts) {
        assert.ok(fact instanceof RegExp ? fact.test(found[0].text) : found[0].text.includes(fact), `${locale} ${route}: «${heading}» lost ${fact}`);
        checked++;
      }
    }
    assert.ok(checked >= 7, `${locale} ${route}: only ${checked} facts were checked`);
    for (const { heading, text } of blocks) for (const old of oldSchedule[locale]) {
      assert.doesNotMatch(text, old, `${locale} ${route}: «${heading}» gives an instruction of an older version`);
    }
  });
}

test('the old My Schedule instructions are found in the 0.10.0 history of every locale, so the patterns still match real text', async () => {
  for (const locale of locales) {
    const history = [];
    for (const route of ['apps/ting', 'apps/ting/support']) {
      history.push(...textBlocks(await html(pathFor(locale, route))).filter(block => isHistory(block) && block.heading.includes('Ting 0.10.0:')));
    }
    assert.equal(history.length, 2, `${locale}: the 0.10.0 blocks are gone`);
    for (const { heading, text } of history) {
      assert.ok(text.includes('0.11.0'), `${locale}: «${heading}» does not say which versions it describes`);
      assert.ok(oldSchedule[locale].filter(old => old.test(text)).length >= 5, `${locale}: «${heading}» lost the behavior of its version`);
    }
  }
});

// Facts come from README.md, docs/CONFIGURING.md and SECURITY.md of bobuk-io/ting. Each is looked for only in its own section.
test('Ting currency conversion', async () => {
  // The same in every language: what one types, the codes, the answers of launcha, the addresses and the files.
  const common = {
    support: ['500 usd in uah', '0.05 btc in usd', '500 usd in eth', '1 eth in btc', '100 usdt to uah', '10 usd in btc', '0.0001', '20000 UAH', '1 USD = 40 UAH',
      '1 ton in kg', '1 ton in usd', 'https://frankfurter.dev', 'CoinLore', 'retrieved', 'snapshot', 'cached', 'Loading exchange rates…', 'Exchange rates unavailable', 'launcha.converter',
      'BTC, ETH, USDT, USDC, BNB, SOL, XRP, TON, DOGE, ADA, TRX'],
    privacy: ['500 usd in uah', '0.05 btc in usd', '100 usdt to uah', 'https://api.frankfurter.dev/v2/rates?base=USD',
      'https://api.coinlore.net/api/v2/price/?ids=90,80,518,33285,2710,48543,58,54683,2,257,2713,1', '~/Library/Application Support/Ting/', 'TING_CONFIG',
      'currency-rates.json', 'coin-rates.json', 'cookies', 'cached', 'launcha.converter'],
  };
  const facts = {
    en: {
      support: [/^Ting 0\.18\.0: currency and cryptocurrency conversion in launcha$/, ['Settings are compatible with 0.17.0', 'The first line is the target amount and its code',
        'at most two decimal places', 'up to eight significant digits', 'Return copies only the number', 'A unit wins over a coin', 'the rate of one unit and the lines of each source with its time',
        'the date of the rate and, after the word retrieved, the date and time of the download', 'the time zone of your Mac', 'daily reference rates', 'market prices in US dollars', 'not exactly one dollar', 'not equally fresh',
        'converts any pair on your Mac', 'the amount, the query and the selected pair are never sent', 'saves the two tables separately', 'the currency rates after 12 hours and the coin prices after 5 minutes', 'Nothing is updated in the background']],
      privacy: [/^Network use$/, ['Lingva with DeepL or Google, App Gallery and the currency rates and coin prices described below', 'in 0.18.0 and newer', 'ask only Frankfurter', 'ask only CoinLore', 'ask both', 'Only a complete query',
        'no requests in the background', 'calculates the amount on your Mac', 'The amount, the query and the selected pair are never sent', 'follows no redirects', 'learn your IP address and the time of the request',
        'Frankfurter after 12 hours, or at least 30 seconds after a failed download', 'CoinLore at most once in 5 minutes, also after an error or a restart', 'the rates are unavailable']],
    },
    ru: {
      support: [/^Ting 0\.18\.0: конвертация валют и криптовалют в launcha$/, ['Настройки совместимы с 0.17.0', 'В первой строке — сумма в нужной валюте и её код',
        'не более чем до двух знаков после запятой', 'до восьми значащих цифр', 'Return копирует только число', 'побеждает единица', 'курс за единицу и строки каждого источника с его временем',
        'дату курса и, после слова retrieved, дату и время загрузки', 'в часовом поясе вашего Mac', 'ежедневные справочные курсы', 'рыночные цены в долларах США', 'не ровно один доллар', 'Свежесть у источников разная',
        'пересчитывает любую пару на вашем Mac', 'сумма, запрос и выбранная пара никогда не отправляются', 'Две таблицы Ting хранит отдельно', 'курсы валют по прошествии 12 часов, а цены криптовалют — по прошествии 5 минут', 'В фоне ничего не обновляется']],
      privacy: [/^Когда используется сеть$/, ['Lingva с DeepL или Google, App Gallery и курсов валют и криптовалют, о которых сказано ниже', 'в версии 0.18.0 и новее', 'лишь к Frankfurter', 'лишь к CoinLore', 'к обоим', 'только полностью набранный запрос',
        'в фоне обращений нет', 'а сумму считает на вашем Mac', 'Сумма, запрос и выбранная пара никогда не отправляются', 'перенаправлениям Ting не следует', 'узнают ваш IP-адрес и время обращения',
        'к Frankfurter — через 12 часов или не раньше чем через 30 секунд после неудачной загрузки', 'к CoinLore — не чаще одного раза в 5 минут, в том числе после ошибки или перезапуска', 'курсы недоступны']],
    },
    uk: {
      support: [/^Ting 0\.18\.0: конвертація валют і криптовалют у launcha$/, ['Налаштування сумісні з 0.17.0', 'У першому рядку — сума в потрібній валюті та її код',
        'щонайбільше до двох знаків після коми', 'до восьми значущих цифр', 'Return копіює лише число', 'перемагає одиниця', 'курс за одиницю та рядки кожного джерела з його часом',
        'дату курсу та, після слова retrieved, дату й час завантаження', 'в часовому поясі вашого Mac', 'щоденні довідкові курси', 'ринкові ціни в доларах США', 'не рівно один долар', 'Свіжість у джерел різна',
        'перераховує будь-яку пару на вашому Mac', 'сума, запит і вибрана пара ніколи не надсилаються', 'Дві таблиці Ting зберігає окремо', 'курси валют після 12 годин, а ціни криптовалют — після 5 хвилин', 'У фоні нічого не оновлюється']],
      privacy: [/^Коли використовується мережа$/, ['Lingva з DeepL або Google, App Gallery і курсів валют та криптовалют, про які сказано нижче', 'у версії 0.18.0 і новіших', 'тільки до Frankfurter', 'тільки до CoinLore', 'до обох', 'лише повністю набраний запит',
        'у фоні звернень немає', 'а суму обчислює на вашому Mac', 'Сума, запит і вибрана пара ніколи не надсилаються', 'за перенаправленнями Ting не йде', 'дізнаються вашу IP-адресу та час звернення',
        'до Frankfurter — через 12 годин або не раніше ніж через 30 секунд після невдалого завантаження', 'до CoinLore — не частіше одного разу на 5 хвилин, зокрема після помилки або перезапуску', 'курси недоступні']],
    },
  };
  const feature = {
    en: ['about 160 currencies', '12 cryptocurrencies', 'never sends the query, the amount or the chosen currencies', 'do see your IP address and the time', 'The rates are for reference', 'Only codes work', '1,000 usd is one dollar'],
    ru: ['примерно 160 валют', '12 криптовалют', 'никогда не отправляет запрос, сумму и выбранные валюты', 'видят ваш IP-адрес и время обращения', 'Курсы справочные', 'Подходят только коды', '1,000 usd — это один доллар'],
    uk: ['приблизно 160 валют', '12 криптовалют', 'ніколи не надсилає запит, суму та вибрані валюти', 'бачать вашу IP-адресу та час звернення', 'Курси довідкові', 'Підходять лише коди', '1,000 usd — це один долар'],
  };
  for (const locale of locales) {
    const own = (await html(pathFor(locale, 'apps/ting'))).split('<h2>Ting 0.18.0:')[1]?.split('<h2')[0];
    for (const text of ['500 usd in uah', '0.05 btc in usd', '1 eth in btc', 'Frankfurter', 'CoinLore', 'Convert in launcha', ...feature[locale]]) assert.ok(own?.includes(text), `${locale}: Ting 0.18.0 feature: ${text}`);
  }
  for (const locale of locales) for (const [route, [heading, texts]] of Object.entries(facts[locale])) {
    const page = await html(pathFor(locale, `apps/ting/${route}`));
    assert.doesNotMatch(page, /Coming next|Not released yet|Скоро:|Ещё не выпущено|Незабаром:|Ще не випущено|(?:after|после|після) 0\.17\.0/, `${locale} ${route}: the conversion is released`);
    const found = textBlocks(page).filter(block => heading.test(block.heading));
    assert.equal(found.length, 1, `${locale} ${route}: ${found.length} sections ${heading}`);
    for (const text of [...common[route], ...texts]) assert.ok(found[0].text.includes(text), `${locale} ${route}: ${text}`);
    // CoinLore asks for a visible credit with a link; it is an anchor of the same section, not text or markup shown as text.
    const section = page.match(/<section\b[^>]*>.*?<\/section>/gs).find(part => part.includes(`>${found[0].heading}</h2>`));
    const credit = [...section.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)].filter(([, , text]) => text.includes('CoinLore'));
    assert.deepEqual(credit.map(([, attributes]) => attributes.match(/\bhref="([^"]*)"/)?.[1]), ['https://www.coinlore.com/'], `${locale} ${route}: the link to CoinLore`);
  }
});
