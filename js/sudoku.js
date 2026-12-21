/* Судоку: генератор с единственным решением и интерфейс */
var SudokuCore = (function () {
  const peers = [];
  for (let i = 0; i < 81; i++) {
    const r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3, s = new Set();
    for (let k = 0; k < 9; k++) { s.add(r * 9 + k); s.add(k * 9 + c); s.add((br + Math.floor(k / 3)) * 9 + bc + k % 3); }
    s.delete(i); peers.push([...s]);
  }
  const ok = (g, i, v) => peers[i].every(j => g[j] !== v);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function fill(g) {
    let best = -1, bc = 10, cand;
    for (let i = 0; i < 81; i++) if (!g[i]) {
      const cs = []; for (let v = 1; v <= 9; v++) if (ok(g, i, v)) cs.push(v);
      if (cs.length < bc) { bc = cs.length; best = i; cand = cs; if (!bc) return false; }
    }
    if (best < 0) return true;
    for (const v of shuffle(cand)) { g[best] = v; if (fill(g)) return true; }
    g[best] = 0; return false;
  }
  function count(g, lim) {
    let best = -1, bc = 10, cand;
    for (let i = 0; i < 81; i++) if (!g[i]) {
      const cs = []; for (let v = 1; v <= 9; v++) if (ok(g, i, v)) cs.push(v);
      if (cs.length < bc) { bc = cs.length; best = i; cand = cs; if (!bc) return 0; }
    }
    if (best < 0) return 1;
    let n = 0;
    for (const v of cand) { g[best] = v; n += count(g, lim - n); if (n >= lim) break; }
    g[best] = 0; return n;
  }
  function generate(clues) {
    const sol = Array(81).fill(0); fill(sol);
    const puz = sol.slice();
    let filled = 81;
    for (const i of shuffle([...Array(81).keys()])) {
      if (filled <= clues) break;
      const v = puz[i]; puz[i] = 0;
      if (count(puz.slice(), 2) !== 1) puz[i] = v; else filled--;
    }
    return { puz, sol };
  }
  return { generate, peers, count };
})();
if (typeof module !== 'undefined') module.exports = SudokuCore;

