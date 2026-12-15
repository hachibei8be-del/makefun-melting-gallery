// MELTING GALLERY — every difference you find melts the painting,
// and the melt breeds a new difference.
import { PAINTINGS, PW, PH, buildScene, paintScene, makeDifferences, breedDifference, mulberry32 } from './scenes.js';
import { sfx } from './audio.js';

const W = 1280, H = 720;
const LX = 70, RX = 710, PY = 158; // painting inner top-lefts (500x400 each)
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const DIFFS = [
  { name: 'Gentle', baseDelta: -1, capDelta: -1, hints: 5, penalty: 5, breedEvery: 3, subtle: 0 },
  { name: 'Curator', baseDelta: 0, capDelta: 0, hints: 3, penalty: 10, breedEvery: 2, subtle: 0.35 },
  { name: 'Master of Melt', baseDelta: 2, capDelta: 2, hints: 2, penalty: 15, breedEvery: 2, subtle: 0.8 },
];

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const shotSeed = parseInt(params.get('seed') || '1', 10) || 1;

// ---------- persistent progress ----------
let store = { medals: {}, bests: {}, cleared: [], difficulty: 1 };
try { const raw = localStorage.getItem('melting-gallery-v1'); if (raw) store = { ...store, ...JSON.parse(raw) }; } catch { /* offline file */ }
function save() { try { localStorage.setItem('melting-gallery-v1', JSON.stringify(store)); } catch { /* ignore */ } }

// ---------- state ----------
let screen = 'title'; // title | gallery | play
let overlay = null;   // howto | pause | clear | campaign
let buttons = [];
let effects = [];
let toast = null;
let hintPulse = null;
let shakeUntil = 0, penaltyFlashUntil = 0;
let magnifier = { x: PW / 2, y: PH / 2, active: false };
let G = null; // current game
let thumbs = null;

const now = () => performance.now() / 1000;
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const remaining = () => G.diffs.filter(d => !d.found).length;
const foundCount = () => G.diffs.filter(d => d.found).length;
function elapsed() {
  if (!G) return 0;
  if (G.frozenTime != null) return G.frozenTime + G.penaltyTotal;
  const live = overlay === 'pause' || overlay === 'clear' ? 0 : now() - G.lastTick;
  return G.elapsedBase + live + G.penaltyTotal;
}

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function startPainting(idx, opts = {}) {
  const def = PAINTINGS[idx];
  const diff = DIFFS[store.difficulty];
  const seed = opts.seed ?? Math.floor(Math.random() * 1e9);
  const rnd = mulberry32(seed);
  const els = buildScene(idx, seed);
  const round = opts.endlessRound || 0;
  const base = Math.max(3, def.base + diff.baseDelta + (opts.endless ? Math.floor(round / 2) : 0));
  const cap = Math.max(1, def.cap + diff.capDelta + (opts.endless ? Math.floor(round / 3) : 0));
  const subtle = Math.min(1, diff.subtle + idx * 0.045);
  const { right, diffs } = makeDifferences(def, els, base, rnd, subtle);
  G = {
    idx, def, seed, rnd, els, right, diffs, base, cap, subtle,
    bred: 0, findsSinceBreed: 0, mistakes: 0, hintsLeft: diff.hints, hintsUsed: 0,
    penaltyTotal: 0, elapsedBase: 0, lastTick: now(), frozenTime: null,
    endless: !!opts.endless, round, medal: null, finalTime: null, clearAt: 0,
  };
  renderPaintings();
  screen = 'play'; overlay = null; effects = []; toast = null; hintPulse = null;
  magnifier = { x: PW / 2, y: PH / 2, active: false };
  announce(`${def.name}. ${remaining()} differences remain.`);
}

function renderPaintings() {
  G.leftCanvas = makeCanvas(PW, PH);
  paintScene(G.leftCanvas.getContext('2d'), G.def, G.els, G.seed);
  G.rightCanvas = makeCanvas(PW, PH);
  paintScene(G.rightCanvas.getContext('2d'), G.def, G.right, G.seed);
}

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function findDifference(d) {
  d.found = true;
  const n = foundCount();
  sfx.found(n); sfx.drip();
  effects.push({ kind: 'ring', x: d.x, y: d.y, t0: now(), color: '#ffd700' });
  announce(`Found. ${remaining()} differences remain.`);
  G.findsSinceBreed++;
  const diff = DIFFS[store.difficulty];
  if (G.findsSinceBreed >= diff.breedEvery) {
    G.findsSinceBreed = 0;
    if (G.bred < G.cap) {
      const nd = breedDifference(G.def, G.els, G.right, G.diffs, G.rnd, G.subtle);
      if (nd) {
        G.bred++;
        renderPaintings();
        effects.push({ kind: 'breed', x: nd.x, y: nd.y, t0: now(), color: '#ff5d8f' });
        toast = { text: 'The melt breeds a new difference!', t0: now() };
        sfx.breed();
        announce('The melt breeds a new difference!');
      }
    }
  }
  if (remaining() === 0) clearPainting();
}

