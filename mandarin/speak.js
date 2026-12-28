// Speaking: listening through the browser's speech recognition, showing what is going on, and a microphone check.
// Recognition writes characters, and often other ones than we asked for (妈 comes back as 吗), so what it
// wrote is turned back into syllables and compared by sound and tone.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let mic = null, micWhy = SR ? '' : 'none', READ = null;
const loadReadings = () => READ ? Promise.resolve(READ) : getJson('data/readings.json').then(d => READ = d).catch(() => READ = {});
const DIGITS = { 0: '零', 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九', '%': '' };
const numberWords = n => { n = +n; if (n < 10) return DIGITS[n]; if (n < 100) return (n > 19 ? DIGITS[Math.floor(n / 10)] : '') + '十' + (n % 10 ? DIGITS[n % 10] : ''); return n % 100 || n > 900 ? [...String(n)].map(d => DIGITS[d]).join('') : DIGITS[n / 100] + '百'; };
const bare = s => s.normalize('NFKC').replace(/\d+/g, numberWords).replace(/[^一-鿿a-zü\u00e0-\u01dc]/gi, '');
// Every way each written character can be read: [['ma1', 'ma5'], ...]
const soundsOf = text => [...bare(text)].filter(hasHan).map(c => (READ?.[c] || '').split(' ').filter(Boolean)).filter(r => r.length);
function distance(a, b, same = (x, y) => x === y) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { let prev = row[0]; row[0] = i; for (let j = 1; j <= b.length; j++) { const t = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (same(a[i - 1], b[j - 1]) ? 0 : 1)); prev = t; } }
  return row[b.length];
}
const sameBase = (reads, n) => reads.some(r => baseOf(r) === baseOf(n));
// A third tone before another third tone is said as a second tone, so that counts as well.
const sameTone = (reads, n, next) => reads.some(r => baseOf(r) === baseOf(n) && (toneOf(n) === 5 || toneFits(n, toneOf(r)) || (toneOf(n) === 3 && next && toneOf(next) === 3 && toneOf(r) === 2)));
// 'ok', 'soft' (right sound, written with a toneless character such as 吗), 'tone' (right sound, another tone)
// or 'no', for the best of the texts the phone came up with.
function heardHow(texts, it) {
  let best = 'no';
  for (const t of texts) {
    if (bare(t) && bare(t) === bare(it.show)) return 'ok';
    if (it.type === 'sound' && !hasHan(t) && checkTyped(t, it.n) === 'ok') return 'ok';
    const curl = it.n.length > 1 && it.n.includes('r5'), got = soundsOf(t).filter(r => !curl || !r.includes('er2')); if (!got.length) continue; // the r in 这儿 may or may not be written
    for (const list of [it.n, ...(it.also || []).map(n => [n])]) {
      const want = list.filter(n => n !== 'r5');
      if (it.type === 'phrase') { if (distance(got, want, sameBase) <= want.length * 0.2) return 'ok'; continue; }
      // Saying a short one several times in a row counts.
      if (got.length % want.length) continue;
      if (got.every((r, i) => sameTone(r, want[i % want.length], want[i % want.length + 1]))) return 'ok';
      if (got.every((r, i) => sameBase(r, want[i % want.length]))) best = want.length === 1 && got.every(r => toneOf(r[0]) === 5) ? 'soft' : best === 'soft' ? best : 'tone';
    }
  }
  return best;
}
// One syllable is all about its tone. In a longer word the phone often picks another word that sounds alike, so that passes with a note.
const heardRight = (texts, it) => { const h = heardHow(texts, it); return h === 'ok' || h === 'soft' || (h === 'tone' && it.n.length > 1); };

