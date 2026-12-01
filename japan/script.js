'use strict';

/* =========================================================
   日本語 Practice — kana words + JLPT kanji
   ========================================================= */

const STORE_KEY = 'jp-practice-v2';
const HISTORY_MAX = 100;          // nothing repeats within this many items (capped by pool size)
const PEEK_DELAY = 450;           // ms of hover before the answer is shown
const ADVANCE_OK = 650;           // ms before moving on after a correct answer
const ADVANCE_SKIP = 2200;        // ms before moving on after a skip

const MODES = {
  hiragana: { label: 'Hiragana', prefix: 'h' },
  katakana: { label: 'Katakana', prefix: 'k' },
  kanji:    { label: 'Kanji',    prefix: 'j' },
};

/* ---------------- Persistent store ---------------- */

const store = loadStore();

function loadStore() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { /* ignore */ }
  s.settings = Object.assign({ mode: 'hiragana', levels: [5], answer: 'any', order: 'smart' }, s.settings);
  s.progress = s.progress || {};
  if (!MODES[s.settings.mode]) s.settings.mode = 'hiragana';
  if (!Array.isArray(s.settings.levels) || !s.settings.levels.length) s.settings.levels = [5];
  return s;
}

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* quota / private mode */ }
  }, 150);
}

function progressOf(id) { return store.progress[id]; }

function mastery(id) {
  const p = store.progress[id];
  if (!p) return 'unseen';
  if (p.s >= 3) return 'mastered';
  if (p.s === 0 && p.w > 0) return 'weak';
  return 'learning';
}

function record(id, correct) {
  const p = store.progress[id] || (store.progress[id] = { r: 0, w: 0, s: 0 });
  if (correct) { p.r++; p.s++; } else { p.w++; p.s = 0; }
  p.t = Date.now();
  save();
}

/* ---------------- Kana / romaji utilities ---------------- */

const HIRA_ROMA = {
  'あ':'a','い':'i','う':'u','え':'e','お':'o',
  'か':'ka','き':'ki','く':'ku','け':'ke','こ':'ko',
  'が':'ga','ぎ':'gi','ぐ':'gu','げ':'ge','ご':'go',
  'さ':'sa','し':'shi','す':'su','せ':'se','そ':'so',
  'ざ':'za','じ':'ji','ず':'zu','ぜ':'ze','ぞ':'zo',
  'た':'ta','ち':'chi','つ':'tsu','て':'te','と':'to',
  'だ':'da','ぢ':'ji','づ':'zu','で':'de','ど':'do',
  'な':'na','に':'ni','ぬ':'nu','ね':'ne','の':'no',
  'は':'ha','ひ':'hi','ふ':'fu','へ':'he','ほ':'ho',
  'ば':'ba','び':'bi','ぶ':'bu','べ':'be','ぼ':'bo',
  'ぱ':'pa','ぴ':'pi','ぷ':'pu','ぺ':'pe','ぽ':'po',
  'ま':'ma','み':'mi','む':'mu','め':'me','も':'mo',
  'や':'ya','ゆ':'yu','よ':'yo',
  'ら':'ra','り':'ri','る':'ru','れ':'re','ろ':'ro',
  'わ':'wa','ゐ':'i','ゑ':'e','を':'o','ん':'n','ゔ':'vu',
  'ぁ':'a','ぃ':'i','ぅ':'u','ぇ':'e','ぉ':'o','ゎ':'wa',
};
const YOON = { 'ゃ': 'a', 'ゅ': 'u', 'ょ': 'o' };
const SMALL_VOWEL = { 'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o' };

function toHiragana(s) {
  return s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
}
function toKatakana(s) {
  return s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
}
function hasKana(s) { return /[ぁ-ヿ]/.test(s); }

function kanaToRomaji(input) {
  const s = toHiragana(input);
  let out = '';
  let geminate = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const next = s[i + 1];
    if (c === 'っ') { geminate = true; continue; }
    if (c === 'ー') { const v = out.match(/[aeiou]$/); out += v ? v[0] : ''; continue; }
    let r = HIRA_ROMA[c];
    if (r === undefined) { out += c; geminate = false; continue; }
    if (next && YOON[next]) {
      // きゃ → kya, しゃ → sha, ちゃ → cha, じゃ → ja
      if (/^(shi|chi|ji)$/.test(r)) r = r.slice(0, -1) + YOON[next];
      else r = r.slice(0, -1) + 'y' + YOON[next];
      i++;
    } else if (next && SMALL_VOWEL[next] && r.length > 1) {
      // ファ → fa, ティ → ti, シェ → she
      r = r.replace(/[aeiou]$/, '') + SMALL_VOWEL[next];
      i++;
    }
    if (geminate) { out += r.startsWith('ch') ? 't' : r[0]; geminate = false; }
    out += r;
  }
  return out;
}

