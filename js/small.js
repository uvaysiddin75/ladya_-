/* Крестики-нолики и «Найди пару» */
Ladya.register('ttt', function (root, api) {
  const C = Ladya.C;
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const X = `<svg viewBox="0 0 40 40"><path d="M9 9l22 22M31 9 9 31" stroke="${C.coral}" stroke-width="7" stroke-linecap="round"/></svg>`;
  const O = `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" stroke-width="7"/></svg>`;
  const winOf = b => { for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return l; return null; };
  // минимакс: быстрее побеждать, дольше проигрывать
  const mm = (b, p, me, d) => {
    const w = winOf(b); if (w) return b[w[0]] === me ? 10 - d : d - 10;
    if (b.every(Boolean)) return 0;
    let best = p === me ? -99 : 99;
    for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = p; const v = mm(b, p === 'X' ? 'O' : 'X', me, d + 1); b[i] = null; best = p === me ? Math.max(best, v) : Math.min(best, v); }
    return best;
  };
  let b, turn, mode = 'cpu', lvl = 'hard', sc = { X: 0, O: 0, D: 0 }, over, first = 'X';
  root.innerHTML = `<div class="ttt" id="tb"></div><div class="panel"><div class="status" id="ts"></div>
    <label>Режим<select id="tm"><option value="cpu">Против компьютера</option><option value="duo">Вдвоём на одном экране</option></select></label>
    <label id="tlw">Сложность<select id="tl"><option value="easy">Лёгкая</option><option value="mid">Средняя</option><option value="hard" selected>Непобедимая</option></select></label>
    <div class="score"><div><b id="sx">0</b><span>Крестики</span></div><div><b id="sd">0</b><span>Ничьи</span></div><div><b id="so">0</b><span>Нолики</span></div></div>
    <button class="btn" id="tn">Новый раунд</button><p class="note">Раунды начинают по очереди. Против компьютера вы играете крестиками.</p></div>`;
  const $ = id => root.querySelector('#' + id);
  const draw = () => {
    const w = winOf(b);
    $('tb').innerHTML = b.map((v, i) => `<button data-i="${i}" class="${w && w.includes(i) ? 'win' : ''}" aria-label="Клетка ${i + 1}${v ? ', ' + (v === 'X' ? 'крестик' : 'нолик') : ''}">${v === 'X' ? X : v === 'O' ? O : ''}</button>`).join('');
    $('ts').textContent = w ? (mode === 'cpu' ? (b[w[0]] === 'X' ? 'Вы победили!' : 'Победил компьютер') : (b[w[0]] === 'X' ? 'Крестики победили' : 'Нолики победили')) : b.every(Boolean) ? 'Ничья' : (mode === 'cpu' && turn === 'O' ? 'Компьютер ходит…' : `Ходят ${turn === 'X' ? 'крестики' : 'нолики'}`);
    $('sx').textContent = sc.X; $('so').textContent = sc.O; $('sd').textContent = sc.D;
    $('tlw').hidden = mode !== 'cpu';
  };
  const check = () => {
    const w = winOf(b); if (w) { sc[b[w[0]]]++; over = true; } else if (b.every(Boolean)) { sc.D++; over = true; }
    if (over && mode === 'cpu') Ladya.net.record('ttt', 'cpu', w ? (b[w[0]] === 'X' ? 'w' : 'l') : 'd');
    if (over) {
      const xw = w && b[w[0]] === 'X';
      const kind = !w ? 'draw' : mode === 'cpu' ? (xw ? 'win' : 'lose') : 'win';
      const title = !w ? 'Ничья' : mode === 'cpu' ? (xw ? 'Вы победили!' : 'Победил компьютер') : (xw ? 'Крестики победили!' : 'Нолики победили!');
      setTimeout(() => Ladya.result.show({ kind, title, sub: '', stats: [['Крестики', sc.X], ['Ничьи', sc.D], ['Нолики', sc.O]], buttons: [{ label: 'Новый раунд', primary: true, fn: round }] }), 650);
    }
  };
  const cpu = () => {
    const free = b.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    const rand = { easy: .6, mid: .25, hard: 0 }[lvl];
    let pick;
    if (Math.random() < rand) pick = free[Math.floor(Math.random() * free.length)];
    else { let bv = -99, opts = []; for (const i of free) { b[i] = 'O'; const v = mm(b, 'X', 'O', 0); b[i] = null; if (v > bv) { bv = v; opts = [i]; } else if (v === bv) opts.push(i); } pick = opts[Math.floor(Math.random() * opts.length)]; }
    b[pick] = 'O'; turn = 'X'; check(); draw();
  };
  const put = i => { if (over || b[i]) return; b[i] = turn; turn = turn === 'X' ? 'O' : 'X'; check(); draw(); if (!over && mode === 'cpu' && turn === 'O') setTimeout(cpu, 380); };
  const round = () => { b = Array(9).fill(null); over = false; turn = first; first = first === 'X' ? 'O' : 'X'; draw(); if (mode === 'cpu' && turn === 'O') setTimeout(cpu, 380); };
  $('tb').addEventListener('click', e => { const x = e.target.closest('button'); if (!x || (mode === 'cpu' && turn === 'O')) return; put(+x.dataset.i); });
  $('tn').onclick = round;
  $('tm').onchange = e => { mode = e.target.value; sc = { X: 0, O: 0, D: 0 }; first = 'X'; round(); };
  $('tl').onchange = e => { lvl = e.target.value; };
  round();
  return {};
});

