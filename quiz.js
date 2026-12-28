// Rounds, tests, handwriting and speaking.
let screen = 'practice', Q = null, autoNext = 0;
const MAIN = ['practice', 'learn', 'test', 'plan'], SCREENS = [...MAIN, 'quiz', 'results', 'lesson'];
function show(name) {
  screen = name; clearTimeout(autoNext); stopPoster(); stopMic(); hush();
  for (const id of SCREENS) $('#' + id).hidden = id !== name;
  $('#nav').hidden = !MAIN.includes(name);
  document.querySelectorAll('#nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.nav === name));
  scrollTo(0, 0);
}

/* ---------- drawings ---------- */
const eye = (x, on) => `<g class="eye"><circle cx="${x}" cy="100" r="22" fill="#fff" stroke="#23120f" stroke-width="4"/><circle class="pupil${on ? '' : ' off'}" cx="${x}" cy="101" r="12" fill="#23120f"/></g>`;
const daruma = (left, right) => `<svg viewBox="0 0 240 236" aria-hidden="true">
  <g clip-path="url(#body-clip)">
    <path d="M0 0h240v240H0z" fill="#d9272e"/><path d="M196 0c26 70 14 170-52 240h110V0Z" fill="#a5161f"/>
    <path d="M36 74C46 40 70 24 96 20 66 34 50 56 44 84Z" fill="#f4625c"/>
    <path d="M120 58c24-20 82-14 82 40 0 34-32 54-82 54s-82-20-82-54c0-54 58-60 82-40Z" fill="#fde3c8" stroke="#ffc91f" stroke-width="7"/>
    <path d="M22 168c16 0 26 12 26 34M218 168c-16 0-26 12-26 34M6 188c14 0 22 8 24 22M234 188c-14 0-22 8-24 22" fill="none" stroke="#ffc91f" stroke-width="7" stroke-linecap="round"/>
    <path d="M78 236c0-36 16-66 42-66s42 30 42 66" fill="#ffc91f"/>
    <text x="120" y="222" text-anchor="middle" font-family="'Dela Gothic One',sans-serif" font-size="29" fill="#a5161f">かな</text>
  </g>
  <path d="M54 76c8-18 34-20 52-6-16-3-28 0-36 10-6 4-14 3-16-4ZM186 76c-8-18-34-20-52-6 16-3 28 0 36 10 6 4 14 3 16-4Z" fill="#23120f"/>
  ${eye(84, left)}${eye(156, right)}
  <path d="M120 106c5 8 9 13 5 16-3 2-7 2-10 0-4-3 0-8 5-16Z" fill="#e9a583"/>
  <path d="M112 130c-14-6-32-4-44 8 14-2 20 6 40 0ZM128 130c14-6 32-4 44 8-14-2-20 6-40 0Z" fill="#23120f"/>
  <path d="M108 139q12 8 24 0" fill="none" stroke="#a5161f" stroke-width="5" stroke-linecap="round"/>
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
// Picture kanji have a drawing under the strokes; the rest are plain strokes on paper.
const poster = (k, anim, num) => { const art = KANJI_ART[k]; return `<svg class="poster" viewBox="0 0 109 109" role="img" aria-label="${k}: ${esc(ITEMS[k]?.en || '')}" style="background:${art ? art[0] : '#fff3cc'}">${art ? `<g class="art">${art[1]}</g>` : ''}<g class="strokes">${modelStrokes(k, 'ref', anim, num)}</g></svg>`; };
const partsText = it => it.parts.length ? `Built from ${it.parts.map(p => `${p[0]} ${p[1]}`).join(' + ')}.` : '';
const tipText = it => S.notes[it.id]?.x || it.story || partsText(it);
const tipHtml = it => tipText(it) ? `<div class="tip">${poster(it.id)}<p>${esc(tipText(it))}</p></div>` : '';

/* ---------- look-alikes, so wrong choices are the ones people really mix up ---------- */
const ALIKE = 'さきち ぬめのあ ねれわ るろそ はほまけに いりこ つしてへ おあ らろちう くへて たなに むすお ひび やせか とを ゆよ もまし みろ ソンノシツ クケタワ コユヨエロ アマヤム ウワフラヲ チテナケ ヌスメヲ ルレハル セヒサ オホネ リソイト ミシツ カヤ キモ ニコ'.split(' ');
const KANJI_ALIKE = '日目田貝見白百 木本休林森米末未 大犬太天人入火夫 土上石十千士 右左石 力刀九七男 牛午年 鳥馬鳴島 水小川氷永 女好安子字学 月明目 山出 四西 二三一 下上 口日四中 八入人 岩石山 車東 町田男 花休 手千 虫中 門間問聞開 糸米 持待時特 話語読記 来米 右友有 会今合 教数 親新 便使 午牛 住主注往 思意 地池他 買員質貸 週道運近送 名夕多外'.split(' ');
const VOICED = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ばぱ', ひ: 'びぴ', ふ: 'ぶぷ', へ: 'べぺ', ほ: 'ぼぽ' };
function alike(id) {
  const it = ITEMS[id], out = [];
  if (it.type === 'kanji') {
    out.push(...KANJI_ALIKE.filter(g => g.includes(id)).flatMap(g => [...g]));
    const mine = it.parts.map(p => p[0]); if (mine.length) for (const x of it.sets.flatMap(s => SETS[s]?.ids || [])) if (ITEMS[x].parts.some(p => mine.includes(p[0]))) out.push(x);
  } else if (it.type === 'kana') {
    if (id.length > 1) return ROWS.find(r => r.id === it.row).kana.map(k => isKata(id) ? toKata(k) : k).filter(k => k !== id);
    for (const g of ALIKE) if (g.includes(id)) out.push(...g);
    for (const [k, v] of Object.entries(VOICED)) for (const f of [k + v, toKata(k + v)]) if (f.includes(id)) out.push(...f);
  }
  return uniq(out).filter(k => k !== id && ITEMS[k]);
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
const face = (it, d) => d === 'rev' ? it.show : d === 'read' || it.type === 'kana' ? it.ro : it.en; // what an answer button shows
function makeCard(id, ids, mode, dir, again = false) {
  const it = ITEMS[id], kana = it.type === 'kana';
  let d = dir === 'mix' ? shuffle(kana ? ['fwd', 'rev'] : ['fwd', 'rev', 'read'])[0] : dir;
  if (kana && d === 'read') d = 'fwd';
  if (mode === 'write') d = 'rev'; else if (mode === 'speak') d = 'fwd'; else if (mode === 'type' && kana) d = 'fwd'; else if (mode === 'listen') d = kana ? 'rev' : 'fwd';
  if (it.type === 'phrase' && d === 'read') d = 'fwd';
  const card = { id, dir: d, again };
  if (mode === 'pick' || mode === 'listen') {
    const used = new Set([face(it, d)]), sounds = new Set([it.ro]), opts = [id];
    const add = list => { for (const x of shuffle(list)) {
      if (opts.length >= 4) return;
      const o = ITEMS[x]; if (!o || o.type !== it.type || opts.includes(x) || used.has(face(o, d)) || sounds.has(o.ro) || (kana && isKata(x) !== isKata(id))) continue;
      opts.push(x); used.add(face(o, d)); sounds.add(o.ro);
    } };
    add(shuffle(alike(id)).slice(0, 2));
    // For words asked by sound or spelling, the closest-sounding ones make the honest wrong answers.
    if (it.type === 'word' && d !== 'fwd') add(ids.filter(x => x !== id).map(x => [distance(ITEMS[x].kana, it.kana), x]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => x[1]));
    add(ids);
    if (opts.length < 4) add(Object.keys(ITEMS).filter(x => ITEMS[x].type === it.type && (!kana || x.length === id.length)));
    card.opts = shuffle(opts);
  }
  if (mode === 'write') { card.slots = [...(it.type === 'kanji' ? it.show : it.kana)].map(() => []); card.at = 0; card.trace = false; }
  if (mode === 'speak') card.tries = 0;
  return card;
}
const canWrite = it => [...(it.type === 'kanji' ? it.show : it.kana)].every(c => STROKES[c]);
function startRound(ids, count, opt = {}) {
  const o = { ...S.set, exam: false, ...opt };
  if (o.mode === 'write') ids = ids.filter(id => canWrite(ITEMS[id]));
  if (!ids.length) return;
  const picked = o.exam && count >= ids.length ? shuffle(ids) : drawCards(ids, count);
  Q = { kind: 'cards', exam: o.exam, name: o.name || '', key: o.key || '', ids, mode: o.mode, dir: o.dir, hint: o.hint, furi: o.furi, packs: Object.keys(packs), base: opt.base || { ids, count, mode: o.mode, dir: o.dir, exam: o.exam, name: o.name, key: o.key },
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
const jpHtml = (text, cls = 'big') => `<div class="kana ${cls}${text.length > 8 ? ' line' : text.length > 2 ? ' word' : ''}" lang="ja">${esc(text)}</div>`;

function renderCard() {
  const c = card(), ask = Q.phase === 'ask';
  $('#quiz').classList.toggle('writing', Q.mode === 'write'); $('#quiz').classList.toggle('reading', Q.kind === 'jlpt');
  $('#barFill').style.width = Q.i / Q.cards.length * 100 + '%';
  $('#counter').textContent = `${Q.i + 1}/${Q.cards.length}`;
  $('#combo').hidden = Q.exam || Q.combo < 3; $('#combo').textContent = `${Q.combo} in a row`;
  if (ask) { $('#quizDaruma').innerHTML = daruma(true, false); mood($('#quizDaruma')); }
  $('#card').innerHTML = Q.kind === 'jlpt' ? jlptHtml(c, ask) : cardHtml(c, ask);
  renderAnswers();
  if (ask && !c.played && (Q.mode === 'listen' || c.q?.t === 'L')) { c.played = true; Q.kind === 'jlpt' ? play(c.q.a, c.q.s) : sayItem(ITEMS[c.id]); }
}
const TASK = { pick: { fwd: it => it.type === 'kana' ? 'How do you read this?' : 'What does it mean?', rev: it => ({ kana: 'Which one is it?', kanji: 'Which kanji is it?' })[it.type] || 'How do you say it in Japanese?', read: () => 'How do you read this?' } };
function cardHtml(c, ask) {
  const it = ITEMS[c.id], m = Q.mode, script = it.type === 'kanji' ? 'the kanji' : isKata(it.kana) ? 'katakana' : 'hiragana';
  const task = m === 'write' ? (it.type === 'kanji' ? 'Write the kanji' : `Write it in ${script}`) : m === 'speak' ? 'Say this out loud'
    : m === 'listen' ? (it.type === 'kana' ? 'Which one did you hear?' : 'What does it mean?') : m === 'type' ? (it.type === 'kanji' ? 'Type any reading in romaji' : 'Type it in romaji') : TASK.pick[c.dir](it);
  let q = `<p class="ask task">${c.again ? 'Once more: ' + task[0].toLowerCase() + task.slice(1) : task}</p>`;
  const furi = it.show !== it.kana && c.dir !== 'read' && m !== 'type' && Q.furi === 'show' ? `<p class="furi" lang="ja">${esc(it.kana)}</p>` : '';
  if (m === 'listen') q += `<button type="button" class="ear" data-do="hear" aria-label="Play again">${ICON('sound')}</button>`;
  else if (c.dir !== 'rev') q += (it.type === 'kanji' && m !== 'speak' ? '' : furi) + jpHtml(it.show);
  else {
    q += `<div class="latin${it.en.length > 14 ? ' long' : ''}">${esc(it.type === 'kana' ? it.ro : it.en)}</div>`;
    if (FROM[it.id]) q += `<p class="ask">the one ${FROM[it.id]}</p>`;
    if (m === 'write' && it.type !== 'kana' && Q.hint === 'full') q += `<p class="ask hint">${esc(it.ro)}</p>`;
  }
  if (!ask) q += `<p class="verdict ${Q.phase}">${esc(c.verdict)}</p>` + (m === 'listen' || (c.dir === 'rev' && m !== 'write') ? jpHtml(it.show, 'mid') : '') +
    (it.type === 'kana' ? `<p class="answer"><span class="kana" lang="ja">${it.show}</span> = ${it.ro}</p>`
      : `<p class="answer">${it.show !== it.kana ? `<span lang="ja">${esc(it.kana)}</span><br>` : ''}${esc(it.ro)}</p><p class="mean">${esc(it.en)}</p>`) +
    (c.note ? `<p class="ask">${esc(c.note)}</p>` : '') + (it.type === 'kanji' && (Q.phase === 'no' || m === 'write') ? tipHtml(it) : '') + sayBtn(it.a, it.type === 'phrase' ? it.show : it.kana);
  return q;
}
const choices = (list, ask) => `<div class="choices${list.some(o => o.text.length > 22) ? ' one' : ''}">${list.map((o, i) => `<button type="button" id="opt${i}" class="${ask ? '' : o.right ? 'right' : o.picked ? 'wrong' : ''}" data-pick="${i}" ${ask ? '' : 'disabled'}>${o.jp ? `<span class="kana${o.text.length > 5 ? ' line' : o.text.length > 2 ? ' word' : ''}" lang="ja">${esc(o.text)}</span>` : esc(o.text)}</button>`).join('')}</div>`;
function renderAnswers() {
  const c = card(), ask = Q.phase === 'ask', it = ITEMS[c.id];
  let h = '';
  if (Q.kind === 'jlpt') h = choices(c.opts.map(o => ({ text: o, right: o === c.q.o[0], picked: o === c.picked, jp: /[ぁ-ヺ一-鿿]/.test(o) })), ask);
  else if (c.opts) h = choices(c.opts.map(x => ({ text: face(ITEMS[x], c.dir), right: x === c.id, picked: x === c.picked, jp: c.dir === 'rev' })), ask);
  else if (Q.mode === 'type') h = ask ? `<form class="type" id="typeForm"><input id="typed" aria-label="Romaji" placeholder="${it.type === 'kana' ? 'like: ka' : 'romaji'}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done" value="${esc(c.typed || '')}"><button class="btn">Check</button></form><div class="after"><button type="button" class="link" data-do="skip">${Q.exam ? 'Skip' : "I don't know, show me"}</button></div>` : '';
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
  renderCard(); mood($('#quizDaruma'), ok ? 'ok' : 'no');
  if (ok) $('#quizDaruma').querySelectorAll('.pupil').forEach(p => p.classList.remove('off'));
  beep(ok ? [660, 990] : [240, 190]);
  const it = ITEMS[c.id], long = Q.kind === 'jlpt' || it.type === 'phrase';
  if (S.set.sound && c.q?.t !== 'R') setTimeout(() => { if (Q && card() === c && Q.phase !== 'ask') Q.kind === 'jlpt' ? play(c.q.a, c.q.s || c.q.q) : sayItem(it); }, 240);
  $('#live').textContent = `${verdict}. ${it ? it.ro : c.q.o[0]}`;
  if (ok && !long && Q.mode !== 'write') autoNext = setTimeout(next, S.set.sound ? 1700 : 1000);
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
  clearTimeout(autoNext); hush();
  if (screen !== 'quiz' || Q.phase === 'ask') return;
  Q.phase = 'ask';
  if (++Q.i >= Q.cards.length) return finish();
  renderCard(); scrollTo(0, 0);
}
function pick(i) {
  const c = card(); if (Q.phase !== 'ask' || !c.opts?.[i]) return;
  const x = c.picked = c.opts[i];
  if (Q.kind === 'jlpt') { const ok = x === c.q.o[0]; return settle(ok, ok ? praise() : 'Not quite', '', x); }
  const o = ITEMS[x], ok = x === c.id;
  settle(ok, ok ? praise() : 'Not quite', ok ? '' : `You picked ${o.show} = ${o.type === 'kana' || c.dir === 'read' ? o.ro : o.en}`, face(o, c.dir));
}
function submitTyped(skip) {
  const c = card(), v = skip ? '' : $('#typed').value.trim(); if (Q.phase !== 'ask' || (!v && !skip)) return;
  const it = ITEMS[c.id], ok = !skip && (it.accept || [it.ro]).some(r => sameRomaji(v, r));
  settle(ok, ok ? praise() : skip ? 'Here is the answer' : 'Not quite', !ok && v ? `You typed ${v}` : '', v);
}
$('#answers').addEventListener('submit', e => { e.preventDefault(); e.target.id === 'heardForm' ? submitHeard() : submitTyped(); });
$('#answers').addEventListener('input', e => {
  if (e.target.id !== 'typed') return;
  const v = e.target.value, it = ITEMS[card().id]; card().typed = v;
  if (!e.isComposing && !Q.exam && it.type === 'kana' && v.trim().toLowerCase() === it.ro && it.ro !== 'n') submitTyped();
});
$('#quiz').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !Q) return;
  if (b.dataset.pick) return pick(+b.dataset.pick);
  const c = card();
  ({
    next, skip: () => submitTyped(true), accept: () => overrule(true), reject: () => overrule(false),
    hear: () => Q.kind === 'jlpt' ? play(c.q.a, c.q.s) : sayItem(ITEMS[c.id]),
    undo: () => { c.slots[c.at].pop(); renderAnswers(); }, trace: () => { c.trace = !c.trace; c.traced = true; renderAnswers(); },
    slot: () => { c.at = +b.dataset.i; renderAnswers(); }, check: checkDrawing,
    mic: () => mic ? stopMic(true) : startMic(), keyboard: () => { c.byHand = !c.byHand; renderAnswers(); $('#heard')?.focus(); },
    said: () => settle(true, 'Good work!', 'You marked this one yourself.', 'marked right'), notyet: () => settle(false, 'Listen and repeat', '', c.heard || 'not said'),
  })[b.dataset.do]?.();
});
document.addEventListener('keydown', e => {
  if (screen !== 'quiz' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input')) return;
  if (Q.phase === 'ask' && card().opts && '1234'.includes(e.key)) pick(+e.key - 1);
  else if (Q.phase !== 'ask' && e.key === 'Enter' && !e.target.closest?.('button')) next();
});
$('#quitBtn').addEventListener('click', () => { const back = Q?.exam || Q?.kind === 'jlpt' ? 'test' : 'practice'; Q = null; go(back); });

/* ---------- writing ---------- */
function padHtml(c, it, ask) {
  const chars = [...(it.type === 'kanji' ? it.show : it.kana)], ch = chars[c.at], many = chars.length > 1;
  const ink = strokes => strokes.map(s => `<path class="ink" d="${inkPath(s)}"/>`).join('');
  const last = c.slots.every((s, i) => s.length || i === c.at);
  const inner = ask ? (c.trace ? modelStrokes(ch, 'trace', false, true) : '') + ink(c.slots[c.at]) : ink(c.slots[c.at]) + modelStrokes(ch, 'ref', true, true);
  return (many ? `<div class="slots">${chars.map((k, i) => `<button type="button" data-do="slot" data-i="${i}" aria-current="${i === c.at}" class="${ask || !c.marks ? '' : c.marks[i] ? 'right' : 'wrong'}" aria-label="Box ${i + 1}"><svg viewBox="0 0 109 109">${ink(c.slots[i])}</svg></button>`).join('')}</div>` : '') +
    `<svg class="pad${ask ? '' : ' done'}" id="pad" viewBox="0 0 109 109" aria-label="Writing pad"><path class="cross" d="M54.5 5v99M5 54.5h99"/>${inner}</svg>` +
    (ask ? `<div class="tools"><button type="button" class="btn" data-do="undo">Undo</button>${Q.exam ? '' : `<button type="button" class="btn" data-do="trace" aria-pressed="${c.trace}">Guide</button>`}<button type="button" class="btn main" data-do="check">${last ? 'Check' : 'Next letter'}</button></div>` : '');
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
  const c = card(), it = ITEMS[c.id], chars = [...(it.type === 'kanji' ? it.show : it.kana)];
  if (!c.slots[c.at].length) { $('#pad').animate?.([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 180); return; }
  const empty = c.slots.findIndex(s => !s.length);
  if (empty >= 0) { c.at = empty; c.trace = false; return renderAnswers(); }
  const res = chars.map((ch, i) => Recognizer.judge(c.slots[i], ch)), bad = res.findIndex(r => !r.ok), ok = bad < 0;
  c.marks = res.map(r => r.ok);
  let note = '';
  if (!ok) {
    const r = res[bad], x = ITEMS[r.looksLike]; c.at = bad;
    note = r.looksLike ? `It looks more like ${r.looksLike}${x ? ` (${x.type === 'kanji' ? x.en : x.ro})` : ''}` : r.got !== r.want ? `${chars[bad]} has ${r.want} strokes, you drew ${r.got}` : 'Compare it with the blue lines';
  } else {
    const k = res.findIndex(r => r.own.diff || !r.own.ordered || !r.own.forward);
    if (k >= 0) { c.at = k; const r = res[k]; note = r.own.diff ? `The shape is right, but ${chars[k]} has ${r.want} strokes` : !r.own.ordered ? `The shape is right, but the stroke order of ${chars[k]} is different` : `The shape is right, but a stroke of ${chars[k]} goes the other way`; }
    else if (c.traced) note = 'Next time, try it without the guide';
  }
  settle(ok, ok ? praise() : 'Not quite', note, 'drawing');
}

/* ---------- speaking ----------
   The browser's speech recognition writes what it heard, often as kanji (か comes back as 蚊),
   so every possible reading of that text is compared with the reading we asked for. */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let mic = null, micBlocked = !SR, READ = null;
const loadReadings = () => READ ? Promise.resolve(READ) : getJson('data/readings.json').then(d => READ = d).catch(() => READ = {});
const DIGITS = { 0: ['ぜろ', 'れい'], 1: ['いち'], 2: ['に'], 3: ['さん'], 4: ['よん', 'し'], 5: ['ご'], 6: ['ろく'], 7: ['なな', 'しち'], 8: ['はち'], 9: ['きゅう', 'く'], 10: ['じゅう'] };
function soundsOf(text) {
  text = text.normalize('NFKC').replace(/[\s、。？！?!.,・「」]/g, '');
  let ways = [''], i = 0;
  while (i < text.length && ways.length) {
    let len = 1, reads = null;
    const num = text.slice(i).match(/^(10|\d)/);
    if (num) { len = num[0].length; reads = DIGITS[num[0]]; }
    else if (/[一-鿿々]/.test(text[i])) { for (len = Math.min(6, text.length - i); len; len--) if (READ?.[text.slice(i, i + len)]) { reads = READ[text.slice(i, i + len)]; break; } if (!len) { len = 1; reads = ['']; } }
    else reads = [toHira(text[i])];
    ways = uniq(ways.flatMap(w => reads.map(r => w + r))).slice(0, 400); i += len;
  }
  return ways;
}
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { let prev = row[0]; row[0] = i; for (let j = 1; j <= b.length; j++) { const t = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } }
  return row[b.length];
}
const bare = s => s.normalize('NFKC').replace(/[\s、。？！?!.,・「」]/g, '');
function heardRight(texts, it) {
  const want = [it.ro, ...(it.type === 'kanji' ? it.accept : [])].map(r => kunrei(canon(r)));
  // Exact for single sounds; longer lines may differ by a sound or two, as recognisers often do.
  const slack = it.type === 'phrase' ? 0.2 : want[0].length > 7 ? 0.12 : 0;
  return texts.some(t => bare(t) === bare(it.show) || (it.type === 'phrase' && distance(bare(t), bare(it.show)) <= bare(it.show).length * 0.2) ||
    soundsOf(t).some(w => { const got = kunrei(canon(toRomaji(w))); return got && want.some(x => got === x || (slack && distance(got, x) <= x.length * slack)); }));
}
function speakHtml(c) {
  const byHand = micBlocked || c.byHand;
  return `<div class="speak">${byHand
    ? `<p class="ask">${micBlocked ? (SR ? 'The microphone is not available here. Open this page in Safari or Chrome to use it, or use one of these:' : 'This browser has no speech recognition. Try Safari or Chrome, or use one of these:') : 'Two other ways to answer:'}</p>
      <form class="type" id="heardForm"><input id="heard" lang="ja" aria-label="What you said" placeholder="Japanese keyboard mic" autocomplete="off"><button class="btn">Check</button></form>
      <p class="ask">On your phone, switch to the Japanese keyboard, tap its microphone key and say it.</p>
      <div class="tools"><button type="button" class="btn" data-do="hear">${ICON('sound')} Compare</button><button type="button" class="btn" data-do="said">I said it right</button><button type="button" class="btn" data-do="notyet">Not yet</button></div>`
    : `<button type="button" id="micBtn" class="mic${mic ? ' on' : ''}" data-do="mic" aria-label="${mic ? 'Stop' : 'Speak'}">${ICON('mic')}</button><p class="heard" id="heardNote" role="status">${esc(c.heardNote || 'Tap, then say it')}</p>
      <div class="after">${c.tries ? `<button type="button" class="link" data-do="notyet">${Q.exam ? 'Move on' : 'Show me the answer'}</button>` : ''}<button type="button" class="link" data-do="keyboard">Mic not working?</button></div>`}</div>`;
}
function stopMic(send) { const m = mic; mic = null; if (m) { try { send ? m.stop() : m.abort(); } catch {} } if (!send) sessionType('playback'); }
function startMic() {
  const c = card(); hush(); sessionType('auto');
  const r = new SR(); r.lang = 'ja-JP'; r.maxAlternatives = 10; r.interimResults = false; mic = r;
  let done = false;
  const note = t => { c.heardNote = t; if (Q && card() === c && Q.phase === 'ask') renderAnswers(); };
  r.onresult = async e => { done = true; mic = null; const texts = [...e.results].flatMap(x => [...x].map(a => a.transcript)); await loadReadings(); sessionType('playback'); judgeSpeech(c, texts); };
  r.onerror = e => { done = true; mic = null; if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) micBlocked = true; note(e.error === 'no-speech' ? "I didn't hear anything. Try again." : 'That did not come through. Try again.'); };
  r.onend = () => { if (!done) { mic = null; note("I didn't hear anything. Try again."); } };
  try { r.start(); note('Listening...'); } catch { mic = null; micBlocked = true; note(''); }
}
function judgeSpeech(c, texts) {
  if (!Q || card() !== c || Q.phase !== 'ask' || !texts.length) return;
  const it = ITEMS[c.id], ok = heardRight(texts, it); c.heard = texts[0]; c.tries++;
  if (ok) return settle(true, praise(), '', texts[0]);
  if (c.tries >= (Q.exam ? 2 : 3)) return settle(false, 'Not quite', `I heard ${texts[0]}`, texts[0]);
  c.heardNote = `I heard "${texts[0]}". Try again.`; renderAnswers();
}
async function submitHeard() { const v = $('#heard').value.trim(); if (!v) return; const c = card(); await loadReadings(); judgeSpeech(c, [v]); }

/* ---------- JLPT questions ---------- */
const SECTION = { V: 'Vocabulary', K: 'Kanji & words', G: 'Grammar', R: 'Reading', L: 'Listening' };
function jlptHtml(c, ask) {
  const q = c.q, task = { V: 'Choose the word that fits', G: 'Choose what fits in ＿', R: 'Read, then answer', L: 'Listen, then answer', reading: 'How is this read?', spelling: 'How is this written?', meaning: 'What does it mean?' }[q.k || q.t];
  let h = `<p class="ask task">${task}</p>`;
  if (q.t === 'L') h += `<button type="button" class="ear" data-do="hear" aria-label="Play again">${ICON('sound')}</button><p class="qline">${esc(q.q)}</p>`;
  else if (q.t === 'R') h += `<p class="passage" lang="ja">${esc(q.s)}</p><p class="qline" lang="ja">${esc(q.q)}</p>`;
  else if (q.t === 'K') h += jpHtml(q.q);
  else h += `<p class="sentence" lang="ja">${esc(q.q).replace('＿', ask ? '<i class="gap"></i>' : `<mark>${esc(q.o[0])}</mark>`)}</p>`;
  if (!ask) h += `<p class="verdict ${Q.phase}">${esc(c.verdict)}</p><p>${esc(q.x)}</p>` + (q.t === 'L' ? `<p class="passage" lang="ja">${esc(q.s.replace(/([AB]):/g, '\n$1: ').trim())}</p>` : '') +
    (q.kn ? `<details><summary>Show the reading</summary><p lang="ja">${esc(q.kn)}</p><p>${esc(q.ro)}</p></details>` : '') + sayBtn(q.a, q.s || q.kn || q.q);
  return h;
}
// Word questions are made from the level's vocabulary list, with the closest-looking wrong answers.
function wordQuestion(w, list) {
  const kinds = hasKanji(w.show) ? ['reading', 'spelling', 'meaning'] : ['meaning'], k = shuffle(kinds)[0];
  const f = { reading: x => x.kana, spelling: x => x.show, meaning: x => x.en }[k], want = f(w);
  const near = x => distance(k === 'spelling' ? x.show : x.kana, k === 'spelling' ? w.show : w.kana) + Math.abs(x.kana.length - w.kana.length) * 0.5 - (k === 'spelling' && [...w.show].some(c => hasKanji(c) && x.show.includes(c)) ? 2 : 0);
  const seen = new Set([want]), wrong = [];
  const sorted = shuffle(list).filter(x => x !== w && x.kana !== w.kana && x.show !== w.show && (k !== 'spelling' || hasKanji(x.show))).map(x => [near(x), x]).sort((a, b) => a[0] - b[0]);
  for (const [, x] of k === 'meaning' ? shuffle(sorted) : sorted) { const v = f(x); if (!seen.has(v)) { seen.add(v); wrong.push(v); if (wrong.length === 3) break; } }
  return { t: 'K', k, id: w.id, q: k === 'spelling' ? w.kana : w.show, o: [want, ...wrong], x: `${w.show}${w.show !== w.kana ? ` (${w.kana})` : ''}, ${w.ro}: ${w.en}`, a: w.a, kn: w.kana, ro: w.ro };
}
async function startJlpt(lv, section, count, exam) {
  const [qs] = await need([`jlpt-${lv.toLowerCase()}`, `words-${lv.toLowerCase()}`]);
  const list = INDEX.word.filter(s => s.g === lv).flatMap(s => SETS[s.id].ids).map(id => ITEMS[id]);
  const words = n => drawCards(list.map(w => w.id), n).map(id => wordQuestion(ITEMS[id], list)), from = (t, n) => shuffle(qs.filter(q => t.includes(q.t))).slice(0, n);
  const pickd = section === 'mini' ? [...words(8), ...from('V', 4), ...from('G', 8), ...from('R', 2), ...from('L', 4)] : section === 'K' ? words(count) : from(section, count);
  Q = { kind: 'jlpt', exam, mode: 'jlpt', name: `${lv} ${section === 'mini' ? 'mini test' : SECTION[section].toLowerCase()}`, key: `${lv}-${section}`, base: { lv, section, count, exam }, packs: [], cards: pickd.map(q => ({ q, id: q.id, opts: shuffle(q.o) })), ids: [] };
  beginRound();
}

/* ---------- results ---------- */
function finish() {
  Q.pct = Math.round(Q.right / Q.first * 100); Q.won = Q.pct >= 80 && Q.planned >= 5;
  if (Q.won) S.darumas++;
  if (Q.key) { const old = S.tests[Q.key]; S.tests[Q.key] = { best: Math.max(old?.best || 0, Q.pct), last: Q.pct, n: (old?.n || 0) + 1, t: Date.now() }; }
  save(); push(); renderResults(); show('results');
  if (Q.won) { beep([523, 659, 784, 1046]); mood($('#endDaruma'), 'ok'); setTimeout(() => $('#endDaruma .pupil.off')?.classList.remove('off'), 250); }
}
const tile = id => { const it = ITEMS[id]; return `<button type="button" data-open="${esc(id)}"><span class="kana${it.show.length > 5 ? ' line' : it.show.length > 2 ? ' word' : ''}" lang="ja">${esc(it.show)}</span>${esc(it.ro)}${it.type === 'kana' ? '' : `<br>${esc(it.en)}`}</button>`; };
function renderResults() {
  $('#endDaruma').innerHTML = daruma(true, false);
  $('#endTitle').textContent = Q.won ? 'You earned a daruma!' : Q.pct >= 80 ? 'It stuck!' : Q.pct >= 50 ? 'Almost there!' : 'Get up and try again!';
  $('#endText').textContent = `${Q.name ? Q.name + ': ' : ''}${Q.right} of ${Q.first} right${Q.exam ? '' : ' on the first try'}, ${Q.pct}%. ` + (Q.won ? `Its second eye is filled in. You have ${S.darumas} now.` : Q.planned >= 5 ? 'Reach 80% to fill in its second eye.' : '');
  const wrong = Q.cards.filter(c => c.ok === false && !c.again);
  $('#endMissed').innerHTML = !wrong.length ? '' : Q.kind === 'jlpt'
    ? `<h3>Review these</h3>${wrong.map(({ q, given }) => `<div class="review"><p lang="ja" class="kana">${esc(q.t === 'L' ? q.q : q.q.replace('＿', '＿＿'))}</p><p><b>${esc(q.o[0])}</b>${given ? `, you chose ${esc(given)}` : ''}</p><p>${esc(q.x)}</p>${q.t === 'L' ? `<p lang="ja">${esc(q.s)}</p>` : ''}${sayBtn(q.a, q.s || q.kn)}</div>`).join('')}`
    : `<h3>Practise these again</h3><div class="missed">${Q.missed.map(tile).join('')}</div>`;
  $('#endActions').innerHTML = (Q.missed.length && Q.kind === 'cards' ? '<button type="button" class="btn go" data-go="missed"><b>Practise the missed ones</b></button>' : '') +
    `<button type="button" class="btn ${Q.missed.length && Q.kind === 'cards' ? '' : 'go'}" data-go="again">${Q.missed.length && Q.kind === 'cards' ? 'New round' : '<b>New round</b>'}</button><button type="button" class="btn" data-go="home">Back</button>`;
}
$('#endActions').addEventListener('click', e => {
  const g = e.target.closest('button')?.dataset.go; if (!g) return;
  const b = Q.base;
  if (g === 'home') { const back = b.exam || Q.kind === 'jlpt' ? 'test' : 'practice'; Q = null; go(back); }
  else if (g === 'missed') startRound(Q.missed, Math.max(5, Q.missed.length), { mode: Q.mode, dir: Q.dir, base: b });
  else if (Q.kind === 'jlpt') startJlpt(b.lv, b.section, b.count, b.exam);
  else startRound(b.ids, b.count, b);
});