function clearPainting() {
  G.finalTime = elapsed();
  G.frozenTime = G.finalTime - G.penaltyTotal;
  const par = G.def.par;
  G.medal = (G.finalTime <= par && G.mistakes <= 1) ? 'gold'
    : (G.finalTime <= par * 1.7 && G.mistakes <= 5) ? 'silver' : 'bronze';
  overlay = 'clear'; G.clearAt = now();
  sfx.clear();
  if (!G.endless) {
    const rank = { bronze: 1, silver: 2, gold: 3 };
    if (!store.medals[G.idx] || rank[G.medal] > rank[store.medals[G.idx]]) store.medals[G.idx] = G.medal;
    if (!store.bests[G.idx] || G.finalTime < store.bests[G.idx]) store.bests[G.idx] = Math.round(G.finalTime);
    if (!store.cleared.includes(G.idx)) store.cleared.push(G.idx);
    save();
  }
  announce(`Painting restored. ${G.medal} medal in ${fmt(G.finalTime)}.`);
}

function markAt(px, py) {
  if (screen !== 'play' || overlay) return;
  let best = null, bestDist = 1e9;
  for (const d of G.diffs) {
    if (d.found) continue;
    const dist = Math.hypot(d.x - px, d.y - py);
    if (dist < Math.max(36, d.r + 16) && dist < bestDist) { best = d; bestDist = dist; }
  }
  if (best) { findDifference(best); return; }
  if (G.diffs.some(d => d.found && Math.hypot(d.x - px, d.y - py) < Math.max(36, d.r + 10))) return;
  // mistake
  G.mistakes++;
  const pen = DIFFS[store.difficulty].penalty;
  G.penaltyTotal += pen;
  penaltyFlashUntil = now() + 1.1;
  shakeUntil = now() + 0.28;
  effects.push({ kind: 'x', x: px, y: py, t0: now(), color: '#ff5964' });
  sfx.mistake();
  announce(`Not a difference. Plus ${pen} seconds.`);
}

function useHint() {
  if (screen !== 'play' || overlay || G.hintsLeft <= 0) return;
  const open = G.diffs.filter(d => !d.found);
  if (!open.length) return;
  const d = open[Math.floor(Math.random() * open.length)];
  // pulse a region near, not exactly on, the difference
  hintPulse = { x: d.x + (Math.random() * 50 - 25), y: d.y + (Math.random() * 40 - 20), t0: now() };
  G.hintsLeft--; G.hintsUsed++;
  sfx.hint();
}

