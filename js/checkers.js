/* Русские шашки: правила, компьютер и интерфейс */
var CheckersCore = (function () {
  const D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  function start() {
    const b = Array(64).fill(0);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) {
      if (r < 3) b[r * 8 + c] = -1; else if (r > 4) b[r * 8 + c] = 1;
    }
    return b;
  }

  // может ли дамка/шашка ещё бить с поля sq
  function canCap(b, st, sq, king, side, caps) {
    const r = sq >> 3, c = sq & 7;
    for (const [dr, dc] of D) {
      if (!king) {
        const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
        if (!on(r2, c2)) continue;
        const mid = r1 * 8 + c1, land = r2 * 8 + c2;
        if (b[mid] * side < 0 && !caps.includes(mid) && (b[land] === 0 || land === st)) return true;
      } else {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc) && (b[rr * 8 + cc] === 0 || rr * 8 + cc === st)) { rr += dr; cc += dc; }
        if (!on(rr, cc)) continue;
        const en = rr * 8 + cc;
        if (b[en] * side >= 0 || caps.includes(en)) continue;
        rr += dr; cc += dc;
        if (on(rr, cc) && (b[rr * 8 + cc] === 0 || rr * 8 + cc === st)) return true;
      }
    }
    return false;
  }

  function dfs(b, st, sq, king, side, path, caps, out, wasKing) {
    const r = sq >> 3, c = sq & 7, last = side === 1 ? 0 : 7;
    let any = false;
    for (const [dr, dc] of D) {
      if (!king) {
        const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
        if (!on(r2, c2)) continue;
        const mid = r1 * 8 + c1, land = r2 * 8 + c2;
        if (b[mid] * side < 0 && !caps.includes(mid) && (b[land] === 0 || land === st)) {
          any = true;
          dfs(b, st, land, r2 === last, side, path.concat(land), caps.concat(mid), out, wasKing);
        }
      } else {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc) && (b[rr * 8 + cc] === 0 || rr * 8 + cc === st)) { rr += dr; cc += dc; }
        if (!on(rr, cc)) continue;
        const en = rr * 8 + cc;
        if (b[en] * side >= 0 || caps.includes(en)) continue;
        const lands = [];
        rr += dr; cc += dc;
        while (on(rr, cc) && (b[rr * 8 + cc] === 0 || rr * 8 + cc === st)) { lands.push(rr * 8 + cc); rr += dr; cc += dc; }
        if (!lands.length) continue;
        any = true;
        const nc = caps.concat(en);
        const cont = lands.filter(l => canCap(b, st, l, true, side, nc));
        for (const l of (cont.length ? cont : lands)) dfs(b, st, l, true, side, path.concat(l), nc, out, wasKing);
      }
    }
    if (!any && caps.length) out.push({ path, caps, crown: king && !wasKing });
  }

  function moves(b, side) {
    const caps = [];
    for (let i = 0; i < 64; i++) if (b[i] * side > 0) dfs(b, i, i, Math.abs(b[i]) === 2, side, [i], [], caps, Math.abs(b[i]) === 2);
    if (caps.length) return caps;
    const out = [], last = side === 1 ? 0 : 7;
    for (let i = 0; i < 64; i++) {
      if (b[i] * side <= 0) continue;
      const r = i >> 3, c = i & 7;
      if (Math.abs(b[i]) === 1) {
        for (const dc of [-1, 1]) {
          const rr = r - side, cc = c + dc;
          if (on(rr, cc) && b[rr * 8 + cc] === 0) out.push({ path: [i, rr * 8 + cc], caps: [], crown: rr === last });
        }
      } else {
        for (const [dr, dc] of D) {
          let rr = r + dr, cc = c + dc;
          while (on(rr, cc) && b[rr * 8 + cc] === 0) { out.push({ path: [i, rr * 8 + cc], caps: [] }); rr += dr; cc += dc; }
        }
      }
    }
    return out;
  }

  function apply(b, m) {
    const n = b.slice(), f = m.path[0], t = m.path[m.path.length - 1], p = n[f];
    n[f] = 0;
    for (const x of m.caps) n[x] = 0;
    n[t] = m.crown ? 2 * Math.sign(p) : p;
    return n;
  }

  function evaluate(b, side) {
    let v = 0, men = 0;
    for (let i = 0; i < 64; i++) if (b[i]) men++;
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p) continue;
      const r = i >> 3, c = i & 7, s = Math.sign(p);
      let x;
      if (Math.abs(p) === 2) x = 320 + (men < 8 ? 40 : 0) + ((r > 1 && r < 6 && c > 1 && c < 6) ? 8 : 0);
      else {
        const adv = s === 1 ? 7 - r : r;
        x = 100 + adv * (men < 12 ? 7 : 4);
        if (c > 1 && c < 6 && r > 1 && r < 6) x += 6;
        if (adv === 0) x += 10;
        if (c === 0 || c === 7) x -= 4;
      }
      v += s * x;
    }
    return v * side;
  }

  function think(b, side, opts) {
    const deadline = Date.now() + (opts.ms || 800), maxD = opts.depth || 40, noise = opts.noise || 0;
    let stop = false; const STOP = {}; let nodes = 0;
    function search(b, side, d, a, be, ply) {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) throw STOP;
      const ms = moves(b, side);
      if (!ms.length) return -100000 + ply;
      const forced = ms[0].caps.length > 0;
      if (d <= 0 && (!forced || ply > 40)) return evaluate(b, side);
      ms.sort((x, y) => y.caps.length - x.caps.length);
      let best = -Infinity;
      for (const m of ms) {
        const v = -search(apply(b, m), -side, ms.length === 1 ? d : d - 1, -be, -a, ply + 1);
        if (v > best) best = v;
        if (v > a) a = v;
        if (a >= be) break;
      }
      return best;
    }
    const rm = moves(b, side);
    if (!rm.length) return null;
    if (rm.length === 1) return rm[0];
    let best = rm[0], order = rm.slice();
    for (let d = 1; d <= maxD; d++) {
      try {
        const res = order.map(m => ({ m, v: -search(apply(b, m), -side, d - 1, -Infinity, Infinity, 1) + (noise ? (Math.random() * 2 - 1) * noise : 0) }));
        res.sort((x, y) => y.v - x.v);
        order = res.map(x => x.m); best = order[0];
        if (Math.abs(res[0].v) > 90000) break;
      } catch (e) { if (e !== STOP) throw e; break; }
      if (Date.now() > deadline) break;
    }
    return best;
  }
  return { start, moves, apply, think, evaluate };
})();
if (typeof module !== 'undefined') module.exports = CheckersCore;