if (typeof Ladya !== 'undefined') Ladya.register('sudoku', function (root, api) {
  const X = SudokuCore;
  const LV = { easy: 40, mid: 32, hard: 26 };
  let G, sel = -1, notes = false, undo = [], tm, timeKey = 'ladya-sudoku-best';
  root.innerHTML = `
  <div class="sgrid" id="sg" aria-label="Поле судоку"></div>
  <div class="panel">
    <div class="status" id="ss"></div>
    <div class="score"><div><b id="st">0:00</b><span>Время</span></div><div><b id="se">0</b><span>Ошибки</span></div><div><b id="sh">3</b><span>Подсказки</span></div></div>
    <label>Сложность<select id="slvl"><option value="easy">Лёгкая</option><option value="mid" selected>Средняя</option><option value="hard">Сложная</option></select></label>
    <div class="pad" id="spad">${[1,2,3,4,5,6,7,8,9].map(n => `<button data-n="${n}">${n}<small></small></button>`).join('')}</div>
    <div class="row"><button class="btn ghost" id="snote" aria-pressed="false">Заметки</button><button class="btn ghost" id="sdel">Стереть</button></div>
    <div class="row"><button class="btn ghost" id="sundo">Отменить</button><button class="btn ghost" id="shint">Подсказка</button></div>
    <button class="btn" id="snew">Новая игра</button>
    <p class="note" id="sbest"></p>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const best = () => { const b = api.load(timeKey) || {}; const v = b[$('slvl').value]; $('sbest').textContent = v ? `Лучшее время на этой сложности: ${fmt(v)}` : 'Цифры 1–9 вводятся и с клавиатуры, стрелки двигают выбор.'; };

  const fresh = () => {
    const { puz, sol } = X.generate(LV[$('slvl').value]);
    G = { puz, sol, cur: puz.slice(), notes: Array.from({ length: 81 }, () => []), err: 0, hints: 3, t: 0, done: false };
    sel = puz.findIndex(v => !v); undo = [];
    best(); draw();
  };
  const draw = () => {
    const sv = sel >= 0 ? G.cur[sel] : 0;
    const pe = sel >= 0 ? new Set(X.peers[sel]) : new Set();
    $('sg').innerHTML = G.cur.map((v, i) => {
      const r = Math.floor(i / 9), c = i % 9, cls = ['cell'];
      if (G.puz[i]) cls.push('given');
      if (i === sel) cls.push('sel'); else if (pe.has(i)) cls.push('peer');
      if (v && sv && v === sv && i !== sel) cls.push('same');
      if (v && !G.puz[i] && v !== G.sol[i]) cls.push('bad');
      if (c % 3 === 2 && c < 8) cls.push('br'); if (r % 3 === 2 && r < 8) cls.push('bb');
      const inner = v ? v : `<span class="nt">${[1,2,3,4,5,6,7,8,9].map(n => `<i>${G.notes[i].includes(n) ? n : ''}</i>`).join('')}</span>`;
      return `<button class="${cls.join(' ')}" data-i="${i}" aria-label="ряд ${r + 1}, столбец ${c + 1}${v ? ', ' + v : ''}">${inner}</button>`;
    }).join('');
    const left = {}; for (let n = 1; n <= 9; n++) left[n] = 9;
    G.cur.forEach((v, i) => { if (v && v === G.sol[i]) left[v]--; });
    root.querySelectorAll('#spad button').forEach(b => { const n = +b.dataset.n; b.disabled = left[n] === 0; b.querySelector('small').textContent = left[n] || ''; });
    $('se').textContent = G.err; $('sh').textContent = G.hints; $('st').textContent = fmt(G.t);
    $('ss').textContent = G.done ? `Решено за ${fmt(G.t)}!` : notes ? 'Режим заметок' : 'Заполните пустые клетки';
  };
  const set = (n) => {
    if (G.done || sel < 0 || G.puz[sel]) return;
    undo.push({ i: sel, v: G.cur[sel], n: G.notes[sel].slice() });
    if (notes && n) {
      if (G.cur[sel]) return;
      const a = G.notes[sel]; const k = a.indexOf(n); k >= 0 ? a.splice(k, 1) : a.push(n);
    } else {
      G.cur[sel] = G.cur[sel] === n ? 0 : n;
      if (n && G.cur[sel] === n) {
        if (n !== G.sol[sel]) G.err++;
        else { G.notes[sel] = []; for (const j of X.peers[sel]) { const a = G.notes[j], k = a.indexOf(n); if (k >= 0) a.splice(k, 1); } }
      }
      if (!n) G.notes[sel] = [];
    }
    if (G.cur.every((v, i) => v === G.sol[i])) {
      G.done = true;
      Ladya.net.record('sudoku', 'solo', 'w');
      const b = api.load(timeKey) || {}, lv = $('slvl').value, rec = !b[lv] || G.t < b[lv];
      if (rec) { b[lv] = G.t; api.store(timeKey, b); }
      best();
      const g0 = G;
      setTimeout(() => Ladya.result.show({
        kind: 'win', title: 'Судоку решено!', sub: rec ? 'Новый рекорд на этой сложности!' : '',
        stats: [['Время', fmt(g0.t)], ['Ошибок', g0.err], ['Подсказок', 3 - g0.hints]],
        buttons: [{ label: 'Новая игра', primary: true, fn: fresh }]
      }), 600);
    }
    draw();
  };
  $('sg').addEventListener('click', e => { const b = e.target.closest('.cell'); if (!b) return; sel = +b.dataset.i; draw(); });
  $('spad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) set(+b.dataset.n); });
  $('sdel').onclick = () => set(0);
  $('snote').onclick = () => { notes = !notes; $('snote').setAttribute('aria-pressed', notes); draw(); };
  $('sundo').onclick = () => { const u = undo.pop(); if (!u || G.done) return; G.cur[u.i] = u.v; G.notes[u.i] = u.n; sel = u.i; draw(); };
  $('shint').onclick = () => {
    if (G.done || !G.hints) return;
    let i = sel >= 0 && !G.puz[sel] && G.cur[sel] !== G.sol[sel] ? sel : G.cur.findIndex((v, k) => v !== G.sol[k]);
    if (i < 0) return;
    G.hints--; sel = i; const keep = notes; notes = false; set(G.sol[i]); notes = keep; draw();
  };
  $('snew').onclick = fresh;
  $('slvl').onchange = fresh;
  const key = e => {
    if (!api.active() || e.target.closest('input,select,textarea')) return;
    if (/^[1-9]$/.test(e.key)) { set(+e.key); e.preventDefault(); }
    else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') set(0);
    else if (e.key.startsWith('Arrow') && sel >= 0) {
      const d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      const n = sel + d; if (n >= 0 && n < 81 && !(d === 1 && sel % 9 === 8) && !(d === -1 && sel % 9 === 0)) { sel = n; draw(); }
      e.preventDefault();
    } else if (e.key === 'n' || e.key === 'т') $('snote').onclick();
  };
  addEventListener('keydown', key);
  fresh();
  return {
    show() { clearInterval(tm); tm = setInterval(() => { if (!G.done) { G.t++; $('st').textContent = fmt(G.t); } }, 1000); },
    hide() { clearInterval(tm); }
  };
});