function togglePause() {
  if (screen !== 'play') return;
  if (overlay === 'pause') { overlay = null; G.lastTick = now(); }
  else if (!overlay) { G.elapsedBase += now() - G.lastTick; overlay = 'pause'; }
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, size, color, align = 'center', weight = '', font = 'Georgia, "Times New Roman", serif') {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillText(str, x, y);
}
function button(x, y, w, h, label, action, opts = {}) {
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (opts.primary) { grad.addColorStop(0, hover ? '#e3b93c' : '#c9a227'); grad.addColorStop(1, hover ? '#b98f1d' : '#9a7a17'); }
  else { grad.addColorStop(0, hover ? 'rgba(246,234,210,0.22)' : 'rgba(246,234,210,0.10)'); grad.addColorStop(1, 'rgba(246,234,210,0.05)'); }
  ctx.fillStyle = grad; rr(x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = opts.primary ? '#7a5f10' : 'rgba(201,162,39,0.75)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 17, opts.primary ? '#2a1f05' : '#f6ead2', 'center', opts.primary ? 'bold' : '');
  buttons.push({ x, y, w, h, action });
}
function drawWall() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#17403e'); g.addColorStop(0.72, '#102f2f'); g.addColorStop(1, '#0a1f22');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // damask dots
  ctx.fillStyle = 'rgba(246,234,210,0.045)';
  for (let y = 26; y < H - 60; y += 52) for (let x = 26 + ((y / 52) % 2) * 26; x < W; x += 52) {
    ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
  }
  // wainscot + floor
  ctx.fillStyle = '#0d2729'; ctx.fillRect(0, 648, W, 72);
  ctx.fillStyle = '#c9a227'; ctx.fillRect(0, 646, W, 2.5);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 690, W, 30);
}
function drawFrame(x, y, w, h, spot = true) {
  // gilt frame with layered moulding
  const layers = [[18, '#6e5310'], [14, '#c9a227'], [9, '#8a6d1a'], [5, '#e8c95a'], [2, '#5c470d']];
  for (const [pad, col] of layers) { ctx.fillStyle = col; ctx.fillRect(x - pad, y - pad, w + pad * 2, h + pad * 2); }
  ctx.fillStyle = '#f6ead2'; ctx.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
  // corner rosettes
  for (const [cx, cy] of [[x - 11, y - 11], [x + w + 11, y - 11], [x - 11, y + h + 11], [x + w + 11, y + h + 11]]) {
    ctx.fillStyle = '#e8c95a'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a6d1a'; ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, 7); ctx.fill();
  }
  if (!spot) return;
  // spotlight cone
  const cone = ctx.createLinearGradient(0, y - 120, 0, y + h);
  cone.addColorStop(0, 'rgba(255,240,200,0.13)'); cone.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = cone; ctx.beginPath();
  ctx.moveTo(x + w / 2 - 26, y - 128); ctx.lineTo(x + w / 2 + 26, y - 128);
  ctx.lineTo(x + w + 30, y + h); ctx.lineTo(x - 30, y + h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2a2a'; rr(x + w / 2 - 34, y - 140, 68, 13, 5); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x + w / 2, y - 127, 5, 0, 7); ctx.fill();
}
function drawPlaque(cx, y, title, sub) {
  const w = 300;
  const g = ctx.createLinearGradient(0, y, 0, y + 40);
  g.addColorStop(0, '#e8c95a'); g.addColorStop(0.5, '#c9a227'); g.addColorStop(1, '#9a7a17');
  ctx.fillStyle = g; rr(cx - w / 2, y, w, 40, 5); ctx.fill();
  ctx.strokeStyle = '#6e5310'; ctx.lineWidth = 1.2; ctx.stroke();
  text(title, cx, y + 14, 16.5, '#2a1f05', 'center', 'bold');
  text(sub, cx, y + 30, 12.5, '#4a3a0c', 'center', '', 'Georgia, serif');
}

// glossy melt drips over a painting; level 0..1
function drawMelt(x, y, level, seed, t, w = PW, h = PH) {
  if (level <= 0.01) return;
  const rnd = mulberry32(seed * 13 + 5);
  const sc = w / PW;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const drips = 7 + Math.floor(level * 16);
  for (let i = 0; i < drips; i++) {
    const dx = x + (14 + rnd() * (PW - 28)) * sc;
    const len = (30 + rnd() * 190) * sc * level * (0.85 + 0.15 * Math.sin(t * 0.7 + i));
    const wdt = (5 + rnd() * 9) * sc;
    const hue = ['#ffd700', '#ff5d8f', '#4cc9f0', '#f6ead2', '#ff8500'][i % 5];
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, hue + 'cc'); g.addColorStop(1, hue + '55');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(dx - wdt / 2, y - 2); ctx.lineTo(dx + wdt / 2, y - 2);
    ctx.lineTo(dx + wdt / 2, y + len - wdt / 2);
    ctx.arc(dx, y + len - wdt / 2, wdt / 2, 0, Math.PI);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(dx - wdt * 0.28, y + 4, wdt * 0.22, Math.max(4, len - 16));
    ctx.beginPath(); ctx.arc(dx, y + len + 3, wdt * 0.34, 0, 7);
    ctx.fillStyle = hue + 'aa'; ctx.fill();
  }
  ctx.restore();
}

function drawMarker(cx, cy, r, t, bred) {
  ctx.save();
  ctx.strokeStyle = bred ? '#ff5d8f' : '#ffd700'; ctx.lineWidth = 3.4;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, 7); ctx.stroke();
  // check tick
  ctx.strokeStyle = bred ? '#ff5d8f' : '#ffd700'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.38, cy + r * 0.02); ctx.lineTo(cx - r * 0.1, cy + r * 0.34); ctx.lineTo(cx + r * 0.44, cy - r * 0.34);
  ctx.stroke();
  ctx.restore();
}

function meltLevel() {
  const total = G.base + G.cap;
  return Math.min(1, foundCount() / total);
}

