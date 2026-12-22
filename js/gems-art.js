/* Самоцветье, рисунок: все текстуры и значки рисуются кодом, готовых картинок нет. */
Ladya.gemsArt = (function () {
  const G = window.GemCore, { T, TX, B, I, D } = G, S = 64;
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
  const TAU = Math.PI * 2;
  function make() {
    const out = {};
    TX.forEach((name, n) => { const c = cv(S), g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; paint(name, g, G.rng(1000 + n * 97)); out[name] = c; });
    return out;
  }
  // мазок, который бесшовно переходит через край плитки
  const wrap = (g, x, y, r, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -r && x + a < S + r && y + b > -r && y + b < S + r) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
  const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, S, S); };
  const blots = (g, r, n, cols, a, b, al) => { for (let i = 0; i < n; i++) { const c = cols[r() * cols.length | 0], w = a + r() * (b - a), h = w * (.5 + r() * .4), t = r() * 3; wrap(g, r() * S, r() * S, b + 2, () => { g.globalAlpha = al || 1; g.rotate(t); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }); } };
  const blades = (g, r, n, cols, len) => { for (let i = 0; i < n; i++) { const c = cols[r() * cols.length | 0], t = r() * TAU, l = len * (.6 + r() * .6); wrap(g, r() * S, r() * S, len * 2, () => { g.rotate(t); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .7, l, 0); g.stroke(); }); } };
  const soil = (g, r) => { fill(g, '#80543f'); blots(g, r, 16, ['#8d6049', '#744a38', '#875a44'], 5, 12, .8); blots(g, r, 9, ['#a67c61', '#5f3b2e'], 1.5, 3.4); };
  const slate = (g, r) => {
    fill(g, '#8b86a6');
    for (let i = 0; i < 8; i++) { const y = i * 8, k = r() * 6; g.fillStyle = ['#948fb0', '#817c9c', '#8f8aab', '#79749a'][i % 4]; g.beginPath(); g.moveTo(0, y + k * .3); g.bezierCurveTo(20, y - 4, 44, y + 5, 64, y + k * .3); g.lineTo(64, y + 7); g.bezierCurveTo(44, y + 11, 20, y + 3, 0, y + 7); g.fill(); }
    g.strokeStyle = 'rgba(66,58,104,.4)'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { const x = r() * 50, y = r() * 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9 + r() * 9, y + r() * 4 - 2); g.stroke(); }
  };
  const scallop = (g, cols, d) => { // дернина свисает на бок фестонами
    g.fillStyle = cols[1]; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(i * 16, 10, 9, 10 + (i % 4 % 2 ? 6 : 1) + d, 0, 0, TAU); g.fill(); }
    g.fillStyle = cols[0]; g.fillRect(0, 0, S, 9); for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(i * 16 + 8, 8, 8, 6 + (i % 2) * 3, 0, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(-8, 8, 8, 9, 0, 0, TAU); g.fill();
  };
  const crystal = (g, x, y, s, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(40,30,70,.45)'; g.beginPath(); g.moveTo(0, -s * 1.5 - 2); g.lineTo(s * .8 + 2, -s * .3); g.lineTo(s * .6 + 2, s + 2); g.lineTo(-s * .6 - 2, s + 2); g.lineTo(-s * .8 - 2, -s * .3); g.fill(); g.fillStyle = c[1]; g.beginPath(); g.moveTo(0, -s * 1.5); g.lineTo(s * .8, -s * .4); g.lineTo(s * .6, s); g.lineTo(-s * .6, s); g.lineTo(-s * .8, -s * .4); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.moveTo(0, -s * 1.5); g.lineTo(-s * .8, -s * .4); g.lineTo(-s * .6, s); g.lineTo(0, s * .5); g.fill(); g.fillStyle = c[2]; g.beginPath(); g.moveTo(0, s * .5); g.lineTo(s * .6, s); g.lineTo(-s * .6, s); g.fill(); g.restore(); };
  const GEM = { oSmol: ['#4a4358', '#2b2637', '#17131f'], oCopper: ['#ffb277', '#d9763c', '#9c4a22'], oTurq: ['#8ff0e2', '#33c2b4', '#17877f'], oAmber: ['#ffe08a', '#f7a823', '#c06f0c'], oLapis: ['#7d9bff', '#3454d8', '#1c2f94'], oGarnet: ['#ff8aa0', '#d32a4e', '#86122e'], oMoon: ['#ffffff', '#d5e6ff', '#9fb4ea'] };
  // восьмиконечная звезда изразца
  const star8 = (g, x, y, r, c) => { g.fillStyle = c; for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r * .72, -r * .72, r * 1.44, r * 1.44); g.restore(); } };
  const rim = (g, l, d) => { g.fillStyle = l; g.fillRect(0, 0, S, 2.5); g.fillRect(0, 0, 2.5, S); g.fillStyle = d; g.fillRect(0, S - 2.5, S, 2.5); g.fillRect(S - 2.5, 0, 2.5, S); };
  const leaves = (g, r, cols, n) => { for (let i = 0; i < n; i++) { const c = cols[Math.min(cols.length - 1, i * cols.length / n | 0)], t = r() * TAU, s = 6 + r() * 3; wrap(g, r() * S, r() * S, 14, () => { g.rotate(t); g.fillStyle = c; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .9, s * 1.2, 0); g.quadraticCurveTo(0, s * .9, -s, 0); g.fill(); g.strokeStyle = 'rgba(20,40,50,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); }); } };
  const stem = (g, x0, x1, y1, c, w) => { g.strokeStyle = c; g.lineWidth = w || 3; g.beginPath(); g.moveTo(x0, 64); g.quadraticCurveTo(x0, (64 + y1) / 2, x1, y1); g.stroke(); };
  const planks = (g, r, c) => { fill(g, c[0]); for (let i = 0; i < 4; i++) { const y = i * 16; g.fillStyle = c[1 + i % 2]; g.fillRect(0, y, S, 14.5); g.strokeStyle = c[3]; g.lineWidth = 1.2; g.beginPath(); const k = 4 + r() * 6; g.moveTo(0, y + k); g.bezierCurveTo(20, y + k - 4, 40, y + k + 4, 64, y + k); g.stroke(); g.fillStyle = c[3]; g.beginPath(); g.arc(i % 2 ? 7 : 57, y + 7, 1.7, 0, TAU); g.fill(); } };

  function paint(n, g, r) {
    if (GEM[n]) { slate(g, r); for (const [x, y, s, a] of [[20, 22, 9, -.35], [44, 40, 10, .4], [18, 50, 6, .15], [48, 14, 5.5, -.2]]) crystal(g, x, y, s, a, GEM[n]); return; }
    switch (n) {
      case 'base': fill(g, '#35304f'); blots(g, r, 14, ['#2a2542', '#443d66'], 6, 13); break;
      case 'soil': soil(g, r); break;
      case 'meadow': fill(g, '#56b98a'); blots(g, r, 9, ['#4dae80', '#62c593'], 7, 13, .7); blades(g, r, 26, ['#7bd3a2', '#45a277', '#69c998'], 5); break;
      case 'meadowS': soil(g, r); scallop(g, ['#5cc091', '#419b72'], 0); break;
      case 'steppe': fill(g, '#dcb45a'); blots(g, r, 9, ['#d2a84e', '#e6c26c'], 7, 13, .7); blades(g, r, 26, ['#f2d68a', '#c4973f', '#e9c873'], 5); break;
      case 'steppeS': soil(g, r); scallop(g, ['#e3bd66', '#bd9040'], 0); break;
      case 'slate': slate(g, r); break;
      case 'sand': fill(g, '#f4d9ae'); g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.strokeStyle = i % 2 ? '#fbe7c6' : '#e7c795'; g.beginPath(); const y = 5 + i * 10.6; g.moveTo(0, y); g.bezierCurveTo(16, y - 6, 30, y + 6, 40, y); g.bezierCurveTo(50, y - 4, 56, y - 2, 64, y); g.stroke(); } blots(g, r, 5, ['#fff3dc', '#dcb583'], 1.5, 2.5); break;
      case 'clay': fill(g, '#a9b8c4'); blots(g, r, 14, ['#b7c5cf', '#9aabb9'], 6, 14, .7); break;
      case 'snow': fill(g, '#f3f6ff'); blots(g, r, 10, ['#ffffff', '#e3eafc'], 6, 13, .8); break;
      case 'snowS': soil(g, r); scallop(g, ['#fafcff', '#cfdaf5'], 3); break;
      case 'water': fill(g, '#3aa9c9'); g.lineWidth = 2.5; for (let i = 0; i < 5; i++) { g.strokeStyle = i % 2 ? 'rgba(255,255,255,.28)' : 'rgba(20,90,140,.25)'; const y = 6 + i * 12.8; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(20, y - 7, 44, y + 7, 64, y); g.stroke(); } break;
      case 'red': fill(g, '#d9694a'); ['#e27a58', '#c85a3e', '#ec9068', '#b94e36', '#dd7050'].forEach((c, i) => { g.fillStyle = c; const y = i * 13; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(22, y + 5, 42, y - 5, 64, y); g.lineTo(64, y + 9); g.bezierCurveTo(42, y + 5, 22, y + 14, 0, y + 9); g.fill(); }); break;
      case 'trunk': fill(g, '#7b5b6b'); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#8b6a79' : '#6b4d5e'; g.beginPath(); const x = i * 13 + 2; g.moveTo(x, 0); g.bezierCurveTo(x + 6, 20, x - 4, 44, x, 64); g.lineTo(x + 7, 64); g.bezierCurveTo(x + 3, 44, x + 13, 20, x + 7, 0); g.fill(); } g.fillStyle = '#4f3747'; for (const [x, y] of [[20, 20], [46, 48]]) { g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 4, y); g.lineTo(x, y + 7); g.lineTo(x - 4, y); g.fill(); } break;
      case 'trunkT': fill(g, '#7b5b6b'); g.fillStyle = '#e2bd92'; g.beginPath(); g.arc(32, 32, 27, 0, TAU); g.fill(); g.strokeStyle = '#c49a6c'; g.lineWidth = 2.5; for (const q of [6, 13, 20]) { g.beginPath(); g.ellipse(32, 32, q, q * .9, .4, 0, TAU); g.stroke(); } break;
      case 'leaf': leaves(g, r, ['#1f7f6b', '#2c9a7c', '#46b78f'], 54); break;
      case 'apri': leaves(g, r, ['#6e9a38', '#8ab648', '#a9cf62'], 50); for (const [x, y] of [[16, 18], [45, 26], [27, 48]]) { g.fillStyle = '#e07a1f'; g.beginPath(); g.arc(x + 1, y + 1, 6, 0, TAU); g.fill(); g.fillStyle = '#ffab4a'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); } break;
      case 'bloom': leaves(g, r, ['#d9608f', '#f387ac', '#ffb3c9'], 56); blots(g, r, 7, ['#fff2d8'], 1.6, 2.4); break;
      case 'poplar': leaves(g, r, ['#7f9a2f', '#a3b93c', '#d0d85c'], 54); break;
      case 'plank': planks(g, r, ['#8f5f3a', '#d9a066', '#cf9459', '#b97e48']); break;
      case 'carved': fill(g, '#b0713f'); rim(g, '#cf8f58', '#8a5229'); g.strokeStyle = '#7a4622'; g.lineWidth = 3.5; for (let k = 0; k < 4; k++) { g.save(); g.translate(32, 32); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-13, -8, -12, -23, 0, -25); g.bezierCurveTo(12, -23, 13, -8, 0, 0); g.stroke(); g.fillStyle = '#e0a56c'; g.beginPath(); g.ellipse(0, -15, 4, 6, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(22, -22, 4.5, 0, TAU); g.fill(); g.restore(); } break;
      case 'brick': fill(g, '#e8cda4'); for (let y = 0; y < 5; y++) for (let x = -1; x < 3; x++) { g.fillStyle = ['#d29a63', '#c88d56', '#dba76f'][r() * 3 | 0]; g.beginPath(); g.roundRect(x * 32 + (y % 2) * 16 + 1.2, y * 12.8 + 1.2, 29.6, 10.4, 2); g.fill(); } break;
      case 'polish': fill(g, '#6f6a8e'); for (const [x, y, c] of [[0, 0, '#a29dbf'], [32, 0, '#918caf'], [0, 32, '#918caf'], [32, 32, '#a29dbf']]) { g.fillStyle = c; g.beginPath(); g.roundRect(x + 1.2, y + 1.2, 29.6, 29.6, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + 26, y + 4); g.lineTo(x + 4, y + 26); g.fill(); } break;
      case 'plaster': fill(g, '#f6ead9'); blots(g, r, 9, ['#fdf4e6', '#ecdcc5'], 7, 15, .6); break;
      case 'glass': g.clearRect(0, 0, S, S); g.strokeStyle = '#d8f4f7'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58); g.strokeStyle = '#8ed2de'; g.lineWidth = 2; g.strokeRect(6, 6, 52, 52); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(15, 30); g.lineTo(30, 15); g.moveTo(17, 41); g.lineTo(27, 31); g.stroke(); break;
      case 'tBlue': fill(g, '#1c8fa0'); for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64]]) star8(g, x, y, 17, '#eaf8f4'); star8(g, 32, 32, 24, '#eaf8f4'); star8(g, 32, 32, 19, '#27b7b5'); star8(g, 32, 32, 10, '#ffd84a'); break;
      case 'tStar': fill(g, '#2743b4'); g.strokeStyle = '#8fb0ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.lineTo(0, 32); g.closePath(); g.stroke(); star8(g, 32, 32, 17, '#f7f3e4'); star8(g, 32, 32, 11, '#3d62e6'); for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64]]) star8(g, x, y, 10, '#ffd84a'); break;
      case 'tRed': fill(g, '#a8213f'); star8(g, 32, 32, 25, '#ffd9b8'); star8(g, 32, 32, 20, '#d63f58'); g.fillStyle = '#ffd9b8'; for (let k = 0; k < 8; k++) { g.save(); g.translate(32, 32); g.rotate(k * Math.PI / 4); g.beginPath(); g.ellipse(0, -9, 3, 6, 0, 0, TAU); g.fill(); g.restore(); } g.fillStyle = '#ffd84a'; for (const [x, y] of [[6, 6], [58, 6], [6, 58], [58, 58]]) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } break;
      case 'suzani': fill(g, '#fbeedb'); g.strokeStyle = '#1a1238'; g.lineWidth = 2; g.strokeRect(3, 3, 58, 58); [[24, '#1a1238'], [21, '#e0392b'], [14, '#ffb347'], [8, '#e0392b'], [4, '#fbeedb']].forEach(([q, c]) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 24; k++) { const a = k * TAU / 24, w = q * (k % 2 ? 1 : .86); g.lineTo(32 + Math.cos(a) * w, 32 + Math.sin(a) * w); } g.fill(); }); g.fillStyle = '#2bb8a4'; for (const [x, y] of [[9, 9], [55, 9], [9, 55], [55, 55]]) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } break;
      case 'lamp': fill(g, '#fff0a8'); { const q = g.createRadialGradient(32, 32, 4, 32, 32, 38); q.addColorStop(0, '#fffdf0'); q.addColorStop(.6, '#ffd84a'); q.addColorStop(1, '#ff9f43'); g.fillStyle = q; g.fillRect(0, 0, S, S); } g.strokeStyle = '#5a2c3e'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, 59, 59); g.lineWidth = 3; g.beginPath(); g.moveTo(32, 3); g.lineTo(61, 32); g.lineTo(32, 61); g.lineTo(3, 32); g.closePath(); g.stroke(); break;
      case 'door': g.clearRect(0, 0, S, S); g.strokeStyle = '#8a4f2b'; g.lineWidth = 8; g.strokeRect(4, 4, 56, 56); g.lineWidth = 5; g.strokeStyle = '#b87442'; for (let k = -48; k < 64; k += 16) { g.beginPath(); g.moveTo(k, 64); g.lineTo(k + 64, 0); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); } g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(53, 32, 4, 0, TAU); g.fill(); break;
      case 'doorO': g.clearRect(0, 0, S, S); g.fillStyle = '#8a4f2b'; g.fillRect(0, 0, 7, 64); g.fillRect(57, 0, 7, 64); g.fillStyle = '#b87442'; g.fillRect(0, 0, 3, 64); g.fillRect(61, 0, 3, 64); break;
      case 'bedT': fill(g, '#c83f4d'); g.fillStyle = '#ffd84a'; for (let i = 0; i < 4; i++) g.fillRect(0, 22 + i * 11, S, 4); g.fillStyle = '#fff6ea'; g.beginPath(); g.roundRect(6, 4, 52, 15, 6); g.fill(); break;
      case 'bedS': fill(g, '#a4683c'); g.fillStyle = '#c83f4d'; g.fillRect(0, 32, S, 14); g.fillStyle = '#ffd84a'; g.fillRect(0, 43, S, 3); break;
      case 'chest': case 'chestT': fill(g, '#5b2f7a'); g.strokeStyle = '#ffd84a'; g.lineWidth = 5; g.strokeRect(3, 3, 58, 58); if (n === 'chest') { g.fillStyle = '#ffd84a'; g.fillRect(0, 22, S, 4); crystal(g, 32, 30, 9, 0, GEM.oTurq); } else star8(g, 32, 32, 15, '#ffd84a'); break;
      case 'beacon': { const q = g.createRadialGradient(32, 32, 2, 32, 32, 44); q.addColorStop(0, '#fff'); q.addColorStop(.5, '#a9f3ea'); q.addColorStop(1, '#7a5cff'); g.fillStyle = q; g.fillRect(0, 0, S, S); star8(g, 32, 32, 19, 'rgba(255,255,255,.7)'); star8(g, 32, 32, 11, '#ff8fb1'); break; }
      case 'melon': fill(g, '#f2bf3b'); for (let i = 0; i < 4; i++) { g.fillStyle = '#d99b22'; g.beginPath(); g.ellipse(i * 16 + 8, 32, 2.5, 34, 0, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(255,245,205,.7)'; g.lineWidth = 1.2; for (let i = 0; i < 16; i++) { const x = r() * 64, y = r() * 64; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 10 - 5, y + r() * 10 - 5); g.stroke(); } break;
      case 'melonT': fill(g, '#f2bf3b'); g.strokeStyle = '#d99b22'; g.lineWidth = 4; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(k * .785) * 48, 32 + Math.sin(k * .785) * 48); g.stroke(); } g.fillStyle = '#6e9a38'; g.beginPath(); g.arc(32, 32, 6, 0, TAU); g.fill(); break;
      case 'tulip': g.clearRect(0, 0, S, S); stem(g, 32, 32, 28, '#2f8f63', 4); g.fillStyle = '#3aa674'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(32, 63); g.quadraticCurveTo(32 + k * 20, 52, 32 + k * 15, 34); g.quadraticCurveTo(32 + k * 6, 48, 32, 63); g.fill(); } g.fillStyle = '#c92a3c'; g.beginPath(); g.moveTo(20, 6); g.lineTo(27, 14); g.lineTo(32, 4); g.lineTo(37, 14); g.lineTo(44, 6); g.quadraticCurveTo(49, 32, 32, 34); g.quadraticCurveTo(15, 32, 20, 6); g.fill(); g.fillStyle = '#ff6b5e'; g.beginPath(); g.moveTo(32, 5); g.quadraticCurveTo(42, 22, 32, 33); g.quadraticCurveTo(22, 22, 32, 5); g.fill(); break;
      case 'grass': g.clearRect(0, 0, S, S); [[24, 10, 14], [30, 26, 6], [34, 40, 10], [38, 54, 20], [28, 18, 30]].forEach(([a, b, y], i) => { stem(g, a, b, y, ['#c9a94c', '#dcc06a', '#b8953c'][i % 3], 3); g.fillStyle = '#fbeec0'; g.save(); g.translate(b, y); g.rotate((b - 32) * .02); g.beginPath(); g.ellipse(0, 0, 4, 8, 0, 0, TAU); g.fill(); g.restore(); }); break;
      case 'shroom': g.clearRect(0, 0, S, S); for (const [x, y, q] of [[24, 34, 13], [44, 46, 9]]) { g.fillStyle = '#d9fff3'; g.fillRect(x - q * .25, y, q * .5, 64 - y); g.fillStyle = '#4fe3c8'; g.beginPath(); g.moveTo(x - q, y + 3); g.quadraticCurveTo(x, y - q * 2.2, x + q, y + 3); g.fill(); g.fillStyle = '#e8fff9'; g.beginPath(); g.arc(x - q * .25, y - q * .4, q * .2, 0, TAU); g.arc(x + q * .35, y - q * .15, q * .15, 0, TAU); g.fill(); } break;
      case 'sapl': g.clearRect(0, 0, S, S); stem(g, 32, 32, 20, '#7b5b6b', 4); g.fillStyle = '#46b78f'; for (const [x, y, a] of [[22, 34, .5], [43, 28, -.6], [32, 14, 1.57]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 11, 6, 0, 0, TAU); g.fill(); g.restore(); } break;
      case 'roof': fill(g, '#a5402f'); for (let y = 4; y >= 0; y--) for (let x = -1; x < 5; x++) { const X = x * 16 + (y % 2) * 8 + 8, Y = y * 16 - 4; g.fillStyle = '#8c3326'; g.beginPath(); g.arc(X, Y + 1.5, 8.4, 0, Math.PI); g.fill(); g.fillStyle = ['#d8604a', '#cb543f', '#e06e55'][r() * 3 | 0]; g.fillRect(X - 7.4, Y - 13, 14.8, 13); g.beginPath(); g.arc(X, Y, 7.4, 0, Math.PI); g.fill(); } break;
      case 'cobble': fill(g, '#5d5878'); for (const [x, y, a, b] of [[14, 13, 12, 10], [42, 11, 13, 9], [62, 24, 9, 11], [-2, 24, 9, 11], [28, 31, 14, 9], [52, 42, 11, 9], [10, 46, 12, 10], [33, 53, 11, 9], [57, 60, 10, 6], [57, -4, 10, 6]]) { g.fillStyle = ['#9a95b4', '#8b86a6', '#a9a4c2'][r() * 3 | 0]; g.beginPath(); g.ellipse(x, y, a, b, r() * .5 - .25, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(x - 2, y - 3, a * .6, b * .45, 0, 0, TAU); g.fill(); } break;
      case 'marble': fill(g, '#eef0f4'); blots(g, r, 6, ['#ffffff', '#e2e5ec'], 9, 15, .7); g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { g.strokeStyle = i % 2 ? 'rgba(130,140,170,.5)' : 'rgba(200,170,120,.45)'; const y = i * 14; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(18, y + 14, 36, y - 10, 64, y + 8); g.stroke(); } rim(g, 'rgba(255,255,255,.8)', 'rgba(140,145,170,.45)'); break;
      case 'dark': planks(g, r, ['#3f2436', '#7a4a5c', '#6d4052', '#593243']); break;
      case 'straw': fill(g, '#e0b64c'); g.lineCap = 'butt'; for (let i = 0; i < 60; i++) { g.strokeStyle = ['#f4d67c', '#c99a34', '#ecc85f'][i % 3]; g.lineWidth = 2; const x = r() * 64, y = r() * 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y + 15); g.stroke(); } g.fillStyle = '#b5563c'; g.fillRect(0, 14, S, 5); g.fillRect(0, 45, S, 5); break;
      case 'copperb': fill(g, '#d9763c'); rim(g, '#ffb277', '#9c4a22'); g.strokeStyle = '#b55d2c'; g.lineWidth = 2; g.strokeRect(9, 9, 46, 46); g.fillStyle = '#ffc797'; for (const [x, y] of [[9, 9], [55, 9], [9, 55], [55, 55]]) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } star8(g, 32, 32, 12, '#ee9258'); break;
      case 'cCoral': case 'cPink': case 'cLemon': case 'cGreen': case 'cBlue': case 'cPlum': { const c = { cCoral: ['#f2684a', '#fa7c5f', '#e35a3d'], cPink: ['#f79ab8', '#ffaec8', '#ea87a8'], cLemon: ['#fad35a', '#ffe07a', '#efc445'], cGreen: ['#53b58c', '#68c59d', '#45a37b'], cBlue: ['#4d8fe0', '#64a3ee', '#3e7ecd'], cPlum: ['#5b4596', '#6b55a8', '#4e3985'] }[n]; fill(g, c[0]); blots(g, r, 11, [c[1], c[2]], 7, 15, .5); break; }
      case 'window': g.clearRect(0, 0, S, S); g.fillStyle = '#e9f6f7'; g.fillRect(0, 0, S, 7); g.fillRect(0, 57, S, 7); g.fillRect(0, 0, 6, S); g.fillRect(58, 0, 6, S); g.fillRect(29, 0, 6, S); g.fillRect(0, 29, S, 6); g.fillStyle = '#2f8fa8'; g.fillRect(0, 0, S, 3); g.fillRect(0, 61, S, 3); star8(g, 32, 32, 6, '#ffd84a'); break;
      case 'iron': fill(g, '#3b3350'); blots(g, r, 8, ['#4a4163', '#2f2842'], 5, 12, .7); break;
      case 'flame': { const q = g.createRadialGradient(32, 32, 3, 32, 32, 44); q.addColorStop(0, '#fffbe6'); q.addColorStop(.6, '#ffe07a'); q.addColorStop(1, '#ffb347'); g.fillStyle = q; g.fillRect(0, 0, S, S); break; }
      case 'ladder': g.clearRect(0, 0, S, S); g.fillStyle = '#b97e48'; g.fillRect(8, 0, 9, S); g.fillRect(47, 0, 9, S); g.fillStyle = '#d9a066'; for (let i = 0; i < 4; i++) g.fillRect(8, 4 + i * 16, 48, 8); break;
      case 'doorW': case 'doorWT': case 'doorBl': case 'doorBT': {
        const blue = n[4] === 'B', top = n.endsWith('T'), c = blue ? ['#1f8fa0', '#2aa9b4', '#126a7a', '#ffe9c9'] : ['#9a5a30', '#b87442', '#6d3c1c', '#ffd08a']; fill(g, c[0]); g.fillStyle = c[2]; g.fillRect(0, 0, 4, S); g.fillRect(60, 0, 4, S); if (top) g.fillRect(0, 0, S, 4); else g.fillRect(0, 60, S, 4); g.fillRect(31, 0, 2, S);
        for (const x of [9, 36]) { g.fillStyle = c[1]; g.beginPath(); g.roundRect(x, 9, 19, 46, top ? [10, 10, 3, 3] : 3); g.fill(); g.strokeStyle = c[2]; g.lineWidth = 2; g.stroke(); star8(g, x + 9.5, top ? 26 : 32, 6, c[3]); g.fillStyle = c[3]; for (const y of top ? [43] : [17, 47]) { g.beginPath(); g.moveTo(x + 9.5, y - 5); g.lineTo(x + 13, y); g.lineTo(x + 9.5, y + 5); g.lineTo(x + 6, y); g.fill(); } }
        if (top) { g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(29, 55, 3.4, 0, TAU); g.arc(35, 55, 3.4, 0, TAU); g.fill(); } break;
      }
      case 'boxS': planks(g, r, ['#4a2c1a', '#b0713f', '#a56636', '#8a5229']); g.fillStyle = '#d9763c'; g.fillRect(6, 0, 6, S); g.fillRect(52, 0, 6, S); break;
      case 'boxT': fill(g, '#8a5229'); g.fillStyle = '#a56636'; g.fillRect(4, 4, 56, 56); g.fillStyle = '#d9763c'; g.fillRect(6, 0, 6, S); g.fillRect(52, 0, 6, S); star8(g, 32, 32, 9, '#e8a05c'); break;
      case 'shelf': fill(g, '#4a2b3d'); for (const y of [5, 35]) { g.fillStyle = '#2c1826'; g.fillRect(5, y, 54, 24); let x = 7; while (x < 52) { const w = 5 + r() * 4, h = 15 + r() * 7; g.fillStyle = ['#e0392b', '#2bb8a4', '#ffd84a', '#4d6bff', '#ff8fb1', '#f6ead9'][r() * 6 | 0]; g.fillRect(x, y + 24 - h, w, h); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 1.5, y + 28 - h, w - 3, 2); x += w + 1; } } break;
      case 'tandS': fill(g, '#cf9a6c'); blots(g, r, 12, ['#dcaa7c', '#bd875a'], 6, 14, .7); g.strokeStyle = '#8f5a3a'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(i * 8, i % 2 ? 24 : 32); g.stroke(); break;
      case 'tandT': fill(g, '#a8734b'); break;
      case 'potS': fill(g, '#c9633f'); g.fillStyle = '#ffe9c9'; g.fillRect(0, 44, S, 5); break;
      case 'petal': fill(g, '#e0392b'); blots(g, r, 8, ['#ff6b5e', '#c92a3c'], 6, 12, .7); break;
      case 'carpR': case 'carpB': { const c = n === 'carpR' ? ['#a8213f', '#ffd9b8', '#1a1238', '#ffb347'] : ['#2743b4', '#eaf8f4', '#1a1238', '#2bb8a4']; fill(g, c[0]); g.strokeStyle = c[1]; g.lineWidth = 3; g.strokeRect(4, 4, 56, 56); g.fillStyle = c[2]; g.beginPath(); g.moveTo(32, 10); g.lineTo(54, 32); g.lineTo(32, 54); g.lineTo(10, 32); g.fill(); g.fillStyle = c[3]; g.beginPath(); g.moveTo(32, 16); g.lineTo(48, 32); g.lineTo(32, 48); g.lineTo(16, 32); g.fill(); star8(g, 32, 32, 8, c[1]); break; }
      case 'daisy': g.clearRect(0, 0, S, S); for (const [x, y, s] of [[22, 24, 9], [44, 36, 7]]) { stem(g, 32, x, y, '#3aa674', 3); g.fillStyle = '#fff'; for (let k = 0; k < 7; k++) { const a = k * TAU / 7; g.beginPath(); g.arc(x + Math.cos(a) * s * .8, y + Math.sin(a) * s * .8, s * .45, 0, TAU); g.fill(); } g.fillStyle = '#b06bd8'; g.beginPath(); g.arc(x, y, s * .5, 0, TAU); g.fill(); } break;
    }
  }

  /* ---------- значки для рюкзака ---------- */
  let tex = null; const cache = {};
  const textures = () => tex || (tex = make());
  function toolIcon(g, lv) {
    const c = [null, '#d9a066', '#a29dbf', '#ea8a4c', '#4a6cf0'][lv] || '#d9a066';
    g.lineCap = 'round'; g.strokeStyle = '#6b3f22'; g.lineWidth = 9; g.beginPath(); g.moveTo(20, 80); g.lineTo(62, 30); g.stroke(); g.strokeStyle = '#b87442'; g.lineWidth = 5; g.beginPath(); g.moveTo(20, 80); g.lineTo(62, 30); g.stroke();
    g.fillStyle = '#2b2344'; g.beginPath(); g.moveTo(46, 12); g.quadraticCurveTo(84, 14, 90, 56); g.lineTo(72, 58); g.quadraticCurveTo(68, 36, 44, 28); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(49, 16); g.quadraticCurveTo(80, 18, 86, 52); g.lineTo(75, 54); g.quadraticCurveTo(70, 32, 47, 25); g.fill();
  }
  function item(g, id) {
    const gem = { [I.SMOL]: 'oSmol', [I.COPPER]: 'oCopper', [I.TURQ]: 'oTurq', [I.AMBER]: 'oAmber', [I.LAPIS]: 'oLapis', [I.GARNET]: 'oGarnet', [I.MOON]: 'oMoon' }[id];
    if (gem) { crystal(g, 38, 58, 20, -.25, GEM[gem]); crystal(g, 66, 66, 13, .35, GEM[gem]); return; }
    if (id === I.WOOL) { for (const [x, y, q] of [[34, 54, 18], [58, 46, 20], [62, 64, 16], [44, 66, 15]]) { g.fillStyle = '#d9c3a0'; g.beginPath(); g.arc(x, y + 2, q, 0, TAU); g.fill(); g.fillStyle = '#f7e9d0'; g.beginPath(); g.arc(x - 1, y - 1, q - 2, 0, TAU); g.fill(); } }
    if (id === I.GRAIN) for (let k = 0; k < 7; k++) { g.save(); g.translate(30 + k % 4 * 13 + (k > 3 ? 6 : 0), k > 3 ? 40 : 60); g.rotate(.5); g.fillStyle = '#b8892c'; g.beginPath(); g.ellipse(0, 0, 7, 12, 0, 0, TAU); g.fill(); g.fillStyle = '#f2cf6a'; g.beginPath(); g.ellipse(-1, -1, 5, 10, 0, 0, TAU); g.fill(); g.restore(); }
    if (id === I.APRICOT) { g.fillStyle = '#d9691a'; g.beginPath(); g.arc(48, 54, 27, 0, TAU); g.fill(); g.fillStyle = '#ffab4a'; g.beginPath(); g.arc(46, 52, 24, 0, TAU); g.fill(); g.strokeStyle = '#e07a1f'; g.lineWidth = 3; g.beginPath(); g.moveTo(48, 29); g.quadraticCurveTo(38, 50, 48, 76); g.stroke(); g.fillStyle = '#6e9a38'; g.beginPath(); g.ellipse(60, 24, 14, 6, -.5, 0, TAU); g.fill(); }
    if (id === I.BREAD) { g.fillStyle = '#b86f2a'; g.beginPath(); g.arc(48, 50, 34, 0, TAU); g.fill(); g.fillStyle = '#eab05e'; g.beginPath(); g.arc(48, 49, 30, 0, TAU); g.fill(); g.fillStyle = '#fbe0a8'; g.beginPath(); g.arc(48, 49, 17, 0, TAU); g.fill(); g.fillStyle = '#b86f2a'; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(48 + Math.cos(k * .785) * 11, 49 + Math.sin(k * .785) * 11, 2.2, 0, TAU); g.fill(); } }
    if (id === I.SPARK) { const q = g.createRadialGradient(48, 48, 2, 48, 48, 38); q.addColorStop(0, '#fff'); q.addColorStop(.3, '#e6b8ff'); q.addColorStop(1, 'rgba(150,80,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 96, 96); g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, w = k % 2 ? 8 : 28; g.lineTo(48 + Math.cos(a) * w, 48 + Math.sin(a) * w); } g.fill(); }
    const ell = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); }, poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); }, path = (c, d, w) => { const q = new Path2D(d); if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(q); } else { g.fillStyle = c; g.fill(q); } };
    g.lineCap = g.lineJoin = 'round';
    if (id === I.SAMSA) { poly('#a8622a', [48, 14], [86, 76], [10, 76]); poly('#eab05e', [48, 20], [80, 72], [16, 72]); poly('#f8d08c', [48, 30], [62, 54], [34, 54]); g.fillStyle = '#3a2430'; for (const [x, y] of [[40, 60], [52, 64], [62, 60], [48, 44], [30, 66]]) ell(x, y, 2.4, 1.8, '#3a2430'); }
    if (id === I.PLOV) { ell(48, 62, 42, 20, '#1c8fa0'); ell(48, 58, 42, 18, '#eaf8f4'); ell(48, 54, 32, 14, '#e8a53c'); path('#f6c868', 'M20 52C28 26 68 26 76 52z'); for (const [x, y] of [[34, 42], [50, 34], [62, 44], [46, 48]]) { g.fillStyle = '#e8642a'; g.fillRect(x, y, 11, 4); } ell(56, 41, 5, 4, '#7a4a3c'); ell(38, 50, 5, 4, '#7a4a3c'); }
    if (id === I.TEA) { path('#1f4fc0', 'M16 42h64c0 26-12 38-32 38S16 68 16 42z'); path('#fff', 'M22 50h52', 4); ell(48, 42, 32, 10, '#f7fbff'); ell(48, 43, 26, 7, '#c8791f'); path('rgba(190,170,220,.8)', 'M38 28c-6-8 6-10 0-18M54 28c-6-8 6-10 0-18', 4); }
    if (id === I.CLUB) { path('#5a3a22', 'M22 78L66 26', 15); path('#b87442', 'M22 78L66 26', 10); ell(68, 24, 16, 16, '#5a3a22'); ell(68, 24, 13, 13, '#c98f58'); for (const [x, y] of [[62, 18], [74, 20], [66, 31], [77, 30]]) ell(x, y, 3, 3, '#8b86a6'); }
    if (id === I.SABER || id === I.SABER2) { const c = id === I.SABER ? ['#7a3414', '#ea8a4c', '#ffc797'] : ['#16246e', '#4a6cf0', '#a9bfff']; path(c[0], 'M26 66C54 62 78 44 84 8C92 46 70 78 34 78z'); path(c[1], 'M31 68C56 64 76 46 82 20C84 48 66 72 36 74z'); path(c[2], 'M36 68C58 62 74 46 80 28', 3); path('#ffd84a', 'M22 60L38 80', 7); path('#5a2c3e', 'M26 74L12 86', 9); ell(11, 87, 5, 5, '#ffd84a'); }
    if (id === I.HAT) { path('#0f0a24', 'M16 66C16 26 34 18 48 14C62 18 80 26 80 66z'); path('#2a2150', 'M20 62C20 32 36 22 48 19V62z'); path('#fff', 'M16 60h64v9H16z'); for (const x of [30, 48, 66]) { path('#fff', `M${x} 52c-8-6-6-16 0-20c6 4 8 14 0 20z`, 3); } }
    if (id === I.HELM) { path('#7a3414', 'M14 64C14 28 32 22 48 6C64 22 82 28 82 64V76H14z'); path('#ea8a4c', 'M19 62C19 34 36 28 48 16C60 28 77 34 77 62z'); path('#ffc797', 'M25 58C26 40 36 34 46 25', 5); path('#ffd84a', 'M14 62h68v9H14z'); path('#7a3414', 'M44 62h8v24h-8z'); }
    if (id === I.CHAPAN || id === I.ARMOR) { const a = id === I.ARMOR; path(a ? '#7a3414' : '#1a1238', 'M30 12L8 30l10 18 10-6v42h40V42l10 6 10-18-22-18-10 8H40z'); path(a ? '#ea8a4c' : '#2bb8a4', 'M31 17L14 31l6 11 12-7v45h32V35l12 7 6-11-17-14-8 8H39z'); if (a) { path('#ffc797', 'M36 40h24M36 52h24M36 64h24', 4); star8(g, 48, 30, 5, '#ffd84a'); } else { path('#ffd84a', 'M48 26v54', 5); path('#1f8f80', 'M39 30v48M57 30v48', 4); path('#e0392b', 'M32 58h32', 6); } }
    if (id === I.BOOTS) for (const [x, y] of [[0, 0], [30, 6]]) { path('#5a1f14', `M${14 + x} ${16 + y}h24v36c10 2 16 8 16 16v6H${14 + x}z`); path('#d9482e', `M${18 + x} ${26 + y}h16v28c8 2 14 6 15 12H${18 + x}z`); path('#ffd84a', `M${16 + x} ${20 + y}h20`, 5); }
    if (id === I.WINGS) { poly('#1a1238', [48, 8], [92, 52], [66, 58], [48, 86], [30, 58], [4, 52]); poly('#ff8fb1', [47, 16], [47, 56], [32, 53], [14, 49]); poly('#59b7f0', [49, 16], [49, 56], [64, 53], [82, 49]); poly('#ffd84a', [34, 57], [62, 57], [48, 78]); path('#b87442', 'M48 10V84', 4); }
    if (id === I.CHARM) { path('#ffd84a', 'M24 14C24 44 40 46 48 50C56 46 72 44 72 14', 4); star8(g, 48, 64, 22, '#ffd84a'); star8(g, 48, 64, 16, '#33c2b4'); star8(g, 48, 64, 7, '#8ff0e2'); }
    if (id === I.SLICE) { g.fillStyle = '#d99b22'; g.beginPath(); g.arc(48, 34, 38, .15, Math.PI - .15); g.fill(); g.fillStyle = '#fff3c9'; g.beginPath(); g.arc(48, 34, 32, .12, Math.PI - .12); g.fill(); g.fillStyle = '#ffcf6b'; g.beginPath(); g.arc(48, 34, 25, .1, Math.PI - .1); g.fill(); }
  }
  // значок фигурного блока: рисуем его коробки в изометрии
  function figure(g, id) {
    const d = D[id];
    if (d.fam === 'door') { g.drawImage(tex[TX[d.t[0]]], 26, 47, 44, 44); g.drawImage(tex[TX[d.t[0] + 1]], 26, 3, 44, 44); return; }
    if (id === B.WINDOW) { g.fillStyle = '#8fd3ee'; g.fillRect(14, 14, 68, 68); g.drawImage(tex.window, 12, 12, 72, 72); g.strokeStyle = '#2f8fa8'; g.lineWidth = 3; g.strokeRect(12, 12, 72, 72); return; }
    const b = (id === B.FENCE ? d.mod((x, y, z) => x ? B.FENCE : 0) : d.mod(() => 0)).slice().sort((p, q) => p[1] - q[1] || (p[3] + p[5]) - (q[3] + q[5])), P = (x, y, z) => [48 + (x - z) * 2.375, 5 + (x + z) * 1.25 + (16 - y) * 2.75];
    let x0 = 99, y0 = 99, x1 = 0, y1 = 0; for (const q of b) for (const x of [q[0], q[3]]) for (const y of [q[1], q[4]]) for (const z of [q[2], q[5]]) { const [u, v] = P(x, y, z); x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    const k = Math.min(2.1, 88 / Math.max(x1 - x0, y1 - y0)), ox = 48 - (x0 + x1) / 2 * k, oy = 48 - (y0 + y1) / 2 * k, w = 2.375 / 4 * k, h = 1.25 / 4 * k, v = 2.75 / 4 * k;
    for (const q of b) {
      const im = tex[TX[q[6]]], f = (a, b2, c, e, o, u, t, du, dt, dark) => { g.setTransform(a, b2, c, e, ox + o[0] * k, oy + o[1] * k); g.drawImage(im, u * 4, t * 4, du * 4, dt * 4, u * 4, t * 4, du * 4, dt * 4); if (dark && !q[7] && id !== B.WINDOW) { g.fillStyle = `rgba(26,18,56,${dark})`; g.fillRect(u * 4, t * 4, du * 4, dt * 4); } };
      f(w, h, 0, v, P(0, 16, q[5]), q[0], 16 - q[4], q[3] - q[0], q[4] - q[1], .12); f(w, -h, 0, v, P(q[3], 16, 16), 16 - q[5], 16 - q[4], q[5] - q[2], q[4] - q[1], .3); f(w, h, -w, h, P(0, q[4], 0), q[0], q[2], q[3] - q[0], q[5] - q[2], 0);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  /* ---------- герой в рюкзаке: одежда меняется вместе со снаряжением ---------- */
  function hero(eq) {
    const a = eq.body === I.ARMOR, c = eq.body === I.CHAPAN, bd = a ? '#ea8a4c' : c ? '#2bb8a4' : '#f6ead9', bs = a ? '#b55d2c' : c ? '#1f8f80' : '#dcc9ad', shoe = eq.feet ? '#d9482e' : '#6d4052', ln = 'stroke="#1a1238" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
    return `<svg viewBox="0 0 160 220" aria-hidden="true"><ellipse cx="80" cy="208" rx="46" ry="8" fill="rgba(26,18,56,.18)"/>
      ${eq.back ? `<path d="M80 60 152 104 116 118 80 168 44 118 8 104z" fill="#59b7f0" ${ln}/><path d="M80 60 8 104 44 118 80 122z" fill="#ff8fb1" ${ln}/>` : ''}
      <path d="M62 150v44M98 150v44" stroke="#4b2f86" stroke-width="22" stroke-linecap="round"/><path d="M48 206q0-18 14-18t14 18zM84 206q0-18 14-18t14 18z" fill="${shoe}" ${ln}/>${eq.feet ? '<path d="M50 186h24M86 186h24" stroke="#ffd84a" stroke-width="6"/>' : ''}
      <path d="M52 98 34 140M108 98l18 42" stroke="#1a1238" stroke-width="23" stroke-linecap="round"/><path d="M52 98 34 140M108 98l18 42" stroke="${bd}" stroke-width="17" stroke-linecap="round"/><circle cx="33" cy="145" r="9" fill="#e8b48c" ${ln}/><circle cx="127" cy="145" r="9" fill="#e8b48c" ${ln}/>
      <path d="M54 88q26-12 52 0l8 ${c ? 82 : 70}q-34 12-68 0z" fill="${bd}" ${ln}/>${a ? '<path d="M58 106h44M56 122h48M55 138h50" stroke="#ffc797" stroke-width="5"/>' : c ? `<path d="M80 86v84" stroke="#ffd84a" stroke-width="6"/><path d="M64 88v80M96 88v80" stroke="${bs}" stroke-width="5"/><path d="M50 132h60" stroke="#e0392b" stroke-width="9"/>` : `<path d="M80 86v22" stroke="#e0392b" stroke-width="5"/><path d="M50 136h60" stroke="#ff5a36" stroke-width="9"/>`}
      ${eq.charm ? '<path d="M66 86q14 22 28 0" fill="none" stroke="#ffd84a" stroke-width="3"/><circle cx="80" cy="103" r="8" fill="#33c2b4" stroke="#ffd84a" stroke-width="4"/>' : ''}
      <circle cx="80" cy="54" r="34" fill="#e8b48c" ${ln}/><path d="M48 46q4-28 32-28t32 28q-16-10-32-10t-32 10z" fill="#3a2430"/><circle cx="67" cy="58" r="4.5" fill="#1a1238"/><circle cx="93" cy="58" r="4.5" fill="#1a1238"/><path d="M70 72q10 8 20 0" fill="none" ${ln}/><circle cx="58" cy="68" r="5" fill="#ff8fb1" opacity=".6"/><circle cx="102" cy="68" r="5" fill="#ff8fb1" opacity=".6"/>
      ${eq.head === I.HAT ? `<path d="M48 40Q50 8 80 5q30 3 32 35z" fill="#2a2150" ${ln}/><path d="M48 39h64" stroke="#fff" stroke-width="6"/><path d="M66 30q-5-9 0-15q5 6 0 15M94 30q-5-9 0-15q5 6 0 15" stroke="#fff" stroke-width="2.5" fill="none"/>` : eq.head === I.HELM ? `<path d="M44 46Q44 18 80 2q36 16 36 44z" fill="#ea8a4c" ${ln}/><path d="M44 45h72" stroke="#ffd84a" stroke-width="8"/>` : ''}
      ${eq.arm ? `<image href="${icon(eq.arm)}" x="96" y="78" width="64" height="64"/>` : ''}${eq.tool ? `<image href="${icon('t' + eq.tool)}" x="-2" y="84" width="60" height="60" transform="rotate(-14 30 114)"/>` : ''}</svg>`;
  }
  // id: блок, предмет или 't1'…'t4' для кетменя
  function icon(id) {
    if (cache[id]) return cache[id];
    const c = cv(96), g = c.getContext('2d'); textures();
    if (typeof id === 'string') toolIcon(g, +id[1]);
    else if (!D[id]) item(g, id);
    else if (D[id].mod) figure(g, id);
    else {
      const d = D[id], t = d.t.map(n => tex[TX[n]]);
      if (d.cross) g.drawImage(t[0], 12, 10, 72, 72);
      else {
        const hh = d.solid === .5 ? .5 : 1, y0 = hh < 1 ? 22 : 0, w = 38 / 64, q = 20 / 64, v = 44 / 64;
        const face = (a, b, cc, dd, e, f, im, dark, sh) => { g.setTransform(a, b, cc, dd, e, f); g.drawImage(im, 0, 0, 64, 64 * sh, 0, 0, 64, 64 * sh); if (dark && !d.leaf && d.op) { g.fillStyle = `rgba(26,18,56,${dark})`; g.fillRect(0, 0, 64, 64 * sh); } };
        face(w, q, 0, v, 10, 25 + y0, t[1], .12, hh); face(w, -q, 0, v, 48, 45 + y0, t[1], .32, hh); face(w, q, -w, q, 48, 5 + y0, t[0], 0, 1); g.setTransform(1, 0, 0, 1, 0, 0);
      }
    }
    return cache[id] = c.toDataURL();
  }
  return { textures, icon, hero, S };
})();
