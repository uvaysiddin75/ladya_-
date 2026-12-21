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
  const GAMES = { chess: 'Шахматы', checkers: 'Шашки', sudoku: 'Судоку', ships: 'Морской бой', ttt: 'Крестики-нолики' };
  // статистика игрока: players/<id> = { stats: { chess: { cpu: {w,l,d}, online: {...}, local: {...} } }, seen: [matchIds] }
  let queue = Promise.resolve();
  const record = (game, mode, res, matchId) => {
    if (!matchId || !(Ladya.load('ladya-seen') || []).includes(matchId)) { Ladya.me.record(game, mode, res); if (matchId) Ladya.store('ladya-seen', (Ladya.load('ladya-seen') || []).concat(matchId).slice(-300)); }
    queue = queue.then(async () => {
      const n = await init(); if (!n) return;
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
        if (mode === 'online' && matchId && (game === 'chess' || game === 'checkers')) {
          try {
            const ms = await n.db.doc('matches/' + matchId).get(), md = ms.exists ? ms.data() : null, opp = md && (md.a === n.me ? md.b : md.a);
            if (opp) {
              const os = await n.db.doc('players/' + opp).get(), od = os.exists ? os.data() : {};
              const ro = (od.rating && od.rating[game]) || 1200; cur.rating = cur.rating || {};
              const rm = cur.rating[game] || 1200, sc = res === 'w' ? 1 : res === 'd' ? 0.5 : 0, E = 1 / (1 + Math.pow(10, (ro - rm) / 400));
              const tot = (m.w || 0) + (m.l || 0) + (m.d || 0), K = tot < 30 ? 32 : 20;
              cur.rating[game] = Math.max(100, Math.round(rm + K * (sc - E)));
            }
          } catch (e) { }
        }
        cur.updated = Date.now(); cur.nick = Ladya.me.me() ? Ladya.me.me().nick : (cur.nick || null);
        await ref.set(cur);
      } catch (e) { }
    });
    return queue;
  };

  // приглашение по ссылке: ?m=<id партии>&g=<игра>
  const INV = (() => { try { const q = new URLSearchParams(location.search), m = q.get('m'), g = q.get('g'); if (m && g && /^[\w-]{6,40}$/.test(m)) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { } return { m, g }; } } catch (e) { } return null; })();
  const inviteUrl = (g, id) => location.origin + location.pathname + '?g=' + g + '&m=' + id + '#' + g;

  // лобби для игры онлайн
  function lobby(el, game, hooks) {
    let n = null, unsubList = null, unsubMatch = null, matchId = null, list = [];
    const offMsg = () => Ladya.fb ? '<p class="note">Чтобы играть с другом онлайн, <a href="#account">войдите в аккаунт или зарегистрируйтесь</a>. Пока можно играть вдвоём за одним экраном.</p>'
      : window.claude && window.claude.use ? '<p class="note">Игра с другом онлайн работает, когда вы вошли в Claude. Пока можно играть вдвоём за одним экраном.</p>'
      : '<p class="note">Игра онлайн включится, когда к сайту подключат сервер. Пока можно играть вдвоём за одним экраном.</p>';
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
    const draw = async (err) => {
      if (!n) return;
      const ids = [...new Set(list.flatMap(m => [m.a, m.b]))];
      const nm = await names(ids);
      for (const m of list) { if (m.an) nm[m.a] = String(m.an).slice(0, 20); if (m.bn && m.b) nm[m.b] = String(m.bn).slice(0, 20); }
      const mine = list.filter(m => (m.a === n.me || m.b === n.me) && m.status !== 'over');
      const open = list.filter(m => m.status === 'open' && m.a !== n.me);
      const done = list.filter(m => (m.a === n.me || m.b === n.me) && m.status === 'over').slice(-3);
      const tcl = m => m.tc && +m.tc.base ? ` <small class="tcl">${Math.round(+m.tc.base / 6000) / 10}+${Math.round(+m.tc.inc / 1000)}</small>` : '';
      const row = (m, btn) => `<div class="lrow${m.id === matchId ? ' on' : ''}"><span>${m.a === n.me ? 'Вы' : esc(nm[m.a])} — ${m.b ? (m.b === n.me ? 'вы' : esc(nm[m.b])) : '<i>ждём соперника</i>'}${tcl(m)}</span>${!m.b && m.a === n.me ? `<button class="mini-btn" data-a="invite" data-id="${esc(m.id)}">Пригласить друга</button>` : ''}${btn}</div>`;
      el.innerHTML = `${err ? `<p class="note">${esc(err)}</p>` : ''}
        <button class="btn" data-a="create">Создать партию</button>
        <p class="note">Создайте партию, и друг увидит её здесь у себя. ${Ladya.fb ? 'Отправьте другу ссылку на сайт: ему нужно зарегистрироваться и открыть этот же режим.' : 'Чтобы друг мог зайти, поделитесь сайтом через кнопку «Поделиться» с правами «Участник».'}</p>
        ${mine.length ? `<b class="lh">Ваши партии</b>${mine.map(m => row(m, m.id === matchId ? '<small>открыта</small>' : `<button class="mini-btn" data-a="open" data-id="${esc(m.id)}">Открыть</button>`)).join('')}` : ''}
        <b class="lh">Ждут соперника</b>${open.length ? open.map(m => row(m, `<button class="mini-btn" data-a="join" data-id="${esc(m.id)}">Играть</button>`)).join('') : '<p class="note">Пока никто не ждёт. Создайте партию сами.</p>'}
        ${done.length ? `<b class="lh">Недавние</b>${done.map(m => row(m, `<button class="mini-btn" data-a="open" data-id="${esc(m.id)}">Смотреть</button>`)).join('')}` : ''}`;
    };
    const chatBox = document.createElement('div'); chatBox.className = 'mchat'; chatBox.hidden = true; el.insertAdjacentElement('afterend', chatBox);
    let lastM = null;
    const drawChat = (m, nm) => {
      lastM = m; const part = n && (m.a === n.me || m.b === n.me);
      if (!part || !m.b) { chatBox.hidden = true; return; }
      const act = m.status === 'active', chat = (m.chat || []).slice(-40), keep = chatBox.querySelector('input') ? chatBox.querySelector('input').value : '';
      const oppDraw = m.draw && m.draw !== n.me, myDraw = m.draw === n.me;
      chatBox.hidden = false;
      chatBox.innerHTML = `<b class="lh">Чат партии</b>
        ${act ? (oppDraw ? '<div class="drawoffer">Соперник предлагает ничью <button class="mini-btn" data-c="accept">Принять</button><button class="mini-btn ghost" data-c="decline">Отказать</button></div>' : myDraw ? '<p class="note">Вы предложили ничью. Ждём ответа.</p>' : '<button class="mini-btn" data-c="offer">Предложить ничью</button>') : ''}
        <div class="msgs" role="log">${chat.length ? chat.map(x => `<p${x.u === n.me ? ' class="mine"' : ''}><b>${x.u === n.me ? 'Вы' : esc((nm && nm[x.u]) || 'Соперник')}:</b> ${esc(x.x)}</p>`).join('') : '<p class="note">Сообщений пока нет.</p>'}</div>
        <form class="cform"><input maxlength="200" placeholder="Написать сопернику" aria-label="Сообщение" autocomplete="off" value="${esc(keep)}"><button class="mini-btn" type="submit">Отправить</button><span class="qk"><button type="button" class="mini-btn ghost" data-q="Хорошая игра!">Хорошая игра!</button><button type="button" class="mini-btn ghost" data-q="Удачи!">Удачи!</button></span></form>`;
      const ms = chatBox.querySelector('.msgs'); if (ms) ms.scrollTop = ms.scrollHeight;
    };
    const say = x => { x = String(x || '').trim().slice(0, 200); if (!x || !lastM || !n) return; const c = (lastM.chat || []).concat({ u: n.me, x, t: Date.now() }).slice(-60); lastM = Object.assign({}, lastM, { chat: c }); api.push({ chat: c }); };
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
        const nm = await names([m.a, m.b]);
        if (m.an) nm[m.a] = String(m.an).slice(0, 20); if (m.bn && m.b) nm[m.b] = String(m.bn).slice(0, 20);
        drawChat(m, nm);
        hooks.onMatch(m, { me: n.me, names: nm });
      }, () => { });
    };
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b || !n) return;
      const a = b.dataset.a, id = b.dataset.id;
      b.disabled = true;
      try {
        if (a === 'create') {
          const ref = n.db.collection('matches').doc();
          const nick = Ladya.me.me() ? Ladya.me.me().nick : null;
          await ref.set(Object.assign({ game, a: n.me, an: nick, b: null, status: 'open', moves: [], created: Date.now(), updated: Date.now(), result: null }, hooks.extra ? hooks.extra() : {}));
          open(ref.id);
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
          try { await navigator.clipboard.writeText(u); } catch (e) { }
          draw('Ссылка на партию скопирована. Отправьте её другу: ' + u);
        }
      } catch (err) { draw('Не получилось: ' + ((err && err.code) || 'ошибка сети')); }
    });
    const api = {
      async push(patch) { if (!n || !matchId) return; try { await n.db.doc('matches/' + matchId).update(Object.assign({ updated: Date.now() }, patch)); } catch (e) { hooks.onError && hooks.onError(e); } },
      leave() { if (unsubMatch) unsubMatch(); unsubMatch = null; matchId = null; chatBox.hidden = true; draw(); },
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
        const score = p => { const s = p.stats || {}; let w = 0; for (const g in s) for (const m in s[g]) w += (s[g][m].w || 0) * (m === 'online' ? 3 : 1); return w; };
        const top = all.map(p => ({ id: p.id, sc: score(p) })).filter(p => p.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 10);
        const rk = (g, title) => { const r = all.filter(p => p.rating && p.rating[g]).sort((a, b) => b.rating[g] - a.rating[g]).slice(0, 10); return `<h3>${title}</h3>` + (r.length ? `<ol class="leader">${r.map(p => `<li${p.id === n.me ? ' class="me"' : ''}><span>${esc(nm[p.id] || 'Игрок')}${p.id === n.me ? ' (вы)' : ''}</span><b>${p.rating[g]}</b></li>`).join('')}</ol>` : '<p class="note">Рейтинг появится после первой партии онлайн.</p>'); };
        el.innerHTML = `<p class="note">Рейтинг Эло: все начинают с 1200. Он меняется только после партий с живыми соперниками онлайн.</p>${rk('chess', 'Рейтинг в шахматах')}${rk('checkers', 'Рейтинг в шашках')}<h3>Лучшие игроки</h3><p class="note">Победа над другом онлайн — 3 очка, над компьютером — 1 очко.</p>
          <ol class="leader">${top.length ? top.map(p => `<li${p.id === n.me ? ' class="me"' : ''}><span>${esc(nm[p.id] || 'Игрок')}${p.id === n.me ? ' (вы)' : ''}</span><b>${p.sc}</b></li>`).join('') : '<li><span>Пока никто не набрал очков</span></li>'}</ol>`;
      };
      off = n.db.collection('players').onSnapshot(s => { all = s.docs.map(d => Object.assign({ id: d.id }, d.data())); render(); }, () => render());
    });
    go();
    if (Ladya.fb) { let was = !!Ladya.fb.user(); Ladya.fb.on(() => { const now = !!Ladya.fb.user(); if (now !== was) { was = now; go(); } }); }
  }
  return { init, names, record, lobby, cloud, esc };
})();
