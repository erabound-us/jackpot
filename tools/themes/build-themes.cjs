// Seasonal background themes for Jackpot Analyzer (public/index.html)
// ---------------------------------------------------------------------------
// Single source of truth for the theme CALENDAR and every theme's look.
// Run after any edit:   node tools/themes/build-themes.cjs
// It rewrites two marked blocks inside public/index.html:
//   <!-- JA-THEMES-CALENDAR:BEGIN --> ... <!-- JA-THEMES-CALENDAR:END -->   (head script: picks the theme by date)
//   /* JA-THEMES-CSS:BEGIN */ ... /* JA-THEMES-CSS:END */                     (all theme styles)
// Preview any theme with ?theme=<name>, or hide themes with ?theme=off.
// Rules: CSS/SVG only (no image files), stays behind page content (z-index:-1),
// particles fade out behind the 600px content column, no motion for prefers-reduced-motion.
'use strict';
const fs = require('fs');
const path = require('path');
const INDEX = path.join(__dirname, '..', '..', 'public', 'index.html');

// ── Calendar: [themeName, [startMonth, startDay], [endMonth, endDay]] (inclusive, visitor local date)
// First match wins. A range may wrap the year end (Dec 1 -> Jan 6). Keep the whole year covered.
const CALENDAR = [
  ['holiday',      [12, 1], [1, 6]],
  ['winter',       [1, 7],  [2, 6]],
  ['valentine',    [2, 7],  [2, 14]],
  ['winter',       [2, 15], [3, 9]],
  ['stpatrick',    [3, 10], [3, 17]],
  ['spring',       [3, 18], [5, 20]],
  ['summer',       [5, 21], [6, 27]],
  ['july4',        [6, 28], [7, 5]],
  ['summer',       [7, 6],  [9, 21]],
  ['fall',         [9, 22], [10, 14]],
  ['halloween',    [10, 15], [10, 31]],
  ['thanksgiving', [11, 1], [11, 30]],
];

