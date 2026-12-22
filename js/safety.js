/* Безопасное общение: согласие с правилами, жалобы и чёрный список.
   Чёрный список хранится на устройстве, жалобы уходят администратору в коллекцию reports (см. firestore.rules). */
Ladya.safety = (function () {
  const F = Ladya.fb, T = (r, u, e) => Ladya.t3(r, u, e), esc = s => Ladya.net.esc(s);
  const KB = 'ladya-blocked', KT = 'ladya-terms', subs = [];
  const uid = () => { const u = F && F.user(); return u ? u.uid : null; };

  /* окно с формой: возвращает данные формы или null */
  const ask = html => new Promise(res => {
    const d = document.createElement('dialog'); d.className = 'sdlg'; d.setAttribute('translate', 'no');
    d.innerHTML = `<form>${html}</form>`; document.body.appendChild(d);
    let out = null;
    const end = v => { out = v; d.close ? d.close() : d.remove(); };
    d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); end(Object.fromEntries(new FormData(e.target))); });
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) end(null); });
    d.addEventListener('close', () => { d.remove(); res(out); });
    d.showModal ? d.showModal() : d.setAttribute('open', '');
  });
  const btns = (ok, cls) => `<div class="btns"><button class="btn main ${cls || ''}" type="submit">${ok}</button><button class="btn ghost2" type="button" data-x>${T('Отмена', 'Bekor qilish', 'Cancel')}</button></div>`;

  /* правила общения */
  const accepted = () => { const m = Ladya.load(KT) || {}; return !!m[uid()]; };
  const accept = id => { const m = Ladya.load(KT) || {}; m[id || uid()] = Date.now(); Ladya.store(KT, m); };
  const terms = async () => {
    if (accepted()) return true;
    const r = await ask(`<h3>${T('Правила общения', 'Muloqot qoidalari', 'Chat rules')}</h3>
      <ul><li>${T('Не оскорбляйте, не угрожайте и не травите других.', "Boshqalarni haqorat qilmang, qo'rqitmang va kamsitmang.", 'Do not insult, threaten or bully others.')}</li>
      <li>${T('Не пишите ничего сексуального, жестокого или разжигающего вражду.', "Shahvoniy, shafqatsiz yoki nafrat uyg'otuvchi narsalarni yozmang.", 'Nothing sexual, violent or hateful.')}</li>
      <li>${T('Не сообщайте и не выспрашивайте телефон, адрес, школу, пароли.', "Telefon, manzil, maktab va parollarni aytmang ham, so'ramang ham.", 'Do not share or ask for phone numbers, addresses, schools or passwords.')}</li>
      <li>${T('За нарушения аккаунт блокируют.', 'Qoidabuzarlik uchun akkaunt bloklanadi.', 'Accounts that break the rules get blocked.')}</li></ul>
      <p><a href="rules.html">${T('Полные правила', "To'liq qoidalar", 'Full rules')}</a></p>${btns(T('Принимаю', 'Qabul qilaman', 'I agree'))}`);
    if (!r) return false; accept(); return true;
  };

  /* чёрный список: { uid: ник } */
  const blocked = () => Ladya.load(KB) || {};
  const isBlocked = id => !!id && Object.prototype.hasOwnProperty.call(blocked(), id);
  const setBlock = (id, nick, on) => {
    const m = blocked(); if (on) m[id] = String(nick || '?').slice(0, 20); else delete m[id];
    Ladya.store(KB, m); subs.forEach(f => { try { f(); } catch (e) { } });
    Ladya.net.toast(on ? T('Игрок заблокирован', "O'yinchi bloklandi", 'Player blocked') : T('Игрок разблокирован', "O'yinchi blokdan chiqarildi", 'Player unblocked'));
  };

  /* жалоба */
  const report = async (id, nick, ctx) => {
    if (!uid() || !id || id === uid()) return;
    const R = [['abuse', T('Оскорбления или угрозы', "Haqorat yoki qo'rqitish", 'Insults or threats')], ['adult', T('Непристойное или сексуальное', 'Uyatsiz yoki shahvoniy', 'Obscene or sexual')], ['hate', T('Вражда и ненависть', 'Nafrat va adovat', 'Hate')], ['private', T('Просит личные данные', "Shaxsiy ma'lumot so'raydi", 'Asks for personal data')], ['nick', T('Плохой ник', 'Yomon taxallus', 'Bad nickname')], ['other', T('Другое', 'Boshqa', 'Something else')]];
    const r = await ask(`<h3>${T('Пожаловаться на игрока', "O'yinchi ustidan shikoyat", 'Report player')} ${esc(nick || '')}</h3>
      <div class="opts">${R.map(([k, l], i) => `<label><input type="radio" name="why" value="${k}"${i ? '' : ' checked'}> ${l}</label>`).join('')}</div>
      <textarea name="note" rows="2" maxlength="300" placeholder="${T('Что случилось? (необязательно)', "Nima bo'ldi? (ixtiyoriy)", 'What happened? (optional)')}" aria-label="${T('Комментарий', 'Izoh', 'Comment')}"></textarea>
      <div class="opts"><label><input type="checkbox" name="block" checked> ${T('И заблокировать для меня', 'Men uchun bloklansin', 'Also block for me')}</label></div>${btns(T('Отправить', 'Yuborish', 'Send'))}`);
    if (!r) return;
    if (r.block) setBlock(id, nick, true);
    ctx = ctx || {};
    try {
      await F.store().collection('reports').add({ from: uid(), who: id, nick: String(nick || '').slice(0, 20), why: r.why, note: String(r.note || '').slice(0, 300), match: ctx.match || '', chat: String(ctx.chat || '').slice(0, 2000), t: Date.now() });
      Ladya.net.toast(T('Жалоба отправлена. Спасибо!', 'Shikoyat yuborildi. Rahmat!', 'Report sent. Thank you!'));
    } catch (e) {
      Ladya.net.toast(T('Жалоба не отправилась. Напишите автору в Telegram: @EFUTBAL_STARTUVA10', 'Shikoyat yuborilmadi. Muallifga Telegramda yozing: @EFUTBAL_STARTUVA10', 'The report was not sent. Write to the author on Telegram: @EFUTBAL_STARTUVA10'));
    }
  };

  /* кнопки «Пожаловаться» и «Заблокировать» */
  const bar = (id, nick) => !uid() || !id || id === uid() ? '' : `<div class="safebar" translate="no"><button type="button" class="mini-btn ghost" data-sf="report" data-su="${esc(id)}" data-sn="${esc(nick || '')}">${T('Пожаловаться', 'Shikoyat', 'Report')}</button><button type="button" class="mini-btn ghost" data-sf="${isBlocked(id) ? 'unblock' : 'block'}" data-su="${esc(id)}" data-sn="${esc(nick || '')}">${isBlocked(id) ? T('Разблокировать', 'Blokdan chiqarish', 'Unblock') : T('Заблокировать', 'Bloklash', 'Block')}</button></div>`;
  let ctxOf = () => null;                                   // лобби подставляет сюда текущую партию
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-sf]'); if (!b) return;
    const { sf, su, sn } = b.dataset;
    if (sf === 'report') await report(su, sn, ctxOf(su)); else setBlock(su, sn, sf === 'block');
    document.querySelectorAll('.safebar').forEach(x => { const q = x.querySelector('[data-su]'); if (q) x.outerHTML = bar(q.dataset.su, q.dataset.sn); });
    document.querySelectorAll('[data-sf-list]').forEach(x => { x.innerHTML = list(); });
  });
  const list = () => { const m = blocked(), k = Object.keys(m); return k.length ? `<h3>${T('Заблокированные игроки', "Bloklangan o'yinchilar", 'Blocked players')}</h3><div class="plist">${k.map(id => `<div class="lrow"><span class="grow">${esc(m[id])}</span><button type="button" class="mini-btn" data-sf="unblock" data-su="${esc(id)}" data-sn="${esc(m[id])}">${T('Разблокировать', 'Blokdan chiqarish', 'Unblock')}</button></div>`).join('')}</div>` : ''; };

  /* удаление аккаунта: пароль нужен, чтобы чужой человек с вашим телефоном не стёр аккаунт */
  const removeAccount = async () => {
    const r = await ask(`<h3>${T('Удалить аккаунт?', "Akkaunt o'chirilsinmi?", 'Delete account?')}</h3>
      <p>${T('Навсегда удалятся ник, почта, очки, достижения, друзья, ваши онлайн-партии и сообщения. Вернуть их нельзя. Игры на этом устройстве останутся.', "Taxallus, pochta, ochkolar, yutuqlar, do'stlar, onlayn partiyalaringiz va xabarlaringiz butunlay o'chadi. Ularni qaytarib bo'lmaydi. Bu qurilmadagi o'yinlar qoladi.", 'Your nickname, email, points, achievements, friends, online matches and messages will be deleted for good. This cannot be undone. Games saved on this device stay.')}</p>
      <label>${T('Введите пароль', 'Parolni kiriting', 'Enter your password')}<input type="password" name="pass" autocomplete="current-password" required></label>${btns(T('Удалить навсегда', "Butunlay o'chirish", 'Delete for good'), 'danger')}`);
    if (!r) return false;
    await F.deleteAccount(r.pass); return true;
  };
  return { terms, accept, isBlocked, setBlock, report, bar, list, removeAccount, onChange: f => subs.push(f), setCtx: f => { ctxOf = f; } };
})();
