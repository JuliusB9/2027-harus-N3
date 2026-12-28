// Shared pieces: kana, romaji, data packs, sound, saved progress.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = a => [...new Set(a)];

/* ---------- kana ---------- */
const toKata = s => s.replace(/[ぁ-ゔ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96));
const toHira = s => s.replace(/[ァ-ヴ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96));
const isKata = s => /[ァ-ヺー]/.test(s);
const hasKanji = s => /[一-鿿々]/.test(s);
const ROWS = [
  ['a', 'basic', 'あいうえお', 'a i u e o'], ['ka', 'basic', 'かきくけこ', 'ka ki ku ke ko'],
  ['sa', 'basic', 'さしすせそ', 'sa shi su se so'], ['ta', 'basic', 'たちつてと', 'ta chi tsu te to'],
  ['na', 'basic', 'なにぬねの', 'na ni nu ne no'], ['ha', 'basic', 'はひふへほ', 'ha hi fu he ho'],
  ['ma', 'basic', 'まみむめも', 'ma mi mu me mo'], ['ya', 'basic', 'やゆよ', 'ya yu yo'],
  ['ra', 'basic', 'らりるれろ', 'ra ri ru re ro'], ['wa', 'basic', 'わをん', 'wa wo n'],
  ['ga', 'voiced', 'がぎぐげご', 'ga gi gu ge go'], ['za', 'voiced', 'ざじずぜぞ', 'za ji zu ze zo'],
  ['da', 'voiced', 'だぢづでど', 'da ji zu de do'], ['ba', 'voiced', 'ばびぶべぼ', 'ba bi bu be bo'],
  ['pa', 'voiced', 'ぱぴぷぺぽ', 'pa pi pu pe po'],
  ...[['き', 'ky'], ['し', 'sh'], ['ち', 'ch'], ['に', 'ny'], ['ひ', 'hy'], ['み', 'my'], ['り', 'ry'], ['ぎ', 'gy'], ['じ', 'j'], ['び', 'by'], ['ぴ', 'py']]
    .map(([k, r]) => [r + 'a', 'combined', [k + 'ゃ', k + 'ゅ', k + 'ょ'], `${r}a ${r}u ${r}o`]),
].map(([id, group, kana, ro]) => ({ id, group, kana: [...kana], ro: ro.split(' ') }));
const GROUPS = { basic: 'Basic', voiced: 'Voiced (゛ and ゜)', combined: 'Combined (きゃ and friends)' };
const ITEMS = {};
for (const row of ROWS) row.kana.forEach((k, i) => { for (const ch of [k, toKata(k)]) ITEMS[ch] = { id: ch, type: 'kana', show: ch, kana: ch, ro: row.ro[i], en: row.ro[i], row: row.id }; });
const FROM = { ぢ: 'from ち', づ: 'from つ', ヂ: 'from チ', ヅ: 'from ツ' };

/* ---------- romaji ---------- */
const LOAN = { てぃ: 'ti', でぃ: 'di', ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', うぃ: 'wi', うぇ: 'we', しぇ: 'she', ちぇ: 'che', じぇ: 'je', でゅ: 'dyu', ゔぁ: 'va', とぅ: 'tu' };
const MACRON = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' };
function toRomaji(text) {
  const s = toHira(text); let out = '', dbl = false;
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2), ch = s[i];
    if (ch === 'っ') { dbl = true; continue; }
    if (ch === 'ー') { out = out.replace(/[aiueo]$/, v => MACRON[v]); continue; }
    let r = LOAN[two] || (two.length === 2 && ITEMS[two]?.ro);
    if (r) i++; else r = ch === 'を' ? 'o' : ITEMS[ch]?.ro || { ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゔ: 'vu' }[ch] || (/[a-z]/i.test(ch) ? ch : '');
    if (dbl && r) { r = (r.startsWith('ch') ? 't' : r[0]) + r; dbl = false; }
    out += r;
  }
  return out;
}
// Long vowels and double n are typed many ways, so both sides are reduced to one form.
const canon = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '')
  .replace(/cch/g, 'tch').replace(/ou/g, 'o').replace(/([aiueon])\1+/g, '$1');
