/* 2048 и Сапёр */
Ladya.register('g2048', function (root, api) {
  root.innerHTML = `
  <div class="g48wrap"><div class="g48" id="gb" tabindex="0" aria-label="Поле 2048"></div></div>
  <div class="panel">
    <div class="score"><div><b id="gs">0</b><span>Очки</span></div><div><b id="gbest">0</b><span>Рекорд</span></div></div>
    <div class="row"><button class="btn" id="gnew">Новая игра</button><button class="btn ghost" id="gundo">Отменить ход</button></div>
    <p class="note">Стрелки или WASD. На телефоне проводите пальцем по полю. Одинаковые плитки соединяются, соберите 2048.</p>
  </div>`;
  const $ = id => root.querySelector('#' + id), KEY = 'ladya-2048-best';
  let g, score, prev = null, won = false, over = false;
  const best = () => api.load(KEY) || 0;
  const add = () => { const e = []; g.forEach((r, i) => r.forEach((v, j) => { if (!v) e.push([i, j]); })); if (!e.length) return; const [i, j] = e[Math.floor(Math.random() * e.length)]; g[i][j] = Math.random() < 0.9 ? 2 : 4; return [i, j]; };
  const draw = fresh => {
    $('gb').innerHTML = '<div class="g48bg">' + '<i></i>'.repeat(16) + '</div>' + g.map((r, i) => r.map((v, j) => v ? `<b class="t t${Math.min(v, 4096)}${fresh && fresh[0] === i && fresh[1] === j ? ' new' : ''}" style="--x:${j};--y:${i}">${v}</b>` : '').join('')).join('');
    $('gs').textContent = score; $('gbest').textContent = Math.max(best(), score);
  };
  const line = a => { const t = a.filter(Boolean), o = []; let gain = 0; for (let i = 0; i < t.length; i++) { if (t[i] === t[i + 1]) { o.push(t[i] * 2); gain += t[i] * 2; i++; } else o.push(t[i]); } while (o.length < 4) o.push(0); return [o, gain]; };
  const can = () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if (!g[i][j]) return true; if (j < 3 && g[i][j] === g[i][j + 1]) return true; if (i < 3 && g[i][j] === g[i + 1][j]) return true; } return false; };
  const move = d => {
    if (over) return;
    const old = JSON.stringify(g), sc0 = score; let ng = g.map(r => r.slice());
    for (let k = 0; k < 4; k++) {
      let a = [0, 1, 2, 3].map(x => d === 0 ? g[k][x] : d === 1 ? g[x][k] : d === 2 ? g[k][3 - x] : g[3 - x][k]);
      const [o, gain] = line(a); score += gain;
      o.forEach((v, x) => { if (d === 0) ng[k][x] = v; else if (d === 1) ng[x][k] = v; else if (d === 2) ng[k][3 - x] = v; else ng[3 - x][k] = v; });
    }
    if (JSON.stringify(ng) === old) { score = sc0; return; }
    prev = { g: JSON.parse(old), score: sc0 }; g = ng; const f = add(); draw(f);
    if (score > best()) api.store(KEY, score);
    if (!won && g.some(r => r.includes(2048))) { won = true; Ladya.result.show({ kind: 'win', title: 'Вы собрали 2048!', sub: 'Можно играть дальше', stats: [['Очки', score]], buttons: [{ label: 'Продолжить', primary: true }] }); }
    else if (!can()) { over = true; const b = best(), rec = score >= b && score > 0; Ladya.result.show({ kind: rec ? 'win' : 'info', title: rec ? 'Новый рекорд!' : 'Ходов больше нет', sub: 'Рекорд: ' + b, stats: [['Очки', score], ['Лучшая плитка', Math.max(...g.flat())]], buttons: [{ label: 'Играть снова', primary: true, fn: () => init() }] }); }
  };
  const init = () => { g = Array.from({ length: 4 }, () => [0, 0, 0, 0]); score = 0; prev = null; won = false; over = false; add(); add(); draw(); };
  root.addEventListener('keydown', e => { const m = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, a: 0, w: 1, d: 2, s: 3 }[e.key]; if (m !== undefined) { e.preventDefault(); move(m); } });
  addEventListener('keydown', e => { if (!api.active() || e.target.closest && e.target.closest('input,select,textarea')) return; const m = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.key]; if (m !== undefined) { e.preventDefault(); move(m); } });
  let tx = 0, ty = 0;
  $('gb').addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  $('gb').addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; move(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 3)); }, { passive: true });
  $('gb').addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  $('gnew').onclick = init;
  $('gundo').onclick = () => { if (prev && !over) { g = prev.g; score = prev.score; prev = null; draw(); } };
  init();
  return { test: { get g() { return g; }, set g(v) { g = v; }, move, get score() { return score; } } };
});