// Canonical romaji so that Hepburn / Kunrei / IME-style spellings compare equal.
function normRomaji(s) {
  return s.toLowerCase()
    .replace(/ā|â/g, 'aa').replace(/ī|î/g, 'ii').replace(/ū|û/g, 'uu')
    .replace(/ē|ê/g, 'ee').replace(/ō|ô/g, 'ou')
    .replace(/[^a-z]/g, '')
    .replace(/sy([auo])/g, 'sh$1').replace(/[tc]y([auo])/g, 'ch$1')
    .replace(/[zj]y([auo])/g, 'j$1').replace(/dy([auo])/g, 'j$1')
    .replace(/si/g, 'shi').replace(/ti/g, 'chi').replace(/tu/g, 'tsu')
    .replace(/(^|[^sc])hu/g, '$1fu').replace(/[zd]i/g, 'ji').replace(/du/g, 'zu')
    .replace(/cch/g, 'tch').replace(/m([bpm])/g, 'n$1').replace(/nn/g, 'n')
    .replace(/oo/g, 'ou');
}

function normMeaning(s) {
  return s.toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9' ]/g, ' ')
    .replace(/\s+/g, ' ').trim()
    .replace(/^(to|a|an|the) /, '');
}

function meaningVariants(list) {
  const out = new Set();
  for (const m of list) {
    const whole = normMeaning(m);
    if (whole) out.add(whole);
    for (const part of m.split(/[,;\/]| or /)) {
      const p = normMeaning(part);
      if (p) out.add(p);
    }
  }
  return out;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- Data ---------------- */

const data = { hiragana: null, katakana: null, kanji: null };
let wordsPromise = null;
let kanjiPromise = null;

function loadWords() {
  if (!wordsPromise) {
    wordsPromise = fetch('japan/words.json')
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(json => {
        data.hiragana = json.hiraganaWords.map(w => makeKanaItem(w, 'hiragana'));
        data.katakana = json.katakanaWords.map(w => makeKanaItem(w, 'katakana'));
      });
  }
  return wordsPromise;
}

function loadKanji() {
  if (!kanjiPromise) {
    kanjiPromise = fetch('japan/kanji.json')
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(json => { data.kanji = json.map(makeKanjiItem); });
  }
  return kanjiPromise;
}

function makeKanaItem(w, mode) {
  return {
    id: MODES[mode].prefix + ':' + w.kana,
    mode,
    jp: w.kana,
    romaji: w.romaji,
    meanings: [w.meaning],
    readKeys: new Set([normRomaji(w.romaji)]),
    meanKeys: meaningVariants([w.meaning]),
  };
}

function makeKanjiItem(k) {
  const kanaForms = new Set();
  for (const r of k.on.concat(k.kun)) {
    const clean = toHiragana(r.replace(/-/g, ''));
    if (!clean) continue;
    // た.べる → accept the full word たべる (not the bare stem)
    kanaForms.add(clean.replace('.', ''));
  }
  const readKeys = new Set([...kanaForms].map(f => normRomaji(kanaToRomaji(f))));
  return {
    id: 'j:' + k.k,
    mode: 'kanji',
    jp: k.k,
    level: k.l,
    strokes: k.s,
    on: k.on,
    kun: k.kun,
    meanings: k.m,
    kanaForms,
    readKeys,
    meanKeys: meaningVariants(k.m),
  };
}

/* ---------------- Pool & selection ---------------- */

let pool = [];
let history = [];

function buildPool() {
  const { mode, levels } = store.settings;
  const all = data[mode] || [];
  pool = mode === 'kanji' ? all.filter(k => levels.includes(k.level)) : all.slice();
  history = [];
}

function pickNext() {
  if (!pool.length) return null;
  const histSize = Math.min(HISTORY_MAX, Math.floor(pool.length * 0.6));
  const recent = new Set(history.slice(-histSize));
  let candidates = pool.filter(it => !recent.has(it.id));
  if (!candidates.length) candidates = pool.filter(it => !current || it.id !== current.id);
  if (!candidates.length) candidates = pool;

  let choice;
  if (store.settings.order === 'smart') {
    const W = { weak: 5, learning: 2.2, unseen: 1.4, mastered: 0.5 };
    let total = 0;
    const weights = candidates.map(it => (total += W[mastery(it.id)]));
    const r = Math.random() * total;
    choice = candidates[weights.findIndex(w => w > r)] || candidates[candidates.length - 1];
  } else {
    choice = candidates[Math.floor(Math.random() * candidates.length)];
  }
  history.push(choice.id);
  if (history.length > HISTORY_MAX * 2) history = history.slice(-HISTORY_MAX);
  return choice;
}

/* ---------------- Session ---------------- */

let current = null;
let turn = null;            // { start, missed, wrongTries, done }
let advanceTimer = null;
let session = newSession();

function newSession() {
  return { correct: 0, wrong: 0, streak: 0, best: 0, time: 0, timed: 0 };
}

/* ---------------- DOM ---------------- */

const $ = id => document.getElementById(id);
const el = {
  modes: document.querySelectorAll('.modes button'),
  levelGroup: $('level-group'),
  chips: document.querySelectorAll('#level-chips .chip'),
  answerBtns: document.querySelectorAll('#answer-mode button'),
  orderBtns: document.querySelectorAll('#order-mode button'),
  poolInfo: $('pool-info'),
  badge: $('item-badge'),
  mastery: $('item-mastery'),
  glyphWrap: $('glyph-wrap'),
  glyph: $('glyph'),
  reveal: $('reveal'),
  hint: $('hint'),
  form: $('answer-form'),
  input: $('answer'),
  skip: $('skip-btn'),
  next: $('next-btn'),
  feedback: $('feedback'),
  last: $('last'),
  lastBody: $('last-body'),
  stCorrect: $('st-correct'), stWrong: $('st-wrong'), stAcc: $('st-acc'),
  stStreak: $('st-streak'), stBest: $('st-best'), stTime: $('st-time'),
  progText: $('progress-text'),
  segs: document.querySelectorAll('#progress-bar .seg'),
  reset: $('reset-btn'),
  themeBtn: $('theme-btn'),
  browseBtn: $('browse-btn'),
  browser: $('browser'),
  browserTitle: $('browser-title'),
  browserSearch: $('browser-search'),
  browserGrid: $('browser-grid'),
  browserDetail: $('browser-detail'),
  browserClose: $('browser-close'),
};

/* ---------------- Rendering ---------------- */

function renderOptions() {
  const { mode, levels, answer, order } = store.settings;
  el.modes.forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
  el.levelGroup.hidden = mode !== 'kanji';
  el.chips.forEach(c => c.setAttribute('aria-pressed', String(levels.includes(+c.dataset.level))));
  el.answerBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.answer === answer)));
  el.orderBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.order === order)));
  el.answerBtns[1].textContent = mode === 'kanji' ? 'Reading' : 'Romaji';

  const placeholders = {
    any: mode === 'kanji' ? 'Reading (romaji or kana) or meaning' : 'Romaji or English meaning',
    reading: mode === 'kanji' ? 'Type an on/kun reading' : 'Type the romaji',
    meaning: 'Type the English meaning',
  };
  el.input.placeholder = placeholders[answer];

  if (mode === 'kanji') {
    const lv = [...levels].sort((a, b) => b - a).map(l => 'N' + l).join(' + ');
    el.poolInfo.textContent = data.kanji ? `${lv} · ${pool.length} kanji` : 'Loading kanji…';
  } else {
    el.poolInfo.textContent = data[mode] ? `${pool.length} words` : '';
  }
}

