// MELTING GALLERY — procedural paintings. Every painting is a seeded list of
// painted elements; the right-hand copy is the same list with a few elements
// mutated (recolor / remove / move / resize / flip / add). No assets, no network.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PW = 500, PH = 400; // painting coordinate space

// 12 paintings, 4 galleries x 3. pal: sky top/bottom, far layer, ground, ink, accents.
export const PAINTINGS = [
  { name: 'Harbor Dawn', gallery: 'Gallery I · First Light', bg: 'sea', par: 75, base: 5, cap: 3,
    types: ['boat', 'bird', 'fish', 'cloud', 'shell', 'star'],
    pal: { sky1: '#f7c873', sky2: '#fdeeda', far: '#e8906f', ground: '#1f7a8c', ground2: '#155e6e', ink: '#274156',
      acc: ['#e4572e', '#f2a541', '#ffffff', '#29335c', '#d1495b', '#f6e8c1'] } },
  { name: 'Lantern Festival', gallery: 'Gallery I · First Light', bg: 'night', par: 85, base: 5, cap: 3,
    types: ['lantern', 'star', 'boat', 'moon', 'bird', 'candle'],
    pal: { sky1: '#1b2350', sky2: '#3b2f63', far: '#2a2a55', ground: '#14213d', ground2: '#0d1730', ink: '#0e1330',
      acc: ['#ffb703', '#fb8500', '#ff5d8f', '#ffe8a3', '#90e0a8', '#f4f1de'] } },
  { name: 'Orchard Morning', gallery: 'Gallery I · First Light', bg: 'meadow', par: 90, base: 6, cap: 3,
    types: ['tree', 'flower', 'bird', 'butterfly', 'cloud', 'cat'],
    pal: { sky1: '#a8dadc', sky2: '#f1faee', far: '#95c98f', ground: '#5a9367', ground2: '#43704e', ink: '#2d4a32',
      acc: ['#e63946', '#f4a261', '#ffffff', '#ff8fab', '#ffd166', '#6a4c93'] } },
  { name: 'Cats on the Rooftops', gallery: 'Gallery II · Wild Rooms', bg: 'roofs', par: 95, base: 6, cap: 4,
    types: ['cat', 'house', 'moon', 'star', 'bird', 'candle'],
    pal: { sky1: '#3d348b', sky2: '#7678ed', far: '#4a3f78', ground: '#2b2140', ground2: '#1d1630', ink: '#191024',
      acc: ['#f7b801', '#f18701', '#ffffff', '#ef476f', '#06d6a0', '#ffd6a5'] } },
  { name: 'Coral Reef', gallery: 'Gallery II · Wild Rooms', bg: 'reef', par: 100, base: 6, cap: 4,
    types: ['fish', 'shell', 'star', 'boat', 'flower', 'butterfly'],
    pal: { sky1: '#48cae4', sky2: '#caf0f8', far: '#0096c7', ground: '#0077b6', ground2: '#023e8a', ink: '#03304d',
      acc: ['#ff8500', '#ff5d8f', '#ffd60a', '#ffffff', '#80ed99', '#c77dff'] } },
  { name: 'The Balloon Fair', gallery: 'Gallery II · Wild Rooms', bg: 'meadow', par: 105, base: 7, cap: 4,
    types: ['balloon', 'cloud', 'kite', 'house', 'bird', 'tree'],
    pal: { sky1: '#7ec8e3', sky2: '#fdf6e3', far: '#a7c796', ground: '#6a994e', ground2: '#4c7a38', ink: '#33502a',
      acc: ['#e63946', '#f77f00', '#fcbf49', '#4361ee', '#9b5de5', '#ffffff'] } },
  { name: 'Mushroom Wood', gallery: 'Gallery III · Deep Water & Sky', bg: 'wood', par: 110, base: 7, cap: 4,
    types: ['mushroom', 'tree', 'flower', 'butterfly', 'cat', 'lantern'],
    pal: { sky1: '#2d6a4f', sky2: '#95d5b2', far: '#40916c', ground: '#1b4332', ground2: '#122e22', ink: '#0d2419',
      acc: ['#e63946', '#ffb703', '#ffffff', '#ff8fab', '#b7e4c7', '#f4a261'] } },
  { name: 'Lighthouse Coast', gallery: 'Gallery III · Deep Water & Sky', bg: 'sea', par: 115, base: 7, cap: 5,
    types: ['lighthouse', 'boat', 'shell', 'bird', 'star', 'fish'],
    pal: { sky1: '#355070', sky2: '#e5989b', far: '#6d597a', ground: '#22577a', ground2: '#173f5c', ink: '#1c2b3a',
      acc: ['#ffffff', '#e63946', '#ffd166', '#f4f1de', '#90e0a8', '#ffb4a2'] } },
  { name: 'Tea Garden at Dusk', gallery: 'Gallery III · Deep Water & Sky', bg: 'meadow', par: 120, base: 8, cap: 5,
    types: ['candle', 'flower', 'lantern', 'cat', 'tree', 'butterfly'],
    pal: { sky1: '#c98a7d', sky2: '#f6e3ce', far: '#9caf88', ground: '#5f7161', ground2: '#46564a', ink: '#333f35',
      acc: ['#fff3b0', '#e07a5f', '#ffffff', '#f2cc8f', '#81b29a', '#e5989b'] } },
  { name: 'Star Observatory', gallery: 'Gallery IV · The Grand Melt', bg: 'night', par: 130, base: 8, cap: 5,
    types: ['star', 'moon', 'house', 'cat', 'lantern', 'kite'],
    pal: { sky1: '#0b132b', sky2: '#1c2541', far: '#27355c', ground: '#111a33', ground2: '#0a1122', ink: '#060b18',
      acc: ['#ffe66d', '#ffffff', '#f4a261', '#90e0a8', '#ff8fab', '#a9d6e5'] } },
  { name: 'Autumn Market', gallery: 'Gallery IV · The Grand Melt', bg: 'roofs', par: 140, base: 9, cap: 5,
    types: ['house', 'lantern', 'tree', 'balloon', 'cat', 'candle'],
    pal: { sky1: '#e07a5f', sky2: '#f2cc8f', far: '#b5654d', ground: '#6d4c41', ground2: '#4e352c', ink: '#3a2721',
      acc: ['#ffd166', '#e63946', '#ffffff', '#81b29a', '#f4f1de', '#ffb703'] } },
  { name: 'The Grand Melt', gallery: 'Gallery IV · The Grand Melt', bg: 'night', par: 160, base: 9, cap: 6,
    types: ['boat', 'lantern', 'star', 'flower', 'cat', 'balloon', 'mushroom', 'bird', 'candle', 'house'],
    pal: { sky1: '#2b1055', sky2: '#7597de', far: '#4a2a7a', ground: '#1d0b38', ground2: '#120626', ink: '#0d041f',
      acc: ['#ffd700', '#ff5d8f', '#00f5d4', '#ffffff', '#f15bb5', '#fee440'] } },
];

