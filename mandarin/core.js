// Shared pieces: pinyin, data packs, sound, saved progress.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = a => [...new Set(a)];

const hasHan = s => /[一-鿿]/.test(s);
const TONE = ['\u0304', '\u0301', '\u030c', '\u0300'];
for (const k in STROKES) delete STROKES[k]; // these were only for the drawings; the characters bring their own

for (const [now, old] of ['马馬', '鸟鳥', '鱼魚', '贝貝', '车車', '门門', '鸣鳴', '东東', '见見']) KANJI_ART[now] = KANJI_ART[old]; // simplified characters share the picture

/* ---------- pinyin: inside the app every syllable is kept like "hao3", with 5 for no tone ---------- */
const baseOf = n => n.slice(0, -1), toneOf = n => +n.at(-1);
function markOf(n) {
  const b = baseOf(n), t = toneOf(n); if (t > 4) return b;
  let i = Math.max(b.indexOf('a'), b.indexOf('e')); if (i < 0) i = b.includes('ou') ? b.indexOf('o') : Math.max(...[...'iouü'].map(v => b.lastIndexOf(v)));
  return (b.slice(0, i + 1) + TONE[t - 1] + b.slice(i + 1)).normalize('NFC');
}
const joined = list => list.map((n, i) => (i && /^[aeo]/.test(n) ? "'" : '') + markOf(n)).join('');
const bases = list => list.map(baseOf).join('');
// 不 and 一 change their tone with what follows, and many books write the changed tone, so both are fine.
const toneFits = (n, t) => t === toneOf(n) || (toneOf(n) === 5 && t === 0) || (n === 'bu4' && t === 2) || (n === 'yi1' && (t === 2 || t === 4));
const tidyPinyin = v => v.normalize('NFC').toLowerCase().replace(/u:/g, 'ü').replace(/[^a-zü0-9\u00e0-\u01dc]/g, '').replace(/v/g, 'ü').replace(/([jqxy])ü/g, '$1u');
// How close typed pinyin is: 'ok', 'plain' (letters right, no tones), 'tone' (letters right, a tone wrong) or 'no'.
function checkTyped(v, list) {
  const t = tidyPinyin(v), want = bases(list); if (!t) return 'no';
  if (/\d/.test(t)) {
    const m = t.match(new RegExp('^' + list.map(n => baseOf(n) + '(\\d?)').join('') + '$')); if (!m) return 'no';
    const wrong = list.some((n, i) => m[i + 1] !== '' && !toneFits(n, +m[i + 1])), gap = list.some((n, i) => m[i + 1] === '' && toneOf(n) !== 5);
    return wrong ? 'tone' : gap ? 'plain' : 'ok';
  }
  const plain = t.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g, '').normalize('NFC'); if (plain !== want) return 'no';
  if (plain === t) return list.every(n => toneOf(n) === 5) ? 'ok' : 'plain';
  let rest = t, wrong = false, gap = false;
  for (const n of list) {
    const b = baseOf(n), hit = [1, 2, 3, 4, 5].find(x => rest.startsWith(markOf(b + x))); if (!hit) return 'no';
    if (hit === 5 && toneOf(n) !== 5) gap = true; else if (!toneFits(n, hit)) wrong = true; rest = rest.slice(b.length);
  }
  return wrong ? 'tone' : gap ? 'plain' : 'ok';
}

/* ---------- data packs, loaded when first needed ---------- */
const ITEMS = {};
let INDEX = null;
const packs = {};
const getJson = async path => { const r = await fetch(path); if (!r.ok) throw Error(path + ' ' + r.status); return r.json(); };
function addPack(name, rows) {
  for (const r of rows) {
    if (name.startsWith('chars')) {
      const it = ITEMS[r.k] ||= { id: r.k, type: 'char', show: r.k, ro: r.ro, en: r.m, n: [r.n], also: r.rs, trad: r.tr, parts: r.p, story: r.t, ex: r.ex, a: r.a, sets: [] };
      it.sets.push(r.set); STROKES[r.k] ||= r.s; SETS[r.set].ids.push(r.k);
    } else {
      const type = name === 'phrases' ? 'phrase' : 'word', id = type[0] + ':' + r[1];
      ITEMS[id] ||= { id, type, show: r[1], ro: r[2], en: r[3], a: r[4], n: r[5].split(' ') }; SETS[r[0]].ids.push(id);
    }
  }
}
const need = names => Promise.all(uniq(names).map(n => packs[n] ||= getJson(`data/${n}.json`).then(rows => { if (/^(chars|words|phrases)/.test(n)) addPack(n, rows); return rows; }).catch(e => { delete packs[n]; throw e; })));
const SETS = {};
function useIndex(ix) {
  INDEX = ix;
  for (const type of ['word', 'char', 'phrase', 'sound']) for (const s of ix[type]) SETS[s.id] = { ...s, type, ids: [] };
  for (const s of ix.sound) for (const [n, ro, a] of s.items) { const id = 's:' + n; ITEMS[id] ||= { id, type: 'sound', show: ro, ro, en: ro, a, n: [n], set: s.id }; SETS[s.id].ids.push(id); }
}