function renderItem() {
  el.glyphWrap.classList.remove('peek');
  el.input.classList.remove('ok', 'shake');
  if (!current) {
    el.glyph.className = 'glyph';
    el.glyph.textContent = '—';
    el.reveal.innerHTML = '';
    el.badge.textContent = '';
    el.mastery.textContent = '';
    return;
  }
  el.glyph.textContent = current.jp;
  el.glyph.className = 'glyph' + (current.mode === 'kanji' ? ' kanji' : current.jp.length > 6 ? ' long' : '');
  el.badge.textContent = current.mode === 'kanji'
    ? `JLPT N${current.level} · ${current.strokes} stroke${current.strokes === 1 ? '' : 's'}`
    : `${MODES[current.mode].label} word`;
  renderItemMastery();
  el.reveal.innerHTML = answerHTML(current);
}

function renderItemMastery() {
  const m = mastery(current.id);
  const p = progressOf(current.id);
  el.mastery.className = 'mastery ' + m;
  el.mastery.textContent = m === 'unseen' ? 'New' : `${m === 'weak' ? 'Needs work' : m[0].toUpperCase() + m.slice(1)} · ${p.r}/${p.r + p.w}`;
}

function kunHTML(r) {
  const clean = r.replace(/-/g, '');
  if (!clean.includes('.')) return esc(clean);
  const [stem, oku] = clean.split('.');
  return `${esc(stem)}<span class="muted">${esc(oku)}</span>`;
}

