// The three main screens: Practice, Learn, Test. Plus character lessons.
const OPTIONS = {
  practice: [['sound', 'Pinyin'], ['word', 'Words'], ['char', 'Characters'], ['phrase', 'Phrases']],
  mode: [['pick', 'Choose'], ['type', 'Type'], ['write', 'Write'], ['listen', 'Listen'], ['speak', 'Speak']],
  hint: [['full', 'Meaning + pinyin'], ['en', 'Meaning only']], top: [['show', 'Shown'], ['hide', 'Hidden']], tones: [['free', 'Optional'], ['need', 'Required']],
  count: [[5, '5'], [10, '10'], [20, '20'], [40, '40']], voice: [['built', 'Built-in'], ['device', 'My device']],
};
const modesFor = p => OPTIONS.mode.filter(m => p === 'sound' ? ['listen', 'type', 'speak'].includes(m[0]) : p !== 'phrase' || m[0] !== 'write');
const dirOptions = () => S.set.practice === 'phrase' ? [['fwd', 'To English'], ['rev', 'To Chinese'], ['mix', 'Mixed']] : [['fwd', 'Meaning'], ['read', 'Pinyin'], ['rev', 'Chinese'], ['mix', 'Mixed']];
const seg = (el, opts, value) => el.innerHTML = opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(value)}">${t}</button>`).join('');
const V = { learn: 'sound', set: { char: 'p-nature', word: 'w1-1', phrase: 'f-greet' }, test: { what: 'char', how: 'pick', level: 'HSK 1', count: 20 }, hsk: '1', L: null };
const setsOf = type => INDEX[type].map(s => SETS[s.id]);
const groupsOf = type => uniq(INDEX[type].map(s => s.g));
const failed = el => el.innerHTML = '<p class="note">That did not load. Check your connection and try again.</p>';