/* ---------- what went wrong, and what to do about it ---------- */
const WHY = {
  none: () => ['This browser has no speech recognition.', IPHONE ? 'On iPhone, open this page in Safari itself, not from a home screen icon or inside another app.' : 'Open this page in Chrome, Edge or Safari.'],
  'not-allowed': () => ['This page is not allowed to use the microphone.', IPHONE ? 'In Safari, tap the button beside the address, then Website Settings, and set Microphone to Allow.' : 'Tap the icon beside the address and allow the microphone.'],
  'service-not-allowed': () => ['Speech recognition is turned off on this device.', IPHONE ? 'Open Settings, General, Keyboard and turn on Enable Dictation. Then use Safari.' : 'Turn on voice typing in your phone settings, or try Chrome.'],
  'audio-capture': () => ['The microphone could not be opened.', 'Close other apps that may be using it, such as a call or a recorder.'],
  network: () => ['Speech recognition could not reach its server.', 'It needs an internet connection.'],
  'language-not-supported': () => ['This device has no Mandarin speech recognition.', IPHONE ? 'Add a Chinese (Simplified) Pinyin keyboard in Settings, General, Keyboard, with Dictation on.' : 'Try Chrome.'],
  'no-speech': () => ['I heard no words.', 'Hold the phone closer, wait for "Speak now", and say it 2 or 3 times in a row.'],
};
const BLOCKING = ['none', 'not-allowed', 'service-not-allowed', 'language-not-supported'];
const whyHtml = code => { const [what, fix] = (WHY[code] || (() => ['Listening stopped early.', 'Tap the microphone to try again.']))(); return `<div class="why" role="alert"><b>${what}</b><p>${fix}</p><small>Code: ${esc(code)}</small></div>`; };

function speakHtml(c) {
  const blocked = BLOCKING.includes(micWhy), check = '<button type="button" class="link" data-do="miccheck">Check my microphone</button>';
  if (blocked || c.byHand) return `<div class="speak">${blocked ? whyHtml(micWhy) : ''}
      ${blocked && SR ? '<button type="button" class="btn wide" data-do="retry">Try the microphone again</button>' : ''}
      <p class="ask">Or use the microphone on your Chinese keyboard: tap the box, tap the keyboard's microphone, and say it.</p>
      <form class="type" id="heardForm"><input id="heard" lang="zh-CN" aria-label="What you said" placeholder="Say it here" autocomplete="off"><button class="btn">Check</button></form>
      <div class="tools"><button type="button" class="btn" data-do="hear">${ICON('sound')} Compare</button><button type="button" class="btn" data-do="said">I said it right</button><button type="button" class="btn" data-do="notyet">Not yet</button></div>
      <div class="after">${check}${blocked ? '' : '<button type="button" class="link" data-do="keyboard">Back to the microphone</button>'}</div></div>`;
  return `<div class="speak"><button type="button" id="micBtn" class="mic" data-do="mic" aria-label="Speak"><svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" pathLength="1"/></svg>${ICON('mic')}</button>
      <p class="heard" id="heardNote" role="status">${esc(c.heardNote || 'Tap, wait for "Speak now", then say it')}</p>
      <p class="live" id="heardLive" lang="zh-CN"></p>
      ${c.why ? whyHtml(c.why) : ITEMS[c.id].n.length === 1 && !c.heardNote ? '<p class="ask">Short sounds are hard to catch. Say it 2 or 3 times in a row.</p>' : ''}
      <div class="after">${c.tries || c.silent ? `<button type="button" class="link" data-do="notyet">${Q.exam ? 'Move on' : 'Show me the answer'}</button><button type="button" class="link" data-do="said">I said it right</button>` : ''}${check}<button type="button" class="link" data-do="keyboard">Answer another way</button></div></div>`;
}