const kunrei = s => s.replace(/sy/g, 'sh').replace(/ty/g, 'ch').replace(/[zj]y/g, 'j').replace(/si/g, 'shi').replace(/ti/g, 'chi')
  .replace(/tu/g, 'tsu').replace(/(^|[^sc])hu/g, '$1fu').replace(/zi|di/g, 'ji').replace(/du|dzu/g, 'zu').replace(/wo/g, 'o');
const sameRomaji = (typed, target) => {
  if (/[ぁ-ヺ]/.test(typed)) typed = toRomaji(typed);
  const a = canon(typed), b = canon(target);
  return !!a && (a === b || kunrei(a) === kunrei(b));
};

/* ---------- data packs, loaded when first needed ---------- */
let INDEX = null;
const packs = {};
const getJson = async path => { const r = await fetch(path); if (!r.ok) throw Error(path + ' ' + r.status); return r.json(); };
function addPack(name, rows) {
  for (const r of rows) {
    let it;
    if (name.startsWith('kanji')) {
      const plain = x => x.replace(/[()]/g, ''), stem = x => x.replace(/\(.*\)/, '');
      it = ITEMS[r.k] || { id: r.k, type: 'kanji', show: r.k, kana: r.say, ro: r.ro, en: r.m, level: r.l, kun: r.kun, on: r.on, parts: r.p, story: r.t, ex: r.ex, a: r.a, sets: [],
        accept: uniq([r.ro, ...[...r.kun, ...r.on].flatMap(x => [toRomaji(plain(x)), toRomaji(stem(x))])]) };
      it.sets.push(r.set); STROKES[r.k] ||= r.s; ITEMS[r.k] = it; SETS[r.set]?.ids.push(r.k);
    } else if (name === 'phrases') { it = { type: 'phrase', id: r[1], show: r[2], kana: r[3], ro: r[4], en: r[5], a: r[6] }; ITEMS[it.id] = it; SETS['p-' + r[0]].ids.push(it.id); }
    else { it = { type: 'word', id: r[1], show: r[2], kana: r[3], ro: r[4], en: r[5], a: r[6] }; ITEMS[it.id] = it; SETS[r[0]].ids.push(it.id); }
  }
}
const need = names => Promise.all(uniq(names).map(n => packs[n] ||= getJson(`data/${n}.json`).then(rows => { if (/^(kanji|words|phrases)/.test(n)) addPack(n, rows); return rows; }).catch(e => { delete packs[n]; throw e; })));
const SETS = {};
function useIndex(ix) {
  INDEX = ix;
  for (const type of ['word', 'kanji', 'phrase']) for (const s of ix[type]) { if (type === 'phrase') s.id = 'p-' + s.id; SETS[s.id] = { ...s, type, ids: [] }; }
  for (const [k, a] of Object.entries(ix.kana)) for (const ch of [k, toKata(k)]) if (ITEMS[ch]) ITEMS[ch].a = a;
}