Ladya.register('memory', function (root, api) {
  const C = Ladya.C;
  const SYM = [
    `<circle cx="20" cy="20" r="15" fill="${C.coral}"/>`,
    `<rect x="6" y="6" width="28" height="28" rx="5" fill="${C.lemon}"/>`,
    `<path d="M20 4 37 34H3z" fill="${C.teal}"/>`,
    `<path d="M20 3 37 20 20 37 3 20z" fill="${C.sky}"/>`,
    `<path d="m20 3 5 11 12 1.5-9 8.5 2.5 12L20 30l-10.5 6 2.5-12-9-8.5L15 14z" fill="${C.pink}"/>`,
    `<circle cx="20" cy="20" r="12" fill="none" stroke="${C.coral}" stroke-width="7"/>`,
    `<path d="M15 4h10v11h11v10H25v11H15V25H4V15h11z" fill="#8b6cf0"/>`,
    `<path d="M20 3 35 11.5v17L20 37 5 28.5v-17z" fill="#f08a3c"/>`,
    `<path d="M4 30 14 10l8 12 5-7 9 15z" fill="#2f86c8"/>`,
    `<path d="M20 34C6 24 4 16 8 10c4-5 10-3 12 2 2-5 8-7 12-2 4 6 2 14-12 24z" fill="#e0115f"/>`,
    `<path d="M20 4a16 16 0 1 0 12 26A13 13 0 1 1 20 4z" fill="#ffb02e"/>`,
    `<rect x="5" y="14" width="30" height="12" rx="6" fill="${C.teal}"/><rect x="14" y="5" width="12" height="30" rx="6" fill="${C.lemon}" opacity=".85"/>`,
    `<path d="M6 34V14l14-9 14 9v20z" fill="#7a5c3e"/><rect x="16" y="22" width="8" height="12" fill="#ffe9c9"/>`,
    `<circle cx="13" cy="13" r="8" fill="${C.sky}"/><circle cx="27" cy="27" r="8" fill="${C.coral}"/>`,
    `<path d="M8 8h24v24H8z" fill="none" stroke="#8b6cf0" stroke-width="6"/>`,
    `<path d="M20 4 24 16h12l-10 7 4 13-10-8-10 8 4-13L4 16h12z" fill="none" stroke="${C.teal}" stroke-width="4" stroke-linejoin="round"/>`,
    `<path d="M6 20h28M20 6v28" stroke="#f08a3c" stroke-width="8" stroke-linecap="round"/>`,
    `<ellipse cx="20" cy="20" rx="16" ry="9" fill="#2bb8a4"/><circle cx="20" cy="20" r="5" fill="#1a1238"/>`
  ];
  const SIZES = { s: [4, 4], m: [5, 4], l: [6, 6] };
  let deck, open, moves, found, t0, tm, lock, size = 's', cols;
  root.innerHTML = `<div class="mem" id="mb"></div><div class="panel"><div class="status" id="ms"></div>
    <div class="score"><div><b id="mm">0</b><span>Ходы</span></div><div><b id="mf">0</b><span>Пары</span></div><div><b id="mt">0:00</b><span>Время</span></div></div>
    <label>Поле<select id="msz"><option value="s">4 × 4</option><option value="m">5 × 4</option><option value="l">6 × 6</option></select></label>
    <p class="note" id="mr"></p><button class="btn" id="mn">Перемешать заново</button></div>`;
  const $ = id => root.querySelector('#' + id);
  const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const key = () => 'ladya-mem-best-' + size;
  const showRec = () => { const rec = api.load(key()); $('mr').textContent = rec ? `Рекорд на этом поле: ${rec.m} ходов за ${fmt(rec.s)}` : 'Рекорда на этом поле пока нет.'; };
  const pairs = () => deck.length / 2;
  const draw = () => {
    $('mb').style.gridTemplateColumns = `repeat(${cols},1fr)`;
    $('mb').innerHTML = deck.map((v, i) => {
      const st = found.has(v) ? 'done' : open.includes(i) ? 'open' : 'back';
      return `<button class="${st}" data-i="${i}" aria-label="Карточка ${i + 1}">${st === 'back' ? `<svg viewBox="0 0 40 40"><path d="M12 30h16v-3h-2l-1-8h2v-6h-3v3h-2v-3h-4v3h-2v-3h-3v6h2l-1 8h-2z" fill="#fff" opacity=".35"/></svg>` : `<svg viewBox="0 0 40 40">${SYM[v]}</svg>`}</button>`;
    }).join('');
    $('mm').textContent = moves; $('mf').textContent = found.size + '/' + pairs();
    $('ms').textContent = found.size === pairs() ? `Готово! ${moves} ходов` : 'Найдите все пары';
  };
  const reset = () => {
    const [c, r] = SIZES[size]; cols = c;
    const n = c * r / 2;
    const syms = [...Array(SYM.length).keys()].sort(() => Math.random() - .5).slice(0, n);
    deck = syms.concat(syms);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    open = []; moves = 0; found = new Set(); t0 = null; lock = false; clearInterval(tm); $('mt').textContent = '0:00'; showRec(); draw();
  };
  $('mb').addEventListener('click', e => {
    const x = e.target.closest('button'); if (!x || lock) return; const i = +x.dataset.i;
    if (open.includes(i) || found.has(deck[i])) return;
    if (!t0) { t0 = Date.now(); tm = setInterval(() => { $('mt').textContent = fmt(Math.floor((Date.now() - t0) / 1000)); }, 500); }
    open.push(i);
    if (open.length === 2) {
      moves++; const [a, b] = open;
      if (deck[a] === deck[b]) {
        found.add(deck[a]); open = [];
        if (found.size === pairs()) {
          clearInterval(tm); const s = Math.floor((Date.now() - t0) / 1000), rec = api.load(key());
          const isRec = !rec || moves < rec.m || (moves === rec.m && s < rec.s);
          if (isRec) api.store(key(), { m: moves, s });
          showRec();
          const mv = moves;
          setTimeout(() => Ladya.result.show({
            kind: 'win', title: isRec ? 'Новый рекорд!' : 'Все пары найдены!', sub: '',
            stats: [['Ходов', mv], ['Время', fmt(s)], ['Пар', pairs()]],
            buttons: [{ label: 'Играть снова', primary: true, fn: reset }]
          }), 700);
        }
      } else { lock = true; setTimeout(() => { open = []; lock = false; draw(); }, 750); }
    }
    draw();
  });
  $('mn').onclick = reset;
  $('msz').onchange = e => { size = e.target.value; reset(); };
  reset();
  return {};
});