/* ---------- listening ---------- */
// iPhones keep the speaker and microphone apart, so playback is parked while we listen.
const openEars = () => { hush(); sessionType('play-and-record'); try { ac?.suspend(); } catch {} };
const closeEars = () => sessionType('ambient');
function stopMic() { const m = mic; mic = null; if (m) m.drop(); }
function startMic() {
  const c = card(), it = ITEMS[c.id], limit = it.type === 'phrase' ? 14 : 9, texts = new Set();
  loadReadings(); openEars(); c.why = ''; c.heardNote = '';
  const r = new SR(); r.lang = 'zh-CN'; r.maxAlternatives = 10; r.interimResults = true; r.continuous = false;
  let timers = [], quiet = 0, over = false, best = '';
  const mine = () => !over && Q && card() === c && Q.phase === 'ask';
  const say = (t, cls) => { const n = $('#heardNote'), b = $('#micBtn'); if (!n || !b) return; n.textContent = t; b.className = 'mic ' + cls; b.setAttribute('aria-label', 'Stop'); b.style.setProperty('--secs', limit + 's'); };
  const close = () => { over = true; timers.forEach(clearTimeout); clearTimeout(quiet); if (mic === me) mic = null; closeEars(); };
  // Whatever way listening ends, the learner is told: words are checked, silence is explained.
  const end = async code => {
    if (over) return; const ok = mine(); close(); try { r.abort(); } catch {}
    if (!ok) return;
    if (texts.size) { await loadReadings(); return judgeSpeech(c, [best, ...texts]); }
    c.why = code || 'no-speech'; c.silent = (c.silent || 0) + 1; if (BLOCKING.includes(c.why)) micWhy = c.why;
    c.heardNote = 'Tap to try again'; renderAnswers(); $('.why')?.scrollIntoView({ block: 'nearest' });
  };
  const finish = () => { if (over) return; say('Checking...', 'wait'); try { r.stop(); } catch {} timers.push(setTimeout(end, 2500)); };
  const me = mic = { finish, drop: () => { close(); try { r.abort(); } catch {} } };
  let open = false;
  const ready = () => { if (open || over) return; open = true; say('Speak now', 'on'); navigator.vibrate?.(30); timers.push(setTimeout(finish, limit * 1000)); };
  r.onstart = () => timers.push(setTimeout(ready, 400)); r.onaudiostart = ready;
  r.onspeechstart = () => { ready(); if (mine() && !texts.size) say('I can hear you', 'on hearing'); };
  r.onresult = async e => {
    if (over) return; ready(); let final = false;
    for (const res of e.results) { final = res.isFinal; for (const a of res) if (a.transcript.trim()) texts.add(a.transcript.trim()); }
    const all = [...e.results].map(x => x[0].transcript).join('').trim(); if (all) { texts.add(all); best = all; }
    if (!best) return;
    say('I can hear you', 'on hearing'); if ($('#heardLive')) $('#heardLive').textContent = best;
    if (READ && it.type !== 'phrase' && heardRight([...texts], it)) return end();
    clearTimeout(quiet); if (final) end(); else quiet = setTimeout(finish, 1500);
  };
  r.onerror = e => { if (e.error !== 'aborted' || !texts.size) end(e.error); };
  r.onend = () => end();
  renderAnswers(); say('Opening the microphone. Tap Allow if your phone asks.', 'wait');
  try { r.start(); } catch { end('audio-capture'); }
}
function judgeSpeech(c, texts) {
  if (!Q || card() !== c || Q.phase !== 'ask' || !texts.length) return;
  const it = ITEMS[c.id], how = heardHow(texts, it), read = soundsOf(texts[0]).map(r => markOf(r[0])).join(' ');
  const heard = `I heard ${texts[0]}${read && bare(texts[0]) !== bare(it.show) ? ` (${read})` : ''}`; c.heard = texts[0]; c.tries++;
  if (heardRight(texts, it)) return settle(true, praise(), heard + (how === 'soft' ? '. That one has no tone of its own, so compare yours with the recording.' : how === 'tone' ? '. The sounds match, so check your tones against the recording.' : ''), texts[0]);
  if (c.tries >= (Q.exam ? 2 : 3)) return settle(false, 'Not quite', heard + (how === 'tone' ? '. Right sound, different tone.' : ''), texts[0]);
  c.heardNote = heard + (how === 'tone' ? `. Right sound, but tone ${toneOf(it.n[0])} was expected.` : '.') + ' Tap to try again.'; renderAnswers();
}
async function submitHeard() { const v = $('#heard').value.trim(); if (!v) return; const c = card(); await loadReadings(); judgeSpeech(c, [v]); }