function answerHTML(it) {
  if (it.mode === 'kanji') {
    const on = it.on.length ? it.on.map(r => esc(toKatakana(r))).join('、') : '—';
    const kun = it.kun.length ? it.kun.map(kunHTML).join('、') : '—';
    return `
      <div class="r-meaning">${esc(it.meanings.join(', '))}</div>
      <div class="r-line"><span class="r-tag">On</span><span lang="ja">${on}</span></div>
      <div class="r-line"><span class="r-tag">Kun</span><span lang="ja">${kun}</span></div>`;
  }
  return `
    <div class="r-reading">${esc(it.romaji)}</div>
    <div class="r-meaning">${esc(it.meanings.join(', '))}</div>`;
}

function answerSummary(it) {
  if (it.mode === 'kanji') {
    const readings = [...it.on.map(toKatakana), ...it.kun.map(r => r.replace(/-/g, '').replace('.', '・'))].slice(0, 5);
    return `<span lang="ja">${esc(readings.join('、'))}</span> — ${esc(it.meanings.slice(0, 3).join(', '))}`;
  }
  return `<b>${esc(it.romaji)}</b> — ${esc(it.meanings.join(', '))}`;
}

function renderStats(bump) {
  const s = session;
  const total = s.correct + s.wrong;
  el.stCorrect.textContent = s.correct;
  el.stWrong.textContent = s.wrong;
  el.stAcc.textContent = total ? Math.round((s.correct / total) * 100) + '%' : '–';
  el.stStreak.textContent = s.streak;
  el.stBest.textContent = s.best;
  el.stTime.textContent = s.timed ? (s.time / s.timed / 1000).toFixed(1) + 's' : '–';
  if (bump) {
    const n = bump === 'good' ? el.stStreak : el.stWrong;
    n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump');
  }
}

function renderProgress() {
  const counts = { mastered: 0, learning: 0, weak: 0, unseen: 0 };
  for (const it of pool) counts[mastery(it.id)]++;
  const n = pool.length || 1;
  el.segs[0].style.width = (counts.mastered / n) * 100 + '%';
  el.segs[1].style.width = (counts.learning / n) * 100 + '%';
  el.segs[2].style.width = (counts.weak / n) * 100 + '%';
  el.progText.textContent = pool.length
    ? `${counts.mastered} / ${pool.length} mastered · ${pool.length - counts.unseen} seen`
    : '';
}

function setFeedback(kind, html) {
  el.feedback.className = 'feedback' + (kind ? ' ' + kind : '');
  el.feedback.innerHTML = html || '';
}

function showLast(it, ok) {
  el.last.hidden = false;
  const mark = ok ? '<span class="l-ok" title="Correct">✓</span>' : '<span class="l-no" title="Missed">✗</span>';
  if (it.mode === 'kanji') {
    const readings = [...it.on.map(toKatakana), ...it.kun.map(r => r.replace(/-/g, '').replace('.', '・'))];
    el.lastBody.innerHTML = `${mark}<span class="l-jp" lang="ja">${esc(it.jp)}</span>
      <span class="l-read" lang="ja">${esc(readings.join('、'))}</span>
      <span class="l-mean">${esc(it.meanings.join(', '))}</span>`;
  } else {
    el.lastBody.innerHTML = `${mark}<span class="l-jp" lang="ja">${esc(it.jp)}</span>
      <span class="l-read">${esc(it.romaji)}</span>
      <span class="l-mean">${esc(it.meanings.join(', '))}</span>`;
  }
}

