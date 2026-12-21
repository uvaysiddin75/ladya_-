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
  const say = async (text, force) => {
    if ((!force && muted0()) || !text) return;
    const I = Ladya.i18n, lg = curLang(); if (I) text = I.tr(text);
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
  const stop = () => { try { tts && tts.stop(); } catch (e) { } try { synth() && synth().cancel(); } catch (e) { } };
  const setMuted = m => { Ladya.me.setPref('sound', !m); if (m) stop(); cbs.forEach(f => f(m)); };
  try { const s = synth(); if (s && s.addEventListener) s.addEventListener('voiceschanged', () => cbs.forEach(f => f(muted0()))); } catch (e) { }
  return { say, stop, isMuted: muted0, setMuted, list, current: () => { const v = pickVoice(curLang()); return v ? v.name : ''; }, onMute: f => cbs.push(f), available: () => !!tts || !!synth() };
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
        cur.updated = Date.now(); cur.nick = Ladya.me.me() ? Ladya.me.me().nick : (cur.nick || null);
        await ref.set(cur);
      } catch (e) { }
    });
    return queue;
  };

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
      const row = (m, btn) => `<div class="lrow${m.id === matchId ? ' on' : ''}"><span>${m.a === n.me ? 'Вы' : esc(nm[m.a])} — ${m.b ? (m.b === n.me ? 'вы' : esc(nm[m.b])) : '<i>ждём соперника</i>'}${tcl(m)}</span>${btn}</div>`;
      el.innerHTML = `${err ? `<p class="note">${esc(err)}</p>` : ''}
        <button class="btn" data-a="create">Создать партию</button>
        <p class="note">Создайте партию, и друг увидит её здесь у себя. ${Ladya.fb ? 'Отправьте другу ссылку на сайт: ему нужно зарегистрироваться и открыть этот же режим.' : 'Чтобы друг мог зайти, поделитесь сайтом через кнопку «Поделиться» с правами «Участник».'}</p>
        ${mine.length ? `<b class="lh">Ваши партии</b>${mine.map(m => row(m, m.id === matchId ? '<small>открыта</small>' : `<button class="mini-btn" data-a="open" data-id="${esc(m.id)}">Открыть</button>`)).join('')}` : ''}
        <b class="lh">Ждут соперника</b>${open.length ? open.map(m => row(m, `<button class="mini-btn" data-a="join" data-id="${esc(m.id)}">Играть</button>`)).join('') : '<p class="note">Пока никто не ждёт. Создайте партию сами.</p>'}
        ${done.length ? `<b class="lh">Недавние</b>${done.map(m => row(m, `<button class="mini-btn" data-a="open" data-id="${esc(m.id)}">Смотреть</button>`)).join('')}` : ''}`;
    };
    const open = id => {
      if (unsubMatch) unsubMatch();
      matchId = id; draw();
      unsubMatch = n.db.doc('matches/' + id).onSnapshot(async s => {
        if (!s.exists) return;
        const m = Object.assign({ id }, s.data());
        const nm = await names([m.a, m.b]);
        if (m.an) nm[m.a] = String(m.an).slice(0, 20); if (m.bn && m.b) nm[m.b] = String(m.bn).slice(0, 20);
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
      } catch (err) { draw('Не получилось: ' + ((err && err.code) || 'ошибка сети')); }
    });
    return {
      async push(patch) { if (!n || !matchId) return; try { await n.db.doc('matches/' + matchId).update(Object.assign({ updated: Date.now() }, patch)); } catch (e) { hooks.onError && hooks.onError(e); } },
      leave() { if (unsubMatch) unsubMatch(); unsubMatch = null; matchId = null; draw(); },
      current: () => matchId,
      me: () => n && n.me
    };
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
        el.innerHTML = `<h3>Лучшие игроки</h3><p class="note">Победа над другом онлайн — 3 очка, над компьютером — 1 очко.</p>
          <ol class="leader">${top.length ? top.map(p => `<li${p.id === n.me ? ' class="me"' : ''}><span>${esc(nm[p.id] || 'Игрок')}${p.id === n.me ? ' (вы)' : ''}</span><b>${p.sc}</b></li>`).join('') : '<li><span>Пока никто не набрал очков</span></li>'}</ol>`;
      };
      off = n.db.collection('players').onSnapshot(s => { all = s.docs.map(d => Object.assign({ id: d.id }, d.data())); render(); }, () => render());
    });
    go();
    if (Ladya.fb) { let was = !!Ladya.fb.user(); Ladya.fb.on(() => { const now = !!Ladya.fb.user(); if (now !== was) { was = now; go(); } }); }
  }
  return { init, names, record, lobby, cloud, esc };
})();
