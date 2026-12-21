/* Шахматы: с компьютером, с другом онлайн, вдвоём за одним экраном и тренер */
var ChessLessons = (function () {
  const P = (s, x) => Object.assign({ pos: s }, x);
  return [
    P('wP:e2 wK:a1 bK:h8', { t: 'Как ходит пешка', only: 'e2', task: 'piece', demo: [['e2', 'e4']], say: 'Пешка ходит только вперёд, на одну клетку. С начальной клетки она может прыгнуть сразу на две. Назад пешка не ходит никогда. Нажмите на пешку и сделайте ход.' }),
    P('wP:e4 bP:e5 bP:d5 bN:f5 wK:a1 bK:h8', { t: 'Как бьёт пешка', only: 'e4', task: 'capture', demo: [['e4', 'd5']], say: 'Пешка бьёт не так, как ходит: только наискосок вперёд, на одну клетку. Прямо перед ней стоит чёрная пешка, через неё не пройти. Съешьте одну из фигур по диагонали.', fail: 'Пешка бьёт только наискосок. Выберите фигуру слева или справа впереди.' }),
    P('wN:d4 wP:d5 wP:c4 wP:e4 wP:d3 wK:a1 bK:h8', { t: 'Как ходит конь', only: 'd4', task: 'piece', show: 'd4', demo: [['d4', 'f5']], say: 'Конь ходит буквой Г: две клетки в одну сторону и одну вбок. Это единственная фигура, которая перепрыгивает через другие. Видите, свои пешки вокруг ему не мешают. Сделайте ход конём.' }),
    P('wB:d4 wK:a1 bK:g8', { t: 'Как ходит слон', only: 'd4', task: 'piece', show: 'd4', demo: [['d4', 'a7']], say: 'Слон ходит по диагонали на любое число клеток, пока путь свободен. Он всю игру остаётся на клетках одного цвета. Сходите слоном.' }),
    P('wR:d4 wK:a1 bK:h8', { t: 'Как ходит ладья', only: 'd4', task: 'piece', show: 'd4', demo: [['d4', 'd8']], say: 'Ладья ходит по прямой: вперёд, назад, влево и вправо, на любое число клеток. Сходите ладьёй.' }),
    P('wQ:d4 wK:a1 bK:g8', { t: 'Как ходит ферзь', only: 'd4', task: 'piece', show: 'd4', demo: [['d4', 'a7']], say: 'Ферзь — самая сильная фигура. Он ходит и как ладья, и как слон: по прямым и по диагоналям на любое расстояние. Сходите ферзём.' }),
    P('wK:e4 bK:h8', { t: 'Как ходит король', only: 'e4', task: 'piece', show: 'e4', demo: [['e4', 'e5']], say: 'Король ходит на одну клетку в любую сторону. Он не может встать на клетку, которую бьёт соперник. Сходите королём.' }),
    P('wK:e1 wR:h1 wR:a1 bK:e8', { t: 'Рокировка', only: 'e1', task: 'castle', cr: 'K Q', show: 'e1', demo: [['e1', 'g1']], say: 'Рокировка — особый ход короля и ладьи. Король идёт на две клетки к ладье, а ладья перепрыгивает через него. Так можно, если ни король, ни эта ладья ещё не ходили, между ними пусто, и король не под шахом. Нажмите на короля и сделайте рокировку.', fail: 'Это обычный ход короля. Для рокировки передвиньте короля на две клетки к ладье.' }),
    P('wP:e5 bP:d5 wK:a1 bK:h8', { t: 'Взятие на проходе', only: 'e5', task: 'ep', ep: 'd6', demo: [['e5', 'd6']], say: 'Чёрная пешка только что прыгнула на две клетки и встала рядом с вашей. В этот момент её можно взять на проходе: ваша пешка идёт на клетку, которую чёрная перепрыгнула, и снимает её. Сделать это можно только сразу, в ответ.', fail: 'Нужно бить на проходе: пешкой по диагонали на клетку за чёрной пешкой.' }),
    P('wP:e7 wK:a1 bK:h8', { t: 'Превращение пешки', only: 'e7', task: 'promo', demo: [['e7', 'e8']], say: 'Пешка, дошедшая до последней горизонтали, превращается в любую фигуру, кроме короля. Чаще всего выбирают ферзя. Проведите пешку до конца.' }),
    P('wR:h1 wK:a1 bK:e8', { t: 'Шах', task: 'check', demo: [['h1', 'h8']], say: 'Шах — это нападение на короля. Тот, кому объявили шах, обязан сразу от него уйти, закрыться или съесть нападающую фигуру. Поставьте шах чёрному королю ладьёй.', fail: 'Это не шах. Поставьте ладью на одну линию с королём.' }),
    P('wR:a1 wK:g1 wP:f2 wP:g2 wP:h2 bK:g8 bP:f7 bP:g7 bP:h7', { t: 'Мат в один ход', task: 'mate', demo: [['a1', 'a8']], say: 'Мат — это шах, от которого нельзя спастись. Тогда партия окончена. Чёрный король заперт своими пешками. Поставьте мат в один ход.', fail: 'Это не мат: у короля ещё есть защита. Подумайте про последнюю горизонталь.' }),
    P('wR:a7 wR:b1 wK:g1 bK:h8', { t: 'Мат двумя ладьями', task: 'mate', demo: [['b1', 'b8']], say: 'Одна ладья уже не даёт королю выйти с крайней линии. Второй ладьёй поставьте мат.', fail: 'Это не мат. Ладья на седьмой горизонтали держит выход, нужен шах по восьмой.' }),
    P('bR:a8 bB:c8 bQ:d8 bK:e8 bB:f8 bR:h8 bP:a7 bP:b7 bP:c7 bP:d7 bP:f7 bP:g7 bP:h7 bN:c6 bN:f6 bP:e5 wQ:h5 wB:c4 wP:e4 wP:a2 wP:b2 wP:c2 wP:d2 wP:f2 wP:g2 wP:h2 wR:a1 wN:b1 wB:c1 wK:e1 wN:g1 wR:h1', { t: 'Детский мат', task: 'mate', cr: 'K Q k q', demo: [['h5', 'f7']], say: 'Слабое место в начале партии — пешка f7, её защищает только король. Ферзь и слон вместе нападают на неё. Поставьте мат.', fail: 'Это не мат. Посмотрите, что бьют одновременно ферзь и слон.' })
  ];
})();

