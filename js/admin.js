/* Панель администратора. Видна только тем, чей аккаунт добавлен в коллекцию admins в Firebase.
   Правила базы (firestore.rules) проверяют это на сервере, поэтому подделать панель в браузере нельзя. */
Ladya.adminPanel = function (box) {
  const F = Ladya.fb; if (!F || !box) return;
  const e = Ladya.net.esc, fmt = t => t ? new Date(t).toLocaleString() : '—';
  let rows = [], q = '', msg = '', loaded = false, busy = false;
  const st = () => F.store();
  const wins = p => { let w = 0, l = 0, d = 0; Object.values(p.stats || {}).forEach(s => { w += s.w || 0; l += s.l || 0; d += s.d || 0; }); return { w, l, d }; };

  async function load() {
    busy = true; msg = ''; draw();
    try {
      const [ps, pr] = await Promise.all([st().collection('players').orderBy('created', 'desc').limit(500).get(), st().collection('private').get().catch(() => null)]);
      const priv = {}; if (pr) pr.forEach(d => { priv[d.id] = d.data(); });
      rows = ps.docs.map(d => ({ id: d.id, p: d.data(), v: priv[d.id] || {} }));
      loaded = true;
    } catch (err) { msg = 'Ошибка: ' + ((err && (err.code || err.message)) || 'неизвестная'); }
    busy = false; draw();
  }
  async function act(a, id) {
    const r = rows.find(x => x.id === id); if (!r) return;
    try {
      if (a === 'ban') await st().doc('players/' + id).update({ banned: !r.p.banned });
      else if (a === 'reset') await st().doc('players/' + id).update({ stats: {} });
      else if (a === 'del') await st().doc('players/' + id).delete();
      await load();
    } catch (err) { msg = 'Не получилось: ' + ((err && (err.code || err.message)) || 'ошибка'); draw(); }
  }
  function draw() {
    if (!F.isAdmin()) { box.innerHTML = ''; return; }
    const ql = q.trim().toLowerCase();
    const list = rows.filter(r => !ql || (r.p.nick || '').toLowerCase().includes(ql) || (r.v.email || '').toLowerCase().includes(ql));
    box.innerHTML = `<h3>Панель администратора</h3>
      <p class="note">Здесь вы видите всех, кто зарегистрировался, и можете блокировать игроков. Пароли никому не видны. Удалить вход игрока полностью можно в консоли Firebase (Authentication → Users).</p>
      <div class="btns"><button class="btn ghost2" data-ad="load">Обновить список</button><input id="ad-q" type="search" placeholder="Поиск по нику или почте" value="${e(q)}" aria-label="Поиск по нику или почте" style="flex:1;min-width:180px;padding:10px 12px;border-radius:12px;border:2px solid #e8dccb;background:#fff;color:#1a1238"></div>
      ${msg ? `<p class="msg" role="status">${e(msg)}</p>` : ''}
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
