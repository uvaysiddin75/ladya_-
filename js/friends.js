/* Друзья и турнир: список друзей с отметкой «в сети», поиск по нику, турнирная таблица дня и недели. */
Ladya.friends = (function () {
  const esc = s => Ladya.net.esc(s);
  const F = Ladya.fb;
  const DAY = 864e5, TZ = 5 * 36e5;                       // сутки считаем по времени Ташкента (UTC+5)
  const dayKey = t => new Date((t === undefined ? Date.now() : t) + TZ).toISOString().slice(0, 10);
  const weekStart = t => { const d = new Date(t + TZ); const k = (d.getUTCDay() + 6) % 7; return dayKey(t - k * DAY); };
  const online = p => p && p.last && Date.now() - p.last < 5 * 60 * 1000;
  const me = () => F && F.user();
  let all = [], unsub = null, boxes = [], tab = 'day';

  // отметка «в сети»
  const beat = () => { if (F && me() && F.profile() && !document.hidden) F.patch({ last: Date.now() }).catch(() => { }); };
  if (F) { let started = false; F.on(() => { if (!started && me() && F.profile()) { started = true; beat(); setInterval(beat, 120000); document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); }); } if (!me()) started = false; if (boxes.length) ensure(); paint(); }); }

  const myFriends = () => { const p = F && F.profile(); return (p && Array.isArray(p.friends)) ? p.friends : []; };
  const setFriends = async list => { try { await F.patch({ friends: list.slice(0, 200) }); } catch (e) { Ladya.net.toast('Не получилось сохранить. Попробуйте ещё раз.'); } };
  const add = async uid => { if (!me() || uid === me().uid) return; const l = myFriends(); if (!l.includes(uid)) { await setFriends(l.concat(uid)); Ladya.net.toast('Добавлено в друзья'); } };
  const del = async uid => { await setFriends(myFriends().filter(x => x !== uid)); Ladya.net.toast('Убрано из друзей'); };

  const ensure = () => {
    if (unsub) return;
    Ladya.net.init().then(n => { if (!n || unsub) return; unsub = n.db.collection('players').onSnapshot(s => { all = s.docs.map(d => Object.assign({ id: d.id }, d.data())); paint(); }, () => { }); });
  };

  // очки за сутки
  const dayPts = (p, k) => (p.tp && p.tp[k]) || 0;
  const weekPts = p => { const w0 = weekStart(Date.now()); let s = 0; for (const k in (p.tp || {})) if (k >= w0 && k <= dayKey()) s += p.tp[k] || 0; return s; };
  const ava = p => `<span class="ava" style="background:${esc(p.color || '#ff5a36')}">${Ladya.rewards&&Ladya.rewards.face(p.face)||esc(String(p.nick || '?').slice(0, 1).toUpperCase())}</span>`;

  const friendsHtml = () => {
    if (!me()) return '<h3>Друзья</h3><p class="note"><a href="#account">Войдите в аккаунт</a>, чтобы добавлять друзей и видеть, кто сейчас в сети.</p>';
    const ids = myFriends(), byId = {}; all.forEach(p => byId[p.id] = p);
    const rows = ids.map(id => byId[id]).filter(Boolean).sort((a, b) => (online(b) ? 1 : 0) - (online(a) ? 1 : 0) || String(a.nick).localeCompare(String(b.nick)));
    const list = rows.length ? rows.map(p => { const c = Ladya.profile.compute(p); return `<div class="frow">${ava(p)}<div class="finfo"><button class="plink" data-uid="${esc(p.id)}">${esc(p.nick || 'Игрок')}</button><small><i class="onl${online(p) ? ' on' : ''}"></i><span>${online(p) ? 'в сети' : 'не в сети'}</span> · <span>${esc(c.rank)}</span> · ${c.total} <span>очков</span></small></div><button class="mini-btn" data-fa="play" data-g="chess">♞ Шахматы</button><button class="mini-btn" data-fa="play" data-g="checkers">⚫ Шашки</button><button class="mini-btn" data-fa="play" data-g="nardy">🎲 Нарды</button><button class="mini-btn" data-fa="play" data-g="durak">🃏 Дурак</button><button class="mini-btn" data-fa="del" data-u="${esc(p.id)}" aria-label="Убрать из друзей">✕</button></div>`; }).join('')
      : '<p class="note">Друзей пока нет. Найдите игрока по нику ниже или откройте его профиль в таблице лучших и нажмите «Добавить в друзья».</p>';
    return `<h3>Друзья</h3>${list}<form class="fsearch" data-fa="find"><input id="fnick" type="text" maxlength="20" placeholder="Ник игрока" aria-label="Ник игрока"><button class="btn ghost2" type="submit">Найти</button></form><div class="fres note"></div>`;
  };

  const board = (title, fn) => {
    const r = all.map(p => ({ p, v: fn(p) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 10);
    const medal = ['🥇', '🥈', '🥉'];
    return r.length ? `<ol class="leader tour">${r.map((x, i) => `<li${me() && x.p.id === me().uid ? ' class="me"' : ''}><span>${medal[i] || ''} <button class="plink" data-uid="${esc(x.p.id)}">${esc(x.p.nick || 'Игрок')}</button>${me() && x.p.id === me().uid ? ' (вы)' : ''}</span><b>+${x.v}</b></li>`).join('')}</ol>` : '<p class="note">Пока никто не набрал очков. Сыграйте онлайн или в футбол с компьютером и займите первое место!</p>';
  };
  const winners = () => {
    const out = [];
    for (let i = 1; i <= 7; i++) { const k = dayKey(Date.now() - i * DAY); const r = all.map(p => ({ p, v: dayPts(p, k) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v)[0]; if (r) out.push({ k, r }); }
    return out.length ? `<h4>Победители прошлых дней</h4>${out.map(o => `<div class="twin">🥇 <small>${esc(o.k.slice(5).split('-').reverse().join('.'))}</small> <button class="plink" data-uid="${esc(o.r.p.id)}">${esc(o.r.p.nick || 'Игрок')}</button> <b>+${o.r.v}</b></div>`).join('')}` : '';
  };
  const tourHtml = () => {
    const left = Math.max(0, Math.floor((Date.parse(dayKey() + 'T00:00:00Z') + DAY - (Date.now() + TZ)) / 6e4));
    return `<h3>Турнир</h3><p class="note">Очки рейтинга, заработанные за сутки или за неделю. Побеждает тот, у кого их больше. Сутки заканчиваются в полночь по Ташкенту. До конца дня: <b>${Math.floor(left / 60)} <span>ч</span> ${left % 60} <span>мин</span></b>.</p>
    <div class="ttabs"><button class="btn ${tab === 'day' ? '' : 'ghost2'}" data-fa="tab" data-t="day">Сегодня</button><button class="btn ${tab === 'week' ? '' : 'ghost2'}" data-fa="tab" data-t="week">Неделя</button></div>
    ${tab === 'day' ? board('', p => dayPts(p, dayKey())) : board('', weekPts)}${winners()}`;
  };

  function paint() { boxes = boxes.filter(b => b.isConnected); boxes.forEach(b => { const foc = document.activeElement && document.activeElement.id === 'fnick' && b.contains(document.activeElement); const fr = b.querySelector('.fres'), keep = fr ? fr.innerHTML : '', v = (b.querySelector('#fnick') || {}).value || ''; b.innerHTML = friendsHtml() + tourHtml(); const f2 = b.querySelector('.fres'); if (f2) f2.innerHTML = keep; const i2 = b.querySelector('#fnick'); if (i2) { i2.value = v; if (foc) i2.focus(); } }); }
  const mount = el => { if (!boxes.includes(el)) boxes.push(el); ensure(); el.addEventListener('click', onClick); el.addEventListener('submit', onSubmit); paint(); };

  const onClick = e => {
    const b = e.target.closest('[data-fa]'); if (!b || b.tagName === 'FORM') return;
    const a = b.dataset.fa;
    if (a === 'tab') { tab = b.dataset.t; paint(); }
    else if (a === 'del') del(b.dataset.u);
    else if (a === 'add') { add(b.dataset.u); const r = b.closest('.fres'); if (r) r.innerHTML = ''; }
    else if (a === 'play') { const g = b.dataset.g; location.hash = g; setTimeout(() => { const m = document.querySelector('#v-' + g + ' .modes [data-m="online"]'); if (m) m.click(); }, 500); }
  };
  const onSubmit = e => {
    const f = e.target.closest('form[data-fa="find"]'); if (!f) return; e.preventDefault();
    const q = f.querySelector('input').value.trim().toLowerCase(), out = f.parentNode.querySelector('.fres');
    if (!q) return;
    const r = all.filter(p => p.nick && String(p.nick).toLowerCase().includes(q) && p.id !== me().uid).slice(0, 5);
    out.innerHTML = r.length ? r.map(p => `<div class="frow">${ava(p)}<div class="finfo"><button class="plink" data-uid="${esc(p.id)}">${esc(p.nick)}</button></div>${myFriends().includes(p.id) ? '<small>уже в друзьях</small>' : `<button class="mini-btn" data-fa="add" data-u="${esc(p.id)}">Добавить</button>`}</div>`).join('') : 'Никого с таким ником не нашлось.';
  };

  // кнопка в окне профиля
  const profileBtn = (uid, isF) => !me() || me().uid === uid ? '' : ((isF === undefined ? myFriends().includes(uid) : isF) ? `<div class="pfr"><button class="btn ghost2" data-fa="del" data-u="${esc(uid)}">Убрать из друзей</button></div>` : `<div class="pfr"><button class="btn" data-fa="add" data-u="${esc(uid)}">Добавить в друзья</button></div>`);
  document.addEventListener('click', e => { const b = e.target.closest('.pmodal [data-fa]'); if (!b) return; const uid = b.dataset.u; const isAdd = b.dataset.fa === 'add', done = isAdd ? add(uid) : del(uid); Promise.resolve(done).then(() => { const w = b.closest('.pfr'); if (w) w.outerHTML = profileBtn(uid, isAdd); }); });
  return { mount, profileBtn, add, del, dayKey };
})();