Ladya.register('mines', function (root, api) {
  const LV = { easy: [9, 9, 10], mid: [12, 12, 25], hard: [14, 14, 40] };
  root.innerHTML = `
  <div class="mwrap"><div class="mines" id="mb" role="grid" aria-label="Поле сапёра"></div></div>
  <div class="panel">
    <div class="score"><div><b id="mm">0</b><span>Мин осталось</span></div><div><b id="mt">0</b><span>Секунды</span></div><div><b id="mbst">–</b><span>Рекорд</span></div></div>
    <label>Сложность<select id="mlv"><option value="easy">Лёгкая 9×9</option><option value="mid">Средняя 12×12</option><option value="hard">Сложная 14×14</option></select></label>
    <label class="check"><input type="checkbox" id="mflag"> Режим флажка (для телефона)</label>
    <button class="btn" id="mnew">Новая игра</button>
    <p class="note">Нажмите на клетку, чтобы открыть. Число показывает, сколько мин рядом. Правая кнопка мыши или долгое нажатие ставит флажок. Первая клетка всегда безопасна.</p>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  let R, C, MN, cells, started, done, flags, t0, timer, left;
  const key = () => 'ladya-mines-' + $('mlv').value;
  const nb = (i) => { const r = Math.floor(i / C), c = i % C, o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const x = r + a, y = c + b; if (x >= 0 && y >= 0 && x < R && y < C) o.push(x * C + y); } return o; };
  const bestShow = () => { const b = api.load(key()); $('mbst').textContent = b ? b + ' с' : '–'; };
  const init = () => {
    [R, C, MN] = LV[$('mlv').value]; cells = Array.from({ length: R * C }, () => ({ m: false, o: false, f: false, n: 0 }));
    started = false; done = false; flags = 0; left = R * C - MN; clearInterval(timer); $('mt').textContent = 0; bestShow(); draw();
  };
  const place = safe => { const ban = new Set([safe, ...nb(safe)]); let k = 0; while (k < MN) { const i = Math.floor(Math.random() * R * C); if (!cells[i].m && !ban.has(i)) { cells[i].m = true; k++; } } cells.forEach((c, i) => { c.n = nb(i).filter(j => cells[j].m).length; }); };
  const draw = () => {
    $('mb').style.setProperty('--c', C);
    $('mb').innerHTML = cells.map((c, i) => `<button class="mc${c.o ? ' o' : ''}${c.o && c.m ? ' bomb' : ''}${c.o && c.n ? ' n' + c.n : ''}" data-i="${i}" role="gridcell" aria-label="${c.o ? (c.m ? 'мина' : c.n || 'пусто') : c.f ? 'флажок' : 'закрыто'}">${c.o ? (c.m ? '💣' : c.n || '') : c.f ? '🚩' : ''}</button>`).join('');
    $('mm').textContent = MN - flags;
  };
  const flood = i => { const st = [i]; while (st.length) { const x = st.pop(), c = cells[x]; if (c.o || c.f) continue; c.o = true; left--; if (!c.n) nb(x).forEach(j => { if (!cells[j].o) st.push(j); }); } };
  const end = win => {
    done = true; clearInterval(timer); const s = Math.floor((Date.now() - t0) / 1000);
    cells.forEach(c => { if (c.m) c.o = true; }); draw();
    let sub = '', rec = false;
    if (win) { const b = api.load(key()); if (!b || s < b) { api.store(key(), s); rec = true; bestShow(); } sub = rec ? 'Новый рекорд' : ''; }
    setTimeout(() => Ladya.result.show({ kind: win ? 'win' : 'lose', title: win ? 'Поле разминировано!' : 'Взрыв!', sub: win ? sub : 'Не повезло, попробуйте ещё раз', stats: [['Время, с', s], ['Мин на поле', MN]], buttons: [{ label: 'Играть снова', primary: true, fn: init }] }), 500);
  };
  const act = (i, flag) => {
    if (done) return; const c = cells[i];
    if (flag) { if (c.o) return; c.f = !c.f; flags += c.f ? 1 : -1; draw(); return; }
    if (c.f || c.o) return;
    if (!started) { started = true; place(i); t0 = Date.now(); timer = setInterval(() => { $('mt').textContent = Math.floor((Date.now() - t0) / 1000); }, 500); }
    if (c.m) { c.o = true; return end(false); }
    flood(i); draw(); if (left <= 0) end(true);
  };
  let lp = null, lpFired = false;
  $('mb').addEventListener('click', e => { const b = e.target.closest('.mc'); if (!b) return; if (lpFired) { lpFired = false; return; } act(+b.dataset.i, $('mflag').checked); });
  $('mb').addEventListener('contextmenu', e => { const b = e.target.closest('.mc'); e.preventDefault(); if (b) act(+b.dataset.i, true); });
  $('mb').addEventListener('touchstart', e => { const b = e.target.closest('.mc'); if (!b) return; lpFired = false; lp = setTimeout(() => { lpFired = true; act(+b.dataset.i, true); if (navigator.vibrate) navigator.vibrate(30); }, 450); }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach(ev => $('mb').addEventListener(ev, () => clearTimeout(lp), { passive: true }));
  $('mnew').onclick = init; $('mlv').onchange = init;
  init();
  return { hide() { }, test: { get cells() { return cells; }, act, get C() { return C; } } };
});
