/* Подкидной дурак на двоих, 36 карт: правила и компьютер.
   Карта — число 0..35: масть = c / 9 (0 ♠, 1 ♣, 2 ♦, 3 ♥), старшинство = c % 9 (0 — шестёрка, 8 — туз).
   Ходы — строки: 'a12' подкинуть карту 12, 'd30' отбиться картой 30, 't' взять, 'e' бито (или хватит подкидывать). */
var DurakCore = (function () {
  const suit = c => Math.floor(c / 9), rank = c => c % 9;
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const start = seed => {
    const r = rng(seed), d = [...Array(36).keys()];
    for (let i = 35; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    const h = [d.splice(0, 6), d.splice(0, 6)], trump = suit(d[d.length - 1]);   // козырь лежит последним в колоде
    const low = t => Math.min(99, ...h[t].filter(c => suit(c) === trump).map(rank));
    const att = low(1) < low(0) ? 1 : 0;
    return { h, deck: d, trumpCard: d[d.length - 1], trump, att, table: [], taking: false, cap: 6, out: [], over: null };
  };
  const clone = s => ({ h: [s.h[0].slice(), s.h[1].slice()], deck: s.deck.slice(), trumpCard: s.trumpCard, trump: s.trump, att: s.att, table: s.table.map(x => x.slice()), taking: s.taking, cap: s.cap, out: s.out.slice(), over: s.over });
  const beats = (s, d, a) => suit(d) === suit(a) ? rank(d) > rank(a) : suit(d) === s.trump;
  const open = s => { const l = s.table[s.table.length - 1]; return l && l.length === 1 ? l[0] : -1; };
  // чей сейчас ход
  const actor = s => s.over !== null ? -1 : (!s.taking && open(s) >= 0) ? 1 - s.att : s.att;
  const legal = s => {
    if (s.over !== null) return [];
    const t = actor(s), h = s.h[t];
    if (t !== s.att) return h.filter(c => beats(s, c, open(s))).map(c => 'd' + c).concat('t');
    if (!s.table.length) return h.map(c => 'a' + c);
    const rs = new Set(s.table.flat().map(rank)), out = [];
    if (s.table.length < s.cap) h.forEach(c => { if (rs.has(rank(c))) out.push('a' + c); });
    return out.concat('e');
  };
  const finish = n => {                                    // конец кона: добор карт, смена хода, проверка конца игры
    const a = n.att, d = 1 - a;
    if (n.taking) n.h[d].push(...n.table.flat()); else n.out.push(...n.table.flat());
    const took = n.taking; n.table = []; n.taking = false;
    for (const t of [a, d]) while (n.h[t].length < 6 && n.deck.length) n.h[t].push(n.deck.shift());
    if (!n.deck.length && (!n.h[0].length || !n.h[1].length)) { n.over = !n.h[0].length && !n.h[1].length ? 'draw' : !n.h[0].length ? 0 : 1; return n; }
    if (!took) n.att = d;
    n.cap = Math.min(6, n.h[1 - n.att].length);
    return n;
  };
  const apply = (s, m) => {
    if (!legal(s).includes(m)) return null;
    const n = clone(s), t = actor(s), k = m[0], c = +m.slice(1);
    if (k === 'a') {
      n.h[t].splice(n.h[t].indexOf(c), 1); n.table.push([c]);
      if (n.taking && (n.table.length >= n.cap || !n.h[t].length)) return finish(n);
    } else if (k === 'd') {
      n.h[t].splice(n.h[t].indexOf(c), 1); n.table[n.table.length - 1].push(c);
      if (n.table.length >= n.cap || !n.h[t].length || !n.h[n.att].length) return finish(n);
    } else if (k === 't') {
      n.taking = true;
      if (n.table.length >= n.cap || !n.h[n.att].length || legal(n).length === 1) return finish(n);
    } else return finish(n);
    return n;
  };
  const cost = (s, c) => rank(c) + (suit(c) === s.trump ? 12 : 0);

  // эндшпиль без колоды: перебор, карты соперника уже известны
  const solve = (s, me, lim) => {
    const memo = new Map();
    const go = (st, d) => {
      if (st.over !== null) return st.over === 'draw' ? 0 : st.over === me ? 1 : -1;
      if (lim.n-- < 0 || d > 60) { lim.cut = true; return 0; }
      const k = st.h[0].slice().sort((a, b) => a - b).join() + '|' + st.h[1].slice().sort((a, b) => a - b).join() + '|' + st.table.join('/') + '|' + st.att + (st.taking ? 't' : '') + st.cap;
      if (memo.has(k)) return memo.get(k);
      memo.set(k, 0);
      const mine = actor(st) === me; let best = mine ? -2 : 2;
      for (const m of legal(st)) { const v = go(apply(st, m), d + 1); best = mine ? Math.max(best, v) : Math.min(best, v); if (best === (mine ? 1 : -1)) break; }
      memo.set(k, best); return best;
    };
    return go(s, 0);
  };
  const think = (s, lvl, rnd) => {
    rnd = rnd || Math.random;
    const ms = legal(s), me = actor(s), h = s.h[me];
    if (ms.length === 1) return ms[0];
    if (lvl <= 1 && rnd() < .45) { const f = ms.filter(m => m !== 't' && m !== 'e'); return f.length ? f[Math.floor(rnd() * f.length)] : ms[0]; }
    if (lvl >= 3 && !s.deck.length && s.h[0].length + s.h[1].length <= 12) {
      let bm = null, bv = -9; const lim = { n: 40000 };
      for (const m of ms) { const v = solve(apply(s, m), me, lim); if (v > bv) { bv = v; bm = m; } if (v === 1) break; }
      if (!lim.cut || bv === 1) return bm;
    }
    const by = l => l.slice().sort((a, b) => cost(s, +a.slice(1)) - cost(s, +b.slice(1)));
    const late = s.deck.length <= 2;
    if (me !== s.att) {                                     // защита
      const ds = by(ms.filter(m => m[0] === 'd')); if (!ds.length) return 't';
      const on = new Set(s.table.flat().map(rank));
      // при равной цене лучше отбиться достоинством, которое уже на столе: меньше поводов подкинуть
      const best = ds.slice().sort((a, b) => (cost(s, +a.slice(1)) - (on.has(rank(+a.slice(1))) ? 1.5 : 0)) - (cost(s, +b.slice(1)) - (on.has(rank(+b.slice(1))) ? 1.5 : 0)))[0];
      const c = +best.slice(1);
      if (lvl >= 2 && !late && suit(c) === s.trump && suit(open(s)) !== s.trump && rank(c) >= 5 && s.table.length <= 2 && h.length <= 7) return 't';
      return best;
    }
    const as = ms.filter(m => m[0] === 'a');
    if (!s.table.length) {                                  // первый ход кона: младшая карта, парные чуть выгоднее
      const pair = c => h.filter(x => rank(x) === rank(c) && suit(x) !== s.trump).length > 1 ? 1.6 : 0;
      return as.slice().sort((a, b) => (cost(s, +a.slice(1)) - pair(+a.slice(1))) - (cost(s, +b.slice(1)) - pair(+b.slice(1))))[0];
    }
    const cand = by(as)[0]; if (!cand) return 'e';
    const c = +cand.slice(1), tr = suit(c) === s.trump;
    if (s.taking) return !tr && rank(c) <= (late ? 8 : 5) ? cand : 'e';
    return (!tr && (late || rank(c) <= 6)) || (tr && late && rank(c) <= 3) ? cand : 'e';
  };
  return { suit, rank, start, clone, beats, open, actor, legal, apply, think };
})();
if (typeof module !== 'undefined') module.exports = DurakCore;
