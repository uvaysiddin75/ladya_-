/* Разбор шахматной партии: движок оценивает каждый ход и ставит ему оценку
   (блестящий, лучший, отличный, хороший, неточность, ошибка, грубая ошибка). */
Ladya.chessReview = function (el, o) {
  // o: { X: ChessCore, states: [позиции до каждого хода + итоговая], moves: [{f,t,pr}], san: [запись], cols: ['Вы','Соперник'] , mine: 'w'|'b'|null }
  const X = o.X, S = o.states, n = o.moves.length, esc = Ladya.result.esc;
  const CAT = [['brill', '✨', 'Блестящие ходы', 'br'], ['best', '⭐', 'Лучшие ходы', ''], ['exc', '👍', 'Отличные ходы', ''], ['good', '✓', 'Хорошие ходы', ''], ['inac', '?!', 'Неточности', 'ms'], ['mist', '?', 'Ошибки', 'ms'], ['blun', '??', 'Грубые ошибки', 'bl']];
  if (n < 2) { el.innerHTML = ''; return; }
  el.innerHTML = '<h3 style="margin:6px 0">Разбор партии</h3><p class="an-p">Анализирую партию…</p><div class="an-prog"><i></i></div>';
  let worker = null; const pend = new Map();
  try { worker = new Worker('js/chess-ai.js'); worker.onmessage = e => { const f = pend.get(e.data.id); pend.delete(e.data.id); if (f) f(e.data.r); }; worker.onerror = () => { worker = null; }; } catch (e) { worker = null; }
  let uid = 0, dead = false;
  const think = s => new Promise(res => {
    const id = ++uid, opts = { ms: 110, depth: 9, history: [] };
    if (worker) { pend.set(id, res); worker.postMessage({ id, s, opts }); } else setTimeout(() => res(X.think(s, opts)), 15);
  });
  const clamp = v => Math.max(-1500, Math.min(1500, v));
  (async () => {
    const R = [];
    for (let i = 0; i <= n; i++) {
      if (dead) return;
      const r = X.legal(S[i]).length ? await think(S[i]) : null;
      R.push(r ? { sc: r.score || 0, mv: r.move } : { sc: X.inCheck(S[i]) ? -3000 : 0, mv: null });
      const bar = el.querySelector('.an-prog i'); if (bar) bar.style.width = Math.round(i / n * 100) + '%';
    }
    if (worker) worker.terminate();
    const res = { w: { loss: 0, cnt: 0, c: {} }, b: { loss: 0, cnt: 0, c: {} } }, marks = [];
    for (let i = 0; i < n; i++) {
      const col = S[i].turn, m = o.moves[i], best = R[i].mv;
      const loss = Math.max(0, clamp(R[i].sc) + clamp(R[i + 1].sc));
      const isBest = best && best.f === m.f && best.t === m.t && (best.pr || null) === (m.pr || null);
      const p = S[i].b[m.f] ? S[i].b[m.f][1] : 'P', val = X.VAL[p] || 0;
      let cat;
      if (isBest || loss <= 12) {
        const hang = p !== 'P' && p !== 'K' && val >= 300 && !S[i].b[m.t] && X.attacked(S[i + 1].b, m.t, S[i + 1].turn) && !X.attacked(S[i + 1].b, m.t, col);
        cat = hang && R[i].sc > -200 ? 'brill' : 'best';
      } else cat = loss <= 40 ? 'exc' : loss <= 90 ? 'good' : loss <= 180 ? 'inac' : loss <= 350 ? 'mist' : 'blun';
      const r = res[col]; r.loss += Math.min(loss, 600); r.cnt++; r.c[cat] = (r.c[cat] || 0) + 1;
      if (cat === 'brill' || cat === 'mist' || cat === 'blun') marks.push({ i, col, cat });
    }
    const acc = c => res[c].cnt ? Math.round(100 * Math.exp(-(res[c].loss / res[c].cnt) / 140)) : 0;
    const names = o.cols;
    const colsOrder = ['w', 'b'].sort((a, b) => (o.mine === b ? 1 : 0) - (o.mine === a ? 1 : 0));
    const hd = colsOrder.map(c => o.mine ? (c === o.mine ? o.cols[0] : o.cols[1]) : (c === 'w' ? o.cols[0] : o.cols[1]));
    el.innerHTML = `<h3 style="margin:6px 0">Разбор партии</h3>
      <div class="an-acc">${colsOrder.map((c, k) => `<div><b>${acc(c)}%</b><span>${esc(hd[k])}: точность</span></div>`).join('')}</div>
      <table class="an-t"><tr><th></th><th>${esc(hd[0])}</th><th>${esc(hd[1])}</th></tr>
      ${CAT.map(([k, ic, nm, cl]) => `<tr><td class="${cl}">${ic} ${esc(nm)}</td>${colsOrder.map(c => `<td class="${cl}">${res[c].c[k] || 0}</td>`).join('')}</tr>`).join('')}
      <tr><td>Всего ходов</td>${colsOrder.map(c => `<td>${res[c].cnt}</td>`).join('')}</tr></table>
      ${marks.length ? `<div class="an-chips">${marks.slice(0, 16).map(m => `<span class="${m.cat === 'brill' ? 'br' : 'bl'}">${Math.floor(m.i / 2) + 1}${m.col === 'w' ? '.' : '…'} ${esc(Ladya.latinSan(o.san[m.i] || ''))}${m.cat === 'brill' ? '!!' : m.cat === 'mist' ? '?' : '??'}</span>`).join('')}</div>` : ''}`;
  })().catch(() => { el.innerHTML = ''; });
  return () => { dead = true; if (worker) worker.terminate(); };
};
