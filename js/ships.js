/* Морской бой */
var ShipsCore = (function () {
  const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
  const near = i => { const r = Math.floor(i / 10), c = i % 10, o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < 10 && cc >= 0 && cc < 10) o.push(rr * 10 + cc); } return o; };
  const cellsOf = (i, len, vert) => { const r = Math.floor(i / 10), c = i % 10; if (vert ? r + len > 10 : c + len > 10) return null; return [...Array(len)].map((_, k) => vert ? i + k * 10 : i + k); };
  const fits = (ships, cells) => { if (!cells) return false; const busy = new Set(); for (const s of ships) for (const x of s.cells) near(x).forEach(n => busy.add(n)); return cells.every(x => !busy.has(x)); };
  function random() {
    for (;;) {
      const ships = []; let ok = true;
      for (const len of FLEET) {
        let placed = false;
        for (let t = 0; t < 200 && !placed; t++) {
          const cells = cellsOf(Math.floor(Math.random() * 100), len, Math.random() < .5);
          if (fits(ships, cells)) { ships.push({ cells, hits: [] }); placed = true; }
        }
        if (!placed) { ok = false; break; }
      }
      if (ok) return ships;
    }
  }
  // выбор выстрела компьютером по карте вероятностей
  function aim(shots, ships, smart) {
    const unknown = []; for (let i = 0; i < 100; i++) if (!shots[i]) unknown.push(i);
    const sunk = s => s.hits.length === s.cells.length;
    const openHits = []; for (let i = 0; i < 100; i++) if (shots[i] === 'hit' && ships.some(s => !sunk(s) && s.cells.includes(i))) openHits.push(i);
    if (!smart) {
      if (openHits.length) {
        const c = []; for (const h of openHits) for (const d of [-10, 10, -1, 1]) { const n = h + d; if (n >= 0 && n < 100 && !(Math.abs(d) === 1 && Math.floor(n / 10) !== Math.floor(h / 10)) && !shots[n]) c.push(n); }
        if (c.length) return c[Math.floor(Math.random() * c.length)];
      }
      return unknown[Math.floor(Math.random() * unknown.length)];
    }
    const left = ships.filter(s => !sunk(s)).map(s => s.cells.length);
    const w = new Float64Array(100);
    const hitSet = new Set(openHits);
    for (const len of new Set(left)) {
      const mult = left.filter(x => x === len).length;
      for (let i = 0; i < 100; i++) for (const v of [false, true]) {
        if (len === 1 && v) continue;
        const cells = cellsOf(i, len, v); if (!cells) continue;
        if (cells.some(x => shots[x] && shots[x] !== 'hit')) continue;
        if (cells.some(x => shots[x] === 'hit' && !hitSet.has(x))) continue;
        let cover = 0; for (const x of cells) if (hitSet.has(x)) cover++;
        if (openHits.length && !cover) continue;
        // соседние открытые попадания должны входить в этот же корабль
        const cs = new Set(cells); let bad = false;
        for (const x of cells) for (const n of near(x)) if (hitSet.has(n) && !cs.has(n)) bad = true;
        if (bad) continue;
        const wt = mult * (cover ? 30 ** cover : 1);
        for (const x of cells) if (!shots[x]) w[x] += wt;
      }
    }
    let best = -1, pick = [];
    for (const i of unknown) { if (w[i] > best) { best = w[i]; pick = [i]; } else if (w[i] === best) pick.push(i); }
    return pick[Math.floor(Math.random() * pick.length)];
  }
  // выстрел: возвращает 'miss' | 'hit' | 'sunk'
  function fire(shots, ships, i) {
    const s = ships.find(s => s.cells.includes(i));
    if (!s) { shots[i] = 'miss'; return 'miss'; }
    shots[i] = 'hit'; s.hits.push(i);
    if (s.hits.length === s.cells.length) { for (const x of s.cells) for (const n of near(x)) if (!shots[n]) shots[n] = 'miss'; return 'sunk'; }
    return 'hit';
  }
  return { FLEET, random, aim, fire, fits, cellsOf };
})();
if (typeof module !== 'undefined') module.exports = ShipsCore;