/* ---------- microphone check: a live level, then your own voice played back ---------- */
let trial = null;
function openMicCheck() {
  stopMic(); if (screen === 'quiz' && Q?.phase === 'ask') renderAnswers();
  $('#checkSay').textContent = 'Tap Start and talk for 5 seconds. The bar moves when the microphone hears you.';
  $('#checkBar').style.width = '0'; $('#checkMine').hidden = $('#checkModel').hidden = true; $('#checkStart').textContent = 'Start'; $('#checkStart').disabled = false;
  if (!$('#micDialog').open) $('#micDialog').showModal();
}
function endTrial() { const t = trial; trial = null; if (!t) return; cancelAnimationFrame(t.raf); clearTimeout(t.timer); t.stream?.getTracks().forEach(x => x.stop()); t.ctx?.close().catch(() => {}); closeEars(); }
let myVoice = null, myPlayer = null;
async function runTrial() {
  endTrial(); myPlayer?.pause(); const t = trial = { peak: 0 }, say = s => $('#checkSay').textContent = s;
  $('#checkStart').disabled = true; $('#checkMine').hidden = $('#checkModel').hidden = true; say('Opening the microphone. Tap Allow if your phone asks.'); openEars();
  try {
    t.ctx = new (window.AudioContext || window.webkitAudioContext)();
    t.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (trial !== t) return t.stream.getTracks().forEach(x => x.stop());
    await t.ctx.resume();
  } catch (e) {
    if (trial !== t) return; endTrial(); $('#checkStart').disabled = false; $('#checkStart').textContent = 'Try again';
    return say(WHY[e.name === 'NotAllowedError' || !navigator.mediaDevices ? 'not-allowed' : 'audio-capture']().join(' '));
  }
  const an = t.ctx.createAnalyser(), wave = new Uint8Array(an.fftSize = 1024), t0 = performance.now(), parts = [];
  t.ctx.createMediaStreamSource(t.stream).connect(an);
  let rec = null; try { rec = new MediaRecorder(t.stream); rec.ondataavailable = e => e.data.size && parts.push(e.data); rec.start(); } catch {}
  const draw = () => {
    if (trial !== t) return; an.getByteTimeDomainData(wave); let sum = 0; for (const v of wave) sum += ((v - 128) / 128) ** 2;
    const loud = Math.sqrt(sum / wave.length), left = Math.ceil(5 - (performance.now() - t0) / 1000);
    t.peak = Math.max(t.peak, loud); $('#checkBar').style.width = Math.min(100, Math.sqrt(loud) * 200) + '%';
    say(`${t.peak > 0.02 ? 'I can hear you' : 'Talk now'}... ${Math.max(0, left)}`); t.raf = requestAnimationFrame(draw);
  };
  draw();
  t.timer = setTimeout(async () => {
    cancelAnimationFrame(t.raf); const peak = t.peak;
    if (rec) await new Promise(ok => { rec.onstop = ok; rec.stop(); setTimeout(ok, 1500); });
    if (trial !== t) return; endTrial();
    if (myVoice) URL.revokeObjectURL(myVoice); myVoice = parts.length ? URL.createObjectURL(new Blob(parts, { type: rec.mimeType })) : null;
    $('#checkBar').style.width = '0'; $('#checkStart').disabled = false; $('#checkStart').textContent = 'Test again';
    say(peak > 0.02 ? 'I heard you, so the microphone works. If Speak still misses you, the phone is having trouble turning short sounds into text: say it 2 or 3 times in a row.' : 'Almost no sound came in. Hold the phone closer, take off anything covering the microphone, and check that Bluetooth earphones are not in use.');
    $('#checkMine').hidden = !myVoice; $('#checkModel').hidden = !(screen === 'quiz' && Q?.mode === 'speak' && ITEMS[card().id]);
  }, 5000);
}
$('#checkStart').addEventListener('click', runTrial);
$('#checkMine').addEventListener('click', () => { hush(); myPlayer?.pause(); myPlayer = new Audio(myVoice); myPlayer.play().catch(() => { $('#checkSay').textContent = 'The recording could not be played.'; }); });
$('#checkModel').addEventListener('click', () => { myPlayer?.pause(); sayItem(ITEMS[card().id]); });
$('#checkClose').addEventListener('click', () => $('#micDialog').close());
$('#micDialog').addEventListener('close', () => { endTrial(); myPlayer?.pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { mic?.finish(); endTrial(); if ($('#micDialog').open) openMicCheck(); } });
