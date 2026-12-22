/* Длинные нарды: доска, ходы, игра с компьютером, онлайн и вдвоём. Правила — в nardy-core.js */
Ladya.register('nardy', function (root, api) {
  const X = NardyCore, N = Ladya.net, V = Ladya.voice, S = Ladya.sfx;
  const rnd = () => 1 + Math.floor(Math.random() * 6);
  const toStr = p => p.length ? p.map(m => m.from + '/' + m.die).join(',') : '-';
  const parse = t => t === '-' ? [] : String(t).split(',').map(x => { const [from, die] = x.split('/').map(Number); return { from, die }; });

  root.classList.remove('stage');
  root.innerHTML = `
  <div class="modes" role="tablist"><button data-m="cpu">С компьютером</button><button data-m="online">С другом онлайн</button><button data-m="local">Вдвоём за экраном</button></div>
  <div class="stage">
    <div class="nwrap"><div class="players" id="npl"></div><svg id="nb" viewBox="0 0 640 480" role="group" aria-label="Доска для нард"></svg></div>
    <div class="panel">
      <div class="status" id="ns" role="status"></div>
      <div class="score"><div><b id="no0">0</b><span>Белые сняли</span></div><div><b id="no1">0</b><span>Чёрные сняли</span></div></div>
      <label id="nlw">Соперник<select id="nlvl"><option value="1">Новичок</option><option value="2">Любитель</option><option value="3">Опытный</option><option value="4">Мастер</option></select></label>
      <div id="nlobby" class="lobby"></div>
      <div class="row"><button class="btn" id="nnew">Новая партия</button><button class="btn ghost" id="nundo">Вернуть шашку</button></div>
      <button class="btn ghost" id="nresign">Сдаться</button>
      <details class="rules"><summary>Правила длинных нард</summary><ul>
        <li>Все шашки начинают с «головы» и идут по кругу против часовой стрелки в свой дом, это правая нижняя четверть.</li>
        <li>Кости бросаются сами. Каждое число — отдельный ход шашкой, при дубле ходов четыре.</li>
        <li>С головы можно снять одну шашку за ход. В самом первом ходу при 3-3, 4-4 и 6-6 можно две.</li>
        <li>На пункт с шашкой соперника вставать нельзя. Шашки не бьют.</li>
        <li>Забор из шести пунктов подряд можно строить, только если впереди него есть шашка соперника.</li>
        <li>Когда все 15 шашек дома, их снимают с доски. Кто снял все первым, тот победил. Если соперник не снял ни одной, это марс.</li>
      </ul></details>
    </div>
  </div>`;
  const $ = id => root.querySelector('#' + id);

  const fresh = first => ({ s: X.start(first), base: null, cur: [], mv: [], last: null, over: null, started: false, first });
  const games = {};
  let mode = 'cpu', G = null, M = null, lob = null, sel = -1, job = 0, busy = false, spin = 0, lastKey = null;
  $('nlvl').value = String(Ladya.me.prefs().lvl || 2);

  const mySide = () => mode === 'cpu' ? 0 : mode === 'online' ? (M ? M.side : -1) : -1;
  const viewer = () => mode === 'online' && M && M.side === 1 ? 1 : 0;
  const canMove = () => !busy && !G.over && !!G.s.roll && (mode === 'cpu' ? G.s.turn === 0 : mode === 'local' ? true : !!M && M.status === 'active' && G.s.turn === M.side);
  const vp = (t, x) => t === viewer() ? x : X.other(x);              // пункт игрока t -> пункт в глазах зрителя

  // ---------- рисование ----------
  const px = v => { const c = v < 12 ? 11 - v : v - 12; return 16 + c * 44 + (c >= 6 ? 32 : 0) + 22; };
  const pip = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const die = (x, y, n, used, t, k) => `<g transform="translate(${x} ${y})"><g class="ndie${spin ? ' spin' : ''}${used ? ' used' : ''}" style="animation-delay:${k * 60}ms"><rect x="-19" y="-19" width="38" height="38" rx="8" fill="${t ? '#1a1238' : '#fff'}" stroke="${t ? '#ffd84a' : '#1a1238'}" stroke-width="2"/>${pip[n].map(([a, b]) => `<circle cx="${a * 10}" cy="${b * 10}" r="3.8" fill="${t ? '#fff' : '#1a1238'}"/>`).join('')}</g></g>`;
  // куда можно дойти выбранной шашкой одним или несколькими камнями
  const reach = from => {
    const out = new Map(); const go = (s, at, path) => {
      for (const r of X.steps(s)) if (r.from === at) { const to = Math.min(24, at + r.die), p = path.concat({ from: at, die: r.die }); if (!out.has(to) || out.get(to).length > p.length) out.set(to, p); if (to < 24) go(r.n, to, p); }
    };
    go(G.s, from, []); return out;
  };
  const draw = () => {
    const s = G.s, vw = viewer(), can = canMove(), t = s.turn;
    const from = can ? new Set(X.steps(s).map(r => r.from)) : new Set();
    if (sel >= 0 && !from.has(sel)) sel = -1;
    const tg = sel >= 0 ? reach(sel) : new Map();
    const lastTo = new Set(G.last ? G.last.path.map(m => m.from + m.die).filter(x => x < 24).map(x => vp(G.last.t, x)) : []);
    let h = `<rect width="640" height="480" rx="18" fill="#5a2f1c"/><rect x="12" y="14" width="272" height="452" rx="6" fill="#f3d9b1"/><rect x="308" y="14" width="272" height="452" rx="6" fill="#f3d9b1"/><rect x="592" y="14" width="38" height="222" rx="6" fill="#3d1e11"/><rect x="592" y="244" width="38" height="222" rx="6" fill="#3d1e11"/>`;
    for (let v = 0; v < 24; v++) {
      const x = px(v), top = v < 12, y0 = top ? 14 : 466, y1 = top ? 196 : 284;
      h += `<path d="M${x - 20} ${y0}h40L${x} ${y1}z" fill="${v % 2 ? '#c8643c' : '#8c3f25'}"${lastTo.has(v) ? ' stroke="#ffd84a" stroke-width="4"' : ''}/>`;
    }
    const at = Array.from({ length: 24 }, () => [0, 0]);
    for (const q of [0, 1]) for (let x = 0; x < 24; x++) if (s.p[q][x]) at[vp(q, x)][q] = s.p[q][x];
    for (let v = 0; v < 24; v++) {
      const q = at[v][0] ? 0 : 1, n = at[v][q]; if (!n) continue;
      const own = q === t ? (q === vw ? v : X.other(v)) : -1, mov = from.has(own) && own >= 0;
      const gap = n > 1 ? Math.min(37, 158 / (n - 1)) : 0, top = v < 12;
      for (let k = 0; k < n; k++) {
        const y = top ? 34 + k * gap : 446 - k * gap, tip = k === n - 1;
        h += `<circle cx="${px(v)}" cy="${y}" r="18.5" fill="url(#ng${q})" stroke="${tip && own === sel && sel >= 0 ? '#2bb8a4' : tip && mov && sel < 0 ? '#ffb800' : q ? '#0b0818' : '#9b866f'}" stroke-width="${tip && (mov && sel < 0 || (own === sel && sel >= 0)) ? 5 : 1.5}"/>`;
        if (tip && n > 5) h += `<text x="${px(v)}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="${q ? '#fff' : '#1a1238'}">${n}</text>`;
      }
    }
    for (const q of [0, 1]) { const mine = q === vw; for (let k = 0; k < s.off[q]; k++) h += `<rect x="596" y="${mine ? 452 - k * 14 : 18 + k * 14}" width="30" height="11" rx="3" fill="${q ? '#1a1238' : '#fff'}" stroke="${q ? '#7a6bb8' : '#9b866f'}"/>`; }
    // подсказки, куда можно пойти
    tg.forEach((p, to) => {
      if (to === 24) { const mine = t === vw; h += `<rect x="592" y="${mine ? 244 : 14}" width="38" height="222" rx="6" fill="#2bb8a4" opacity=".55"/>`; return; }
      const v = vp(t, to), c = at[v][t], gap = c > 1 ? Math.min(37, 158 / (c - 1)) : 37, y = v < 12 ? 34 + Math.min(c * gap, 175) : 446 - Math.min(c * gap, 175);
      h += `<circle cx="${px(v)}" cy="${y}" r="13" fill="#2bb8a4" stroke="#fff" stroke-width="3"/>`;
    });
    // кости
    const roll = s.roll || (G.last && G.last.roll);
    if (roll && (s.roll || G.over)) {
      const dbl = roll[0] === roll[1], list = dbl ? [roll[0], roll[0], roll[0], roll[0]] : roll, left = s.dice.slice();
      const cx = t === vw ? 444 : 148;
      list.forEach((n, i) => { const k = left.indexOf(n); let used = k < 0; if (k >= 0) left.splice(k, 1); h += die(cx + (i - (list.length - 1) / 2) * 48, 240, n, used, t, i); });
    }
    // области нажатия поверх всего
    for (let v = 0; v < 24; v++) { const own = t === vw ? v : X.other(v), act = from.has(own) || tg.has(own); h += `<rect data-p="${own}" x="${px(v) - 22}" y="${v < 12 ? 14 : 244}" width="44" height="222" fill="transparent"${act ? ` tabindex="0" role="button" aria-label="пункт ${own + 1}" style="cursor:pointer"` : ''}/>`; }
    if (tg.has(24)) h += `<rect data-p="24" x="586" y="${t === vw ? 244 : 14}" width="54" height="222" fill="transparent" tabindex="0" role="button" aria-label="снять шашку" style="cursor:pointer"/>`;
    $('nb').innerHTML = `<defs><radialGradient id="ng0" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d9c8b4"/></radialGradient><radialGradient id="ng1" cx=".35" cy=".3"><stop offset="0" stop-color="#5a4a9c"/><stop offset="1" stop-color="#1a1238"/></radialGradient></defs>` + h;
    $('no0').textContent = s.off[0]; $('no1').textContent = s.off[1];

    let st;
    const r2 = s.roll ? `: ${s.roll[0]}–${s.roll[1]}` : '', none = s.roll && !G.cur.length && !X.steps(s).length;
    if (G.over) { st = G.over; maybeShow(); }
    else if (mode === 'online' && !M) st = 'Пригласите друга или выберите соперника';
    else if (mode === 'online' && M.status === 'open') st = 'Ждём соперника…';
    else if (mode === 'online' && M.side < 0) st = 'Вы смотрите партию';
    else {
      const mine = mode === 'cpu' ? t === 0 : mode === 'online' ? t === M.side : null;
      st = (mine === null ? (t ? 'Ходят чёрные' : 'Ходят белые') : mine ? 'Ваш ход' : mode === 'cpu' ? 'Ход компьютера' : 'Ход соперника') + r2 + (none ? '. Ходов нет, пропуск' : '');
    }
    $('ns').textContent = st;
    const on = mode === 'online';
    $('nlw').hidden = mode !== 'cpu'; $('nlobby').hidden = !on; $('nnew').hidden = on; $('nundo').disabled = !(canMove() && G.cur.length); $('nresign').hidden = mode === 'local' || !!G.over || (on && !(M && M.status === 'active' && M.side >= 0));
    const nm = q => { if (mode === 'cpu') return q ? 'Компьютер' : 'Вы'; if (on && M) { const id = q ? M.b : M.a; return !id ? 'ждём…' : id === M.me ? 'Вы' : N.esc((M.names || {})[id] || 'Игрок'); } return ''; };
    $('npl').innerHTML = [0, 1].map(q => { const n = nm(q); return `<span class="pl${!G.over && t === q && s.roll ? ' on' : ''}"><i class="dot${q ? 'b' : 'w'}"></i>${q ? 'Чёрные' : 'Белые'}${n ? ': ' + n : ''}</span>`; }).join('');
  };

  // ---------- ход партии ----------
  const rollNow = () => {                                   // начало хода: бросаем кости
    const d = mode === 'online' ? X.diceFor(M.id, G.mv.length) : [rnd(), rnd()];
    G.s = X.setRoll(G.s, d[0], d[1]); G.base = G.s; G.cur = []; sel = -1; spin = 1; S.dice(); draw(); spin = 0;
  };
  const owner = () => mode === 'cpu' ? G.s.turn === 0 : mode === 'online' ? !!M && G.s.turn === M.side : true;   // этот экран ходит за текущего игрока
  const next = () => {
    if (G.over) { draw(); return; }
    const my = ++job, g0 = G; busy = false; rollNow();
    const alive = () => my === job && G === g0;
    if (!X.steps(G.s).length) { if (owner() || mode === 'cpu') { busy = true; setTimeout(() => { if (alive()) { busy = false; commit(); } }, 1700); } return; }
    if (mode === 'cpu' && G.s.turn === 1) {
      busy = true; draw();
      setTimeout(() => {
        if (!alive()) return;
        const path = X.think(G.s, +$('nlvl').value); let i = 0;
        const go = () => { if (!alive()) return; if (i >= path.length) { busy = false; commit(); return; } const m = path[i++]; G.s = X.step(G.s, m.from, m.die); G.cur.push(m); S.tap(); draw(); setTimeout(go, 480); };
        go();
      }, 800);
    }
  };
  const endText = (w, mars) => {
    const me = mySide();
    if (me < 0) return (w ? 'Чёрные победили' : 'Белые победили') + (mars ? ': марс' : '');
    return (w === me ? 'Победа' : 'Поражение') + (mars ? ': марс' : w === me ? ': все шашки сняты' : ': соперник снял все шашки');
  };
  const commit = () => {                                    // конец хода
    const s = G.s, t = s.turn, w = X.winner(s);
    G.last = { t, path: G.cur, roll: s.roll }; G.mv.push(toStr(G.cur)); G.cur = [];
    if (w >= 0) {
      const mars = s.off[1 - w] === 0;
      if (mode === 'online') { busy = true; draw(); lob.push({ moves: G.mv.slice(), status: 'over', result: { win: w ? M.b : M.a, why: mars ? 'марс' : 'финиш' } }); return; }
      G.over = endText(w, mars);
      if (mode === 'cpu') N.record('nardy', 'cpu', w === 0 ? 'w' : 'l');
      draw(); return;
    }
    G.s = X.endTurn(s);
    if (mode === 'online') { const mv = G.mv.slice(); next(); lob.push({ moves: mv }); return; }
    next();
  };
  const moveTo = (from, to) => {
    const p = reach(from).get(to); if (!p) return false;
    for (const m of p) { G.s = X.step(G.s, m.from, m.die); G.cur.push(m); }
    sel = -1; S.tap(); draw();
    if (!X.steps(G.s).length) { busy = true; const my = job, g0 = G; draw(); setTimeout(() => { if (my === job && G === g0) { busy = false; commit(); } }, 420); }
    return true;
  };
  const tap = p => {
    if (!canMove()) return;
    if (sel >= 0 && p !== sel && moveTo(sel, p)) return;
    if (sel === p && reach(p).size === 1) { moveTo(p, [...reach(p).keys()][0]); return; }        // второе нажатие, если путь один
    sel = p < 24 && p !== sel && X.steps(G.s).some(r => r.from === p) ? p : -1; draw();
  };
  $('nb').addEventListener('click', e => { const r = e.target.closest('[data-p]'); if (r) tap(+r.dataset.p); });
  $('nb').addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const r = e.target.closest('[data-p]'); if (!r) return; e.preventDefault(); const p = r.dataset.p; tap(+p); const f = $('nb').querySelector(`[data-p="${p}"][tabindex]`) || $('nb').querySelector('[tabindex]'); if (f) f.focus(); });

  // ---------- результат ----------
  const maybeShow = () => {
    if (mode === 'online' && M) { if (lastKey === M.id) return; lastKey = M.id; } else { if (G.shown) return; G.shown = 1; }
    setTimeout(showResult, 700);
  };
  const showResult = () => {
    if (!G.over || root.closest('[hidden]')) return;
    const t = G.over, kind = /^Ничья/.test(t) ? 'draw' : /^Поражение|^Вы сдались/.test(t) ? 'lose' : 'win', i = t.indexOf(':'), sub = i < 0 ? '' : t.slice(i + 2);
    Ladya.result.show({ kind, title: i < 0 ? t : t.slice(0, i), sub: sub.charAt(0).toUpperCase() + sub.slice(1), stats: [['Ходов', G.mv.length], ['Белые сняли', G.s.off[0]], ['Чёрные сняли', G.s.off[1]]], buttons: [{ label: 'Новая партия', primary: true, fn: () => { if (mode === 'online') { lob.leave(); M = null; games.online = G = fresh(0); draw(); } else restart(); } }] });
  };
  const restart = () => { job++; busy = false; G = games[mode] = fresh(Math.random() < .5 ? 0 : 1); next(); };
  $('nnew').onclick = restart;
  $('nundo').onclick = () => { if (!canMove() || !G.cur.length) return; const c = G.cur.slice(0, -1); G.s = G.base; G.cur = []; for (const m of c) { G.s = X.step(G.s, m.from, m.die); G.cur.push(m); } sel = -1; draw(); };
  $('nresign').onclick = async () => {
    if (G.over || (Ladya.me.prefs().confirmResign && !(await Ladya.result.resign())) || G.over) return;
    if (mode === 'cpu') { job++; busy = false; G.over = 'Вы сдались'; N.record('nardy', 'cpu', 'l'); draw(); }
    else if (mode === 'online' && M && M.status === 'active' && M.side >= 0) lob.push({ status: 'over', result: { win: M.side ? M.a : M.b, why: 'resign' } });
  };

  // ---------- онлайн ----------
  const replay = m => {
    const g = fresh(X.hash(m.id + ':first') % 2);
    for (const t of m.moves || []) {
      if (X.winner(g.s) >= 0) break;
      const d = X.diceFor(m.id, g.mv.length), ps = parse(t); let s = X.setRoll(g.s, d[0], d[1]), ok = true;
      for (const q of ps) { if (!X.steps(s).some(r => r.from === q.from && r.die === q.die)) { ok = false; break; } s = X.step(s, q.from, q.die); }
      if (!ok || (X.winner(s) < 0 && X.steps(s).length)) break;                 // чужой ход не по правилам не принимаем
      g.last = { t: s.turn, path: ps, roll: d }; g.mv.push(t);
      g.s = X.winner(s) >= 0 ? s : X.endTurn(s);
    }
    return g;
  };
  const onMatch = (m, info) => {
    const side = m.a === info.me ? 0 : m.b === info.me ? 1 : -1, same = M && M.id === m.id, st0 = M && M.status;
    if (m.status === 'over' && !same) lastKey = m.id;                             // старую партию открыли посмотреть
    M = Object.assign({}, m, { me: info.me, names: info.names, side });
    if (mode !== 'online') return;
    const n = (m.moves || []).length;
    // пришёл чат или отметка времени: текущий ход не сбрасываем
    if (same && games.online && games.online.id === m.id && m.status === st0 && games.online.mv.length === n) { G = games.online; draw(); return; }
    if (same && games.online && games.online.id === m.id && games.online.mv.length > n && m.status === 'active') return;   // наш ход ещё в пути
    const g = replay(m); g.id = m.id; games.online = G = g; job++; busy = false; sel = -1;
    if (m.status === 'over' && m.result) {
      const r = m.result, w = r.win === m.a ? 0 : 1;
      if (r.why === 'resign') G.over = side < 0 ? (w ? 'Чёрные победили' : 'Белые победили') + ': сдача' : w === side ? 'Победа: соперник сдался' : 'Поражение: вы сдались';
      else if (!r.win) G.over = 'Ничья';
      else G.over = endText(w, r.why === 'марс');
      if (side >= 0) N.record('nardy', 'online', !r.win ? 'd' : w === side ? 'w' : 'l', m.id, { mate: r.why === 'марс' });
      draw();
    } else if (m.status === 'active') { next(); if (G.s.turn === side && n) V.say('Ваш ход'); }
    else draw();
  };

  const setMode = md => {
    mode = md; job++; busy = false; sel = -1;
    root.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === md));
    if (md === 'online') {
      G = games.online || (games.online = fresh(0));
      if (!lob) lob = N.lobby($('nlobby'), 'nardy', { onMatch, note: 'Победа +8, марс +10, поражение −8.', onError: () => Ladya.net.toast('Ход не отправился. Проверьте интернет и обновите страницу.') });
      if (M) { const m = M; games.online = null; M = null; onMatch(m, { me: m.me, names: m.names }); } else draw();
      return;
    }
    if (!games[md]) { restart(); return; }
    G = games[md];
    if (G.over) { draw(); return; }
    // продолжаем прерванный ход с теми же костями
    if (md === 'cpu' && G.s.turn === 1) { G.s = G.base; G.cur = []; const s = G.s, my = ++job, g0 = G; busy = true; draw(); setTimeout(() => { if (my !== job || G !== g0) return; for (const m of X.think(s, +$('nlvl').value)) { G.s = X.step(G.s, m.from, m.die); G.cur.push(m); } busy = false; commit(); }, 700); return; }
    draw(); if (!X.steps(G.s).length) commit();
  };
  root.querySelector('.modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.m !== mode) setMode(b.dataset.m); });
  setMode(N.inviteFor('nardy') ? 'online' : 'cpu');
  return { show() { if (N.inviteFor('nardy') && mode !== 'online') setMode('online'); } };
});
