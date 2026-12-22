/* Панель администратора. Видна только тем, чей аккаунт добавлен в коллекцию admins в Firebase.
   Правила базы (firestore.rules) проверяют это на сервере, поэтому подделать панель в браузере нельзя. */
Ladya.adminPanel = function (box) {
  const F = Ladya.fb; if (!F || !box) return;
  const e = Ladya.net.esc, fmt = t => t ? new Date(t).toLocaleString() : '—';
  const WHY = { abuse: 'Оскорбления или угрозы', adult: 'Непристойное', hate: 'Вражда', private: 'Просит личные данные', nick: 'Плохой ник', other: 'Другое' };
  let vis = null, reps = [], rows = [], q = '', msg = '', loaded = false, busy = false;
  const st = () => F.store();
  const wins = p => { let w = 0, l = 0, d = 0; Object.values(p.stats || {}).forEach(s => { w += s.w || 0; l += s.l || 0; d += s.d || 0; }); return { w, l, d }; };

  async function load() {
    busy = true; msg = ''; draw();
    try {
      const [ps, pr] = await Promise.all([st().collection('players').orderBy('created', 'desc').limit(500).get(), st().collection('private').get().catch(() => null)]);
      const priv = {}; if (pr) pr.forEach(d => { priv[d.id] = d.data(); });
      rows = ps.docs.map(d => ({ id: d.id, p: d.data(), v: priv[d.id] || {} }));
      try { const vs = await st().collection('visits').limit(5000).get(); vis = {}; vs.forEach(d => { const k = d.data().d; vis[k] = (vis[k] || 0) + 1; }); } catch (e) { vis = null; }
      try { const rs = await st().collection('reports').orderBy('t', 'desc').limit(100).get(); reps = rs.docs.map(d => Object.assign({ id: d.id }, d.data())); } catch (e) { reps = null; }
      loaded = true;
    } catch (err) { msg = 'Ошибка: ' + ((err && (err.code || err.message)) || 'неизвестная'); }
    busy = false; draw();
  }
  async function act(a, id) {
    if (a === 'rdel') { try { await st().doc('reports/' + id).delete(); reps = reps.filter(r => r.id !== id); } catch (err) { msg = 'Не получилось: ' + ((err && err.code) || 'ошибка'); } draw(); return; }
    const r = rows.find(x => x.id === id); if (!r) return;
    try {
      if (a === 'ban') await st().doc('players/' + id).update({ banned: !r.p.banned });
      else if (a === 'reset') await st().doc('players/' + id).update({ stats: {} });
      else if (a === 'del') await st().doc('players/' + id).delete();
      await load();
    } catch (err) { msg = 'Не получилось: ' + ((err && (err.code || err.message)) || 'ошибка'); draw(); }
  }
  function stats() {
    const now = Date.now(), D = 864e5, act = r => Math.max(r.p.last || 0, r.v.lastLogin || 0), cnt = f => rows.filter(f).length;
    const games = rows.reduce((a, r) => { const w = wins(r.p); return a + w.w + w.l + w.d; }, 0);
    const days = []; for (let i = 13; i >= 0; i--) { const t0 = new Date(); t0.setHours(0, 0, 0, 0); const a = t0.getTime() - i * D; days.push({ a, n: cnt(r => r.p.created >= a && r.p.created < a + D) }); }
    const dk = t => new Date(t + 5 * 36e5).toISOString().slice(0, 10), td = dk(now); let wk = 0; if (vis) for (let i = 0; i < 7; i++) wk += vis[dk(now - i * D)] || 0;
    const mx = Math.max(1, ...days.map(d => d.n));
    const tile = (n, t) => `<div><b>${n}</b><span>${t}</span></div>`;
    return `<div class="ptiles adstat">${tile(rows.length, 'Всего игроков')}${tile(cnt(r => now - act(r) < 5 * 6e4), 'Сейчас в сети')}${tile(cnt(r => now - act(r) < D), 'Были за сутки')}${tile(cnt(r => now - act(r) < 7 * D), 'Были за неделю')}${tile(cnt(r => now - (r.p.created || 0) < D), 'Новых за сутки')}${tile(cnt(r => now - (r.p.created || 0) < 7 * D), 'Новых за неделю')}${tile(games, 'Сыграно партий')}${vis ? tile(vis[td] || 0, 'Посетителей сегодня') + tile(wk, 'Посетителей за неделю') : ''}</div>${vis ? '' : '<p class="note">Счётчик посетителей-гостей включится после обновления правил базы.</p>'}
      <p class="note">Регистрации за 14 дней:</p><div class="adbars" aria-hidden="true">${days.map(d => `<i title="${new Date(d.a).toLocaleDateString()}: ${d.n}" style="height:${4 + Math.round(d.n * 46 / mx)}px"></i>`).join('')}</div>`;
  }
  function draw() {
    if (!F.isAdmin()) { box.innerHTML = ''; return; }
    const ql = q.trim().toLowerCase();
    const list = rows.filter(r => !ql || (r.p.nick || '').toLowerCase().includes(ql) || (r.v.email || '').toLowerCase().includes(ql));
    box.innerHTML = `<h3>Панель администратора</h3>
      <p class="note">Здесь вы видите всех, кто зарегистрировался, и можете блокировать игроков. Пароли никому не видны. Удалить вход игрока полностью можно в консоли Firebase (Authentication → Users).</p>
      <div class="btns"><button class="btn ghost2" data-ad="load">Обновить список</button><input id="ad-q" type="search" placeholder="Поиск по нику или почте" value="${e(q)}" aria-label="Поиск по нику или почте" style="flex:1;min-width:180px;padding:10px 12px;border-radius:12px;border:2px solid #e8dccb;background:#fff;color:#1a1238"></div>
      ${msg ? `<p class="msg" role="status">${e(msg)}</p>` : ''}
      ${loaded ? stats() : ''}
      ${!loaded ? '' : reps === null ? '<p class="note">Жалобы пока не принимаются: обновите правила Firestore из файла firestore.rules.</p>' : `<h4>Жалобы: ${reps.length}</h4><div class="adlist">${reps.map(r => { const w = rows.find(x => x.id === r.who); return `<div class="adrow"><div class="adinfo"><b>${e(r.nick || '—')}</b><small>${e(WHY[r.why] || r.why)} · ${fmt(r.t)}</small>${r.note ? `<small>${e(r.note)}</small>` : ''}${r.chat ? `<small style="white-space:pre-wrap">Сообщения: ${e(r.chat)}</small>` : ''}</div><div class="adbtn">${w ? `<button class="mini-btn" data-ad="ban" data-id="${e(r.who)}">${w.p.banned ? 'Разблокировать' : 'Заблокировать'}</button>` : ''}<button class="mini-btn" data-ad="rdel" data-id="${e(r.id)}">Закрыть жалобу</button></div></div>`; }).join('')}</div>`}
      ${busy ? '<p class="note">Загружаю…</p>' : loaded ? `<p class="note">Игроков: ${rows.length}${ql ? ', найдено: ' + list.length : ''}</p>` : '<p class="note">Нажмите «Обновить список».</p>'}
      <div class="adlist">${list.map(r => { const s = wins(r.p); return `<div class="adrow${r.p.banned ? ' ban' : ''}">
        <span class="ava sm" style="background:${e(r.p.color || '#888')}">${e((r.p.nick || '?').slice(0, 1).toUpperCase())}</span>
        <div class="adinfo"><b>${e(r.p.nick || '—')}</b>${r.p.banned ? ' <em>заблокирован</em>' : ''}<small>${e(r.v.email || 'почта не записана')}</small>
        <small>Регистрация: ${fmt(r.p.created)} · Последний вход: ${fmt(r.v.lastLogin)}</small><small>Победы ${s.w} · ничьи ${s.d} · поражения ${s.l}</small></div>
        <div class="adbtn"><button class="mini-btn" data-ad="ban" data-id="${e(r.id)}">${r.p.banned ? 'Разблокировать' : 'Заблокировать'}</button><button class="mini-btn" data-ad="reset" data-id="${e(r.id)}">Сбросить статистику</button><button class="mini-btn" data-ad="del" data-id="${e(r.id)}">Удалить профиль</button></div></div>`; }).join('')}</div>`;
  }
  box.addEventListener('click', ev => {
    const b = ev.target.closest('[data-ad]'); if (!b) return;
    const a = b.dataset.ad;
    if (a === 'load') { load(); return; }
    if ((a === 'del' || a === 'reset') && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Точно?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = a === 'del' ? 'Удалить профиль' : 'Сбросить статистику'; } }, 3000); return; }
    act(a, b.dataset.id);
  });
  box.addEventListener('input', ev => { if (ev.target.id === 'ad-q') { q = ev.target.value; const pos = ev.target.selectionStart; draw(); const i = box.querySelector('#ad-q'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) { } } } });
  let was = false;
  F.on(() => { const now = F.isAdmin(); if (now !== was) { was = now; if (now) { draw(); if (!loaded) load(); } else { rows = []; loaded = false; box.innerHTML = ''; } } });
  was = F.isAdmin(); if (was) { draw(); load(); }
};