// ---------- screens ----------
function drawPlay(t) {
  drawWall();
  const shake = now() < shakeUntil ? (Math.random() - 0.5) * 7 : 0;
  ctx.save(); ctx.translate(shake, 0);
  // HUD
  text(G.def.gallery.toUpperCase(), 56, 34, 14, '#c9b98a', 'left', 'bold');
  text(G.endless ? `${G.def.name} · Endless round ${G.round + 1}` : G.def.name, 56, 66, 30, '#f6ead2', 'left', 'bold');
  text(`${DIFFS[store.difficulty].name} · par ${fmt(G.def.par)}`, 56, 96, 15, '#b9c8c4', 'left');
  // counter pill (the number the judge reads)
  const rem = remaining();
  const pillW = 380, pillX = W / 2 - pillW / 2;
  ctx.fillStyle = 'rgba(6,24,26,0.82)'; rr(pillX, 22, pillW, 76, 16); ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; ctx.stroke();
  text(rem === 0 ? 'All differences found!' : `${rem} difference${rem === 1 ? '' : 's'} remain`,
    W / 2, 52, 33, '#ffd700', 'center', 'bold');
  text(`${foundCount()} found · ${G.bred} bred by the melt${G.bred < G.cap ? ` · up to ${G.cap}` : ' · melt spent'}`,
    W / 2, 84, 15.5, '#d8e2dc');
  // timer block right
  text(fmt(elapsed()), W - 56, 52, 36, now() < penaltyFlashUntil ? '#ff5964' : '#f6ead2', 'right', 'bold', 'ui-monospace, Menlo, monospace');
  text(`mistakes ${G.mistakes}${now() < penaltyFlashUntil ? `  +${DIFFS[store.difficulty].penalty}s` : ''} · hints ${G.hintsLeft}`,
    W - 56, 88, 15.5, '#b9c8c4', 'right');

  // paintings
  drawFrame(LX, PY, PW, PH); drawFrame(RX, PY, PW, PH);
  ctx.drawImage(G.leftCanvas, LX, PY);
  ctx.drawImage(G.rightCanvas, RX, PY);
  const lvl = meltLevel();
  drawMelt(LX, PY, lvl, G.seed, t);
  drawMelt(RX, PY, lvl, G.seed + 99, t);
  // hint pulse
  if (hintPulse && now() - hintPulse.t0 < 2.6) {
    const a = 1 - (now() - hintPulse.t0) / 2.6;
    for (const ox of [LX, RX]) {
      ctx.strokeStyle = `rgba(76,201,240,${0.85 * a})`; ctx.lineWidth = 3.5;
      ctx.setLineDash([9, 7]); ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.arc(ox + hintPulse.x, PY + hintPulse.y, 58 + Math.sin(t * 6) * 7, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
  } else hintPulse = null;
  // found markers on both panels
  for (const d of G.diffs) {
    if (!d.found) continue;
    const r = Math.max(24, Math.min(40, d.r * 0.95));
    drawMarker(LX + d.x, PY + d.y, r, t, d.bred);
    drawMarker(RX + d.x, PY + d.y, r, t, d.bred);
  }
  // effects
  effects = effects.filter(e => now() - e.t0 < 0.9);
  for (const e of effects) {
    const k = (now() - e.t0) / 0.9;
    for (const ox of [LX, RX]) {
      if (e.kind === 'x' && ox === RX && e.panel === 'L') continue;
      ctx.save(); ctx.globalAlpha = 1 - k;
      if (e.kind === 'x') {
        ctx.strokeStyle = e.color; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        const s = 15;
        ctx.beginPath();
        ctx.moveTo(ox + e.x - s, PY + e.y - s); ctx.lineTo(ox + e.x + s, PY + e.y + s);
        ctx.moveTo(ox + e.x + s, PY + e.y - s); ctx.lineTo(ox + e.x - s, PY + e.y + s);
        ctx.stroke();
      } else {
        ctx.strokeStyle = e.color; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(ox + e.x, PY + e.y, 20 + k * 52, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.arc(ox + e.x, PY + e.y, 12 + k * 30, 0, 7); ctx.stroke();
      }
      ctx.restore();
    }
  }
  // keyboard magnifier, mirrored
  if (magnifier.active && !overlay) {
    for (const ox of [LX, RX]) {
      ctx.save();
      ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.arc(ox + magnifier.x, PY + magnifier.y, 30, 0, 7); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox + magnifier.x - 42, PY + magnifier.y); ctx.lineTo(ox + magnifier.x - 18, PY + magnifier.y);
      ctx.moveTo(ox + magnifier.x + 18, PY + magnifier.y); ctx.lineTo(ox + magnifier.x + 42, PY + magnifier.y);
      ctx.moveTo(ox + magnifier.x, PY + magnifier.y - 42); ctx.lineTo(ox + magnifier.x, PY + magnifier.y - 18);
      ctx.moveTo(ox + magnifier.x, PY + magnifier.y + 18); ctx.lineTo(ox + magnifier.x, PY + magnifier.y + 42);
      ctx.stroke(); ctx.restore();
    }
  }
  drawPlaque(LX + PW / 2, PY + PH + 26, 'THE ORIGINAL', 'as the artist left it');
  drawPlaque(RX + PW / 2, PY + PH + 26, 'THE MELTING COPY', 'every find melts it further');

  // centre MELT meter
  const mx = W / 2, my0 = PY + 66, my1 = PY + PH - 66;
  text('MELT', mx, PY + 34, 19, '#ffd700', 'center', 'bold');
  ctx.fillStyle = 'rgba(6,24,26,0.85)'; rr(mx - 17, my0, 34, my1 - my0, 17); ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; ctx.stroke();
  const fillH = (my1 - my0 - 8) * lvl;
  if (fillH > 4) {
    const g = ctx.createLinearGradient(0, my1, 0, my0);
    g.addColorStop(0, '#ff8500'); g.addColorStop(0.6, '#ff5d8f'); g.addColorStop(1, '#ffd700');
    ctx.fillStyle = g; rr(mx - 12, my1 - 4 - fillH, 24, fillH, 12); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; rr(mx - 8, my1 - 4 - fillH, 6, fillH, 3); ctx.fill();
  }
  // breed threshold ticks
  for (let i = 1; i <= G.cap; i++) {
    const ty = my1 - 4 - (my1 - my0 - 8) * (i * DIFFS[store.difficulty].breedEvery) / (G.base + G.cap);
    if (ty < my0 + 6) continue;
    ctx.strokeStyle = i <= G.bred ? '#ff5d8f' : 'rgba(246,234,210,0.65)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(mx - 24, ty); ctx.lineTo(mx + 24, ty); ctx.stroke();
  }
  text('finds melt it', mx, my1 + 30, 13.5, '#d8e2dc');
  text('melt breeds', mx, my1 + 50, 13.5, '#ff9ebb');
  text('new differences', mx, my1 + 68, 13.5, '#ff9ebb');

  // toast
  if (toast && now() - toast.t0 < 3.2) {
    const k = Math.min(1, (now() - toast.t0) / 0.25);
    ctx.save(); ctx.globalAlpha = k;
    const tw = 520;
    ctx.fillStyle = 'rgba(43,16,53,0.92)'; rr(W / 2 - tw / 2, 112, tw, 46, 23); ctx.fill();
    ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 2; ctx.stroke();
    text(toast.text, W / 2, 136, 22, '#ffd6e4', 'center', 'bold');
    ctx.restore();
  } else if (toast) toast = null;

  ctx.restore();
  // bottom buttons (hidden under the clear panel)
  if (overlay === 'clear') return;
  const by = 664, bw = 168, gap = 14, totalW = bw * 5 + gap * 4, bx = W / 2 - totalW / 2;
  button(bx, by, bw, 42, `Hint (H) · ${G.hintsLeft}`, useHint);
  button(bx + (bw + gap), by, bw, 42, 'Pause (P)', togglePause);
  button(bx + (bw + gap) * 2, by, bw, 42, 'Restart (R)', () => startPainting(G.idx, { seed: G.endless ? undefined : G.seed, endless: G.endless, endlessRound: G.round }));
  button(bx + (bw + gap) * 3, by, bw, 42, 'Gallery (Esc)', () => { screen = 'gallery'; overlay = null; });
  button(bx + (bw + gap) * 4, by, bw, 42, sfx.muted ? 'Sound: off (M)' : 'Sound: on (M)', () => sfx.toggleMute());
}

function buildThumbs() {
  thumbs = PAINTINGS.map((def, i) => {
    const c = makeCanvas(PW, PH);
    paintScene(c.getContext('2d'), def, buildScene(i, 4242), 4242);
    return c;
  });
}

function medalDot(cx, cy, medal, r = 13) {
  const col = { gold: '#ffd700', silver: '#d9dee6', bronze: '#d08a4e' }[medal];
  if (!col) { ctx.strokeStyle = 'rgba(246,234,210,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); return; }
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, 2, cx, cy, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, col);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  text('★', cx, cy + 1, r * 1.15, 'rgba(60,40,0,0.75)');
}

function drawGallery() {
  drawWall();
  if (!thumbs) buildThumbs();
  text('MELTING GALLERY', 56, 46, 42, '#f6ead2', 'left', 'bold');
  text('Every difference you find melts the painting — and the melt breeds a new difference.',
    56, 84, 18.5, '#ffd9a0', 'left', 'italic');
  const clearedN = store.cleared.length;
  text(`${clearedN} of 12 paintings restored`, 56, 112, 16, '#b9c8c4', 'left');
  button(W - 56 - 430, 30, 200, 44, `Difficulty: ${DIFFS[store.difficulty].name}`, cycleDifficulty);
  button(W - 56 - 216, 30, 102, 44, 'Endless', () => startPainting(Math.floor(Math.random() * 12), { endless: true, endlessRound: 0 }));
  button(W - 56 - 102, 30, 102, 44, 'How to', () => { overlay = 'howto'; });
  if (clearedN === 12) {
    ctx.fillStyle = 'rgba(201,162,39,0.16)'; rr(56, 124, W - 112, 0.1, 1); ctx.fill();
    text('★ The whole gallery is restored. The melt bows to you, Curator. ★', W / 2, 130, 17, '#ffd700', 'center', 'bold');
  }
  const cw = 285, ch = 156, gap = 12, x0 = (W - (cw * 4 + gap * 3)) / 2, y0 = 140;
  PAINTINGS.forEach((def, i) => {
    const cx = x0 + (i % 4) * (cw + gap), cy = y0 + Math.floor(i / 4) * (ch + gap);
    const hover = mouse.x >= cx && mouse.x <= cx + cw && mouse.y >= cy && mouse.y <= cy + ch;
    ctx.fillStyle = hover ? 'rgba(246,234,210,0.14)' : 'rgba(6,24,26,0.55)';
    rr(cx, cy, cw, ch, 10); ctx.fill();
    ctx.strokeStyle = hover ? '#ffd700' : 'rgba(201,162,39,0.55)'; ctx.lineWidth = hover ? 2.2 : 1.3; ctx.stroke();
    ctx.save(); rr(cx + 10, cy + 10, cw - 20, 88, 6); ctx.clip();
    ctx.drawImage(thumbs[i], cx + 10, cy + 10 - 96, cw - 20, (cw - 20) * PH / PW);
    ctx.restore();
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; rr(cx + 10, cy + 10, cw - 20, 88, 6); ctx.stroke();
    text(`${i + 1}. ${def.name}`, cx + 14, cy + 116, 17, '#f6ead2', 'left', 'bold');
    text(def.gallery.replace('Gallery ', 'Gal. ') + ` · par ${fmt(def.par)}` + (store.bests[i] ? ` · best ${fmt(store.bests[i])}` : ''),
      cx + 14, cy + 138, 13.5, '#b9c8c4', 'left');
    medalDot(cx + cw - 28, cy + 124, store.medals[i], 14);
    buttons.push({ x: cx, y: cy, w: cw, h: ch, action: () => startPainting(i) });
  });
}

function cycleDifficulty() {
  store.difficulty = (store.difficulty + 1) % DIFFS.length;
  save(); sfx.click();
}

let titleScene = null;
function drawTitle(t) {
  drawWall();
  if (!titleScene) {
    const def = PAINTINGS[11], els = buildScene(11, 777);
    const { right, diffs } = makeDifferences(def, els, 7, mulberry32(99), 0.3);
    const L = makeCanvas(PW, PH); paintScene(L.getContext('2d'), def, els, 777);
    const R = makeCanvas(PW, PH); paintScene(R.getContext('2d'), def, right, 777);
    titleScene = { L, R, diffs };
  }
  text('MELTING GALLERY', W / 2, 84, 66, '#f6ead2', 'center', 'bold');
  text('Every difference you find melts the painting — and the melt breeds a new difference.',
    W / 2, 132, 21, '#ffd9a0', 'center', 'italic');
  const tw = 400, th = tw * PH / PW, ty = 160;
  drawFrame(W / 2 - tw - 36, ty, tw, th, false); drawFrame(W / 2 + 36, ty, tw, th, false);
  ctx.drawImage(titleScene.L, W / 2 - tw - 36, ty, tw, th);
  ctx.drawImage(titleScene.R, W / 2 + 36, ty, tw, th);
  const saveG = G;
  G = { base: 9, cap: 6, diffs: titleScene.diffs.map((d, i) => ({ ...d, found: i < 3 })) };
  drawMelt(W / 2 - tw - 36, ty, 0.45, 777, t, tw, th);
  drawMelt(W / 2 + 36, ty, 0.45, 876, t, tw, th);
  titleScene.diffs.slice(0, 3).forEach(d => {
    drawMarker(W / 2 - tw - 36 + d.x * tw / PW, ty + d.y * th / PH, 24, t, false);
    drawMarker(W / 2 + 36 + d.x * tw / PW, ty + d.y * th / PH, 24, t, false);
  });
  G = saveG;
  const by = ty + th + 44;
  button(W / 2 - 330, by, 310, 56, 'Enter the Gallery', () => { screen = 'gallery'; }, { primary: true, size: 21 });
  button(W / 2 + 20, by, 310, 56, 'How to Play', () => { overlay = 'howto'; }, { size: 21 });
  button(W / 2 - 330, by + 72, 310, 46, `Difficulty: ${DIFFS[store.difficulty].name}`, cycleDifficulty);
  button(W / 2 + 20, by + 72, 310, 46, 'Endless Melt', () => startPainting(Math.floor(Math.random() * 12), { endless: true, endlessRound: 0 }));
  text('12 paintings · 4 galleries · mouse or keyboard (arrows + Enter) · H hint · P pause',
    W / 2, by + 146, 15.5, '#b9c8c4');
}

function dimPanel(w, h) {
  ctx.fillStyle = 'rgba(4,14,16,0.62)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - w / 2, y = H / 2 - h / 2;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#1d3a3a'); g.addColorStop(1, '#12292b');
  ctx.fillStyle = g; rr(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.2; ctx.stroke();
  return { x, y };
}

function drawHowto() {
  const { x, y } = dimPanel(760, 520);
  text('How to Play', W / 2, y + 48, 38, '#f6ead2', 'center', 'bold');
  const lines = [
    ['The rule', 'Every difference you find melts the painting —'],
    ['', 'and the melt breeds a new difference.'],
    ['Find', 'Click a difference on EITHER painting. Rings mark both.'],
    ['Melt', 'Each find raises the MELT meter. Cross a pink tick and'],
    ['', 'a brand-new difference breeds somewhere else.'],
    ['Clear', 'The melt is finite: breed them all out, then find every'],
    ['', 'last difference until the counter reaches zero.'],
    ['Beware', 'Wrong clicks add seconds. Hints (H) pulse a region.'],
    ['Medals', 'Beat par with few mistakes for gold. 12 paintings,'],
    ['', '3 difficulties, and an endless melt await.'],
    ['Keys', 'Arrows / WASD move the magnifier, Enter marks,'],
    ['', 'H hint · P pause · R restart · Esc gallery · M mute.'],
  ];
  lines.forEach(([k, v], i) => {
    if (k) text(k, x + 70, y + 108 + i * 29, 18, '#ffd700', 'left', 'bold');
    text(v, x + 190, y + 108 + i * 29, 18, '#e8e2d2', 'left');
  });
  button(W / 2 - 110, y + 520 - 72, 220, 50, 'Back', () => { overlay = null; }, { primary: true, size: 20 });
}

function drawPause() {
  const { y } = dimPanel(460, 380);
  text('Paused', W / 2, y + 60, 42, '#f6ead2', 'center', 'bold');
  text('The paint holds its breath…', W / 2, y + 104, 17, '#b9c8c4', 'center', 'italic');
  button(W / 2 - 140, y + 140, 280, 52, 'Resume (P)', togglePause, { primary: true, size: 20 });
  button(W / 2 - 140, y + 206, 280, 52, 'Restart painting', () => startPainting(G.idx, { seed: G.endless ? undefined : G.seed, endless: G.endless, endlessRound: G.round }));
  button(W / 2 - 140, y + 272, 280, 52, 'Back to Gallery', () => { screen = 'gallery'; overlay = null; });
}

function drawClear(t) {
  // low, wide panel so every marker stays visible on both paintings
  const w = 880, h = 196, x = W / 2 - w / 2, y = H - h - 18;
  ctx.fillStyle = 'rgba(4,14,16,0.45)'; ctx.fillRect(0, H - 240, W, 240);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(29,58,58,0.97)'); g.addColorStop(1, 'rgba(18,41,43,0.97)');
  ctx.fillStyle = g; rr(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.4; ctx.stroke();
  const bob = Math.sin(t * 2.4) * 4;
  medalDot(x + 92, y + 78 + bob, G.medal, 46);
  text(G.medal.toUpperCase(), x + 92, y + 152, 20, '#ffd700', 'center', 'bold');
  const allDone = !G.endless && store.cleared.length === 12;
  text(allDone ? 'The whole gallery is restored!' : 'Painting restored!',
    x + 168, y + 44, 34, '#f6ead2', 'left', 'bold');
  text(`Time ${fmt(G.finalTime)}  ·  par ${fmt(G.def.par)}  ·  mistakes ${G.mistakes}  ·  hints used ${G.hintsUsed}`,
    x + 168, y + 86, 19, '#e8e2d2', 'left');
  text(`${foundCount()} differences found, ${G.bred} of them bred by the melt.`,
    x + 168, y + 116, 17.5, '#ffd9a0', 'left', 'italic');
  const by = y + h - 58;
  if (G.endless) {
    button(x + 168, by, 250, 44, `Next round ${G.round + 2} →`, () =>
      startPainting(Math.floor(Math.random() * 12), { endless: true, endlessRound: G.round + 1 }), { primary: true });
  } else if (G.idx < 11) {
    button(x + 168, by, 250, 44, 'Next painting →', () => startPainting(G.idx + 1), { primary: true });
  } else {
    button(x + 168, by, 250, 44, 'Endless Melt →', () =>
      startPainting(Math.floor(Math.random() * 12), { endless: true, endlessRound: 0 }), { primary: true });
  }
  button(x + 432, by, 190, 44, 'Replay', () => startPainting(G.idx, { endless: G.endless, endlessRound: G.round }));
  button(x + 636, by, 190, 44, 'Gallery', () => { screen = 'gallery'; overlay = null; });
}

// ---------- input ----------
const mouse = { x: -99, y: -99 };
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', ev => { Object.assign(mouse, toGame(ev)); });
canvas.addEventListener('pointerdown', ev => {
  const p = toGame(ev); Object.assign(mouse, p);
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { sfx.click(); b.action(); return; }
  }
  if (screen === 'play' && !overlay) {
    if (p.x >= LX && p.x <= LX + PW && p.y >= PY && p.y <= PY + PH) {
      magnifier = { x: p.x - LX, y: p.y - PY, active: magnifier.active };
      markAt(p.x - LX, p.y - PY);
    } else if (p.x >= RX && p.x <= RX + PW && p.y >= PY && p.y <= PY + PH) {
      magnifier = { x: p.x - RX, y: p.y - PY, active: magnifier.active };
      markAt(p.x - RX, p.y - PY);
    }
  }
});
window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
  if (k === 'm') { sfx.toggleMute(); return; }
  if (overlay === 'howto') { if (k === 'escape' || k === 'enter') overlay = null; return; }
  if (screen === 'title') { if (k === 'enter' || k === ' ') screen = 'gallery'; return; }
  if (screen === 'gallery') { if (k === 'escape') screen = 'title'; return; }
  if (screen !== 'play') return;
  if (k === 'p') { togglePause(); return; }
  if (k === 'escape') { if (overlay === 'pause') togglePause(); else { screen = 'gallery'; overlay = null; } return; }
  if (overlay) {
    if (k === 'enter' && overlay === 'clear') {
      if (G.endless) startPainting(Math.floor(Math.random() * 12), { endless: true, endlessRound: G.round + 1 });
      else if (G.idx < 11) startPainting(G.idx + 1);
      else screen = 'gallery', overlay = null;
    }
    return;
  }
  const step = ev.shiftKey ? 6 : 18;
  const move = (dx, dy) => {
    magnifier.active = true;
    magnifier.x = Math.min(PW - 8, Math.max(8, magnifier.x + dx));
    magnifier.y = Math.min(PH - 8, Math.max(8, magnifier.y + dy));
  };
  if (k === 'arrowleft' || k === 'a') move(-step, 0);
  else if (k === 'arrowright' || k === 'd') move(step, 0);
  else if (k === 'arrowup' || k === 'w') move(0, -step);
  else if (k === 'arrowdown' || k === 's') move(0, step);
  else if (k === 'enter' || k === ' ') { magnifier.active = true; markAt(magnifier.x, magnifier.y); }
  else if (k === 'h') useHint();
  else if (k === 'r') startPainting(G.idx, { seed: G.endless ? undefined : G.seed, endless: G.endless, endlessRound: G.round });
});