if (typeof Ladya !== 'undefined') Ladya.register('ships', function (root, api) {
  const X = ShipsCore;
  let G, hover = -1;
  root.innerHTML = `
  <div class="sstat" id="bs2" role="status"></div>
  <div class="seas" id="seas">
    <div class="mine"><h3>Ваш флот</h3><div class="sea" id="bp"></div><p class="fleet" id="fp"></p></div>
    <div class="foe"><h3>Флот компьютера</h3><div class="sea enemy" id="be"></div><p class="fleet" id="fe"></p></div>
  </div>
  <div class="panel">
    <div class="status" id="bs"></div>
    <div id="bsetup">
      <p class="note" id="bnext"></p>
      <div class="row"><button class="btn ghost" id="brot">Повернуть</button><button class="btn ghost" id="brand">Случайно</button></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" id="bundo">Отменить</button><button class="btn ghost" id="bclr">Очистить</button></div>
      <div class="row" style="margin-top:10px"><button class="btn" id="bgo">В бой!</button></div>
    </div>
    <label>Соперник<select id="blvl"><option value="0">Простой</option><option value="1" selected>Умный</option></select></label>
    <button class="btn ghost" id="bnew">Новая игра</button>
    <p class="note">Корабли не касаются друг друга даже углами. Попали — стреляете ещё раз.</p>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  const fresh = () => { G = { phase: 'setup', vert: false, mine: [], foe: X.random(), myShots: {}, foeShots: {}, turn: 'me', msg: '' }; draw(); };
  const left = ships => ships.filter(s => s.hits.length < s.cells.length).length;
  const fleetText = ships => { const by = {}; ships.filter(s => s.hits.length < s.cells.length).forEach(s => by[s.cells.length] = (by[s.cells.length] || 0) + 1); return [4, 3, 2, 1].filter(l => by[l]).map(l => `${'■'.repeat(l)} ×${by[l]}`).join('   ') || 'Все корабли потоплены'; };

  const draw = () => {
    const setup = G.phase === 'setup';
    const nextLen = X.FLEET[G.mine.length];
    const prev = setup && hover >= 0 && nextLen ? X.cellsOf(hover, nextLen, G.vert) : null;
    const prevOk = prev && X.fits(G.mine, prev);
    $('bp').innerHTML = [...Array(100)].map((_, i) => {
      const ship = G.mine.find(s => s.cells.includes(i)), sh = G.foeShots[i], cls = ['c'];
      if (ship) cls.push('ship');
      if (sh === 'miss') cls.push('miss');
      if (sh === 'hit') cls.push(ship.hits.length === ship.cells.length ? 'sunk' : 'hit');
      if (prev && prev.includes(i)) cls.push(prevOk ? 'pre' : 'bad');
      return `<button class="${cls.join(' ')}" data-i="${i}" aria-label="${'АБВГДЕЖЗИК'[i % 10]}${Math.floor(i / 10) + 1}"></button>`;
    }).join('');
    $('be').innerHTML = [...Array(100)].map((_, i) => {
      const sh = G.myShots[i], cls = ['c'];
      const ship = G.foe.find(s => s.cells.includes(i));
      if (sh === 'miss') cls.push('miss');
      if (sh === 'hit') cls.push(ship.hits.length === ship.cells.length ? 'sunk' : 'hit');
      if (G.phase === 'over' && ship && !sh) cls.push('ship');
      return `<button class="${cls.join(' ')}" data-i="${i}" ${setup || sh || G.phase === 'over' ? 'disabled' : ''} aria-label="${'АБВГДЕЖЗИК'[i % 10]}${Math.floor(i / 10) + 1}"></button>`;
    }).join('');
    $('bsetup').hidden = !setup;
    $('bgo').disabled = G.mine.length < X.FLEET.length;
    $('bnext').textContent = nextLen ? `Поставьте корабль на ${nextLen} ${nextLen === 1 ? 'клетку' : 'клетки'} (${G.vert ? 'вертикально' : 'горизонтально'}). Нажмите на поле или выберите «Случайно».` : 'Флот готов. Начинайте бой.';
    $('fp').textContent = setup ? '' : fleetText(G.mine);
    $('fe').textContent = setup ? '' : fleetText(G.foe);
    $('seas').dataset.ph = G.phase; $('bundo').disabled = !G.mine.length; $('bclr').disabled = !G.mine.length;
    $('bs').textContent = setup ? 'Расставьте корабли' : G.msg || (G.turn === 'me' ? 'Ваш выстрел' : 'Стреляет компьютер…');
    $('bs2').textContent = setup ? (nextLen ? `Поставьте корабль на ${nextLen} ${nextLen === 1 ? 'клетку' : 'клетки'} (${G.vert ? 'вертикально' : 'горизонтально'})` : 'Флот готов. Нажмите «В бой!»') : $('bs').textContent;
  };

  const preview = () => {
    const nl = X.FLEET[G.mine.length], pv = G.phase === 'setup' && hover >= 0 && nl ? X.cellsOf(hover, nl, G.vert) : null, ok = pv && X.fits(G.mine, pv);
    $('bp').querySelectorAll('.c').forEach((b, i) => { b.classList.toggle('pre', !!(pv && ok && pv.includes(i))); b.classList.toggle('bad', !!(pv && !ok && pv.includes(i))); });
  };
  $('bp').addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('.c'); if (!b || G.phase !== 'setup') return; hover = +b.dataset.i; preview(); });
  $('bp').addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; hover = -1; preview(); });
  $('bp').addEventListener('click', e => {
    const b = e.target.closest('.c'); if (!b || G.phase !== 'setup') return;
    const i = +b.dataset.i, len = X.FLEET[G.mine.length];
    if (!len) return;
    const cells = X.cellsOf(i, len, G.vert);
    if (X.fits(G.mine, cells)) G.mine.push({ cells, hits: [] });
    hover = -1; draw();
  });
  $('bundo').onclick = () => { G.mine.pop(); hover = -1; draw(); };
  $('brot').onclick = () => { G.vert = !G.vert; draw(); };
  $('brand').onclick = () => { G.mine = X.random(); draw(); };
  $('bclr').onclick = () => { G.mine = []; draw(); };
  $('bgo').onclick = () => { if (G.mine.length < X.FLEET.length) return; G.phase = 'battle'; G.turn = 'me'; hover = -1; draw(); const f = $('bs2'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  $('bnew').onclick = fresh;

  const finish = win => setTimeout(() => {
    const n = G.n || 0, h = G.h || 0;
    Ladya.result.show({
      kind: win ? 'win' : 'lose', title: win ? 'Победа!' : 'Поражение',
      sub: win ? 'Флот компьютера потоплен' : 'Компьютер потопил ваш флот',
      stats: [['Выстрелов', n], ['Попаданий', h], ['Потоплено кораблей', G.k || 0], ['Ваших кораблей осталось', left(G.mine)]],
      buttons: [{ label: 'Новая игра', primary: true, fn: fresh }]
    });
  }, 900);
  const foeTurn = () => {
    if (G.phase !== 'battle') return;
    const i = X.aim(G.foeShots, G.mine, $('blvl').value === '1');
    const r = X.fire(G.foeShots, G.mine, i);
    const name = `${'АБВГДЕЖЗИК'[i % 10]}${Math.floor(i / 10) + 1}`;
    if (!left(G.mine)) { G.phase = 'over'; Ladya.net.record('ships', 'cpu', 'l'); G.msg = 'Компьютер потопил ваш флот'; draw(); finish(false); return; }
    if (r === 'miss') { G.turn = 'me'; G.msg = `Компьютер промахнулся (${name}). Ваш выстрел`; draw(); return; }
    G.msg = `Компьютер: ${name} — ${r === 'sunk' ? 'убит' : 'ранен'}`; draw();
    setTimeout(foeTurn, 650);
  };
  $('be').addEventListener('click', e => {
    const b = e.target.closest('.c'); if (!b || G.phase !== 'battle' || G.turn !== 'me') return;
    const i = +b.dataset.i; if (G.myShots[i]) return;
    const r = X.fire(G.myShots, G.foe, i);
    G.n = (G.n || 0) + 1; if (r !== 'miss') G.h = (G.h || 0) + 1; if (r === 'sunk') G.k = (G.k || 0) + 1;
    if (!left(G.foe)) { G.phase = 'over'; Ladya.net.record('ships', 'cpu', 'w'); G.msg = 'Победа! Флот компьютера потоплен'; draw(); finish(true); return; }
    if (r === 'miss') { G.turn = 'foe'; G.msg = 'Мимо. Стреляет компьютер…'; draw(); setTimeout(foeTurn, 650); return; }
    G.msg = r === 'sunk' ? 'Убит! Стреляйте ещё' : 'Ранен! Стреляйте ещё'; draw();
  });
  addEventListener('keydown', e => { if (api.active() && G.phase === 'setup' && (e.key === 'r' || e.key === 'к')) $('brot').onclick(); });
  fresh();
  return {};
});
