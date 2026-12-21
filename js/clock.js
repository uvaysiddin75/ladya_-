/* Шахматные часы: пуля, блиц, рапид. Время считается по настоящим часам устройства. */
Ladya.Clock = (function () {
  const GROUPS = [
    ['Пуля', [['1+0', '1 мин'], ['2+1', '2 мин + 1 сек']]],
    ['Блиц', [['3+0', '3 мин'], ['3+2', '3 мин + 2 сек'], ['5+0', '5 мин']]],
    ['Рапид', [['10+0', '10 мин'], ['15+10', '15 мин + 10 сек'], ['30+0', '30 мин']]]
  ];
  const optionsHtml = sel => `<option value="none"${sel === 'none' ? ' selected' : ''}>Без часов</option>` +
    GROUPS.map(([g, os]) => `<optgroup label="${g}">${os.map(([v, n]) => `<option value="${v}"${sel === v ? ' selected' : ''}>${g}: ${n}</option>`).join('')}</optgroup>`).join('');
  const parse = s => { if (!s || s === 'none') return null; const [m, i] = String(s).split('+'); return { base: Math.round(+m * 60000), inc: Math.round(+(i || 0) * 1000) }; };
  const label = tc => { if (!tc) return 'без часов'; const m = tc.base / 60000, i = tc.inc / 1000; return `${m < 1 ? m.toFixed(1) : m}+${i}`; };
  const make = tc => tc ? { w: tc.base, b: tc.base, inc: tc.inc, base: tc.base, turn: 'w', h: 0, t0: Date.now() } : null;
  // сколько осталось у стороны side сейчас
  const left = (c, side, now) => {
    now = now || Date.now();
    const run = c.h >= 2 && c.turn === side;
    return Math.max(0, c[side] - (run ? now - c.t0 : 0));
  };
  // ход сделал mover: списываем потраченное, прибавляем бонус, передаём ход
  const press = (c, mover, now) => {
    now = now || Date.now();
    if (c.h >= 2) c[mover] = Math.max(0, c[mover] - (now - c.t0)) + c.inc;
    c.h++; c.turn = mover === 'w' ? 'b' : 'w'; c.t0 = now;
  };
  const running = c => !!c && c.h >= 2;
  const flagged = (c, now) => { if (!running(c)) return null; return left(c, c.turn, now) <= 0 ? c.turn : null; };
  const resume = c => { if (c) c.t0 = Date.now(); };
  const fmt = ms => {
    if (ms <= 0) return '0:00';
    if (ms < 10000) return '0:0' + (Math.floor(ms / 100) / 10).toFixed(1);
    const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
  };
  // рисует часы в элемент el
  const paint = (el, c, side, who) => {
    if (!c) { el.hidden = true; return; }
    el.hidden = false;
    const ms = left(c, side), on = running(c) && c.turn === side && ms > 0;
    el.className = 'clk' + (on ? ' on' : '') + (ms < 10000 && running(c) ? ' low' : '');
    el.innerHTML = `<span class="who2">${who}</span><b>${fmt(ms)}</b>`;
  };
  return { optionsHtml, parse, label, make, left, press, running, flagged, resume, fmt, paint };
})();
if (typeof module !== 'undefined') module.exports = Ladya.Clock;
