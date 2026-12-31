/* Заварка: логика приложения. Тексты заданий лежат в lessons.js. */
(() => {
  'use strict';

  const LESSONS = window.LESSONS;
  const LIVES = 5;
  const POINTS_FULL = 15;
  const POINTS_PER_ERROR = 2;
  const POINTS_MIN = 5;

  const STORAGE_KEY = 'zavarka_progress';
  const CLOUD_VALUE_LIMIT = 4096;
  const CLOUD_TIMEOUT = 3000;
  const SDK_TIMEOUT = 3000;
  const DAYS_KEPT = 14;
  const MIXED_DECK = 20; // столько карточек в наборе из слов разных уроков

  const LEVEL_NAMES = [
    'Холодная водичка',
    'Первый пузырёк',
    'Тёплый бочок',
    'Тихое бульканье',
    'Лёгкий парок',
    'Звонкий свисток',
    'Крутой кипяток',
    'Крепкая заварка',
    'Душа чаепития',
    'Главный самовар'
  ];

  // Ответы на вопрос при первом запуске. start: номер урока в LESSONS, с которого начать.
  const ENGLISH = [
    { name: 'Совсем не знаю', about: 'Начну с нуля, с урока 1', start: 0 },
    { name: 'Знаю чуть-чуть', about: 'Понимаю отдельные слова, начну с урока 4', start: 3 },
    { name: 'Знаю неплохо', about: 'Могу сказать простую фразу, начну с урока 7', start: 6 },
    { name: 'Знаю хорошо', about: 'Хочу повторить, открою все уроки', start: 9 }
  ];

  const WEEKDAYS = [
    ['Пн', 'Понедельник'], ['Вт', 'Вторник'], ['Ср', 'Среда'], ['Чт', 'Четверг'],
    ['Пт', 'Пятница'], ['Сб', 'Суббота'], ['Вс', 'Воскресенье']
  ];

  const INSTRUCTIONS = {
    choice: 'Выберите перевод',
    build: 'Соберите фразу',
    listen: 'Послушайте и выберите, что прозвучало',
    input: 'Напишите по-английски',
    reply: 'Выберите подходящий ответ'
  };

  const app = document.getElementById('app');
  const dialogRoot = document.getElementById('dialog');

  /* ---------- Мелкие помощники ---------- */

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' };
  const esc = (text) => String(text).replace(/[&<>"']/g, (char) => ESCAPES[char]);

  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  const isRussian = (text) => /[а-яё]/i.test(text);
  const langOf = (text) => (isRussian(text) ? 'ru' : 'en');

  // plural(3, ['день', 'дня', 'дней']) → 'дня'
  function plural(n, forms) {
    const tens = n % 100;
    const ones = n % 10;
    if (tens > 10 && tens < 20) return forms[2];
    if (ones === 1) return forms[0];
    if (ones > 1 && ones < 5) return forms[1];
    return forms[2];
  }
  const POINTS = ['очко', 'очка', 'очков'];
  const DAYS = ['день', 'дня', 'дней'];
  const count = (n, forms) => `${n} ${plural(n, forms)}`;

  function shuffle(list) {
    const result = list.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /* ---------- Даты: всегда местное время пользователя ---------- */

  function dayKey(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  // Число календарных дней между ключами. Через UTC, чтобы перевод часов не дал 23 или 25 часов.
  function daysBetween(fromKey, toKey) {
    const toNumber = (key) => {
      const [year, month, day] = key.split('-').map(Number);
      return Date.UTC(year, month - 1, day) / 86400000;
    };
    return toNumber(toKey) - toNumber(fromKey);
  }

  const today = () => dayKey(new Date());

  function currentWeek() {
    const now = new Date();
    const sinceMonday = (now.getDay() + 6) % 7;
    return WEEKDAYS.map((names, i) => ({
      short: names[0],
      full: names[1],
      key: dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - sinceMonday + i))
    }));
  }

  /* ---------- Уровни ---------- */

  const pointsForLevel = (n) => 10 * n * (n - 1);

  function levelFor(points) {
    let level = 1;
    while (points >= pointsForLevel(level + 1)) level++;
    return level;
  }

  const levelName = (level) => LEVEL_NAMES[Math.min(level, LEVEL_NAMES.length) - 1];

  function levelProgress(points) {
    const level = levelFor(points);
    const start = pointsForLevel(level);
    const next = pointsForLevel(level + 1);
    return { level, left: next - points, ratio: (points - start) / (next - start) };
  }

  /* ---------- Прогресс и серия дней ---------- */

  // passed: сколько уроков позади, считая пропущенные. skipped: номера пропущенных.
  // english: ответ о знании языка (номер в ENGLISH). asked: сколько раз на вопрос отвечали.
  const emptyProgress = () => ({
    xp: 0, passed: 0, skipped: [], english: 0, asked: 0, streak: 0, best: 0, lastDay: null, days: []
  });

  let progress = emptyProgress();

  function parseProgress(text) {
    if (!text) return null;
    let raw;
    try {
      raw = JSON.parse(text);
    } catch (error) {
      return null;
    }
    if (!raw || typeof raw !== 'object') return null;
    const whole = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);
    const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    const streak = whole(raw.streak);
    const passed = Math.min(whole(raw.passed), LESSONS.length);
    const skipped = Array.isArray(raw.skipped) ? raw.skipped : [];
    return {
      xp: whole(raw.xp),
      passed,
      skipped: LESSONS.map((_, index) => index).filter((index) => index < passed && skipped.includes(index)),
      english: Math.min(whole(raw.english), ENGLISH.length - 1),
      asked: whole(raw.asked),
      streak,
      best: Math.max(whole(raw.best), streak),
      lastDay: isDay(raw.lastDay) ? raw.lastDay : null,
      days: Array.isArray(raw.days) ? raw.days.filter(isDay).slice(-DAYS_KEPT) : []
    };
  }

  const isPassed = (index) => index < progress.passed && !progress.skipped.includes(index);
  const passedCount = () => progress.passed - progress.skipped.length;

  // Следующий урок: сначала новые по порядку, потом пропущенные. Если пройдены все, вернёт undefined.
  const nextLesson = () => (progress.passed < LESSONS.length ? progress.passed : progress.skipped[0]);

  // Тем, кто уже занимается, вопрос при запуске не задаём.
  const needsQuestion = () => !progress.asked && !progress.xp;

  // Запоминает ответ и сдвигает начало курса. Очки и пройденные уроки не меняются.
  function chooseEnglish(answer) {
    const done = LESSONS.map((_, index) => isPassed(index));
    progress.english = answer;
    progress.asked++;
    progress.passed = Math.max(ENGLISH[answer].start, done.lastIndexOf(true) + 1);
    progress.skipped = done.flatMap((passed, index) => (passed || index >= progress.passed ? [] : index));
    save();
  }

  function markPassed(index) {
    if (index === progress.passed) progress.passed++;
    else progress.skipped = progress.skipped.filter((item) => item !== index);
  }

  // Отмечает пройденный урок в календаре. Возвращает true, если серия изменилась.
  function markToday() {
    const key = today();
    const gap = progress.lastDay ? daysBetween(progress.lastDay, key) : Infinity;
    // 0: сегодня урок уже был. -1: перелёт на запад вернул «вчера», этот день уже засчитан.
    if (gap === 0 || gap === -1) return false;
    progress.streak = gap === 1 ? progress.streak + 1 : 1;
    progress.best = Math.max(progress.best, progress.streak);
    progress.lastDay = key;
    progress.days = progress.days.filter((day) => day < key).concat(key).slice(-DAYS_KEPT);
    return true;
  }

  // Серия для показа: если пропущен целый день, она уже прервана.
  function streakNow() {
    if (!progress.lastDay) return 0;
    const gap = daysBetween(progress.lastDay, today());
    return gap >= -1 && gap <= 1 ? progress.streak : 0;
  }

  function doneToday() {
    if (!progress.lastDay) return false;
    const gap = daysBetween(progress.lastDay, today());
    return gap === 0 || gap === -1;
  }

  /* ---------- Telegram ---------- */

  let tg = null;

  const insideTelegram = () => Boolean(tg) && tg.platform !== 'unknown';
  const supports = (version) => insideTelegram() && tg.isVersionAtLeast(version);

  function haptic(kind) {
    if (!supports('6.1')) return;
    if (kind === 'tap') tg.HapticFeedback.selectionChanged();
    else tg.HapticFeedback.notificationOccurred(kind);
  }

  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function applyTheme() {
    const dark = insideTelegram() ? tg.colorScheme === 'dark' : darkQuery.matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    paintChrome();
  }

  // Красит шапку и низ окна Telegram в цвета текущего экрана.
  function paintChrome() {
    const styles = getComputedStyle(document.documentElement);
    const color = (name) => styles.getPropertyValue(name).trim();
    const page = color('--bg');
    const branded = screen === 'levelup' || screen === 'splash';
    const top = branded ? color('--brand') : page;
    const bottom = branded ? color('--brand') : color('--card');
    document.querySelector('meta[name="theme-color"]').content = top;
    if (supports('6.9')) tg.setHeaderColor(top); // свой цвет шапки разрешён с версии 6.9
    if (supports('6.1')) tg.setBackgroundColor(page);
    if (supports('7.10')) tg.setBottomBarColor(bottom);
  }

  function updateBackButton() {
    if (!supports('6.1')) return;
    if (screen === 'home' || screen === 'splash' || (screen === 'start' && needsQuestion())) tg.BackButton.hide();
    else tg.BackButton.show();
  }

  function connectTelegram() {
    if (tg || !window.Telegram || !window.Telegram.WebApp) return;
    tg = window.Telegram.WebApp;
    tg.ready();
    tg.expand();
    if (!insideTelegram()) return;
    tg.onEvent('themeChanged', applyTheme);
    if (supports('6.1')) tg.BackButton.onClick(goBack);
    applyTheme();
    updateBackButton();
  }

  // Ждёт скрипт Telegram, но не дольше SDK_TIMEOUT: без него приложение работает как обычный сайт.
  function waitForSdk() {
    const script = document.getElementById('tg-sdk');
    return new Promise((resolve) => {
      if (window.Telegram || script.dataset.failed) {
        resolve();
        return;
      }
      script.addEventListener('load', resolve);
      script.addEventListener('error', resolve);
      setTimeout(resolve, SDK_TIMEOUT);
    });
  }

  /* ---------- Хранилище: localStorage сразу, CloudStorage следом ---------- */

  // У каждого аккаунта Telegram на одном телефоне своя локальная копия.
  function localKey() {
    const user = insideTelegram() && tg.initDataUnsafe && tg.initDataUnsafe.user;
    return user ? `${STORAGE_KEY}_${user.id}` : STORAGE_KEY;
  }

  function loadLocal() {
    try {
      return parseProgress(localStorage.getItem(localKey()));
    } catch (error) {
      return null; // хранилище закрыто настройками браузера
    }
  }

  function saveLocal() {
    try {
      localStorage.setItem(localKey(), JSON.stringify(progress));
    } catch (error) {
      // Хранилище закрыто: прогресс останется в памяти до закрытия вкладки.
    }
  }

  function cloudRead() {
    return new Promise((resolve, reject) => {
      tg.CloudStorage.getItem(STORAGE_KEY, (error, value) => {
        if (error) reject(error);
        else resolve(parseProgress(value));
      });
    });
  }

  function cloudWrite() {
    const value = JSON.stringify(progress);
    if (value.length > CLOUD_VALUE_LIMIT) return;
    tg.CloudStorage.setItem(STORAGE_KEY, value, () => {});
  }

  // Очки только растут, поэтому новее та копия, где их больше. При равных очках: где чаще отвечали на вопрос.
  const isNewer = (one, two) => (one.xp === two.xp ? one.asked > two.asked : one.xp > two.xp);

  // Сначала читаем облако и лишь потом пишем: так сбой чтения не затрёт чужой прогресс.
  function syncCloud() {
    if (!supports('6.9')) return Promise.resolve();
    return cloudRead().then((remote) => {
      const cloud = remote || emptyProgress();
      if (isNewer(cloud, progress)) {
        progress = cloud;
        saveLocal();
        refreshTab();
      } else if (isNewer(progress, cloud)) {
        cloudWrite();
      }
    }).catch(() => {}); // облако недоступно: остаётся локальная копия, повторим при следующем сохранении
  }

  function save() {
    saveLocal();
    syncCloud();
  }

  /* ---------- Озвучка ---------- */

  const speech = (() => {
    const synth = window.speechSynthesis;
    const supported = Boolean(synth && window.SpeechSynthesisUtterance);
    const START_TIMEOUT = 4000;
    let voice = null;
    let broken = false;
    let utterance = null; // ссылка нужна, чтобы браузер не удалил фразу до конца звучания
    let timer = 0;

    function pickVoice() {
      const voices = synth.getVoices();
      const lang = (item) => item.lang.replace('_', '-').toLowerCase();
      const british = voices.filter((item) => lang(item) === 'en-gb');
      voice = british.find((item) => item.localService) || british[0] ||
        voices.find((item) => lang(item).startsWith('en')) || null;
    }

    if (supported) {
      pickVoice();
      if (synth.addEventListener) synth.addEventListener('voiceschanged', pickVoice);
      else synth.onvoiceschanged = pickVoice;
    }

    function available() {
      if (!supported || broken) return false;
      if (!voice) pickVoice();
      return Boolean(voice);
    }

    function stop() {
      clearTimeout(timer);
      if (supported && (synth.speaking || synth.pending)) synth.cancel();
    }

    // slow: медленная речь. onFail вызывается, если звук так и не пошёл.
    function speak(text, { slow = false, onFail = null } = {}) {
      if (!available()) return;
      stop();
      const phrase = new SpeechSynthesisUtterance(text);
      utterance = phrase;
      phrase.lang = 'en-GB';
      phrase.voice = voice;
      phrase.rate = slow ? 0.55 : 0.9;
      const fail = () => {
        clearTimeout(timer);
        if (utterance !== phrase || !onFail) return;
        broken = true;
        onFail();
      };
      phrase.onstart = () => clearTimeout(timer);
      phrase.onerror = (event) => {
        if (event.error !== 'canceled' && event.error !== 'interrupted') fail();
      };
      if (onFail) timer = setTimeout(fail, START_TIMEOUT);
      synth.speak(phrase);
    }

    return { available, speak, stop };
  })();

  // Две кнопки: обычная и медленная речь.
  const audioButtons = (text) => (speech.available() ? `
    <span class="audio">
      <button type="button" class="speak" data-action="speak" data-text="${esc(text)}" aria-label="Прослушать">${icon('speaker')}</button>
      <button type="button" class="speak is-slow" data-action="speak" data-slow="1" data-text="${esc(text)}" aria-label="Прослушать медленно">${icon('snail')}</button>
    </span>` : '');

  // Слово с переводом. Если озвучка есть, по нажатию звучит.
  function wordItem([en, ru]) {
    const label = `<b lang="en">${esc(en)}</b><span>${esc(ru)}</span>`;
    return speech.available()
      ? `<li><button type="button" class="word" data-action="speak" data-text="${esc(en)}">${icon('speaker')}${label}</button></li>`
      : `<li><span class="word">${label}</span></li>`;
  }
  const wordList = (words) => `<ul class="words">${words.map(wordItem).join('')}</ul>`;

  /* ---------- Проверка ответов ---------- */

  // Ключи без апострофов: их набирают по-разному (', ’) или пропускают.
  const CONTRACTIONS = new Map(Object.entries({
    im: 'i am', ive: 'i have', id: 'i would', ill: 'i will',
    youre: 'you are', youve: 'you have', youd: 'you would', youll: 'you will',
    hes: 'he is', shes: 'she is', its: 'it is', itll: 'it will',
    were: 'we are', weve: 'we have', well: 'we will',
    theyre: 'they are', theyve: 'they have', theyll: 'they will',
    thats: 'that is', theres: 'there is', heres: 'here is', names: 'name is',
    whats: 'what is', wheres: 'where is', whos: 'who is', whens: 'when is', hows: 'how is',
    lets: 'let us', cant: 'can not', cannot: 'can not', wont: 'will not', shant: 'shall not',
    dont: 'do not', doesnt: 'does not', didnt: 'did not',
    isnt: 'is not', arent: 'are not', wasnt: 'was not', werent: 'were not',
    havent: 'have not', hasnt: 'has not', hadnt: 'had not',
    couldnt: 'could not', wouldnt: 'would not', shouldnt: 'should not', mustnt: 'must not'
  }));

  // Обе стороны сравнения проходят через эту функцию, поэтому I'm, Im и I am становятся одинаковыми.
  function normalize(text) {
    return text
      .toLowerCase()
      .replace(/['’‘`´ʼ]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(' ')
      .map((word) => CONTRACTIONS.get(word) || word)
      .join(' ');
  }

  // "{Can|Could} I pay?" → ["Can I pay?", "Could I pay?"]
  function expandVariants(pattern) {
    const group = /\{([^{}]*)\}/.exec(pattern);
    if (!group) return [pattern];
    const before = pattern.slice(0, group.index);
    const after = pattern.slice(group.index + group[0].length);
    return group[1].split('|').reduce(
      (all, option) => all.concat(expandVariants(before + option + after)), []);
  }

  const correctText = (task) => {
    if (task.type === 'listen') return task.text;
    return task.answers ? task.answers[0] : task.answer;
  };

  function isCorrect(task, answer) {
    if (!task.answers) return answer === correctText(task);
    const typed = normalize(answer);
    return task.answers.some((pattern) =>
      expandVariants(pattern).some((variant) => normalize(variant) === typed));
  }

  // Слова для сборки: без знаков препинания, первое слово со строчной буквы, чтобы не подсказывать.
  function buildTiles(task) {
    const words = task.answers[0].replace(/[.,!?]/g, '').split(' ');
    if (!/^I('|$)/.test(words[0])) words[0] = words[0].toLowerCase();
    return shuffle(words.concat(task.extra));
  }

  /* ---------- Персонаж: чайник Буль ---------- */

  let potCount = 0;

  // mood: idle | happy | sad. fill: сколько чая внутри, от 0 до 1. tag: текст на ярлычке.
  function teapot(mood, fill, tag) {
    const id = `pot-body-${++potCount}`;
    const body = 'M86 92C50 100 40 130 43 158C46 188 68 207 98 208L148 208C178 207 200 188 203 158C206 130 196 100 160 92Z';
    return `
      <svg class="pot" data-mood="${mood}" style="--fill:${fill}" viewBox="0 0 250 232" role="img" aria-label="Чайник Буль">
        <defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>
        <g class="pot-steam">
          <path d="M20 68c-8-8 6-14-2-24"/><path d="M32 60c-8-10 8-18 0-30"/><path d="M44 66c-6-8 6-12 0-20"/>
        </g>
        <path class="pot-line" d="M194 122C238 108 246 172 196 178" stroke-width="20"/>
        <path class="pot-handle" d="M194 122C238 108 246 172 196 178"/>
        <path class="pot-part" d="M56 172C28 164 28 134 24 112C22 100 18 94 9 90L38 78C48 88 50 102 54 114C58 122 62 124 70 126Z"/>
        <ellipse class="pot-part" cx="94" cy="212" rx="15" ry="9"/><ellipse class="pot-part" cx="152" cy="212" rx="15" ry="9"/>
        <path class="pot-glass" d="${body}"/>
        <g clip-path="url(#${id})">
          <g class="pot-tea">
            <path class="pot-wave" d="M-40 6q20-10 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V140H-40Z"/>
          </g>
          <path class="pot-shine" d="M60 176C52 150 56 124 74 112"/>
        </g>
        <path class="pot-outline" d="${body}"/>
        <g class="pot-lid">
          <circle class="pot-part" cx="123" cy="56" r="9"/>
          <path class="pot-part" d="M80 94C82 74 102 64 123 64C144 64 164 74 166 94Z"/>
          <path class="pot-pattern" d="M96 86q6-8 12 0q6-8 12 0q6-8 12 0q6-8 12 0"/>
        </g>
        <g class="pot-face">
          <g class="pot-brows"><path d="M70 122L88 114"/><path d="M152 122L134 114"/></g>
          <g class="pot-eyes">
            <circle class="pot-eye" cx="84" cy="142" r="15"/><circle class="pot-eye" cx="138" cy="142" r="15"/>
            <circle class="pot-pupil" cx="81" cy="143" r="8"/><circle class="pot-pupil" cx="135" cy="143" r="8"/>
            <circle class="pot-glint" cx="78" cy="139" r="3"/><circle class="pot-glint" cx="132" cy="139" r="3"/>
          </g>
          <g class="pot-eyes-happy"><path d="M70 146q14-20 28 0"/><path d="M124 146q14-20 28 0"/></g>
          <path class="pot-mouth-idle" d="M100 168q11 9 22 0"/>
          <path class="pot-mouth-happy" d="M94 164h34q-2 22-17 22t-17-22z"/>
          <path class="pot-mouth-sad" d="M98 178q13-14 26 0"/>
          <path class="pot-tear" d="M146 160q9 13 0 17q-9-4 0-17z"/>
        </g>
        ${tag ? `
        <g class="pot-tag">
          <path class="pot-string" d="M160 90C176 98 182 110 181 124"/>
          <path class="pot-part" d="M166 132L174 122H190L198 132V164H166Z"/>
          <text x="182" y="154" text-anchor="middle">${esc(tag)}</text>
        </g>` : ''}
      </svg>`;
  }

  function setPot(mood, fill) {
    const pot = app.querySelector('.pot');
    pot.dataset.mood = mood;
    pot.style.setProperty('--fill', fill);
  }

  /* ---------- Экраны ---------- */

  let screen = 'splash';

  const TABS = {
    home: { title: 'Уроки', icon: 'tag', render: () => renderHome() },
    words: { title: 'Слова', icon: 'words', render: () => renderWords() },
    rules: { title: 'Правила', icon: 'book', render: () => renderRules() },
    progress: { title: 'Прогресс', icon: 'chart', render: () => renderProgress() }
  };

  function tabBar() {
    const buttons = Object.entries(TABS).map(([name, tab]) => `
      <button type="button" class="tab" data-action="tab" data-tab="${name}"${name === screen ? ' aria-current="page"' : ''}>
        ${icon(tab.icon)}<span>${tab.title}</span>
      </button>`);
    return `<nav class="tabs" aria-label="Разделы">${buttons.join('')}</nav>`;
  }

  function show(name, html) {
    screen = name;
    app.className = `screen-${name}`;
    app.innerHTML = html + (TABS[name] ? tabBar() : '');
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
    paintChrome();
    updateBackButton();
  }

  // Перерисовывает открытый раздел, когда прогресс изменился не из-за нажатия.
  function refreshTab() {
    // Пока новичок читал вопрос, пришёл прогресс с другого устройства: спрашивать уже не нужно.
    if (screen === 'start' && firstQuestion && !needsQuestion()) renderHome();
    if (!TABS[screen]) return;
    const top = window.scrollY;
    TABS[screen].render();
    window.scrollTo(0, top);
  }

  function topBar(title) {
    const streak = streakNow();
    const level = levelFor(progress.xp);
    return `
      <header class="topbar">
        <h1>${title}</h1>
        <ul class="chips">
          <li aria-label="Уровень ${level}">Ур. ${level}</li>
          <li aria-label="Серия: ${count(streak, DAYS)}">${icon('flame')}${streak}</li>
          <li aria-label="Всего ${count(progress.xp, POINTS)}">${icon('star')}${progress.xp}</li>
        </ul>
      </header>`;
  }

  function bar(ratio, label) {
    const percent = Math.round(ratio * 100);
    return `<div class="bar" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>`;
  }

  const wordChips = (words) => `<ul class="learned">${words.map(([en, ru]) =>
    `<li><b lang="en">${esc(en)}</b> — ${esc(ru)}</li>`).join('')}</ul>`;

  // Английский пример с переводом и озвучкой.
  const example = ({ example: en, ru }) => `
    <div class="example">
      <p><b lang="en">${esc(en)}</b><span>${esc(ru)}</span></p>
      ${audioButtons(en)}
    </div>`;

  /* ---------- Вопрос о знании английского ---------- */

  let firstQuestion = false; // true: первый запуск, false: ответ меняют в разделе «Прогресс»

  function renderStart() {
    firstQuestion = needsQuestion();
    const close = firstQuestion || supports('6.1') ? ''
      : `<header class="lesson-bar"><button type="button" class="close" data-action="back" aria-label="Вернуться без изменений">${icon('close')}</button></header>`;
    const text = firstQuestion
      ? 'Привет! Я чайник Буль. Подберу, с какого урока начать. Уроки до него тоже будут открыты.'
      : 'Подберу урок заново. Очки, серия и пройденные уроки останутся.';
    show('start', `
      ${close}
      <section class="task">
        <div class="prompt">${teapot('idle', 0.5)}<p>${text}</p></div>
        <h1>Как хорошо вы знаете английский?</h1>
        <div class="options">${ENGLISH.map(({ name, about }, index) => `
          <button type="button" class="option" data-action="english" data-value="${index}" aria-pressed="${!firstQuestion && progress.asked > 0 && index === progress.english}">
            ${name}<small>${about}</small>
          </button>`).join('')}
        </div>
      </section>
      <footer class="dock"><button type="button" class="btn btn-main" data-action="save-english" ${firstQuestion || !progress.asked ? 'disabled' : ''}>Продолжить</button></footer>`);
  }

  function saveEnglish() {
    chooseEnglish(Number(app.querySelector('.option[aria-pressed="true"]').dataset.value));
    if (firstQuestion) renderHome();
    else renderProgress();
  }

  function levelBlock() {
    const { level, left, ratio } = levelProgress(progress.xp);
    return `
      <div class="level">
        <p class="label">Уровень ${level}</p>
        <p class="level-name">${levelName(level)}</p>
        ${bar(ratio, 'Прогресс уровня')}
        <p class="level-left"><span>Всего ${count(progress.xp, POINTS)}</span><span>Ещё ${count(left, POINTS)} до уровня ${level + 1}</span></p>
      </div>`;
  }

  function reminderText(streak) {
    if (doneToday()) return 'Сегодняшний урок пройден. Приходите завтра, чтобы продолжить серию.';
    if (streak > 0) return 'Сегодня урока ещё не было. Пройдите один, чтобы серия не прервалась.';
    return 'Сегодня урока ещё не было. Пройдите один, и серия начнётся.';
  }

  function weekBlock() {
    const now = today();
    const cells = currentWeek().map((day) => {
      const done = progress.days.includes(day.key);
      const isToday = day.key === now;
      const status = `${day.full}${isToday ? ', сегодня' : ''}: ${done ? 'урок пройден' : 'урока не было'}`;
      return `
        <li class="day${done ? ' is-done' : ''}${isToday ? ' is-today' : ''}" aria-label="${status}">
          <svg viewBox="0 0 44 66" aria-hidden="true">
            <path class="day-string" d="M0 2H44M22 2V24"/>
            <path class="day-tag" d="M8 30L15 20H29L36 30V62H8Z"/>
            ${done ? '<path class="day-check" d="M15 43l5 5l9-10"/>' : ''}
          </svg>
          <span aria-hidden="true">${day.short}</span>
        </li>`;
    });
    return `<ul class="week" aria-label="Календарь недели">${cells.join('')}</ul>`;
  }

  // Карта уроков: ярлычки на одной нитке. Сдвиги вправо повторяются по кругу.
  const MAP_SHIFTS = [0, 32, 64, 32];
  const mapShift = (index) => MAP_SHIFTS[index % MAP_SHIFTS.length];

  function mapStop(lesson, index) {
    const passed = isPassed(index);
    const skipped = index < progress.passed && !passed;
    const open = index <= progress.passed;
    const state = passed ? 'пройден' : skipped ? 'пропущен, можно пройти' : open ? 'открыт' : 'закрыт';
    const mark = passed ? 'check' : open ? 'arrow' : 'lock';
    const from = mapShift(index) + 32; // середина ярлычка шириной 64
    const to = mapShift(index + 1) + 32;
    const thread = index < LESSONS.length - 1 ? `
        <svg class="map-thread${passed ? ' is-passed' : ''}" viewBox="0 0 128 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M${from} 0C${from} 50 ${to} 50 ${to} 100"/>
        </svg>` : '';
    return `
      <li>${thread}
        <button type="button" class="lesson-row is-${passed ? 'passed' : skipped ? 'skipped' : open ? 'open' : 'locked'}" style="--shift:${mapShift(index)}px"
          data-action="start" data-index="${index}" ${open ? '' : 'disabled'}
          aria-label="Урок ${index + 1}. ${esc(lesson.title)}, ${state}">
          <svg class="map-tag" viewBox="0 0 64 80" aria-hidden="true">
            <path d="M8 28L21 8H43L56 28V76H8Z"/>
            <circle cx="32" cy="18" r="3"/>
            <text x="32" y="50" text-anchor="middle">${index + 1}</text>
            <use href="#i-${mark}" x="23" y="54" width="18" height="18"></use>
          </svg>
          <span class="lesson-text"><b>${esc(lesson.title)}</b><small>${esc(lesson.goal)}</small></span>
        </button>
      </li>`;
  }

  // Крупная карточка со следующим уроком.
  function nextLessonCard() {
    const index = nextLesson();
    if (index === undefined) {
      return `
        <section class="card next">
          <h2>Курс пройден</h2>
          <p class="hero-note">Все 10 уроков пройдены. Повторяйте любой: очки и серия продолжают расти.</p>
        </section>`;
    }
    const item = LESSONS[index];
    return `
      <section class="card next">
        <p class="label">${index < progress.passed ? 'Пропущенный урок' : 'Урок'} ${index + 1} из ${LESSONS.length}</p>
        <h2>${esc(item.title)}</h2>
        <p>${esc(item.goal)}</p>
        ${example(item.rule)}
        <button type="button" class="btn btn-accent" data-action="start" data-index="${index}">Начать урок ${index + 1}</button>
      </section>`;
  }

  function renderHome() {
    const { level, ratio } = levelProgress(progress.xp);
    show('home', `
      ${topBar('Заварка')}
      <section class="hero">
        <p class="reminder${doneToday() ? ' is-done' : ''}">${reminderText(streakNow())}</p>
        <div class="scene">
          <svg class="scene-cup" viewBox="0 0 96 84" aria-hidden="true">
            <path class="scene-steam" d="M34 22c-6-6 5-10-1-18M50 22c-6-6 5-10-1-18"/>
            <ellipse class="scene-plate" cx="44" cy="74" rx="40" ry="8"/>
            <path class="scene-ear" d="M70 40c18-4 18 20-4 20"/>
            <path class="scene-china" d="M14 32H72V44C72 62 60 72 43 72C26 72 14 62 14 44Z"/>
            <ellipse class="scene-tea" cx="43" cy="33" rx="25" ry="5"/>
          </svg>
          ${teapot('idle', ratio, String(level))}
        </div>
      </section>
      ${nextLessonCard()}
      <section class="card">
        <div class="card-head"><h2>Карта уроков</h2><p class="pill">${passedCount()} из ${LESSONS.length}</p></div>
        <ol class="map">${LESSONS.map(mapStop).join('')}</ol>
      </section>`);
  }

  function renderWords() {
    const open = LESSONS.slice(0, progress.passed + 1);
    const groups = open.map((item, index) => `
      <section class="card">
        <div class="card-head">
          <div><p class="label">Урок ${index + 1}</p><h2>${esc(item.title)}</h2></div>
          <button type="button" class="btn btn-quiet btn-small" data-action="cards" data-index="${index}" aria-label="Карточки урока ${index + 1}">Карточки</button>
        </div>
        ${wordList(item.words)}
      </section>`);
    show('words', `
      ${topBar('Слова')}
      <section class="card">
        <h2>Карточки</h2>
        <p>Вспомните перевод и переверните карточку. Слова, которые не вспомнились, вернутся в конце.</p>
        <button type="button" class="btn btn-accent" data-action="cards">${open.length > 1 ? 'Слова из разных уроков' : 'Слова первого урока'}</button>
      </section>
      ${speech.available() ? '<p class="note">Нажмите на слово, чтобы его услышать.</p>' : ''}
      ${groups.reverse().join('')}
      ${open.length < LESSONS.length ? '<p class="note">Слова следующих уроков появятся здесь, когда вы до них дойдёте.</p>' : ''}`);
  }

  /* ---------- Карточки со словами ---------- */

  let deck = null;

  // index: номер урока. Без него берём случайные слова из всех открытых уроков.
  function startCards(index) {
    const all = LESSONS.slice(0, progress.passed + 1).flatMap((item) => item.words);
    const words = index === undefined ? shuffle(all).slice(0, MIXED_DECK) : shuffle(LESSONS[index].words);
    deck = { index, queue: words, total: words.length, missed: [] };
    renderCard();
  }

  function renderCard() {
    const [en, ru] = deck.queue[0];
    const left = deck.queue.length;
    show('cards', `
      <header class="lesson-bar">
        ${supports('6.1') ? '' : `<button type="button" class="close" data-action="back" aria-label="Закрыть карточки">${icon('close')}</button>`}
        ${bar((deck.total - left) / deck.total, 'Пройдено карточек')}
        <p class="pill" aria-label="Осталось карточек: ${left}">${left}</p>
      </header>
      <section class="task">
        <button type="button" class="flip" data-action="flip">
          <span class="flip-inner">
            <span class="face"><b lang="en">${esc(en)}</b><small>Нажмите, чтобы перевернуть</small></span>
            <span class="face face-back" aria-hidden="true"><b>${esc(ru)}</b><small lang="en">${esc(en)}</small></span>
          </span>
        </button>
        ${audioButtons(en)}
      </section>
      <footer class="dock"><button type="button" class="btn btn-main" data-action="flip">Показать перевод</button></footer>`);
    speech.speak(en);
  }

  function flipCard() {
    const flipped = app.querySelector('.flip').classList.toggle('is-flipped');
    const [front, back] = app.querySelectorAll('.face');
    front.setAttribute('aria-hidden', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
    haptic('tap');
    const dock = app.querySelector('.dock');
    if (dock.querySelector('[data-action="known"]')) return; // перевод уже видели, оценка доступна
    dock.innerHTML = `
      <div class="pair">
        <button type="button" class="btn btn-quiet" data-action="missed">Не помню</button>
        <button type="button" class="btn btn-main" data-action="known">Помню</button>
      </div>`;
    dock.querySelector('[data-action="known"]').focus({ preventScroll: true });
  }

  function rateCard(known) {
    const word = deck.queue.shift();
    if (!known) {
      deck.queue.push(word);
      if (!deck.missed.includes(word)) deck.missed.push(word);
    }
    speech.stop();
    if (deck.queue.length) renderCard();
    else renderCardsDone();
  }

  function renderCardsDone() {
    const { total, missed } = deck;
    haptic('success');
    show('cards-done', `
      <section class="task">
        ${teapot('happy', 1)}
        <h1>Карточки пройдены</h1>
        <p class="fail-text">С первого раза: ${total - missed.length} из ${total}.</p>
        ${missed.length ? `<div class="card"><h2>Стоит повторить</h2>${wordChips(missed)}</div>` : ''}
      </section>
      <footer class="dock">
        <button type="button" class="btn btn-main" data-action="back">К словам</button>
        <button type="button" class="btn btn-quiet" data-action="cards-again">Пройти ещё раз</button>
      </footer>`);
  }

  function closeCards() {
    speech.stop();
    deck = null;
    renderWords();
  }

  const ruleBody = (rule) => `
    <h2>${esc(rule.title)}</h2>
    <p>${esc(rule.text)}</p>
    ${example(rule)}`;

  function renderRules() {
    show('rules', `
      ${topBar('Правила')}
      ${LESSONS.map((item, index) => `
        <section class="card">
          <p class="label">Урок ${index + 1}. ${esc(item.title)}</p>
          ${ruleBody(item.rule)}
        </section>`).join('')}`);
  }

  function renderProgress() {
    const streak = streakNow();
    show('progress', `
      ${topBar('Прогресс')}
      <section class="card">${levelBlock()}</section>
      <section class="card">
        <div class="streak">
          <span class="streak-number">${streak}</span>
          <p><b>${plural(streak, DAYS)} подряд</b><span>Рекорд: ${count(progress.best, DAYS)}</span></p>
        </div>
        ${weekBlock()}
      </section>
      <section class="card">
        <div class="card-head"><h2>Уроки</h2><p class="pill">${passedCount()} из ${LESSONS.length}</p></div>
        ${bar(passedCount() / LESSONS.length, 'Пройдено уроков')}
      </section>
      <section class="card english">
        <p><span class="label">Знание английского</span><b>${progress.asked ? ENGLISH[progress.english].name : 'Не указано'}</b></p>
        <button type="button" class="btn btn-quiet btn-small" data-action="ask-english">${progress.asked ? 'Изменить' : 'Указать'}</button>
      </section>`);
  }

  /* ---------- Урок ---------- */

  let lesson = null;

  // Перед заданиями показываем слова и правило. После потери всех жизней сразу начинаем с заданий.
  function startLesson(index, withIntro) {
    if (index > progress.passed) return;
    const queue = LESSONS[index].tasks.map((task) => ({ task, repeat: false }));
    lesson = {
      index, queue, total: queue.length, step: 0, done: 0, lives: LIVES, errors: 0,
      noAudio: false, task: null, repeat: false, answer: null, tiles: [], picked: [], checked: false
    };
    if (withIntro) renderIntro();
    else nextTask();
  }

  // Озвучки нет: убираем аудирование из урока без штрафа.
  function dropListening() {
    const rest = lesson.queue.filter(({ task }) => task.type !== 'listen');
    if (rest.length === lesson.queue.length) return;
    lesson.total -= lesson.queue.length - rest.length;
    lesson.queue = rest;
    lesson.noAudio = true;
  }

  function nextTask() {
    speech.stop();
    if (!speech.available()) dropListening();
    if (!lesson.queue.length) {
      finishLesson();
      return;
    }
    const { task, repeat } = lesson.queue.shift();
    Object.assign(lesson, { task, repeat, answer: null, picked: [], checked: false });
    if (!repeat) lesson.step++;
    lesson.tiles = task.type === 'build' ? buildTiles(task) : [];
    renderTask();
    if (task.type === 'listen') speech.speak(task.text);
  }

  const livesHtml = () => {
    const cups = Array.from({ length: LIVES }, (_, i) =>
      `<svg class="cup${i < lesson.lives ? '' : ' is-empty'}" aria-hidden="true"><use href="#i-cup"></use></svg>`);
    return `<div class="lives" role="img" aria-label="Жизни: ${lesson.lives} из ${LIVES}">${cups.join('')}</div>`;
  };

  // Верхняя строка урока. В Telegram назад ведёт BackButton, в браузере нужна своя кнопка.
  function lessonBar(ratio) {
    const close = supports('6.1') ? ''
      : `<button type="button" class="close" data-action="back" aria-label="Выйти из урока">${icon('close')}</button>`;
    return `<header class="lesson-bar">${close}${bar(ratio, 'Прогресс урока')}${livesHtml()}</header>`;
  }

  function renderIntro() {
    const item = LESSONS[lesson.index];
    show('lesson', `
      ${lessonBar(0)}
      <section class="task">
        <p class="step">Урок ${lesson.index + 1}. ${esc(item.title)}</p>
        <h1>Слова урока</h1>
        ${wordList(item.words)}
        <div class="card">${ruleBody(item.rule)}</div>
      </section>
      <footer class="dock"><button type="button" class="btn btn-main" data-action="begin">К заданиям</button></footer>`);
  }

  function phrase(text, extraClass) {
    return `<div class="phrase ${extraClass || ''}"><p lang="${langOf(text)}">${esc(text)}</p>${isRussian(text) ? '' : audioButtons(text)}</div>`;
  }

  // Подсказка к сборке фразы: слова урока, которые есть в ответе.
  function wordHints(task) {
    const answer = ` ${normalize(task.answers[0])} `;
    const words = LESSONS[lesson.index].words.filter(([en]) => answer.includes(` ${normalize(en)} `));
    if (!words.length) return '';
    return `
      <details class="hint">
        <summary>Подсказка по словам</summary>
        <ul>${words.map(([en, ru]) => `<li><b lang="en">${esc(en)}</b> — ${esc(ru)}</li>`).join('')}</ul>
      </details>`;
  }

  function optionsHtml(options) {
    return `<div class="options">${shuffle(options).map((text) =>
      `<button type="button" class="option" data-action="pick" data-value="${esc(text)}" aria-pressed="false" lang="${langOf(text)}">${esc(text)}</button>`).join('')}</div>`;
  }

  // Для каждого типа задания: что стоит рядом с персонажем и чем отвечать.
  const TASK_VIEWS = {
    choice: (task) => [phrase(task.text), optionsHtml([task.answer, ...task.wrong])],
    listen: (task) => [
      `<div class="prompt-listen"><button type="button" class="listen" data-action="listen">${icon('speaker')}<span>Слушать</span></button>
       <button type="button" class="listen listen-slow" data-action="listen-slow">${icon('snail')}<span>Медленно</span></button></div>`,
      optionsHtml([task.text, ...task.wrong])
    ],
    build: (task) => [
      phrase(task.ru),
      `${wordHints(task)}<div class="answer-line" aria-label="Ваша фраза" data-empty="Нажимайте на слова по порядку"></div><div class="tiles" aria-label="Слова"></div>`
    ],
    input: (task) => [
      phrase(task.ru),
      `<form class="input-form" data-form="input">
        <input type="text" class="input" lang="en" maxlength="120" aria-label="Ваш перевод" placeholder="Ваш перевод"
          autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
        <p class="input-hint" role="status"></p>
      </form>`
    ],
    reply: (task) => [
      `<p class="scene-text">${esc(task.scene)}</p>${phrase(task.line, 'bubble')}`,
      optionsHtml([task.answer, ...task.wrong])
    ]
  };

  function renderTask() {
    const { task, repeat } = lesson;
    const [prompt, controls] = TASK_VIEWS[task.type](task);
    const ratio = lesson.done / lesson.total;
    show('lesson', `
      ${lessonBar(ratio)}
      <section class="task">
        ${repeat
    ? '<p class="step repeat">Повторяем задание с ошибкой</p>'
    : `<p class="step">Урок ${lesson.index + 1}, задание ${lesson.step} из ${lesson.total}</p>`}
        <h1>${INSTRUCTIONS[task.type]}</h1>
        <div class="prompt">${teapot('idle', ratio)}<div class="prompt-text">${prompt}</div></div>
        <div class="controls">${controls}</div>
      </section>
      <footer class="dock" aria-live="polite">
        <button type="button" class="btn btn-main" data-action="check" disabled>Проверить</button>
      </footer>`);
    if (task.type === 'build') renderTiles();
    if (task.type === 'input' && window.matchMedia('(pointer: fine)').matches) app.querySelector('.input').focus();
  }

  function setAnswer(value) {
    lesson.answer = value;
    app.querySelector('[data-action="check"]').disabled = !value;
  }

  function selectOption(button) {
    app.querySelectorAll('.option').forEach((option) => {
      option.setAttribute('aria-pressed', String(option === button));
    });
    haptic('tap');
  }

  function pickOption(button) {
    selectOption(button);
    setAnswer(button.dataset.value);
  }

  function renderTiles() {
    const tile = (index, action) =>
      `<button type="button" class="tile" lang="en" data-action="${action}" data-tile="${index}">${esc(lesson.tiles[index])}</button>`;
    app.querySelector('.answer-line').innerHTML = lesson.picked.map((index) => tile(index, 'untile')).join('');
    app.querySelector('.tiles').innerHTML = lesson.tiles.map((word, index) => (lesson.picked.includes(index)
      ? `<span class="tile is-used" aria-hidden="true">${esc(word)}</span>`
      : tile(index, 'tile'))).join('');
    setAnswer(lesson.picked.map((index) => lesson.tiles[index]).join(' '));
  }

  function moveTile(index, add) {
    if (add) lesson.picked.push(index);
    else lesson.picked = lesson.picked.filter((item) => item !== index);
    haptic('tap');
    renderTiles();
    const next = app.querySelector(`[data-tile="${index}"]`);
    if (next) next.focus({ preventScroll: true });
  }

  // Нажали «Прослушать» или «Медленно», а звука нет: убираем аудирование из урока без штрафа.
  function playTask(slow) {
    const { task } = lesson;
    const onFail = () => {
      if (!lesson || lesson.task !== task || lesson.checked) return;
      lesson.queue.unshift({ task, repeat: lesson.repeat });
      if (!lesson.repeat) lesson.step--;
      nextTask();
    };
    speech.speak(task.text, { slow, onFail });
  }

  function checkAnswer() {
    if (!lesson || lesson.checked || !lesson.answer) return;
    const { task } = lesson;
    if (task.type === 'input' && isRussian(lesson.answer)) {
      app.querySelector('.input-hint').textContent = 'Нужен ответ на английском. Переключите раскладку, жизнь не потрачена.';
      return;
    }
    lesson.checked = true;
    speech.stop();
    const right = isCorrect(task, lesson.answer);
    if (right) {
      lesson.done++;
    } else {
      lesson.lives--;
      lesson.errors++;
      lesson.queue.push({ task, repeat: true });
    }
    haptic(right ? 'success' : 'error');
    showFeedback(right);
  }

  function showFeedback(right) {
    const { task } = lesson;
    const answer = correctText(task);
    const ratio = lesson.done / lesson.total;

    app.querySelectorAll('.task button, .task input').forEach((control) => {
      if (control.classList.contains('option')) {
        if (control.dataset.value === answer) control.classList.add('is-right');
        else if (control.dataset.value === lesson.answer) control.classList.add('is-wrong');
      }
      control.disabled = true;
    });
    app.querySelector('.lives').outerHTML = livesHtml();
    app.querySelector('.lesson-bar .bar').outerHTML = bar(ratio, 'Прогресс урока');
    setPot(right ? 'happy' : 'sad', ratio);

    let consequence = '';
    if (!right) {
      consequence = lesson.lives
        ? '<p class="feedback-next">Задание вернётся в конце урока.</p>'
        : '<p class="feedback-next">Это была последняя жизнь.</p>';
    }
    const dock = app.querySelector('.dock');
    dock.className = `dock ${right ? 'is-right' : 'is-wrong'}`;
    dock.innerHTML = `
      <p class="feedback-title">${right ? 'Верно!' : 'Неверно'}</p>
      <div class="feedback-answer">
        <p><span class="feedback-label">Правильный вариант:</span> <b lang="${langOf(answer)}">${esc(answer)}</b></p>
        ${isRussian(answer) ? '' : audioButtons(answer)}
      </div>
      ${task.type === 'listen' ? `<p class="feedback-ru">${esc(task.ru)}</p>` : ''}
      <p class="feedback-note">${esc(task.note)}</p>
      ${consequence}
      <button type="button" class="btn" data-action="next">Дальше</button>`;
    window.scrollTo(0, 0);
    dock.querySelector('[data-action="next"]').focus({ preventScroll: true });
  }

  function afterFeedback() {
    if (!lesson.checked) return;
    if (lesson.lives > 0) nextTask();
    else renderFail();
  }

  function finishLesson() {
    const earned = Math.max(POINTS_MIN, POINTS_FULL - POINTS_PER_ERROR * lesson.errors);
    const levelBefore = levelFor(progress.xp);
    progress.xp += earned;
    markPassed(lesson.index);
    const streakGrew = markToday();
    save();
    const level = levelFor(progress.xp);
    lesson.newLevel = level > levelBefore ? level : 0;
    haptic('success');
    renderResult(earned, streakGrew);
  }

  function starsHtml(errors) {
    const stars = errors === 0 ? 3 : errors <= 2 ? 2 : 1;
    return `<div class="stars" role="img" aria-label="Звёзды: ${stars} из 3">${[1, 2, 3].map((n) =>
      `<svg class="star${n <= stars ? '' : ' is-empty'}" aria-hidden="true"><use href="#i-star"></use></svg>`).join('')}</div>`;
  }

  function renderResult(earned, streakGrew) {
    const streak = streakNow();
    const item = LESSONS[lesson.index];
    show('result', `
      <section class="task">
        ${teapot('happy', 1)}
        <p class="step">Урок ${lesson.index + 1}. ${esc(item.title)}</p>
        <h1>Урок пройден</h1>
        ${starsHtml(lesson.errors)}
        <div class="facts">
          <p class="result-points"><b>+${earned}</b> ${plural(earned, POINTS)}</p>
          <p><b>${lesson.errors}</b> ${plural(lesson.errors, ['ошибка', 'ошибки', 'ошибок'])}</p>
          <p${streakGrew ? ' class="is-new"' : ''}><b>${streak}</b> ${plural(streak, DAYS)} подряд</p>
        </div>
        ${lesson.noAudio ? '<p class="note">На этом устройстве нет английской озвучки, поэтому аудирование пропущено без штрафа.</p>' : ''}
        <div class="card">${levelBlock()}</div>
        <div class="card">
          <h2>Слова урока</h2>
          ${wordChips(item.words)}
        </div>
      </section>
      <footer class="dock"><button type="button" class="btn btn-main" data-action="after-result">Дальше</button></footer>`);
  }

  function afterResult() {
    const level = lesson.newLevel;
    lesson = null;
    if (level) renderLevelUp(level);
    else renderHome();
  }

  function renderLevelUp(level) {
    haptic('success');
    show('levelup', `
      <section class="levelup">
        <h1>Новый уровень</h1>
        <p class="levelup-number">${level}</p>
        <p class="levelup-name">${levelName(level)}</p>
        ${teapot('happy', 1, String(level))}
        <button type="button" class="btn btn-accent" data-action="home">Продолжить</button>
      </section>`);
  }

  function renderFail() {
    show('fail', `
      <section class="task">
        ${teapot('sad', 0)}
        <h1>Жизни закончились</h1>
        <p class="fail-text">Урок начнётся с первого задания, и жизней снова будет ${LIVES}.</p>
      </section>
      <footer class="dock">
        <button type="button" class="btn btn-main" data-action="restart">Начать урок заново</button>
        <button type="button" class="btn btn-quiet" data-action="home">На главную</button>
      </footer>`);
  }

  function goHome() {
    speech.stop();
    lesson = null;
    closeDialog();
    renderHome();
  }

  /* ---------- Выход из урока ---------- */

  function openExitDialog() {
    app.inert = true;
    dialogRoot.innerHTML = `
      <div class="overlay">
        <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-text">
          <h2 id="dialog-title">Выйти из урока?</h2>
          <p id="dialog-text">Ответы этого урока не сохранятся.</p>
          <button type="button" class="btn btn-main" data-action="stay">Остаться</button>
          <button type="button" class="btn btn-quiet" data-action="home">Выйти</button>
        </div>
      </div>`;
    dialogRoot.querySelector('[data-action="stay"]').focus();
  }

  function closeDialog() {
    app.inert = false;
    dialogRoot.innerHTML = '';
  }

  function goBack() {
    if (dialogRoot.firstChild) closeDialog();
    else if (screen === 'lesson' && lesson.task) openExitDialog(); // на экране слов терять ещё нечего
    else if (screen === 'result') afterResult();
    else if (screen === 'start') renderProgress();
    else if (deck) closeCards();
    else if (screen !== 'home') goHome();
  }

  /* ---------- События ---------- */

  const ACTIONS = {
    tab: (button) => TABS[button.dataset.tab].render(),
    start: (button) => startLesson(Number(button.dataset.index), true),
    begin: nextTask,
    cards: (button) => startCards(button.dataset.index === undefined ? undefined : Number(button.dataset.index)),
    'cards-again': () => startCards(deck.index),
    flip: flipCard,
    known: () => rateCard(true),
    missed: () => rateCard(false),
    'ask-english': renderStart,
    english: (button) => {
      selectOption(button);
      app.querySelector('[data-action="save-english"]').disabled = false;
    },
    'save-english': saveEnglish,
    pick: pickOption,
    tile: (button) => {
      moveTile(Number(button.dataset.tile), true);
      speech.speak(button.textContent);
    },
    untile: (button) => moveTile(Number(button.dataset.tile), false),
    speak: (button) => speech.speak(button.dataset.text, { slow: Boolean(button.dataset.slow) }),
    listen: () => playTask(false),
    'listen-slow': () => playTask(true),
    check: checkAnswer,
    next: afterFeedback,
    'after-result': afterResult,
    restart: () => startLesson(lesson.index, false),
    back: goBack,
    stay: closeDialog,
    home: goHome
  };

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button && !button.disabled) ACTIONS[button.dataset.action](button);
  });

  app.addEventListener('input', (event) => {
    if (!event.target.classList.contains('input')) return;
    app.querySelector('.input-hint').textContent = '';
    setAnswer(event.target.value.trim());
  });

  app.addEventListener('submit', (event) => {
    event.preventDefault();
    checkAnswer();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && dialogRoot.firstChild) closeDialog();
  });

  // Вернулись в приложение: мог начаться новый день или вырасти прогресс на другом устройстве.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      speech.stop();
    } else if (TABS[screen]) {
      refreshTab();
      syncCloud();
    }
  });

  if (darkQuery.addEventListener) darkQuery.addEventListener('change', applyTheme);

  /* ---------- Запуск ---------- */

  function boot() {
    connectTelegram();
    const local = loadLocal();
    if (local && isNewer(local, progress)) progress = local;
    const timeout = new Promise((resolve) => setTimeout(resolve, CLOUD_TIMEOUT));
    return Promise.race([syncCloud(), timeout]);
  }

  applyTheme();
  waitForSdk().then(boot).then(() => {
    if (needsQuestion()) renderStart();
    else renderHome();
    // Скрипт Telegram пришёл позже: подключаем его к уже открытому приложению.
    if (!tg) {
      document.getElementById('tg-sdk').addEventListener('load', () => {
        boot().then(refreshTab);
      });
    }
  });
})();