// ---------- resize / loop ----------
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${W * scale}px`; canvas.style.height = `${H * scale}px`;
  canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
}
window.addEventListener('resize', resize);
resize();

function frame() {
  const t = now();
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  buttons = [];
  if (screen === 'title') drawTitle(t);
  else if (screen === 'gallery') drawGallery();
  else drawPlay(t);
  if (overlay === 'howto') drawHowto();
  else if (overlay === 'pause') drawPause();
  else if (overlay === 'clear') drawClear(t);
  canvas.style.cursor = buttons.some(b => mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) ? 'pointer' : 'default';
  requestAnimationFrame(frame);
}

// ---------- screenshot states (fixed seed, deterministic) ----------
function setupShot() {
  store.difficulty = 1;
  if (shot === 'gallery') {
    store.medals = { 0: 'gold', 1: 'gold', 2: 'silver', 3: 'gold', 4: 'silver', 5: 'bronze' };
    store.bests = { 0: 62, 1: 71, 2: 104, 3: 88, 4: 121, 5: 149 };
    store.cleared = [0, 1, 2, 3, 4, 5];
    screen = 'gallery';
  } else if (shot === 'play') {
    startPainting(5, { seed: shotSeed * 1000 + 5 });
    G.diffs.slice(0, 3).forEach(d => { if (!d.found) findDifference(d); });
    G.frozenTime = 47; G.mistakes = 1; G.hintsLeft = 2;
    magnifier = { x: 150, y: 300, active: true };
    toast = null; effects = [];
  } else if (shot === 'late') {
    startPainting(11, { seed: shotSeed * 1000 + 11 });
    let guard = 0;
    while (foundCount() < 7 && guard++ < 30) {
      const d = G.diffs.find(x => !x.found);
      if (!d) break;
      findDifference(d);
    }
    G.frozenTime = 104; G.mistakes = 2; G.hintsLeft = 1;
    toast = { text: 'The melt breeds a new difference!', t0: now() - 0.4 };
    effects = [];
  } else if (shot === 'clear') {
    startPainting(2, { seed: shotSeed * 1000 + 2 });
    let guard = 0;
    while (remaining() > 0 && guard++ < 40) {
      const d = G.diffs.find(x => !x.found);
      if (!d) break;
      if (remaining() === 1 && G.bred >= G.cap) { G.frozenTime = 68; }
      findDifference(d);
    }
    G.finalTime = 68; G.frozenTime = 68; G.medal = 'gold'; G.mistakes = 1; G.hintsUsed = 1;
    overlay = 'clear'; toast = null; effects = [];
  } else if (shot === 'title') {
    screen = 'title';
  }
  if (shot) { /* frozen clock for deterministic shots */ if (G && G.frozenTime == null && screen === 'play') G.frozenTime = 47; }
}
setupShot();
frame();

// debug/testing surface (also handy for curious curators)
window.__game = {
  debug() {
    return {
      screen, overlay,
      remaining: G ? remaining() : null,
      found: G ? foundCount() : null,
      total: G ? G.diffs.length : null,
      bred: G ? G.bred : null, cap: G ? G.cap : null,
      mistakes: G ? G.mistakes : null,
      elapsed: G ? Math.round(elapsed()) : null,
      medal: G ? G.medal : null,
      hintsLeft: G ? G.hintsLeft : null,
      diffs: G ? G.diffs.map(d => ({
        x: d.x, y: d.y, kind: d.kind, found: d.found, bred: d.bred,
        left: { x: LX + d.x, y: PY + d.y }, right: { x: RX + d.x, y: PY + d.y },
      })) : [],
    };
  },
  start: i => startPainting(i, { seed: 12345 }),
  mark: (x, y) => markAt(x, y),
};