/* ---------------- Flow ---------------- */

function nextItem() {
  clearTimeout(advanceTimer);
  current = pickNext();
  turn = { start: Date.now(), missed: false, wrongTries: 0, done: false };
  el.input.value = '';
  setFeedback('', '');
  if (!current) {
    renderItem();
    setFeedback('info', store.settings.mode === 'kanji' ? 'Pick at least one JLPT level.' : 'No words available.');
    return;
  }
  renderItem();
  focusInput();
}

function focusInput() {
  // avoid popping up the on-screen keyboard repeatedly on touch devices
  if (!matchMedia('(pointer: coarse)').matches || document.activeElement === el.input) el.input.focus();
}

function matches(it, raw) {
  const ans = store.settings.answer;
  const input = raw.trim();
  if (!input) return false;
  if (ans !== 'meaning') {
    if (it.mode === 'kanji' && hasKana(input)) {
      if (it.kanaForms.has(toHiragana(input).replace(/\s/g, ''))) return true;
    } else if (!hasKana(input)) {
      const key = normRomaji(input);
      if (key && it.readKeys.has(key)) return true;
    }
  }
  if (ans !== 'reading' && !hasKana(input)) {
    if (it.meanKeys.has(normMeaning(input))) return true;
  }
  return false;
}

function markMissed() {
  if (turn.missed) return;
  turn.missed = true;
  session.wrong++;
  session.streak = 0;
  record(current.id, false);
  renderStats('bad');
  renderItemMastery();
  renderProgress();
}

function accept() {
  if (!current || turn.done) return;
  turn.done = true;
  el.input.classList.add('ok');
  if (!turn.missed) {
    session.correct++;
    session.streak++;
    session.best = Math.max(session.best, session.streak);
    session.time += Date.now() - turn.start;
    session.timed++;
    record(current.id, true);
    setFeedback('good', `✓ Correct — ${answerSummary(current)}`);
    renderStats('good');
  } else {
    setFeedback('info', `Got it — this one will come back. ${answerSummary(current)}`);
  }
  showLast(current, !turn.missed);
  renderProgress();
  advanceTimer = setTimeout(nextItem, ADVANCE_OK);
}

function check() {
  if (!current) return;
  if (turn.done) { nextItem(); return; }
  const val = el.input.value;
  if (!val.trim()) {
    el.input.classList.remove('shake'); void el.input.offsetWidth; el.input.classList.add('shake');
    return;
  }
  if (matches(current, val)) { accept(); return; }

  turn.wrongTries++;
  el.input.classList.remove('shake'); void el.input.offsetWidth; el.input.classList.add('shake');
  if (turn.wrongTries === 1 && !turn.missed) {
    setFeedback('bad', `<strong>Not quite.</strong> Try again, or press <kbd>Esc</kbd> to skip.`);
  } else {
    markMissed();
    setFeedback('bad', `<strong>Answer:</strong><div class="fb-detail">${answerSummary(current)}</div>`);
  }
}

function skip() {
  if (!current) return;
  if (turn.done) { nextItem(); return; }
  turn.done = true;
  markMissed();
  showLast(current, false);
  setFeedback('bad', `<strong>Skipped.</strong><div class="fb-detail">${answerSummary(current)}</div>`);
  el.glyphWrap.classList.add('peek');
  advanceTimer = setTimeout(nextItem, ADVANCE_SKIP);
}

function peek(on) {
  if (!current) return;
  el.glyphWrap.classList.toggle('peek', on);
  if (on && !turn.done) markMissed();
}

/* ---------------- Mode / settings ---------------- */

async function setMode(mode) {
  if (!MODES[mode]) return;
  clearTimeout(advanceTimer);
  store.settings.mode = mode;
  save();
  session = newSession();
  renderStats();
  el.last.hidden = true;
  renderOptions();

  try {
    if (mode === 'kanji') {
      if (!data.kanji) { setLoading('漢字'); await loadKanji(); }
    } else if (!data[mode]) {
      setLoading('…');
      await loadWords();
    }
  } catch (err) {
    console.error(err);
    current = null;
    renderItem();
    setFeedback('bad', '<strong>Could not load the word lists.</strong> If you opened the file directly, serve the folder over HTTP instead.');
    return;
  }
  if (store.settings.mode !== mode) return; // switched again while loading
  refreshPool();
}

