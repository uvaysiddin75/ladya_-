/* Шахматы: правила и движок. Используется страницей и фоновым потоком (chess-ai.js). */
var ChessCore = (function () {
  const OPP = { w: 'b', b: 'w' };
  const VAL = { P: 100, N: 320, B: 335, R: 500, Q: 950, K: 0 };
  const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const KG = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const ORT = KG.slice(0, 4), DIA = KG.slice(4);
  const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  // Таблицы позиций с точки зрения белых, индекс 0 = a8
  const PST = {
    P: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,27,27,10,5,5, 0,0,0,22,22,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-25,-25,10,10,5, 0,0,0,0,0,0,0,0],
    N: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    B: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    R: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    Q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    K: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
    KE: [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50]
  };

  // Ключи Зобриста (детерминированные, чтобы совпадали везде)
  const PIECES = ['wP','wN','wB','wR','wQ','wK','bP','bN','bB','bR','bQ','bK'];
  const PI = {}; PIECES.forEach((p, i) => PI[p] = i);
  let seed = 0x9e3779b9;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };
  const Z = []; for (let i = 0; i < 12 * 64; i++) Z.push(rnd());
  const ZT = rnd(), ZC = { wK: rnd(), wQ: rnd(), bK: rnd(), bQ: rnd() }, ZE = []; for (let i = 0; i < 8; i++) ZE.push(rnd());

  function hashOf(s) {
    let h = 0;
    for (let i = 0; i < 64; i++) if (s.b[i]) h ^= Z[PI[s.b[i]] * 64 + i];
    if (s.turn === 'b') h ^= ZT;
    for (const k in ZC) if (s.cr[k]) h ^= ZC[k];
    if (s.ep >= 0) h ^= ZE[s.ep & 7];
    return h >>> 0;
  }

  function start() {
    const b = Array(64).fill(null), back = 'RNBQKBNR';
    for (let c = 0; c < 8; c++) { b[c] = 'b' + back[c]; b[8 + c] = 'bP'; b[48 + c] = 'wP'; b[56 + c] = 'w' + back[c]; }
    const s = { b, turn: 'w', cr: { wK: 1, wQ: 1, bK: 1, bQ: 1 }, ep: -1, hm: 0, fm: 1 };
    s.h = hashOf(s);
    return s;
  }

  function attacked(b, sq, by) {
    const r = sq >> 3, c = sq & 7, pr = by === 'w' ? r + 1 : r - 1;
    for (const dc of [-1, 1]) if (on(pr, c + dc) && b[pr * 8 + c + dc] === by + 'P') return true;
    for (const [dr, dc] of KN) if (on(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + 'N') return true;
    for (const [dr, dc] of KG) if (on(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + 'K') return true;
    for (const [ds, k] of [[ORT, 'R'], [DIA, 'B']]) for (const [dr, dc] of ds) {
      let rr = r + dr, cc = c + dc;
      while (on(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p[0] === by && (p[1] === k || p[1] === 'Q')) return true; break; } rr += dr; cc += dc; }
    }
    return false;
  }

  function pseudo(s, capsOnly) {
    const out = [], b = s.b, col = s.turn, op = OPP[col];
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p || p[0] !== col) continue;
      const r = i >> 3, c = i & 7, k = p[1];
      const add = (t, x) => out.push(Object.assign({ f: i, t }, x));
      const addP = (t, x) => { if ((t >> 3) === (col === 'w' ? 0 : 7)) { for (const q of 'QNRB') add(t, Object.assign({ pr: q }, x)); } else add(t, x); };
      if (k === 'P') {
        const d = col === 'w' ? -1 : 1, sr = col === 'w' ? 6 : 1, r1 = r + d;
        if (on(r1, c) && !b[r1 * 8 + c]) {
          if (!capsOnly || r1 === 0 || r1 === 7) addP(r1 * 8 + c);
          if (!capsOnly && r === sr && !b[(r + 2 * d) * 8 + c]) add((r + 2 * d) * 8 + c, { dbl: 1 });
        }
        for (const dc of [-1, 1]) {
          const cc = c + dc; if (!on(r1, cc)) continue; const t = r1 * 8 + cc;
          if (b[t] && b[t][0] === op) addP(t); else if (t === s.ep) add(t, { epc: 1 });
        }
      } else if (k === 'N' || k === 'K') {
        for (const [dr, dc] of k === 'N' ? KN : KG) {
          const rr = r + dr, cc = c + dc; if (!on(rr, cc)) continue; const t = rr * 8 + cc;
          if (b[t] ? b[t][0] === op : !capsOnly) add(t);
        }
        if (k === 'K' && !capsOnly) {
          const R = col === 'w' ? 56 : 0;
          if (i === R + 4 && (s.cr[col + 'K'] || s.cr[col + 'Q']) && !attacked(b, i, op)) {
            if (s.cr[col + 'K'] && !b[R + 5] && !b[R + 6] && b[R + 7] === col + 'R' && !attacked(b, R + 5, op) && !attacked(b, R + 6, op)) add(R + 6, { cs: [R + 7, R + 5] });
            if (s.cr[col + 'Q'] && !b[R + 3] && !b[R + 2] && !b[R + 1] && b[R] === col + 'R' && !attacked(b, R + 3, op) && !attacked(b, R + 2, op)) add(R + 2, { cs: [R, R + 3] });
          }
        }
      } else {
        const ds = k === 'R' ? ORT : k === 'B' ? DIA : KG;
        for (const [dr, dc] of ds) {
          let rr = r + dr, cc = c + dc;
          while (on(rr, cc)) { const t = rr * 8 + cc; if (b[t]) { if (b[t][0] === op) add(t); break; } if (!capsOnly) add(t); rr += dr; cc += dc; }
        }
      }
    }
    return out;
  }

  function make(s, m) {
    const b = s.b.slice(), p = b[m.f], col = p[0];
    let h = s.h ^ ZT;
    for (const k in ZC) if (s.cr[k]) h ^= ZC[k];
    if (s.ep >= 0) h ^= ZE[s.ep & 7];
    let capSq = m.t;
    if (m.epc) capSq = (m.f >> 3) * 8 + (m.t & 7);
    const cap = b[capSq];
    if (cap) { h ^= Z[PI[cap] * 64 + capSq]; b[capSq] = null; }
    const np = m.pr ? col + m.pr : p;
    h ^= Z[PI[p] * 64 + m.f] ^ Z[PI[np] * 64 + m.t];
    b[m.t] = np; b[m.f] = null;
    if (m.cs) { const rk = b[m.cs[0]]; h ^= Z[PI[rk] * 64 + m.cs[0]] ^ Z[PI[rk] * 64 + m.cs[1]]; b[m.cs[1]] = rk; b[m.cs[0]] = null; }
    const cr = { wK: s.cr.wK, wQ: s.cr.wQ, bK: s.cr.bK, bQ: s.cr.bQ };
    if (p[1] === 'K') cr[col + 'K'] = cr[col + 'Q'] = 0;
    if (m.f === 63 || m.t === 63) cr.wK = 0; if (m.f === 56 || m.t === 56) cr.wQ = 0;
    if (m.f === 7 || m.t === 7) cr.bK = 0; if (m.f === 0 || m.t === 0) cr.bQ = 0;
    for (const k in ZC) if (cr[k]) h ^= ZC[k];
    const ep = m.dbl ? (m.f + m.t) / 2 : -1;
    if (ep >= 0) h ^= ZE[ep & 7];
    return { b, turn: OPP[col], cr, ep, hm: (cap || p[1] === 'P') ? 0 : s.hm + 1, fm: s.fm + (col === 'b' ? 1 : 0), h: h >>> 0, cap: cap || null };
  }

  const kingSq = (b, col) => b.indexOf(col + 'K');
  const inCheck = (s, col) => attacked(s.b, kingSq(s.b, col || s.turn), OPP[col || s.turn]);
  function legal(s) {
    return pseudo(s).filter(m => { const n = make(s, m); return !attacked(n.b, kingSq(n.b, s.turn), n.turn); });
  }

  function insufficient(b) {
    const ps = b.filter(Boolean).filter(p => p[1] !== 'K');
    if (ps.length === 0) return true;
    if (ps.length === 1 && (ps[0][1] === 'N' || ps[0][1] === 'B')) return true;
    if (ps.length === 2 && ps.every(p => p[1] === 'B') && ps[0][0] !== ps[1][0]) {
      const sq = b.map((p, i) => p && p[1] === 'B' ? ((i >> 3) + (i & 7)) % 2 : -1).filter(x => x >= 0);
      return sq[0] === sq[1];
    }
    return false;
  }

  // ---------- оценка ----------
  function evaluate(s) {
    const b = s.b;
    let mat = 0, phase = 0, w = 0, bl = 0, wb = 0, bb = 0;
    const pawnsW = [0,0,0,0,0,0,0,0], pawnsB = [0,0,0,0,0,0,0,0];
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p) continue;
      if (p[1] === 'Q') phase += 4; else if (p[1] === 'R') phase += 2; else if (p[1] === 'N' || p[1] === 'B') phase += 1;
      if (p[1] === 'P') (p[0] === 'w' ? pawnsW : pawnsB)[i & 7]++;
      if (p[1] === 'B') { if (p[0] === 'w') wb++; else bb++; }
    }
    const end = phase <= 8;
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p) continue;
      const k = p[1], idx = p[0] === 'w' ? i : (i ^ 56);
      let x = VAL[k] + (k === 'K' ? (end ? PST.KE : PST.K)[idx] : PST[k][idx]);
      if (k === 'P') {
        const f = i & 7, own = p[0] === 'w' ? pawnsW : pawnsB, opp = p[0] === 'w' ? pawnsB : pawnsW;
        if (own[f] > 1) x -= 12;
        if ((f === 0 || !own[f - 1]) && (f === 7 || !own[f + 1])) x -= 14;
        // проходная пешка
        const r = i >> 3; let passed = true;
        for (let ff = Math.max(0, f - 1); ff <= Math.min(7, f + 1) && passed; ff++) {
          if (p[0] === 'w') { for (let rr = r - 1; rr >= 0; rr--) if (b[rr * 8 + ff] === 'bP') { passed = false; break; } }
          else { for (let rr = r + 1; rr < 8; rr++) if (b[rr * 8 + ff] === 'wP') { passed = false; break; } }
        }
        if (passed) { const adv = p[0] === 'w' ? 6 - r : r - 1; x += [0, 10, 15, 25, 40, 65, 100][adv] * (end ? 1.5 : 1); }
      } else if (k === 'R') {
        const f = i & 7, own = p[0] === 'w' ? pawnsW : pawnsB, opp = p[0] === 'w' ? pawnsB : pawnsW;
        if (!own[f]) x += opp[f] ? 10 : 20;
      }
      if (p[0] === 'w') w += x; else bl += x;
    }
    mat = w - bl;
    if (wb >= 2) mat += 30; if (bb >= 2) mat -= 30;
    // в эндшаге прижимаем чужого короля к краю, если перевес
    if (end && Math.abs(mat) > 300) {
      const strong = mat > 0 ? 'w' : 'b', ks = kingSq(b, OPP[strong]), ko = kingSq(b, strong);
      const kr = ks >> 3, kc = ks & 7, cd = Math.max(3 - kr, kr - 4) + Math.max(3 - kc, kc - 4);
      const dist = Math.abs(kr - (ko >> 3)) + Math.abs(kc - (ko & 7));
      const bonus = cd * 10 + (14 - dist) * 4;
      mat += strong === 'w' ? bonus : -bonus;
    }
    return (s.turn === 'w' ? mat : -mat) + 10;
  }

  // ---------- поиск ----------
  const MATE = 100000;
  const mkey = m => m.f * 64 + m.t + (m.pr ? ' QRBN'.indexOf(m.pr) * 4096 : 0);

  function think(root, opts) {
    const deadline = Date.now() + (opts.ms || 1000), maxD = opts.depth || 64, noise = opts.noise || 0;
    const TT = new Map(), killers = [], hist = new Int32Array(64 * 64);
    const rep = (opts.history || []).slice();
    let nodes = 0, stop = false;
    const STOP = {};

    function score(s, m, ttm, ply) {
      if (ttm !== undefined && mkey(m) === ttm) return 1e7;
      const v = s.b[m.t];
      if (v || m.epc) return 1e6 + (v ? VAL[v[1]] : 100) * 10 - VAL[s.b[m.f][1]] / 10 + (m.pr === 'Q' ? 5000 : 0);
      if (m.pr) return m.pr === 'Q' ? 9e5 : -1e5;
      const k = killers[ply];
      if (k && (k[0] === mkey(m) || k[1] === mkey(m))) return 8e5;
      return hist[m.f * 64 + m.t];
    }

    function qs(s, alpha, beta, ply) {
      if ((++nodes & 2047) === 0 && Date.now() > deadline) { stop = true; throw STOP; }
      const stand = evaluate(s);
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
      if (ply > 40) return stand;
      const ms = pseudo(s, true);
      for (const m of ms) m._s = score(s, m, undefined, ply);
      ms.sort((a, b) => b._s - a._s);
      for (const m of ms) {
        const v0 = s.b[m.t];
        if (!m.pr && v0 && stand + VAL[v0[1]] + 200 < alpha) continue;
        const n = make(s, m);
        if (attacked(n.b, kingSq(n.b, s.turn), n.turn)) continue;
        const v = -qs(n, -beta, -alpha, ply + 1);
        if (v >= beta) return v;
        if (v > alpha) alpha = v;
      }
      return alpha;
    }

    function search(s, depth, alpha, beta, ply, canNull) {
      if ((++nodes & 2047) === 0 && Date.now() > deadline) { stop = true; throw STOP; }
      if (ply > 0) {
        if (s.hm >= 100) return 0;
        for (let i = rep.length - 2; i >= 0 && i >= rep.length - s.hm - 1; i -= 2) if (rep[i] === s.h) return 0;
        if (insufficient(s.b)) return 0;
      }
      const inC = attacked(s.b, kingSq(s.b, s.turn), OPP[s.turn]);
      if (inC) depth++;
      if (depth <= 0) return qs(s, alpha, beta, ply);
      const e = TT.get(s.h);
      if (e && e.d >= depth && ply > 0) {
        if (e.f === 0) return e.v;
        if (e.f === 1 && e.v >= beta) return e.v;
        if (e.f === 2 && e.v <= alpha) return e.v;
      }
      // нулевой ход
      if (canNull && !inC && depth >= 3 && ply > 0) {
        let big = 0; for (const p of s.b) if (p && p[0] === s.turn && p[1] !== 'P' && p[1] !== 'K') big++;
        if (big >= 2 && evaluate(s) >= beta) {
          let h = s.h ^ ZT; if (s.ep >= 0) h ^= ZE[s.ep & 7];
          const n = { b: s.b, turn: OPP[s.turn], cr: s.cr, ep: -1, hm: s.hm + 1, fm: s.fm, h: h >>> 0 };
          rep.push(s.h);
          const v = -search(n, depth - 3, -beta, -beta + 1, ply + 1, false);
          rep.pop();
          if (v >= beta && Math.abs(v) < MATE - 1000) return beta;
        }
      }
      const ms = pseudo(s);
      const ttm = e ? e.m : undefined;
      for (const m of ms) m._s = score(s, m, ttm, ply);
      ms.sort((a, b) => b._s - a._s);
      let best = -Infinity, bestM = null, legalN = 0;
      const a0 = alpha;
      for (const m of ms) {
        const n = make(s, m);
        if (attacked(n.b, kingSq(n.b, s.turn), n.turn)) continue;
        legalN++;
        rep.push(s.h);
        let v;
        const quiet = !n.cap && !m.pr;
        // сокращение поздних тихих ходов
        if (legalN > 4 && depth >= 3 && quiet && !inC) {
          v = -search(n, depth - 2, -alpha - 1, -alpha, ply + 1, true);
          if (v > alpha) v = -search(n, depth - 1, -beta, -alpha, ply + 1, true);
        } else if (legalN > 1) {
          v = -search(n, depth - 1, -alpha - 1, -alpha, ply + 1, true);
          if (v > alpha && v < beta) v = -search(n, depth - 1, -beta, -alpha, ply + 1, true);
        } else v = -search(n, depth - 1, -beta, -alpha, ply + 1, true);
        rep.pop();
        if (v > best) { best = v; bestM = m; }
        if (v > alpha) alpha = v;
        if (alpha >= beta) {
          if (quiet) {
            const k = killers[ply] || (killers[ply] = [-1, -1]);
            if (k[0] !== mkey(m)) { k[1] = k[0]; k[0] = mkey(m); }
            hist[m.f * 64 + m.t] += depth * depth;
          }
          break;
        }
      }
      if (!legalN) return inC ? -MATE + ply : 0;
      if (Math.abs(best) < MATE - 1000 && TT.size < 600000)
        TT.set(s.h, { d: depth, v: best, f: best <= a0 ? 2 : best >= beta ? 1 : 0, m: mkey(bestM) });
      return best;
    }

    // корень
    const rootMoves = legal(root);
    if (!rootMoves.length) return null;
    if (rootMoves.length === 1) return { move: rootMoves[0], depth: 0, score: 0 };
    let bestMove = rootMoves[0], bestScore = 0, done = 0;
    let order = rootMoves.map(m => ({ m, v: 0 }));
    for (let d = 1; d <= maxD; d++) {
      try {
        let alpha = -Infinity;
        const res = [];
        for (const it of order) {
          const n = make(root, it.m);
          rep.push(root.h);
          let v = -search(n, d - 1, -Infinity, noise ? Infinity : -alpha, 1, true);
          rep.pop();
          v += noise ? (Math.random() * 2 - 1) * noise : 0;
          res.push({ m: it.m, v });
          if (v > alpha) alpha = v;
        }
        res.sort((a, b) => b.v - a.v);
        order = res.concat(order.filter(o => !res.includes(o) && !res.some(r => r.m === o.m)));
        bestMove = res[0].m; bestScore = res[0].v; done = d;
        if (Math.abs(bestScore) > MATE - 1000) break;
      } catch (err) {
        if (err !== STOP) throw err;
        break;
      }
      if (Date.now() > deadline) break;
    }
    return { move: bestMove, depth: done, score: Math.round(bestScore), nodes };
  }

  // ---------- нотация ----------
  const RU = { K: 'Кр', Q: 'Ф', R: 'Л', B: 'С', N: 'К', P: '' };
  const sqName = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));
  function san(s, m) {
    const p = s.b[m.f][1];
    let t;
    if (m.cs) t = m.t > m.f ? '0-0' : '0-0-0';
    else {
      const cap = s.b[m.t] || m.epc;
      let dis = '';
      if (p !== 'P') {
        const others = legal(s).filter(x => x.t === m.t && x.f !== m.f && s.b[x.f] === s.b[m.f]);
        if (others.length) {
          if (!others.some(x => (x.f & 7) === (m.f & 7))) dis = 'abcdefgh'[m.f & 7];
          else if (!others.some(x => (x.f >> 3) === (m.f >> 3))) dis = String(8 - (m.f >> 3));
          else dis = sqName(m.f);
        }
      } else if (cap) dis = 'abcdefgh'[m.f & 7];
      t = RU[p] + dis + (cap ? ':' : '') + sqName(m.t) + (m.pr ? RU[m.pr] : '');
    }
    const n = make(s, m);
    if (inCheck(n)) t += legal(n).length ? '+' : '#';
    return t;
  }

  return { OPP, VAL, start, legal, make, inCheck, attacked, insufficient, evaluate, think, san, sqName, hashOf, kingSq };
})();
if (typeof module !== 'undefined') module.exports = ChessCore;
