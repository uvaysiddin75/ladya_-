/* Голос, аккаунты и игра онлайн */
Ladya.voice = (function () {
  let tts = null, ready = false, cbs = [];
  const muted0 = () => !Ladya.me.prefs().sound, rate = () => +Ladya.me.prefs().voiceRate || 1;
  const P = (window.claude && window.claude.use) ? window.claude.use('tts').then(t => { tts = t; ready = true; }).catch(() => { ready = true; }) : Promise.resolve();
  const synth = () => window.speechSynthesis || null;
  const norm = l => String(l || '').toLowerCase().replace('_', '-');
  // Узбекского голоса в браузерах обычно нет. Ближайшие по звучанию латиницы тюркские языки: турецкий, азербайджанский, казахский.
  const CHAIN = { ru: ['ru'], en: ['en-us', 'en-gb', 'en'], uz: ['uz', 'tr', 'az', 'kk', 'ru'] };
  const score = v => {
    const n = v.name.toLowerCase();
    return (/natural|neural|online/.test(n) ? 30 : 0) + (/google/.test(n) ? 12 : 0) + (/microsoft/.test(n) ? 8 : 0) + (v.localService ? 0 : 3) + (/female|aria|jenny|svetlana|dariya|madina|emel|zira|samantha|alena|milena/.test(n) ? 2 : 0);
  };
  const candidates = lg => {
    const s = synth(); if (!s) return [];
    const all = s.getVoices().filter(v => v.lang);
    for (const k of CHAIN[lg] || [lg]) {
      const c = all.filter(v => norm(v.lang).startsWith(k));
      if (c.length) return c.sort((a, b) => score(b) - score(a));
    }
    return [];
  };
  const pickVoice = lg => {
    const c = candidates(lg), want = Ladya.me.prefs().voice;
    return (want && c.find(v => v.name === want)) || c[0] || null;
  };
  const list = lg => candidates(lg).map(v => ({ name: v.name, lang: v.lang }));
  const curLang = () => (Ladya.i18n ? Ladya.i18n.lang : 'ru');
  // Собственный узбекский голос: слова записаны заранее (js/uz-bank.json) и склеиваются в фразу.
  const UZ = (function () {
    let bank = null, loading = null, ctx = null, srcs = [], gn = null;
    const ones = ['nol', 'bir', 'ikki', 'uch', "to'rt", 'besh', 'olti', 'yetti', 'sakkiz', "to'qqiz"], tens = { 1: "o'n", 2: 'yigirma', 3: "o'ttiz", 4: 'qirq', 5: 'ellik', 6: 'oltmish', 7: 'yetmish', 8: 'sakson', 9: "to'qson" };
    const num = n => n < 10 ? ones[n] : n < 100 ? tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '') : String(n).split('').map(d => ones[+d]).join(' ');
    const load = () => loading || (loading = fetch('js/uz-bank.json').then(r => r.json()).then(j => { bank = j; }).catch(() => { bank = {}; }));
    const norm = t => String(t).toLowerCase().replace(/[ʻʼ’‘`´]/g, "'").replace(/\d+/g, m => ' ' + num(+m) + ' ');
    const plan = text => {
      const out = []; let miss = 0, tot = 0;
      norm(text).split(/([.!?…:;,]+)/).forEach(seg => {
        if (/^[.!?…:;,]+$/.test(seg)) { out.push(/[.!?…]/.test(seg) ? 0.32 : 0.14); return; }
        seg.split(/[^\p{L}\p{N}']+/u).filter(Boolean).forEach(w => { tot++; if (bank[w]) out.push(w); else { miss++; } });
      });
      return { out, ok: tot > 0 && miss / tot <= 0.34 };
    };
    const buf = async w => {
      if (!bank[w]) return null;
      if (typeof bank[w] === 'string') { const b = Uint8Array.from(atob(bank[w]), c => c.charCodeAt(0)).buffer; try { bank[w] = await ctx.decodeAudioData(b); } catch (e) { bank[w] = null; } }
      return bank[w];
    };
    const gain = () => { if (!gn) { gn = ctx.createGain(); gn.gain.value = 0.55; const c = ctx.createDynamicsCompressor(); gn.connect(c); c.connect(ctx.destination); } return gn; };
    const stop = () => { srcs.forEach(s => { try { s.stop(); } catch (e) { } }); srcs = []; };
    // true — озвучено своим голосом
    const speak = async (text, rate) => {
      try {
        await load(); if (!bank || !Object.keys(bank).length) return false;
        const pl = plan(text); if (!pl.ok) return false;
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
        stop();
        const bufs = []; for (const w of pl.out) bufs.push(typeof w === 'number' ? w : await buf(w));
        let t = ctx.currentTime + 0.05; const r = Math.max(0.7, Math.min(1.3, rate * 0.92));
        bufs.forEach(b => {
          if (typeof b === 'number') { t += b / r; return; }
          if (!b) return;
          const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = r; s.connect(gain()); s.start(t); srcs.push(s); t += b.duration / r + 0.06;
        });
        return true;
      } catch (e) { return false; }
    };
    return { speak, stop, plan: t => { return load().then(() => plan(t)); } };
  })();
  const say = async (text, force) => {
    if ((!force && muted0()) || !text) return;
    const I = Ladya.i18n, lg = curLang(); if (I) text = I.tr(text);
    if (lg === 'uz' && !tts) {
      const c = candidates('uz'), native = c[0] && norm(c[0].lang).startsWith('uz');
      if (!native && await UZ.speak(text, rate())) return;
    }
    if (tts) {
      try { await tts.speak(text, { language: lg, rate: Math.max(0.7, Math.min(1.5, rate() * 0.95)) }); return; } catch (e) { if (e && (e.code === 'not_granted')) tts = null; else return; }
    }
    const s = synth(); if (!s) return;
    try {
      s.cancel();
      const v = pickVoice(lg);
      const parts = String(text).replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+/).filter(Boolean);
      parts.forEach(t => {
        const u = new SpeechSynthesisUtterance(t);
        u.lang = v ? v.lang : (I ? I.speechLang() : 'ru-RU'); if (v) u.voice = v;
        u.rate = Math.max(0.6, Math.min(1.6, rate() * 0.95)); u.pitch = 1.04; u.volume = 1;
        s.speak(u);
      });
    } catch (e) { }
  };
  const stop = () => { try { UZ.stop(); } catch (e) { } try { tts && tts.stop(); } catch (e) { } try { synth() && synth().cancel(); } catch (e) { } };
  const setMuted = m => { Ladya.me.setPref('sound', !m); if (m) stop(); cbs.forEach(f => f(m)); };
  try { const s = synth(); if (s && s.addEventListener) s.addEventListener('voiceschanged', () => cbs.forEach(f => f(muted0()))); } catch (e) { }
  return { say, stop, uz: UZ, isMuted: muted0, setMuted, list, current: () => { const v = pickVoice(curLang()); return v ? v.name : ''; }, onMute: f => cbs.push(f), available: () => !!tts || !!synth() };
})();

Ladya.net = (function () {
  let P = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const init = () => {
    if (window.claude && window.claude.use) return claudeInit();
    if (Ladya.fb) return Ladya.fb.session();
    return Promise.resolve(null);
  };
  const claudeInit = () => P || (P = (async () => {
    const timeout = new Promise(r => setTimeout(() => r(null), 20000));
    const both = Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const r = await Promise.race([both, timeout]);
    if (!r || !r[0] || !r[1]) return null;
    const [db, user] = r;
    let me = null; try { me = await user.id(); } catch (e) { }
    if (!me) return null;
    let canWrite = null; try { canWrite = await user.can('data.write'); } catch (e) { }
    return { db, user, me, canWrite };
  })());
  const names = async ids => {
    const n = await init(); const out = {};
    if (!n) return out;
    try { const ps = await n.user.profiles(ids.filter(Boolean)); for (const id of ids) if (id) out[id] = (ps[id] && ps[id].name) || 'Игрок'; } catch (e) { for (const id of ids) out[id] = 'Игрок'; }
    return out;
  };
  const GAMES = { chess: 'Шахматы', checkers: 'Шашки', sudoku: 'Судоку', ships: 'Морской бой', ttt: 'Крестики-нолики', nardy: 'Нарды', durak: 'Дурак', penalty: 'Пенальти' };
  // статистика игрока: players/<id> = { stats: { chess: { cpu: {w,l,d}, online: {...}, local: {...} } }, seen: [matchIds] }
  let queue = Promise.resolve();
  const toast = t => { const tt = Ladya.i18n ? Ladya.i18n.tr(t) : t; document.querySelectorAll('.toast').forEach(x => { if (x.textContent === tt) x.remove(); }); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = Ladya.i18n ? Ladya.i18n.tr(t) : t; document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 3600); setTimeout(() => d.remove(), 4200); };
  const RANKS = [[0, 'Новичок'], [40, 'Любитель'], [100, 'Разрядник'], [200, 'Кандидат в мастера'], [350, 'Мастер'], [600, 'Гроссмейстер']];
  const rankIdx = v => RANKS.reduce((r, x, i) => v >= x[0] ? i : r, 0);
  const rank = v => { let r = RANKS[0][1]; for (const x of RANKS) if (v >= x[0]) r = x[1]; return r; };
  const record = (game, mode, res, matchId, opts) => {
    if (!matchId || !(Ladya.load('ladya-seen') || []).includes(matchId)) { Ladya.me.record(game, mode, res); if (matchId) Ladya.store('ladya-seen', (Ladya.load('ladya-seen') || []).concat(matchId).slice(-300)); }
    queue = queue.then(async () => {
      const n = await init(); if (!n) return;
      let delta = 0, total = 0;
      const ref = n.db.doc('players/' + n.me);
      try {
        const snap = await ref.get();
        const cur = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : { stats: {}, seen: [] };
        cur.stats = cur.stats || {}; cur.seen = cur.seen || [];
        if (matchId && cur.seen.includes(matchId)) return;
        const g = cur.stats[game] = cur.stats[game] || {};
        const m = g[mode] = g[mode] || { w: 0, l: 0, d: 0 };
        m[res] = (m[res] || 0) + 1;
        if (matchId) { cur.seen.push(matchId); cur.seen = cur.seen.slice(-200); }
        const rated = opts && opts.rated !== undefined ? opts.rated : (mode === 'online' && ['chess', 'checkers', 'nardy'].includes(game));
        if (rated) {
          delta = res === 'w' ? (opts && opts.mate ? 10 : 8) : res === 'l' ? -8 : 0;
          cur.points = cur.points || {};
          const old = cur.points[game] || 0; cur.points[game] = Math.max(0, old + delta); delta = cur.points[game] - old; total = cur.points[game];
        }
        if (delta) { const dk = Ladya.friends ? Ladya.friends.dayKey() : new Date().toISOString().slice(0, 10); cur.tp = cur.tp || {}; cur.tp[dk] = (cur.tp[dk] || 0) + delta; Object.keys(cur.tp).sort().slice(0, -14).forEach(k => delete cur.tp[k]); }
        cur.updated = Date.now(); cur.nick = Ladya.me.me() ? Ladya.me.me().nick : (cur.nick || null);
        await ref.set(cur);
        if (delta) toast((delta > 0 ? '+' : '') + delta + ' очков рейтинга. Всего: ' + total);
        else if (rated) toast('Ничья: очки рейтинга не меняются. Всего: ' + total);
      } catch (e) { }
    });
    return queue;
  };

  // приглашение по ссылке: ?m=<id партии>&g=<игра>
  const INV = (() => { try { const q = new URLSearchParams(location.search), m = q.get('m'), g = q.get('g'); if (m && g && /^[\w-]{6,40}$/.test(m)) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { } return { m, g, g0: g, nav: true }; } } catch (e) { } return null; })();
  if (INV && Ladya.fb) Ladya.fb.on(() => { if (INV.nav && Ladya.fb.user() && Ladya.fb.profile()) { INV.nav = false; if (location.hash !== '#' + INV.g0) location.hash = INV.g0; } });
  const inviteUrl = (g, id) => location.origin + location.pathname + '?g=' + g + '&m=' + id + '#' + g;

  // лобби для игры онлайн
  function lobby(el, game, hooks) {
    let n = null, unsubList = null, unsubMatch = null, matchId = null, list = [];
    const offMsg0 = () => Ladya.fb ? '<p class="note">Чтобы играть с другом онлайн, <a href="#account">войдите в аккаунт или зарегистрируйтесь</a>. Пока можно играть вдвоём за одним экраном.</p>'
      : window.claude && window.claude.use ? '<p class="note">Игра с другом онлайн работает, когда вы вошли в Claude. Пока можно играть вдвоём за одним экраном.</p>'
      : '<p class="note">Игра онлайн включится, когда к сайту подключат сервер. Пока можно играть вдвоём за одним экраном.</p>';
    const offMsg = () => (INV && INV.g === game && Ladya.fb) ? '<p class="note"><b>Вас пригласили сыграть!</b> <a href="#account">Войдите или зарегистрируйтесь</a>, и вы сразу попадёте в партию.</p>' : offMsg0();
    const start = () => { el.innerHTML = '<p class="note">Подключаюсь к аккаунту…</p>'; init().then(async x => {
      n = x;
      if (!n) { el.innerHTML = offMsg(); return; }
      if (Ladya.fb && Ladya.fb.profile() && Ladya.fb.profile().banned) { el.innerHTML = '<p class="note">Аккаунт заблокирован администратором. Игра онлайн недоступна.</p>'; return; }
      if (n.canWrite === false) { el.innerHTML = '<p class="note">У вас доступ только на просмотр. Попросите владельца сайта дать вам права «Участник», чтобы играть онлайн.</p>'; return; }
      if (INV && INV.g === game) { const iv = { m: INV.m }; INV.g = null; try { const r = n.db.doc('matches/' + iv.m), sn = await r.get(), d = sn.exists ? sn.data() : null; if (d) { if (!d.b && d.a !== n.me && d.status === 'open') { await r.update({ b: n.me, bn: Ladya.me.me() ? Ladya.me.me().nick : null, status: 'active', updated: Date.now() }); } if (d.a === n.me || d.b === n.me || (!d.b && d.status === 'open')) open(iv.m); } } catch (e) { } }
      const t = setTimeout(() => { if (!list.length) draw('Не удаётся загрузить список партий. Проверьте соединение.'); }, 10000);
      unsubList = n.db.collection('matches').where('game', '==', game).onSnapshot(async snap => {
        clearTimeout(t);
        const day = Date.now() - 3 * 864e5;
        list = snap.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(m => (m.updated || 0) > day && m.status !== 'cancel');
        draw();
      }, () => { clearTimeout(t); draw('Список партий недоступен.'); });
      draw();
    }); };
    start();
    if (Ladya.fb) { let was = !!Ladya.fb.user(); Ladya.fb.on(() => { const now = !!Ladya.fb.user(); if (now !== was) { was = now; if (unsubList) unsubList(); if (unsubMatch) unsubMatch(); unsubList = unsubMatch = null; matchId = null; list = []; n = null; start(); } }); }
    let keepNote = '';
    const draw = async (err0) => {
      if (!n) return;
      if (err0) keepNote = err0; const err = err0 || keepNote;
      const ids = [...new Set(list.flatMap(m => [m.a, m.b]))];
      const nm = await names(ids); if (!n) return;
      for (const m of list) { if (m.an) nm[m.a] = String(m.an).slice(0, 20); if (m.bn && m.b) nm[m.b] = String(m.bn).slice(0, 20); }
      const mine = list.filter(m => (m.a === n.me || m.b === n.me) && m.status !== 'over');
      const waits = mine.filter(m => !m.b && m.a === n.me && m.status === 'open').sort((a, b) => (b.updated || 0) - (a.updated || 0));
      const wait = waits[0];
      waits.slice(1).forEach(m => { n.db.doc('matches/' + m.id).update({ status: 'cancel', updated: Date.now() }).catch(() => { }); });   // старые пустые партии убираем сами
      const playing = mine.filter(m => m.b);
      const open = list.filter(m => m.status === 'open' && m.a !== n.me && !m.b && !Ladya.safety.isBlocked(m.a));
      const done = list.filter(m => (m.a === n.me || m.b === n.me) && m.status === 'over').sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 2);
      const tcl = m => m.tc && +m.tc.base ? ` <small class="tcl">${Math.round(+m.tc.base / 6000) / 10}+${Math.round(+m.tc.inc / 1000)}</small>` : '';
      const vs = m => m.a === n.me ? esc(nm[m.b] || 'соперник') : esc(nm[m.a] || 'соперник');
      const row = (txt, btns, on) => `<div class="lrow${on ? ' on' : ''}"><span class="ln">${txt}</span><span class="lbtns">${btns}</span></div>`;
      const btn = (a, id, label, ghost) => `<button class="mini-btn${ghost ? ' ghost' : ''}" data-a="${a}" data-id="${esc(id)}">${label}</button>`;
      el.innerHTML = `${err ? `<p class="note">${esc(err)}</p>` : ''}
        ${wait ? `<div class="lcard"><b>Ждём друга…</b><p class="note">Отправьте ему ссылку на партию. Когда он зайдёт, игра начнётся сама.${tcl(wait)}</p><div class="lbtns"><button class="btn" data-a="invite" data-id="${esc(wait.id)}">Отправить ссылку</button>${wait.id === matchId ? '' : btn('open', wait.id, 'Открыть')}${btn('cancel', wait.id, 'Отменить', true)}</div></div>`
          : `<button class="btn" data-a="invite-new">Пригласить друга</button><p class="note">Отправьте ссылку другу, и он сразу попадёт в вашу партию. ${esc(hooks.note || 'Победа +8, мат +10, поражение −8.')}</p>`}
        ${playing.length ? `<b class="lh">Идущие партии</b>${playing.map(m => row('Вы — ' + vs(m) + tcl(m), m.id === matchId ? '<small>открыта</small>' : btn('open', m.id, 'Открыть'), m.id === matchId)).join('')}` : ''}
        ${open.length ? `<b class="lh">Ждут соперника</b>${open.slice(0, 5).map(m => row(esc(nm[m.a] || 'Игрок') + tcl(m), btn('join', m.id, 'Играть'))).join('')}` : ''}
        ${done.length ? `<b class="lh">Недавние</b>${done.map(m => row('Вы — ' + vs(m), btn('open', m.id, 'Смотреть'))).join('')}` : ''}`;
    };
    const chatBox = document.createElement('div'); chatBox.className = 'mchat'; chatBox.hidden = true; el.insertAdjacentElement('afterend', chatBox);
    const oppBox = document.createElement('div'); oppBox.className = 'oppbox'; oppBox.hidden = true; el.insertAdjacentElement('afterend', oppBox);
    let oppId = null, oppData = null;
    const drawOpp = async m => {
      const part = n && (m.a === n.me || m.b === n.me), opp = part ? (m.a === n.me ? m.b : m.a) : null;
      if (!opp || !Ladya.profile) { oppBox.hidden = true; oppId = null; return; }
      if (opp !== oppId) { oppId = opp; oppData = null; try { oppData = await Ladya.profile.get(opp); } catch (e) { } }
      if (oppId === opp && oppData) { oppBox.hidden = false; oppBox.innerHTML = Ladya.profile.mini(oppData, opp); }
    };
    let lastM = null, lastN = null;
    Ladya.safety.onChange(() => { if (!n) return; draw(); if (lastM && !chatBox.hidden) drawChat(lastM, lastN); });
    const drawChat = (m, nm) => {
      lastM = m; lastN = nm; const part = n && (m.a === n.me || m.b === n.me);
      if (!part || !m.b) { chatBox.hidden = true; return; }
      const opp = m.a === n.me ? m.b : m.a, muted = Ladya.safety.isBlocked(opp);
      const act = m.status === 'active', chat = (m.chat || []).filter(x => x.u === n.me || !muted).slice(-40), keep = chatBox.querySelector('input') ? chatBox.querySelector('input').value : '';
      const oppDraw = m.draw && m.draw !== n.me, myDraw = m.draw === n.me;
      chatBox.hidden = false;
      chatBox.innerHTML = `<b class="lh">Чат партии</b>
        ${act ? (oppDraw ? '<div class="drawoffer">Соперник предлагает ничью <button class="mini-btn" data-c="accept">Принять</button><button class="mini-btn ghost" data-c="decline">Отказать</button></div>' : myDraw ? '<p class="note">Вы предложили ничью. Ждём ответа.</p>' : '<button class="mini-btn" data-c="offer">Предложить ничью</button>') : ''}
        <div class="msgs" role="log">${chat.length ? chat.map(x => `<p${x.u === n.me ? ' class="mine"' : ''}><b>${x.u === n.me ? 'Вы' : esc((nm && nm[x.u]) || 'Соперник')}:</b> ${esc(x.x)}</p>`).join('') : '<p class="note">Сообщений пока нет.</p>'}</div>
        ${muted ? '<p class="note">Вы заблокировали этого игрока: его сообщения скрыты.</p>' : ''}${Ladya.safety.bar(opp, (nm && nm[opp]) || '')}
        <form class="cform"${muted ? ' hidden' : ''}><input maxlength="200" placeholder="Написать сопернику" aria-label="Сообщение" autocomplete="off" value="${esc(keep)}"><button class="mini-btn" type="submit">Отправить</button><span class="qk"><button type="button" class="mini-btn ghost" data-q="Хорошая игра!">Хорошая игра!</button><button type="button" class="mini-btn ghost" data-q="Удачи!">Удачи!</button></span></form>`;
      const ms = chatBox.querySelector('.msgs'); if (ms) ms.scrollTop = ms.scrollHeight;
    };
    const say = async x => { x = String(x || '').trim().slice(0, 200); if (!x || !lastM || !n || !await Ladya.safety.terms() || !lastM) return; const c = (lastM.chat || []).concat({ u: n.me, x, t: Date.now() }).slice(-60); lastM = Object.assign({}, lastM, { chat: c }); api.push({ chat: c }); };
    chatBox.addEventListener('submit', e => { e.preventDefault(); const i = chatBox.querySelector('input'); say(i.value); i.value = ''; });
    chatBox.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !lastM || !n) return;
      if (b.dataset.q) return say(b.dataset.q);
      const c = b.dataset.c;
      if (c === 'offer') api.push({ draw: n.me });
      else if (c === 'decline') api.push({ draw: null });
      else if (c === 'accept' && lastM.status === 'active') api.push({ draw: null, status: 'over', result: { win: null, why: 'по согласию' } });
    });
    const open = id => {
      if (unsubMatch) unsubMatch();
      matchId = id; draw();
      unsubMatch = n.db.doc('matches/' + id).onSnapshot(async s => {
        if (!s.exists) return;
        const m = Object.assign({ id }, s.data());
        const nm = await names([m.a, m.b]); if (!n) return;
        if (m.an) nm[m.a] = String(m.an).slice(0, 20); if (m.bn && m.b) nm[m.b] = String(m.bn).slice(0, 20);
        Ladya.safety.setCtx(u => (lastM && (lastM.a === u || lastM.b === u)) ? { match: lastM.id || '', chat: (lastM.chat || []).filter(c => c.u === u).slice(-10).map(c => c.x).join('\n') } : null);
        drawChat(m, nm); drawOpp(m);
        hooks.onMatch(m, { me: n.me, names: nm });
      }, () => { });
    };
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b || !n) return;
      const a = b.dataset.a, id = b.dataset.id;
      if (a !== 'invite' && a !== 'invite-new') keepNote = '';
      b.disabled = true;
      try {
        if (a === 'create') {
          const ref = n.db.collection('matches').doc();
          const nick = Ladya.me.me() ? Ladya.me.me().nick : null;
          await ref.set(Object.assign({ game, a: n.me, an: nick, b: null, status: 'open', moves: [], created: Date.now(), updated: Date.now(), result: null }, hooks.extra ? hooks.extra() : {}));
          open(ref.id);
        } else if (a === 'cancel') {
          await n.db.doc('matches/' + id).update({ status: 'cancel', updated: Date.now() });
          if (matchId === id) { if (unsubMatch) unsubMatch(); unsubMatch = null; matchId = null; chatBox.hidden = true; oppBox.hidden = true; oppId = null; }
          draw();
        } else if (a === 'invite-new') {
          const ref = n.db.collection('matches').doc(), nick = Ladya.me.me() ? Ladya.me.me().nick : null, u = inviteUrl(game, ref.id);
          const sh = navigator.share ? navigator.share({ title: 'Ладья', text: 'Давай сыграем партию в Ладье!', url: u }).catch(() => { }) : null;
          await ref.set(Object.assign({ game, a: n.me, an: nick, b: null, status: 'open', moves: [], created: Date.now(), updated: Date.now(), result: null }, hooks.extra ? hooks.extra() : {}));
          open(ref.id);
          if (sh) await sh; else { draw('Ссылка скопирована. Отправьте её другу, и он сразу попадёт в партию: ' + u); try { navigator.clipboard.writeText(u).catch(() => { }); } catch (e) { } }
        } else if (a === 'join') {
          const ref = n.db.doc('matches/' + id);
          const lease = await ref.acquire({ holder: n.me, ttlMs: 4000 });
          if (!lease.acquired) { b.disabled = false; return draw('Эту партию уже кто-то занимает. Выберите другую.'); }
          const s = await ref.get(); const d = s.exists ? s.data() : null;
          if (!d || d.b) return draw('Эту партию уже заняли.');
          await ref.update({ b: n.me, bn: Ladya.me.me() ? Ladya.me.me().nick : null, status: 'active', updated: Date.now() });
          open(id);
        } else if (a === 'open') open(id);
        else if (a === 'invite') {
          const u = inviteUrl(game, id), txt = 'Давай сыграем партию в Ладье!';
          if (navigator.share) { try { await navigator.share({ title: 'Ладья', text: txt, url: u }); b.disabled = false; return; } catch (e) { if (e && e.name === 'AbortError') { b.disabled = false; return; } } }
          draw('Ссылка на партию скопирована. Отправьте её другу: ' + u);
          try { navigator.clipboard.writeText(u).catch(() => { }); } catch (e) { }
        }
      } catch (err) { draw(err && err.code === 'permission-denied' && /^invite-new|create$/.test(a) ? 'Сервер не разрешил создать партию. Если вы владелец сайта, обновите правила Firestore из файла firestore.rules.' : 'Не получилось: ' + ((err && err.code) || 'ошибка сети')); }
    });
    const api = {
      async push(patch) { if (!n || !matchId) return; try { await n.db.doc('matches/' + matchId).update(Object.assign({ updated: Date.now() }, patch)); } catch (e) { hooks.onError && hooks.onError(e); } },
      leave() { if (unsubMatch) unsubMatch(); unsubMatch = null; matchId = null; chatBox.hidden = true; oppBox.hidden = true; oppId = null; draw(); },
      current: () => matchId,
      me: () => n && n.me
    };
    return api;
  }

  // облачный профиль Claude: таблица лучших для игры онлайн
  function cloud(el) {
    let off = null;
    const go = () => init().then(async n => {
      if (off) { off(); off = null; }
      if (!n) { el.innerHTML = Ladya.fb ? '' : '<h3>Игра онлайн</h3><p class="note">Игра с другом по сети и общая таблица лучших включаются, когда к сайту подключён сервер. Аккаунт и настройки выше работают и без него.</p>'; return; }
      let all = [];
      const render = async () => {
        const nm = await names(all.map(p => p.id));
        for (const p of all) if (p.nick) nm[p.id] = String(p.nick).slice(0, 20);
        const pt = (p, g) => (p.points && p.points[g]) || 0, tot = p => pt(p, 'chess') + pt(p, 'checkers') + pt(p, 'football') + pt(p, 'nardy');
        const board = (title, fn, ranks) => { const r = all.map(p => ({ p, v: fn(p) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 10); return `<h3>${title}</h3>` + (r.length ? `<ol class="leader">${r.map(x => `<li${x.p.id === n.me ? ' class="me"' : ''}><span><button class="plink" data-uid="${esc(x.p.id)}">${esc(nm[x.p.id] || 'Игрок')}</button>${x.p.id === n.me ? ' (вы)' : ''}${ranks ? ' · <small>' + esc(rank(x.v)) + '</small>' : ''}${Ladya.profile ? ' <small>🏆 ' + Ladya.profile.compute(x.p).cups + '</small>' : ''}</span><b>${x.v}</b></li>`).join('')}</ol>` : '<p class="note">Пока никто не набрал очков.</p>'); };
        el.innerHTML = `<p class="note">Нажмите на имя игрока, чтобы открыть его профиль. Очки рейтинга: победа +8, победа матом +10, поражение −8, ничья 0. Считаются партии онлайн с живым соперником в шахматах, шашках и нардах и футбол против компьютера (средний и сильный уровень). В нардах победа марсом тоже +10.</p>${board('Общий рейтинг', tot, true)}${board('Шахматы', p => pt(p, 'chess'), true)}${board('Шашки', p => pt(p, 'checkers'), true)}${board('Нарды', p => pt(p, 'nardy'), true)}${board('Футбол', p => pt(p, 'football'), true)}`;
      };
      off = n.db.collection('players').onSnapshot(s => { all = s.docs.map(d => Object.assign({ id: d.id }, d.data())); render(); }, () => render());
    });
    go();
    if (Ladya.fb) { let was = !!Ladya.fb.user(); Ladya.fb.on(() => { const now = !!Ladya.fb.user(); if (now !== was) { was = now; go(); } }); }
  }
  return { init, names, record, lobby, cloud, esc, rank, rankIdx, toast, inviteFor: g => !!(INV && INV.g === g) };
})();