function setLoading(text) {
  current = null;
  el.glyph.className = 'glyph';
  el.glyph.textContent = text;
  el.reveal.innerHTML = '';
  el.badge.textContent = '';
  el.mastery.textContent = 'Loading…';
  setFeedback('', '');
}

function refreshPool() {
  buildPool();
  renderOptions();
  renderProgress();
  nextItem();
}

function toggleLevel(level) {
  const lv = store.settings.levels;
  const i = lv.indexOf(level);
  if (i >= 0) { if (lv.length === 1) return; lv.splice(i, 1); } else lv.push(level);
  save();
  session = newSession();
  renderStats();
  refreshPool();
}

function setAnswerMode(a) {
  store.settings.answer = a;
  save();
  renderOptions();
  focusInput();
}

function setOrder(o) {
  store.settings.order = o;
  save();
  renderOptions();
  focusInput();
}

function toggleTheme() {
  const root = document.documentElement;
  const current = root.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  const next = current === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  store.settings.theme = next;
  save();
}

function resetProgress() {
  const { mode } = store.settings;
  const label = mode === 'kanji' ? 'all kanji' : MODES[mode].label.toLowerCase() + ' words';
  if (!confirm(`Reset saved progress for ${label}? This can't be undone.`)) return;
  const prefix = MODES[mode].prefix + ':';
  for (const id of Object.keys(store.progress)) if (id.startsWith(prefix)) delete store.progress[id];
  save();
  history = [];
  renderProgress();
  if (current) renderItemMastery();
}

/* ---------------- Browser dialog ---------------- */

let browserItems = [];

function openBrowser() {
  if (!pool.length) return;
  const { mode, levels } = store.settings;
  el.browserTitle.textContent = mode === 'kanji'
    ? `Kanji · ${[...levels].sort((a, b) => b - a).map(l => 'N' + l).join(' + ')}`
    : `${MODES[mode].label} words`;
  el.browserGrid.classList.toggle('words', mode !== 'kanji');
  el.browserSearch.value = '';
  el.browserDetail.innerHTML = '<p class="muted">Select an item to see its details. Bars show your mastery.</p>';
  renderBrowserGrid();
  el.browser.showModal();
  if (!matchMedia('(pointer: coarse)').matches) el.browserSearch.focus();
}

function renderBrowserGrid() {
  const q = el.browserSearch.value.trim();
  const qm = normMeaning(q);
  const qr = normRomaji(q);
  const qk = toHiragana(q);
  browserItems = !q ? pool : pool.filter(it =>
    it.jp.includes(q) ||
    (qm && [...it.meanKeys].some(m => m.includes(qm))) ||
    (qr && [...it.readKeys].some(r => r.startsWith(qr))) ||
    (it.kanaForms && hasKana(q) && [...it.kanaForms].some(f => f.startsWith(qk))));
  const frag = document.createDocumentFragment();
  browserItems.forEach((it, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bg-item ' + mastery(it.id);
    b.lang = 'ja';
    b.textContent = it.jp;
    b.title = it.meanings.join(', ');
    b.dataset.i = i;
    frag.appendChild(b);
  });
  el.browserGrid.replaceChildren(frag);
}

function showBrowserDetail(it) {
  const p = progressOf(it.id);
  const stat = p ? `${p.r} correct · ${p.w} missed` : 'Not practised yet';
  if (it.mode === 'kanji') {
    const on = it.on.length ? it.on.map(r => esc(toKatakana(r))).join('、') : '—';
    const kun = it.kun.length ? it.kun.map(kunHTML).join('、') : '—';
    el.browserDetail.innerHTML = `<div class="bd">
      <span class="bd-glyph" lang="ja">${esc(it.jp)}</span>
      <div class="bd-info">
        <span class="bd-mean">${esc(it.meanings.join(', '))}</span>
        <span><span class="bd-tag">On</span><span lang="ja">${on}</span></span>
        <span><span class="bd-tag">Kun</span><span lang="ja">${kun}</span></span>
        <span class="bd-sub">JLPT N${it.level} · ${it.strokes} strokes · ${stat}</span>
      </div></div>`;
  } else {
    el.browserDetail.innerHTML = `<div class="bd">
      <span class="bd-glyph small" lang="ja">${esc(it.jp)}</span>
      <div class="bd-info">
        <span class="bd-mean">${esc(it.meanings.join(', '))}</span>
        <span>${esc(it.romaji)}</span>
        <span class="bd-sub">${stat}</span>
      </div></div>`;
  }
}