/* ---------- practice ---------- */
let greet = null;
const chosen = () => { const p = S.set.practice; return S.set.sel[p].map(id => SETS[id]).filter(s => s?.type === p); };
const packsFor = (sets, mode) => [...sets.map(s => s.pack), ...(mode === 'write' ? sets.flatMap(s => s.cp || []).map(n => 'chars-' + n) : [])].filter(Boolean);
const UNIT = { sound: 'sounds', word: 'words', char: 'characters', phrase: 'phrases' };
function renderPractice() {
  const s = S.set, p = s.practice, modes = modesFor(p);
  if (!modes.some(m => m[0] === s.mode)) s.mode = modes[0][0];
  if (!dirOptions().some(d => d[0] === s.dir)) s.dir = 'fwd';
  $('#soundBtn').innerHTML = ICON(s.sound ? 'sound' : 'mute'); $('#soundBtn').setAttribute('aria-label', s.sound ? 'Turn automatic sound off' : 'Turn automatic sound on');
  showGreet(); sway();
  $('#homeDaruma').innerHTML = panda(!!S.days[today()], false);
  $('#tally').innerHTML = `<div><dt>Day streak</dt><dd>${streak()}</dd></div><div><dt>Bamboo</dt><dd>${S.bamboo}</dd></div>`;
  document.querySelectorAll('#setup [data-k]').forEach(el => { const k = el.dataset.k; seg(el, k === 'dir' ? dirOptions() : k === 'mode' ? modes : OPTIONS[k], s[k]); });
  $('#dirField').hidden = s.mode !== 'pick'; $('#hintField').hidden = s.mode !== 'write'; $('#toneField').hidden = s.mode !== 'type' || p === 'sound';
  $('#topField').hidden = !((p === 'word' || p === 'phrase') && ['pick', 'speak'].includes(s.mode)) || (s.mode === 'pick' && ['read', 'rev'].includes(s.dir));
  $('#voiceField').hidden = !voice;
  $('#modeNote').textContent = { listen: 'You hear it, then choose what it was. No sound? Turn the volume up and silent mode off.', speak: 'You see it, say it out loud, and your phone checks it.',
    type: p === 'sound' ? 'You hear it, then type it with its tone: ma3 or mǎ.' : 'Type pinyin as ni3 hao3 or nǐ hǎo. Use v for ü.' }[s.mode] || '';
  renderPool(); renderStart(); renderSaved();
}
function renderPool() {
  const p = S.set.practice, sel = S.set.sel[p], groups = groupsOf(p), g = groups.includes(S.set.tab[p]) ? S.set.tab[p] : groups[0]; S.set.tab[p] = g;
  $('#quick').innerHTML = `<button type="button" class="link" data-quick="group">All of ${g}</button><button type="button" class="link" data-quick="none">Clear</button>`;
  const title = s => p === 'sound' ? `<b>${s.name}</b><small>${s.items.map(x => x[1]).join(' ')}</small>` : `<b${p === 'char' && g !== 'Pictures' ? ' class="han" lang="zh-CN"' : ''}>${s.name}</b><small>${s.eg ? `<span lang="zh-CN">${s.eg}</span>` : `${s.n} ${UNIT[p]}`}</small>`;
  $('#pool').innerHTML = `<div class="seg wrap tabs" data-tabs>${groups.map(x => `<button type="button" data-tab="${x}" aria-pressed="${x === g}">${x}</button>`).join('')}</div><div class="rows sets">${setsOf(p).filter(s => s.g === g).map(s => `<button type="button" data-set="${s.id}" aria-pressed="${sel.includes(s.id)}">${title(s)}${s.ids.length ? meterOf(s.ids) : ''}</button>`).join('')}</div>`;
}
function renderStart() {
  const n = chosen().reduce((a, s) => a + (s.n || s.ids.length), 0);
  $('#startBtn').disabled = !n; $('#startInfo').textContent = n ? `${S.set.count} cards from ${n}` : 'Pick at least one set';
}
$('#setup').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const s = S.set, p = s.practice, k = b.parentElement.dataset.k;
  if (k) s[k] = k === 'count' ? +b.dataset.v : b.dataset.v;
  else if (b.dataset.tab) s.tab[p] = b.dataset.tab;
  else if (b.dataset.set) { const id = b.dataset.set, l = s.sel[p]; s.sel[p] = l.includes(id) ? l.filter(x => x !== id) : [...l, id]; }
  else if (b.dataset.quick) { const q = b.dataset.quick; s.sel[p] = q === 'none' ? [] : uniq([...s.sel[p], ...setsOf(p).filter(x => x.g === s.tab[p]).map(x => x.id)]); }
  save(); renderPractice();
});
// Loads what a round needs, showing it on the button that was tapped.
async function begin(btn, names, run) {
  btn.disabled = true; btn.classList.add('loading');
  try { await Promise.all([need(names), loadReadings()]); await run(); } catch { const o = btn.querySelector('span') || btn; o.textContent = 'Could not load. Tap to try again.'; }
  btn.disabled = false; btn.classList.remove('loading');
}
$('#startBtn').addEventListener('click', e => { const c = chosen(); begin(e.currentTarget, packsFor(c, S.set.mode), () => startRound(uniq(c.flatMap(s => s.ids)), S.set.count)); });
$('#soundBtn').addEventListener('click', () => { S.set.sound = !S.set.sound; save(); renderPractice(); if (S.set.sound && greet) play(greet[3], greet[0]); });
$('#greetBtn').addEventListener('click', () => { if (greet) { doll.v += 90; play(greet[3], greet[0]); } });
const showGreet = () => { if (greet) { $('#hiHan').textContent = greet[0]; $('#hiEn').textContent = `${greet[1]} ${greet[2]}`; } };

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
  clearTimeout(sure); sure = 0; S.stats = {}; S.known = {}; S.tests = {}; S.days = {}; S.bamboo = 0; S.wiped = Date.now(); save(); push(); b.textContent = 'Progress erased'; renderPractice();
});

