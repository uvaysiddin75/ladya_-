/* Футбол для двоих: мяч с физикой, маленькие ворота, герои, которые улучшаются с каждым матчем */
Ladya.register('football', function (root, api) {
  const W = 800, H = 450, G = 384, GW = 58, GH = 106, BR = 13, MAXLV = 10;
  const LVK = 'ladya-fb-lv', CPU = { easy: 1, mid: 4, hard: 8 };
  root.innerHTML = `
  <div class="fbwrap"><div class="fbc"><canvas id="fc" width="${W}" height="${H}" aria-label="Футбольное поле"></canvas><div class="overlay" id="fo"></div></div>
    <div class="fbpads">
      <div class="fbpad" id="pad0"><div class="joy" data-j="0" role="slider" aria-label="Джойстик игрока 1"><i></i></div><div class="fbbtns"><button data-k="0u" aria-label="Игрок 1 прыжок">▲</button><button data-k="0d" aria-label="Игрок 1 рывок" class="dash">⚡</button><button data-k="0k" aria-label="Игрок 1 удар" class="kick">⚽</button></div></div>
      <div class="fbpad" id="pad1"><div class="fbbtns"><button data-k="1u" aria-label="Игрок 2 прыжок">▲</button><button data-k="1d" aria-label="Игрок 2 рывок" class="dash">⚡</button><button data-k="1k" aria-label="Игрок 2 удар" class="kick">⚽</button></div><div class="joy" data-j="1" role="slider" aria-label="Джойстик игрока 2"><i></i></div></div>
    </div></div>
  <div class="panel">
    <div class="status" id="fs"></div>
    <div class="fbheroes"><div><canvas id="h0" width="90" height="120"></canvas><b id="n0">Игрок 1</b><small id="l0"></small></div><div><canvas id="h1" width="90" height="120"></canvas><b id="n1">Игрок 2</b><small id="l1"></small></div></div>
    <label>Режим<select id="fmode"><option value="duo">Вдвоём на одном экране</option><option value="cpu">Против компьютера</option></select></label>
    <label id="fdiffw" hidden>Сложность компьютера<select id="fdiff"><option value="easy">Лёгкая</option><option value="mid" selected>Средняя</option><option value="hard">Сильная</option></select></label>
    <label>Время матча<select id="fdur"><option value="60">1 минута</option><option value="90" selected>1,5 минуты</option><option value="120">2 минуты</option></select></label>
    <div class="row"><button class="btn" id="fgo">Старт</button><button class="btn ghost" id="fpause">Пауза</button></div>
    <button class="mini-btn ghost" id="freset">Сбросить уровни героев</button>
    <p class="note"><b>Игрок 1:</b> A и D — бег, W — прыжок, S — рывок, пробел — удар.<br><b>Игрок 2:</b> стрелки ← → — бег, ↑ — прыжок, ↓ — рывок, Enter — удар.<br><b>Сильный удар:</b> зажмите кнопку удара и отпустите. Удар с прыжком (↑ или W) летит навесом. Подбирайте шары-усиления: скорость, мега-удар и заморозка соперника.<br>На телефоне: ручка джойстика влево и вправо — бег, вверх — прыжок; кнопки ▲ прыжок, ⚡ рывок, ⚽ удар (его можно зажимать). Поверните телефон горизонтально, чтобы поле стало крупнее. После каждого матча герои становятся сильнее и меняют облик: победитель растёт быстрее.</p>
  </div>`;
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  const $ = id => root.querySelector('#' + id), cv = $('fc'), g = cv.getContext('2d');
  const memo = {}, tr = t => { const l = Ladya.i18n ? Ladya.i18n.lang : 'ru', k = l + '|' + t; return memo[k] !== undefined ? memo[k] : (memo[k] = (Ladya.i18n && Ladya.i18n.tr) ? Ladya.i18n.tr(t) : t); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const KIT = [{ shirt: '#ff5a36', dark: '#c23a1c', shorts: '#fff', sock: '#ff5a36', hair: '#3a2415', skin: '#f6c8a0' }, { shirt: '#3d6bff', dark: '#2547c4', shorts: '#1a1238', sock: '#3d6bff', hair: '#d9a441', skin: '#e0a679' }];

  // ---- уровни героев ----
  let LV = Object.assign({ a: 1, b: 1 }, api.load(LVK) || {});
  const lvOf = i => state.mode === 'cpu' && i === 1 ? CPU[$('fdiff').value] : (i === 0 ? LV.a : LV.b);
  const stats = lv => ({ sp: 4.1 * (1 + 0.035 * (lv - 1)), jump: 12.4 * (1 + 0.022 * (lv - 1)), kp: 10.5 * (1 + 0.045 * (lv - 1)) });
  const TITLE = ['Новичок', 'Любитель', 'Нападающий', 'Звезда двора', 'Капитан', 'Профи', 'Легенда района', 'Чемпион', 'Суперзвезда', 'Король поля'];

  // ---- состояние ----
  const state = { mode: 'duo', run: 'ready', t: 90, tick: 0, score: [0, 0], shots: [0, 0], gold: false, goalT: 0, last: -1, banner: '', bannerT: 0, shake: 0, over: false, streak: [0, 0], banner2: '', orb: null, rp: null };
  let P = [], ball, parts = [], trail = [], keys = {}, touch = {}, prevKick = [false, false], clouds = [], crowd = [], raf = 0, lastT = 0, acc = 0, hidden = false, netWave = [0, 0], flash = 0, rec = [], prevDash = [false, false], held = [0, 0];
  const mkP = i => { const lv = lvOf(i), s = stats(lv); return { i, x: i ? W - 190 : 190, y: G, vx: 0, vy: 0, face: i ? -1 : 1, lv, st: s, kick: 0, cd: 0, run: 0, onG: true, jumpHeld: false, charge: 0, charging: false, pw: 1, lob: false, dash: 0, dashCd: 0, speedT: 0, mega: false, freezeT: 0 }; };
  const newBall = () => ({ x: W / 2, y: 150, vx: 0, vy: 0, rot: 0 });
  const reset = kick => { P = [mkP(0), mkP(1)]; ball = newBall(); trail = []; if (kick !== undefined) ball.vx = kick ? -1.2 : 1.2; };
  for (let i = 0; i < 5; i++) clouds.push({ x: Math.random() * W, y: 24 + Math.random() * 60, s: 0.6 + Math.random() * 0.8, v: 0.1 + Math.random() * 0.15 });
  for (let i = 0; i < 90; i++) crowd.push({ x: 20 + (i % 30) * 25 + (Math.floor(i / 30) % 2) * 12, y: 118 + Math.floor(i / 30) * 14, c: ['#ff5a36', '#ffd84a', '#2bb8a4', '#59b7f0', '#ff8fb1', '#fff'][i % 6], p: Math.random() * 6 });

  // ---- звук ----
  let ac = null;
  const sndOn = () => !(Ladya.voice && Ladya.voice.isMuted && Ladya.voice.isMuted());
  const A = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ac && ac.state === 'suspended') ac.resume(); return ac; };
  const tone = (f, d, type, vol, f2) => { if (!sndOn()) return; const a = A(); if (!a) return; const o = a.createOscillator(), gn = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, a.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + d); gn.gain.setValueAtTime(vol || 0.15, a.currentTime); gn.gain.exponentialRampToValueAtTime(0.001, a.currentTime + d); o.connect(gn); gn.connect(a.destination); o.start(); o.stop(a.currentTime + d); };
  const sKick = pw => tone(160 + pw * 8, 0.12, 'triangle', 0.22, 60);
  const sBounce = v => { if (v > 3) tone(120, 0.08, 'sine', Math.min(0.14, v / 60), 70); };
  const sPost = () => tone(900, 0.18, 'square', 0.08, 500);
  const sGoal = () => { [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => tone(f, 0.35, 'sawtooth', 0.09), k * 110)); };
  const sWhistle = () => { tone(1900, 0.28, 'sine', 0.12, 2100); setTimeout(() => tone(1900, 0.4, 'sine', 0.12, 2100), 320); };

  // ---- ввод ----
  const MAP = { KeyA: '0l', KeyD: '0r', KeyW: '0u', Space: '0k', KeyF: '0k', KeyS: '0d', ArrowDown: '1d', ArrowLeft: '1l', ArrowRight: '1r', ArrowUp: '1u', Enter: '1k', Slash: '1k', Numpad0: '1k' };
  const joy = [null, null], latch = {}; const on = (c, v) => { const k = MAP[c]; if (!k) return false; keys[k] = v; if (v) latch[k] = true; return true; };
  addEventListener('keydown', e => { if (!api.active() || (e.target.closest && e.target.closest('input,select,textarea,button'))) return; if (on(e.code, true)) e.preventDefault(); if (e.code === 'KeyP') pause(); });
  addEventListener('keyup', e => { if (on(e.code, false) && api.active()) e.preventDefault(); });
  addEventListener('blur', () => { keys = {}; touch = {}; joy[0] = joy[1] = null; if (state.run === 'play') pause(true); });
  root.querySelectorAll('.fbpad button').forEach(b => {
    const k = b.dataset.k, dn = e => { e.preventDefault(); touch[k] = true; latch[k] = true; if (b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (x) { } }, up = () => { touch[k] = false; };
    b.addEventListener('pointerdown', dn); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, up));
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  root.querySelectorAll('.joy').forEach(el => {
    const i = +el.dataset.j, knob = el.firstElementChild; let id = null;
    const move = e => {
      const r = el.getBoundingClientRect(), R = r.width / 2, cx = r.left + R, cy = r.top + R;
      let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), m = R * 0.62;
      if (d > m) { dx = dx / d * m; dy = dy / d * m; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      const nx = dx / m, ny = dy / m;
      joy[i] = { x: Math.abs(nx) < 0.18 ? 0 : clamp((Math.abs(nx) - 0.18) / 0.62, 0, 1) * Math.sign(nx), y: ny };
    };
    const end = e => { if (e.pointerId !== id) return; id = null; joy[i] = null; knob.style.transform = ''; el.classList.remove('on'); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch (x) { } el.classList.add('on'); move(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, end));
    el.addEventListener('contextmenu', e => e.preventDefault());
  });
  const inp = i => {
    const k = n => keys[i + n] || touch[i + n] || latch[i + n];
    if (state.mode === 'cpu' && i === 1) return ai();
    const jy = joy[i]; let dir = (k('r') ? 1 : 0) - (k('l') ? 1 : 0); if (!dir && jy) dir = jy.x;
    const r = { dir, jump: !!k('u') || !!(jy && jy.y < -0.55), kick: !!k('k'), dash: !!k('d'), ai: false };
    latch[i + 'u'] = latch[i + 'k'] = latch[i + 'd'] = false;
    return r;
  };
  // компьютер: ставит себя между мячом и воротами, бьёт со своей стороны и целится в ворота соперника
  const land = () => { let x = ball.x, y = ball.y, vx = ball.vx, vy = ball.vy; for (let n = 0; n < 90; n++) { vy += 0.32; x += vx; y += vy; if (y > G - BR) return { x: clamp(x, 20, W - 20), t: n }; } return { x: clamp(x, 20, W - 20), t: 90 }; };
  let aiT = 0, aiPlan = { dir: 0, jump: false };
  const ai = () => {
    const p = P[1], lv = p.lv, react = lv <= 1 ? 0.5 : lv <= 4 ? 0.75 : lv <= 7 ? 0.9 : 0.97, out = { dir: 0, jump: false, kick: false, dash: false, ai: true, pw: 0.8 };
    if (p.freezeT > 0) return out;
    const L0 = land(), bx = L0.x, dx = ball.x - p.x, dy = p.y - ball.y;
    const behind = ball.x > p.x + 6;           // мяч ближе к моим воротам, чем я
    const danger = ball.x > W * 0.55 && ball.vx > 0.5;
    let tx;
    if (behind) tx = W - 90;                   // отходим к воротам и закрываем их
    else if (danger && ball.x < p.x + 140 && Math.abs(dx) < 220) tx = bx + 30;
    else tx = bx + 30 - (lv > 4 ? 6 : 0);      // заходим к мячу справа, чтобы бить влево
    if (ball.x > W - 120 && ball.y < G - GH) tx = W - 120;
    if (--aiT <= 0) { aiT = lv <= 1 ? 7 : 3; aiPlan = { dir: Math.random() < react ? (Math.abs(p.x - tx) < 7 ? 0 : (tx > p.x ? 1 : -1)) : 0, jump: false }; }
    out.dir = aiPlan.dir;
    if (lv >= 5 && Math.abs(p.x - tx) > 160 && p.dashCd <= 0 && Math.random() < 0.05) out.dash = true;
    // прыжок за мячом в воздухе
    if (Math.abs(dx) < 62 && dy > 40 && dy < 150 && ball.vy > -1 && Math.random() < react) out.jump = true;
    // удар: когда мяч у ноги спереди
    const foot = Math.hypot(ball.x - (p.x - 26), ball.y - (p.y - 16));
    if (foot < BR + 34 && p.cd <= 0 && Math.random() < (lv <= 1 ? 0.4 : 0.85)) { out.kick = true; out.shot = true; out.pw = ball.x < W * 0.45 ? 1.25 : ball.x < W * 0.7 ? 1.0 : 0.8; out.lob = ball.x < W * 0.55 && lv >= 4; }
    if (!behind && p.x > ball.x - 2 && dx > -80) out.dir = -1;
    return out;
  };

  // ---- физика ----
  const circles = p => [[p.x, p.y - 78, 16], [p.x, p.y - 48, 18], [p.x, p.y - 17, 15]];
  const burst = (x, y, n, cols, sp, life) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = Math.random() * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, l: life * (0.6 + Math.random() * 0.6), m: life, c: cols[i % cols.length], s: 3 + Math.random() * 4 }); } };
  const stepPlayer = (p, c) => {
    const s = p.st;
    if (p.freezeT > 0) { p.freezeT--; c = { dir: 0, jump: false, kick: false, dash: false }; p.charging = false; }
    const spd = s.sp * (p.speedT > 0 ? 1.35 : 1); if (p.speedT > 0) p.speedT--;
    p.vx += (c.dir * spd - p.vx) * (p.onG ? 0.32 : 0.12);
    if (c.dir) p.face = Math.sign(c.dir);
    // рывок
    const pd = prevDash[p.i]; prevDash[p.i] = c.dash;
    if (c.dash && !pd && p.dashCd <= 0 && p.onG) { p.dash = 11; p.dashCd = 80; p.vx = p.face * spd * 2.5; burst(p.x, G, 10, ['#e8d6c4', '#fff'], 3, 14); tone(220, 0.14, 'sawtooth', 0.05, 110); }
    if (p.dash > 0) { p.dash--; p.vx = p.face * spd * 2.3; if (p.dash % 3 === 0) burst(p.x - p.face * 14, G - 2, 2, ['#e8d6c4'], 1.5, 12); }
    if (p.dashCd > 0) p.dashCd--;
    p.x = clamp(p.x + p.vx, 22, W - 22);
    if (c.jump && p.onG) { p.vy = -s.jump; p.onG = false; tone(300, 0.1, 'sine', 0.05, 520); }
    p.vy += 0.62; p.y += p.vy; if (p.y >= G) { p.y = G; p.vy = 0; p.onG = true; } else p.onG = false;
    p.run += Math.abs(p.vx) * 0.09;
    if (p.cd > 0) p.cd--;
    // удар: зажмите и отпустите — сильнее; компьютер бьёт сразу
    const hv = held[p.i]; held[p.i] = c.kick;
    if (c.ai) { if (c.kick && p.cd <= 0) { p.kick = 14; p.cd = 26; p.hit = true; p.pw = c.pw; p.lob = !!c.lob; } }
    else {
      if (c.kick && !hv && !p.charging) { p.charging = true; p.charge = 0; }
      if (p.charging && c.kick) p.charge = Math.min(40, p.charge + 1);
      if (p.charging && !c.kick) { p.charging = false; p.kick = 14; p.cd = 24; p.hit = true; p.pw = 0.7 + 0.65 * p.charge / 40; p.lob = !!c.jump; p.charge = 0; }
    }
    if (p.kick > 0) {
      p.kick--;
      if (p.hit && p.kick <= 10) {
        p.hit = false;
        const fx = p.x + p.face * 26, fy = p.y - 16, d = Math.hypot(ball.x - fx, ball.y - fy);
        if (d < BR + 36) {
          const up = clamp((fy - ball.y) / 40, -0.4, 1);
          let pw = p.pw; if (p.mega) { pw *= 1.55; p.mega = false; burst(ball.x, ball.y, 24, ['#ff5a36', '#ffd84a', '#fff'], 7, 26); state.shake = 8; }
          const kp = s.kp * pw;
          ball.vx = p.face * kp * (0.85 + 0.25 * (1 - Math.abs(up))) + p.vx * 0.4;
          ball.vy = -kp * (0.32 + 0.38 * Math.max(0, up)) - 1.2 - (p.lob ? kp * 0.55 : 0);
          if (p.lob) ball.vx *= 0.8;
          state.shots[p.i]++; sKick(kp); burst(ball.x, ball.y, 5 + Math.round(pw * 5), ['#fff', '#ffd84a'], 2 + pw * 2, 16); flash = 3; if (pw > 1.1) state.shake = Math.max(state.shake, 4);
        }
      }
    }
    // усиления
    const o = state.orb;
    if (o && Math.hypot(p.x - o.x, p.y - 44 - o.y) < 40) {
      state.orb = null; tone(660, 0.25, 'triangle', 0.1, 1320); burst(o.x, o.y, 22, [o.c, '#fff'], 5, 30);
      if (o.type === 0) p.speedT = 420; else if (o.type === 1) p.mega = true; else P[1 - p.i].freezeT = 100;
      state.banner2 = ['Скорость!', 'Мега-удар!', 'Заморозка!'][o.type]; state.b2T = 70;
    }
    // герой сам по себе: игроки толкают друг друга рывком
  };
  const hitCircle = (cx, cy, r, vx, vy, e) => {
    const dx = ball.x - cx, dy = ball.y - cy, d = Math.hypot(dx, dy), m = r + BR;
    if (d >= m || d === 0) return false;
    const nx = dx / d, ny = dy / d; ball.x = cx + nx * m; ball.y = cy + ny * m;
    const rv = (ball.vx - vx) * nx + (ball.vy - vy) * ny;
    if (rv < 0) { ball.vx -= (1 + e) * rv * nx; ball.vy -= (1 + e) * rv * ny; sBounce(-rv); }
    return true;
  };
  const goalSide = side => { // локальные координаты ворот: ворота у левой стены, side=1 — зеркально
    const m = side ? -1 : 1, off = side ? W : 0, lx = side ? W - ball.x : ball.x, lvx = ball.vx * m, barY = G - GH;
    let ex = lx, ey = ball.y, evx = lvx, evy = ball.vy, scored = false;
    if (lx < GW + BR + 2) {
      if (Math.abs(ey - barY) < BR + 3 && lx < GW + 1) {
        if (ey < barY && evy > 0) { ey = barY - BR - 3; evy = -evy * 0.6; sPost(); }
        else if (ey >= barY && evy < 0) { ey = barY + BR + 3; evy = -evy * 0.4; sPost(); }
      }
      const pdx = lx - GW, pdy = ey - barY, pd = Math.hypot(pdx, pdy);
      if (pd < BR + 4 && pd > 0 && ey < barY + 2) { const nx = pdx / pd, ny = pdy / pd; ex = GW + nx * (BR + 4); ey = barY + ny * (BR + 4); const rv = evx * nx + evy * ny; if (rv < 0) { evx -= 1.7 * rv * nx; evy -= 1.7 * rv * ny; sPost(); } }
      if (ey > barY + 4 && lx < GW) { evx *= 0.93; if (lx < BR + 2) { scored = true; ex = BR + 2; evx = Math.abs(evx) * 0.3; } }
      else if (ey <= barY && lx < BR) { ex = BR; evx = Math.abs(evx) * 0.7; }
    }
    ball.x = side ? W - ex : ex; ball.y = ey; ball.vx = evx * m; ball.vy = evy;
    return scored;
  };
  const goal = scorer => {
    state.score[scorer]++; state.run = 'goal'; state.goalT = 300; state.shake = 16; state.last = scorer;
    state.streak[scorer]++; state.streak[1 - scorer] = 0;
    state.banner = 'ГОЛ!'; state.bannerT = 70; state.banner2 = state.streak[scorer] === 2 ? 'Дубль!' : state.streak[scorer] >= 3 ? 'Хет-трик!' : ''; state.b2T = 70;
    sGoal(); burst(scorer ? 40 : W - 40, G - 50, 70, ['#ffd84a', '#ff5a36', '#fff', '#2bb8a4', '#59b7f0'], 9, 80);
    netWave[scorer ? 0 : 1] = 28; state.rp = rec.slice(-110); state.orb = null;
    if (Ladya.voice && Ladya.voice.say) Ladya.voice.say(state.streak[scorer] >= 3 ? 'Хет-трик!' : 'Гол!');
    hud();
  };
  const stepBall = () => {
    trail.push([ball.x, ball.y]); if (trail.length > 9) trail.shift();
    ball.vy += 0.32; ball.vx *= 0.9985;
    const sp = Math.hypot(ball.vx, ball.vy); if (sp > 22) { ball.vx *= 22 / sp; ball.vy *= 22 / sp; }
    ball.x += ball.vx; ball.y += ball.vy;
    if (ball.y > G - BR) { ball.y = G - BR; if (Math.abs(ball.vy) > 1.6) { sBounce(Math.abs(ball.vy)); ball.vy = -ball.vy * 0.72; } else ball.vy = 0; ball.vx *= 0.988; }
    if (ball.y < BR) { ball.y = BR; ball.vy = Math.abs(ball.vy) * 0.6; }
    const l = goalSide(0), r = goalSide(1);
    if (ball.x < BR && ball.y < G - GH) { ball.x = BR; ball.vx = Math.abs(ball.vx) * 0.7; }
    if (ball.x > W - BR && ball.y < G - GH) { ball.x = W - BR; ball.vx = -Math.abs(ball.vx) * 0.7; }
    ball.rot += ball.vx / BR;
    return l ? 1 : r ? 0 : -1;
  };
  const step = () => {
    state.tick++;
    if (state.run === 'play') {
      for (let i = 0; i < 2; i++) stepPlayer(P[i], inp(i));
      const a = P[0], b = P[1], dx = b.x - a.x;
      if (Math.abs(dx) < 36 && Math.abs(a.y - b.y) < 70) { const push = (36 - Math.abs(dx)) / 2 * Math.sign(dx || 1); const bump = (a.dash > 0 ? 1.8 : 1) / (b.dash > 0 ? 1.8 : 1); a.x -= push * (b.dash > 0 ? 1.8 : 1); b.x += push * (a.dash > 0 ? 1.8 : 1); }
      for (const p of P) for (const [cx, cy, r] of circles(p)) { const hit = hitCircle(cx, cy, r, p.vx, p.vy, 0.55); if (hit && cy < p.y - 60 && !p.onG && Math.abs(ball.vx) < 9) ball.vx += p.face * 2.2; }
      const sc = stepBall(); if (sc >= 0) goal(sc);
      rec.push({ b: [ball.x, ball.y, ball.rot], p: P.map(q => [q.x, q.y, q.face, q.run, q.kick, q.onG, q.vx, q.lv, q.i, q.dash]) }); if (rec.length > 130) rec.shift();
      if (!state.orb && state.tick % 660 === 330) state.orb = { x: 200 + Math.random() * 400, y: 190, type: Math.floor(Math.random() * 3), c: '#fff', t: 0 }, state.orb.c = ['#2bb8a4', '#ff5a36', '#59b7f0'][state.orb.type];
      if (state.orb) state.orb.t++;
      if (state.tick % 60 === 0) { state.t--; if (state.t <= 10 && state.t > 0) tone(880, 0.06, 'square', 0.04); hud(); if (state.t <= 0) endTime(); }
    } else if (state.run === 'goal') {
      const replay = state.goalT <= 220 && state.rp && state.rp.length;
      if (!replay) {
        stepBall(); P.forEach(p => { p.vx *= 0.9; p.x += p.vx; });
        const w = P[state.last]; if (w.y >= G && state.tick % 24 === 0) w.vy = -7; w.vy += 0.62; w.y = Math.min(G, w.y + w.vy); if (w.y >= G) w.vy = 0;
      } else if ((keys['0k'] || touch['0k'] || keys['1k'] || touch['1k']) && state.goalT > 6 && state.goalT < 215) state.goalT = 6;
      if (--state.goalT <= 0) { state.rp = null; if (state.gold || state.t <= 0 && state.score[0] !== state.score[1]) return finish(); reset(state.last); state.run = 'play'; state.banner = ''; }
    }
    parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.l--; if (p.y > G + 6) { p.y = G + 6; p.vy *= -0.4; p.vx *= 0.8; } });
    parts = parts.filter(p => p.l > 0);
    if (state.shake > 0) state.shake -= 0.7; if (state.bannerT > 0) state.bannerT--; if (state.b2T > 0) state.b2T--; if (flash > 0) flash--;
    netWave[0] = Math.max(0, netWave[0] - 1); netWave[1] = Math.max(0, netWave[1] - 1);
    clouds.forEach(c => { c.x += c.v; if (c.x > W + 80) c.x = -80; });
  };
  const endTime = () => {
    if (state.score[0] === state.score[1]) { state.gold = true; state.banner = 'Золотой гол!'; state.bannerT = 120; sWhistle(); hud(); }
    else { sWhistle(); finish(); }
  };
  const finish = () => {
    if (state.over) return; state.over = true; state.run = 'over'; hud();
    const [a, b] = state.score, w = a > b ? 0 : b > a ? 1 : -1;
    const before = [lvOf(0), lvOf(1)], gain = i => (w === i ? 2 : 1);
    LV.a = Math.min(MAXLV, LV.a + gain(0)); if (state.mode === 'duo') LV.b = Math.min(MAXLV, LV.b + gain(1));
    api.store(LVK, LV); heroes();
    if (state.mode === 'cpu' && Ladya.net && Ladya.net.record) Ladya.net.record('football', 'cpu', w < 0 ? 'd' : w === 0 ? 'w' : 'l', null, { mate: w === 0 && b === 0, rated: $('fdiff').value !== 'easy' });
    const cpu = state.mode === 'cpu', nm = i => i ? (cpu ? 'Компьютер' : 'Игрок 2') : 'Игрок 1';
    const kind = w < 0 ? 'draw' : cpu ? (w === 0 ? 'win' : 'lose') : 'win';
    const title = w < 0 ? 'Ничья' : cpu ? (w === 0 ? 'Победа!' : 'Поражение') : 'Победил ' + nm(w);
    const sub = w < 0 ? 'Поровну, как и бывает у равных' : cpu ? (w === 0 ? 'Вы обыграли компьютер' : 'Компьютер оказался сильнее') : '';
    const st = [['Счёт', a + ' : ' + b], ['Удары по мячу', state.shots[0] + ' : ' + state.shots[1]], [nm(0), 'ур. ' + before[0] + ' → ' + LV.a]];
    if (!cpu) st.push([nm(1), 'ур. ' + before[1] + ' → ' + LV.b]);
    setTimeout(() => Ladya.result.show({ kind, title, sub, stats: st, buttons: [{ label: 'Реванш', primary: true, fn: () => start() }] }), 700);
  };

  // ---- рисование ----
  const L = s => tr(s);
  const hero = (c, p, big) => {
    const lv = p.lv, k = KIT[p.i], sc = (big ? 1 : 1) * (1 + 0.012 * (lv - 1));
    c.save(); c.translate(p.x, p.y); c.scale(p.face * sc, sc);
    if (!big) { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 2, 24 - (G - p.y) * 0.05, 6, 0, 0, 6.28); c.fill(); }
    if (p.speedT > 0 || p.dash > 0) { c.strokeStyle = 'rgba(43,184,164,.7)'; c.lineWidth = 3; for (let q = 0; q < 3; q++) { c.beginPath(); c.moveTo(-18 - q * 6, -70 + q * 20); c.lineTo(-44 - q * 10, -70 + q * 20); c.stroke(); } }
    if (p.mega) { const gr2 = c.createRadialGradient(22, -14, 2, 22, -14, 26); gr2.addColorStop(0, 'rgba(255,200,60,.95)'); gr2.addColorStop(1, 'rgba(255,90,54,0)'); c.fillStyle = gr2; c.beginPath(); c.arc(22, -14, 26, 0, 6.28); c.fill(); }
    if (lv >= 9) { const gr = c.createRadialGradient(0, -48, 10, 0, -48, 70); gr.addColorStop(0, 'rgba(255,216,74,.55)'); gr.addColorStop(1, 'rgba(255,216,74,0)'); c.fillStyle = gr; c.beginPath(); c.arc(0, -48, 70, 0, 6.28); c.fill(); }
    if (lv >= 7) { const f = Math.sin(p.run * 1.4) * 6; c.fillStyle = lv >= 9 ? '#ffd84a' : '#7a5cff'; c.beginPath(); c.moveTo(-6, -62); c.quadraticCurveTo(-34 - f - Math.abs(p.vx) * 2, -44, -36 - f - Math.abs(p.vx) * 3, -14); c.lineTo(-8, -34); c.closePath(); c.fill(); }
    const sw = p.onG ? Math.sin(p.run) * 0.75 : 0.5, kt = p.kick > 0 ? p.kick / 14 : 0;
    const leg = (a, back) => {
      c.save(); c.translate(0, -30); c.rotate(a);
      c.lineCap = 'round'; c.strokeStyle = k.sock; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 12); c.lineTo(0, 28); c.stroke();
      if (lv >= 2) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(-4, 20); c.lineTo(4, 20); c.stroke(); }
      c.strokeStyle = k.shorts; c.lineWidth = 11; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 12); c.stroke();
      c.fillStyle = lv >= 5 ? '#ffd84a' : back ? '#333' : '#1a1238'; c.beginPath(); c.ellipse(5, 31, 10, 5, 0, 0, 6.28); c.fill();
      c.restore();
    };
    const kickA = kt ? -0.9 + (1 - kt) * 2.6 : 0;
    leg(kt ? -0.5 : -sw, true); leg(kt ? kickA : sw, false);
    // руки
    const arm = a => { c.save(); c.translate(0, -60); c.rotate(a); c.strokeStyle = lv >= 4 ? k.shirt : k.skin; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 16); c.stroke(); c.strokeStyle = k.skin; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 26); c.stroke(); if (lv >= 5 && a > 0) { c.strokeStyle = '#ffd84a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-4, 8); c.lineTo(4, 8); c.stroke(); } c.restore(); };
    arm(p.onG ? sw * 0.8 : -2.4); arm(p.onG ? -sw * 0.8 : 2.4);
    // майка
    c.fillStyle = k.shirt; c.beginPath(); c.roundRect(-14, -64, 28, 34, 8); c.fill();
    c.fillStyle = k.dark; c.fillRect(-14, -50, 28, 5);
    c.fillStyle = '#fff'; c.font = '700 14px Unbounded,sans-serif'; c.textAlign = 'center'; c.save(); c.scale(p.face, 1); c.fillText(String(p.i + 1), 0, -34); c.restore();
    // голова
    c.fillStyle = k.skin; c.beginPath(); c.arc(0, -78, 15, 0, 6.28); c.fill();
    c.fillStyle = k.hair; c.beginPath(); c.arc(0, -82, 15, Math.PI, 0); c.fill(); if (lv < 9) c.fillRect(-15, -84, 8, 10);
    if (lv >= 3) { c.fillStyle = '#fff'; c.fillRect(-15, -86, 30, 5); c.fillStyle = k.shirt; c.fillRect(-15, -84, 30, 2); }
    if (lv >= 9) { c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-12, -92); c.lineTo(-12, -104); c.lineTo(-6, -97); c.lineTo(0, -108); c.lineTo(6, -97); c.lineTo(12, -104); c.lineTo(12, -92); c.closePath(); c.fill(); }
    c.fillStyle = '#1a1238'; c.beginPath(); c.arc(7, -77, 2.4, 0, 6.28); c.fill();
    if (p.freezeT > 0) { c.fillStyle = 'rgba(140,210,255,.55)'; c.strokeStyle = '#d8f2ff'; c.lineWidth = 3; c.beginPath(); c.roundRect(-26, -100, 52, 108, 10); c.fill(); c.stroke(); }
    c.strokeStyle = '#a5532f'; c.lineWidth = 1.5; c.beginPath(); c.arc(8, -72, 4, 0.2, 2.5); c.stroke();
    c.restore();
  };
  const drawNet = (side) => {
    g.save(); if (side) { g.translate(W, 0); g.scale(-1, 1); }
    const w = netWave[side ? 1 : 0] / 28, barY = G - GH;
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, barY, GW, GH);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1;
    for (let x = 0; x <= GW; x += 8) { g.beginPath(); g.moveTo(x, barY); g.lineTo(x + Math.sin(state.tick / 3 + x) * 5 * w, G); g.stroke(); }
    for (let y = barY; y <= G; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(GW + Math.sin(state.tick / 3 + y) * 5 * w, y); g.stroke(); }
    g.fillStyle = '#fff'; g.fillRect(0, barY - 3, GW + 4, 6); g.beginPath(); g.arc(GW + 2, barY, 5, 0, 6.28); g.fill(); g.fillRect(GW - 2, barY, 5, GH);
    g.restore();
  };
  const drawScene = () => {
    g.save();
    if (state.shake > 0) g.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    const sky = g.createLinearGradient(0, 0, 0, G); sky.addColorStop(0, '#59b7f0'); sky.addColorStop(1, '#cfeaff'); g.fillStyle = sky; g.fillRect(-20, -20, W + 40, G + 20);
    g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(690, 52, 26, 0, 6.28); g.fill();
    clouds.forEach(c => { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(c.x, c.y, 16 * c.s, 0, 6.28); g.arc(c.x + 18 * c.s, c.y + 3, 13 * c.s, 0, 6.28); g.arc(c.x - 17 * c.s, c.y + 4, 12 * c.s, 0, 6.28); g.fill(); });
    // трибуны
    g.fillStyle = '#3a2e6e'; g.fillRect(0, 104, W, 120); g.fillStyle = '#2a2150'; g.fillRect(0, 104, W, 6);
    const jump = state.run === 'goal' ? 6 : 1.2;
    crowd.forEach(p => { const by = Math.abs(Math.sin(state.tick / 8 + p.p)) * jump; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y - by, 6, 0, 6.28); g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(p.x - 5, p.y + 4 - by, 10, 5); });
    // рекламные щиты
    g.fillStyle = '#1a1238'; g.fillRect(0, 224, W, 24); g.fillStyle = '#ff5a36'; g.font = '700 13px Unbounded,sans-serif'; g.textAlign = 'center';
    for (let i = 0; i < 4; i++) { g.fillText('ЛАДЬЯ', 100 + i * 200, 241); }
    // газон
    g.fillStyle = '#3fae5a'; g.fillRect(0, 248, W, H - 248);
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#3aa554' : '#46b862'; g.fillRect(i * 80, 248, 80, H - 248); }
    g.fillStyle = '#2f8f47'; g.fillRect(0, G, W, H - G);
    g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, 248); g.lineTo(W / 2, H); g.stroke(); g.beginPath(); g.ellipse(W / 2, G + 14, 90, 22, 0, 0, 6.28); g.stroke();
    drawNet(0); drawNet(1);
    // след и мяч
    trail.forEach((t, i) => { g.fillStyle = `rgba(255,255,255,${(i / trail.length) * 0.3})`; g.beginPath(); g.arc(t[0], t[1], BR * (0.4 + i / trail.length * 0.5), 0, 6.28); g.fill(); });
    const sh = clamp(1 - (G - ball.y) / 260, 0.3, 1); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(ball.x, G + 2, BR * sh * 1.1, 4 * sh, 0, 0, 6.28); g.fill();
    // герои сзади/спереди по y
    P.slice().sort((a, b) => a.y - b.y).forEach(p => hero(g, p));
    P.forEach(p => {
      if (p.charging) { g.fillStyle = 'rgba(26,18,56,.75)'; g.fillRect(p.x - 21, p.y - 128, 42, 8); g.fillStyle = p.charge > 34 ? '#ff5a36' : p.charge > 18 ? '#ffd84a' : '#2bb8a4'; g.fillRect(p.x - 20, p.y - 127, 40 * p.charge / 40, 6); }
      if (p.dashCd > 0) { g.fillStyle = 'rgba(26,18,56,.55)'; g.fillRect(p.x - 15, G + 8, 30, 4); g.fillStyle = '#59b7f0'; g.fillRect(p.x - 15, G + 8, 30 * (1 - p.dashCd / 80), 4); }
      if (p.mega) { g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText('🚀', p.x, p.y - 112); }
      if (p.speedT > 0) { g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText('⚡', p.x, p.y - 112); }
    });
    const o = state.orb; if (o) { const by = o.y + Math.sin(o.t / 14) * 7, gr = g.createRadialGradient(o.x, by, 2, o.x, by, 30); gr.addColorStop(0, o.c); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(o.x, by, 30, 0, 6.28); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(o.x, by, 15, 0, 6.28); g.fill(); g.font = '18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['⚡', '🚀', '🧊'][o.type], o.x, by + 1); g.textBaseline = 'alphabetic'; }
    g.save(); g.translate(ball.x, ball.y); g.rotate(ball.rot); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, BR, 0, 6.28); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#222'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 - 1.57; g.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); } g.closePath(); g.fill();
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 - 1.57; g.beginPath(); g.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); g.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); g.stroke(); }
    g.restore();
    if (flash > 0) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(ball.x, ball.y, BR + 8 - flash * 2, 0, 6.28); g.stroke(); }
    parts.forEach(p => { g.globalAlpha = clamp(p.l / p.m, 0, 1); g.fillStyle = p.c; g.fillRect(p.x, p.y, p.s, p.s * 0.6); }); g.globalAlpha = 1;
    // табло
    g.fillStyle = 'rgba(26,18,56,.85)'; g.beginPath(); g.roundRect(W / 2 - 110, 8, 220, 46, 14); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 26px Unbounded,sans-serif'; g.fillText(state.score[0] + ' : ' + state.score[1], W / 2, 40);
    g.font = '600 13px Manrope,sans-serif'; g.fillStyle = '#ffd84a'; g.fillText(state.gold ? L('Золотой гол') : Math.floor(state.t / 60) + ':' + String(state.t % 60).padStart(2, '0'), W / 2, 22 - 0);
    g.font = '700 12px Manrope,sans-serif';
    const n0 = L('Игрок 1') + ' · ' + L('ур.') + ' ' + P[0].lv, n1 = (state.mode === 'cpu' ? L('Компьютер') : L('Игрок 2')) + ' · ' + L('ур.') + ' ' + P[1].lv;
    g.fillStyle = 'rgba(26,18,56,.8)'; g.beginPath(); g.roundRect(10, 10, g.measureText(n0).width + 20, 24, 12); g.fill(); g.beginPath(); g.roundRect(W - 20 - g.measureText(n1).width, 10, g.measureText(n1).width + 20, 24, 12); g.fill();
    g.textAlign = 'left'; g.fillStyle = '#ff9a7a'; g.fillText(n0, 20, 26); g.textAlign = 'right'; g.fillStyle = '#9db8ff'; g.fillText(n1, W - 20, 26);
    if (state.bannerT > 0 && state.banner) { const s = 1 + Math.sin(state.bannerT / 6) * 0.06; g.save(); g.translate(W / 2, 170); g.scale(s, s); g.font = '700 64px Unbounded,sans-serif'; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#1a1238'; g.strokeText(L(state.banner), 0, 0); g.fillStyle = '#ffd84a'; g.fillText(L(state.banner), 0, 0); g.restore(); }
    if (state.b2T > 0 && state.banner2) { g.save(); g.translate(W / 2, state.run === 'goal' ? 214 : 150); g.font = '700 30px Unbounded,sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#1a1238'; g.strokeText(L(state.banner2), 0, 0); g.fillStyle = '#fff'; g.fillText(L(state.banner2), 0, 0); g.restore(); }
    g.restore();
  };
  const draw = () => {
    const rp = state.run === 'goal' && state.goalT <= 220 && state.rp && state.rp.length ? state.rp : null;
    if (!rp) return drawScene();
    const f = rp[Math.min(rp.length - 1, Math.floor((220 - state.goalT) / 2))];
    const sp = P, sb = ball, st = trail; trail = [];
    P = f.p.map(a => ({ x: a[0], y: a[1], face: a[2], run: a[3], kick: a[4], onG: a[5], vx: a[6], lv: a[7], i: a[8], dash: a[9] })); ball = { x: f.b[0], y: f.b[1], rot: f.b[2], vx: 0, vy: 0 };
    drawScene(); P = sp; ball = sb; trail = st;
    g.fillStyle = 'rgba(40,20,90,.14)'; g.fillRect(0, 0, W, H);
    const bl = Math.floor(state.tick / 20) % 2; g.fillStyle = bl ? '#ff5a36' : '#fff'; g.beginPath(); g.arc(34, 80, 8, 0, 6.28); g.fill();
    g.font = '700 22px Unbounded,sans-serif'; g.textAlign = 'left'; g.lineWidth = 5; g.strokeStyle = '#1a1238'; g.strokeText(L('ПОВТОР'), 50, 88); g.fillStyle = '#fff'; g.fillText(L('ПОВТОР'), 50, 88);
    g.font = '600 12px Manrope,sans-serif'; g.fillStyle = '#fff'; g.fillText(L('Нажмите «Удар», чтобы пропустить'), 22, 112);
  };
  const heroes = () => {
    [0, 1].forEach(i => {
      const lv = lvOf(i), c = $('h' + i).getContext('2d'); c.clearRect(0, 0, 90, 120);
      c.save(); c.translate(0, 0); const p = { i, x: 45, y: 112, face: 1, lv, run: 1.2, onG: true, vx: 0, kick: 0 }; hero(c, p, true); c.restore();
      $('l' + i).textContent = L('Уровень') + ' ' + lv + ': ' + L(TITLE[lv - 1]);
      $('n' + i).textContent = i && state.mode === 'cpu' ? L('Компьютер') : L('Игрок') + ' ' + (i + 1);
    });
  };
  const hud = () => { $('fs').textContent = state.run === 'play' ? 'Матч идёт' : state.run === 'pause' ? 'Пауза' : state.run === 'goal' ? 'Гол!' : state.run === 'over' ? 'Матч окончен' : 'Готовы? Нажмите «Старт»'; };
  const msg = t => { $('fo').textContent = t; $('fo').hidden = !t; };

  // ---- управление игрой ----
  const loop = now => {
    raf = 0; if (hidden) return;
    const dt = Math.min(0.1, (now - lastT) / 1000 || 0.016); lastT = now; acc += dt;
    while (acc >= 1 / 60) { step(); acc -= 1 / 60; }
    draw(); raf = requestAnimationFrame(loop);
  };
  const run = () => { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); } };
  const start = () => {
    state.mode = $('fmode').value; state.t = +$('fdur').value; state.score = [0, 0]; state.shots = [0, 0]; state.gold = false; state.over = false; state.tick = 0; state.banner = ''; state.banner2 = ''; state.streak = [0, 0]; state.orb = null; state.rp = null; rec = []; held = [0, 0]; prevDash = [false, false]; parts = [];
    reset(); heroes(); state.run = 'play'; msg(''); hud(); sWhistle(); A(); $('fgo').textContent = 'Заново'; run();
    setTimeout(() => { try { if (matchMedia('(pointer:coarse) and (orientation:landscape)').matches) { const r = $('fc').getBoundingClientRect(); scrollBy(0, r.top - Math.max(0, (innerHeight - r.height) / 2)); } } catch (e) { } }, 120);
  };
  function pause(force) {
    if (state.run === 'play') { state.run = 'pause'; msg('Пауза. Нажмите «Пауза» или P, чтобы продолжить'); }
    else if (state.run === 'pause' && !force) { state.run = 'play'; msg(''); }
    hud(); draw();
  }
  const setMode = () => { state.mode = $('fmode').value; $('fdiffw').hidden = state.mode !== 'cpu'; $('pad1').style.display = state.mode === 'cpu' ? 'none' : ''; root.querySelector('.fbpads').classList.toggle('one', state.mode === 'cpu'); if (state.run !== 'play' && state.run !== 'goal') { reset(); heroes(); draw(); } };
  $('fmode').onchange = setMode; $('fdiff').onchange = () => { reset(); heroes(); draw(); };
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('.fbpad')) b.blur(); });
  root.addEventListener('change', e => { if (e.target.blur) e.target.blur(); });
  $('fgo').onclick = start; $('fpause').onclick = () => pause();
  $('freset').onclick = () => { LV = { a: 1, b: 1 }; api.store(LVK, LV); reset(); heroes(); draw(); };
  const init = () => { state.run = 'ready'; reset(); heroes(); hud(); msg('Нажмите «Старт»'); draw(); };
  init(); setMode();
  $('fo').addEventListener('click', () => { if (state.run === 'ready') start(); else if (state.run === 'pause') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state.run === 'play') pause(true); });
  Ladya._fb = { state, get P() { return P; }, get ball() { return ball; }, step, start, finish, LV: () => LV };
  return {
    show() { hidden = false; heroes(); draw(); if (state.run === 'play' || state.run === 'goal') run(); },
    hide() { if (state.run === 'play') pause(true); hidden = true; if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    test: { state, get P() { return P; }, get ball() { return ball; }, step, start, setBall(x, y, vx, vy) { ball.x = x; ball.y = y; ball.vx = vx; ball.vy = vy; }, keys, finish, LV: () => LV }
  };
});
