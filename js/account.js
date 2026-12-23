/* Аккаунты игроков на этом устройстве и настройки */
Ladya.me = (function () {
  const DEF = { sound: true, commentary: true, voice: '', voiceRate: 1, board: 'coral', coords: true, dots: true, lvl: '3', confirmResign: true };
  const BOARDS = {
    coral: { n: 'Коралл', a: '#ffe9c9', b: '#e98a64' },
    wood: { n: 'Дерево', a: '#f0d9b5', b: '#b58863' },
    mint: { n: 'Мята', a: '#eef3e2', b: '#6f9f8b' },
    sky: { n: 'Небо', a: '#e6f0fb', b: '#6c93c4' },
    night: { n: 'Ночь', a: '#a9a3c9', b: '#4b4378' }
  };
  const COLORS = ['#ff5a36', '#2bb8a4', '#4d6bff', '#a77bf3', '#ffb02e', '#e0115f'];
  let list = Ladya.load('ladya-profiles') || [];
  let cur = Ladya.load('ladya-current') || null;
  let guest = Ladya.load('ladya-guest') || { settings: {}, stats: {} };
  const subs = [];
  const save = () => { Ladya.store('ladya-profiles', list); Ladya.store('ladya-current', cur); Ladya.store('ladya-guest', guest); };
  const F = Ladya.fb;
  let cloudSet = {};
  const cloudUser = () => F && F.user();
  const me = () => {
    const u = cloudUser();
    if (u) { const p = F.profile() || {}; return { id: u.uid, nick: p.nick || 'Игрок', color: p.color || '#ff5a36', created: p.created || Date.now(), email: u.email, cloud: true }; }
    if (F) return null;
    return list.find(p => p.id === cur) || null;
  };
  const holder = () => { const u = cloudUser(); if (u) { const p = F.profile() || {}; return { settings: Object.assign({}, p.settings, cloudSet), stats: p.stats || {} }; } return (!F && list.find(p => p.id === cur)) || guest; };
  const prefs = () => Object.assign({}, DEF, holder().settings || {});
  const emit = () => { apply(); subs.forEach(f => { try { f(); } catch (e) { } }); };
  const apply = () => {
    const p = prefs(), b = BOARDS[p.board] || BOARDS.coral, r = document.documentElement;
    r.style.setProperty('--sq1', b.a); r.style.setProperty('--sq2', b.b);
    document.body.classList.toggle('no-coords', !p.coords);
    document.body.classList.toggle('no-dots', !p.dots);
  };
  const setPref = (k, v) => {
    if (cloudUser()) { cloudSet[k] = v; const st = holder().settings; emit(); F.patch({ settings: st }).catch(() => { }); return; }
    const h = holder(); h.settings = Object.assign({}, h.settings, { [k]: v }); save(); emit();
  };
  const hash = async s => {
    try { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ladya:' + s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    catch (e) { let h = 0; for (const c of 'ladya:' + s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h; }
  };
  const create = async (nick, color, pin) => {
    nick = nick.trim().replace(/\s+/g, ' ');
    if (nick.length < 2 || nick.length > 20) throw 'Ник должен быть от 2 до 20 символов.';
    if (list.some(p => p.nick.toLowerCase() === nick.toLowerCase())) throw 'Такой ник уже есть на этом устройстве.';
    if (pin && !/^\d{4}$/.test(pin)) throw 'PIN-код — ровно 4 цифры.';
    const p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nick, color, pin: pin ? await hash(pin) : null, created: Date.now(), stats: {}, settings: Object.assign({}, guest.settings) };
    list.push(p); cur = p.id; save(); emit(); return p;
  };
  const login = async (id, pin) => {
    const p = list.find(x => x.id === id); if (!p) throw 'Аккаунт не найден.';
    if (p.pin && (await hash(pin || '')) !== p.pin) throw 'Неверный PIN-код.';
    cur = id; save(); emit();
  };
  const logout = () => { if (cloudUser()) { cloudSet = {}; F.logout(); return; } cur = null; save(); emit(); };
  const update = async (patch) => {
    if (cloudUser()) {
      const n = (patch.nick || '').trim().replace(/\s+/g, ' ');
      if (n.length < 2 || n.length > 20) throw 'Ник должен быть от 2 до 20 символов.';
      await F.patch({ nick: n, color: patch.color || me().color }); return;
    }
    const p = me(); if (!p) return;
    if (patch.nick !== undefined) {
      const n = patch.nick.trim().replace(/\s+/g, ' ');
      if (n.length < 2 || n.length > 20) throw 'Ник должен быть от 2 до 20 символов.';
      if (list.some(x => x.id !== p.id && x.nick.toLowerCase() === n.toLowerCase())) throw 'Такой ник уже есть на этом устройстве.';
      p.nick = n;
    }
    if (patch.color) p.color = patch.color;
    if (patch.pin !== undefined) { if (patch.pin && !/^\d{4}$/.test(patch.pin)) throw 'PIN-код — ровно 4 цифры.'; p.pin = patch.pin ? await hash(patch.pin) : null; }
    save(); emit();
  };
  const remove = () => { list = list.filter(p => p.id !== cur); cur = null; save(); emit(); };
  const record = (game, mode, res) => {
    if (cloudUser()) { setTimeout(() => subs.forEach(f => { try { f(); } catch (e) { } }), 1500); return; }
    const h = holder(); h.stats = h.stats || {};
    const g = h.stats[game] = h.stats[game] || {}, m = g[mode] = g[mode] || { w: 0, l: 0, d: 0 };
    m[res] = (m[res] || 0) + 1; save(); subs.forEach(f => { try { f(); } catch (e) { } });
  };
  if (F) F.on(() => { if (!cloudUser()) cloudSet = {}; emit(); });
  return { me, prefs, setPref, create, login, logout, update, remove, record, list: () => list.slice(), stats: () => holder().stats || {}, on: f => subs.push(f), apply, BOARDS, COLORS };
})();