/* ---------------- Events ---------------- */

el.modes.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
el.chips.forEach(c => c.addEventListener('click', () => toggleLevel(+c.dataset.level)));
el.answerBtns.forEach(b => b.addEventListener('click', () => setAnswerMode(b.dataset.answer)));
el.orderBtns.forEach(b => b.addEventListener('click', () => setOrder(b.dataset.order)));

el.form.addEventListener('submit', e => { e.preventDefault(); check(); });
el.skip.addEventListener('click', skip);
el.next.addEventListener('click', nextItem);
el.reset.addEventListener('click', resetProgress);
el.themeBtn.addEventListener('click', toggleTheme);
el.browseBtn.addEventListener('click', openBrowser);

// True when the typed text is also the start of a longer accepted answer
// (e.g. "oo" while typing "ookii"), so live-accepting it would cut the user off.
function isPrefixOfLonger(it, raw) {
  const input = raw.trim();
  if (hasKana(input)) {
    const k = toHiragana(input);
    return !!it.kanaForms && [...it.kanaForms].some(f => f.length > k.length && f.startsWith(k));
  }
  const r = normRomaji(input);
  const m = normMeaning(input);
  return [...it.readKeys].some(f => f.length > r.length && f.startsWith(r)) ||
         [...it.meanKeys].some(f => f.length > m.length && f.startsWith(m));
}

let liveTimer = null;
function liveCheck() {
  clearTimeout(liveTimer);
  if (!current || turn.done) return;
  if (turn.wrongTries) setFeedback('', '');
  const val = el.input.value;
  if (!matches(current, val)) return;
  if (!isPrefixOfLonger(current, val)) { accept(); return; }
  const it = current;
  liveTimer = setTimeout(() => {
    if (current === it && !turn.done && el.input.value === val) accept();
  }, 900);
}
el.input.addEventListener('input', e => { if (!e.isComposing) liveCheck(); });
el.input.addEventListener('compositionend', liveCheck);

// Peek: hover (with a short delay) on pointer devices, tap to toggle on touch.
let peekTimer = null;
el.glyphWrap.addEventListener('pointerenter', e => {
  if (e.pointerType !== 'mouse') return;
  peekTimer = setTimeout(() => peek(true), PEEK_DELAY);
});
el.glyphWrap.addEventListener('pointerleave', e => {
  if (e.pointerType !== 'mouse') return;
  clearTimeout(peekTimer);
  if (!turn || !turn.done) el.glyphWrap.classList.remove('peek');
});
el.glyphWrap.addEventListener('click', () => {
  clearTimeout(peekTimer);
  peek(!el.glyphWrap.classList.contains('peek'));
});

document.addEventListener('keydown', e => {
  if (el.browser.open) return;
  if (e.key === 'Escape') { e.preventDefault(); skip(); return; }
  if (e.ctrlKey && e.key === 'ArrowRight') { e.preventDefault(); nextItem(); return; }
  if (e.ctrlKey && e.key === 'ArrowDown') { e.preventDefault(); peek(!el.glyphWrap.classList.contains('peek')); return; }
  if (e.altKey && ['1', '2', '3'].includes(e.key)) {
    e.preventDefault();
    setMode(['hiragana', 'katakana', 'kanji'][+e.key - 1]);
  }
});

el.browserClose.addEventListener('click', () => el.browser.close());
el.browser.addEventListener('click', e => { if (e.target === el.browser) el.browser.close(); });
el.browser.addEventListener('close', focusInput);
el.browserSearch.addEventListener('input', renderBrowserGrid);
el.browserGrid.addEventListener('click', e => {
  const b = e.target.closest('.bg-item');
  if (!b) return;
  el.browserGrid.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
  b.classList.add('sel');
  showBrowserDetail(browserItems[+b.dataset.i]);
});

window.addEventListener('beforeunload', () => {
  clearTimeout(saveTimer);
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* ignore */ }
});

/* ---------------- Init ---------------- */

renderStats();
{
  // deep link: japan.html#kanji, #katakana, #hiragana
  const fromHash = location.hash.slice(1).toLowerCase();
  setMode(MODES[fromHash] ? fromHash : store.settings.mode);
}