/* ---------- learn ---------- */
const picker = type => `<label class="pickset"><span>Set</span><select data-picker="${type}">${groupsOf(type).map(g => `<optgroup label="${g}">${setsOf(type).filter(s => s.g === g).map(s => `<option value="${s.id}" ${s.id === V.set[type] ? 'selected' : ''}>${/^(HSK|Older)/.test(g) ? `${g} ${type === 'char' ? `set ${s.id.split('-')[1]}: ${s.name}` : s.name.toLowerCase()}` : s.name}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
const knownIds = () => Object.keys(S.known).filter(id => S.known[id].v);
async function renderLearn() {
  seg($('#learnTabs'), [['sound', 'Pinyin'], ['char', 'Characters'], ['word', 'Words'], ['phrase', 'Phrases'], ['tips', 'Tips']], V.learn);
  const t = V.learn, box = $('#learnBody'); $('#tips').hidden = t !== 'tips'; box.hidden = t === 'tips';
  if (t === 'tips') return;
  if (t === 'sound') {
    box.innerHTML = '<p class="note">Tap a sound to hear it and see the shape of its tone.</p>' + groupsOf('sound').map(g => `<h3>${g === 'Starts' ? 'How syllables start' : g === 'Endings' ? 'How syllables end' : 'Tones'}</h3>${setsOf('sound').filter(s => s.g === g).map(s => `<div class="soundset"><b>${s.name}</b><p>${esc(s.note)}</p><div class="grid">${s.ids.map(id => `<button type="button" data-open="${id}">${toneSvg(toneOf(ITEMS[id].n[0]))}<b>${ITEMS[id].ro}</b>${meterOf([id])}</button>`).join('')}</div></div>`).join('')}`).join('');
    return preload(setsOf('sound').flatMap(s => s.items.map(x => x[2])));
  }
  const s = SETS[V.set[t]]; box.innerHTML = picker(t) + '<div id="setBody"><p class="note">Loading...</p></div>';
  try { await need([s.pack]); } catch { return $('#setBody') && failed($('#setBody')); }
  if (V.learn !== t || SETS[V.set[t]] !== s) return;
  const items = s.ids.map(id => ITEMS[id]); preload(items.map(i => i.a));
  const btn = `<button type="button" class="btn go" id="drillBtn"><b>Practise this set</b></button>`;
  if (t === 'char') $('#setBody').innerHTML = `<div class="posters">${items.map((it, i) => `<button type="button" data-lesson="${i}">${poster(it.id)}<span><b>${it.ro}</b></span><span>${esc(it.en)}</span>${meterOf([it.id])}</button>`).join('')}</div>${btn}`;
  else $('#setBody').innerHTML = (t === 'phrase' ? `<p class="note">Tick a sentence once you can say it without looking. ${knownIds().length} so far.</p>` : '') +
    `<ul class="list">${items.map(it => `<li>${sayBtn(it.a, it.show, '')}<div><b class="han" lang="zh-CN">${esc(it.show)}</b><span>${esc(it.ro)}</span><span class="mean">${esc(it.en)}</span></div>${t === 'phrase' ? `<label class="know"><input type="checkbox" data-know="${esc(it.id)}" ${S.known[it.id]?.v ? 'checked' : ''}><span>By heart</span></label>` : ''}</li>`).join('')}</ul>${btn}`;
}
$('#learnTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { V.learn = b.dataset.v; renderLearn(); } });
$('#learnBody').addEventListener('change', e => {
  const { picker: type, know } = e.target.dataset;
  if (type) { V.set[type] = e.target.value; renderLearn(); }
  if (know) { S.known[know] = { v: e.target.checked, t: Date.now() }; save(); $('#setBody .note').textContent = `Tick a sentence once you can say it without looking. ${knownIds().length} so far.`; }
});
$('#learnBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.lesson) openLesson(V.set.char, +b.dataset.lesson);
  else if (b.id === 'drillBtn') { const ids = SETS[V.set[V.learn]].ids; startRound(ids, Math.min(20, Math.max(10, ids.length)), { mode: 'pick', dir: 'mix' }); }
});
function openDetail(id) {
  const it = ITEMS[id], s = S.stats[id], sound = it.type === 'sound', drawn = !sound && it.type !== 'phrase' && canWrite(it), chars = han(it);
  $('#detailBody').innerHTML = `${sound ? `<div class="bigtone">${toneSvg(toneOf(it.n[0]))}</div>` : !drawn ? `<p class="han mid" lang="zh-CN">${esc(it.show)}</p>` : `<div class="model${chars.length > 1 ? ' many' : ''}">${it.type === 'char' ? poster(id, true, true) : chars.map(modelSvg).join('')}</div>`}
    <div class="latin${it.ro.length > 14 ? ' long' : ''}">${esc(it.ro)}</div>${sound ? `<p class="note">Tone ${toneOf(it.n[0])}. You can type it as ${it.n[0]}.</p>` : `<p class="answer">${drawn ? `<span class="han" lang="zh-CN">${esc(it.show)}</span><br>` : ''}${esc(it.en)}</p>`}${it.type === 'char' && tipText(it) ? `<p>${esc(tipText(it))}</p>` : ''}
    <p class="note">${s?.n ? `Right ${s.c} of ${s.n} times` : 'Not practised yet'}</p>${sayBtn(it.a, sound ? '' : it.show)}
    <div class="actions"><button type="button" class="btn" data-replay="${esc(id)}">Replay</button><button type="button" class="btn" data-close>Close</button></div>`;
  if (!$('#detail').open) $('#detail').showModal();
  sayItem(it);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openDetail(b.dataset.open); });
$('#detail').addEventListener('click', e => {
  const r = e.target.closest('[data-replay]');
  if (r) openDetail(r.dataset.replay); else if (e.target.id === 'detail' || e.target.closest('[data-close]')) $('#detail').close();
});

/* ---------- character lessons: the picture sits under the strokes, and a slider fades one into the other ---------- */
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
  const ids = lessonIds(), it = lessonItem(), s = SETS[V.L.set], line = (name, v) => v ? `<div><dt>${name}</dt><dd>${v}</dd></div>` : '';
  $('#lessonName').textContent = s.g === 'Pictures' ? s.name : `${s.g} set ${s.id.split('-')[1]}`; $('#lessonNo').textContent = `${V.L.i + 1}/${ids.length}`;
  $('.mix').hidden = !KANJI_ART[it.id];
  $('#lessonInfo').innerHTML = `<h2><span class="han" lang="zh-CN">${it.id}</span> <span>${esc(it.en)}</span></h2>
    <p class="answer">${toneSvg(toneOf(it.n[0]))}<b>${it.ro}</b> ${sayBtn(it.a, it.id)}</p>
    ${it.parts.length ? `<div class="parts">${it.parts.map(p => `<span><b class="han" lang="zh-CN">${p[0]}</b>${esc(p[1])}</span>`).join('<i>+</i>')}</div>` : ''}
    ${it.story ? `<p class="hook">${esc(it.story)}</p>` : '<p class="note hookless">No story for this one yet. Make up your own below.</p>'}
    <dl>${line('Also read', it.also.map(markOf).join(', '))}${line('Traditional', it.trad.length ? `<span class="han" lang="zh-TW">${it.trad.join(' ')}</span>` : '')}${line('Strokes', STROKES[it.id].length)}</dl>
    ${it.ex.length ? `<ul class="list">${it.ex.map(([w, ro, en, a]) => `<li>${sayBtn(a, w, '')}<div><b class="han" lang="zh-CN">${esc(w)}</b><span>${esc(ro)}</span><span class="mean">${esc(en)}</span></div></li>`).join('')}</ul>` : ''}
    <label for="ownTip">Your own story</label><textarea id="ownTip" rows="2" maxlength="200" placeholder="The stranger it is, the better it sticks">${esc(S.notes[it.id]?.x || '')}</textarea>`;
  $('#lessonPrev').disabled = !V.L.i; $('#lessonNext').textContent = V.L.i === ids.length - 1 ? `Practise these ${ids.length}` : 'Next character';
}
function step(n) {
  const ids = lessonIds();
  if (n > 0 && V.L.i === ids.length - 1) return startRound(ids, Math.max(10, ids.length), { mode: 'pick', dir: 'mix' });
  V.L.i = Math.max(0, V.L.i + n); renderLesson(); playPoster(true); scrollTo(0, 0);
}
$('#lessonBack').addEventListener('click', () => { V.learn = 'char'; V.set.char = V.L.set; go('learn'); });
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
const WHAT = [['sound', 'Pinyin'], ['char', 'Characters'], ['word', 'Words'], ['phrase', 'Phrases']], HSK = ['1', '2', '3', '4', '5', '6', '7-9'];
const testLevels = w => groupsOf(w).filter(g => g !== 'Pictures').map(g => [g, g]);
const best = key => S.tests[key] ? `Best ${S.tests[key].best}%` : 'Not taken yet';
const testKey = () => `${V.test.what}-${V.test.level}-${V.test.how}`;
function renderTest() {
  const t = V.test, lv = testLevels(t.what), sound = t.what === 'sound';
  if (!lv.some(l => l[0] === t.level)) t.level = lv[0][0];
  seg($('#testWhat'), WHAT, t.what); seg($('#testHow'), [['speak', 'Say it'], ['pick', sound ? 'Listen' : 'Choose'], ['type', 'Type it']], t.how); seg($('#testLevel'), lv, t.level); seg($('#testCount'), [[10, '10'], [20, '20'], [50, '50']], t.count);
  $('#testNote').textContent = t.how === 'speak' ? 'You see it and say it out loud. On iPhone, use Safari.' : sound ? `You hear a sound and ${t.how === 'pick' ? 'choose' : 'type'} it. The tone has to be right.`
    : t.what === 'phrase' && t.how === 'pick' ? 'You see the Chinese and choose its meaning.' : `You see the Chinese and ${t.how === 'pick' ? 'choose its pinyin. Watch the tones.' : 'type its pinyin. Tones have to be right.'} Answers come at the end.`;
  $('#testMic').hidden = t.how !== 'speak'; $('#testInfo').textContent = best(testKey());
  seg($('#hskTabs'), HSK.map(x => [x, x]), V.hsk);
  const n = INDEX.hsk[V.hsk], row = (k, name, info) => `<button type="button" data-section="${k}"><b>${name}</b><small>${info}</small><em>${best(`hsk${V.hsk}-${k}`)}</em></button>`;
  $('#hskList').innerHTML = row('mini', 'Mini test', '22 questions, answers at the end') + row('K', 'Words', '20 new questions each time') + row('G', 'Grammar', `${n.G} questions`) + row('V', 'Vocabulary in context', `${n.V} questions`) + row('R', 'Reading', `${n.R} short texts`) + row('L', 'Listening', `${n.L} conversations`);
}
$('#test').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const p = b.parentElement.id, t = V.test;
  const k = { testWhat: 'what', testHow: 'how', testLevel: 'level', testCount: 'count' }[p];
  if (k) { t[k] = k === 'count' ? +b.dataset.v : b.dataset.v; renderTest(); }
  else if (p === 'hskTabs') { V.hsk = b.dataset.v; renderTest(); }
  else if (b.dataset.section) { const s = b.dataset.section; begin(b, [], () => startHsk(V.hsk, s, s === 'K' ? 20 : 99, s === 'mini').catch(() => { b.querySelector('small').textContent = 'Could not load. Tap to try again.'; })); }
  else if (b.id === 'testMic') openMicCheck();
  else if (b.id === 'testBtn') {
    const sets = setsOf(t.what).filter(s => s.g === t.level);
    begin(b, packsFor(sets), () => {
      const ids = uniq(sets.flatMap(s => s.ids));
      startRound(ids, Math.min(t.count, ids.length), { mode: t.how, dir: t.what === 'phrase' ? 'fwd' : 'read', top: 'hide', tones: 'need', exam: true, key: testKey(), name: `${WHAT.find(w => w[0] === t.what)[1]} test` });
    });
  }
});

/* where progress is kept */
const SAVED = { local: 'Saved in this browser only.', on: '', late: 'Saved in this browser. The online copy could not be reached and will be tried again.', badkey: 'GitHub did not accept the key. It may have expired. Your progress is still saved in this browser.', noscope: 'The key works, but it needs the "gist" box ticked. Your progress is still saved in this browser.' };
function renderSaved() {
  const s = syncNote.state, linked = !!hub()?.key, time = syncNote.at ? `, last at ${new Date(syncNote.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : '';
  $('#saveText').textContent = s === 'on' ? `Saved to your GitHub account${time}.` : SAVED[s];
  $('#hubForm').hidden = linked && !['badkey', 'noscope'].includes(s); $('#hubOff').hidden = !linked;
}
window.onSync = () => screen === 'practice' && renderSaved();
const refreshMain = () => MAIN.includes(screen) && screen !== 'learn' && RENDER[screen]();
$('#hubForm').addEventListener('submit', async e => {
  e.preventDefault(); const key = $('#hubKey').value.trim(); if (!key) return;
  setHub({ key }); $('#hubKey').value = ''; $('#saveText').textContent = 'Connecting...';
  await connect(refreshMain); renderSaved();
});
$('#hubOff').addEventListener('click', () => { setHub({ off: true }); cloud = null; syncNote.at = 0; told('local'); renderSaved(); });
$('#codeCopy').addEventListener('click', async () => {
  const code = packCode();
  try { await navigator.clipboard.writeText(code); $('#codeNote').textContent = 'Copied. Paste it in the other place.'; }
  catch { $('#codeBox').value = code; $('#codeBox').select(); $('#codeNote').textContent = 'Select all of the code above and copy it.'; }
});
$('#codeUse').addEventListener('click', () => { const ok = useCode($('#codeBox').value); if (ok) { $('#codeBox').value = ''; renderPractice(); } $('#codeNote').textContent = ok ? 'Added.' : 'That code is not complete. Copy it again and paste all of it.'; });
/* ---------- start ---------- */
const RENDER = { practice: renderPractice, learn: renderLearn, test: renderTest };
function go(name) { show(name); RENDER[name](); }
$('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.nav); });
(async () => {
  try { useIndex(await getJson('data/index.json')); } catch { $('#loading').textContent = 'The lessons did not load. Check your connection and reload.'; return; }
  greet = shuffle(INDEX.greet)[0]; preload([greet[3]]); $('#loading').hidden = true; go('practice');
  connect(refreshMain);
})();