if (typeof Ladya !== 'undefined') Ladya.register('chess', function (root, api) {
  const X = ChessCore, V = Ladya.voice, N = Ladya.net, CK = Ladya.Clock;
  const GLY = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  const NAME = { K: 'король', Q: 'ферзь', R: 'ладья', B: 'слон', N: 'конь', P: 'пешка' };
  const LV = { 1: { depth: 1, noise: 150, ms: 300 }, 2: { depth: 3, noise: 35, ms: 500 }, 3: { ms: 1000 }, 4: { ms: 2500 } };
  const TCKEY = 'ladya-tc-chess';
  const curTc = () => CK.parse(tcSel);
  let tcSel = Ladya.load(TCKEY) || 'none';
  const fresh = (lvl, side) => ({ clk: CK.make(curTc()), s: X.start(), hist: [], log: [], mv: [], last: null, lvl: lvl || Ladya.me.prefs().lvl, side: side || 'w', flip: false, over: null });
  const sq = n => 'abcdefgh'.indexOf(n[0]) + (8 - +n[1]) * 8;

  let mode = 'cpu';
  const saved = api.saved && api.saved.mv ? api.saved : null;
  if (saved && saved.clk) CK.resume(saved.clk);
  const games = { cpu: saved || fresh(), local: fresh() };
  let G = games.cpu;
  let sel = -1, busy = false, hint = null, promo = null, job = 0, pre = null, psel = -1;
  let M = null, lob = null, trainer = null;

  root.classList.remove('stage');
  root.innerHTML = `
  <div class="modes" role="tablist">
    <button data-m="cpu">С компьютером</button><button data-m="online">С другом онлайн</button><button data-m="local">Вдвоём за экраном</button><button data-m="train">Тренер</button>
  </div>
  <div class="stage" id="cplay">
    <div class="bwrap"><div class="players" id="cpl"></div><div class="clk" id="ckt" hidden></div><div class="board" id="cb" aria-label="Шахматная доска"></div><div class="clk" id="ckb" hidden></div><div class="promo" id="cpromo" hidden></div></div>
    <div class="panel">
      <div class="status" id="cs"></div>
      <div class="caps" id="ccap"></div>
      <div id="cfg-cpu" class="cfg">
        <label>Соперник<select id="clvl"><option value="1">Новичок</option><option value="2">Любитель</option><option value="3">Опытный</option><option value="4">Мастер</option></select></label>
        <label>Цвет<select id="cside"><option value="w">Играть белыми</option><option value="b">Играть чёрными</option></select></label>
      </div>
      <label id="ctcw">Время на партию<select id="ctc"></select></label>
      <div id="clobby" class="lobby"></div>
      <div class="row" id="crow1"><button class="btn" id="cnew">Новая партия</button><button class="btn ghost" id="cundo">Отменить ход</button></div>
      <div class="row"><button class="btn ghost" id="chint">Подсказка</button><button class="btn ghost" id="cflip">Перевернуть</button></div>
      <button class="btn ghost" id="cresign">Сдаться</button>
      <div id="mlist" class="mlist"></div>
    </div>
  </div>
  <div class="stage" id="ctrain" hidden></div>`;
  const $ = id => root.querySelector('#' + id);
  const cb = $('cb');
  $('clvl').value = G.lvl; $('cside').value = G.side;
  $('ctc').innerHTML = CK.optionsHtml(saved && saved.clk ? (tcSel) : tcSel);

  // ---------- фоновый расчёт ----------
  let worker = null;
  const pending = new Map();
  const local = (id, s, o) => setTimeout(() => { const r = X.think(s, o); const f = pending.get(id); pending.delete(id); if (f) f(r); }, 30);
  try {
    worker = new Worker('js/chess-ai.js');
    worker.onmessage = e => { const f = pending.get(e.data.id); pending.delete(e.data.id); if (f) f(e.data.r); };
    worker.onerror = () => { worker = null; for (const [id, f] of pending) { pending.delete(id); f(X.think(G.s, { ms: 800, history: G.hist.map(x => x.h) })); } };
  } catch (e) { worker = null; }
  const think = (s, opts) => new Promise(res => {
    const id = ++job;
    const o = Object.assign({}, opts, { history: G.hist.map(x => x.h) });
    pending.set(id, res);
    if (worker) worker.postMessage({ id, s, opts: o }); else local(id, s, o);
  });

  // ---------- конец партии ----------
  const repCount = () => { let n = 1; for (const h of G.hist) if (h.h === G.s.h) n++; return n; };
  // ---------- экран результата ----------
  let lastKey = null, stopReview = null;
  const maybeShow = () => {
    const key = mode === 'online' && M ? 'o' + M.id : null;
    if (key) { if (lastKey === key) return; lastKey = key; } else { if (G.shown) return; G.shown = 1; }
    const g0 = G;
    setTimeout(() => { if (G === g0 || key) showResult(); }, 700);
  };
  const showResult = () => {
    if (!G.over || root.closest('[hidden]')) return;
    const t = G.over, me = mySide();
    let kind = 'info', title = 'Партия окончена';
    if (/^Ничья/.test(t)) { kind = 'draw'; title = 'Ничья'; }
    else if (/^(Победа|Вы победили)/.test(t)) { kind = 'win'; title = 'Победа!'; }
    else if (/^(Поражение|Вы сдались)/.test(t)) { kind = 'lose'; title = 'Поражение'; }
    else if (/^Белые победили/.test(t)) { kind = 'win'; title = 'Белые победили!'; }
    else if (/^Чёрные победили/.test(t)) { kind = 'win'; title = 'Чёрные победили!'; }
    let sub = t.replace(/^(Победа[!:]?\s*|Поражение[.:]?\s*|Ничья:\s*|Белые победили:\s*|Чёрные победили:\s*)/, '');
    sub = sub.charAt(0).toUpperCase() + sub.slice(1);
    const log = G.log, caps = { w: 0, b: 0 }, chk = { w: 0, b: 0 };
    log.forEach((x, i) => { const c = i % 2 ? 'b' : 'w'; if (x.includes(':')) caps[c]++; if (/[+#]$/.test(x)) chk[c]++; });
    const stats = [['Ходов в партии', Math.ceil(log.length / 2)], ['Взятий', caps.w + caps.b], ['Шахов', chk.w + chk.b]];
    const states = G.hist.concat([G.s]), moves = G.mv.slice(), san = log.slice(), cols = me ? ['Вы', 'Соперник'] : ['Белые', 'Чёрные'];
    if (stopReview) { stopReview(); stopReview = null; }
    Ladya.result.show({
      kind, title, sub, stats,
      buttons: [{ label: 'Новая партия', primary: true, fn: () => { if (mode === 'online') { setMode('online'); } else restart(); } }],
      extra: el => { stopReview = Ladya.chessReview(el, { X, states, moves, san, cols, mine: me }); }
    });
  };
  const colorName = c => c === 'w' ? 'белые' : 'чёрные';
  const endState = () => {
    const s = G.s, lm = X.legal(s);
    if (!lm.length) return X.inCheck(s) ? { win: X.OPP[s.turn], why: 'мат' } : { win: null, why: 'пат' };
    if (s.hm >= 100) return { win: null, why: '50 ходов без взятий и ходов пешками' };
    if (repCount() >= 3) return { win: null, why: 'позиция повторилась трижды' };
    if (X.insufficient(s.b)) return { win: null, why: 'недостаточно материала для мата' };
    return null;
  };
  const mySide = () => mode === 'cpu' ? G.side : mode === 'online' ? (M && M.color) : null;
  const overText = e => {
    if (!e.win) return 'Ничья: ' + e.why;
    const me = mySide();
    if (me) return (e.win === me ? 'Победа! ' : 'Поражение. ') + (e.why === 'мат' ? 'Мат' : e.why);
    return (e.win === 'w' ? 'Белые победили: ' : 'Чёрные победили: ') + e.why;
  };
  const checkOver = () => {
    const e = endState();
    if (!e) return;
    G.over = overText(e);
    if (mode === 'cpu' && !G.rec) { G.rec = 1; N.record('chess', 'cpu', !e.win ? 'd' : e.win === G.side ? 'w' : 'l'); }
    if (mode === 'local' && !G.rec) { G.rec = 1; N.record('chess', 'local', 'd'); }
    if (mode === 'online' && M && M.color && M.status !== 'over') lob.push({ status: 'over', result: { win: e.win ? (e.win === 'w' ? M.a : M.b) : null, why: e.why } });
  };

  const captured = () => {
    const cnt = { w: { P: 8, N: 2, B: 2, R: 2, Q: 1 }, b: { P: 8, N: 2, B: 2, R: 2, Q: 1 } };
    for (const p of G.s.b) if (p && p[1] !== 'K' && cnt[p[0]][p[1]] !== undefined) cnt[p[0]][p[1]]--;
    const line = col => 'QRBNP'.split('').map(k => GLY[k].repeat(Math.max(0, cnt[col][k]))).join('');
    let adv = 0; for (const p of G.s.b) if (p) adv += (p[0] === 'w' ? 1 : -1) * X.VAL[p[1]];
    const a = Math.round(adv / 100);
    return `<div><span class="pb">${line('b')}</span>${a > 0 ? ` <b>+${a}</b>` : ''}</div><div><span class="pw">${line('w')}</span>${a < 0 ? ` <b>+${-a}</b>` : ''}</div>`;
  };
  const canMove = () => {
    if (busy || promo || G.over) return false;
    if (mode === 'cpu') return G.s.turn === G.side;
    if (mode === 'local') return true;
    if (mode === 'online') return !!M && M.status === 'active' && G.s.turn === M.color;
    return false;
  };

  // премув: ход, заданный заранее, пока думает соперник
  const canPre = () => {
    if (promo || G.over) return false;
    if (mode === 'cpu') return G.s.turn !== G.side;
    if (mode === 'online') return !!M && !!M.color && M.status === 'active' && G.s.turn !== M.color;
    return false;
  };
  const hypo = () => X.legal(Object.assign({}, G.s, { turn: mySide() }));
  const runPre = () => {
    if (!pre) { psel = -1; return; }
    const p0 = pre; pre = null; psel = -1;
    if (G.over || !canMove()) { return; }
    const ms = X.legal(G.s).filter(x => x.f === p0.f && x.t === p0.t);
    if (!ms.length) { draw(); return; }
    const m = ms.find(x => x.pr === 'Q') || ms[0], g0 = G, s0 = G.s;
    setTimeout(() => { if (G !== g0 || G.s !== s0 || !canMove()) return; play(m); after(); }, 160);
  };
  const preClick = i => {
    const p = G.s.b[i], mine = mySide();
    if (psel >= 0 && psel !== i) {
      const ms = hypo().filter(x => x.f === psel && x.t === i);
      if (ms.length) { pre = { f: psel, t: i }; psel = -1; draw(); return; }
    }
    if (pre && pre.f === i) { pre = null; psel = -1; draw(); return; }
    if (p && p[0] === mine && i !== psel) { psel = i; pre = null; } else { psel = -1; pre = null; }
    draw();
  };
  const draw = () => {
    const s = G.s, lm = sel >= 0 ? X.legal(s).filter(m => m.f === sel) : [], tg = new Set(lm.map(m => m.t));
    const kc = X.inCheck(s) ? X.kingSq(s.b, s.turn) : -1;
    if (G.over) { pre = null; psel = -1; }
    const pt = psel >= 0 && canPre() ? new Set(hypo().filter(m => m.f === psel).map(m => m.t)) : new Set();
    const base = mySide() || 'w';
    const flip = (base === 'b') !== G.flip;
    let html = '';
    for (let k = 0; k < 64; k++) {
      const i = flip ? 63 - k : k, p = s.b[i], r = i >> 3, c = i & 7;
      const cls = ['sq', (r + c) % 2 ? 'd' : 'l'];
      if (G.last && (G.last.f === i || G.last.t === i)) cls.push('last');
      if (hint && (hint.f === i || hint.t === i)) cls.push('hint');
      if (i === sel) cls.push('sel');
      if (pre && (pre.f === i || pre.t === i)) cls.push('pre');
      if (i === psel) cls.push('psel');
      if (pt.has(i)) cls.push('pdot');
      if (i === kc) cls.push('chk');
      if (tg.has(i)) cls.push(p ? 'cap' : 'dot');
      const kr = k >> 3, kcol = k & 7;
      html += `<button class="${cls.join(' ')}" data-i="${i}" aria-label="${X.sqName(i)}${p ? ' ' + p : ''}">${p ? `<span class="${p[0] === 'w' ? 'pw' : 'pb'}">${GLY[p[1]]}\uFE0E</span>` : ''}${kcol === 7 ? `<span class="coord f">${8 - r}</span>` : ''}${kr === 7 ? `<span class="coord r">${'abcdefgh'[c]}</span>` : ''}</button>`;
    }
    cb.innerHTML = html;
    let st;
    if (G.over) { st = G.over; maybeShow(); }
    else if (pre) { const T = (Ladya.i18n && Ladya.i18n.tr) || (x => x); st = T('Премув') + ': ' + X.sqName(pre.f) + '–' + X.sqName(pre.t) + '. ' + T('Он сыграется сам, когда придёт ваша очередь. Нажмите на него, чтобы отменить.'); }
    else if (busy) st = 'Компьютер думает…';
    else if (mode === 'cpu') st = s.turn === G.side ? (kc >= 0 ? 'Шах! Ваш ход' : 'Ваш ход') : 'Ход компьютера';
    else if (mode === 'local') st = (kc >= 0 ? 'Шах! ' : '') + 'Ходят ' + colorName(s.turn);
    else if (!M) st = 'Создайте партию или выберите соперника';
    else if (M.status === 'open') st = 'Ждём соперника…';
    else if (!M.color) st = 'Вы смотрите партию';
    else st = s.turn === M.color ? (kc >= 0 ? 'Шах! Ваш ход' : 'Ваш ход') : 'Ход соперника';
    $('cs').textContent = st;
    $('ccap').innerHTML = captured();
    $('mlist').innerHTML = G.log.reduce((a, m, i) => a + (i % 2 ? '' : `<span>${1 + i / 2}.</span>`) + `<span>${Ladya.latinSan(m)}</span>`, '');
    $('mlist').scrollTop = 1e5;
    const on = mode === 'online';
    $('cfg-cpu').hidden = mode !== 'cpu';
    $('clobby').hidden = !on;
    $('crow1').hidden = on;
    $('chint').hidden = on;
    $('cresign').hidden = mode === 'local';
    $('cpl').hidden = !on || !M;
    if (on && M) {
      const nm = M.names || {}, e = N.esc;
      const wn = M.a === M.me ? 'Вы' : e(nm[M.a] || 'Игрок'), bn = M.b ? (M.b === M.me ? 'Вы' : e(nm[M.b] || 'Игрок')) : 'ждём…';
      $('cpl').innerHTML = `<span class="pl${s.turn === 'w' ? ' on' : ''}"><i class="dotw"></i>Белые: ${wn}</span><span class="pl${s.turn === 'b' ? ' on' : ''}"><i class="dotb"></i>Чёрные: ${bn}</span>`;
    }
    $('ctcw').hidden = on && !!M;
    $('cundo').hidden = !!G.clk; $('chint').hidden = on || !!G.clk;
    renderClocks();
    if (mode === 'cpu') api.save(games.cpu);
  };

  // ---------- часы ----------
  const bottomSide = () => ((mySide() || 'w') === 'b') !== G.flip ? 'b' : 'w';
  const who = side => {
    if (mode === 'cpu') return side === G.side ? 'Вы' : 'Компьютер';
    if (mode === 'online' && M) { const id = side === 'w' ? M.a : M.b; return id === M.me ? 'Вы' : N.esc((M.names || {})[id] || 'Игрок'); }
    return side === 'w' ? 'Белые' : 'Чёрные';
  };
  function renderClocks() {
    const c = mode === 'train' || (mode === 'online' && !M) ? null : G.clk;
    const bs = bottomSide(), ts = bs === 'w' ? 'b' : 'w';
    CK.paint($('ckt'), c, ts, who(ts)); CK.paint($('ckb'), c, bs, who(bs));
  }
  const flagLoss = side => {
    if (G.over || !G.clk) return;
    const other = X.OPP[side];
    const bare = G.s.b.every(p => !p || p[0] !== other || p[1] === 'K');
    const e = bare ? { win: null, why: 'время вышло, но у соперника недостаточно материала' } : { win: other, why: 'время' };
    if (mode === 'online') {
      if (!M || !M.color || M.status !== 'active') return;
      if (side !== M.color && Date.now() - flagAt < 3000) return;
      lob.push({ status: 'over', result: { win: e.win ? (e.win === 'w' ? M.a : M.b) : null, why: e.why }, clock: { w: G.clk.w, b: G.clk.b, at: Date.now() } });
      return;
    }
    job++; busy = false; pre = null; psel = -1;
    G.over = (!e.win ? 'Ничья: ' : mySide() ? (e.win === mySide() ? 'Победа: ' : 'Поражение: ') : (e.win === 'w' ? 'Белые победили: ' : 'Чёрные победили: ')) + e.why;
    if (mode === 'cpu' && !G.rec) { G.rec = 1; N.record('chess', 'cpu', !e.win ? 'd' : e.win === G.side ? 'w' : 'l'); }
    draw();
  };
  let flagAt = 0;
  setInterval(() => {
    if (root.closest('[hidden]') || $('cplay').hidden || G.over) return;
    if (G.clk) {
      renderClocks();
      const f = CK.flagged(G.clk);
      if (f) { if (!flagAt) flagAt = Date.now(); flagLoss(f); } else flagAt = 0;
    }
  }, 100);

  const play = m => {
    if (G.clk) CK.press(G.clk, G.s.turn);
    const san0 = X.san(G.s, m); G.log.push(san0);
    Ladya.comment.chess(G.s, m, san0);
    G.mv.push({ f: m.f, t: m.t, pr: m.pr || null });
    G.hist.push(G.s);
    G.s = X.make(G.s, m);
    G.last = { f: m.f, t: m.t };
    hint = null;
    checkOver();
  };

  const ai = async () => {
    if (mode !== 'cpu' || G.over || G.s.turn === G.side) { draw(); return; }
    busy = true; draw();
    const my = job + 1, base = G.s, g0 = G;
    const t0 = Date.now();
    const o = Object.assign({}, LV[G.lvl]);
    if (G.clk && CK.running(G.clk)) { const rem = CK.left(G.clk, G.s.turn); o.ms = Math.max(60, Math.min(o.ms || 1000, rem / 28 + G.clk.inc * 0.6)); } else if (G.clk) o.ms = Math.min(o.ms || 1000, 400);
    const r = await think(base, o);
    setTimeout(() => {
      if (G !== g0 || G.s !== base || my !== job) return;
      busy = false;
      if (r && r.move) play(r.move);
      draw(); runPre();
    }, G.clk ? 0 : Math.max(0, 350 - (Date.now() - t0)));
  };

  const after = () => { draw(); if (mode === 'cpu') ai(); else if (mode === 'online' && M) lob.push({ moves: G.mv.slice(), clock: G.clk ? { w: G.clk.w, b: G.clk.b, at: Date.now() } : null }); };

  const showPromo = opts => {
    const col = G.s.turn;
    $('cpromo').innerHTML = `<p>Во что превратить пешку?</p><div>${opts.map(m => `<button data-p="${m.pr}" aria-label="${NAME[m.pr]}"><span class="${col === 'w' ? 'pw' : 'pb'}">${GLY[m.pr]}\uFE0E</span></button>`).join('')}</div>`;
    $('cpromo').hidden = false;
    promo = opts;
  };
  $('cpromo').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !promo) return;
    const m = promo.find(x => x.pr === b.dataset.p);
    promo = null; $('cpromo').hidden = true;
    play(m); after();
  });

  cb.addEventListener('contextmenu', e => { if (pre || psel >= 0) { e.preventDefault(); pre = null; psel = -1; draw(); } });
  cb.addEventListener('click', e => {
    const b = e.target.closest('.sq'); if (!b) return;
    if (!canMove()) { if (canPre()) preClick(+b.dataset.i); return; }
    const i = +b.dataset.i;
    const ms = sel >= 0 ? X.legal(G.s).filter(x => x.f === sel && x.t === i) : [];
    if (ms.length) {
      sel = -1;
      if (ms.length > 1) { draw(); showPromo(ms); return; }
      play(ms[0]); after(); return;
    }
    const p = G.s.b[i];
    sel = p && p[0] === G.s.turn && i !== sel ? i : -1;
    draw();
  });

  const restart = () => {
    tcSel = $('ctc').value; Ladya.store(TCKEY, tcSel);
    job++; busy = false; pre = null; psel = -1; promo = null; $('cpromo').hidden = true; sel = -1; hint = null;
    if (mode === 'cpu') { G = games.cpu = fresh($('clvl').value, $('cside').value); draw(); ai(); }
    else if (mode === 'local') { G = games.local = fresh(); draw(); }
  };
  $('cnew').onclick = restart;
  if (Ladya.i18n) Ladya.i18n.onChange(() => { try { draw(); } catch (e) { } });
  $('cside').onchange = restart;
  $('ctc').onchange = () => { tcSel = $('ctc').value; Ladya.store(TCKEY, tcSel); if (mode === 'online') { draw(); return; } restart(); };
  $('clvl').onchange = e => { G.lvl = e.target.value; draw(); };
  $('cflip').onclick = () => { G.flip = !G.flip; draw(); };
  const sure = (btn, fn) => async () => {
    if (Ladya.me.prefs().confirmResign && !(await Ladya.result.resign())) return;
    fn();
  };
  $('cresign').onclick = sure($('cresign'), () => {
    if (G.over) return;
    if (mode === 'cpu') { job++; busy = false; pre = null; psel = -1; G.over = 'Вы сдались. Победил компьютер'; if (!G.rec) { G.rec = 1; N.record('chess', 'cpu', 'l'); } draw(); }
    else if (mode === 'online' && M && M.color && M.status === 'active') lob.push({ status: 'over', result: { win: M.color === 'w' ? M.b : M.a, why: 'resign' } });
  });
  $('cundo').onclick = () => {
    if (!G.hist.length || G.clk) return;
    job++; busy = false; pre = null; psel = -1; promo = null; $('cpromo').hidden = true;
    G.over = null; G.rec = 0; G.shown = 0; G.last = null; sel = -1; hint = null;
    if (mode === 'local') { G.s = G.hist.pop(); G.log.pop(); G.mv.pop(); draw(); return; }
    do { G.s = G.hist.pop(); G.log.pop(); G.mv.pop(); } while (G.hist.length && G.s.turn !== G.side);
    draw(); if (G.s.turn !== G.side) ai();
  };
  $('chint').onclick = async () => {
    if (!canMove() || G.clk) return;
    $('cs').textContent = 'Ищу хороший ход…';
    const base = G.s;
    const r = await think(base, { ms: 800 });
    if (G.s !== base || !r || !r.move) { draw(); return; }
    hint = { f: r.move.f, t: r.move.t };
    draw();
    const p = base.b[r.move.f][1], cap = base.b[r.move.t];
    const txt = r.move.cs ? 'Советую сделать рокировку.' : `Советую: ${NAME[p]} с ${X.sqName(r.move.f)} ${cap ? 'бьёт на' : 'на'} ${X.sqName(r.move.t)}.`;
    $('cs').textContent = 'Подсказка: ' + X.san(base, r.move);
    V.say(txt);
  };

  // ---------- онлайн ----------
  const replay = (moves, m0, keep) => {
    const g = fresh(); g.clk = m0 && m0.tc ? CK.make(m0.tc) : null; g.side = M && M.color ? M.color : 'w';
    const prev = games.online;
    G = g;
    for (const mv of moves || []) {
      const m = X.legal(G.s).find(x => x.f === mv.f && x.t === mv.t && (x.pr || null) === (mv.pr || null));
      if (!m) break;
      G.log.push(X.san(G.s, m)); G.mv.push({ f: m.f, t: m.t, pr: m.pr || null }); G.hist.push(G.s); G.s = X.make(G.s, m); G.last = { f: m.f, t: m.t };
    }
    G.flip = prev ? prev.flip : false;
    if (G.clk) {
      const n = G.mv.length;
      if (keep && prev && prev.clk && prev.mv.length === n) G.clk = prev.clk;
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
    const color = m.a === info.me ? 'w' : m.b === info.me ? 'b' : null;
    if (m.status === 'over' && !(M && M.id === m.id)) lastKey = 'o' + m.id;
    const had = !!games.online, before = games.online && games.online.mv.length;
    M = Object.assign({}, m, { me: info.me, names: info.names, color });
    if (mode !== 'online') return;
    games.online = replay(m.moves, m, true);
    G = games.online; sel = -1;
    if (had && G.mv.length > before) { const pv = G.hist[G.hist.length - 1], lm = G.mv[G.mv.length - 1]; if (pv && pv.turn !== color) { const mm = X.legal(pv).find(x => x.f === lm.f && x.t === lm.t && (x.pr || null) === (lm.pr || null)); if (mm) Ladya.comment.chess(pv, mm, G.log[G.log.length - 1]); } }
    if (m.status === 'over' && m.result) {
      const r = m.result;
      const why = r.why === 'resign' ? (color ? (r.win === info.me ? 'соперник сдался' : 'вы сдались') : 'сдача') : r.why === 'мат' ? 'мат' : r.why === 'время' ? 'время вышло' : r.why;
      G.over = !r.win ? 'Ничья: ' + why : (color ? (r.win === info.me ? 'Победа: ' : 'Поражение: ') : (r.win === m.a ? 'Белые победили: ' : 'Чёрные победили: ')) + why;
      if (color) N.record('chess', 'online', !r.win ? 'd' : r.win === info.me ? 'w' : 'l', m.id, { mate: r.win === info.me && r.why === 'мат' });
    } else checkOver();
    draw();
    if (color && m.status === 'active' && !G.over && G.s.turn === color && G.mv.length > before) { V.say('Ваш ход'); runPre(); }
  };

  // ---------- режимы ----------
  const setMode = md => {
    mode = md;
    root.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === md));
    $('cplay').hidden = md === 'train'; $('ctrain').hidden = md !== 'train';
    if (trainer && md !== 'train') trainer.stop();
    job++; busy = false; pre = null; psel = -1; sel = -1; hint = null; promo = null; $('cpromo').hidden = true;
    if (md === 'train') {
      if (!trainer) trainer = Ladya.trainer($('ctrain'), adapter, ChessLessons, 'ladya-chess-lessons');
      return;
    }
    if (md === 'online') {
      if (!lob) lob = N.lobby($('clobby'), 'chess', { onMatch, extra: () => { const tc = curTc(); return tc ? { tc } : {}; } });
      G = games.online || (games.online = fresh());
      if (M) onMatch(M, { me: M.me, names: M.names });
    } else G = games[md];
    draw();
    if (md === 'cpu') ai();
  };
  root.querySelector('.modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); });

  // ---------- тренер ----------
  const adapter = {
    parse(l) {
      const b = Array(64).fill(null);
      for (const t of l.pos.split(' ')) { const [p, s] = t.split(':'); b[sq(s)] = p; }
      const cr = { wK: 0, wQ: 0, bK: 0, bQ: 0 };
      (l.cr || '').split(' ').forEach(k => { if (k === 'K') cr.wK = 1; if (k === 'Q') cr.wQ = 1; if (k === 'k') cr.bK = 1; if (k === 'q') cr.bQ = 1; });
      const s = { b, turn: 'w', cr, ep: l.ep ? sq(l.ep) : -1, hm: 0, fm: 1, only: l.only ? sq(l.only) : -1 };
      s.h = X.hashOf(s);
      return s;
    },
    moves: s => s.turn !== 'w' ? [] : X.legal(s).filter(m => s.only < 0 || m.f === s.only).map(m => ({ f: m.f, t: m.t, raw: m })),
    apply: (s, m) => { const n = X.make(s, m); n.only = s.only; return n; },
    occupied: (s, i) => !!s.b[i],
    cell: (s, i) => s.b[i] ? `<span class="${s.b[i][0] === 'w' ? 'pw' : 'pb'}">${GLY[s.b[i][1]]}\uFE0E</span>` : '',
    sqName: X.sqName,
    idx: sq,
    tag: m => m.pr || '',
    pick: opts => opts.find(o => o.raw.pr === 'Q') || opts[0],
    check(l, s, m, n) {
      if (l.task === 'capture') return s.b[m.t] ? true : l.fail;
      if (l.task === 'castle') return m.cs ? true : l.fail;
      if (l.task === 'ep') return m.epc ? true : l.fail;
      if (l.task === 'promo') return m.pr ? true : l.fail;
      if (l.task === 'check') return X.inCheck(n) ? true : l.fail;
      if (l.task === 'mate') return X.inCheck(n) && !X.legal(n).length ? true : l.fail;
      return true;
    }
  };

  setMode('cpu');
  return { show() { if (N.inviteFor && N.inviteFor('chess') && mode !== 'online') setMode('online'); }, hide() { if (trainer) trainer.stop(); } };
});
if (typeof module !== 'undefined') module.exports = ChessLessons;