// ── helpers ────────────────────────────────────────────────────────────────
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const f1 = n => +n.toFixed(1);
function uri(svg) { return 'url("data:image/svg+xml,' + svg.replace(/"/g, "'").replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E') + '")'; }
function svgWrap(w, h, body) { return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`; }

// Particle shapes, drawn around (0,0) at roughly 8px size; scaled per particle
const SHAPES = {
  dot:      c => `<circle r='1.3' fill='${c}'/>`,
  heart:    c => `<path fill='${c}' d='M0 3.2C-4.5 0-4.6-3.9-2.2-4C-1-4.1-.3-3.3 0-2.6C.3-3.3 1-4.1 2.2-4C4.6-3.9 4.5 0 0 3.2Z'/>`,
  shamrock: c => `<g fill='${c}'><circle cy='-2.3' r='1.7'/><circle cx='-2.1' cy='.6' r='1.7'/><circle cx='2.1' cy='.6' r='1.7'/></g><path d='M0 .6Q.4 3 1.5 4.7' stroke='${c}' stroke-width='.7' fill='none'/>`,
  coin:     c => `<circle r='2.6' fill='${c}'/><circle r='1.7' fill='none' stroke='#8a6a10' stroke-width='.5'/>`,
  petal:    c => `<ellipse rx='2.8' ry='1.3' fill='${c}'/>`,
  leaf:     c => `<path fill='${c}' d='M0-4.6L1-2.2 2.9-3.1 2.4-1 4.4-.6 2.6.9 3.1 2.7 1 2 .3 4.6H-.3L-1 2-3.1 2.7-2.6.9-4.4-.6-2.4-1-2.9-3.1-1-2.2Z'/>`,
  sparkle:  c => `<path fill='${c}' d='M0-4L.9-.9 4 0 .9.9 0 4-.9.9-4 0-.9-.9Z'/>`,
  star:     c => { let p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.6 : 4, a = Math.PI / 5 * i - Math.PI / 2; p.push(f1(Math.cos(a) * r) + ',' + f1(Math.sin(a) * r)); } return `<polygon fill='${c}' points='${p.join(' ')}'/>`; },
  bat:      c => `<path fill='${c}' d='M0 0C-2-2-5-2.2-7.5-1C-5.5 0-5.3 1-4.4 2.2C-3.2 1-1.4 1 0 2.3C1.4 1 3.2 1 4.4 2.2C5.3 1 5.5 0 7.5-1C5-2.2 2-2 0 0Z'/>`,
};
// A square tile of randomly placed particles; tiles repeat seamlessly
function particleTile({ size, count, seed, shapes, colors, scale = [0.8, 1.4], rotate = true }) {
  const r = rng(seed); let body = '';
  for (let i = 0; i < count; i++) {
    const s = scale[0] + r() * (scale[1] - scale[0]), m = 8 * s;
    const x = f1(m + r() * (size - 2 * m)), y = f1(m + r() * (size - 2 * m));
    const shape = shapes[Math.floor(r() * shapes.length)], col = colors[Math.floor(r() * colors.length)];
    const rot = rotate ? Math.round(r() * 360) : 0, op = f1(0.6 + r() * 0.4);
    body += `<g transform='translate(${x} ${y}) rotate(${rot}) scale(${f1(s)})' opacity='${op}'>${SHAPES[shape](col)}</g>`;
  }
  return uri(svgWrap(size, size, body));
}

// ── Bottom silhouettes (repeat-x along the bottom edge) ───────────────────
function pines(col = '#0a1a24', cap = '#dbe7ff') {
  const trees = [[10, 70, 46], [60, 105, 58], [120, 80, 48], [165, 120, 64], [230, 90, 52], [280, 70, 44], [320, 112, 60], [385, 84, 50], [430, 100, 56], [490, 76, 46], [535, 118, 62]];
  let b = `<g fill='${col}'>`;
  for (const [x, h, w] of trees) for (let t = 0; t < 3; t++) { const tw = w * (1 - t * 0.22), top = 132 - h + t * h * 0.18, bot = 132 - t * h * 0.26, cx = x + w / 2; b += `<polygon points='${f1(cx - tw / 2)},${f1(bot)} ${f1(cx)},${f1(top)} ${f1(cx + tw / 2)},${f1(bot)}'/>`; }
  b += '</g>';
  for (const [x, h, w] of trees) { const cx = x + w / 2, top = 132 - h; b += `<polygon fill='${cap}' fill-opacity='.55' points='${f1(cx - 5)},${f1(top + 9)} ${f1(cx)},${top} ${f1(cx + 5)},${f1(top + 9)}'/>`; }
  b += `<path fill='#cfdcf5' fill-opacity='.16' d='M0 130Q150 122 300 130T600 130V140H0Z'/>`;
  return { img: uri(svgWrap(600, 140, b)), size: '600px 140px' };
}
function hills(back, front, snow) {
  const b = `<path fill='${back}' d='M0 92Q120 58 250 88T520 78Q570 72 600 92V140H0Z'/><path fill='${front}' d='M0 118Q100 96 210 112T430 106Q520 98 600 118V140H0Z'/>` + (snow ? `<path fill='${snow}' fill-opacity='.18' d='M0 118Q100 96 210 112T430 106Q520 98 600 118V122Q520 104 430 110T210 116Q100 100 0 122Z'/>` : '');
  return { img: uri(svgWrap(600, 140, b)), size: '600px 140px' };
}
function palms(col = '#120d1c') {
  let b = '';
  const palm = (x, lean, h) => {
    const tx = x + lean, ty = 220 - h;
    let s = `<path d='M${x} 220Q${x + lean * 0.2} ${220 - h * 0.5} ${tx} ${ty}' stroke='${col}' stroke-width='7' fill='none' stroke-linecap='round'/>`;
    for (const [dx, dy] of [[-46, 18], [-38, -8], [-14, -26], [16, -26], [40, -8], [48, 18], [-24, 30], [28, 30]]) s += `<path d='M${tx} ${ty}Q${tx + dx * 0.5} ${ty + dy * 0.3 - 14} ${tx + dx} ${ty + dy}' stroke='${col}' stroke-width='5' fill='none' stroke-linecap='round'/>`;
    return s;
  };
  b += palm(110, 22, 170) + palm(150, -14, 130) + palm(760, -20, 160);
  b += `<path fill='${col}' d='M0 212Q450 200 900 212V220H0Z'/>`;
  return { img: uri(svgWrap(900, 220, b)), size: '900px 220px' };
}
function bareTrees(col = '#0d0816', seed = 5) {
  // one combined path per stroke width keeps the SVG small
  const r = rng(seed), byW = {};
  const branch = (x, y, len, ang, w, d) => {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len, k = f1(w);
    byW[k] = (byW[k] || '') + 'M' + f1(x) + ' ' + f1(y) + 'L' + f1(x2) + ' ' + f1(y2);
    if (d > 0) { const n = d > 2 ? 2 : 2 + (r() < 0.3 ? 1 : 0); for (let i = 0; i < n; i++) branch(x2, y2, len * (0.64 + r() * 0.14), ang + (r() - 0.5) * 1.25, w * 0.62, d - 1); }
  };
  branch(90, 200, 54, -Math.PI / 2 - 0.1, 7, 4); branch(470, 200, 46, -Math.PI / 2 + 0.12, 6, 4); branch(760, 200, 38, -Math.PI / 2, 5, 3);
  let b = Object.entries(byW).map(([w, d]) => `<path d='${d}' stroke='${col}' stroke-width='${w}' stroke-linecap='round'/>`).join('');
  b += `<path fill='${col}' d='M0 196Q300 186 600 196T900 194V200H0Z'/>`;
  return { img: uri(svgWrap(900, 200, b)), size: '900px 200px' };
}
function wheat(col = '#1d1208', grain = '#3a2410') {
  const r = rng(11); let stalks = '', grains = '';
  for (let i = 0; i < 26; i++) {
    const x = f1(8 + i * 23 + r() * 8), h = 34 + r() * 30, lean = (r() - 0.5) * 10, tx = f1(x + lean), ty = f1(128 - h);
    stalks += 'M' + x + ' 130Q' + f1(x + lean * 0.3) + ' ' + f1(128 - h * 0.5) + ' ' + tx + ' ' + ty;
    for (let g = 0; g < 4; g++) { const gy = f1(+ty + g * 4); grains += 'M' + f1(tx - 1.6) + ' ' + gy + 'l3.2-2.4' + 'M' + f1(tx + 1.6) + ' ' + gy + 'l-3.2-2.4'; }
  }
  const b = `<path fill='${col}' d='M0 126Q300 116 600 126V140H0Z'/><path d='${stalks}' stroke='${col}' stroke-width='1.6' fill='none'/><path d='${grains}' stroke='${grain}' stroke-width='2.2' stroke-linecap='round' fill='none'/>`;
  return { img: uri(svgWrap(600, 140, b)), size: '600px 140px' };
}
function skyline(col = '#070b1a', lit = '#f5d27a') {
  const r = rng(3); let blocks = '', wins = '', x = 0;
  while (x < 600) {
    const w = 22 + Math.floor(r() * 36), h = 30 + Math.floor(r() * 80);
    blocks += 'M' + x + ' 140V' + (140 - h) + 'h' + w + 'V140Z';
    for (let wy = 140 - h + 6; wy < 132; wy += 9) for (let wx = x + 4; wx < x + w - 4; wx += 7) if (r() < 0.12) wins += 'M' + wx + ' ' + wy + 'h2.4v3h-2.4Z';
    x += w + 2 + Math.floor(r() * 4);
  }
  return { img: uri(svgWrap(600, 140, `<path fill='${col}' d='${blocks}'/><path fill='${lit}' fill-opacity='.55' d='${wins}'/>`)), size: '600px 140px' };
}
// Static firework bursts for the scene background
function bursts() {
  const r = rng(17), byCol = {}, dots = {};
  const cols = ['#ef4444', '#f8fafc', '#60a5fa'];
  for (const [cx, cy, rad] of [[120, 110, 46], [520, 70, 38], [330, 380, 30], [610, 520, 42], [80, 600, 26]]) {
    const c = cols[Math.floor(r() * 3)]; let d = '';
    for (let i = 0; i < 16; i++) { const a = Math.PI * 2 * i / 16, r1 = rad * 0.35, r2 = rad * (0.85 + r() * 0.2); d += 'M' + f1(cx + Math.cos(a) * r1) + ' ' + f1(cy + Math.sin(a) * r1) + 'L' + f1(cx + Math.cos(a) * r2) + ' ' + f1(cy + Math.sin(a) * r2); }
    byCol[c] = (byCol[c] || '') + d; dots[c] = (dots[c] || '') + `<circle cx='${cx}' cy='${cy}' r='2' fill='${c}' fill-opacity='.8'/>`;
  }
  const b = Object.entries(byCol).map(([c, d]) => `<path d='${d}' stroke='${c}' stroke-width='1.4' stroke-linecap='round' stroke-opacity='.55'/>` + dots[c]).join('');
  return { img: uri(svgWrap(700, 700, b)), size: '700px 700px' };
}

// Theme definitions --------------------------------------------------------
const lightsAccent = `height:7px; background: radial-gradient(circle, #ef4444 2.2px, transparent 3.2px) 0 0 / 54px 7px repeat-x, radial-gradient(circle, #22c55e 2.2px, transparent 3.2px) 18px 0 / 54px 7px repeat-x, radial-gradient(circle, #f59e0b 2.2px, transparent 3.2px) 36px 0 / 54px 7px repeat-x; filter:drop-shadow(0 0 3px rgba(255,214,120,0.55)); animation:jaLights 2.6s ease-in-out infinite alternate;`;
const line = (...c) => `height:3px; background:linear-gradient(90deg, ${c.join(', ')});`;
const STARS = 'radial-gradient(1.2px 1.2px at 12% 18%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 28% 42%, rgba(255,255,255,0.5), transparent), radial-gradient(1.4px 1.4px at 71% 22%, rgba(255,255,255,0.7), transparent), radial-gradient(1px 1px at 88% 48%, rgba(255,255,255,0.5), transparent), radial-gradient(1.2px 1.2px at 46% 9%, rgba(255,255,255,0.6), transparent), radial-gradient(1px 1px at 6% 62%, rgba(255,255,255,0.4), transparent), radial-gradient(1px 1px at 94% 70%, rgba(255,255,255,0.4), transparent)';
const snowDots = (n, size, rmin, rmax, seed) => { const r = rng(seed); const o = []; for (let i = 0; i < n; i++) { const x = Math.round(r() * size), y = Math.round(r() * size), rad = f1(rmin + r() * (rmax - rmin)), a = f1(0.55 + r() * 0.4); o.push(`radial-gradient(circle at ${x}px ${y}px, rgba(255,255,255,${a}) ${rad}px, transparent ${f1(rad + 1)}px)`); } return o.join(', '); };

const THEMES = {
  holiday: {
    base: '#0a0f1f', sky: 'linear-gradient(to bottom, #0a0f24 0%, #0c1530 55%, #10213d 100%)',
    layers: [`${pines().img} repeat-x left bottom / ${pines().size}`, 'radial-gradient(ellipse 60% 40% at 15% 0%, rgba(34,197,94,0.16), transparent 70%)', 'radial-gradient(ellipse 55% 35% at 85% 5%, rgba(239,68,68,0.12), transparent 70%)', STARS],
    p1: { raw: snowDots(9, 180, 1.0, 1.8, 7), size: 180, dx: 20, dy: 180, dur: 16, op: 0.75 },
    p2: { raw: snowDots(6, 260, 1.8, 2.8, 23), size: 260, dx: -26, dy: 260, dur: 24, op: 0.6 },
    accent: lightsAccent,
  },
  winter: {
    base: '#080d1e', sky: 'linear-gradient(to bottom, #070b1f 0%, #0b1433 60%, #12204a 100%)',
    layers: [`${hills('#0e1a38', '#0a1430', '#dbe7ff').img} repeat-x left bottom / 600px 140px`, 'radial-gradient(ellipse 50% 35% at 50% 0%, rgba(245,158,11,0.10), transparent 70%)', STARS],
    p1: { tile: particleTile({ size: 220, count: 7, seed: 41, shapes: ['sparkle'], colors: ['#fde68a', '#fbbf24', '#ffffff'], scale: [0.5, 1.0] }), size: 220, dx: 0, dy: 220, dur: 40, op: 0.7, twinkle: true },
    p2: { raw: snowDots(5, 240, 1.0, 1.8, 9), size: 240, dx: 14, dy: 240, dur: 30, op: 0.45 },
    accent: line('transparent', '#fbbf24', '#fde68a', '#fbbf24', 'transparent'),
  },
  valentine: {
    base: '#160a18', sky: 'linear-gradient(to bottom, #12081a 0%, #1f0c24 60%, #2a0f2a 100%)',
    layers: ['radial-gradient(ellipse 55% 40% at 20% 0%, rgba(244,114,182,0.16), transparent 70%)', 'radial-gradient(ellipse 50% 35% at 85% 10%, rgba(239,68,68,0.12), transparent 70%)', STARS],
    p1: { tile: particleTile({ size: 220, count: 7, seed: 5, shapes: ['heart'], colors: ['#f472b6', '#fb7185', '#f9a8d4'], scale: [0.8, 1.4], rotate: false }), size: 220, dx: 16, dy: -220, dur: 26, op: 0.55 },
    p2: { tile: particleTile({ size: 300, count: 4, seed: 9, shapes: ['heart'], colors: ['#ef4444', '#f472b6'], scale: [1.4, 2.0], rotate: false }), size: 300, dx: -20, dy: -300, dur: 38, op: 0.35 },
    accent: line('transparent', '#f472b6', '#ef4444', '#f472b6', 'transparent'),
  },
  stpatrick: {
    base: '#06140e', sky: 'linear-gradient(to bottom, #04110b 0%, #082016 60%, #0c2c1c 100%)',
    layers: [`${hills('#0b2a1a', '#082214').img} repeat-x left bottom / 600px 140px`, 'radial-gradient(ellipse 60% 40% at 20% 0%, rgba(34,197,94,0.18), transparent 70%)', 'radial-gradient(ellipse 45% 30% at 85% 5%, rgba(250,204,21,0.10), transparent 70%)', STARS],
    p1: { tile: particleTile({ size: 220, count: 7, seed: 13, shapes: ['shamrock'], colors: ['#22c55e', '#4ade80', '#16a34a'], scale: [1.1, 1.7] }), size: 220, dx: 18, dy: 220, dur: 22, op: 0.6 },
    p2: { tile: particleTile({ size: 280, count: 4, seed: 21, shapes: ['coin'], colors: ['#facc15', '#eab308'], scale: [0.9, 1.3], rotate: false }), size: 280, dx: -12, dy: 280, dur: 30, op: 0.5 },
    accent: line('transparent', '#16a34a', '#facc15', '#16a34a', 'transparent'),
  },
  spring: {
    base: '#120f24', sky: 'linear-gradient(to bottom, #0f1029 0%, #1d1638 55%, #2b1a3e 100%)',
    layers: [`${hills('#1a2a2c', '#132222').img} repeat-x left bottom / 600px 140px`, 'radial-gradient(ellipse 60% 40% at 25% 0%, rgba(167,139,250,0.16), transparent 70%)', 'radial-gradient(ellipse 50% 35% at 80% 8%, rgba(244,114,182,0.12), transparent 70%)', STARS],
    p1: { tile: particleTile({ size: 220, count: 9, seed: 31, shapes: ['petal'], colors: ['#f9a8d4', '#fbcfe8', '#ffffff', '#c4b5fd'], scale: [1.1, 1.7] }), size: 220, dx: 40, dy: 220, dur: 20, op: 0.6 },
    p2: { tile: particleTile({ size: 300, count: 5, seed: 37, shapes: ['petal'], colors: ['#f472b6', '#fde68a'], scale: [1.6, 2.2] }), size: 300, dx: 60, dy: 300, dur: 30, op: 0.4 },
    accent: line('transparent', '#c4b5fd', '#f9a8d4', '#86efac', 'transparent'),
  },
  summer: {
    base: '#0d0b1e', sky: 'linear-gradient(to bottom, #0b0d24 0%, #1b1436 45%, #3a1b3a 75%, #5a2a2e 100%)',
    layers: [`${palms().img} repeat-x left bottom / ${palms().size}`, 'radial-gradient(ellipse 45% 30% at 50% 100%, rgba(251,146,60,0.30), transparent 70%)', 'radial-gradient(ellipse 50% 30% at 15% 0%, rgba(45,212,191,0.12), transparent 70%)', STARS],
    p1: { tile: particleTile({ size: 240, count: 6, seed: 51, shapes: ['dot'], colors: ['#fde68a', '#fdba74', '#5eead4'], scale: [0.9, 1.5] }), size: 240, dx: 10, dy: -240, dur: 34, op: 0.55, twinkle: true },
    accent: line('transparent', '#2dd4bf', '#fb923c', '#f472b6', 'transparent'),
  },
  july4: {
    base: '#060a1c', sky: 'linear-gradient(to bottom, #050920 0%, #0a1233 60%, #101a44 100%)',
    layers: [`${skyline().img} repeat-x left bottom / 600px 140px`, 'radial-gradient(ellipse 50% 35% at 20% 0%, rgba(239,68,68,0.12), transparent 70%)', 'radial-gradient(ellipse 50% 35% at 80% 0%, rgba(96,165,250,0.14), transparent 70%)', STARS],
    p1: { tile: particleTile({ size: 220, count: 6, seed: 61, shapes: ['star'], colors: ['#ffffff', '#fca5a5', '#93c5fd'], scale: [0.5, 0.9] }), size: 220, dx: 0, dy: 220, dur: 36, op: 0.65, twinkle: true },
    p2: { tile: bursts().img, size: 700, dx: 0, dy: 0, dur: 1, op: 0.75, twinkle: true },
    accent: 'height:4px; background:repeating-linear-gradient(90deg, #ef4444 0 24px, #f8fafc 24px 48px, #3b82f6 48px 72px);',
  },
  fall: {
    base: '#140c0a', sky: 'linear-gradient(to bottom, #110a12 0%, #1e1016 55%, #2c1612 100%)',
    layers: [`${hills('#24140c', '#1a0e08').img} repeat-x left bottom / 600px 140px`, 'radial-gradient(ellipse 60% 40% at 20% 0%, rgba(249,115,22,0.14), transparent 70%)', 'radial-gradient(ellipse 50% 35% at 85% 6%, rgba(234,179,8,0.10), transparent 70%)', STARS],
    p1: { tile: particleTile({ size: 220, count: 7, seed: 71, shapes: ['leaf'], colors: ['#f97316', '#ea580c', '#facc15', '#b91c1c'], scale: [1.1, 1.7] }), size: 220, dx: 36, dy: 220, dur: 20, op: 0.6 },
    p2: { tile: particleTile({ size: 300, count: 4, seed: 77, shapes: ['leaf'], colors: ['#d97706', '#dc2626'], scale: [1.3, 1.8] }), size: 300, dx: -40, dy: 300, dur: 28, op: 0.4 },
    accent: line('transparent', '#b91c1c', '#f97316', '#facc15', 'transparent'),
  },
  halloween: {
    base: '#0c0714', sky: 'linear-gradient(to bottom, #0a0614 0%, #160b24 60%, #22102e 100%)',
    layers: [`${bareTrees().img} repeat-x left bottom / ${bareTrees().size}`, 'radial-gradient(circle at 84% 15%, #f8b24a 0, #f59e0b 34px, rgba(245,158,11,0.28) 37px, transparent 110px)', 'radial-gradient(ellipse 50% 35% at 15% 5%, rgba(168,85,247,0.14), transparent 70%)', STARS],
    p1: { tile: particleTile({ size: 260, count: 4, seed: 81, shapes: ['bat'], colors: ['#3b2350', '#4a2c63'], scale: [2.0, 3.0], rotate: false }), size: 260, dx: 260, dy: -60, dur: 30, op: 0.9 },
    p2: { tile: particleTile({ size: 220, count: 6, seed: 87, shapes: ['dot'], colors: ['#fb923c', '#c084fc'], scale: [0.8, 1.2] }), size: 220, dx: 0, dy: -220, dur: 30, op: 0.5, twinkle: true },
    accent: line('transparent', '#a855f7', '#f97316', '#a855f7', 'transparent'),
  },
  thanksgiving: {
    base: '#140c08', sky: 'linear-gradient(to bottom, #100a10 0%, #22120e 55%, #3a1c0e 100%)',
    layers: [`${wheat().img} repeat-x left bottom / 600px 140px`, 'radial-gradient(ellipse 50% 30% at 50% 100%, rgba(234,88,12,0.22), transparent 70%)', 'radial-gradient(ellipse 50% 35% at 20% 0%, rgba(217,119,6,0.12), transparent 70%)', STARS],
    p1: { tile: particleTile({ size: 230, count: 6, seed: 91, shapes: ['leaf'], colors: ['#d97706', '#b45309', '#f59e0b', '#9a3412'], scale: [1.1, 1.7] }), size: 230, dx: 30, dy: 230, dur: 22, op: 0.55 },
    accent: line('transparent', '#9a3412', '#d97706', '#fde68a', 'transparent'),
  },
};

// ── Build CSS ─────────────────────────────────────────────────────────────
const MASK = 'linear-gradient(to right,#000 0,#000 calc(50% - 370px),rgba(0,0,0,.2) calc(50% - 310px),rgba(0,0,0,.2) calc(50% + 310px),#000 calc(50% + 370px),#000 100%)';
let css = [
  '  /* Seasonal themes: generated by tools/themes/build-themes.cjs -- edit that file, not this block */',
  '  #themeScene { display:none; }',
  '  html.themed body { background:transparent; }',
  '  html.themed #themeScene { display:block; position:fixed; inset:0; z-index:-1; pointer-events:none; overflow:hidden; }',
  `  html.themed #themeScene::before, html.themed #themeScene::after { content:""; position:absolute; inset:-320px; will-change:transform; background-repeat:repeat; -webkit-mask-image:${MASK}; mask-image:${MASK}; animation:jaMove var(--dur,20s) linear infinite; }`,
  '  @keyframes jaMove { from { transform:translate3d(0,0,0); } to { transform:translate3d(var(--dx,0px),var(--dy,0px),0); } }',
  '  @keyframes jaTwinkle { from { opacity:var(--op-lo,.3); } to { opacity:var(--op,.8); } }',
  '  @keyframes jaLights { from { opacity:.65; } to { opacity:1; } }',
  '  html.themed header::after { content:""; position:absolute; left:0; right:0; bottom:-1px; pointer-events:none; }',
];
for (const [name, t] of Object.entries(THEMES)) {
  const sel = `html[data-theme="${name}"]`;
  css.push(`  /* -- ${name} -- */`);
  css.push(`  ${sel} { background:${t.base}; }`);
  css.push(`  ${sel} #themeScene { background:${[...t.layers, t.sky].join(', ')}; }`);
  for (const [pseudo, p] of [['::before', t.p1], ['::after', t.p2]]) {
    if (!p) { css.push(`  ${sel} #themeScene${pseudo} { display:none; }`); continue; }
    const img = p.raw ? p.raw : p.tile;
    const tw = `jaTwinkle ${p.dur > 20 ? 3.4 : 2.6}s ease-in-out infinite alternate`;
    const anim = (p.dx === 0 && p.dy === 0) ? `animation:${tw};` : (p.twinkle ? `animation:jaMove var(--dur) linear infinite, ${tw};` : '');
    css.push(`  ${sel} #themeScene${pseudo} { background-image:${img}; background-size:${p.size}px ${p.size}px; --dx:${p.dx}px; --dy:${p.dy}px; --dur:${p.dur}s; --op:${p.op}; --op-lo:${f1(p.op * 0.4)}; opacity:${p.op}; ${anim} }`);
  }
  css.push(`  ${sel} header::after { ${t.accent} }`);
}
css.push('  @media (prefers-reduced-motion: reduce) { html.themed #themeScene::before, html.themed #themeScene::after, html.themed header::after { animation:none !important; } }');
css.push('  @media (max-width: 640px) { html.themed #themeScene::after { display:none; } html.themed #themeScene::before { -webkit-mask-image:none; mask-image:none; opacity:.35 !important; animation-name:jaMove !important; } }');

// ── Build calendar script ─────────────────────────────────────────────────
const cal = CALENDAR.map(([n, a, b]) => `['${n}',${a[0] * 100 + a[1]},${b[0] * 100 + b[1]}]`).join(',');
const script = [
  '<script>',
  '// Seasonal theme by visitor local date (generated by tools/themes/build-themes.cjs). ?theme=<name> forces one, ?theme=off disables.',
  '(function () {',
  `  var CAL = [${cal}];`,
  `  var NAMES = ${JSON.stringify(Object.keys(THEMES))};`,
  "  var q = (location.search.match(/[?&]theme=([a-z0-9]+)/) || [])[1];",
  "  if (q === 'off') return;",
  '  var d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), name = null;',
  '  if (q && NAMES.indexOf(q) > -1) name = q;',
  '  else for (var i = 0; i < CAL.length; i++) { var a = CAL[i][1], b = CAL[i][2]; if (a <= b ? (md >= a && md <= b) : (md >= a || md <= b)) { name = CAL[i][0]; break; } }',
  "  if (name) { document.documentElement.classList.add('themed'); document.documentElement.setAttribute('data-theme', name); }",
  '})();',
  '</script>'].join('\n');

// ── Write into index.html ─────────────────────────────────────────────────
let html = fs.readFileSync(INDEX, 'utf8');
const NL = html.includes('\r\n') ? '\r\n' : '\n';
function between(s, begin, end, content) {
  const i = s.indexOf(begin), j = s.indexOf(end);
  if (i < 0 || j < i || s.indexOf(begin, i + 1) > -1) throw new Error('marker problem: ' + begin);
  return s.slice(0, i + begin.length) + NL + content + NL + s.slice(j);
}
html = between(html, '<!-- JA-THEMES-CALENDAR:BEGIN -->', '<!-- JA-THEMES-CALENDAR:END -->', script.replace(/\n/g, NL));
html = between(html, '/* JA-THEMES-CSS:BEGIN */', '/* JA-THEMES-CSS:END */', css.join(NL));
fs.writeFileSync(INDEX, html);

// sanity: whole year covered
const covered = [];
for (let m = 1; m <= 12; m++) for (let d = 1; d <= new Date(2024, m, 0).getDate(); d++) { const md = m * 100 + d; const hit = CALENDAR.find(([, a, b]) => { a = a[0] * 100 + a[1]; b = b[0] * 100 + b[1]; return a <= b ? md >= a && md <= b : md >= a || md <= b; }); if (!hit) covered.push(md); }
console.log('themes:', Object.keys(THEMES).length, '| calendar entries:', CALENDAR.length, '| uncovered days:', covered.length ? covered.join(',') : 'none', '| css bytes:', css.join(NL).length);
