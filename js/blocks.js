/* Блоки: падающие фигуры */
Ladya.register('blocks', function (root, api) {
  const W = 10, H = 20;
  const SH = {
    I: { c: '#59b7f0', r: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    O: { c: '#ffd84a', r: [[1, 0], [2, 0], [1, 1], [2, 1]] },
    T: { c: '#a77bf3', r: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    S: { c: '#2bb8a4', r: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    Z: { c: '#ff5a36', r: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    J: { c: '#4d6bff', r: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    L: { c: '#ff9f43', r: [[2, 0], [0, 1], [1, 1], [2, 1]] }
  };
  const SIZE = { I: 4, O: 4 };
  root.innerHTML = `
  <div class="cvwrap tall"><canvas id="tc" width="300" height="600" aria-label="Поле блоков"></canvas><div class="overlay" id="to"></div></div>
  <div class="panel">
    <div class="status" id="ts2"></div>
    <div class="score"><div><b id="tsc">0</b><span>Очки</span></div><div><b id="tln">0</b><span>Ряды</span></div><div><b id="tlv">1</b><span>Уровень</span></div></div>
    <div class="row"><div class="mini"><span>Следующая</span><canvas id="tn" width="96" height="72"></canvas></div><div class="mini"><span>Запас</span><canvas id="th" width="96" height="72"></canvas></div></div>
    <div class="keys" id="tk"><button data-a="left" aria-label="Влево">◀</button><button data-a="rot" aria-label="Повернуть">⟳</button><button data-a="right" aria-label="Вправо">▶</button><button data-a="soft" aria-label="Вниз">▼</button><button data-a="drop" aria-label="Сбросить">⤓</button><button data-a="hold" aria-label="В запас">⇄</button></div>
    <div class="row"><button class="btn" id="tgo">Старт</button><button class="btn ghost" id="tpause">Пауза</button></div>
    <p class="note">Стрелки — движение, ↑ или X — поворот, пробел — сброс, C — запас, P — пауза. Рекорд: <b id="tbest">0</b></p>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  const cv = $('tc'), ctx = cv.getContext('2d');
  let S, raf = 0, state = 'ready', lastT = 0, acc = 0;
  const bestKey = 'ladya-blocks-best';
  $('tbest').textContent = api.load(bestKey) || 0;

  const rotate = (cells, n, k) => { let c = cells; for (let i = 0; i < k; i++) c = c.map(([x, y]) => [n - 1 - y, x]); return c; };
  const shape = p => rotate(SH[p.t].r, SIZE[p.t] || 3, p.rot).map(([x, y]) => [x + p.x, y + p.y]);
  const bag = () => { const a = Object.keys(SH); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nextT = () => { if (S.queue.length < 7) S.queue.push(...bag()); return S.queue.shift(); };
  const spawn = t => { S.p = { t, rot: 0, x: 3, y: t === 'I' ? -1 : 0 }; S.canHold = true; if (!ok(S.p)) over(); };
  const ok = p => shape(p).every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !S.g[y][x]));
  const reset = () => {
    S = { g: [...Array(H)].map(() => Array(W).fill(null)), queue: [], score: 0, lines: 0, level: 1, hold: null };
    S.queue.push(...bag()); spawn(nextT()); state = 'ready'; msg('Нажмите «Старт»'); render();
  };
  const speed = () => Math.max(60, 800 * Math.pow(0.85, S.level - 1));
  const lock = () => {
    for (const [x, y] of shape(S.p)) { if (y < 0) return over(); S.g[y][x] = SH[S.p.t].c; }
    let n = 0;
    for (let y = H - 1; y >= 0; y--) if (S.g[y].every(Boolean)) { S.g.splice(y, 1); S.g.unshift(Array(W).fill(null)); n++; y++; }
    if (n) { S.lines += n; S.score += [0, 100, 300, 500, 800][n] * S.level; S.level = 1 + Math.floor(S.lines / 10); }
    spawn(nextT()); upd();
  };
  const move = (dx, dy) => { const p = Object.assign({}, S.p, { x: S.p.x + dx, y: S.p.y + dy }); if (ok(p)) { S.p = p; return true; } return false; };
  const rot = () => {
    const r = Object.assign({}, S.p, { rot: (S.p.rot + 1) % 4 });
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]]) {
      const p = Object.assign({}, r, { x: r.x + dx, y: r.y + dy }); if (ok(p)) { S.p = p; return; }
    }
  };
  const drop = () => { let n = 0; while (move(0, 1)) n++; S.score += n * 2; lock(); };
  const hold = () => { if (!S.canHold) return; const t = S.p.t; if (S.hold) spawn(S.hold); else spawn(nextT()); S.hold = t; S.canHold = false; };
  const act = a => {
    if (state !== 'run') return;
    if (a === 'left') move(-1, 0); else if (a === 'right') move(1, 0);
    else if (a === 'soft') { if (move(0, 1)) S.score += 1; else lock(); acc = 0; }
    else if (a === 'rot') rot(); else if (a === 'drop') drop(); else if (a === 'hold') hold();
    upd(); render();
  };
  const upd = () => { $('tsc').textContent = S.score; $('tln').textContent = S.lines; $('tlv').textContent = S.level; };
  const msg = t => { $('to').textContent = t; $('to').hidden = !t; $('ts2').textContent = { run: 'Игра идёт', pause: 'Пауза', over: 'Игра окончена', ready: 'Готовы?' }[state]; };
  const over = () => {
    if (state === 'over') return;
    state = 'over'; cancelAnimationFrame(raf);
    const b = api.load(bestKey) || 0, rec = S.score > b && S.score > 0; if (S.score > b) { api.store(bestKey, S.score); $('tbest').textContent = S.score; }
    msg(`Конец игры. Очки: ${S.score}`);
    const sc = S.score, ln = S.lines, lv = S.level;
    setTimeout(() => Ladya.result.show({
      kind: rec ? 'win' : 'info', title: rec ? 'Новый рекорд!' : 'Игра окончена',
      sub: rec ? '' : 'Рекорд: ' + Math.max(b, sc),
      stats: [['Очки', sc], ['Ряды', ln], ['Уровень', lv]],
      buttons: [{ label: 'Играть снова', primary: true, fn: () => go() }]
    }), 500);
  };
  const loop = t => {
    if (state !== 'run') return;
    acc += t - lastT; lastT = t;
    while (acc > speed() && state === 'run') { acc -= speed(); if (!move(0, 1)) lock(); }
    render(); raf = requestAnimationFrame(loop);
  };
  const go = () => { if (state === 'over') reset(); state = 'run'; msg(''); lastT = performance.now(); acc = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
  const pause = () => { if (state === 'run') { state = 'pause'; cancelAnimationFrame(raf); msg('Пауза'); } else if (state === 'pause') go(); };

  const cell = (c, x, y, s, col, ghost) => {
    if (ghost) { c.strokeStyle = col; c.globalAlpha = .5; c.lineWidth = 2; c.strokeRect(x * s + 2, y * s + 2, s - 4, s - 4); c.globalAlpha = 1; return; }
    c.fillStyle = col; c.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x * s + 1, y * s + 1, s - 2, s * .22);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x * s + 1, y * s + s * .78, s - 2, s * .22 - 1);
  };
  const preview = (id, t) => {
    const c = $(id).getContext('2d'); c.clearRect(0, 0, 96, 72); if (!t) return;
    const cells = SH[t].r, s = 18, minX = Math.min(...cells.map(a => a[0])), maxX = Math.max(...cells.map(a => a[0])), minY = Math.min(...cells.map(a => a[1])), maxY = Math.max(...cells.map(a => a[1]));
    const ox = (96 - (maxX - minX + 1) * s) / 2 / s - minX, oy = (72 - (maxY - minY + 1) * s) / 2 / s - minY;
    for (const [x, y] of cells) cell(c, x + ox, y + oy, s, SH[t].c);
  };
  const render = () => {
    const s = cv.width / W;
    ctx.fillStyle = '#1a1238'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    for (let x = 1; x < W; x++) { ctx.beginPath(); ctx.moveTo(x * s, 0); ctx.lineTo(x * s, cv.height); ctx.stroke(); }
    for (let y = 1; y < H; y++) { ctx.beginPath(); ctx.moveTo(0, y * s); ctx.lineTo(cv.width, y * s); ctx.stroke(); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (S.g[y][x]) cell(ctx, x, y, s, S.g[y][x]);
    if (S.p && state !== 'over') {
      const g = Object.assign({}, S.p); while (ok(Object.assign({}, g, { y: g.y + 1 }))) g.y++;
      for (const [x, y] of shape(g)) if (y >= 0) cell(ctx, x, y, s, SH[S.p.t].c, true);
      for (const [x, y] of shape(S.p)) if (y >= 0) cell(ctx, x, y, s, SH[S.p.t].c);
    }
    preview('tn', S.queue[0]); preview('th', S.hold);
  };
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'soft', ArrowUp: 'rot', x: 'rot', 'ч': 'rot', ' ': 'drop', c: 'hold', 'с': 'hold' };
  addEventListener('keydown', e => {
    if (!api.active() || e.target.closest('input,select,textarea')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'p' || k === 'з' || k === 'Escape') { pause(); e.preventDefault(); return; }
    if (KEYS[k]) { if (state === 'ready') go(); act(KEYS[k]); e.preventDefault(); }
  });
  // удержание кнопок на телефоне
  let rep = null;
  $('tk').addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b) return; e.preventDefault();
    if (state === 'ready') go();
    const a = b.dataset.a; act(a);
    if (a === 'left' || a === 'right' || a === 'soft') { clearInterval(rep); rep = setTimeout(() => { rep = setInterval(() => act(a), 60); }, 220); }
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('tk').addEventListener(ev, () => { clearTimeout(rep); clearInterval(rep); });
  $('tgo').onclick = () => { if (state === 'run' || state === 'pause') reset(); go(); };
  $('tpause').onclick = pause;
  reset();
  return { hide() { if (state === 'run') pause(); } };
});