const ZONE = {
  star: [26, 150], moon: [34, 110], bird: [40, 170], cloud: [30, 130], balloon: [46, 190],
  kite: [40, 180], butterfly: [90, 260], lantern: [60, 300], candle: [250, 372],
  boat: [238, 340], fish: [240, 378], shell: [318, 382], house: [238, 352], tree: [220, 360],
  flower: [286, 382], mushroom: [282, 380], cat: [252, 372], lighthouse: [190, 330],
};
const SIZE = {
  star: 13, moon: 26, bird: 20, cloud: 34, balloon: 30, kite: 24, butterfly: 18, lantern: 20,
  candle: 16, boat: 38, fish: 26, shell: 20, house: 40, tree: 40, flower: 18, mushroom: 26,
  cat: 28, lighthouse: 52,
};

// Build the element list for a painting. count grows with painting index.
export function buildScene(idx, seed) {
  const def = PAINTINGS[idx];
  const rnd = mulberry32(seed * 7919 + idx * 104729 + 17);
  const count = 26 + idx * 2;
  const els = [];
  let guard = 0;
  while (els.length < count && guard++ < 900) {
    const type = def.types[Math.floor(rnd() * def.types.length)];
    if ((type === 'moon' || type === 'lighthouse') && els.some(e => e.type === type)) continue;
    const [y0, y1] = ZONE[type];
    const x = 34 + rnd() * (PW - 68);
    const y = y0 + rnd() * (y1 - y0);
    const s = SIZE[type] * (0.78 + rnd() * 0.5);
    if (els.some(e => Math.hypot(e.x - x, e.y - y) < (e.s + s) * 0.72)) continue;
    els.push({
      id: els.length, type, x, y, s,
      c: def.pal.acc[Math.floor(rnd() * def.pal.acc.length)],
      c2: def.pal.acc[Math.floor(rnd() * def.pal.acc.length)],
      flip: rnd() < 0.5 ? -1 : 1, v: rnd(),
    });
  }
  return els;
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = s => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

// ---- background ----
export function paintBackground(ctx, def, seed) {
  const p = def.pal, rnd = mulberry32(seed * 31 + 7);
  const g = ctx.createLinearGradient(0, 0, 0, PH);
  g.addColorStop(0, p.sky1); g.addColorStop(0.62, p.sky2); g.addColorStop(1, p.ground2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
  // distant layer: hills / rooftops / reef ridge
  ctx.fillStyle = p.far; ctx.globalAlpha = 0.75; ctx.beginPath();
  if (def.bg === 'roofs') {
    let x = -10;
    while (x < PW + 10) { const w = 60 + rnd() * 70, h = 210 + rnd() * 60;
      ctx.moveTo(x, PH); ctx.lineTo(x, h + 26); ctx.lineTo(x + w / 2, h); ctx.lineTo(x + w, h + 26); ctx.lineTo(x + w, PH); x += w - 4; }
  } else {
    ctx.moveTo(0, 268);
    for (let x = 0; x <= PW; x += 25) ctx.lineTo(x, 238 + Math.sin(x * 0.017 + seed) * 26 + rnd() * 10);
    ctx.lineTo(PW, PH); ctx.lineTo(0, PH);
  }
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  // ground / water
  const horizon = def.bg === 'reef' ? 120 : 292;
  const gg = ctx.createLinearGradient(0, horizon, 0, PH);
  gg.addColorStop(0, p.ground); gg.addColorStop(1, p.ground2);
  ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let x = 0; x <= PW; x += 25) ctx.lineTo(x, horizon + Math.sin(x * 0.03 + seed * 2) * 5);
  ctx.lineTo(PW, PH); ctx.lineTo(0, PH); ctx.closePath(); ctx.fill();
  // texture strokes: waves, grass, cobbles, bubbles
  ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = rnd() * PW, y = horizon + 8 + rnd() * (PH - horizon - 14);
    ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    if (def.bg === 'sea' || def.bg === 'reef') { ctx.arc(x, y, 6 + rnd() * 9, Math.PI * 1.08, Math.PI * 1.92); }
    else { ctx.moveTo(x, y); ctx.lineTo(x + 3 - rnd() * 6, y - 6 - rnd() * 6); }
    ctx.stroke();
  }
  // vignette
  const vg = ctx.createRadialGradient(PW / 2, PH / 2, PH * 0.42, PW / 2, PH / 2, PH * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, PW, PH);
}

