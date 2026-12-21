/* Тренер с озвучкой: общий движок уроков для шахмат и шашек.
   adapter: { cls, parse(lesson) -> state, cell(state, i) -> html, moves(state) -> [{f, t, raw}],
              apply(state, raw) -> state, sqName(i), check(lesson, state, raw, next) -> true|string } */
Ladya.trainer = function (root, A, lessons, storeKey) {
  const V = Ladya.voice;
  const ix = v => typeof v === 'number' ? v : A.idx(v);
  let L = 0, S = null, sel = -1, demoing = false, solved = Ladya.load(storeKey) || {}, marks = null, timers = [];
  root.innerHTML = `
    <div class="bwrap"><div class="board ${A.cls || ''}" id="tb"></div></div>
    <div class="panel">
      <div class="lprog" id="tprog"></div>
      <div class="status" id="tt"></div>
      <p class="say" id="ts"></p>
      <div class="row"><button class="btn" id="tdemo">Показать ход</button><button class="btn ghost" id="tvoice">Озвучить</button></div>
      <div class="row"><button class="btn ghost" id="tprev">Назад</button><button class="btn ghost" id="treset">Заново</button><button class="btn ghost" id="tnext">Дальше</button></div>
      <label class="check"><input type="checkbox" id="tmute"> Без звука</label>
      <div class="lessons" id="tl"></div>
    </div>`;
  const $ = id => root.querySelector('#' + id);
  $('tmute').checked = V.isMuted();
  $('tmute').onchange = e => V.setMuted(e.target.checked);
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const later = (f, ms) => timers.push(setTimeout(f, ms));

  const draw = () => {
    const ms = A.moves(S);
    const from = new Set(ms.map(m => m.f));
    const tg = new Set(ms.filter(m => m.f === sel).map(m => m.t));
    const les = lessons[L];
    const showAll = les.show && sel < 0;
    const shown = showAll ? new Set(ms.filter(m => m.f === ix(les.show)).map(m => m.t)) : tg;
    let h = '';
    for (let i = 0; i < 64; i++) {
      const r = i >> 3, c = i & 7, cls = ['sq', (r + c) % 2 ? 'd' : 'l'];
      if (marks && marks.includes(i)) cls.push('last');
      if (i === sel) cls.push('sel');
      if (shown.has(i)) cls.push(A.occupied(S, i) ? 'cap' : 'dot');
      if (!demoing && sel < 0 && from.has(i) && les.task) cls.push('can');
      h += `<button class="${cls.join(' ')}" data-i="${i}" aria-label="${A.sqName(i)}">${A.cell(S, i)}${c === 7 ? `<span class="coord f">${8 - r}</span>` : ''}${r === 7 ? `<span class="coord r">${'abcdefgh'[c]}</span>` : ''}</button>`;
    }
    $('tb').innerHTML = h;
    $('tprog').innerHTML = `Урок ${L + 1} из ${lessons.length}`;
    $('tl').innerHTML = lessons.map((x, k) => `<button class="lsn${k === L ? ' on' : ''}${solved[k] ? ' ok' : ''}" data-k="${k}">${k + 1}. ${x.t}${solved[k] ? ' ✓' : ''}</button>`).join('');
    $('tdemo').disabled = !les.demo;
  };
  const load = (k, speak) => {
    clear(); V.stop();
    L = Math.max(0, Math.min(lessons.length - 1, k));
    S = A.parse(lessons[L]); sel = -1; marks = null; demoing = false;
    $('tt').textContent = lessons[L].t;
    $('ts').textContent = lessons[L].say;
    draw();
    if (speak) V.say(lessons[L].say);
  };
  const demo = () => {
    const les = lessons[L]; if (!les.demo) return;
    clear(); load(L, false);
    demoing = true; draw();
    const steps = les.demo.slice();
    if (les.demoSay) { $('ts').textContent = les.demoSay; V.say(les.demoSay); }
    let t = 600;
    for (const st of steps) {
      later(() => { sel = ix(st[0]); draw(); }, t); t += 700;
      later(() => {
        const m = A.moves(S).find(x => x.f === ix(st[0]) && x.t === ix(st[1]) && (!st[2] || A.tag(x.raw) === st[2]));
        if (m) { S = A.apply(S, m.raw); marks = A.path ? A.path(m.raw) : [m.f, m.t]; }
        sel = -1; draw();
      }, t); t += 900;
    }
    later(() => { demoing = false; S = A.parse(lessons[L]); marks = null; draw(); $('ts').textContent = (les.task ? 'Теперь попробуйте сами. ' : '') + les.say; }, t + 900);
  };
  $('tb').addEventListener('click', e => {
    const b = e.target.closest('.sq'); if (!b || demoing) return;
    const les = lessons[L]; if (!les.task) return;
    const i = +b.dataset.i, ms = A.moves(S);
    if (sel >= 0) {
      const opts = ms.filter(m => m.f === sel && m.t === i);
      if (opts.length) {
        const m = A.pick ? A.pick(opts) : opts[0];
        const next = A.apply(S, m.raw);
        const ok = A.check(les, S, m.raw, next);
        S = next; marks = A.path ? A.path(m.raw) : [m.f, m.t]; sel = -1;
        if (ok === true) {
          solved[L] = 1; Ladya.store(storeKey, solved);
          const msg = (les.done || 'Отлично, всё верно!') + (L < lessons.length - 1 ? ' Нажмите «Дальше».' : ' Это был последний урок.');
          $('tt').textContent = 'Правильно!'; $('ts').textContent = msg; V.say(msg); draw();
        } else {
          const msg = typeof ok === 'string' ? ok : 'Не совсем. Попробуйте ещё раз.';
          $('tt').textContent = 'Попробуйте ещё'; $('ts').textContent = msg; V.say(msg); draw();
          later(() => { S = A.parse(les); marks = null; draw(); }, 1600);
        }
        return;
      }
    }
    sel = ms.some(m => m.f === i) && i !== sel ? i : -1;
    if (sel < 0 && A.occupied(S, i) && !ms.some(m => m.f === i)) { const why = les.wrongPiece || 'Этой фигурой сейчас ходить нельзя.'; $('ts').textContent = why; }
    draw();
  });
  $('tdemo').onclick = demo;
  $('tvoice').onclick = () => V.say($('ts').textContent);
  $('treset').onclick = () => load(L, false);
  $('tprev').onclick = () => load(L - 1, true);
  $('tnext').onclick = () => load(L + 1, true);
  $('tl').addEventListener('click', e => { const b = e.target.closest('.lsn'); if (b) load(+b.dataset.k, true); });
  load(0, false);
  return { stop() { clear(); V.stop(); } };
};
