// How the daruma changes as you collect darumas: at 10, 50, 100, 200, 500, 700 and 1,000, then at every next 1,000.
const LOOKS = [10, 50, 100, 200, 500, 700, 1000];
const lookOf = n => LOOKS.filter(v => n >= v).length + Math.max(0, Math.floor(n / 1000) - 1);
const nextLook = n => LOOKS.find(v => v > n) || (Math.floor(n / 1000) + 1) * 1000;
const spot = (deg, r) => [120 + r * Math.cos(deg * Math.PI / 180), 112 + r * Math.sin(deg * Math.PI / 180)].map(v => v.toFixed(1)).join(' ');
const star = (x, y, r) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? r * 0.48 : r; return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('L')}Z" fill="#fff3b0" stroke="#d98a00" stroke-width="3" stroke-linejoin="round"/>`;
const flower = (x, y, r, fill) => Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180; return `<circle cx="${(x + r * Math.cos(a)).toFixed(1)}" cy="${(y + r * Math.sin(a)).toFixed(1)}" r="${(r * 0.72).toFixed(1)}" fill="${fill}"/>`; }).join('') + `<circle cx="${x}" cy="${y}" r="${(r * 0.45).toFixed(1)}" fill="#ffc91f"/>`;
const FLAMES = '<path d="M22 150C-10 118-4 82 12 58c2 14 8 20 16 22C20 46 36 20 58 4c-2 16 4 24 12 26C74 8 92-10 118-26c-2 18 8 26 18 32 4-10 10-16 20-20-2 18 6 26 16 32 6-4 10-8 12-16 22 20 34 46 28 76 8-2 14-8 16-18 14 28 16 62-12 90Z" fill="#ff8a1f"/><path d="M30 140C10 116 10 92 22 74c4 12 10 16 16 16C34 56 50 34 70 22c0 12 6 18 14 18C88 22 102 4 118-6c0 14 10 22 22 28 6-4 10-8 14-14 2 16 10 24 20 28 4-2 6-4 8-8 16 18 24 36 20 58 6-2 10-6 12-12 6 22 6 44-10 66Z" fill="#ffd23f"/>';
const RAYS = `<path d="${Array.from({ length: 12 }, (_, i) => `M120 112L${spot(i * 30 - 96, 146)}L${spot(i * 30 - 84, 146)}Z`).join('')}" fill="#fff3b0"/>`;
// From 2,000 on: one more star for every 1,000, up to nine, and another colour each time.
const starRing = look => { const n = Math.min(9, look - 7); return n > 0 ? Array.from({ length: n }, (_, i) => star(...spot(-90 + (i - (n - 1) / 2) * (n > 5 ? 20 : 26), 146).split(' ').map(Number), 12)).join('') : ''; };
const CROWN = '<path d="M72 26 62-16l30 18 28-28 28 28 30-18-10 42q-48-14-96 0Z" fill="#ffc91f" stroke="#b87400" stroke-width="4" stroke-linejoin="round"/><circle cx="120" cy="6" r="7" fill="#d9272e"/><circle cx="90" cy="11" r="5" fill="#2f7de1"/><circle cx="150" cy="11" r="5" fill="#2f7de1"/>';
// body, shaded side, shine, trim, text
const COATS = [['#d9272e', '#a5161f', '#f4625c', '#ffc91f', '#a5161f'], ['#d9272e', '#a5161f', '#f4625c', '#ffc91f', '#a5161f'], ['#f283ae', '#d95a8d', '#ffb7d0', '#fff', '#c23b72'], ['#2f7de1', '#1d57ab', '#74b1ff', '#ffc91f', '#1d4d96'], ['#7a48c9', '#552d98', '#a98be8', '#ffc91f', '#4b2589'], ['#2b2730', '#141118', '#5a5464', '#ffc91f', '#2b2730'], ['#f3f5fa', '#c9d2e4', '#fff', '#8fb4e8', '#fff'], ['#ee9f00', '#b87400', '#ffd35c', '#fff', '#b87400']];
const LATER = [['#12a594', '#0b7468', '#5fd6c8', '#ffc91f', '#0b5f56'], ['#e0522d', '#a83415', '#ff9270', '#ffe27a', '#a83415'], ['#c2379a', '#8a1f6b', '#ee7fcf', '#ffc91f', '#8a1f6b'], ['#3a4bc8', '#24308c', '#7d8bf2', '#ffc91f', '#24308c'], ['#4c9a2a', '#30691a', '#8fd06c', '#ffc91f', '#30691a']];
const coatOf = look => COATS[look] || LATER[(look - COATS.length) % LATER.length];
const LOOK_NAME = ['', 'a headband', 'cherry blossoms', 'a straw hat', 'a samurai helmet', 'a coat of fire', 'wings', 'a golden crown'];
const lookName = look => LOOK_NAME[look] || 'a new colour and one more star';
// what is drawn behind the body, and what goes on top of the head
const WINGS = '<path d="M34 128C4 128-26 104-34 64c14 8 24 8 32 6-8-8-12-20-12-32 26 6 52 30 62 62ZM206 128c30 0 60-24 68-64-14 8-24 8-32 6 8-8 12-20 12-32-26 6-52 30-62 62Z" fill="#fff" stroke="#8fb4e8" stroke-width="5" stroke-linejoin="round"/>';
const behind = look => look === 5 ? FLAMES : look === 6 ? WINGS : look >= 7 ? RAYS + starRing(look) : '';
const HEADWEAR = ['',
  '<g><path d="M206 44c14-6 26-4 34 4l-14 6 10 14c-14 2-26-4-32-14Z" fill="#fff" stroke="#c9d2e4" stroke-width="3"/><g clip-path="url(#body-clip)"><path d="M0 48q120-38 240 0v20q-120-40-240 0Z" fill="#fff"/></g><circle cx="120" cy="38" r="8" fill="#d9272e"/></g>',
  flower(76, 28, 13, '#fff') + flower(120, 10, 16, '#ffd3e2') + flower(163, 28, 13, '#fff') + flower(100, 20, 8, '#ffb0cb') + flower(141, 19, 8, '#ffb0cb'),
  '<path d="M120-24 14 40q106 26 212 0Z" fill="#ecc677" stroke="#a8742a" stroke-width="4" stroke-linejoin="round"/><path d="M120-22 62 48M120-22 98 51M120-22l22 73M120-22l58 70M66 9q54 16 108 0" fill="none" stroke="#c4913f" stroke-width="3"/>',
  '<path d="M108 6C82 8 62-6 58-26c-10 26 8 48 46 48ZM132 6c26 2 46-12 50-32 10 26-8 48-46 48Z" fill="#fff3b0" stroke="#b87400" stroke-width="3"/><path d="M36 60C36 20 70 2 120 2s84 18 84 58q-84-32-168 0Z" fill="#343a5c"/><path d="M36 60C32 74 24 82 12 86L22 48ZM204 60c4 14 12 22 24 26l-10-38Z" fill="#d9272e"/><path d="M34 62q86-34 172 0" fill="none" stroke="#ffc91f" stroke-width="8" stroke-linecap="round"/><circle cx="120" cy="22" r="11" fill="#d9272e" stroke="#ffc91f" stroke-width="4"/>',
  '<path d="M120-12c14 14 20 24 14 36-4 8-24 8-28 0-6-12 0-22 14-36Z" fill="#ff8a1f"/><path d="M120 4c7 8 9 14 6 20-3 4-9 4-12 0-3-6-1-12 6-20Z" fill="#ffe27a"/>',
  '<ellipse cx="120" cy="-6" rx="44" ry="11" fill="none" stroke="#b87400" stroke-width="13"/><ellipse cx="120" cy="-6" rx="44" ry="11" fill="none" stroke="#fff3b0" stroke-width="7"/>', CROWN];
const headwear = look => HEADWEAR[Math.min(look, 7)];
