/* Живой фон: плывущие мягкие пятна и фигуры. Не мешает игре, отключается при «уменьшить движение». */
(function () {
  const cv = document.createElement('canvas'); cv.id = 'bg'; cv.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(cv, document.body.firstChild);
  const g = cv.getContext('2d'); if (!g) return;
  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const GL = ['♜', '♞', '♝', '♛', '♚', '♟', '●', '◆', '■', '▲', '♜', '♞'];
  let W = 0, H = 0, dark = false, items = [], blobs = [], last = 0, raf = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const size = () => {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    const n = Math.max(10, Math.min(26, Math.round(W * H / 52000)));
    items = Array.from({ length: n }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(22, 60), v: rnd(8, 22), r: rnd(0, 6.28), w: rnd(-0.25, 0.25), g: GL[Math.floor(rnd(0, GL.length))], c: Math.floor(rnd(0, 3)), p: rnd(0, 6.28) }));
    blobs = [[0.15, 0.2, '#ff5a36'], [0.85, 0.3, '#7a5cff'], [0.5, 0.9, '#ffd84a']].map((b, i) => ({ x: b[0], y: b[1], c: b[2], p: i * 2.1 }));
  };
  const COL = [['#ff5a36', '#ff8a66'], ['#7a5cff', '#a99bff'], ['#ffb800', '#ffd84a']];
  const draw = t => {
    dark = document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    g.clearRect(0, 0, W, H);
    g.globalAlpha = dark ? 0.2 : 0.17;
    blobs.forEach(b => {
      const x = (b.x + Math.sin(t / 7000 + b.p) * 0.08) * W, y = (b.y + Math.cos(t / 9000 + b.p) * 0.08) * H, r = Math.max(W, H) * 0.42;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, b.c); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });
    g.globalAlpha = dark ? 0.17 : 0.14; g.textAlign = 'center'; g.textBaseline = 'middle';
    items.forEach(o => {
      g.save(); g.translate(o.x + Math.sin(t / 3000 + o.p) * 14, o.y); g.rotate(o.r);
      g.font = o.s + 'px "Segoe UI Symbol","Noto Sans Symbols 2",serif'; g.fillStyle = COL[o.c][dark ? 1 : 0]; g.fillText(o.g, 0, 0); g.restore();
    });
    g.globalAlpha = 1;
  };
  const step = t => {
    raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    items.forEach(o => { o.y -= o.v * dt; o.r += o.w * dt; if (o.y < -80) { o.y = H + 80; o.x = rnd(0, W); } });
    draw(t); if (!document.hidden && !mq.matches && !/\b(in3d|nobg)\b/.test(document.documentElement.className)) raf = requestAnimationFrame(step);
  };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  addEventListener('resize', () => { size(); if (mq.matches) draw(0); });
  addEventListener('bgchange', () => { if (mq.matches) draw(0); else go(); });
  addEventListener('in3d', () => { if (!mq.matches) go(); }); // 3D-игра закрылась, фон снова движется
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !mq.matches) go(); });
  size(); draw(0); if (!mq.matches) go();
})();