/* ---------- saved progress ---------- */
const KEY = 'daruma-kana:1';
const S = {
  set: { practice: 'kana', script: 'hira', mode: 'pick', dir: 'fwd', hint: 'full', furi: 'show', count: 10, sound: true, voice: 'built', goal: 150, tab: { word: 'Everyday', kanji: 'Pictures' },
    sel: { kana: ['a', 'ka'], word: ['food', 'animals'], kanji: ['alam'], phrase: ['p-greet'] } },
  stats: {}, notes: {}, known: {}, tests: {}, darumas: 0, days: {}, wiped: 0,
};
let cloud = null, saveTimer = 0, saving = false, dirty = false;
const newer = (mine, theirs = {}) => { for (const [k, v] of Object.entries(theirs)) if (!mine[k] || v.t > mine[k].t) mine[k] = v; };
const numbers = (o, keys) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v && typeof v === 'object').map(([id, v]) => [id, Object.fromEntries(keys.map(k => [k, Number(v[k]) || 0]))]));
function merge(d, anyAge) {
  if (!d) return;
  // Saved data can come from outside, so only plain numbers get through.
  d = { wiped: Number(d.wiped) || 0, darumas: Number(d.darumas) || 0, stats: numbers(d.stats, ['b', 'n', 'c', 't']), tests: numbers(d.tests, ['best', 'last', 'n', 't']),
    days: Object.fromEntries(Object.entries(d.days || {}).map(([k, n]) => [k, Number(n) || 0])),
    known: Object.fromEntries(Object.entries(d.known || {}).map(([k, v]) => [k, { v: !!v?.v, t: Number(v?.t) || 0 }])), notes: Object.fromEntries(Object.entries(d.notes || {}).map(([k, v]) => [k, { x: String(v?.x || ''), t: Number(v?.t) || 0 }])) };
  for (const v of Object.values(d.stats)) v.b = Math.max(0, Math.min(5, Math.round(v.b)));
  newer(S.notes, d.notes);
  if ((d.wiped || 0) > S.wiped) { S.wiped = d.wiped; S.stats = {}; S.known = {}; S.tests = {}; S.darumas = 0; S.days = {}; }
  if ((d.wiped || 0) < S.wiped && !anyAge) return;
  newer(S.stats, d.stats); newer(S.known, d.known); newer(S.tests, d.tests);
  S.darumas = Math.max(S.darumas, d.darumas || 0);
  for (const [k, n] of Object.entries(d.days || {})) S.days[k] = Math.max(S.days[k] || 0, n);
}
function loadSettings(set = {}) {
  const old = { pilih: 'pick', ketik: 'type', tulis: 'write' }, themes = { makanan: 'food', buah: 'fruit', minuman: 'drinks', hewan: 'animals', alam: 'nature', rumah: 'home', tempat: 'places', orang: 'people', sekolah: 'hobby', sapaan: 'daily' };
  const { rows, themes: th, lessons, sel, tab, ...rest } = set;
  Object.assign(S.set, rest); if (old[S.set.mode]) S.set.mode = old[S.set.mode];
  if (S.set.count === 30) S.set.count = 20;
  if (!['kana', 'word', 'kanji', 'phrase'].includes(S.set.practice)) S.set.practice = 'kana';
  if (S.set.hint === 'arti') S.set.hint = 'en';
  Object.assign(S.set.tab, tab); Object.assign(S.set.sel, sel);
  if (!sel) { if (rows) S.set.sel.kana = rows; if (th) S.set.sel.word = th.map(t => themes[t]).filter(Boolean); if (lessons) S.set.sel.kanji = lessons; }
}
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { loadSettings(d.set); S.wiped = d.wiped || 0; merge(d); } } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
function save() { keep(); dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(push, cloud?.wait || 2500); }
const syncNote = { state: 'local', at: 0 };
const told = (state, at) => { syncNote.state = state; if (at) syncNote.at = at; window.onSync?.(); };
async function push() {
  if (!cloud || saving || !dirty) return;
  saving = true; dirty = false; const ref = cloud;
  try { await ref.set(S); if (cloud === ref) told('on', Date.now()); } catch (e) { dirty = true; if (cloud === ref) told(e.state || 'late'); }
  saving = false;
}
// Bring in what other devices saved. Newer answers win, one card at a time.
async function pull() {
  const ref = cloud, text = await ref.get(); if (cloud !== ref || text === undefined) return;
  if (text) merge(JSON.parse(text)); keep();
  if (text !== JSON.stringify(S) && (text || Object.keys(S.stats).length || Object.keys(S.known).length)) { dirty = true; push(); }
  told('on', text ? Date.now() : 0);
}
// On claude.ai, progress follows the person's account there. Anywhere else it can go to a secret GitHub gist.
async function claudeStore() {
  const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
  const id = db && user && await user.id(); if (!id) return null;
  const ref = db.doc(`data/users/${id}/progress`);
  return { get: async () => { const snap = await ref.get(); return snap.metadata?.fromCache ? undefined : snap.exists ? snap.data().json : ''; }, set: s => ref.set({ json: JSON.stringify(s) }) };
}
const HUB = 'daruma-kana:github', GIST = 'daruma-kana-progress.json'; // the key stays in its own slot, never inside the progress
const hub = () => { try { return JSON.parse(localStorage.getItem(HUB)); } catch { return null; } };
const setHub = v => { try { v ? localStorage.setItem(HUB, JSON.stringify(v)) : localStorage.removeItem(HUB); } catch {} };
function gistStore(key) {
  let id = hub()?.id;
  const call = async (path, method = 'GET', body) => {
    const r = await fetch('https://api.github.com' + path, { method, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + key }, body: body && JSON.stringify(body) });
    if (!r.ok) throw Object.assign(Error('GitHub ' + r.status), { status: r.status, state: r.status === 401 ? 'badkey' : [403, 404].includes(r.status) && method !== 'GET' ? 'noscope' : 'late' });
    return r.json();
  };
  const read = async () => {
    if (!id) { for (let page = 1; !id && page < 6; page++) { const list = await call(`/gists?per_page=100&page=${page}`); id = list.find(g => g.files[GIST])?.id; if (list.length < 100) break; } if (!id) return ''; setHub({ key, id }); }
    try {
      const f = (await call('/gists/' + id)).files[GIST];
      return !f ? '' : f.truncated ? await fetch(f.raw_url).then(r => { if (!r.ok) throw Error('raw'); return r.text(); }) : f.content;
    } catch (e) { if (e.status !== 404) throw e; id = null; setHub({ key }); return ''; }
  };
  return { wait: 20000, get: read, set: async s => {
    const text = await read(); if (text) { merge(JSON.parse(text)); keep(); } // another device may have saved meanwhile
    const files = { [GIST]: { content: JSON.stringify(s) } };
    if (id) await call('/gists/' + id, 'PATCH', { files });
    else { id = (await call('/gists', 'POST', { description: 'Daruma Kana study progress', public: false, files })).id; setHub({ key, id }); }
  } };
}
async function connect(refresh) {
  try {
    const key = !window.claude && hub()?.key;
    cloud = key ? gistStore(key) : await claudeStore(); if (!cloud) return;
    await pull(); refresh();
  } catch (e) { if (cloud) told(e.state || 'late'); }
}
document.addEventListener('visibilitychange', () => {
  if (!cloud) return;
  if (document.hidden) push(); else if (Date.now() - syncNote.at > 60000) pull().catch(e => told(e.state || 'late'));
});
// A code that carries everything from one place to another by copy and paste.
const packCode = () => { let b = ''; for (const c of new TextEncoder().encode(JSON.stringify({ ...S, set: undefined }))) b += String.fromCharCode(c); return 'DARUMA1.' + btoa(b); };
function useCode(code) {
  const m = code.replace(/\s/g, '').match(/^DARUMA1\.([\w+/=]+)$/); if (!m) return false;
  try { const d = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)))); if (!d || typeof d !== 'object') return false; merge({ ...d, wiped: 0 }, true); save(); push(); return true; } catch { return false; }
}
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return dayKey(d); };
const streak = () => { let i = S.days[today()] ? 0 : 1, n = 0; while (S.days[today(i++)]) n++; return n; };
const level = id => S.stats[id]?.b || 0;
const meter = (sum, n) => `<span class="meter"><i style="width:${n ? Math.round(sum / n * 20) : 0}%"></i></span>`;
const meterOf = ids => meter(ids.reduce((n, id) => n + level(id), 0), ids.length);
function record(id, ok, first) {
  const s = S.stats[id] || { b: 0, n: 0, c: 0, t: 0 };
  if (first) { s.n++; if (ok) { s.c++; s.b = Math.min(5, s.b + 1); } else s.b = Math.max(0, s.b - 2); }
  s.t = Date.now(); S.stats[id] = s; S.days[today()] = (S.days[today()] || 0) + 1;
  save();
}