/* ---------- saved progress ---------- */
const KEY = 'panda-hanzi:1';
const S = {
  set: { practice: 'word', mode: 'pick', dir: 'fwd', hint: 'full', top: 'show', tones: 'free', count: 10, sound: true, voice: 'built', tab: { word: 'HSK 1', char: 'Pictures', phrase: 'Everyday', sound: 'Tones' },
    sel: { sound: ['ma'], word: ['w1-1'], char: ['p-nature'], phrase: ['f-greet'] } },
  stats: {}, notes: {}, known: {}, tests: {}, bamboo: 0, days: {}, wiped: 0,
};
let cloud = null, saveTimer = 0, saving = false, dirty = false;
const newer = (mine, theirs = {}) => { for (const [k, v] of Object.entries(theirs)) if (!mine[k] || v.t > mine[k].t) mine[k] = v; };
const numbers = (o, keys) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v && typeof v === 'object').map(([id, v]) => [id, Object.fromEntries(keys.map(k => [k, Number(v[k]) || 0]))]));
function merge(d, anyAge) {
  if (!d) return;
  // Saved data can come from outside, so only plain numbers get through.
  d = { wiped: Number(d.wiped) || 0, bamboo: Number(d.bamboo) || 0, stats: numbers(d.stats, ['b', 'n', 'c', 't']), tests: numbers(d.tests, ['best', 'last', 'n', 't']),
    days: Object.fromEntries(Object.entries(d.days || {}).map(([k, n]) => [k, Number(n) || 0])),
    known: Object.fromEntries(Object.entries(d.known || {}).map(([k, v]) => [k, { v: !!v?.v, t: Number(v?.t) || 0 }])), notes: Object.fromEntries(Object.entries(d.notes || {}).map(([k, v]) => [k, { x: String(v?.x || ''), t: Number(v?.t) || 0 }])) };
  for (const v of Object.values(d.stats)) v.b = Math.max(0, Math.min(5, Math.round(v.b)));
  newer(S.notes, d.notes);
  if ((d.wiped || 0) > S.wiped) { S.wiped = d.wiped; S.stats = {}; S.known = {}; S.tests = {}; S.bamboo = 0; S.days = {}; }
  if ((d.wiped || 0) < S.wiped && !anyAge) return;
  newer(S.stats, d.stats); newer(S.known, d.known); newer(S.tests, d.tests);
  S.bamboo = Math.max(S.bamboo, d.bamboo || 0);
  for (const [k, n] of Object.entries(d.days || {})) S.days[k] = Math.max(S.days[k] || 0, n);
}
function loadSettings(set = {}) {
  const { sel, tab, ...rest } = set; Object.assign(S.set, rest);
  if (!['sound', 'word', 'char', 'phrase'].includes(S.set.practice)) S.set.practice = 'word';
  Object.assign(S.set.tab, tab); Object.assign(S.set.sel, sel);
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
// Progress can go to a secret GitHub gist. The key stays in its own slot, never inside the progress.
// Daruma Kana lives on the same site, so a key saved there works here too until it is switched off here.
const HUB = 'panda-hanzi:github', GIST = 'panda-hanzi-progress.json';
const hub = () => { try { const own = JSON.parse(localStorage.getItem(HUB)); if (own) return own; const key = JSON.parse(localStorage.getItem('daruma-kana:github'))?.key; return key ? { key } : null; } catch { return null; } };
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
    else { id = (await call('/gists', 'POST', { description: 'Panda Hanzi study progress', public: false, files })).id; setHub({ key, id }); }
  } };
}
async function connect(refresh) {
  const key = hub()?.key; if (!key) return;
  try { cloud = gistStore(key); await pull(); refresh(); } catch (e) { if (cloud) told(e.state || 'late'); }
}
document.addEventListener('visibilitychange', () => {
  if (!cloud) return;
  if (document.hidden) push(); else if (Date.now() - syncNote.at > 60000) pull().catch(e => told(e.state || 'late'));
});
// A code that carries everything from one place to another by copy and paste.
const packCode = () => { let b = ''; for (const c of new TextEncoder().encode(JSON.stringify({ ...S, set: undefined }))) b += String.fromCharCode(c); return 'PANDA1.' + btoa(b); };
function useCode(code) {
  const m = code.replace(/\s/g, '').match(/^PANDA1\.([\w+/=]+)$/); if (!m) return false;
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
const findVoice = () => { try { voice = speechSynthesis.getVoices().find(v => /^zh[-_](CN|Hans)|^cmn/i.test(v.lang)) || null; } catch {} };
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
  const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = 'zh-CN'; u.rate = 0.85; speechSynthesis.speak(u); return true;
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
const sayItem = it => play(it.a, it.type === 'sound' ? '' : it.show);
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
// Right is a bright ping-pong, wrong is a low double buzz, as on a quiz show. A streak gets a little run.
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
  return { n, show: x[1], ro: x[2], en: x[3], a: x[4] };
}
const ICON = n => `<svg><use href="#i-${n}"/></svg>`;
const clips = []; // things a play button on the page can say
const sayBtn = (a, text, label = 'Listen') => { clips.push([a, text]); return `<button type="button" class="say${label ? '' : ' mini'}" data-clip="${clips.length - 1}" ${label ? '' : 'aria-label="Listen"'}>${ICON('sound')}${label}</button>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-clip]'); if (b) { clearTimeout(autoNext); clearTimeout(cheerTimer); play(...clips[+b.dataset.clip]); } });
