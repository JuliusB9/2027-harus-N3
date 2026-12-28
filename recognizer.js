// Checks a hand-drawn kana or kanji against the KanjiVG strokes: overall shape first,
// then each stroke's place and direction (which is what separates シ/ツ and ソ/ン).
const Recognizer = (() => {
  const SMALL = 'ぁぃぅぇぉっゃゅょァィゥェォッャュョ', BIG = 'あいうえおつやゆよアイウエオツヤユヨ';
  const big = ch => { const i = SMALL.indexOf(ch); return i < 0 ? ch : BIG[i]; };
  const PER_STROKE = 16, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const lengthOf = s => s.reduce((n, p, i) => i ? n + dist(p, s[i - 1]) : 0, 0);

  function resample(s, n) {
    const total = lengthOf(s);
    if (!total) return Array.from({ length: n }, () => s[0]);
    const out = [s[0]];
    let walked = 0, i = 1;
    for (let k = 1; k < n; k++) {
      const goal = total * k / (n - 1);
      while (i < s.length - 1 && walked + dist(s[i - 1], s[i]) < goal) walked += dist(s[i - 1], s[i++]);
      const d = dist(s[i - 1], s[i]) || 1, t = Math.min(1, (goal - walked) / d);
      out.push([s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t]);
    }
    return out;
  }

  // Centre the drawing and scale its longer side to 1, so size and position don't matter.
  function prepare(strokes) {
    const all = strokes.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const size = Math.max(x1 - x0, y1 - y0, 1), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const norm = strokes.map(s => s.map(([x, y]) => [(x - cx) / size, (y - cy) / size]));
    const total = norm.reduce((n, s) => n + lengthOf(s), 0) || 1;
    return {
      strokes: norm.map(s => resample(s, PER_STROKE)),
      cloud: norm.flatMap(s => resample(s, Math.max(3, Math.round(80 * lengthOf(s) / total)))),
    };
  }

  const nearest = (from, to) => from.reduce((n, p) => n + Math.min(...to.map(q => dist(p, q))), 0) / from.length;
  const mean = (a, b) => a.reduce((n, p, i) => n + dist(p, b[i]), 0) / a.length;

  // Best pairing of drawn strokes to model strokes; a backwards stroke costs a little extra.
  // Long kanji have too many pairings to try them all, so those start in order and swap while it helps.
  function swapPair(cost) {
    const n = cost.length, picks = cost.map((_, i) => i), at = (i, j) => cost[i][j].c;
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        if (at(i, picks[j]) + at(j, picks[i]) < at(i, picks[i]) + at(j, picks[j]) - 1e-9) { [picks[i], picks[j]] = [picks[j], picks[i]]; again = true; }
      }
    }
    return { c: picks.reduce((s, j, i) => s + at(i, j), 0), picks };
  }
  function pair(a, b) {
    const cost = a.map(s => b.map(r => {
      const fwd = mean(s, r), back = mean([...s].reverse(), r) + 0.12;
      return fwd <= back ? { c: fwd, back: false } : { c: back, back: true };
    }));
    let best = { c: Infinity };
    if (a.length > 6) best = swapPair(cost);
    else (function walk(i, used, sum, picks) {
      if (sum >= best.c) return;
      if (i === a.length) { best = { c: sum, picks }; return; }
      for (let j = 0; j < b.length; j++) if (!used.includes(j)) walk(i + 1, [...used, j], sum + cost[i][j].c, [...picks, j]);
    })(0, [], 0, []);
    return { c: best.c / a.length, ordered: best.picks.every((j, i) => i === j), forward: best.picks.every((j, i) => !cost[i][j].back) };
  }

  const cache = {};
  function model(ch) {
    if (cache[ch]) return cache[ch];
    const strokes = STROKES[ch].map(d => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      const len = path.getTotalLength();
      return Array.from({ length: 30 }, (_, i) => { const p = path.getPointAtLength(len * i / 29); return [p.x, p.y]; });
    });
    return cache[ch] = prepare(strokes);
  }

  function score(drawn, ch) {
    const m = model(ch), diff = Math.abs(drawn.strokes.length - m.strokes.length);
    const shape = (nearest(drawn.cloud, m.cloud) + nearest(m.cloud, drawn.cloud)) / 2;
    if (diff) return { s: shape * 2.2 + 0.03 + 0.025 * diff, diff };
    const p = pair(drawn.strokes, m.strokes);
    return { s: shape + p.c * 0.6, diff, ordered: p.ordered, forward: p.forward };
  }

  // How much ink falls in each cell of a 7x7 grid, spread over neighbouring cells.
  function inkMap(cloud) {
    const g = Array(49).fill(0);
    for (const [x, y] of cloud) {
      const u = Math.max(0, Math.min(5.999, (x + 0.5) * 6)), v = Math.max(0, Math.min(5.999, (y + 0.5) * 6)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
      g[j * 7 + i] += (1 - a) * (1 - b); g[j * 7 + i + 1] += a * (1 - b); g[j * 7 + i + 7] += (1 - a) * b; g[j * 7 + i + 8] += a * b;
    }
    return g.map(n => n / cloud.length);
  }
  const kindOf = ch => ch >= '一' ? 'kanji' : ch >= 'ァ' ? 'kata' : 'hira';
  function judge(strokes, target) {
    const t = big(target), drawn = prepare(strokes), own = score(drawn, t);
    let rival = null, others = Object.keys(STROKES).filter(ch => ch !== t && !SMALL.includes(ch) && ch !== 'ー' && kindOf(ch) === kindOf(t));
    if (kindOf(t) === 'kanji') {
      // Thousands of kanji may be loaded, so compare closely only with the ones whose ink sits in the same places.
      const mine = inkMap(drawn.cloud);
      others = others.filter(ch => STROKES[ch].length === strokes.length)
        .map(ch => { const m = model(ch), map = m.map ||= inkMap(m.cloud); return [map.reduce((n, v, i) => n + Math.abs(v - mine[i]), 0), ch]; })
        .sort((a, b) => a[0] - b[0]).slice(0, 24).map(x => x[1]);
    }
    for (const ch of others) {
      const r = score(drawn, ch);
      if (!rival || r.s < rival.s) rival = { ch, s: r.s };
    }
    const ok = own.s < 0.185 && own.s <= (rival?.s ?? 1) + 0.008;
    return { ok, own, rival, looksLike: !ok && rival?.s < 0.15 ? rival.ch : null, want: STROKES[t].length, got: strokes.length };
  }
  return { judge, model, big };
})();
