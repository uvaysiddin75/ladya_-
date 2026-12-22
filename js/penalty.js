/* Пенальти: серия 5 на 5 против компьютера (бьёте и ловите) и удары «до первого промаха» с рекордом */
Ladya.register('penalty', function (root, api) {
  const W = 640, H = 420, GL = 90, GR = 550, GT = 70, GB = 268, BX = 320, BY = 376, S = Ladya.sfx, T = Ladya.t3, BEST = 'ladya-pen-best';
  const LV = { easy: { read: .22, reach: 40, ball: 900, hands: 66 }, mid: { read: .4, reach: 46, ball: 720, hands: 56 }, hard: { read: .58, reach: 52, ball: 580, hands: 50 } };
  root.innerHTML = `
  <div class="pnw"><canvas id="pc" width="${W}" height="${H}" tabindex="0" aria-label="Ворота"></canvas><div class="overlay" id="po"></div></div>
  <div class="panel">
    <div class="status" id="ps" role="status"></div>
    <div class="pndots" id="pd"></div>
    <label>Режим<select id="pm"><option value="match">Серия 5 на 5</option><option value="run">До первого промаха</option></select></label>
    <label>Сложность<select id="pl"><option value="easy">Лёгкая</option><option value="mid" selected>Средняя</option><option value="hard">Сильная</option></select></label>
    <button class="btn" id="pg">Начать</button>
    <p class="note" id="pr"></p>
    <p class="note"><b>Удар:</b> нажмите на точку в воротах и держите, шкала покажет силу. Отпустите на зелёном. Слабый мяч вратарь поймает, слишком сильный улетит выше.<br><b>Вратарь:</b> нажмите туда, куда летит мяч.<br><b>Клавиатура:</b> стрелки — прицел, пробел — удар или прыжок.</p>
  </div>`;
  const $ = id => root.querySelector('#' + id), cv = $('pc'), g = cv.getContext('2d');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => 1 - (1 - k) * (1 - k);
  let mode = 'match', run = false, phase = 'idle', t0 = 0, aim = { x: 320, y: 170 }, shot = null, res = [[], []], turn = 0, streak = 0, msg = '', raf = 0, vis = false, keys = {}, lastT = 0, spaceHeld = false, confetti = [];
  const lv = () => LV[$('pl').value];
  const now = () => performance.now();
  const set = p => { phase = p; t0 = now(); };
  const best = () => (api.load(BEST) || {})[$('pl').value] || 0;
  const goals = q => res[q].filter(Boolean).length;

  const hud = () => {
    const dot = v => `<i class="${v === undefined ? '' : v ? 'g' : 'm'}">${v === undefined ? '' : v ? '✓' : '✕'}</i>`;
    if (mode === 'match') { const n = Math.max(5, res[0].length + (run && turn === 0 && res[0].length === res[1].length ? 1 : 0), res[1].length); $('pd').innerHTML = [['Вы', 0], ['Компьютер', 1]].map(([t, q]) => `<div><span>${t}</span><p>${Array.from({ length: Math.min(n, 5) }, (_, i) => dot(res[q][n > 5 ? n - 5 + i : i])).join('')}</p><b>${goals(q)}</b></div>`).join(''); }
    else $('pd').innerHTML = `<div><span>Голов подряд</span><b>${streak}</b></div>`;
    $('pr').innerHTML = `Рекорд до первого промаха: <b>${best()}</b>`;
    $('ps').textContent = !run ? (mode === 'match' ? 'Пять ударов у каждого' : 'Забивайте, пока получается') : turn === 0 ? 'Ваш удар' : 'Вы в воротах';
    $('pg').textContent = run ? 'Начать заново' : 'Начать';
  };
  const start = () => { run = true; res = [[], []]; turn = 0; streak = 0; confetti = []; $('po').hidden = true; next(); S.whistle(); };
  const next = () => { shot = null; msg = ''; spaceHeld = false; if (turn === 0) { aim = { x: 320, y: 170 }; set('aim'); } else set('ready'); hud(); };

  // удар игрока: сила 0..1, лучше всего около 0.7
  const power = () => { const k = ((now() - t0) / 850) % 2; return k < 1 ? k : 2 - k; };
  const shoot = p => {
    const c = lv(), over = Math.max(0, p - .86), sp = 5 + over * 170 + (p < .3 ? 6 : 0), r = () => (Math.random() + Math.random() - 1) * sp;
    const x = aim.x + r(), y = aim.y + r() - over * 520, dur = 760 - 380 * p;
    const read = clamp(c.read + (p < .45 ? .5 - p * .6 : 0) + (mode === 'run' ? Math.min(.3, streak * .02) : 0), 0, .95);
    let kx, ky;
    if (Math.random() < read) { kx = x + (Math.random() - .5) * 44; ky = y + (Math.random() - .5) * 56; }
    else { kx = [170, 320, 470][Math.floor(Math.random() * 3)] + (Math.random() - .5) * 50; ky = 130 + Math.random() * 110; }
    const post = (Math.abs(x - GL) < 7 || Math.abs(x - GR) < 7) && y > GT - 7 || Math.abs(y - GT) < 7 && x > GL - 7 && x < GR + 7;
    const inside = x > GL + 7 && x < GR - 7 && y > GT + 7;
    kx = clamp(kx, 125, 515); ky = clamp(ky, 105, 235);
    const saved = inside && Math.hypot((kx - x) * .85, ky - y) < c.reach + (p < .45 ? 16 : 0);
    shot = { x, y: Math.min(y, GB - 8), dur, kx, ky, saved, post, goal: inside && !saved && !post }; set('fly'); S.kick();
  };
  // удар компьютера: игрок выбирает точку прыжка один раз
  const cpuShoot = () => {
    const miss = Math.random() < .07, side = Math.random() < .5 ? -1 : 1, mid = Math.random() < .14;
    const x = miss ? 320 + side * (252 + Math.random() * 30) : mid ? 320 + (Math.random() - .5) * 70 : 320 + side * (95 + Math.random() * 115), y = 95 + Math.random() * 150;
    const pre = shot && shot.dive;
    shot = { x, y, dur: lv().ball * (.88 + Math.random() * .24), cpu: true, out: miss, dive: pre || null }; set('save'); S.kick();
  };
  const diveTo = () => { if (phase !== 'save' && phase !== 'ready') return; if (!shot) shot = { }; if (shot.dive) return; shot.dive = { x: clamp(aim.x, 110, 530), y: clamp(aim.y, 95, 245), at: now() }; };
  const keeperAt = () => {
    const base = { x: 320, y: 205, k: 0 };
    if (!shot) return base;
    if (turn === 0) { if (phase !== 'fly' && phase !== 'done') return base; const k = phase === 'done' ? 1 : ease(clamp(((now() - t0) / shot.dur - .12) / .88, 0, 1)); return { x: 320 + (shot.kx - 320) * k, y: 205 + (shot.ky - 205) * k, k }; }
    if (!shot.dive) return base;
    const at = phase === 'done' ? shot.end : now(), k = ease(clamp((at - shot.dive.at) / 330, 0, 1));
    return { x: 320 + (shot.dive.x - 320) * k, y: 205 + (shot.dive.y - 205) * k, k };
  };
  const finish = () => {
    let ok, text;
    if (turn === 0) { ok = shot.goal; text = ok ? 'ГОЛ!' : shot.saved ? 'Вратарь отбил' : shot.post ? 'Штанга!' : 'Мимо'; if (ok) { S.goal(); for (let i = 0; i < 46; i++) confetti.push({ x: shot.x, y: shot.y, vx: (Math.random() - .5) * 9, vy: -Math.random() * 8, c: ['#ff5a36', '#ffd84a', '#2bb8a4', '#fff'][i % 4], l: 60 }); } else S.bad(); }
    else {
      shot.end = now(); const k = keeperAt(); shot.saved = !shot.out && !!shot.dive && Math.hypot(k.x - shot.x, k.y - shot.y) < lv().hands;
      ok = !shot.out && !shot.saved; text = shot.out ? 'Мимо!' : shot.saved ? 'Вы отбили!' : 'Вам забили'; ok ? S.bad() : S.good();
    }
    msg = text; res[turn].push(ok); if (mode === 'run' && ok) streak++;
    set('done'); hud();
    setTimeout(((s) => () => { if (shot === s && run) after(ok); })(shot), 1250);
  };
  const after = ok => {
    if (mode === 'run') { if (!ok) { over(); return; } next(); return; }
    const a = goals(0), b = goals(1), na = res[0].length, nb = res[1].length;
    // серия заканчивается раньше, если догнать уже нельзя; после пяти ударов — до первого преимущества
    if (na <= 5 && nb <= 5 ? (a > b + (5 - nb) || b > a + (5 - na)) : na === nb && a !== b) { over(); return; }
    turn = 1 - turn; next();
  };
  const over = () => {
    run = false; set('idle'); const a = goals(0), b = goals(1);
    $('po').hidden = false; $('po').textContent = 'Нажмите, чтобы начать';
    if (mode === 'run') {
      const old = best(), rec = streak > old, st = streak; if (rec) { const m = api.load(BEST) || {}; m[$('pl').value] = streak; api.store(BEST, m); }
      hud(); $('ps').textContent = 'Промах. Голов подряд: ' + st;
      Ladya.result.show({ kind: rec ? 'win' : 'info', title: rec ? 'Новый рекорд!' : 'Серия закончилась', sub: '', stats: [['Голов подряд', st], ['Рекорд', Math.max(old, st)]], extra: el => Ladya.share.buttons(el, 'penalty', () => T(`⚽ Я забил ${st} пенальти подряд в «Ладье». Побьёшь мой рекорд?`, `⚽ «Ladya»da ketma-ket ${st} ta penalti urdim. Rekordimni yangilay olasanmi?`, `⚽ I scored ${st} penalties in a row on Ladya. Can you beat that?`)), buttons: [{ label: 'Ещё раз', primary: true, fn: start }] });
    } else {
      const w = a > b; Ladya.net.record('penalty', 'cpu', w ? 'w' : 'l'); hud(); $('ps').textContent = (w ? 'Победа!' : 'Поражение') + ' ' + a + ':' + b;
      Ladya.result.show({ kind: w ? 'win' : 'lose', title: w ? 'Победа!' : 'Поражение', sub: '', stats: [['Счёт', a + ':' + b], ['Отбито и мимо', res[1].filter(x => !x).length]], extra: el => Ladya.share.buttons(el, 'penalty', () => T(`⚽ Серия пенальти в «Ладье»: ${a}:${b}. Сыграй и ты!`, `⚽ «Ladya»da penaltilar seriyasi: ${a}:${b}. Sen ham o'yna!`, `⚽ Penalty shoot-out on Ladya: ${a}:${b}. Your turn!`)), buttons: [{ label: 'Реванш', primary: true, fn: start }] });
    }
  };

  // ---------- рисование ----------
  const crowd = Array.from({ length: 150 }, (_, i) => ({ x: (i % 50) * 13 + 4 + (Math.floor(i / 50) % 2) * 6, y: 16 + Math.floor(i / 50) * 15, c: ['#ff5a36', '#ffd84a', '#2bb8a4', '#59b7f0', '#ff8fb1', '#fff'][(i * 7) % 6], p: i }));
  const keeper = (k, col) => {
    const dx = k.x - 320, ang = clamp(dx / 200, -1, 1) * 1.25 * k.k;
    g.save(); g.translate(k.x, k.y + 6); g.rotate(ang);
    g.lineCap = 'round'; g.strokeStyle = '#1a1238'; g.lineWidth = 11; g.beginPath(); g.moveTo(-8, 26); g.lineTo(-12, 60); g.moveTo(8, 26); g.lineTo(12, 60); g.stroke();
    g.strokeStyle = col; g.lineWidth = 11; const up = 14 + 30 * k.k; g.beginPath(); g.moveTo(-14, -8); g.lineTo(-32, -up); g.moveTo(14, -8); g.lineTo(32, -up); g.stroke();
    g.fillStyle = col; g.beginPath(); g.roundRect(-17, -16, 34, 46, 9); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-34, -up - 4, 9, 0, 7); g.arc(34, -up - 4, 9, 0, 7); g.fill();
    g.fillStyle = '#e8b48c'; g.beginPath(); g.arc(0, -29, 13, 0, 7); g.fill(); g.fillStyle = '#3a2415'; g.beginPath(); g.arc(0, -33, 12, Math.PI, 0); g.fill();
    g.restore();
  };
  const ball = (x, y, r, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.lineWidth = Math.max(1, r / 11); g.strokeStyle = '#1a1238'; g.stroke();
    g.fillStyle = '#1a1238'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * .38, Math.sin(a) * r * .38); } g.fill();
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.beginPath(); g.moveTo(Math.cos(a) * r * .38, Math.sin(a) * r * .38); g.lineTo(Math.cos(a) * r * .75, Math.sin(a) * r * .75); g.stroke(); } g.restore();
  };
  const paint = () => {
    const t = now(), el = t - t0;
    g.fillStyle = '#241a4a'; g.fillRect(0, 0, W, 66);
    crowd.forEach(c => { g.fillStyle = c.c; g.beginPath(); g.arc(c.x, c.y + (phase === 'done' ? Math.abs(Math.sin(t / 90 + c.p)) * -5 : 0), 5, 0, 7); g.fill(); });
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#3fae5a' : '#46b863'; g.fillRect(0, 262 + i * 20, W, 20); }
    g.fillStyle = '#2d5f8f'; g.fillRect(0, 60, W, 204);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath();
    for (let x = GL; x <= GR; x += 20) { g.moveTo(x, GT); g.lineTo(x, GB); } for (let y = GT; y <= GB; y += 18) { g.moveTo(GL, y); g.lineTo(GR, y); } g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(GL, GB); g.lineTo(GL, GT); g.lineTo(GR, GT); g.lineTo(GR, GB); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, GB + 2); g.lineTo(W, GB + 2); g.moveTo(30, GB); g.lineTo(-10, H); g.moveTo(W - 30, GB); g.lineTo(W + 10, H); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(BX, BY + 14, 9, 4, 0, 0, 7); g.fill();
    const idle = phase === 'aim' || phase === 'charge' || phase === 'ready' || phase === 'idle' ? Math.sin(t / 260) * 9 : 0, k = keeperAt();
    keeper({ x: k.x + (k.k ? 0 : idle), y: k.y, k: k.k }, turn === 0 ? '#ffd84a' : '#ff5a36');
    if (phase === 'aim' || phase === 'charge' || (turn === 1 && (phase === 'ready' || phase === 'save') && !(shot && shot.dive))) {
      g.strokeStyle = turn ? '#ffd84a' : '#ff5a36'; g.lineWidth = 3; g.beginPath(); g.arc(aim.x, aim.y, 15, 0, 7); g.moveTo(aim.x - 22, aim.y); g.lineTo(aim.x + 22, aim.y); g.moveTo(aim.x, aim.y - 22); g.lineTo(aim.x, aim.y + 22); g.stroke();
    }
    if (phase === 'charge') {
      const p = power(); g.fillStyle = 'rgba(26,18,56,.85)'; g.beginPath(); g.roundRect(190, 394, 260, 18, 9); g.fill();
      g.fillStyle = '#2bb8a4'; g.fillRect(190 + 260 * .5, 397, 260 * .34, 12); g.fillStyle = '#e0392b'; g.fillRect(190 + 260 * .86, 397, 260 * .12, 12);
      g.fillStyle = '#fff'; g.fillRect(188 + 256 * p, 390, 5, 26);
    }
    // мяч
    let bx = BX, by = BY, r = 17, rot = 0;
    if (shot && shot.x && (phase === 'fly' || phase === 'save' || phase === 'done')) {
      const q = phase === 'done' ? 1 : clamp(el / shot.dur, 0, 1); bx = BX + (shot.x - BX) * q; by = BY + (shot.y - BY) * q - Math.sin(q * Math.PI) * 18; r = 17 - 6 * q; rot = q * 9;
      if (phase === 'done') { const d = Math.min(1, el / 500); if (shot.saved || shot.post) { bx += (shot.x < 320 ? -1 : 1) * 60 * d; by += (GB + 30 - shot.y) * d * d; } else by += (GB - 10 - shot.y) * d * d * (shot.goal || (shot.cpu && !shot.out) ? 1 : 0); }
    }
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(bx, Math.max(by + r, Math.min(BY + 14, GB + 6 + (by - GT) * .2)), r, r * .35, 0, 0, 7); g.fill();
    ball(bx, by, r, rot);
    if (phase === 'ready') {                                 // соперник разбегается
      const q = clamp(el / 1300, 0, 1), x = 230 + 62 * q, y = 352 - Math.abs(Math.sin(el / 80)) * 5; g.lineCap = 'round'; g.strokeStyle = '#1a1238'; g.lineWidth = 9; g.beginPath(); const sw = Math.sin(el / 80) * 12; g.moveTo(x, y + 18); g.lineTo(x - sw, y + 48); g.moveTo(x, y + 18); g.lineTo(x + sw, y + 48); g.stroke(); g.fillStyle = '#3d6bff'; g.beginPath(); g.roundRect(x - 14, y - 18, 28, 40, 8); g.fill(); g.fillStyle = '#e0a679'; g.beginPath(); g.arc(x, y - 30, 12, 0, 7); g.fill(); g.fillStyle = '#3a2415'; g.beginPath(); g.arc(x, y - 33, 12, 0, 7); g.fill();
    }
    confetti = confetti.filter(c => c.l-- > 0); confetti.forEach(c => { c.vy += .28; c.x += c.vx; c.y += c.vy; g.fillStyle = c.c; g.fillRect(c.x, c.y, 7, 5); });
    if (phase === 'done' && msg) { g.font = '700 44px Unbounded, sans-serif'; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#1a1238'; const m = Ladya.i18n ? Ladya.i18n.tr(msg) : msg; g.strokeText(m, 320, 330); g.fillStyle = '#ffd84a'; g.fillText(m, 320, 330); }
  };
  const loop = t => {
    raf = 0; if (!vis) return; const dt = Math.min(40, t - lastT); lastT = t;
    const mv = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), mh = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
    if (mv || mh) { aim.x = clamp(aim.x + mv * dt * .42, 60, 580); aim.y = clamp(aim.y + mh * dt * .36, 48, 262); }
    if (run) { if (phase === 'ready' && now() - t0 > 1300) cpuShoot(); if ((phase === 'fly' || phase === 'save') && now() - t0 >= shot.dur) finish(); }
    paint(); raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf && vis) { lastT = now(); raf = requestAnimationFrame(loop); } };

  // ---------- ввод ----------
  const at = e => { const r = cv.getBoundingClientRect(), b = cv.clientLeft; aim.x = clamp((e.clientX - r.left - b) * W / cv.clientWidth, 60, 580); aim.y = clamp((e.clientY - r.top - b) * H / cv.clientHeight, 48, 262); };
  const press = () => { if (!run) { start(); return; } if (phase === 'aim') set('charge'); else diveTo(); };
  const release = () => { if (run && phase === 'charge') shoot(Math.max(.06, power())); };
  cv.addEventListener('pointermove', e => { if (turn === 0 ? phase === 'aim' || phase === 'charge' : true) at(e); });
  cv.addEventListener('pointerdown', e => { e.preventDefault(); at(e); try { cv.setPointerCapture(e.pointerId); } catch (x) { } press(); });
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', () => { if (phase === 'charge') set('aim'); });
  addEventListener('keydown', e => {
    if (!vis || !run || (e.target.closest && e.target.closest('input,select,textarea,button,.rs'))) return;
    if (/^Arrow/.test(e.code)) { keys[e.code] = true; e.preventDefault(); }
    else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && !spaceHeld) { spaceHeld = true; press(); } }
  });
  addEventListener('keyup', e => { if (/^Arrow/.test(e.code)) keys[e.code] = false; if (e.code === 'Space' && vis) { if (spaceHeld) release(); spaceHeld = false; } });
  addEventListener('blur', () => { keys = {}; spaceHeld = false; if (phase === 'charge') set('aim'); });
  const stop = () => { run = false; shot = null; msg = ''; turn = 0; res = [[], []]; streak = 0; set('idle'); $('po').hidden = false; $('po').textContent = 'Нажмите, чтобы начать'; hud(); };
  $('pg').onclick = e => { start(); e.target.blur(); }; $('pm').onchange = () => { mode = $('pm').value; stop(); }; $('pl').onchange = stop;
  stop();
  return { show() { vis = true; kick(); }, hide() { vis = false; if (run && phase !== 'aim') stop(); } };
});
