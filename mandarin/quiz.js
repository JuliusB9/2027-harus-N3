// Rounds, tests and handwriting.
let screen = 'practice', Q = null, autoNext = 0, cheerTimer = 0;
const MAIN = ['practice', 'learn', 'test'], SCREENS = [...MAIN, 'quiz', 'results', 'lesson'];
function show(name) {
  screen = name; clearTimeout(autoNext); stopPoster(); stopMic(); hush();
  for (const id of SCREENS) $('#' + id).hidden = id !== name;
  $('#nav').hidden = !MAIN.includes(name);
  document.querySelectorAll('#nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.nav === name));
  scrollTo(0, 0);
}

/* ---------- drawings ---------- */
// The panda sleeps until you've studied today, and gets its bamboo when you do well.
const eye = (x, side, on) => `<g class="eye"><ellipse cx="${x}" cy="100" rx="25" ry="30" fill="#16241c" transform="rotate(${side * 24} ${x} 100)"/>${on
  ? `<circle cx="${x - side * 2}" cy="99" r="13" fill="#fff"/><g class="pupil"><circle cx="${x - side * 2}" cy="100" r="8" fill="#16241c"/><circle cx="${x - side * 2 + 3}" cy="96" r="2.600" fill="#fff"/></g>`
  : `<path d="M${x - side * 2 - 12} 99q12 10 24 0" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/>`}</g>`;
const stalk = `<path d="M184 226 206 128" stroke="#3f9a55" stroke-width="15" stroke-linecap="round"/><path d="m189 204 13 3M197 169l13 3" stroke="#2a7440" stroke-width="4" stroke-linecap="round"/><path d="M205 134c-2-22 8-34 26-40 3 18-6 34-26 40ZM204 140c-20-6-30-18-30-36 18 3 30 16 30 36Z" fill="#6cc46b"/>`;
const panda = (awake, prize) => `<svg viewBox="0 0 240 236" aria-hidden="true">
  <circle cx="54" cy="42" r="27" fill="#16241c"/><circle cx="186" cy="42" r="27" fill="#16241c"/><circle cx="54" cy="44" r="12" fill="#3d5145"/><circle cx="186" cy="44" r="12" fill="#3d5145"/>
  <g clip-path="url(#body-clip)">
    <path d="M0 0h240v240H0z" fill="#fff"/><path d="M200 8c24 70 10 168-54 232h96V0Z" fill="#dfe9e2"/>
    <path d="M0 158q120 34 240 0v82H0Z" fill="#16241c"/><path d="M196 164q24-2 44-8v84h-76q28-34 32-76Z" fill="#0b140f"/>
    <path d="M70 240c-4-36 14-60 50-60s54 24 50 60Z" fill="#fff"/>
    <path d="M18 168q102 30 204 0v18q-102 30-204 0Z" fill="#d9272e"/>
  </g>
  <circle cx="120" cy="197" r="13" fill="#ffc91f" stroke="#a5161f" stroke-width="3"/><path d="M120 194v9" stroke="#a5161f" stroke-width="4" stroke-linecap="round"/>
  ${eye(80, 1, awake)}${eye(160, -1, awake)}
  <ellipse cx="50" cy="136" rx="13" ry="8" fill="#ffb3b0"/><ellipse cx="190" cy="136" rx="13" ry="8" fill="#ffb3b0"/>
  <ellipse cx="120" cy="122" rx="12" ry="8" fill="#16241c"/><path d="M120 130v6M104 137q8 10 16 0 8 10 16 0" fill="none" stroke="#16241c" stroke-width="4" stroke-linecap="round"/>
  <g class="prize${prize ? '' : ' off'}">${stalk}</g><ellipse cx="196" cy="188" rx="20" ry="16" fill="#16241c" transform="rotate(-24 196 188)"/>
</svg>`;
function mood(el, cls) { el.classList.remove('ok', 'no'); void el.offsetWidth; if (cls) el.classList.add(cls); }
const inkPath = s => s.length === 1 ? `M${s[0]}l.1 .1` : 'M' + s.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L');
function modelStrokes(ch, cls, animate, numbers) {
  const list = STROKES[ch] || [], gap = Math.min(0.55, 5 / list.length);
  const size = list.length > 12 ? 5 : list.length > 7 ? 6 : 8;
  return list.map((d, i) => `<path class="${cls}${animate ? ' anim' : ''}" pathLength="1" style="animation-delay:${(i * gap + 0.2).toFixed(2)}s" d="${d}"/>`).join('') +
    (numbers ? list.map((d, i) => { const [, x, y] = d.match(/^M\s*(-?[\d.]+)[ ,]*(-?[\d.]+)/i); return `<text class="num" style="font-size:${size}px" x="${Math.max(2, x - 9)}" y="${Math.max(9, y - 2)}">${i + 1}</text>`; }).join('') : '');
}
const modelSvg = ch => `<svg viewBox="0 0 109 109" role="img" aria-label="Stroke order of ${ch}">${modelStrokes(ch, 'ref', true, true)}</svg>`;
// Picture characters have a drawing under the strokes; the rest are plain strokes on paper.
const poster = (k, anim, num) => { const art = KANJI_ART[k]; return `<svg class="poster" viewBox="0 0 109 109" role="img" aria-label="${k}: ${esc(ITEMS[k]?.en || '')}" style="background:${art ? art[0] : '#fff3cc'}">${art ? `<g class="art">${art[1]}</g>` : ''}<g class="strokes">${modelStrokes(k, 'ref', anim, num)}</g></svg>`; };
const partsText = it => it.parts.length ? `Built from ${it.parts.map(p => `${p[0]} ${p[1]}`).join(' + ')}.` : '';
const tipText = it => S.notes[it.id]?.x || it.story || partsText(it);
const tipHtml = it => tipText(it) ? `<div class="tip">${poster(it.id)}<p>${esc(tipText(it))}</p></div>` : '';

/* ---------- look-alikes, so wrong choices are the ones people really mix up ---------- */
const ALIKE = '日目田白百自旦 木本末未禾米 大太天犬夫 人入八 土士工上 千干于牛午年 己已巳 儿几九 刀力 买卖实 见贝 问间门闻闭 请清情晴睛 吗妈马码 他她它地 那哪 住往注主柱 没设 又友反发 喝渴 找我 手毛 车东 老考者 国图园回 今令 左右石 名各多外 坐座 休体 四西 口日中 问同 快块 听近所 时对村 识职 话活 早草 旧阳 鸟乌岛 鱼角 课果 银很跟 做作 知和 样洋 饭饮饿 读卖 找钱 谁准难 完玩院 员贵 经轻 进近还远 学字 爱受 喜欢 晚免 船般 换接 拿掌 跑抱饱包 数楼 往住 应广 方万 刻该孩 师帅 冷令 特持待等'.split(' ');
function alike(id) {
  const it = ITEMS[id]; let out = [];
  if (it.type === 'sound') return SETS[it.set].ids.filter(x => x !== id);
  if (it.type !== 'char') return [];
  out.push(...ALIKE.filter(g => g.includes(id)).flatMap(g => [...g]));
  const mine = it.parts.map(p => p[0]); if (mine.length) for (const x of it.sets.flatMap(s => SETS[s]?.ids || [])) if (ITEMS[x].parts.some(p => mine.includes(p[0]))) out.push(x);
  return uniq(out).filter(k => k !== id && ITEMS[k]);
}
// A wrong answer that differs only in tone, because that is what trips people up. "~" marks it as made up.
function toneTwin(it) {
  if (it.type === 'phrase' || !/^\p{L}+('\p{L}+)*$/u.test(it.ro)) return null;
  // Leave out tones that are right too: other readings, 不 and 一, and a third tone before another third tone.
  const known = it.n.length === 1 ? [...(it.also || []), ...(READ?.[it.show] || '').split(' ')] : [];
  const other = it.n.flatMap((n, i) => toneOf(n) === 5 ? [] : [1, 2, 3, 4].filter(t => !toneFits(n, t) && !known.includes(baseOf(n) + t) && !(t === 2 && toneOf(n) === 3 && it.n[i + 1]?.endsWith('3'))).map(t => [i, t]));
  if (!other.length) return null;
  const [at, t] = shuffle(other)[0], s = joined(it.n.map((n, i) => i === at ? baseOf(n) + t : n));
  return '~' + (it.ro[0] !== it.ro[0].toLowerCase() ? s[0].toUpperCase() + s.slice(1) : s);
}

/* ---------- building a round ---------- */
const WEIGHT = [7, 5, 3.2, 2, 1.2, 0.6];
function drawCards(ids, n) {
  const out = [];
  while (out.length < n) {
    let bag = ids.filter(id => !out.includes(id));
    if (!bag.length) bag = ids.filter(id => !out.slice(-Math.min(4, ids.length - 1)).includes(id) || ids.length === 1);
    let r = Math.random() * bag.reduce((s, id) => s + WEIGHT[level(id)], 0), k = 0;
    while (k < bag.length - 1 && (r -= WEIGHT[level(bag[k])]) > 0) k++;
    out.push(bag[k]);
  }
  return out;
}
const face = (x, d) => { if (x[0] === '~') return x.slice(1); const it = ITEMS[x]; return d === 'rev' ? it.show : d === 'read' || it.type === 'sound' ? it.ro : it.en; }; // what an answer button shows
function makeCard(id, ids, mode, dir, again = false) {
  const it = ITEMS[id];
  let d = dir === 'mix' ? shuffle(it.type === 'phrase' ? ['fwd', 'rev'] : ['fwd', 'rev', 'read'])[0] : dir;
  if (mode === 'write') d = 'rev'; else if (mode !== 'pick') d = 'fwd';
  if (it.type === 'phrase' && d === 'read') d = 'fwd';
  const card = { id, dir: d, again };
  if (mode === 'pick' || mode === 'listen') {
    const used = new Set([face(id, d)]), opts = [id], sounds = new Set([it.ro.toLowerCase()]);
    const add = list => { for (const x of shuffle(list)) {
      if (opts.length >= 4) return;
      const o = ITEMS[x]; if (!o || o.type !== it.type || opts.includes(x) || used.has(face(x, d)) || (mode === 'listen' && sounds.has(o.ro.toLowerCase()))) continue;
      opts.push(x); used.add(face(x, d));
    } };
    const twin = d === 'read' && toneTwin(it); if (twin && !used.has(twin.slice(1))) { opts.push(twin); used.add(twin.slice(1)); }
    add(it.type === 'sound' ? alike(id) : shuffle(alike(id)).slice(0, 2));
    // For words asked by sound or spelling, the closest-sounding ones make the honest wrong answers.
    if (it.type === 'word' && d !== 'fwd') add(ids.filter(x => x !== id).map(x => [distance(bases(ITEMS[x].n), bases(it.n)), x]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => x[1]));
    add(ids);
    if (opts.length < 4) add(Object.keys(ITEMS).filter(x => ITEMS[x].type === it.type));
    card.opts = shuffle(opts);
  }
  if (mode === 'write') { card.slots = han(it).map(() => []); card.at = 0; card.trace = false; }
  if (mode === 'speak') card.tries = 0;
  return card;
}
const han = it => [...it.show].filter(hasHan); // the characters to write
const canWrite = it => it.type !== 'sound' && han(it).length > 0 && han(it).every(c => STROKES[c]);
function startRound(ids, count, opt = {}) {
  const o = { ...S.set, exam: false, ...opt };
  if (ITEMS[ids[0]]?.type === 'sound' && !['type', 'speak'].includes(o.mode)) o.mode = 'listen';
  if (o.mode === 'write') ids = ids.filter(id => canWrite(ITEMS[id]));
  if (!ids.length) return;
  const picked = o.exam && count >= ids.length ? shuffle(ids) : drawCards(ids, count);
  Q = { kind: 'cards', exam: o.exam, name: o.name || '', key: o.key || '', ids, mode: o.mode, dir: o.dir, hint: o.hint, top: o.top, tones: o.tones, packs: Object.keys(packs), base: opt.base || { ids, count, mode: o.mode, dir: o.dir, exam: o.exam, name: o.name, key: o.key },
    cards: picked.map(id => makeCard(id, ids, o.mode, o.dir)) };
  beginRound();
}
function beginRound() {
  Object.assign(Q, { i: 0, planned: Q.cards.length, right: 0, first: 0, combo: 0, best: 0, missed: [], phase: 'ask' });
  preload(Q.cards.map(c => c.q ? c.q.a : ITEMS[c.id].a));
  if (Q.mode === 'speak') loadReadings();
  show('quiz'); renderCard();
}
const card = () => Q.cards[Q.i];
const zhHtml = (text, cls = 'big') => `<div class="han ${cls}${text.length > 6 ? ' line' : text.length > 2 ? ' word' : ''}" lang="zh-CN">${esc(text)}</div>`;

function renderCard() {
  const c = card(), ask = Q.phase === 'ask';
  $('#quiz').classList.toggle('writing', Q.mode === 'write'); $('#quiz').classList.toggle('reading', Q.kind === 'hsk'); $('#quiz').classList.toggle('saying', Q.mode === 'speak');
  $('#barFill').style.width = Q.i / Q.cards.length * 100 + '%';
  $('#counter').textContent = `${Q.i + 1}/${Q.cards.length}`;
  $('#combo').hidden = Q.exam || Q.combo < 3; $('#combo').textContent = `${Q.combo} in a row`;
  if (ask) { $('#quizDaruma').innerHTML = panda(true, false); mood($('#quizDaruma')); }
  $('#card').innerHTML = (!ask && c.cheer ? cheerHtml(c.cheer) : '') + (Q.kind === 'hsk' ? hskHtml(c, ask) : cardHtml(c, ask));
  renderAnswers();
  if (ask && !c.played && (Q.mode === 'listen' || (Q.mode === 'type' && ITEMS[c.id]?.type === 'sound') || c.q?.t === 'L')) { c.played = true; Q.kind === 'hsk' ? play(c.q.a, c.q.s) : sayItem(ITEMS[c.id]); }
}
const cheerHtml = x => `<div class="cheer"><b class="han" lang="zh-CN">${esc(x.show)}</b><span>${esc(x.ro)}</span><em>${esc(x.en)}</em></div>`;
const NAME = { char: 'character', word: 'word', phrase: 'sentence' };
function taskOf(c, it, m) {
  if (it.type === 'sound') return m === 'listen' ? 'Which one did you hear?' : m === 'type' ? 'Type what you hear, with its tone' : 'Say this out loud';
  if (m === 'write') return it.type === 'char' ? 'Write the character' : 'Write it in Chinese';
  if (m === 'speak') return 'Say this out loud';
  if (m === 'type') return Q.tones === 'need' ? 'Type the pinyin with tones' : 'Type the pinyin';
  if (m === 'listen' || c.dir === 'fwd') return 'What does it mean?';
  return c.dir === 'read' ? 'How do you say this?' : it.type === 'char' ? 'Which character is it?' : 'How do you say it in Chinese?';
}
function cardHtml(c, ask) {
  const it = ITEMS[c.id], m = Q.mode, task = taskOf(c, it, m), sound = it.type === 'sound';
  let q = `<p class="ask task">${c.again ? 'Once more: ' + task[0].toLowerCase() + task.slice(1) : task}</p>`;
  if (m === 'listen' || (sound && m === 'type')) q += `<button type="button" class="ear" data-do="hear" aria-label="Play again">${ICON('sound')}</button>`;
  else if (sound) q += `<div class="latin">${esc(it.ro)}</div>`;
  else if (c.dir !== 'rev') q += (it.type !== 'char' && c.dir !== 'read' && m !== 'type' && Q.top === 'show' ? `<p class="top">${esc(it.ro)}</p>` : '') + zhHtml(it.show);
  else {
    q += `<div class="latin${it.en.length > 14 ? ' long' : ''}">${esc(it.en)}</div>`;
    if (m === 'write' && Q.hint === 'full') q += `<p class="ask hint">${esc(it.ro)}</p>`;
  }
  if (!ask) q += `<p class="verdict ${Q.phase}">${esc(c.verdict)}</p>` + (sound ? `<p class="answer said">${toneSvg(toneOf(it.n[0]))}${esc(it.ro)}</p>`
      : (m === 'listen' || (c.dir === 'rev' && m !== 'write') ? zhHtml(it.show, 'mid') : '') + `<p class="answer">${esc(it.ro)}</p><p class="mean">${esc(it.en)}</p>`) +
    (c.note ? `<p class="ask">${esc(c.note)}</p>` : '') + (it.type === 'char' && (Q.phase === 'no' || m === 'write') ? tipHtml(it) : '') + sayBtn(it.a, sound ? '' : it.show);
  return q;
}
// The shape of each tone, as your voice moves.
const toneSvg = t => `<svg class="tone" viewBox="0 0 40 40" aria-hidden="true"><path d="${['M20 30l.1 .1', 'M6 9H34', 'M6 30 34 8', 'M6 18Q16 42 34 12', 'M6 8 34 34'][t % 5]}"/></svg>`;
const choices = (list, ask) => `<div class="choices${list.some(o => o.text.length > 22) ? ' one' : ''}">${list.map((o, i) => `<button type="button" id="opt${i}" class="${ask ? '' : o.right ? 'right' : o.picked ? 'wrong' : ''}" data-pick="${i}" ${ask ? '' : 'disabled'}>${o.zh ? `<span class="han${o.text.length > 5 ? ' line' : o.text.length > 2 ? ' word' : ''}" lang="zh-CN">${esc(o.text)}</span>` : esc(o.text)}</button>`).join('')}</div>`;
function renderAnswers() {
  const c = card(), ask = Q.phase === 'ask', it = ITEMS[c.id];
  let h = '';
  if (Q.kind === 'hsk') h = choices(c.opts.map(o => ({ text: o, right: o === c.q.o[0], picked: o === c.picked, zh: hasHan(o) })), ask);
  else if (c.opts) h = choices(c.opts.map(x => ({ text: face(x, c.dir), right: x === c.id, picked: x === c.picked, zh: c.dir === 'rev' })), ask);
  else if (Q.mode === 'type') h = ask ? `<form class="type" id="typeForm"><input id="typed" aria-label="Pinyin" placeholder="${it.type === 'sound' ? 'like: ma3 or mǎ' : 'like: ni3 hao3'}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" value="${esc(c.typed || '')}"><button class="btn">Check</button></form><div class="after"><button type="button" class="link" data-do="skip">${Q.exam ? 'Skip' : "I don't know, show me"}</button></div>` : '';
  else if (Q.mode === 'speak') h = ask ? speakHtml(c) : '';
  else h = padHtml(c, it, ask);
  if (!ask) h += `<div class="after"><button type="button" class="btn go" data-do="next" id="nextBtn"><b>Next</b></button>${Q.phase === 'no' && ['type', 'write', 'speak'].includes(Q.mode) ? '<button type="button" class="link" data-do="accept">I was right, count it</button>' : ''}${Q.phase === 'ok' && Q.mode === 'write' ? '<button type="button" class="link" data-do="reject">Actually, that was wrong</button>' : ''}</div>`;
  $('#answers').innerHTML = h;
  if (ask && Q.mode === 'type') $('#typed').focus({ preventScroll: true });
}

/* ---------- answering ---------- */
const praise = () => ['Correct!', 'Nice!', 'Exactly!', 'Perfect!'][Q.i % 4];
function settle(ok, verdict, note = '', given = '') {
  const c = card(); clearTimeout(autoNext); stopMic();
  c.verdict = verdict; c.note = note; c.given = given; c.ok = ok;
  c.before = { stat: S.stats[c.id] && { ...S.stats[c.id] }, combo: Q.combo, best: Q.best, day: S.days[today()] };
  Q.phase = ok ? 'ok' : 'no'; score(ok);
  if (Q.exam) return next();
  c.cheer = ok ? cheerFor(Q.combo) : null;
  renderCard(); mood($('#quizDaruma'), ok ? 'ok' : 'no');
  if (ok) $('#quizDaruma').querySelector('.prize').classList.remove('off');
  chime(!ok ? 'no' : c.cheer ? 'streak' : 'ok');
  const it = ITEMS[c.id], long = Q.kind === 'hsk' || it.type === 'phrase';
  // The chime, then the answer, then any praise, each after the one before.
  const here = () => Q && card() === c && Q.phase !== 'ask', clip = c.q?.t === 'R' ? null : c.q ? c.q.a : it.a;
  let wait = c.cheer ? 700 : 480; clearTimeout(cheerTimer);
  if (S.set.sound && clip) { setTimeout(() => { if (here()) Q.kind === 'hsk' ? play(c.q.a, c.q.s || c.q.q) : sayItem(it); }, wait); wait += clip[2] * 1000 + 350; }
  if (S.set.sound && c.cheer) { cheerTimer = setTimeout(() => { if (here()) play(c.cheer.a, c.cheer.show, PRAISE); }, wait); wait += c.cheer.a[2] * 1000; }
  $('#live').textContent = `${verdict}. ${it ? it.ro : c.q.o[0]}${c.cheer ? `. ${c.cheer.n} in a row. ${c.cheer.en}` : ''}`;
  if (ok && !long && Q.mode !== 'write') autoNext = setTimeout(next, S.set.sound ? wait + (c.cheer ? 1200 : 500) : c.cheer ? 2800 : 1000);
  else $('#nextBtn')?.focus({ preventScroll: true });
  if (!ok || Q.mode === 'write') $('#nextBtn')?.scrollIntoView({ block: 'nearest' });
}
function score(ok) {
  const c = card();
  if (c.id) record(c.id, ok, !c.again); else { S.days[today()] = (S.days[today()] || 0) + 1; save(); }
  if (!c.again) { Q.first++; if (ok) Q.right++; }
  Q.combo = ok ? Q.combo + 1 : 0; Q.best = Math.max(Q.best, Q.combo);
  if (!ok && c.id) {
    if (!Q.missed.includes(c.id)) Q.missed.push(c.id);
    if (!c.again && !Q.exam && Q.kind === 'cards') { c.requeued = true; Q.cards.splice(Math.min(Q.i + 4, Q.cards.length), 0, makeCard(c.id, Q.ids, Q.mode, Q.dir, true)); }
  }
}
// The learner can overrule the check: put everything back as it was, then score again.
function overrule(ok) {
  const c = card(), b = c.before;
  if (!c.again) { Q.first--; if (Q.phase === 'ok') Q.right--; }
  if (b.stat) S.stats[c.id] = b.stat; else delete S.stats[c.id];
  if (b.day) S.days[today()] = b.day; else delete S.days[today()];
  Q.combo = b.combo; Q.best = b.best;
  if (c.requeued) { const k = Q.cards.findIndex((x, i) => i > Q.i && x.again && x.id === c.id); if (k > 0) Q.cards.splice(k, 1); c.requeued = false; }
  if (ok && !c.again) Q.missed = Q.missed.filter(id => id !== c.id);
  score(ok); next();
}
function next() {
  clearTimeout(autoNext); clearTimeout(cheerTimer); hush();
  if (screen !== 'quiz' || Q.phase === 'ask') return;
  Q.phase = 'ask';
  if (++Q.i >= Q.cards.length) return finish();
  renderCard(); scrollTo(0, 0);
}
function pick(i) {
  const c = card(); if (Q.phase !== 'ask' || !c.opts?.[i]) return;
  const x = c.picked = c.opts[i];
  if (Q.kind === 'hsk') { const ok = x === c.q.o[0]; return settle(ok, ok ? praise() : 'Not quite', '', x); }
  const o = ITEMS[x], ok = x === c.id;
  settle(ok, ok ? praise() : 'Not quite', ok ? '' : !o ? 'The letters are right, but one tone is different' : o.type === 'sound' ? `You picked ${o.ro}` : `You picked ${o.show} = ${c.dir === 'read' ? o.ro : o.en}`, face(x, c.dir));
}
function submitTyped(skip) {
  const c = card(), v = skip ? '' : $('#typed').value.trim(); if (Q.phase !== 'ask' || (!v && !skip)) return;
  const it = ITEMS[c.id], need = Q.tones === 'need' || it.type === 'sound', got = skip ? ['no'] : [it.n, ...(it.also || []).map(n => [n])].map(l => checkTyped(v, l));
  const ok = got.includes('ok') || (!need && got.includes('plain'));
  const note = got.includes('ok') || !v ? '' : got.includes('plain') ? (ok ? 'Right without tones. Look at them above.' : `The letters are right, but add the tones: ${it.n.join(' ')}`) : got.includes('tone') ? `The letters are right, but a tone is not. You typed ${v}` : `You typed ${v}`;
  settle(ok, ok ? praise() : skip ? 'Here is the answer' : 'Not quite', note, v);
}
$('#answers').addEventListener('submit', e => { e.preventDefault(); e.target.id === 'heardForm' ? submitHeard() : submitTyped(); });
$('#answers').addEventListener('input', e => {
  if (e.target.id !== 'typed') return;
  card().typed = e.target.value;
});
$('#quiz').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !Q) return;
  if (b.dataset.pick) return pick(+b.dataset.pick);
  const c = card();
  ({
    next, skip: () => submitTyped(true), accept: () => overrule(true), reject: () => overrule(false),
    hear: () => Q.kind === 'hsk' ? play(c.q.a, c.q.s) : sayItem(ITEMS[c.id]),
    undo: () => { c.slots[c.at].pop(); renderAnswers(); }, trace: () => { c.trace = !c.trace; c.traced = true; renderAnswers(); },
    slot: () => { c.at = +b.dataset.i; renderAnswers(); }, check: checkDrawing,
    mic: () => mic ? mic.finish() : startMic(), retry: () => { c.byHand = false; micWhy = ''; startMic(); }, keyboard: () => { c.byHand = !c.byHand; stopMic(); renderAnswers(); $('#heard')?.focus(); }, miccheck: openMicCheck,
    said: () => settle(true, 'Good work!', 'You marked this one yourself.', 'marked right'), notyet: () => settle(false, 'Listen and repeat', '', c.heard || 'not said'),
  })[b.dataset.do]?.();
});
document.addEventListener('keydown', e => {
  if (screen !== 'quiz' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input')) return;
  if (Q.phase === 'ask' && card().opts && '1234'.includes(e.key)) pick(+e.key - 1);
  else if (Q.phase !== 'ask' && e.key === 'Enter' && !e.target.closest?.('button')) next();
});
$('#quitBtn').addEventListener('click', () => { const back = Q?.exam || Q?.kind === 'hsk' ? 'test' : 'practice'; Q = null; go(back); });

/* ---------- writing ---------- */
function padHtml(c, it, ask) {
  const chars = han(it), ch = chars[c.at], many = chars.length > 1;
  const ink = strokes => strokes.map(s => `<path class="ink" d="${inkPath(s)}"/>`).join('');
  const last = c.slots.every((s, i) => s.length || i === c.at);
  const inner = ask ? (c.trace ? modelStrokes(ch, 'trace', false, true) : '') + ink(c.slots[c.at]) : ink(c.slots[c.at]) + modelStrokes(ch, 'ref', true, true);
  return (many ? `<div class="slots">${chars.map((k, i) => `<button type="button" data-do="slot" data-i="${i}" aria-current="${i === c.at}" class="${ask || !c.marks ? '' : c.marks[i] ? 'right' : 'wrong'}" aria-label="Box ${i + 1}"><svg viewBox="0 0 109 109">${ink(c.slots[i])}</svg></button>`).join('')}</div>` : '') +
    `<svg class="pad${ask ? '' : ' done'}" id="pad" viewBox="0 0 109 109" aria-label="Writing pad"><path class="cross" d="M54.5 5v99M5 54.5h99"/>${inner}</svg>` +
    (ask ? `<div class="tools"><button type="button" class="btn" data-do="undo">Undo</button>${Q.exam ? '' : `<button type="button" class="btn" data-do="trace" aria-pressed="${c.trace}">Guide</button>`}<button type="button" class="btn main" data-do="check">${last ? 'Check' : 'Next one'}</button></div>` : '');
}
let live = null;
const at = e => { const r = $('#pad').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 109, (e.clientY - r.top) / r.height * 109]; };
$('#answers').addEventListener('pointerdown', e => {
  const pad = e.target.closest('#pad');
  if (!pad || Q.phase !== 'ask' || live || (e.pointerType === 'mouse' && e.button)) return;
  e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch {}
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('class', 'ink'); pad.append(path);
  live = { id: e.pointerId, pts: [at(e)], path }; path.setAttribute('d', inkPath(live.pts));
});
$('#answers').addEventListener('pointermove', e => {
  if (!live || e.pointerId !== live.id) return;
  for (const ev of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
    const p = at(ev), q = live.pts.at(-1);
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.8) live.pts.push(p);
  }
  live.path.setAttribute('d', inkPath(live.pts));
});
const endStroke = e => {
  if (!live || e.pointerId !== live.id) return;
  const pts = live.pts; live = null;
  if (screen === 'quiz' && Q.phase === 'ask') { const c = card(); c.slots[c.at].push(pts); renderAnswers(); }
};
$('#answers').addEventListener('pointerup', endStroke);
$('#answers').addEventListener('pointercancel', endStroke);
function checkDrawing() {
  const c = card(), it = ITEMS[c.id], chars = han(it);
  if (!c.slots[c.at].length) { $('#pad').animate?.([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 180); return; }
  const empty = c.slots.findIndex(s => !s.length);
  if (empty >= 0) { c.at = empty; c.trace = false; return renderAnswers(); }
  const res = chars.map((ch, i) => Recognizer.judge(c.slots[i], ch)), bad = res.findIndex(r => !r.ok), ok = bad < 0;
  c.marks = res.map(r => r.ok);
  let note = '';
  if (!ok) {
    const r = res[bad], x = ITEMS[r.looksLike]; c.at = bad;
    note = r.looksLike ? `It looks more like ${r.looksLike}${x ? ` (${x.en})` : ''}` : r.got !== r.want ? `${chars[bad]} has ${r.want} strokes, you drew ${r.got}` : 'Compare it with the blue lines';
  } else {
    const k = res.findIndex(r => r.own.diff || !r.own.ordered || !r.own.forward);
    if (k >= 0) { c.at = k; const r = res[k]; note = r.own.diff ? `The shape is right, but ${chars[k]} has ${r.want} strokes` : !r.own.ordered ? `The shape is right, but the stroke order of ${chars[k]} is different` : `The shape is right, but a stroke of ${chars[k]} goes the other way`; }
    else if (c.traced) note = 'Next time, try it without the guide';
  }
  settle(ok, ok ? praise() : 'Not quite', note, 'drawing');
}

/* ---------- HSK questions ---------- */
const SECTION = { V: 'Vocabulary', K: 'Words', G: 'Grammar', R: 'Reading', L: 'Listening' };
function hskHtml(c, ask) {
  const q = c.q, task = { V: 'Choose the word that fits', G: 'Choose what fits in the gap', R: 'Read, then answer', L: 'Listen, then answer', reading: 'How do you say this?', spelling: 'How is this written?', meaning: 'What does it mean?' }[q.k || q.t];
  const line = `<p class="qline"${hasHan(q.q) ? ' lang="zh-CN"' : ''}>${esc(q.q)}</p>`;
  let h = `<p class="ask task">${task}</p>`;
  if (q.t === 'L') h += `<button type="button" class="ear" data-do="hear" aria-label="Play again">${ICON('sound')}</button>${line}`;
  else if (q.t === 'R') h += `<p class="passage" lang="zh-CN">${esc(q.s)}</p>${line}`;
  else if (q.t === 'K') h += q.k === 'spelling' ? `<div class="latin">${esc(q.q)}</div>` : zhHtml(q.q);
  else h += `<p class="sentence" lang="zh-CN">${esc(q.q).replace('＿', ask ? '<i class="gap"></i>' : `<mark>${esc(q.o[0])}</mark>`)}</p>`;
  if (!ask) h += `<p class="verdict ${Q.phase}">${esc(c.verdict)}</p><p>${esc(q.x)}</p>` + (q.t === 'L' ? `<p class="passage" lang="zh-CN">${esc(q.s.replace(/([AB]):/g, '\n$1: ').trim())}</p>` : '') +
    (q.py ? `<details><summary>Show the pinyin</summary><p class="lines">${esc(q.py)}</p></details>` : '') + sayBtn(q.a, q.s?.replace(/[AB]:/g, '') || q.zh || q.q.replace('＿', q.o[0]));
  return h;
}
// Word questions are made from the level's vocabulary list, with the closest-looking wrong answers.
function wordQuestion(w, list) {
  const k = shuffle(['reading', 'spelling', 'meaning'])[0], f = { reading: x => x.ro, spelling: x => x.show, meaning: x => x.en }[k], want = f(w);
  const sound = bases(w.n), near = x => k === 'spelling' ? distance(x.show, w.show) - ([...w.show].some(c => x.show.includes(c)) ? 2 : 0) : distance(bases(x.n), sound) + Math.abs(x.n.length - w.n.length);
  const seen = new Set([want]), wrong = [], twin = k === 'reading' && toneTwin(w);
  if (twin) { wrong.push(twin.slice(1)); seen.add(twin.slice(1)); }
  const sorted = shuffle(list).slice(0, 700).filter(x => x !== w && x.show !== w.show && (k !== 'spelling' || x.ro !== w.ro)).map(x => [k === 'meaning' ? 0 : near(x), x]).sort((a, b) => a[0] - b[0]);
  for (const [, x] of sorted) { const v = f(x); if (!seen.has(v)) { seen.add(v); wrong.push(v); if (wrong.length > 2) break; } }
  return { t: 'K', k, id: w.id, q: k === 'spelling' ? w.ro : w.show, zh: w.show, o: [want, ...wrong], x: `${w.show} (${w.ro}): ${w.en}`, a: w.a };
}
const packOf = lv => lv === '7-9' ? 'words-7' : `words-${lv}`;
async function startHsk(lv, section, count, exam) {
  const [qs] = await need([`hsk-${lv}`, packOf(lv)]);
  const list = INDEX.word.filter(s => s.pack === packOf(lv)).flatMap(s => SETS[s.id].ids).map(id => ITEMS[id]);
  const words = n => drawCards(list.map(w => w.id), n).map(id => wordQuestion(ITEMS[id], list)), from = (t, n) => shuffle(qs.filter(q => t.includes(q.t))).slice(0, n);
  const picked = section === 'mini' ? [...words(8), ...from('V', 4), ...from('G', 5), ...from('R', 2), ...from('L', 3)] : section === 'K' ? words(count) : from(section, count);
  Q = { kind: 'hsk', exam, mode: 'hsk', name: `HSK ${lv} ${section === 'mini' ? 'mini test' : SECTION[section].toLowerCase()}`, key: `hsk${lv}-${section}`, base: { lv, section, count, exam }, packs: [], cards: picked.map(q => ({ q, id: q.id, opts: shuffle(q.o) })), ids: [] };
  beginRound();
}

/* ---------- results ---------- */
function finish() {
  Q.pct = Math.round(Q.right / Q.first * 100); Q.won = Q.pct >= 80 && Q.planned >= 5;
  if (Q.won) S.bamboo++;
  if (Q.key) { const old = S.tests[Q.key]; S.tests[Q.key] = { best: Math.max(old?.best || 0, Q.pct), last: Q.pct, n: (old?.n || 0) + 1, t: Date.now() }; }
  save(); push(); renderResults(); show('results');
  if (Q.won) { beep([523, 659, 784, 1046]); mood($('#endDaruma'), 'ok'); setTimeout(() => $('#endDaruma .prize.off')?.classList.remove('off'), 250); }
}
const tile = id => { const it = ITEMS[id], sound = it.type === 'sound'; return `<button type="button" data-open="${esc(id)}">${sound ? toneSvg(toneOf(it.n[0])) : `<span class="han${it.show.length > 5 ? ' line' : it.show.length > 2 ? ' word' : ''}" lang="zh-CN">${esc(it.show)}</span>`}${esc(it.ro)}${sound ? '' : `<br>${esc(it.en)}`}</button>`; };
function renderResults() {
  $('#endDaruma').innerHTML = panda(true, false);
  $('#endTitle').textContent = Q.won ? 'You earned bamboo!' : Q.pct >= 80 ? 'It stuck!' : Q.pct >= 50 ? 'Almost there!' : 'Get up and try again!';
  $('#endText').textContent = `${Q.name ? Q.name + ': ' : ''}${Q.right} of ${Q.first} right${Q.exam ? '' : ' on the first try'}, ${Q.pct}%. ` + (Q.won ? `You have ${S.bamboo} now.` : Q.planned >= 5 ? 'Reach 80% to win a stalk of bamboo.' : '');
  const wrong = Q.cards.filter(c => c.ok === false && !c.again);
  $('#endMissed').innerHTML = !wrong.length ? '' : Q.kind === 'hsk'
    ? `<h3>Review these</h3>${wrong.map(({ q, given }) => `<div class="review"><p lang="zh-CN" class="han">${esc(q.t === 'L' ? q.q : q.q.replace('＿', '＿＿'))}</p><p><b>${esc(q.o[0])}</b>${given ? `, you chose ${esc(given)}` : ''}</p><p>${esc(q.x)}</p>${q.t === 'L' ? `<p lang="zh-CN">${esc(q.s.replace(/([AB]):/g, " $1: "))}</p>` : ''}${sayBtn(q.a, q.s?.replace(/[AB]:/g, '') || q.zh || q.q)}</div>`).join('')}`
    : `<h3>Practise these again</h3><div class="missed">${Q.missed.map(tile).join('')}</div>`;
  $('#endActions').innerHTML = (Q.missed.length && Q.kind === 'cards' ? '<button type="button" class="btn go" data-go="missed"><b>Practise the missed ones</b></button>' : '') +
    `<button type="button" class="btn ${Q.missed.length && Q.kind === 'cards' ? '' : 'go'}" data-go="again">${Q.missed.length && Q.kind === 'cards' ? 'New round' : '<b>New round</b>'}</button><button type="button" class="btn" data-go="home">Back</button>`;
}
$('#endActions').addEventListener('click', e => {
  const g = e.target.closest('button')?.dataset.go; if (!g) return;
  const b = Q.base;
  if (g === 'home') { const back = b.exam || Q.kind === 'hsk' ? 'test' : 'practice'; Q = null; go(back); }
  else if (g === 'missed') startRound(Q.missed, Math.max(5, Q.missed.length), { mode: Q.mode, dir: Q.dir, base: b });
  else if (Q.kind === 'hsk') startHsk(b.lv, b.section, b.count, b.exam);
  else startRound(b.ids, b.count, b);
});
