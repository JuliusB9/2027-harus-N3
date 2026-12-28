// The four main screens: Practice, Learn, Test, Plan. Plus kanji lessons.
const OPTIONS = {
  practice: [['kana', 'Kana'], ['word', 'Words'], ['kanji', 'Kanji'], ['phrase', 'Phrases']],
  script: [['hira', 'Hiragana'], ['kata', 'Katakana'], ['both', 'Both']],
  mode: [['pick', 'Choose'], ['type', 'Type'], ['write', 'Write'], ['listen', 'Listen'], ['speak', 'Speak']],
  hint: [['full', 'Meaning + romaji'], ['en', 'Meaning only']], furi: [['show', 'Shown'], ['hide', 'Hidden']],
  count: [[5, '5'], [10, '10'], [20, '20'], [40, '40']], voice: [['built', 'Built-in'], ['device', 'My device']],
};
const dirOptions = () => S.set.practice === 'kana' ? [['fwd', 'か to ka'], ['rev', 'ka to か'], ['mix', 'Mixed']]
  : S.set.practice === 'phrase' ? [['fwd', 'To English'], ['rev', 'To Japanese'], ['mix', 'Mixed']] : [['fwd', 'Meaning'], ['read', 'Reading'], ['rev', 'Japanese'], ['mix', 'Mixed']];
const seg = (el, opts, value) => el.innerHTML = opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(value)}">${t}</button>`).join('');
const V = { learn: 'kana', table: 'hira', set: { kanji: 'alam', word: 'food', phrase: 'p-greet' }, test: { what: 'hira', how: 'pick', level: 'N5', count: 20 }, jlpt: 'N5', L: null };
const setsOf = type => INDEX[type].map(s => SETS[s.id]);
const groupsOf = type => uniq(INDEX[type].map(s => s.g));
const failed = el => el.innerHTML = '<p class="note">That did not load. Check your connection and try again.</p>';