Ladya.accountPage = function (el) {
  const M = Ladya.me, e = Ladya.net.esc;
  const GAMES = { chess: 'Шахматы', checkers: 'Шашки', football: 'Футбол', ships: 'Морской бой', ttt: 'Крестики-нолики', sudoku: 'Судоку', nardy: 'Нарды', durak: 'Дурак', penalty: 'Пенальти' };
  let msg = '', pickColor = M.COLORS[0], editing = false;
  el.innerHTML = '<div class="wrap acc"><div id="acc-main"></div><div id="acc-set"></div><div id="acc-social"></div><div id="acc-cloud"></div><div id="acc-admin"></div></div>';
  const $ = id => el.querySelector('#' + id);
  const swatches = (sel, name) => `<div class="sw" role="radiogroup" aria-label="Цвет">${M.COLORS.map(c => `<button type="button" class="swb${c === sel ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="Цвет ${c}" aria-pressed="${c === sel}"></button>`).join('')}</div>`;
  const stats = () => {
    const st = M.stats();
    const sum = (g, k) => Object.values(st[g] || {}).reduce((a, m) => a + (m[k] || 0), 0);
    return `<div class="accgrid">${Object.keys(GAMES).map(g => {
      const w = sum(g, 'w'), l = sum(g, 'l'), d = sum(g, 'd'), t = w + l + d;
      return `<div class="stat"><b>${GAMES[g]}</b><div class="bar3">${t ? `<i style="width:${w / t * 100}%" class="w"></i><i style="width:${d / t * 100}%" class="d"></i><i style="width:${l / t * 100}%" class="l"></i>` : ''}</div><span>${g === 'sudoku' ? `Решено: ${w}` : `Победы ${w} · ничьи ${d} · поражения ${l}`}</span></div>`;
    }).join('')}</div>`;
  };
  const F = Ladya.fb;
  let tab = 'login';
  const rt = () => { const pr = F && F.profile() || {}, pt = pr.points || {}, tot = (pt.chess || 0) + (pt.checkers || 0) + (pt.football || 0) + (pt.nardy || 0), sk = Ladya.daily ? Ladya.daily.streak() : 0; return ` <span class="tag">Очки рейтинга: ${tot}</span> <span class="tag">${e(Ladya.net.rank(tot))}</span>` + (pt.chess ? ` <span class="tag">Шахматы: ${pt.chess}</span>` : '') + (pt.checkers ? ` <span class="tag">Шашки: ${pt.checkers}</span>` : '') + (pt.football ? ` <span class="tag">Футбол: ${pt.football}</span>` : '') + (pt.nardy ? ` <span class="tag">Нарды: ${pt.nardy}</span>` : '') + (sk ? ` <span class="tag">🔥 ${sk} дн. подряд</span>` : ''); };
  const cloudMain = () => {
    const p = M.me();
    let h = '';
    if (p && !editing) {
      if (F && F.profile() && F.profile().banned) h += '<p class="msg" role="alert">Аккаунт заблокирован администратором. Игра онлайн недоступна.</p>';
      h += `<div class="cover"><span class="ava" style="background:${e(p.color)}">${Ladya.rewards.mine() || e(p.nick.slice(0, 1).toUpperCase())}</span><div><h2>${e(p.nick)}</h2><p>${e(p.email || '')}</p><span class="tag">${F && F.isAdmin && F.isAdmin() ? 'Администратор' : 'Игрок Ладьи'}</span>${rt()}</div></div>
        <div class="btns"><button class="btn ghost2" data-a="edit">Изменить профиль</button><button class="btn ghost2" data-a="logout">Выйти</button><button class="btn ghost2 danger" data-a="wipe">Удалить аккаунт</button></div>${Ladya.profile && F.profile() ? '<h3>Мой профиль</h3>' + Ladya.profile.card(F.profile(), '') : ''}<h3>Моя статистика</h3>${stats()}<div data-sf-list translate="no">${Ladya.safety.list()}</div>`;
    } else if (p && editing) {
      h += `<h2>Профиль</h2><form class="accform" id="fedit"><label>Ник<input id="enick" maxlength="20" value="${e(p.nick)}" autocomplete="nickname"></label><label>Цвет аватара${swatches(pickColor)}</label>
        <div class="btns"><button class="btn main" type="submit">Сохранить</button><button class="btn ghost2" type="button" data-a="cancel">Отмена</button></div></form>`;
    } else {
      h += `<div class="cover"><div><h2>Аккаунт игрока</h2><p>Играйте с друзьями онлайн, копите победы и берите их с собой на любое устройство.</p></div></div><p class="lead">Войдите или зарегистрируйтесь, чтобы играть с друзьями онлайн и сохранять победы на любом устройстве. Без аккаунта можно играть как гость.</p>
        <div class="modes left"><button data-a="tab" data-t="login" aria-pressed="${tab === 'login'}">Вход</button><button data-a="tab" data-t="reg" aria-pressed="${tab === 'reg'}">Регистрация</button></div>
        ${tab === 'login' ? `<form class="accform" id="flogin"><label>Почта<input id="lmail" type="email" autocomplete="email" required></label><label>Пароль<input id="lpass" type="password" autocomplete="current-password" required></label>
          <button class="btn main" type="submit">Войти</button><button class="btn ghost2" type="button" data-a="forgot">Забыли пароль?</button></form>`
        : `<form class="accform" id="freg"><label>Ник<input id="rnick" maxlength="20" placeholder="Например, Гроссмейстер" autocomplete="nickname" required></label><label>Цвет аватара${swatches(pickColor)}</label>
          <label>Почта<input id="rmail" type="email" autocomplete="email" required></label><label>Пароль (не меньше 6 символов)<input id="rpass" type="password" autocomplete="new-password" minlength="6" required></label>
          <label class="agree"><input type="checkbox" id="ragree" required><span translate="no">${Ladya.t3('Мне 13 лет или больше, либо мне разрешили родители. Я принимаю <a href="rules.html">правила общения</a> и <a href="privacy.html">политику конфиденциальности</a>.', 'Yoshim 13 da yoki undan katta, yoki ota-onam ruxsat bergan. <a href="rules.html">Muloqot qoidalari</a> va <a href="privacy.html">maxfiylik siyosatini</a> qabul qilaman.', 'I am 13 or older, or my parents allow it. I accept the <a href="rules.html">chat rules</a> and the <a href="privacy.html">privacy policy</a>.')}</span></label>
          <button class="btn main" type="submit">Создать аккаунт</button></form>`}
        <h3>Статистика гостя</h3>${stats()}`;
    }
    h += `<p class="msg" role="status">${e(msg)}</p>`;
    $('acc-main').innerHTML = h;
  };
  const main = () => {
    if (F) return cloudMain();
    const p = M.me(), others = M.list().filter(x => !p || x.id !== p.id);
    let h = '';
    if (p && !editing) {
      h += `<div class="who"><span class="ava" style="background:${e(p.color)}">${e(p.nick.slice(0, 1).toUpperCase())}</span><div><h2>${e(p.nick)}</h2><p>Аккаунт создан ${new Date(p.created).toLocaleDateString('ru-RU')}${p.pin ? ' · защищён PIN-кодом' : ''}</p></div></div>
        <div class="btns"><button class="btn ghost2" data-a="edit">Изменить профиль</button><button class="btn ghost2" data-a="logout">Выйти</button></div>`;
      h += `<h3>Моя статистика</h3>${stats()}`;
    } else if (p && editing) {
      h += `<h2>Профиль</h2><form class="accform" id="fedit"><label>Ник<input id="enick" maxlength="20" value="${e(p.nick)}" autocomplete="nickname"></label><label>Цвет аватара${swatches(pickColor)}</label>
        <label>Новый PIN-код (4 цифры, пусто — без PIN)<input id="epin" inputmode="numeric" maxlength="4" autocomplete="off" type="password"></label>
        <div class="btns"><button class="btn main" type="submit">Сохранить</button><button class="btn ghost2" type="button" data-a="cancel">Отмена</button><button class="btn ghost2 danger" type="button" data-a="delete">Удалить аккаунт</button></div></form>`;
    } else {
      h += `<div class="cover"><div><h2>Аккаунт игрока</h2><p>Играйте с друзьями онлайн, копите победы и берите их с собой на любое устройство.</p></div></div><p class="lead">Создайте свой аккаунт: в нём хранятся ваш ник, победы и настройки. Без аккаунта можно играть как гость.</p>
        <form class="accform" id="fnew"><label>Ник<input id="nnick" maxlength="20" placeholder="Например, Гроссмейстер" autocomplete="nickname"></label>
        <label>Цвет аватара${swatches(pickColor)}</label>
        <label>PIN-код, чтобы никто другой не зашёл с этого устройства (необязательно)<input id="npin" inputmode="numeric" maxlength="4" autocomplete="off" type="password" placeholder="4 цифры"></label>
        <button class="btn main" type="submit">Создать аккаунт</button></form>`;
      if (others.length) h += `<h3>Войти в аккаунт на этом устройстве</h3><div class="plist">${others.map(o => `<div class="lrow"><span class="ava sm" style="background:${e(o.color)}">${e(o.nick.slice(0, 1).toUpperCase())}</span><span class="grow">${e(o.nick)}</span>${o.pin ? `<input class="pinin" data-pin="${e(o.id)}" inputmode="numeric" maxlength="4" type="password" placeholder="PIN" aria-label="PIN для ${e(o.nick)}">` : ''}<button class="mini-btn" data-a="login" data-id="${e(o.id)}">Войти</button></div>`).join('')}</div>`;
      h += `<h3>Статистика гостя</h3>${stats()}`;
    }
    if (p && !editing && others.length) h += `<h3>Другие аккаунты на этом устройстве</h3><div class="plist">${others.map(o => `<div class="lrow"><span class="ava sm" style="background:${e(o.color)}">${e(o.nick.slice(0, 1).toUpperCase())}</span><span class="grow">${e(o.nick)}</span>${o.pin ? `<input class="pinin" data-pin="${e(o.id)}" inputmode="numeric" maxlength="4" type="password" placeholder="PIN" aria-label="PIN для ${e(o.nick)}">` : ''}<button class="mini-btn" data-a="login" data-id="${e(o.id)}">Войти</button></div>`).join('')}</div>`;
    h += `<p class="msg" role="status">${e(msg)}</p>`;
    $('acc-main').innerHTML = h;
  };
  const settings = () => {
    const s = M.prefs();
    $('acc-set').innerHTML = `<h3>Настройки</h3><div class="setgrid">
      <label class="check"><input type="checkbox" id="s-sound" ${s.sound ? 'checked' : ''}> Озвучка тренера и подсказок</label>
      <label class="check"><input type="checkbox" id="s-comm" ${s.commentary !== false ? 'checked' : ''}> Голосовой комментатор ходов</label>
      <label>Голос<select id="s-voice"><option value="">Автоматически (лучший)</option>${Ladya.voice ? Ladya.voice.list(Ladya.i18n ? Ladya.i18n.lang : 'ru').map(v => `<option value="${e(v.name)}"${s.voice === v.name ? ' selected' : ''}>${e(v.name)}</option>`).join('') : ''}</select></label>
      <label>Скорость голоса<select id="s-rate">${[[0.8, 'Медленно'], [1, 'Обычно'], [1.2, 'Быстро']].map(([v, n]) => `<option value="${v}"${+s.voiceRate === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Сложность компьютера по умолчанию<select id="s-lvl">${[['1', 'Новичок'], ['2', 'Любитель'], ['3', 'Опытный'], ['4', 'Мастер']].map(([v, n]) => `<option value="${v}"${s.lvl === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" id="s-dots" ${s.dots ? 'checked' : ''}> Показывать, куда можно сходить</label>
      <label class="check"><input type="checkbox" id="s-coords" ${s.coords ? 'checked' : ''}> Буквы и цифры на доске</label>
      <label class="check"><input type="checkbox" id="s-confirm" ${s.confirmResign ? 'checked' : ''}> Спрашивать перед «Сдаться»</label>
      <div class="boards"><span>Цвет доски</span><div>${Object.entries(M.BOARDS).filter(([k]) => Ladya.rewards.boardOk(k)).map(([k, b]) => `<button class="bt${s.board === k ? ' on' : ''}" data-b="${k}" aria-pressed="${s.board === k}"><i style="background:linear-gradient(135deg,${b.a} 50%,${b.b} 50%)"></i>${b.n}</button>`).join('')}<button class="bt" data-a="shop">Ещё доски</button></div></div>
      <button class="btn ghost2" id="s-test">Проверить голос</button>
    </div><p class="note">${M.me() ? (F ? 'Настройки сохраняются в вашем аккаунте на сервере.' : 'Настройки сохраняются в вашем аккаунте на этом устройстве.') : 'Вы играете как гость: настройки сохранятся в этом браузере.'}</p>`;
  };
  const render = () => {
    const keep = {}; el.querySelectorAll('#acc-main input[id]').forEach(i => { keep[i.id] = i.value; });
    main(); settings();
    for (const id in keep) { const i = el.querySelector('#' + id); if (i && !i.value) i.value = keep[id]; }
  };
  el.addEventListener('click', async ev => {
    const sw = ev.target.closest('.swb');
    if (sw) { ev.preventDefault(); pickColor = sw.dataset.c; el.querySelectorAll('.swb').forEach(b => { b.classList.toggle('on', b === sw); b.setAttribute('aria-pressed', b === sw); }); return; }
    const bt = ev.target.closest('.bt[data-b]'); if (bt) { M.setPref('board', bt.dataset.b); settings(); return; }
    const b = ev.target.closest('[data-a]'); if (!b) { if (ev.target.id === 's-test') { const was = M.prefs().sound; Ladya.voice.say('Привет! Так звучит тренер Ладьи.', true); } return; }
    if (b.dataset.a === 'shop') { Ladya.rewards.open(); return; }
    const a = b.dataset.a; msg = '';
    try {
      if (a === 'tab') { tab = b.dataset.t; }
      else if (a === 'forgot') { const m = $('lmail') && $('lmail').value; if (!m) { msg = 'Впишите почту, и мы пришлём письмо для смены пароля.'; } else { await F.reset(m); msg = 'Письмо для смены пароля отправлено на ' + m + '.'; } }
      else       if (a === 'logout') { M.logout(); tab = 'login'; }
      else if (a === 'wipe') { if (await Ladya.safety.removeAccount()) { editing = false; tab = 'login'; msg = 'Аккаунт и данные на сервере удалены.'; } }
      else if (a === 'edit') { editing = true; pickColor = M.me().color; }
      else if (a === 'cancel') editing = false;
      else if (a === 'delete') { if (b.dataset.sure) { M.remove(); editing = false; msg = 'Аккаунт удалён.'; } else { b.dataset.sure = 1; b.textContent = 'Точно удалить?'; return; } }
      else if (a === 'login') { const pin = el.querySelector(`[data-pin="${CSS.escape(b.dataset.id)}"]`); await M.login(b.dataset.id, pin ? pin.value : ''); msg = 'Вы вошли.'; }
    } catch (err) { msg = String(err); }
    render();
  });
  el.addEventListener('submit', async ev => {
    ev.preventDefault(); msg = '';
    try {
      if (ev.target.id === 'flogin') { await F.login($('lmail').value, $('lpass').value); msg = 'Вы вошли.'; }
      else if (ev.target.id === 'freg') { await F.register($('rmail').value, $('rpass').value, $('rnick').value, pickColor, M.prefs()); if (F.user()) Ladya.safety.accept(F.user().uid); msg = 'Аккаунт создан!'; }
      else if (ev.target.id === 'fnew') { const p = await M.create($('nnick').value, pickColor, $('npin').value); msg = `Готово! Добро пожаловать, ${p.nick}.`; }
      else if (ev.target.id === 'fedit') { const pin = $('epin') ? $('epin').value : ''; await M.update(Object.assign({ nick: $('enick').value, color: pickColor }, pin !== '' ? { pin } : {})); editing = false; msg = 'Профиль сохранён.'; }
    } catch (err) { msg = String(err); }
    render();
  });
  el.addEventListener('change', ev => {
    const t = ev.target;
    if (t.id === 's-sound') M.setPref('sound', t.checked);
    else if (t.id === 's-rate') M.setPref('voiceRate', +t.value);
    else if (t.id === 's-comm') M.setPref('commentary', t.checked);
    else if (t.id === 's-voice') M.setPref('voice', t.value);
    else if (t.id === 's-lvl') M.setPref('lvl', t.value);
    else if (t.id === 's-dots') M.setPref('dots', t.checked);
    else if (t.id === 's-coords') M.setPref('coords', t.checked);
    else if (t.id === 's-confirm') M.setPref('confirmResign', t.checked);
  });
  M.on(() => { if (!el.hidden && !el.contains(document.activeElement)) main(); });
  addEventListener('ladya-prefs', () => { if (!el.hidden) settings(); });
  render(); Ladya.rewards.on(() => { if (!el.hidden) settings(); });
  if (Ladya.friends) Ladya.friends.mount($('acc-social'));
  Ladya.net.cloud($('acc-cloud'));
  if (F && Ladya.adminPanel) Ladya.adminPanel($('acc-admin'));
  if (Ladya.voice) Ladya.voice.onMute(() => { if (!el.hidden) settings(); });
  if (Ladya.i18n) Ladya.i18n.onChange(() => { if (!el.hidden) settings(); });
  return { refresh: () => { msg = ''; editing = false; render(); } };
};
