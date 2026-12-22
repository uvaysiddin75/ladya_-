/* Профиль игрока: звание, очки, кубки, достижения. Открывается у соперника в партии, из таблицы лидеров и на странице аккаунта. */
Ladya.profile = (function () {
  const esc = s => Ladya.net.esc(s);
  const GN = { chess: 'Шахматы', checkers: 'Шашки', football: 'Футбол', nardy: 'Нарды' };
  const ACH = [
    ['first', '🎯', 'Первая победа', 'Выиграйте любую партию', c => c.w >= 1],
    ['w10', '🥉', '10 побед', 'Одержите 10 побед', c => c.w >= 10],
    ['w50', '🥈', '50 побед', 'Одержите 50 побед', c => c.w >= 50],
    ['w100', '🥇', '100 побед', 'Одержите 100 побед', c => c.w >= 100],
    ['online1', '🌐', 'Первая партия онлайн', 'Сыграйте с живым соперником', c => c.og >= 1],
    ['online10', '🤝', 'Общительный', 'Сыграйте 10 партий онлайн', c => c.og >= 10],
    ['onlinew5', '⚔️', 'Победитель людей', 'Победите соперников онлайн 5 раз', c => c.ow >= 5],
    ['chess10', '♞', 'Шахматист', 'Сыграйте 10 партий в шахматы', c => c.gp.chess >= 10],
    ['checkers10', '⚫', 'Шашист', 'Сыграйте 10 партий в шашки', c => c.gp.checkers >= 10],
    ['football3', '⚽', 'Футболист', 'Выиграйте 3 матча в футбол', c => c.gw.football >= 3],
    ['nardy5', '🎲', 'Нардист', 'Выиграйте 5 партий в нарды', c => c.gw.nardy >= 5],
    ['durak10', '🃏', 'Не дурак', 'Выиграйте 10 партий в дурака', c => c.gw.durak >= 10],
    ['penalty5', '🧤', 'Мастер пенальти', 'Выиграйте 5 серий пенальти', c => c.gw.penalty >= 5],
    ['allround', '🎮', 'Универсал', 'Сыграйте в 5 разных игр', c => c.types >= 5],
    ['rank100', '🏅', 'Разрядник', 'Наберите 100 очков рейтинга', c => c.total >= 100],
    ['rank350', '💎', 'Мастер', 'Наберите 350 очков рейтинга', c => c.total >= 350],
    ['rank600', '👑', 'Гроссмейстер', 'Наберите 600 очков рейтинга', c => c.total >= 600],
    ['streak3', '🔥', '3 дня подряд', 'Решайте задачу дня 3 дня подряд', c => c.best >= 3],
    ['streak7', '🌋', 'Неделя подряд', 'Решайте задачу дня 7 дней подряд', c => c.best >= 7],
    ['veteran', '🕰️', 'С нами месяц', 'Будьте с Ладьёй 30 дней', c => c.days >= 30]
  ];
  const compute = p => {
    p = p || {};
    const st = p.stats || {}, c = { w: 0, l: 0, d: 0, ow: 0, ol: 0, od: 0, og: 0, gp: {}, gw: {}, types: 0 };
    for (const g in st) {
      let n = 0;
      for (const m in st[g]) {
        const x = st[g][m]; if (!x || typeof x !== 'object') continue;
        const a = x.w || 0, b = x.l || 0, d = x.d || 0; c.w += a; c.l += b; c.d += d; n += a + b + d; c.gw[g] = (c.gw[g] || 0) + a;
        if (m === 'online') { c.ow += a; c.ol += b; c.od += d; }
      }
      c.gp[g] = n; if (n > 0) c.types++;
    }
    c.og = c.ow + c.ol + c.od; c.games = c.w + c.l + c.d;
    const pt = p.points || {}; c.pts = { chess: pt.chess || 0, checkers: pt.checkers || 0, football: pt.football || 0, nardy: pt.nardy || 0 };
    c.total = c.pts.chess + c.pts.checkers + c.pts.football + c.pts.nardy;
    c.rank = Ladya.net.rank(c.total); c.rankIdx = Ladya.net.rankIdx(c.total);
    c.cups = Math.floor(c.ow / 5) + c.rankIdx;
    c.best = (p.daily && p.daily.best) || 0; c.days = p.created ? Math.floor((Date.now() - p.created) / 864e5) : 0;
    c.rate = c.games ? Math.round(c.w * 100 / c.games) : 0;
    c.ach = ACH.map(a => ({ id: a[0], icon: a[1], t: a[2], d: a[3], ok: !!a[4](c) }));
    c.got = c.ach.filter(a => a.ok).length;
    return c;
  };
  const locale = () => { const l = Ladya.i18n ? Ladya.i18n.lang : 'ru'; return l === 'uz' ? 'uz-UZ' : l === 'en' ? 'en-GB' : 'ru-RU'; };
  const since = p => { try { return p.created ? new Date(p.created).toLocaleDateString(locale(), { year: 'numeric', month: 'long', day: 'numeric' }) : ''; } catch (e) { return ''; } };
  const ava = p => `<span class="ava" style="background:${esc(p.color || '#ff5a36')}">${Ladya.rewards&&Ladya.rewards.face(p.face)||esc(String(p.nick || '?').slice(0, 1).toUpperCase())}</span>`;
  // полная карточка
  const card = (p, who) => {
    const c = compute(p);
    const games = ['chess', 'checkers', 'nardy', 'football'].map(g => `<div class="pg"><span>${GN[g]}</span><b>${c.pts[g]}</b><small>побед: ${c.gw[g] || 0}${c.gp[g] ? ' из ' + c.gp[g] : ''}</small></div>`).join('');
    return `<div class="pcard">
      <div class="phead">${ava(p)}<div><h3>${esc(p.nick || 'Игрок')}${who ? ' <small>(' + who + ')</small>' : ''}</h3><span class="tag prank">${esc(c.rank)}</span>${since(p) ? ` <small class="psince">В Ладье с ${esc(since(p))}</small>` : ''}</div></div>
      <div class="ptiles"><div><b>${c.total}</b><span>Очки рейтинга</span></div><div><b>🏆 ${c.cups}</b><span>Кубки</span></div><div><b>${c.w}</b><span>Побед</span></div><div><b>${c.rate}%</b><span>Доля побед</span></div></div>
      <div class="pline">Онлайн с людьми: побед <b>${c.ow}</b> · ничьих <b>${c.od}</b> · поражений <b>${c.ol}</b></div>
      <div class="pgames">${games}</div>
      <h4>Достижения: ${c.got} из ${c.ach.length}</h4>
      <div class="pach">${c.ach.map(a => `<div class="pa${a.ok ? ' ok' : ''}" title="${esc(a.d)}"><i>${a.icon}</i><b>${esc(a.t)}</b><small>${esc(a.d)}</small></div>`).join('')}</div>
      <p class="note">Кубок даётся за каждые 5 побед над людьми онлайн и за каждое новое звание.</p>
    </div>`;
  };
  // короткая карточка соперника
  const mini = (p, uid) => { const c = compute(p); return `<div class="omini">${ava(p)}<div class="oinfo"><b>${esc(p.nick || 'Игрок')}</b><span>${esc(c.rank)} · ${c.total} очков · 🏆 ${c.cups}</span><small>Онлайн: ${c.ow}–${c.od}–${c.ol} · достижений: ${c.got}</small></div><button class="mini-btn" data-uid="${esc(uid)}">Профиль</button></div>`; };
  const get = async uid => {
    const me = Ladya.fb && Ladya.fb.user();
    if (me && me.uid === uid && Ladya.fb.profile()) return Ladya.fb.profile();
    const n = await Ladya.net.init(); if (!n) return null;
    const s = await n.db.doc('players/' + uid).get(); return s.exists ? s.data() : null;
  };
  // окно профиля
  let box = null;
  const close = () => { if (box) { box.remove(); box = null; document.removeEventListener('keydown', onKey); } };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const open = async uid => {
    close();
    box = document.createElement('div'); box.className = 'pmodal'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div class="pbox"><button class="pclose" aria-label="Закрыть">✕</button><div class="pbody"><p class="note">Загружаю профиль…</p></div></div>';
    document.body.appendChild(box); document.addEventListener('keydown', onKey);
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('.pclose')) close(); });
    let p = null; try { p = await get(uid); } catch (e) { }
    if (!box) return;
    const me = Ladya.fb && Ladya.fb.user();
    box.querySelector('.pbody').innerHTML = p ? card(p, me && me.uid === uid ? 'вы' : '') + (Ladya.friends ? Ladya.friends.profileBtn(uid) : '') + Ladya.safety.bar(uid, p.nick) : '<p class="note">Профиль не найден.</p>';
    box.querySelector('.pclose').focus();
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-uid]'); if (b && b.dataset.uid) open(b.dataset.uid); });
  return { compute, card, mini, open, get, close, ACH };
})();