/* ---------- practice ---------- */
let greet = null;
const chosen = () => {
  const p = S.set.practice, sel = S.set.sel[p];
  if (p !== 'kana') return sel.map(id => SETS[id]).filter(s => s?.type === p);
  return ROWS.filter(r => sel.includes(r.id));
};
const kanaIds = (rows, script) => rows.flatMap(r => [...(script !== 'kata' ? r.kana : []), ...(script !== 'hira' ? r.kana.map(toKata) : [])]);
function renderPractice() {
  const s = S.set, p = s.practice;
  if (!OPTIONS.mode.some(m => m[0] === s.mode) || (p === 'phrase' && s.mode === 'write')) s.mode = 'pick';
  if (!dirOptions().some(d => d[0] === s.dir)) s.dir = 'fwd';
  $('#soundBtn').innerHTML = ICON(s.sound ? 'sound' : 'mute'); $('#soundBtn').setAttribute('aria-label', s.sound ? 'Turn automatic sound off' : 'Turn automatic sound on');
  showGreet(); sway();
  $('#homeDaruma').classList.toggle('hat', lookOf(S.darumas) > 0);
  $('#homeDaruma').innerHTML = daruma(true, !!S.days[today()]);
  $('#tally').innerHTML = `<div><dt>Day streak</dt><dd>${streak()}</dd></div><div><dt>Daruma</dt><dd>${S.darumas}<small aria-label="of ${nextLook(S.darumas)} for a new look">/${nextLook(S.darumas)}</small></dd></div>`;
  document.querySelectorAll('#setup [data-k]').forEach(el => { const k = el.dataset.k; seg(el, k === 'dir' ? dirOptions() : k === 'mode' && p === 'phrase' ? OPTIONS.mode.filter(m => m[0] !== 'write') : OPTIONS[k], s[k]); });
  $('#scriptField').hidden = p !== 'kana'; $('#dirField').hidden = s.mode !== 'pick';
  $('#hintField').hidden = p === 'kana' || s.mode !== 'write'; $('#furiField').hidden = !((p === 'word' || p === 'phrase') && ['pick', 'speak'].includes(s.mode));
  $('#voiceField').hidden = !voice;
  $('#modeNote').textContent = { listen: 'You hear it, then choose what it was. No sound? Turn the volume up and silent mode off.', speak: 'You see it, say it out loud, and your phone checks it.' }[s.mode] || '';
  renderPool(); renderStart();
}
function renderPool() {
  const p = S.set.practice, sel = S.set.sel[p]; let h = '';
  if (p === 'kana') {
    $('#quick').innerHTML = [['basic', 'All basic'], ['all', 'Everything'], ['none', 'Clear']].map(([v, t]) => `<button type="button" class="link" data-quick="${v}">${t}</button>`).join('');
    h = Object.entries(GROUPS).map(([g, name]) => `<h3>${name}</h3><div class="rows">${ROWS.filter(r => r.group === g).map(r => { const k = S.set.script === 'kata' ? r.kana.map(toKata) : r.kana; return `<button type="button" data-set="${r.id}" aria-pressed="${sel.includes(r.id)}"><span class="kana" lang="ja">${k.join('')}</span><small>${r.ro.join(' ')}</small>${meterOf(kanaIds([r], S.set.script))}</button>`; }).join('')}</div>`).join('');
  } else {
    const groups = groupsOf(p), g = groups.includes(S.set.tab[p]) ? S.set.tab[p] : groups[0];
    $('#quick').innerHTML = `<button type="button" class="link" data-quick="group">All of ${g}</button><button type="button" class="link" data-quick="none">Clear</button>`;
    h = `<div class="seg tabs" data-tabs>${groups.map(x => `<button type="button" data-tab="${x}" aria-pressed="${x === g}">${x}</button>`).join('')}</div><div class="rows sets">${setsOf(p).filter(s => s.g === g).map(s => `<button type="button" data-set="${s.id}" aria-pressed="${sel.includes(s.id)}"><b${hasKanji(s.name) ? ' class="kana" lang="ja"' : ''}>${s.name}</b><small>${s.n} ${p === 'word' ? 'words' : p === 'kanji' ? 'kanji' : 'phrases'}</small>${s.ids.length ? meterOf(s.ids) : ''}</button>`).join('')}</div>`;
  }
  $('#pool').innerHTML = h;
}
function renderStart() {
  const c = chosen(), n = S.set.practice === 'kana' ? kanaIds(c, S.set.script).length : c.reduce((a, s) => a + s.n, 0);
  $('#startBtn').disabled = !n; $('#startInfo').textContent = n ? `${S.set.count} cards from ${n}` : 'Pick at least one set';
}
$('#setup').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const s = S.set, p = s.practice, k = b.parentElement.dataset.k;
  if (k) s[k] = k === 'count' ? +b.dataset.v : b.dataset.v;
  else if (b.dataset.tab) s.tab[p] = b.dataset.tab;
  else if (b.dataset.set) { const id = b.dataset.set, l = s.sel[p]; s.sel[p] = l.includes(id) ? l.filter(x => x !== id) : [...l, id]; }
  else if (b.dataset.quick) { const q = b.dataset.quick; s.sel[p] = q === 'none' ? [] : q === 'basic' ? ROWS.filter(r => r.group === 'basic').map(r => r.id) : q === 'all' ? ROWS.map(r => r.id) : uniq([...s.sel[p], ...setsOf(p).filter(x => x.g === s.tab[p]).map(x => x.id)]); }
  save(); renderPractice();
});
// Loads what a round needs, showing it on the button that was tapped.
async function begin(btn, names, run) {
  btn.disabled = true; btn.classList.add('loading');
  try { await need(names); run(); } catch { const o = btn.querySelector('span') || btn; o.textContent = 'Could not load. Tap to try again.'; }
  btn.disabled = false; btn.classList.remove('loading');
}
$('#startBtn').addEventListener('click', e => {
  const c = chosen(), kana = S.set.practice === 'kana';
  begin(e.currentTarget, kana ? [] : c.map(s => s.pack), () => startRound(kana ? kanaIds(c, S.set.script) : uniq(c.flatMap(s => s.ids)), S.set.count));
});
$('#soundBtn').addEventListener('click', () => { S.set.sound = !S.set.sound; save(); renderPractice(); if (S.set.sound && greet) play(greet[3], greet[0]); });
$('#greetBtn').addEventListener('click', () => { if (greet) { doll.v += 90; play(greet[3], greet[0]); } });
const showGreet = () => { if (greet) { $('#hiKana').textContent = greet[0]; $('#hiEn').textContent = `${greet[1]}: ${greet[2]}`; } };