var CheckersLessons = [
  { t: 'Как ходит шашка', pos: 'w:c3 b:h6', only: 'c3', task: 'any', demo: [['c3', 'd4']], say: 'Шашки стоят только на тёмных полях. Простая шашка ходит вперёд по диагонали на одно поле. Назад простая шашка не ходит. Нажмите на шашку и сделайте ход.' },
  { t: 'Как бьёт шашка', pos: 'w:c3 b:d4', only: 'c3', task: 'capture', demo: [['c3', 'e5']], say: 'Если рядом по диагонали стоит шашка соперника, а за ней свободное поле, её можно побить: перепрыгнуть и снять с доски. Побейте чёрную шашку.' },
  { t: 'Бить обязательно', pos: 'w:c3 w:g3 b:d4', task: 'capture', demo: [['c3', 'e5']], say: 'Если можно побить, бить обязательно. Отказаться от взятия нельзя. Попробуйте сходить шашкой с g3: не получится. Побейте шашкой с c3.', wrongPiece: 'Этой шашкой ходить нельзя: сначала нужно бить другой.' },
  { t: 'Бить можно назад', pos: 'w:e5 b:d4 b:h8', only: 'e5', task: 'capture', demo: [['e5', 'c3']], say: 'Ходить простая шашка может только вперёд, а бить — и вперёд, и назад. Побейте чёрную шашку, которая стоит позади.' },
  { t: 'Бить несколько шашек', pos: 'w:c3 b:d4 b:f6', only: 'c3', task: 'chain', demo: [['c3', 'g7']], say: 'Если после взятия можно бить дальше, нужно продолжать за тот же ход. Так за один ход снимают сразу несколько шашек. Побейте обе чёрные шашки.', fail: 'Нужно бить дальше, пока есть что бить.' },
  { t: 'Шашка становится дамкой', pos: 'w:c7 b:h4', only: 'c7', task: 'crown', demo: [['c7', 'd8']], say: 'Шашка, дошедшая до последнего ряда, становится дамкой. Её отмечают кружком. Проведите шашку в дамки.' },
  { t: 'Как ходит дамка', pos: 'W:d4 b:h8', only: 'd4', task: 'any', show: 'd4', demo: [['d4', 'a7']], say: 'Дамка ходит по диагонали на любое число полей, вперёд и назад. Сходите дамкой.' },
  { t: 'Как бьёт дамка', pos: 'W:a1 b:d4', only: 'a1', task: 'capture', show: 'a1', demo: [['a1', 'g7']], say: 'Дамка бьёт издалека: шашка соперника может стоять на любом расстоянии на диагонали. После взятия дамка встаёт на любое свободное поле за ней. Побейте чёрную шашку.' },
  { t: 'Дамка бьёт дальше', pos: 'W:a1 b:c3 b:f4', only: 'a1', task: 'chain', demo: [['a1', 'g3']], say: 'Если после взятия дамка может бить ещё, она обязана встать на то поле, откуда бой продолжается. Побейте обе чёрные шашки за один ход.', fail: 'Нужно было встать на поле, откуда можно бить дальше, и побить вторую шашку.' }
];

