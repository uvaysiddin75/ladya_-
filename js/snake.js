/* Змейка */
Ladya.register('snake', function (root, api) {
  const N = 20;
  const SP = { slow: 160, mid: 115, fast: 80 };
  root.innerHTML = `
  <div class="cvwrap"><canvas id="zc" width="600" height="600" aria-label="Поле змейки"></canvas><div class="overlay" id="zo"></div></div>
  <div class="panel">
    <div class="status" id="zs"></div>
    <div class="score"><div><b id="zp">0</b><span>Очки</span></div><div><b id="zb">0</b><span>Рекорд</span></div></div>
    <label>Скорость<select id="zsp"><option value="slow">Спокойная</option><option value="mid" selected>Обычная</option><option value="fast">Быстрая</option></select></label>
    <label class="check"><input type="checkbox" id="zwall"> Проходить сквозь стены</label>
    <div class="dpad" id="zd"><button data-d="0,-1" aria-label="Вверх">▲</button><button data-d="-1,0" aria-label="Влево">◀</button><button data-d="1,0" aria-label="Вправо">▶</button><button data-d="0,1" aria-label="Вниз">▼</button></div>
    <div class="row"><button class="btn" id="zgo">Старт</button><button class="btn ghost" id="zpause">Пауза</button></div>
    <p class="note">Стрелки или WASD, пробел — пауза. На телефоне можно проводить пальцем по полю.</p>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  const cv = $('zc'), ctx = cv.getContext('2d');
  let S, timer = null, state = 'ready', bestKey = 'ladya-snake-best';
  const best = () => api.load(bestKey) || 0;
  $('zb').textContent = best();

  const reset = () => {
    S = { body: [[9, 10], [8, 10], [7, 10]], dir: [1, 0], q: [], food: null, score: 0, grow: 0 };
    place(); state = 'ready'; render(); msg('Нажмите «Старт» или любую стрелку');
  };
  const place = () => {
    const free = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (!S.body.some(([a, b]) => a === x && b === y)) free.push([x, y]);
    S.food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
  };
  const msg = t => { $('zo').textContent = t; $('zo').hidden = !t; $('zs').textContent = state === 'run' ? 'Игра идёт' : state === 'pause' ? 'Пауза' : state === 'over' ? 'Игра окончена' : 'Готовы?'; };
  const step = () => {
    if (S.q.length) S.dir = S.q.shift();
    const [hx, hy] = S.body[0];
    let nx = hx + S.dir[0], ny = hy + S.dir[1];
    if ($('zwall').checked) { nx = (nx + N) % N; ny = (ny + N) % N; }
    const tailMoves = !S.grow;
    const hit = nx < 0 || ny < 0 || nx >= N || ny >= N || S.body.some(([a, b], i) => a === nx && b === ny && !(tailMoves && i === S.body.length - 1));
    if (hit) return over();
    S.body.unshift([nx, ny]);
    if (S.food && nx === S.food[0] && ny === S.food[1]) { S.score += 10; S.grow += 2; place(); if (!S.food) { render(); return over(true); } }
    if (S.grow) S.grow--; else S.body.pop();
    $('zp').textContent = S.score;
    render();
  };
  const over = (win) => {
    if (state === 'over') return;
    stop(); state = 'over';
    const b0 = best(), rec = S.score > b0 && S.score > 0;
    if (S.score > b0) { api.store(bestKey, S.score); $('zb').textContent = S.score; }
    render(); msg(win ? 'Поле заполнено! Победа' : `Конец игры. Очки: ${S.score}`);
    const sc = S.score, len = S.body.length;
    setTimeout(() => Ladya.result.show({
      kind: win || rec ? 'win' : 'info', title: win ? 'Победа!' : rec ? 'Новый рекорд!' : 'Игра окончена',
      sub: win ? 'Поле заполнено' : rec ? '' : 'Рекорд: ' + Math.max(b0, sc),
      stats: [['Очки', sc], ['Длина змейки', len]],
      buttons: [{ label: 'Играть снова', primary: true, fn: () => go() }]
    }), 500);
  };
  const stop = () => { clearInterval(timer); timer = null; };
  const go = () => {
    if (state === 'over') reset();
    state = 'run'; msg(''); stop(); timer = setInterval(step, SP[$('zsp').value]);
  };
  const pause = () => { if (state === 'run') { stop(); state = 'pause'; msg('Пауза'); } else if (state === 'pause') go(); };
  const turn = d => {
    const last = S.q.length ? S.q[S.q.length - 1] : S.dir;
    if (d[0] === -last[0] && d[1] === -last[1]) return;
    if (d[0] === last[0] && d[1] === last[1]) return;
    if (S.q.length < 3) S.q.push(d);
    if (state === 'ready' || state === 'pause') go();
  };

  const render = () => {
    const w = cv.width, s = w / N, cs = getComputedStyle(root);
    ctx.fillStyle = '#211a40'; ctx.fillRect(0, 0, w, w);
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) { ctx.fillStyle = '#261e4a'; ctx.fillRect(x * s, y * s, s, s); }
    if (S.food) {
      const [fx, fy] = S.food;
      ctx.fillStyle = '#ff5a36'; ctx.beginPath(); ctx.arc(fx * s + s / 2, fy * s + s / 2 + 1, s * 0.38, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb199'; ctx.beginPath(); ctx.arc(fx * s + s * 0.38, fy * s + s * 0.4, s * 0.1, 0, 7); ctx.fill();
      ctx.fillStyle = '#7bd389'; ctx.fillRect(fx * s + s * 0.48, fy * s + s * 0.05, s * 0.1, s * 0.2);
    }
    S.body.forEach(([x, y], i) => {
      const t = i / Math.max(1, S.body.length - 1);
      ctx.fillStyle = i === 0 ? '#3fd6bf' : `hsl(${171 - t * 10} 62% ${52 - t * 14}%)`;
      const p = i === 0 ? 1 : 2.5;
      ctx.beginPath(); ctx.roundRect(x * s + p, y * s + p, s - 2 * p, s - 2 * p, s * 0.3); ctx.fill();
    });
    const [hx, hy] = S.body[0], [dx, dy] = S.dir;
    ctx.fillStyle = '#fff';
    for (const k of [-1, 1]) {
      const ex = hx * s + s / 2 + dx * s * 0.15 + (dy ? k * s * 0.2 : 0), ey = hy * s + s / 2 + dy * s * 0.15 + (dx ? k * s * 0.2 : 0);
      ctx.beginPath(); ctx.arc(ex, ey, s * 0.12, 0, 7); ctx.fill();
      ctx.fillStyle = '#1a1238'; ctx.beginPath(); ctx.arc(ex + dx * 2, ey + dy * 2, s * 0.06, 0, 7); ctx.fill(); ctx.fillStyle = '#fff';
    }
  };

  const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], 'ц': [0, -1], 'ы': [0, 1], 'ф': [-1, 0], 'в': [1, 0] };
  addEventListener('keydown', e => {
    if (!api.active() || e.target.closest('input,select,textarea')) return;
    const d = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (d) { turn(d); e.preventDefault(); }
    else if (e.key === ' ') { state === 'ready' || state === 'over' ? go() : pause(); e.preventDefault(); }
  });
  let t0 = null;
  cv.addEventListener('pointerdown', e => { t0 = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', e => {
    if (!t0) return; const dx = e.clientX - t0[0], dy = e.clientY - t0[1]; t0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) { if (state !== 'run') go(); return; }
    turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
  });
  cv.style.touchAction = 'none';
  $('zd').addEventListener('click', e => { const b = e.target.closest('button'); if (b) turn(b.dataset.d.split(',').map(Number)); });
  $('zgo').onclick = () => { if (state === 'run') { reset(); } go(); };
  $('zpause').onclick = pause;
  $('zsp').onchange = () => { if (state === 'run') go(); };
  reset();
  return { hide() { if (state === 'run') pause(); } };
});