/* The doll on the first screen is a roly-poly: it rocks by itself, looks where you point,
   and can be pulled over. A spring brings it back upright. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const doll = { a: 0, v: 0, grab: null, raf: 0, last: 0, push: 0, look: [0, 0], eyes: [0, 0], glance: 0 };
function sway() {
  if (doll.raf || calm.matches) return;
  doll.last = 0; doll.raf = requestAnimationFrame(rock);
}
function rock(now) {
  if (screen !== 'practice' || calm.matches) { doll.raf = 0; return; }
  const dt = Math.min(0.032, doll.last ? (now - doll.last) / 1000 : 0), el = $('#homeDaruma'); doll.last = now;
  if (!doll.grab) {
    if (now > doll.push) { if (doll.push) doll.v += (Math.random() < 0.5 ? -1 : 1) * (35 + Math.random() * 30); doll.push = now + 2600 + Math.random() * 1800; }
    doll.v += (-32 * doll.a - 1.5 * doll.v) * dt; doll.a += doll.v * dt;
  }
  if (now > doll.glance) { doll.look = Math.random() < 0.4 ? [0, 0] : [Math.random() * 12 - 6, Math.random() * 8 - 4]; doll.glance = now + 1200 + Math.random() * 1600; }
  doll.eyes = doll.eyes.map((e, i) => e + (doll.look[i] - e) * Math.min(1, dt * 9));
  el.style.transform = `translateX(${(doll.a * 0.9).toFixed(2)}px) rotate(${doll.a.toFixed(2)}deg)`;
  el.querySelectorAll('.pupil').forEach(p => p.style.translate = `${doll.eyes[0].toFixed(1)}px ${doll.eyes[1].toFixed(1)}px`);
  doll.raf = requestAnimationFrame(rock);
}
const lookAt = e => {
  if (screen !== 'practice') return;
  const r = $('#homeDaruma').getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height * 0.42), d = Math.hypot(x, y) || 1, far = Math.min(1, d / 90) * 7;
  doll.look = [x / d * far, y / d * far]; doll.glance = performance.now() + 1800;
};
addEventListener('pointermove', lookAt, { passive: true }); addEventListener('pointerdown', lookAt, { passive: true });
$('#homeDaruma').addEventListener('pointerdown', e => {
  if (doll.grab || (e.pointerType === 'mouse' && e.button)) return;
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  doll.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, a: doll.a, far: 0, t: performance.now() }; doll.v = 0;
});
$('#homeDaruma').addEventListener('pointermove', e => {
  const g = doll.grab; if (!g || e.pointerId !== g.id) return;
  const to = Math.max(-38, Math.min(38, g.a + (e.clientX - g.x) * 0.28)), now = performance.now();
  g.far = Math.max(g.far, Math.hypot(e.clientX - g.x, e.clientY - g.y));
  doll.v = Math.max(-260, Math.min(260, (to - doll.a) / Math.max(0.008, (now - g.t) / 1000))); g.t = now; doll.a = to;
});
const letGo = e => {
  const g = doll.grab; if (!g || e.pointerId !== g.id) return;
  doll.grab = null; doll.push = performance.now() + 5000;
  if (performance.now() - g.t > 80) doll.v = 0;
  if (e.type !== 'pointerup' || g.far > 8 || !greet) return;
  // A tap: hop, tip over a little, and say something new.
  mood($('#homeDaruma'), 'ok'); const r = e.currentTarget.getBoundingClientRect(); doll.v = e.clientX < r.left + r.width / 2 ? 130 : -130;
  greet = shuffle(INDEX.greet.filter(x => x[0] !== greet[0]))[0]; showGreet(); if (S.set.sound) play(greet[3], greet[0]);
};
$('#homeDaruma').addEventListener('pointerup', letGo); $('#homeDaruma').addEventListener('pointercancel', letGo);
let sure = 0;
$('#resetBtn').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!sure) { b.textContent = 'Tap again to erase everything'; sure = setTimeout(() => { sure = 0; b.textContent = 'Erase my progress'; }, 4000); return; }
  clearTimeout(sure); sure = 0; S.stats = {}; S.known = {}; S.tests = {}; S.days = {}; S.darumas = 0; S.wiped = Date.now(); save(); push(); b.textContent = 'Progress erased'; renderPractice();
});

/* ---------- learn ---------- */
const picker = type => `<label class="pickset"><span>Set</span><select data-picker="${type}">${groupsOf(type).map(g => `<optgroup label="${g}">${setsOf(type).filter(s => s.g === g).map(s => `<option value="${s.id}" ${s.id === V.set[type] ? 'selected' : ''}>${type === 'kanji' && g[0] === 'N' ? `${g} set ${s.id.split('-')[1]}: ${s.name}` : g[0] === 'N' ? `${g} ${s.name.toLowerCase()}` : s.name}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
const knownIds = () => Object.keys(S.known).filter(id => S.known[id].v);
async function renderLearn() {
  seg($('#learnTabs'), [['kana', 'Kana'], ['kanji', 'Kanji'], ['word', 'Words'], ['phrase', 'Phrases'], ['tips', 'Tips']], V.learn);
  const t = V.learn, box = $('#learnBody'); $('#tips').hidden = t !== 'tips'; box.hidden = t === 'tips';
  if (t === 'tips') return;
  if (t === 'kana') {
    const f = k => V.table === 'kata' ? toKata(k) : k;
    box.innerHTML = `<div class="seg" id="tableTabs"></div><p class="note">Tap a letter to hear it and see its stroke order. The line under it shows how well you know it.</p>` + Object.entries(GROUPS).map(([g, name]) => `<h3>${name}</h3><div class="grid ${g === 'combined' ? 'three' : ''}">${ROWS.filter(r => r.group === g).map(r => {
      const cells = r.kana.map((k, i) => `<button type="button" data-open="${f(k)}"><span class="kana" lang="ja">${f(k)}</span>${r.ro[i]}${meterOf([f(k)])}</button>`);
      if (r.id === 'ya') { cells.splice(1, 0, '<span></span>'); cells.splice(3, 0, '<span></span>'); }
      if (r.id === 'wa') cells.push('<span></span>', '<span></span>');
      return cells.join('');
    }).join('')}</div>`).join('');
    return seg($('#tableTabs'), OPTIONS.script.slice(0, 2), V.table);
  }
  const s = SETS[V.set[t]]; box.innerHTML = picker(t) + '<div id="setBody"><p class="note">Loading...</p></div>';
  try { await need([s.pack]); } catch { return $('#setBody') && failed($('#setBody')); }
  if (V.learn !== t || SETS[V.set[t]] !== s) return;
  const items = s.ids.map(id => ITEMS[id]); preload(items.map(i => i.a));
  const btn = `<button type="button" class="btn go" id="drillBtn"><b>Practise this set</b></button>`;
  if (t === 'kanji') $('#setBody').innerHTML = `<div class="posters">${items.map((it, i) => `<button type="button" data-lesson="${i}">${poster(it.id)}<span><b lang="ja">${it.kana}</b> ${it.ro}</span><span>${esc(it.en)}</span>${meterOf([it.id])}</button>`).join('')}</div>${btn}`;
  else $('#setBody').innerHTML = (t === 'phrase' ? `<p class="note">Tick a sentence once you can say it without looking. ${knownIds().length} of your ${S.set.goal} so far.</p>` : '') +
    `<ul class="list">${items.map(it => `<li>${sayBtn(it.a, t === 'phrase' ? it.show : it.kana, '')}<div><b class="kana" lang="ja">${esc(it.show)}</b>${it.show !== it.kana ? `<span lang="ja">${esc(it.kana)}</span>` : ''}<span>${esc(it.ro)}</span><span class="mean">${esc(it.en)}</span></div>${t === 'phrase' ? `<label class="know"><input type="checkbox" data-know="${esc(it.id)}" ${S.known[it.id]?.v ? 'checked' : ''}><span>By heart</span></label>` : ''}</li>`).join('')}</ul>${btn}`;
}
$('#learnTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { V.learn = b.dataset.v; renderLearn(); } });
$('#learnBody').addEventListener('change', e => {
  const { picker: type, know } = e.target.dataset;
  if (type) { V.set[type] = e.target.value; renderLearn(); }
  if (know) { S.known[know] = { v: e.target.checked, t: Date.now() }; save(); $('#setBody .note').textContent = `Tick a sentence once you can say it without looking. ${knownIds().length} of your ${S.set.goal} so far.`; }
});
$('#learnBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.parentElement.id === 'tableTabs') { V.table = b.dataset.v; renderLearn(); }
  else if (b.dataset.lesson) openLesson(V.set.kanji, +b.dataset.lesson);
  else if (b.id === 'drillBtn') { const ids = SETS[V.set[V.learn]].ids; startRound(ids, Math.min(20, Math.max(10, ids.length)), { mode: 'pick', dir: 'mix' }); }
});
function openDetail(id) {
  const it = ITEMS[id], s = S.stats[id], chars = [...(it.type === 'kanji' ? it.show : it.kana)].filter(c => STROKES[c]);
  const other = it.type === 'kana' ? (isKata(id) ? toHira(id) : toKata(id)) : '';
  $('#detailBody').innerHTML = `${it.type === 'phrase' ? `<p class="kana mid" lang="ja">${esc(it.show)}</p>` : `<div class="model${chars.length > 1 ? ' many' : ''}">${it.type === 'kanji' ? poster(id, true, true) : chars.map(modelSvg).join('')}</div>`}
    <div class="latin${it.ro.length > 14 ? ' long' : ''}">${esc(it.ro)}</div>${it.type === 'kana' ? `<p class="note">${isKata(id) ? 'Hiragana' : 'Katakana'}: <span class="kana" lang="ja">${other}</span></p>` : `<p class="answer"><span lang="ja">${esc(it.show)}${it.show !== it.kana ? ` (${esc(it.kana)})` : ''}</span><br>${esc(it.en)}</p>`}${it.type === 'kanji' && tipText(it) ? `<p>${esc(tipText(it))}</p>` : ''}
    <p class="note">${s?.n ? `Right ${s.c} of ${s.n} times` : 'Not practised yet'}</p>${sayBtn(it.a, it.type === 'phrase' ? it.show : it.kana)}
    <div class="actions"><button type="button" class="btn" data-replay="${esc(id)}">Replay</button><button type="button" class="btn" data-close>Close</button></div>`;
  if (!$('#detail').open) $('#detail').showModal();
  sayItem(it);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openDetail(b.dataset.open); });
$('#detail').addEventListener('click', e => {
  const r = e.target.closest('[data-replay]');
  if (r) openDetail(r.dataset.replay); else if (e.target.id === 'detail' || e.target.closest('[data-close]')) $('#detail').close();
});

/* ---------- kanji lessons: the picture sits under the strokes, and a slider fades one into the other ---------- */
let posterTimers = [];
function stopPoster() { posterTimers.forEach(clearTimeout); posterTimers = []; }
const lessonIds = () => SETS[V.L.set].ids, lessonItem = () => ITEMS[lessonIds()[V.L.i]];
function setMix(v) {
  $('#mix').value = v; const art = $('#lessonArt .art'); if (!art) return;
  art.style.opacity = v <= 50 ? 1 : 1 - (v - 50) / 50 * 0.97; $('#lessonArt .strokes').style.opacity = Math.min(1, v / 45);
}
function playPoster(fromPicture) {
  stopPoster();
  const k = lessonItem().id, art = !!KANJI_ART[k], draw = () => { $('#lessonArt').innerHTML = poster(k, true, !fromPicture || !art); setMix(fromPicture ? 50 : 100); };
  if (!fromPicture || !art) return draw();
  $('#lessonArt').innerHTML = poster(k); setMix(0);
  posterTimers.push(setTimeout(draw, 1100));
  for (let i = 1; i <= 20; i++) posterTimers.push(setTimeout(() => setMix(50 + i), 1500 + Math.min(5000, STROKES[k].length * 550) + i * 30));
}
function openLesson(set, i) { V.L = { set, i }; renderLesson(); show('lesson'); playPoster(true); }
function renderLesson() {
  const ids = lessonIds(), it = lessonItem(), s = SETS[V.L.set];
  $('#lessonName').textContent = s.g === 'Pictures' ? s.name : `${s.g} set ${s.id.split('-')[1]}`; $('#lessonNo').textContent = `${V.L.i + 1}/${ids.length}`;
  $('.mix').hidden = !KANJI_ART[it.id];
  const reads = (name, list) => list.length ? `<div><dt>${name}</dt><dd lang="ja">${list.map(r => `${r} <small>${toRomaji(r.replace(/[()]/g, ''))}</small>`).join('<br>')}</dd></div>` : '';
  $('#lessonInfo').innerHTML = `<h2><span class="kana" lang="ja">${it.id}</span> <span>${esc(it.en)}</span></h2>
    <p class="answer"><span lang="ja">${it.kana}</span> ${it.ro} ${sayBtn(it.a, it.kana)}</p>
    ${it.parts.length ? `<div class="parts">${it.parts.map(p => `<span><b class="kana" lang="ja">${p[0]}</b>${esc(p[1])}</span>`).join('<i>+</i>')}</div>` : ''}
    ${it.story ? `<p class="hook">${esc(it.story)}</p>` : '<p class="note hookless">No story for this one yet. Make up your own below.</p>'}
    <dl>${reads('Kun (Japanese reading)', it.kun)}${reads('On (Chinese reading)', it.on)}</dl>
    <ul class="list">${it.ex.map(([w, r, ro, en, a]) => `<li>${sayBtn(a, r, '')}<div><b class="kana" lang="ja">${esc(w)}</b><span><span lang="ja">${esc(r)}</span> ${esc(ro)}</span><span class="mean">${esc(en)}</span></div></li>`).join('')}</ul>
    <label for="ownTip">Your own story</label><textarea id="ownTip" rows="2" maxlength="200" placeholder="The stranger it is, the better it sticks">${esc(S.notes[it.id]?.x || '')}</textarea>`;
  $('#lessonPrev').disabled = !V.L.i; $('#lessonNext').textContent = V.L.i === ids.length - 1 ? `Practise these ${ids.length}` : 'Next kanji';
}
function step(n) {
  const ids = lessonIds();
  if (n > 0 && V.L.i === ids.length - 1) return startRound(ids, Math.max(10, ids.length), { mode: 'pick', dir: 'mix' });
  V.L.i = Math.max(0, V.L.i + n); renderLesson(); playPoster(true); scrollTo(0, 0);
}
$('#lessonBack').addEventListener('click', () => { V.learn = 'kanji'; V.set.kanji = V.L.set; go('learn'); });
$('#lessonPrev').addEventListener('click', () => step(-1));
$('#lessonNext').addEventListener('click', () => step(1));
$('#strokesBtn').addEventListener('click', () => playPoster(false));
$('#mix').addEventListener('input', e => { stopPoster(); if (!$('#lessonArt .anim')) $('#lessonArt').innerHTML = poster(lessonItem().id); setMix(+e.target.value); });
$('#lessonInfo').addEventListener('input', e => { S.notes[lessonItem().id] = { x: e.target.value.trim(), t: Date.now() }; save(); });
document.addEventListener('keydown', e => {
  if (screen !== 'lesson' || e.target.closest?.('textarea,input')) return;
  if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight' && V.L.i < lessonIds().length - 1) step(1);
});

/* ---------- tests ---------- */
const WHAT = [['hira', 'Hiragana'], ['kata', 'Katakana'], ['kanji', 'Kanji'], ['word', 'Words'], ['phrase', 'Phrases']];
const testLevels = w => w === 'hira' || w === 'kata' ? [['basic', 'Basic 46'], ['all', 'All 104']] : groupsOf(w).filter(g => g !== 'Pictures').map(g => [g, g]);
const best = key => S.tests[key] ? `Best ${S.tests[key].best}%` : 'Not taken yet';
const testKey = () => `${V.test.what}-${V.test.level}-${V.test.how}`;
function renderTest() {
  const t = V.test, lv = testLevels(t.what);
  if (!lv.some(l => l[0] === t.level)) t.level = lv[0][0];
  seg($('#testWhat'), WHAT, t.what); seg($('#testHow'), [['speak', 'Say it'], ['pick', 'Choose'], ['type', 'Type it']], t.how); seg($('#testLevel'), lv, t.level);
  seg($('#testCount'), [[10, '10'], [20, '20'], [50, '50'], [999, 'All']].filter(c => c[0] < 999 || ['hira', 'kata'].includes(t.what)), t.count);
  if (!$('#testCount [aria-pressed=true]')) { t.count = 20; return renderTest(); }
  $('#testNote').textContent = t.how === 'speak' ? 'You see the Japanese and say it out loud. On iPhone, use Safari. In the Claude app, use the microphone on your Japanese keyboard.'
    : t.what === 'phrase' && t.how === 'pick' ? 'You see the Japanese and choose its meaning.' : `You see the Japanese and ${t.how === 'pick' ? 'choose' : 'type'} its romaji. Answers come at the end.`;
  $('#testMic').hidden = t.how !== 'speak'; $('#testInfo').textContent = best(testKey());
  seg($('#jlptTabs'), ['N5', 'N4', 'N3'].map(x => [x, x]), V.jlpt);
  const n = INDEX.jlpt[V.jlpt], row = (k, name, info) => `<button type="button" data-section="${k}"><b>${name}</b><small>${info}</small><em>${best(`${V.jlpt}-${k}`)}</em></button>`;
  $('#jlptList').innerHTML = row('mini', 'Mini test', '26 questions, answers at the end') + row('K', 'Kanji & words', '20 new questions each time') + row('G', 'Grammar', `${n.G} questions`) + row('V', 'Vocabulary in context', `${n.V} questions`) + row('R', 'Reading', `${n.R} short texts`) + row('L', 'Listening', `${n.L} conversations`);
}
$('#test').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const p = b.parentElement.id, t = V.test;
  const k = { testWhat: 'what', testHow: 'how', testLevel: 'level', testCount: 'count' }[p];
  if (k) { t[k] = k === 'count' ? +b.dataset.v : b.dataset.v; renderTest(); }
  else if (p === 'jlptTabs') { V.jlpt = b.dataset.v; renderTest(); }
  else if (b.dataset.section) { const s = b.dataset.section; begin(b, [], () => startJlpt(V.jlpt, s, s === 'K' ? 20 : 99, s === 'mini').catch(() => { b.querySelector('small').textContent = 'Could not load. Tap to try again.'; })); }
  else if (b.id === 'testMic') openMicCheck();
  else if (b.id === 'testBtn') {
    const kana = ['hira', 'kata'].includes(t.what), sets = kana ? [] : setsOf(t.what).filter(s => s.g === t.level);
    begin(b, sets.map(s => s.pack), () => {
      const ids = kana ? kanaIds(ROWS.filter(r => t.level === 'all' || r.group === 'basic'), t.what) : uniq(sets.flatMap(s => s.ids));
      startRound(ids, Math.min(t.count, ids.length), { mode: t.how, dir: kana || t.what === 'phrase' ? 'fwd' : 'read', furi: 'hide', exam: true, key: testKey(), name: `${WHAT.find(w => w[0] === t.what)[1]} test` });
    });
  }
});

/* ---------- plan: the learner's own dates ---------- */
const DAY = 864e5, date = s => new Date(s + 'T00:00:00'), daysTo = s => Math.round((date(s) - date(today())) / DAY);
const nice = s => date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const rowsKana = ids => ROWS.filter(r => ids.includes(r.id));
const STAGES = [
  { by: '2026-12-29', name: 'Hiragana sa, ta, na, ha', ids: () => kanaIds(rowsKana(['sa', 'ta', 'na', 'ha']), 'hira'), kana: true },
  { by: '2027-01-10', name: 'All hiragana and katakana', ids: () => kanaIds(ROWS, 'both'), kana: true },
  { by: '2027-03-31', name: 'N5 words and kanji', lv: 'n5' }, { by: '2027-06-13', name: 'N4 words and kanji', lv: 'n4' },
  { by: '2027-07-03', name: 'JLPT-style practice', test: true }];
const EXAM = '2027-07-04', LEARNED = 2;
const levelIds = (type, lv) => setsOf(type).filter(s => s.g === lv.toUpperCase()).flatMap(s => s.ids);
const progress = st => { const ids = st.ids ? st.ids() : [...levelIds('word', st.lv), ...levelIds('kanji', st.lv)]; return [ids.filter(id => level(id) >= LEARNED).length, ids.length]; };
let todo = [];
async function renderPlan() {
  renderSaved();
  const left = daysTo(EXAM), known = knownIds().length, goal = S.set.goal;
  $('#countdown').innerHTML = left > 0 ? `<b>${left}</b> days to JLPT N4` : left === 0 ? '<b>Today</b> is JLPT N4. You can do this.' : 'JLPT N4 was on 4 July 2027';
  try { await need(['words-n5', 'kanji-n5', 'words-n4', 'kanji-n4', 'phrases']); } catch { return failed($('#todayList')); }
  if (screen !== 'plan') return;
  const pr = STAGES.map(s => s.test ? null : progress(s)), done = pr.map(p => p && p[0] >= p[1]);
  const now = STAGES.findIndex((s, i) => daysTo(s.by) >= 0 && !done[i]), st = STAGES[now];
  todo = [];
  const per = (n, by) => Math.ceil(n / Math.max(1, daysTo(by) + 1));
  const fresh = (ids, n) => { const un = ids.filter(id => level(id) < LEARNED).sort((a, b) => level(b) - level(a)); return un.slice(0, n); };
  if (st?.kana) {
    const ids = fresh(st.ids(), 999), n = Math.min(ids.length, Math.max(10, per(ids.length, st.by)));
    todo.push({ t: `Learn ${n} kana`, d: ids.slice(0, 12).join(' ') + (ids.length > 12 ? ' ...' : ''), run: () => startRound(ids.slice(0, n), Math.max(10, n), { mode: 'pick', dir: 'mix' }) });
  } else if (st?.lv) for (const [type, name] of [['word', 'words'], ['kanji', 'kanji']]) {
    const all = levelIds(type, st.lv), open = all.filter(id => level(id) < LEARNED).length; if (!open) continue;
    const n = Math.min(open, per(open, st.by)), ids = fresh(all, n);
    todo.push({ t: `Learn ${n} ${n === 1 && type === 'word' ? 'word' : name}`, d: ids.slice(0, 5).map(id => `${ITEMS[id].show} ${ITEMS[id].ro}`).join(', ') + (n > 5 ? ' ...' : ''), run: () => startRound(ids, Math.max(10, n), { mode: 'pick', dir: 'mix' }) });
  } else if (st?.test) todo.push({ t: 'Take an N4 mini test', d: '26 questions, then review what you missed', run: () => startJlpt('N4', 'mini', 26, true) });
  const nextSay = setsOf('phrase').flatMap(s => s.ids).filter(id => !S.known[id]?.v), sDays = Math.max(1, daysTo('2027-06-13') + 1), sn = Math.max(0, Math.ceil((goal - known) / sDays));
  if (sn && nextSay.length) todo.push({ t: `Memorise ${sn} ${sn === 1 ? 'sentence' : 'sentences'}`, d: `${ITEMS[nextSay[0]].show} ${ITEMS[nextSay[0]].ro}`, go: 'Open', run: () => { V.learn = 'phrase'; V.set.phrase = setsOf('phrase').find(s => s.ids.includes(nextSay[0])).id; go('learn'); } });
  const weak = Object.keys(S.stats).filter(id => ITEMS[id] && S.stats[id].b < 4 && S.stats[id].t < Date.now() - 12 * 36e5).sort((a, b) => S.stats[a].b - S.stats[b].b).slice(0, 20);
  for (const t of ['kana', 'word', 'kanji', 'phrase']) { const ids = weak.filter(id => ITEMS[id].type === t); if (ids.length >= 5) { todo.push({ t: `Review ${ids.length} from before`, d: 'The ones you know least', run: () => startRound(ids, ids.length, { mode: 'pick', dir: 'mix' }) }); break; } }
  const said = kanaIds(ROWS.filter(r => r.group === 'basic'), 'hira').filter(id => S.stats[id]);
  if (said.length >= 5) todo.push({ t: 'Say 10 kana out loud', d: 'Speaking check with your microphone', run: () => startRound(said, 10, { mode: 'speak' }) });
  $('#todayCount').textContent = `${S.days[today()] || 0} answers today`;
  $('#todayList').innerHTML = todo.map((x, i) => `<li><div><b>${x.t}</b><small>${esc(x.d)}</small></div><button type="button" class="btn" data-todo="${i}">${x.go || 'Start'}</button></li>`).join('');
  $('#stages').innerHTML = STAGES.map((s, i) => { const p = pr[i], late = daysTo(s.by) < 0 && !done[i] && p; return `<li class="${i === now ? 'now' : ''}"><time>${nice(s.by)}</time><div><b>${s.name}</b><small>${p ? `${p[0]} of ${p[1]} learned` : best('N4-mini')}${late ? ', date passed' : done[i] ? ', done' : ''}</small>${p ? `<span class="track"><i style="width:${p[0] / p[1] * 100}%"></i></span>` : ''}</div></li>`; }).join('') + `<li><time>${nice(EXAM)}</time><div><b>JLPT N4</b><small>Sunday</small></div></li>`;
  seg($('#goalSeg'), [100, 150, 200].map(n => [n, n]), goal);
  $('#sayText').textContent = `${known} of ${goal} known by heart. ${known >= goal ? 'Target reached.' : `That is about ${sn} a day until 13 June.`}`; $('#sayBar').style.width = Math.min(100, known / goal * 100) + '%';
}
$('#plan').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.todo) todo[+b.dataset.todo].run();
  else if (b.parentElement.id === 'goalSeg') { S.set.goal = +b.dataset.v; save(); renderPlan(); }
  else if (b.id === 'pomoBtn') { if (P.end) P = { end: 0, rest: false }; else P = { end: Date.now() + 25 * 6e4, rest: false }; tick(); }
});
/* where progress is kept */
const SAVED = { local: 'Saved in this browser only.', on: '', late: 'Saved in this browser. The online copy could not be reached and will be tried again.', badkey: 'GitHub did not accept the key. It may have expired. Your progress is still saved in this browser.', noscope: 'The key works, but it needs the "gist" box ticked. Your progress is still saved in this browser.' };
function renderSaved() {
  const s = syncNote.state, linked = !!hub()?.key, time = syncNote.at ? `, last at ${new Date(syncNote.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : '';
  $('#saveText').textContent = s === 'on' ? (window.claude ? `Saved to your Claude account${time}.` : `Saved to your GitHub account${time}.`) : SAVED[s];
  $('#hubBox').hidden = !!window.claude; $('#hubForm').hidden = linked && !['badkey', 'noscope'].includes(s); $('#hubOff').hidden = !linked;
}
window.onSync = () => screen === 'plan' && renderSaved();
const refreshMain = () => MAIN.includes(screen) && screen !== 'learn' && RENDER[screen]();
$('#hubForm').addEventListener('submit', async e => {
  e.preventDefault(); const key = $('#hubKey').value.trim(); if (!key) return;
  setHub({ key }); $('#hubKey').value = ''; $('#saveText').textContent = 'Connecting...';
  await connect(refreshMain); renderSaved();
});
$('#hubOff').addEventListener('click', () => { setHub(null); cloud = null; syncNote.at = 0; told('local'); renderSaved(); });
$('#codeCopy').addEventListener('click', async () => {
  const code = packCode();
  try { await navigator.clipboard.writeText(code); $('#codeNote').textContent = 'Copied. Paste it in the other place.'; }
  catch { $('#codeBox').value = code; $('#codeBox').select(); $('#codeNote').textContent = 'Select all of the code above and copy it.'; }
});
$('#codeUse').addEventListener('click', () => { const ok = useCode($('#codeBox').value); if (ok) { $('#codeBox').value = ''; renderPlan(); } $('#codeNote').textContent = ok ? 'Added.' : 'That code is not complete. Copy it again and paste all of it.'; });
let P = { end: 0, rest: false };
function tick() {
  const s = Math.max(0, Math.round((P.end - Date.now()) / 1000));
  if (P.end && !s) { beep(P.rest ? [523, 784] : [784, 659, 523]); P = P.rest ? { end: 0, rest: false } : { end: Date.now() + 5 * 6e4, rest: true }; return tick(); }
  $('#pomoTime').textContent = P.end ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '25:00';
  $('#pomoName').textContent = !P.end ? '25 minutes of study, then a 5 minute break' : P.rest ? 'Break' : 'Focus'; $('#pomoBtn').textContent = P.end ? 'Stop' : 'Start';
}
setInterval(() => P.end && tick(), 1000);

/* ---------- start, or pick up where a page update interrupted ---------- */
const RENDER = { practice: renderPractice, learn: renderLearn, test: renderTest, plan: renderPlan };
function go(name) { show(name); RENDER[name](); }
$('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.nav); });
async function start(d) {
  try { useIndex(await getJson('data/index.json')); } catch { $('#loading').textContent = 'The lessons did not load. Check your connection and reload.'; return; }
  greet = shuffle(INDEX.greet)[0]; preload([greet[3]]); $('#loading').hidden = true;
  if (d?.V) Object.assign(V, d.V); if (d?.P) P = d.P; tick();
  try {
    if (d?.Q && ['quiz', 'results'].includes(d.screen)) { await need(d.Q.packs); Q = d.Q; if (d.screen === 'quiz') { if (Q.mode === 'speak') loadReadings(); show('quiz'); renderCard(); } else { renderResults(); show('results'); } }
    else if (d?.screen === 'lesson') { await need([SETS[V.L.set].pack]); openLesson(V.L.set, V.L.i); }
    else go(MAIN.includes(d?.screen) ? d.screen : 'practice');
  } catch { go('practice'); }
  connect(refreshMain);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ screen, Q, V, P }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