// ---- element painters (x,y centre, s size, c/c2 colours, flip) ----
function circ(ctx, x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function ell(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 7); ctx.fill();
}
const PAINTERS = {
  star(ctx, e) {
    ctx.fillStyle = e.c; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? e.s * 0.45 : e.s, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx[i ? 'lineTo' : 'moveTo'](e.x + Math.cos(a) * r, e.y + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill(); circ(ctx, e.x, e.y, e.s * 0.22, 'rgba(255,255,255,0.85)');
  },
  moon(ctx, e) {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.flip, 1);
    ctx.fillStyle = e.c; ctx.beginPath();
    ctx.arc(0, 0, e.s, Math.PI * 0.42, Math.PI * 1.58);
    ctx.arc(e.s * 0.52, -e.s * 0.18, e.s * 0.86, Math.PI * 1.45, Math.PI * 0.55, true);
    ctx.closePath(); ctx.fill();
    circ(ctx, -e.s * 0.42, e.s * 0.3, e.s * 0.13, 'rgba(0,0,0,0.14)');
    ctx.restore();
  },
  cloud(ctx, e) {
    ell(ctx, e.x, e.y, e.s, e.s * 0.42, e.c);
    circ(ctx, e.x - e.s * 0.45, e.y - e.s * 0.18, e.s * 0.42, e.c);
    circ(ctx, e.x + e.s * 0.1, e.y - e.s * 0.34, e.s * 0.52, e.c);
    circ(ctx, e.x + e.s * 0.55, e.y - e.s * 0.12, e.s * 0.38, e.c);
    ell(ctx, e.x, e.y + e.s * 0.3, e.s * 0.8, e.s * 0.2, 'rgba(0,0,0,0.10)');
  },
  bird(ctx, e) {
    ctx.strokeStyle = e.c; ctx.lineWidth = Math.max(2.4, e.s * 0.16); ctx.lineCap = 'round';
    const w = e.s, f = Math.sin(e.v * 9) * e.s * 0.22;
    ctx.beginPath(); ctx.moveTo(e.x - w, e.y + f);
    ctx.quadraticCurveTo(e.x - w * 0.4, e.y - e.s * 0.55, e.x, e.y);
    ctx.quadraticCurveTo(e.x + w * 0.4, e.y - e.s * 0.55, e.x + w, e.y + f); ctx.stroke();
    circ(ctx, e.x, e.y, e.s * 0.16, e.c2);
  },
  boat(ctx, e) {
    const s = e.s, f = e.flip;
    ell(ctx, e.x, e.y + s * 0.52, s * 0.95, s * 0.16, 'rgba(255,255,255,0.35)');
    ctx.fillStyle = e.c2; ctx.beginPath();
    ctx.moveTo(e.x - s * 0.95, e.y + s * 0.12); ctx.lineTo(e.x + s * 0.95, e.y + s * 0.12);
    ctx.lineTo(e.x + s * 0.62, e.y + s * 0.55); ctx.lineTo(e.x - s * 0.62, e.y + s * 0.55); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(e.x, e.y + s * 0.12); ctx.lineTo(e.x, e.y - s * 1.15); ctx.stroke();
    ctx.fillStyle = e.c; ctx.beginPath();
    ctx.moveTo(e.x + 3 * f, e.y - s * 1.12); ctx.lineTo(e.x + 3 * f, e.y + s * 0.02); ctx.lineTo(e.x + s * 0.78 * f, e.y + s * 0.02);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath();
    ctx.moveTo(e.x - 3 * f, e.y - s * 0.95); ctx.lineTo(e.x - 3 * f, e.y + s * 0.02); ctx.lineTo(e.x - s * 0.55 * f, e.y + s * 0.02);
    ctx.closePath(); ctx.fill();
    circ(ctx, e.x, e.y - s * 1.22, s * 0.13, e.c2);
  },
  fish(ctx, e) {
    const s = e.s, f = e.flip;
    ell(ctx, e.x, e.y, s, s * 0.52, e.c);
    ctx.fillStyle = e.c2; ctx.beginPath();
    ctx.moveTo(e.x - s * 0.85 * f, e.y); ctx.lineTo(e.x - s * 1.45 * f, e.y - s * 0.55);
    ctx.lineTo(e.x - s * 1.45 * f, e.y + s * 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath();
    ctx.moveTo(e.x - s * 0.1 * f, e.y - s * 0.48); ctx.lineTo(e.x + s * 0.35 * f, e.y);
    ctx.lineTo(e.x - s * 0.1 * f, e.y + s * 0.48); ctx.closePath(); ctx.fill();
    circ(ctx, e.x + s * 0.55 * f, e.y - s * 0.12, s * 0.13, '#fff');
    circ(ctx, e.x + s * 0.58 * f, e.y - s * 0.12, s * 0.07, '#14213d');
  },
  shell(ctx, e) {
    const s = e.s;
    ctx.fillStyle = e.c; ctx.beginPath(); ctx.moveTo(e.x, e.y + s * 0.7);
    ctx.arc(e.x, e.y + s * 0.7, s, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.8;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(e.x, e.y + s * 0.7);
      ctx.lineTo(e.x + Math.sin(i * 0.5) * s, e.y + s * 0.7 - Math.cos(i * 0.5) * s); ctx.stroke(); }
    ell(ctx, e.x, e.y + s * 0.72, s * 0.55, s * 0.2, e.c2);
  },
  lantern(ctx, e) {
    const s = e.s;
    const glow = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, s * 2.1);
    glow.addColorStop(0, 'rgba(255,214,120,0.5)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(e.x, e.y, s * 2.1, 0, 7); ctx.fill();
    ell(ctx, e.x, e.y, s * 0.78, s, e.c);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.6;
    for (const k of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.ellipse(e.x, e.y, s * 0.78 * Math.cos(k * 1.9) + 1, s, 0, 0, 7); ctx.stroke(); }
    ctx.fillStyle = e.c2; ctx.fillRect(e.x - s * 0.4, e.y - s * 1.14, s * 0.8, s * 0.22);
    ctx.fillRect(e.x - s * 0.4, e.y + s * 0.92, s * 0.8, s * 0.22);
    ctx.strokeStyle = e.c2; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(e.x, e.y + s * 1.14); ctx.lineTo(e.x, e.y + s * 1.5); ctx.stroke();
    circ(ctx, e.x, e.y, s * 0.3, 'rgba(255,240,190,0.9)');
  },
  candle(ctx, e) {
    const s = e.s;
    const glow = ctx.createRadialGradient(e.x, e.y - s, 2, e.x, e.y - s, s * 2.4);
    glow.addColorStop(0, 'rgba(255,205,110,0.55)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(e.x, e.y - s, s * 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = e.c; ctx.fillRect(e.x - s * 0.42, e.y - s * 0.4, s * 0.84, s * 1.5);
    ell(ctx, e.x, e.y - s * 0.4, s * 0.42, s * 0.16, 'rgba(255,255,255,0.7)');
    ell(ctx, e.x, e.y - s * 1.05, s * 0.3, s * 0.62, '#ffb703');
    ell(ctx, e.x, e.y - s * 0.95, s * 0.15, s * 0.34, '#fff3b0');
    ell(ctx, e.x, e.y + s * 1.16, s * 0.75, s * 0.18, e.c2);
  },
  flower(ctx, e) {
    const s = e.s;
    ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(e.x, e.y + s * 1.5);
    ctx.quadraticCurveTo(e.x + s * 0.3 * e.flip, e.y + s * 0.7, e.x, e.y); ctx.stroke();
    ell(ctx, e.x + s * 0.42 * e.flip, e.y + s * 0.95, s * 0.45, s * 0.2, '#40916c', -0.6 * e.flip);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + e.v;
      ell(ctx, e.x + Math.cos(a) * s * 0.62, e.y + Math.sin(a) * s * 0.62, s * 0.52, s * 0.34, e.c, a); }
    circ(ctx, e.x, e.y, s * 0.42, e.c2); circ(ctx, e.x, e.y, s * 0.2, 'rgba(255,255,255,0.65)');
  },
  tree(ctx, e) {
    const s = e.s;
    ctx.fillStyle = '#5d4037'; ctx.fillRect(e.x - s * 0.13, e.y + s * 0.1, s * 0.26, s * 1.05);
    circ(ctx, e.x, e.y - s * 0.55, s * 0.78, e.c);
    circ(ctx, e.x - s * 0.55, e.y - s * 0.05, s * 0.55, shade(e.c.startsWith('#') ? e.c : '#40916c', 0.85));
    circ(ctx, e.x + s * 0.55, e.y - s * 0.05, s * 0.55, e.c);
    circ(ctx, e.x - s * 0.25, e.y - s * 0.8, s * 0.4, 'rgba(255,255,255,0.20)');
    for (let i = 0; i < 5; i++) { const a = e.v * 7 + i * 1.9;
      circ(ctx, e.x + Math.cos(a) * s * 0.55, e.y - s * 0.35 + Math.sin(a) * s * 0.5, s * 0.13, e.c2); }
  },
  house(ctx, e) {
    const s = e.s;
    ctx.fillStyle = e.c; ctx.fillRect(e.x - s * 0.8, e.y - s * 0.15, s * 1.6, s * 1.25);
    ctx.fillStyle = e.c2; ctx.beginPath();
    ctx.moveTo(e.x - s * 0.98, e.y - s * 0.12); ctx.lineTo(e.x, e.y - s * 0.95); ctx.lineTo(e.x + s * 0.98, e.y - s * 0.12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe8a3';
    ctx.fillRect(e.x - s * 0.58, e.y + s * 0.14, s * 0.4, s * 0.44);
    ctx.fillRect(e.x + s * 0.2, e.y + s * 0.14, s * 0.4, s * 0.44);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(e.x - s * 0.58, e.y + s * 0.14, s * 0.4, s * 0.44);
    ctx.strokeRect(e.x + s * 0.2, e.y + s * 0.14, s * 0.4, s * 0.44);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(e.x - s * 0.16, e.y + s * 0.55, s * 0.32, s * 0.55);
    circ(ctx, e.x, e.y - s * 0.42, s * 0.17, '#ffe8a3');
  },
  cat(ctx, e) {
    const s = e.s, f = e.flip;
    ell(ctx, e.x, e.y + s * 0.62, s * 0.95, s * 0.18, 'rgba(0,0,0,0.22)');
    ctx.strokeStyle = e.c; ctx.lineWidth = s * 0.24; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(e.x - s * 0.55 * f, e.y + s * 0.45);
    ctx.quadraticCurveTo(e.x - s * 1.25 * f, e.y + s * 0.2, e.x - s * 1.1 * f, e.y - s * 0.55); ctx.stroke();
    ell(ctx, e.x, e.y + s * 0.25, s * 0.72, s * 0.55, e.c);
    circ(ctx, e.x + s * 0.42 * f, e.y - s * 0.42, s * 0.5, e.c);
    ctx.fillStyle = e.c;
    for (const k of [-0.32, 0.3]) { ctx.beginPath();
      ctx.moveTo(e.x + (0.42 + k - 0.18) * s * f, e.y - s * 0.78);
      ctx.lineTo(e.x + (0.42 + k) * s * f, e.y - s * 1.22);
      ctx.lineTo(e.x + (0.42 + k + 0.2) * s * f, e.y - s * 0.72); ctx.closePath(); ctx.fill(); }
    circ(ctx, e.x + s * 0.58 * f, e.y - s * 0.46, s * 0.09, '#14213d');
    circ(ctx, e.x + s * 0.3 * f, e.y - s * 0.46, s * 0.09, '#14213d');
    ell(ctx, e.x + s * 0.1, e.y + s * 0.3, s * 0.34, s * 0.3, e.c2);
  },
  mushroom(ctx, e) {
    const s = e.s;
    ctx.fillStyle = '#f4f1de'; ctx.beginPath();
    ctx.moveTo(e.x - s * 0.34, e.y + s * 0.95); ctx.lineTo(e.x - s * 0.22, e.y - s * 0.05);
    ctx.lineTo(e.x + s * 0.22, e.y - s * 0.05); ctx.lineTo(e.x + s * 0.34, e.y + s * 0.95); ctx.closePath(); ctx.fill();
    ctx.fillStyle = e.c; ctx.beginPath(); ctx.arc(e.x, e.y, s * 0.95, Math.PI, 0); ctx.closePath(); ctx.fill();
    ell(ctx, e.x, e.y, s * 0.95, s * 0.18, shade(e.c.startsWith('#') ? e.c : '#e63946', 0.8));
    for (let i = 0; i < 4; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 4 + e.v * 0.3;
      circ(ctx, e.x + Math.cos(a) * s * 0.58, e.y + Math.sin(a) * s * 0.52, s * 0.15, '#ffffff'); }
    ell(ctx, e.x - s * 0.35, e.y - s * 0.55, s * 0.3, s * 0.14, 'rgba(255,255,255,0.4)', -0.5);
  },
  balloon(ctx, e) {
    const s = e.s;
    ell(ctx, e.x, e.y, s * 0.85, s, e.c);
    ctx.save(); ctx.beginPath(); ctx.ellipse(e.x, e.y, s * 0.85, s, 0, 0, 7); ctx.clip();
    ctx.fillStyle = e.c2; ctx.fillRect(e.x - s * 0.28, e.y - s, s * 0.56, s * 2);
    ell(ctx, e.x - s * 0.4, e.y - s * 0.45, s * 0.2, s * 0.42, 'rgba(255,255,255,0.55)', 0.3);
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(e.x - s * 0.3, e.y + s * 0.92); ctx.lineTo(e.x - s * 0.24, e.y + s * 1.35);
    ctx.moveTo(e.x + s * 0.3, e.y + s * 0.92); ctx.lineTo(e.x + s * 0.24, e.y + s * 1.35); ctx.stroke();
    ctx.fillStyle = '#8d6e63'; ctx.fillRect(e.x - s * 0.3, e.y + s * 1.35, s * 0.6, s * 0.42);
  },
  kite(ctx, e) {
    const s = e.s;
    ctx.fillStyle = e.c; ctx.beginPath();
    ctx.moveTo(e.x, e.y - s); ctx.lineTo(e.x + s * 0.68, e.y); ctx.lineTo(e.x, e.y + s * 1.1); ctx.lineTo(e.x - s * 0.68, e.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = e.c2; ctx.beginPath();
    ctx.moveTo(e.x, e.y - s); ctx.lineTo(e.x + s * 0.68, e.y); ctx.lineTo(e.x, e.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(e.x, e.y + s * 1.1);
    ctx.quadraticCurveTo(e.x + s * 0.7 * e.flip, e.y + s * 1.7, e.x + s * 0.2 * e.flip, e.y + s * 2.3); ctx.stroke();
    circ(ctx, e.x + s * 0.48 * e.flip, e.y + s * 1.55, s * 0.16, e.c2);
    circ(ctx, e.x + s * 0.3 * e.flip, e.y + s * 1.95, s * 0.16, e.c);
  },
  butterfly(ctx, e) {
    const s = e.s, flap = 0.75 + Math.sin(e.v * 12) * 0.2;
    for (const f of [-1, 1]) {
      ell(ctx, e.x + f * s * 0.62 * flap, e.y - s * 0.3, s * 0.62 * flap, s * 0.44, e.c, f * -0.5);
      ell(ctx, e.x + f * s * 0.5 * flap, e.y + s * 0.38, s * 0.48 * flap, s * 0.36, e.c2, f * 0.5);
      circ(ctx, e.x + f * s * 0.62 * flap, e.y - s * 0.32, s * 0.16, 'rgba(255,255,255,0.8)');
    }
    ell(ctx, e.x, e.y, s * 0.16, s * 0.62, '#2b2d42');
    ctx.strokeStyle = '#2b2d42'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(e.x, e.y - s * 0.55); ctx.quadraticCurveTo(e.x - s * 0.4, e.y - s * 1.05, e.x - s * 0.55, e.y - s * 1.15);
    ctx.moveTo(e.x, e.y - s * 0.55); ctx.quadraticCurveTo(e.x + s * 0.4, e.y - s * 1.05, e.x + s * 0.55, e.y - s * 1.15); ctx.stroke();
  },
  lighthouse(ctx, e) {
    const s = e.s;
    const beam = ctx.createLinearGradient(e.x, e.y - s * 1.5, e.x + s * 3.4 * e.flip, e.y - s * 1.9);
    beam.addColorStop(0, 'rgba(255,232,163,0.5)'); beam.addColorStop(1, 'rgba(255,232,163,0)');
    ctx.fillStyle = beam; ctx.beginPath();
    ctx.moveTo(e.x, e.y - s * 1.55); ctx.lineTo(e.x + s * 3.4 * e.flip, e.y - s * 2.15);
    ctx.lineTo(e.x + s * 3.4 * e.flip, e.y - s * 0.95); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const w0 = s * (0.52 - i * 0.07), y0 = e.y + s * 1.1 - i * s * 0.62;
      ctx.fillStyle = i % 2 ? e.c : e.c2; ctx.beginPath();
      ctx.moveTo(e.x - w0, y0); ctx.lineTo(e.x + w0, y0);
      ctx.lineTo(e.x + w0 - s * 0.07, y0 - s * 0.62); ctx.lineTo(e.x - w0 + s * 0.07, y0 - s * 0.62);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2b2d42'; ctx.fillRect(e.x - s * 0.34, e.y - s * 1.78, s * 0.68, s * 0.42);
    circ(ctx, e.x, e.y - s * 1.57, s * 0.17, '#ffe8a3');
    ctx.beginPath(); ctx.moveTo(e.x - s * 0.46, e.y - s * 1.78); ctx.lineTo(e.x, e.y - s * 2.2);
    ctx.lineTo(e.x + s * 0.46, e.y - s * 1.78); ctx.closePath(); ctx.fill();
    ell(ctx, e.x, e.y + s * 1.18, s * 0.85, s * 0.22, 'rgba(0,0,0,0.3)');
  },
};

export function paintElement(ctx, e) {
  const fn = PAINTERS[e.type];
  if (fn) fn(ctx, e);
}

export function paintScene(ctx, def, els, seed) {
  paintBackground(ctx, def, seed);
  const sorted = [...els].sort((a, b) => a.y - b.y);
  for (const e of sorted) paintElement(ctx, e);
}

// ---- differences ----
const KINDS = ['recolor', 'remove', 'move', 'resize', 'flip', 'add'];
// Mutate a copy of els. Returns {right, diffs:[{id,x,y,r,kind,elId,found,bred}]}.
// subtle: 0..1 (later paintings / Master) shrinks move/resize and blends recolor.
export function makeDifferences(def, els, count, rnd, subtle, existing = []) {
  const right = els.map(e => ({ ...e }));
  const diffs = [];
  const used = new Set(existing.map(d => d.elId));
  const spots = existing.map(d => ({ x: d.x, y: d.y }));
  const farEnough = (x, y) => spots.every(p => Math.hypot(p.x - x, p.y - y) > 62);
  let guard = 0;
  while (diffs.length < count && guard++ < 600) {
    const kind = KINDS[Math.floor(rnd() * KINDS.length)];
    if (kind === 'add') {
      const type = def.types[Math.floor(rnd() * def.types.length)];
      const [y0, y1] = ZONE[type];
      const x = 40 + rnd() * (PW - 80), y = y0 + rnd() * (y1 - y0);
      if (!farEnough(x, y)) continue;
      if (els.some(e => Math.hypot(e.x - x, e.y - y) < 46)) continue;
      const el = { id: 10000 + Math.floor(rnd() * 1e6), type, x, y, s: SIZE[type] * (0.85 + rnd() * 0.4),
        c: def.pal.acc[Math.floor(rnd() * def.pal.acc.length)],
        c2: def.pal.acc[Math.floor(rnd() * def.pal.acc.length)], flip: rnd() < 0.5 ? -1 : 1, v: rnd() };
      right.push(el);
      diffs.push({ id: 'd' + el.id, x, y, r: Math.max(24, el.s * 1.05), kind, elId: el.id, found: false, bred: false });
      spots.push({ x, y }); used.add(el.id);
      continue;
    }
    const el = els[Math.floor(rnd() * els.length)];
    if (used.has(el.id) || !farEnough(el.x, el.y)) continue;
    if (kind === 'flip' && ['star', 'flower', 'mushroom', 'lantern', 'candle', 'shell', 'cloud'].includes(el.type)) continue;
    const rEl = right.find(e => e.id === el.id);
    let dx = el.x, dy = el.y;
    if (kind === 'recolor') {
      let c = def.pal.acc[Math.floor(rnd() * def.pal.acc.length)];
      if (c === el.c) c = def.pal.acc[(def.pal.acc.indexOf(c) + 2) % def.pal.acc.length];
      rEl.c = subtle > 0.55 ? mix(el.c, c, 0.72) : c;
      rEl.c2 = def.pal.acc[Math.floor(rnd() * def.pal.acc.length)];
    } else if (kind === 'remove') {
      right.splice(right.indexOf(rEl), 1);
    } else if (kind === 'move') {
      const d = (subtle > 0.55 ? 30 : 42) + rnd() * 14, a = rnd() * Math.PI * 2;
      rEl.x = Math.min(PW - 36, Math.max(36, el.x + Math.cos(a) * d));
      rEl.y = Math.min(PH - 30, Math.max(30, el.y + Math.sin(a) * d * 0.7));
      dx = (el.x + rEl.x) / 2; dy = (el.y + rEl.y) / 2;
    } else if (kind === 'resize') {
      rEl.s = el.s * (rnd() < 0.5 ? (subtle > 0.55 ? 0.62 : 0.55) : (subtle > 0.55 ? 1.5 : 1.65));
    } else if (kind === 'flip') {
      rEl.flip = -el.flip;
    }
    diffs.push({ id: 'd' + el.id, x: dx, y: dy, r: Math.max(26, el.s * 1.15), kind, elId: el.id, found: false, bred: false });
    spots.push({ x: dx, y: dy }); used.add(el.id);
  }
  return { right, diffs };
}

// Breed one new difference into an existing right-hand scene (the melt rule).
export function breedDifference(def, els, right, diffs, rnd, subtle) {
  const before = diffs.length;
  const res = makeDifferences(def, els, 1, rnd, subtle, diffs);
  if (!res.diffs.length) return null;
  // apply only the new mutation onto the live right scene
  const nd = res.diffs[0];
  if (nd.kind === 'add') {
    const added = res.right.find(e => e.id === nd.elId);
    if (added) right.push(added);
  } else {
    const mutated = res.right.find(e => e.id === nd.elId);
    const live = right.findIndex(e => e.id === nd.elId);
    if (nd.kind === 'remove') { if (live >= 0) right.splice(live, 1); }
    else if (mutated && live >= 0) right[live] = mutated;
  }
  nd.bred = true;
  diffs.push(nd);
  return diffs.length > before ? nd : null;
}