if (typeof Ladya !== 'undefined') Ladya.register('checkers', function (root, api) {
  const X = CheckersCore, V = Ladya.voice, N = Ladya.net, CK = Ladya.Clock;
  const LV = { 1: { depth: 2, noise: 60 }, 2: { depth: 4, noise: 15 }, 3: { ms: 700 }, 4: { ms: 2000 } };
  const sq = n => 'abcdefgh'.indexOf(n[0]) + (8 - +n[1]) * 8;
  const nm = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));
  const TCKEY = 'ladya-tc-checkers';
  let tcSel = Ladya.load(TCKEY) || 'none';
  const curTc = () => CK.parse(tcSel);
  const SD = t => t === 1 ? 'w' : 'b';
  const fresh = (lvl, side) => ({ clk: CK.make(curTc()), b: X.start(), turn: 1, side: side || 1, lvl: lvl || Ladya.me.prefs().lvl, hist: [], mv: [], last: null, quiet: 0, over: null, reps: {} });
  const games = { cpu: fresh(), local: fresh() };
  let mode = 'cpu', G = games.cpu, sel = -1, busy = false, job = 0, M = null, lob = null, trainer = null, hint = null;

  root.classList.remove('stage');
  root.innerHTML = `
  <div class="modes" role="tablist">
    <button data-m="cpu">С компьютером</button><button data-m="online">С другом онлайн</button><button data-m="local">Вдвоём за экраном</button><button data-m="train">Тренер</button>
  </div>
  <div class="stage" id="kplay">
    <div class="bwrap"><div class="players" id="kpl"></div><div class="clk" id="kct" hidden></div><div class="board ck" id="kb" aria-label="Доска для шашек"></div><div class="clk" id="kcb" hidden></div></div>
    <div class="panel">
      <div class="status" id="ks"></div>
      <div class="score"><div><b id="kw">12</b><span>Белые</span></div><div><b id="kbk">12</b><span>Чёрные</span></div></div>
      <div id="kcfg" class="cfg">
        <label>Соперник<select id="klvl"><option value="1">Новичок</option><option value="2">Любитель</option><option value="3">Опытный</option><option value="4">Мастер</option></select></label>
        <label>Цвет<select id="kside"><option value="1">Играть белыми</option><option value="-1">Играть чёрными</option></select></label>
      </div>
      <label id="ktcw">Время на партию<select id="ktc"></select></label>
      <div id="klobby" class="lobby"></div>
      <div class="row" id="krow"><button class="btn" id="knew">Новая партия</button><button class="btn ghost" id="kundo">Отменить ход</button></div>
      <button class="btn ghost" id="khint">Подсказка</button>
      <button class="btn ghost" id="kresign">Сдаться</button>
      <p class="note">Бить обязательно, назад бить можно. Дамка ходит на любое число полей.</p>
    </div>
  </div>
  <div class="stage" id="ktrain" hidden></div>`;
  const $ = id => root.querySelector('#' + id);
  $('klvl').value = G.lvl;
  $('ktc').innerHTML = CK.optionsHtml(tcSel);

  const mySide = () => mode === 'cpu' ? G.side : mode === 'online' ? (M && M.color) : 0;
  const key = () => G.b.join('') + G.turn;
  const endState = () => {
    if (!X.moves(G.b, G.turn).length) return { win: -G.turn, why: 'у соперника нет ходов' };
    if (G.quiet >= 30) return { win: 0, why: '15 ходов только дамками без взятий' };
    if ((G.reps[key()] || 0) >= 3) return { win: 0, why: 'позиция повторилась трижды' };
    return null;
  };
  const checkOver = () => {
    const e = endState(); if (!e) return;
    const me = mySide();
    G.over = !e.win ? 'Ничья: ' + e.why : me ? (e.win === me ? 'Победа! ' : 'Поражение: ') + (e.win === me ? 'у соперника нет ходов' : 'у вас нет ходов') : (e.win === 1 ? 'Белые победили' : 'Чёрные победили');
    if (mode === 'cpu' && !G.rec) { G.rec = 1; N.record('checkers', 'cpu', !e.win ? 'd' : e.win === G.side ? 'w' : 'l'); }
    if (mode === 'online' && M && M.color && M.status !== 'over') lob.push({ status: 'over', result: { win: e.win ? (e.win === 1 ? M.a : M.b) : null, why: e.why } });
  };
  const canMove = () => {
    if (busy || G.over) return false;
    if (mode === 'cpu') return G.turn === G.side;
    if (mode === 'local') return true;
    return !!M && M.status === 'active' && G.turn === M.color;
  };

  const draw = () => {
    const ms = canMove() ? X.moves(G.b, G.turn) : [];
    const movable = new Set(ms.map(m => m.path[0]));
    const tg = new Set(ms.filter(m => m.path[0] === sel).map(m => m.path[m.path.length - 1]));
    const flip = (mySide() || 1) === -1;
    let h = '';
    for (let k = 0; k < 64; k++) {
      const i = flip ? 63 - k : k, p = G.b[i], r = i >> 3, c = i & 7;
      const cls = ['sq', (r + c) % 2 ? 'd' : 'l'];
      if (G.last && G.last.path.includes(i)) cls.push('last');
      if (G.last && G.last.caps.includes(i)) cls.push('gone');
      if (hint && hint.includes(i)) cls.push('hint');
      if (i === sel) cls.push('sel');
      if (tg.has(i)) cls.push('dot');
      if (movable.has(i) && sel < 0) cls.push('can');
      const kr = k >> 3, kc = k & 7;
      h += `<button class="${cls.join(' ')}" data-i="${i}" aria-label="поле ${nm(i)}">${p ? `<i class="man ${p > 0 ? 'w' : 'b'}${Math.abs(p) === 2 ? ' king' : ''}"></i>` : ''}${kc === 7 ? `<span class="coord f">${8 - r}</span>` : ''}${kr === 7 ? `<span class="coord r">${'abcdefgh'[c]}</span>` : ''}</button>`;
    }
    $('kb').innerHTML = h;
    $('kw').textContent = G.b.filter(x => x > 0).length;
    $('kbk').textContent = G.b.filter(x => x < 0).length;
    const mustCap = ms.length && ms[0].caps.length;
    let st;
    if (G.over) { st = G.over; maybeShow(); }
    else if (busy) st = 'Компьютер думает…';
    else if (mode === 'cpu') st = G.turn === G.side ? (mustCap ? 'Ваш ход: нужно бить' : 'Ваш ход') : 'Ход компьютера';
    else if (mode === 'local') st = 'Ходят ' + (G.turn === 1 ? 'белые' : 'чёрные') + (mustCap ? ': нужно бить' : '');
    else if (!M) st = 'Создайте партию или выберите соперника';
    else if (M.status === 'open') st = 'Ждём соперника…';
    else if (!M.color) st = 'Вы смотрите партию';
    else st = G.turn === M.color ? (mustCap ? 'Ваш ход: нужно бить' : 'Ваш ход') : 'Ход соперника';
    $('ks').textContent = st;
    const on = mode === 'online';
    $('kcfg').hidden = mode !== 'cpu'; $('klobby').hidden = !on; $('krow').hidden = on; $('khint').hidden = on; $('kresign').hidden = mode === 'local';
    $('kpl').hidden = !on || !M;
    if (on && M) {
      const n = M.names || {}, e = N.esc;
      const wn = M.a === M.me ? 'Вы' : e(n[M.a] || 'Игрок'), bn = M.b ? (M.b === M.me ? 'Вы' : e(n[M.b] || 'Игрок')) : 'ждём…';
      $('kpl').innerHTML = `<span class="pl${G.turn === 1 ? ' on' : ''}"><i class="dotw"></i>Белые: ${wn}</span><span class="pl${G.turn === -1 ? ' on' : ''}"><i class="dotb"></i>Чёрные: ${bn}</span>`;
    }
    $('ktcw').hidden = on && !!M;
    $('kundo').hidden = !!G.clk; $('khint').hidden = on || !!G.clk;
    renderClocks();
  };

  // ---------- часы ----------
  const bottomTurn = () => (mySide() || 1) === -1 ? -1 : 1;
  const who = t => {
    if (mode === 'cpu') return t === G.side ? 'Вы' : 'Компьютер';
    if (mode === 'online' && M) { const id = t === 1 ? M.a : M.b; return id === M.me ? 'Вы' : N.esc((M.names || {})[id] || 'Игрок'); }
    return t === 1 ? 'Белые' : 'Чёрные';
  };
  function renderClocks() {
    const c = mode === 'train' || (mode === 'online' && !M) ? null : G.clk;
    const bt = bottomTurn();
    CK.paint($('kct'), c, SD(-bt), who(-bt)); CK.paint($('kcb'), c, SD(bt), who(bt));
  }
  let flagAt = 0;
  const flagLoss = side => {
    if (G.over || !G.clk) return;
    const loser = side === 'w' ? 1 : -1, win = -loser;
    if (mode === 'online') {
      if (!M || !M.color || M.status !== 'active') return;
      if (loser !== M.color && Date.now() - flagAt < 3000) return;
      lob.push({ status: 'over', result: { win: win === 1 ? M.a : M.b, why: 'время' }, clock: { w: G.clk.w, b: G.clk.b, at: Date.now() } });
      return;
    }
    job++; busy = false;
    const me = mySide();
    G.over = (me ? (win === me ? 'Победа: ' : 'Поражение: ') : (win === 1 ? 'Белые победили: ' : 'Чёрные победили: ')) + 'время';
    if (mode === 'cpu' && !G.rec) { G.rec = 1; N.record('checkers', 'cpu', win === G.side ? 'w' : 'l'); }
    draw();
  };
  setInterval(() => {
    if (root.closest('[hidden]') || $('kplay').hidden || G.over || !G.clk) return;
    renderClocks();
    const f = CK.flagged(G.clk);
    if (f) { if (!flagAt) flagAt = Date.now(); flagLoss(f); } else flagAt = 0;
  }, 100);

  let replaying = false;
  const play = m => {
    if (G.clk) CK.press(G.clk, SD(G.turn));
    G.hist.push({ b: G.b, turn: G.turn, quiet: G.quiet, last: G.last, reps: Object.assign({}, G.reps), mvn: G.mv.length });
    const kingMove = Math.abs(G.b[m.path[0]]) === 2 && !m.caps.length;
    const wasMan = Math.abs(G.b[m.path[0]]) === 1, sd0 = G.turn;
    if (!replaying) Ladya.comment.checkers(G.turn, m.path, m.caps.length, nm);
    G.b = X.apply(G.b, m); G.turn = -G.turn; G.last = m; G.mv.push(m.path.slice());
    { const st = G.st || (G.st = { '1': { c: 0, k: 0 }, '-1': { c: 0, k: 0 } }); st[sd0].c += m.caps.length; if (wasMan && Math.abs(G.b[m.path[m.path.length - 1]]) === 2) st[sd0].k++; }
    G.quiet = kingMove ? G.quiet + 1 : 0;
    G.reps[key()] = (G.reps[key()] || 0) + 1;
    hint = null;
    checkOver();
  };
  const ai = () => {
    if (mode !== 'cpu' || G.over || G.turn === G.side) { draw(); return; }
    busy = true; draw();
    const my = ++job, g0 = G;
    setTimeout(() => {
      const o = Object.assign({}, LV[G.lvl]);
      if (G.clk) { const rem = CK.left(G.clk, SD(G.turn)); o.ms = Math.max(50, Math.min(o.ms || 800, CK.running(G.clk) ? rem / 28 + G.clk.inc * 0.6 : 300)); }
      const m = X.think(G.b, G.turn, o);
      setTimeout(() => { if (my !== job || G !== g0) return; busy = false; if (m) play(m); draw(); }, G.clk ? 0 : 250);
    }, 40);
  };
  const after = () => { draw(); if (mode === 'cpu') ai(); else if (mode === 'online' && M) lob.push({ moves: G.mv.map(p => p.join('-')), clock: G.clk ? { w: G.clk.w, b: G.clk.b, at: Date.now() } : null }); };

  $('kb').addEventListener('click', e => {
    const x = e.target.closest('.sq'); if (!x || !canMove()) return;
    const i = +x.dataset.i, ms = X.moves(G.b, G.turn);
    if (sel >= 0) {
      const opts = ms.filter(m => m.path[0] === sel && m.path[m.path.length - 1] === i).sort((a, b) => b.caps.length - a.caps.length);
      if (opts.length) { sel = -1; play(opts[0]); after(); return; }
    }
    sel = ms.some(m => m.path[0] === i) && i !== sel ? i : -1;
    draw();
  });
  // ---------- экран результата ----------
  let lastKey = null;
  const maybeShow = () => {
    const key = mode === 'online' && M ? 'o' + M.id : null;
    if (key) { if (lastKey === key) return; lastKey = key; } else { if (G.shown) return; G.shown = 1; }
    const g0 = G;
    setTimeout(() => { if (G === g0 || key) showResult(); }, 700);
  };
  const showResult = () => {
    if (!G.over || root.closest('[hidden]')) return;
    const t = G.over;
    let kind = 'info', title = 'Партия окончена';
    if (/^Ничья/.test(t)) { kind = 'draw'; title = 'Ничья'; }
    else if (/^(Победа|Вы победили)/.test(t)) { kind = 'win'; title = 'Победа!'; }
    else if (/^(Поражение|Вы сдались)/.test(t)) { kind = 'lose'; title = 'Поражение'; }
    else if (/^Белые победили/.test(t)) { kind = 'win'; title = 'Белые победили!'; }
    else if (/^Чёрные победили/.test(t)) { kind = 'win'; title = 'Чёрные победили!'; }
    let sub = t.replace(/^(Победа[!:]?\s*|Поражение[.:]?\s*|Ничья:\s*|Белые победили:?\s*|Чёрные победили:?\s*)/, '');
    sub = sub.charAt(0).toUpperCase() + sub.slice(1);
    const st = G.st || { '1': { c: 0, k: 0 }, '-1': { c: 0, k: 0 } };
    Ladya.result.show({
      kind, title, sub,
      stats: [['Ходов в партии', Math.ceil(G.mv.length / 2)], ['Побито шашек', st['1'].c + st['-1'].c], ['Дамок', st['1'].k + st['-1'].k]],
      buttons: [{ label: 'Новая партия', primary: true, fn: () => { if (mode === 'online') setMode('online'); else restart(); } }]
    });
  };
  const restart = () => {
    tcSel = $('ktc').value; Ladya.store(TCKEY, tcSel);
    job++; busy = false; sel = -1; hint = null;
    if (mode === 'cpu') { G = games.cpu = fresh($('klvl').value, +$('kside').value); draw(); ai(); }
    else if (mode === 'local') { G = games.local = fresh(); draw(); }
  };
  $('knew').onclick = restart; $('kside').onchange = restart;
  $('ktc').onchange = () => { tcSel = $('ktc').value; Ladya.store(TCKEY, tcSel); if (mode === 'online') { draw(); return; } restart(); };
  $('klvl').onchange = e => { G.lvl = e.target.value; };
  $('kundo').onclick = () => {
    if (!G.hist.length || G.clk) return;
    job++; busy = false; sel = -1; G.over = null; G.rec = 0; G.shown = 0; hint = null;
    const pop = () => { const h = G.hist.pop(); G.b = h.b; G.turn = h.turn; G.quiet = h.quiet; G.last = h.last; G.reps = h.reps; G.mv.length = h.mvn; };
    if (mode === 'local') { pop(); draw(); return; }
    do pop(); while (G.hist.length && G.turn !== G.side);
    draw(); ai();
  };
  $('khint').onclick = () => {
    if (!canMove() || G.clk) return;
    $('ks').textContent = 'Ищу хороший ход…';
    setTimeout(() => {
      const m = X.think(G.b, G.turn, { ms: 600 }); if (!m) return;
      hint = m.path; draw();
      const txt = m.caps.length ? `Бейте: с ${nm(m.path[0])} на ${nm(m.path[m.path.length - 1])}${m.caps.length > 1 ? ', снимая ' + m.caps.length + ' шашки' : ''}.` : `Советую ход с ${nm(m.path[0])} на ${nm(m.path[1])}.`;
      $('ks').textContent = 'Подсказка: ' + m.path.map(nm).join(m.caps.length ? ':' : '–');
      V.say(txt);
    }, 30);
  };
  const sure = (btn, fn) => async () => {
    if (Ladya.me.prefs().confirmResign && !(await Ladya.result.resign())) return;
    fn();
  };
  $('kresign').onclick = sure($('kresign'), () => {
    if (G.over) return;
    if (mode === 'cpu') { job++; busy = false; G.over = 'Вы сдались. Победил компьютер'; if (!G.rec) { G.rec = 1; N.record('checkers', 'cpu', 'l'); } draw(); }
    else if (mode === 'online' && M && M.color && M.status === 'active') lob.push({ status: 'over', result: { win: M.color === 1 ? M.b : M.a, why: 'resign' } });
  });

  // онлайн
  const replay = (moves, m0) => {
    const prev = games.online;
    const g = fresh(); g.clk = null; G = g; g.side = M && M.color ? M.color : 1;
    replaying = true;
    for (const q of moves || []) {
      const p = typeof q === 'string' ? q.split('-').map(Number) : q;       // в базе ход хранится строкой: вложенные массивы Firestore не принимает
      const m = X.moves(G.b, G.turn).find(x => x.path.length === p.length && x.path.every((v, k) => v === p[k]));
      if (!m) break;
      play(m);
    }
    replaying = false;
    G.over = null;
    if (m0 && m0.tc) {
      const n = G.mv.length;
      G.clk = CK.make(m0.tc);
      if (prev && prev.clk && prev.mv.length === n) G.clk = prev.clk;
      else {
        const c = m0.clock, now = Date.now();
        if (c) { G.clk.w = Math.max(0, +c.w || 0); G.clk.b = Math.max(0, +c.b || 0); }
        G.clk.h = n; G.clk.turn = n % 2 ? 'b' : 'w';
        let el = 0; if (!prev && c && c.at) { el = now - c.at; if (el < 0 || el > 600000) el = 0; }
        G.clk.t0 = now - el;
      }
    }
    return G;
  };
  const onMatch = (m, info) => {
    const color = m.a === info.me ? 1 : m.b === info.me ? -1 : 0;
    if (m.status === 'over' && !(M && M.id === m.id)) lastKey = 'o' + m.id;
    const had = !!games.online, before = games.online ? games.online.mv.length : 0;
    M = Object.assign({}, m, { me: info.me, names: info.names, color });
    if (mode !== 'online') return;
    games.online = replay(m.moves, m); G = games.online; sel = -1;
    if (had && G.mv.length > before && G.last && G.hist.length) { const pv = G.hist[G.hist.length - 1]; if (pv && pv.turn !== color) Ladya.comment.checkers(pv.turn, G.last.path, G.last.caps.length, nm); }
    if (m.status === 'over' && m.result) {
      const r = m.result;
      const why = r.why === 'resign' ? (color ? (r.win === info.me ? 'соперник сдался' : 'вы сдались') : 'сдача') : r.why === 'мат' ? 'мат' : r.why === 'время' ? 'время вышло' : r.why;
      G.over = !r.win ? 'Ничья: ' + why : (color ? (r.win === info.me ? 'Победа: ' : 'Поражение: ') : (r.win === m.a ? 'Белые победили: ' : 'Чёрные победили: ')) + why;
      if (color) N.record('checkers', 'online', !r.win ? 'd' : r.win === info.me ? 'w' : 'l', m.id);
    } else checkOver();
    draw();
    if (color && m.status === 'active' && !G.over && G.turn === color && G.mv.length > before) V.say('Ваш ход');
  };

  // тренер
  const adapter = {
    cls: 'ck',
    parse(l) {
      const b = Array(64).fill(0);
      for (const t of l.pos.split(' ')) { const [p, s] = t.split(':'); b[sq(s)] = { w: 1, W: 2, b: -1, B: -2 }[p]; }
      return { b, turn: 1, only: l.only ? sq(l.only) : -1 };
    },
    moves: s => s.turn !== 1 ? [] : X.moves(s.b, 1).filter(m => s.only < 0 || m.path[0] === s.only).map(m => ({ f: m.path[0], t: m.path[m.path.length - 1], raw: m })),
    apply: (s, m) => ({ b: X.apply(s.b, m), turn: -1, only: s.only }),
    occupied: (s, i) => s.b[i] !== 0,
    cell: (s, i) => s.b[i] ? `<i class="man ${s.b[i] > 0 ? 'w' : 'b'}${Math.abs(s.b[i]) === 2 ? ' king' : ''}"></i>` : '',
    sqName: nm, idx: sq, tag: () => '',
    path: m => m.path.concat(m.caps),
    pick: opts => opts.sort((a, b) => b.raw.caps.length - a.raw.caps.length)[0],
    check(l, s, m) {
      if (l.task === 'capture') return m.caps.length ? true : l.fail;
      if (l.task === 'chain') return m.caps.length >= 2 ? true : l.fail;
      if (l.task === 'crown') return m.crown ? true : l.fail;
      return true;
    }
  };

  const setMode = md => {
    mode = md;
    root.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === md));
    $('kplay').hidden = md === 'train'; $('ktrain').hidden = md !== 'train';
    if (trainer && md !== 'train') trainer.stop();
    job++; busy = false; sel = -1; hint = null;
    if (md === 'train') { if (!trainer) trainer = Ladya.trainer($('ktrain'), adapter, CheckersLessons, 'ladya-checkers-lessons'); return; }
    if (md === 'online') {
      if (!lob) lob = N.lobby($('klobby'), 'checkers', { onMatch, extra: () => { const tc = curTc(); return tc ? { tc } : {}; } });
      G = games.online || (games.online = fresh());
      if (M) onMatch(M, { me: M.me, names: M.names });
    } else G = games[md];
    draw();
    if (md === 'cpu') ai();
  };
  root.querySelector('.modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); });
  setMode('cpu');
  return { show() { if (N.inviteFor && N.inviteFor('checkers') && mode !== 'online') setMode('online'); }, hide() { if (trainer) trainer.stop(); } };
});
if (typeof module !== 'undefined') module.exports.CheckersLessons = CheckersLessons;
