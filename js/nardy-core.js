/* Длинные нарды: правила и компьютер.
   У каждого игрока свой счёт пунктов: 0 — «голова», 18..23 — дом. Оба идут в одну сторону.
   Пункт x одного игрока — это пункт (x + 12) % 24 другого. */
var NardyCore = (function () {
  const other = x => (x + 12) % 24;
  const start = first => ({ p: [[15].concat(Array(23).fill(0)), [15].concat(Array(23).fill(0))], off: [0, 0], turn: first || 0, dice: [], roll: null, head: 0, tn: [0, 0] });
  const clone = s => ({ p: [s.p[0].slice(), s.p[1].slice()], off: s.off.slice(), turn: s.turn, dice: s.dice.slice(), roll: s.roll, head: s.head, tn: s.tn.slice() });
  // бросок задаётся снаружи, чтобы у двух игроков онлайн он совпадал
  const setRoll = (s, a, b) => { const n = clone(s); n.roll = [a, b]; n.dice = a === b ? [a, a, a, a] : [a, b]; n.head = 0; return n; };
  // с головы за ход снимают одну шашку; в самом первом ходу при 3-3, 4-4 и 6-6 можно две
  const headMax = s => s.tn[s.turn] === 0 && s.roll && s.roll[0] === s.roll[1] && [3, 4, 6].includes(s.roll[0]) ? 2 : 1;
  const allHome = m => { for (let i = 0; i < 18; i++) if (m[i]) return false; return true; };
  // забор из шести подряд разрешён, только если впереди него уже есть шашка соперника
  const badWall = (s, t) => {
    const m = s.p[t], o = s.p[1 - t]; let run = 0;
    for (let y = 0; y < 24; y++) {                       // y — пункт на пути соперника
      if (m[other(y)]) run++; else run = 0;
      if (run >= 6) {
        if (s.off[1 - t]) continue;
        let e = y; while (e + 1 < 24 && m[other(e + 1)]) e++;
        let ahead = false; for (let k = e + 1; k < 24; k++) if (o[k]) { ahead = true; break; }
        if (!ahead) return true;
      }
    }
    return false;
  };
  // один шаг шашкой с пункта from на die; null, если нельзя
  const step = (s, from, die) => {
    const t = s.turn, m = s.p[t];
    if (!m[from] || !s.dice.includes(die)) return null;
    if (from === 0 && s.head >= headMax(s)) return null;
    const to = from + die;
    if (to < 24) { if (s.p[1 - t][other(to)]) return null; }
    else {
      if (!allHome(m)) return null;
      if (to > 24) for (let i = 18; i < from; i++) if (m[i]) return null;   // больший камень снимает только самую дальнюю
    }
    const n = clone(s);
    n.p[t][from]--; if (to < 24) n.p[t][to]++; else n.off[t]++;
    n.dice.splice(n.dice.indexOf(die), 1);
    if (from === 0) n.head++;
    if (to < 24 && badWall(n, t)) return null;
    return n;
  };
  const raw = s => {
    const out = [], ds = [...new Set(s.dice)];
    for (let i = 0; i < 24; i++) if (s.p[s.turn][i]) for (const d of ds) { const n = step(s, i, d); if (n) out.push({ from: i, die: d, n }); }
    return out;
  };
  const key = s => s.p[s.turn].join() + '|' + s.dice.join() + '|' + s.head;
  // сколько камней максимум можно сыграть из этого положения
  const depth = (s, memo) => {
    if (!s.dice.length || s.off[s.turn] === 15) return 0;
    const k = key(s); if (memo.has(k)) return memo.get(k);
    let best = 0; const lim = s.dice.length;
    for (const r of raw(s)) { best = Math.max(best, 1 + depth(r.n, memo)); if (best === lim) break; }
    memo.set(k, best); return best;
  };
  // разрешённые шаги: нужно сыграть как можно больше камней, а если только один, то больший
  const steps = s => {
    if (s.off[s.turn] === 15) return [];
    const memo = new Map(), rs = raw(s); if (!rs.length) return [];
    const v = rs.map(r => (r.n.off[s.turn] === 15 ? 99 : 1 + depth(r.n, memo))), mx = Math.max(...v);
    let ok = rs.filter((r, i) => v[i] === mx);
    if (mx === 1 && s.dice.length === 2 && s.dice[0] !== s.dice[1]) { const hi = Math.max(...ok.map(r => r.die)); ok = ok.filter(r => r.die === hi); }
    return ok;
  };
  const endTurn = s => { const n = clone(s); n.tn[n.turn]++; n.turn = 1 - n.turn; n.dice = []; n.roll = null; n.head = 0; return n; };
  const winner = s => s.off[0] === 15 ? 0 : s.off[1] === 15 ? 1 : -1;
  const pips = (s, t) => s.p[t].reduce((a, c, i) => a + c * (24 - i), 0);

  // все различные итоги хода
  const outcomes = s => {
    const seen = new Set(), out = [];
    const go = (st, path) => {
      const k = key(st); if (seen.has(k)) return; seen.add(k);
      const ss = steps(st); if (!ss.length) { out.push({ s: st, path }); return; }
      for (const r of ss) go(r.n, path.concat({ from: r.from, die: r.die }));
    };
    go(s, []); return out;
  };
  // оценка для игрока t: дистанция, голова, занятые пункты и заборы перед шашками соперника
  const evalFor = (s, t) => {
    const m = s.p[t], o = s.p[1 - t];
    let v = -pips(s, t) + s.off[t] * 3;
    if (s.off[t] === 15) return 9999;
    if (allHome(m)) return v + 60 + s.off[t] * 4;
    v -= m[0] * 3.2;
    let run = 0;
    for (let y = 0; y < 24; y++) {
      const c = m[other(y)];
      if (c) {
        run++;
        let behind = 0; for (let k = 0; k < y; k++) behind += o[k];
        if (behind) v += 1.6 + Math.min(run, 6) * 1.1 * Math.min(1, behind / 6);
      } else run = 0;
    }
    for (let i = 0; i < 24; i++) if (m[i] > 2 && i > 0 && i < 18) v -= (m[i] - 2) * 1.4;
    for (let i = 6; i < 18; i++) if (m[i]) v += 0.9;
    return v;
  };
  const score = (s, t) => evalFor(s, t) - evalFor(s, 1 - t);
  const ROLLS = []; for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) ROLLS.push([a, b, a === b ? 1 : 2]);
  // выбор хода: 1 — случайно, 2 — с ошибками, 3 — лучшая оценка, 4 — ещё и смотрит на ответы соперника
  const think = (s, lvl, rnd) => {
    rnd = rnd || Math.random;
    const t = s.turn, os = outcomes(s); if (!os.length || !os[0].path.length) return [];
    if (lvl <= 1) return os[Math.floor(rnd() * os.length)].path;
    os.forEach(o => { o.v = score(o.s, t) + (lvl === 2 ? (rnd() - .5) * 16 : 0); });
    os.sort((a, b) => b.v - a.v);
    if (lvl < 4 || os.length === 1 || os[0].v > 5000) return os[0].path;
    const t0 = Date.now(); let best = null, bv = -1e9;
    for (const o of os.slice(0, 5)) {
      if (best && Date.now() - t0 > 700) break;
      const nx = endTurn(o.s); let sum = 0;
      for (const [a, b, w] of ROLLS) {
        // ответ соперника считаем жадно, по одному камню
        let q = setRoll(nx, a, b);
        for (let g = 0; g < 4; g++) { const rs = raw(q); if (!rs.length) break; let bb = null, m = -1e9; for (const r of rs) { const e = score(r.n, 1 - t); if (e > m) { m = e; bb = r.n; } } q = bb; }
        sum += w * score(q, t);
      }
      const v = sum / 36 + o.v * 0.15; if (v > bv) { bv = v; best = o; }
    }
    return best.path;
  };
  // общий для двоих генератор: одинаковое зерно даёт одинаковые броски
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; };
  const diceFor = (seed, n) => [1 + hash(seed + ':' + n + ':a') % 6, 1 + hash(seed + ':' + n + ':b') % 6];
  return { start, clone, setRoll, step, steps, raw, endTurn, winner, pips, outcomes, think, hash, diceFor, other, allHome, badWall, headMax };
})();
if (typeof module !== 'undefined') module.exports = NardyCore;