/* ---------- sound ----------
   Clips sit in constant-bitrate MP3 files (24 kHz, 32 kbit/s, no bit reservoir), where every
   24 ms frame is 96 bytes. So one clip can be cut out by its time and decoded on its own. */
let ac = null, voice = null, playing = null;
const FRAME = 0.024, BYTES = 96, files = {};
const findVoice = () => { try { voice = speechSynthesis.getVoices().find(v => /^ja/i.test(v.lang)) || null; } catch {} };
findVoice(); try { speechSynthesis.addEventListener('voiceschanged', findVoice); } catch {}
function audio() { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); return ac; }
// Phones only allow sound after a tap, so wake it on the first one. "ambient" follows the iPhone's silent
// switch and leaves the learner's own music playing. Pages can't read or set the phone's volume.
const sessionType = t => { try { navigator.audioSession.type = t; } catch {} };
document.addEventListener('pointerdown', () => { sessionType('ambient'); try { audio(); } catch {} }, { once: true });
const clipFile = f => files[f] ||= fetch(`audio/${f}.mp3`).then(r => { if (!r.ok) throw Error(f); return r.arrayBuffer(); }).catch(e => { delete files[f]; throw e; });
const preload = list => uniq(list.filter(Boolean).map(a => a[0])).forEach(f => clipFile(f).catch(() => {}));
const volume = (ctx, v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(ctx.destination); return g; };
function hush() { try { playing?.stop(); } catch {} playing = null; try { speechSynthesis.cancel(); } catch {} }
function deviceSay(text) {
  if (!voice) return false;
  const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = 'ja-JP'; u.rate = 0.85; speechSynthesis.speak(u); return true;
}
async function play(a, text, vol = 1) {
  hush();
  if (S.set.voice === 'device' && text && deviceSay(text)) return;
  if (!a) { if (text) deviceSay(text); return; }
  try {
    const ctx = audio(), [f, t, d] = a, buf = await clipFile(f), first = Math.max(0, Math.floor((t - 0.08) / FRAME));
    const clip = await ctx.decodeAudioData(buf.slice(first * BYTES, (first + Math.ceil((d + 0.3) / FRAME)) * BYTES));
    const src = ctx.createBufferSource(); src.buffer = clip; src.connect(volume(ctx, vol)); src.start(); playing = src;
  } catch { if (text) deviceSay(text); }
}
const sayItem = it => play(it.a, it.type === 'phrase' ? it.show : it.kana);
function beep(notes) {
  if (!S.set.sound) return;
  try {
    const ctx = audio();
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.08;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.18);
    });
  } catch {}
}
// Right is a bright ping-pong, wrong is a low double buzz, as on Japanese quiz shows. A streak gets a little run.
// They sit well under the speaking voice, so they never jump out at the volume the phone is set to.
const SOFT = 0.25, PRAISE = 0.6;
const CHIMES = { ok: [[1319, 0, 0.35], [1047, 0.17, 0.55]], no: [[185, 0, 0.13], [185, 0.19, 0.34]], streak: [[784, 0, 0.3], [988, 0.09, 0.3], [1175, 0.18, 0.3], [1568, 0.27, 0.7]] };
function chime(kind) {
  if (!S.set.sound) return;
  try {
    const ctx = audio(), low = kind === 'no', t0 = ctx.currentTime + 0.02, out = volume(ctx, low ? SOFT * 1.6 : SOFT);
    for (const [f, at, len] of CHIMES[kind]) for (const [k, loud] of low ? [[1, 0.2], [1.02, 0.14]] : [[1, 0.26], [2, 0.09], [3, 0.03]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + at; o.type = low ? 'square' : 'sine'; o.frequency.value = f * k;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(loud * (low ? 0.6 : 1), t + 0.008);
      if (low) g.gain.setValueAtTime(loud * 0.6, t + len - 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
      o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
    }
  } catch {}
}
// Praise for 3, 5, 7 and 10 in a row, then every 5: short words first, sayings later.
let lastCheer = '';
function cheerFor(n) {
  if (![3, 5, 7].includes(n) && (n < 10 || n % 5)) return null;
  const tier = n < 5 ? 1 : n < 7 ? 2 : 3, x = shuffle((INDEX.cheer || []).filter(c => c[0] === tier && c[1] !== lastCheer))[0];
  if (!x) return null; lastCheer = x[1];
  return { n, jp: x[1], kana: x[2], ro: x[3], en: x[4], a: x[5] };
}
const ICON = n => `<svg><use href="#i-${n}"/></svg>`;
const clips = []; // things a play button on the page can say
const sayBtn = (a, text, label = 'Listen') => { clips.push([a, text]); return `<button type="button" class="say${label ? '' : ' mini'}" data-clip="${clips.length - 1}" ${label ? '' : 'aria-label="Listen"'}>${ICON('sound')}${label}</button>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-clip]'); if (b) { clearTimeout(autoNext); clearTimeout(cheerTimer); play(...clips[+b.dataset.clip]); } });
