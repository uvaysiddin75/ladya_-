/* Кнопка «Настройки» в шапке: оформление, звук и помощь в играх в одном окне.
   Оформление хранится на устройстве (ladya-ui), остальное — в настройках игрока, как в аккаунте. */
Ladya.settings = (function () {
  const KEY = 'ladya-ui', M = Ladya.me, T = (r, u, e) => Ladya.t3(r, u, e), root = document.documentElement;
  const ui = Object.assign({ theme: '', bg: true }, Ladya.load(KEY) || {});
  const themes = !!(window.CSS && CSS.supports && CSS.supports('color', 'light-dark(#fff,#000)'));
  const apply = () => { if (ui.theme) root.dataset.theme = ui.theme; else delete root.dataset.theme; root.classList.toggle('nobg', !ui.bg); dispatchEvent(new Event('bgchange')); };
  let dlg = null;
  const seg = (k, v, a) => `<div class="sseg" role="group">${a.map(([x, n]) => `<button type="button" data-k="${k}" data-v="${x}" aria-pressed="${v === x}">${n}</button>`).join('')}</div>`;
  const tg = (k, on, n) => `<label><input type="checkbox" data-k="${k}"${on ? ' checked' : ''}> ${n}</label>`;
  function draw() {
    const p = M.prefs(), y = dlg.scrollTop, f = document.activeElement && dlg.contains(document.activeElement) ? [document.activeElement.dataset.k, document.activeElement.dataset.v] : null;
    dlg.innerHTML = `<div class="shead"><h3>${T('Настройки', 'Sozlamalar', 'Settings')}</h3><button type="button" class="sx" data-x aria-label="${T('Закрыть', 'Yopish', 'Close')}">✕</button></div>
      ${themes ? `<h4>${T('Оформление', "Ko'rinish", 'Appearance')}</h4>${seg('theme', ui.theme, [['', T('Как в системе', 'Tizimdagidek', 'System')], ['light', T('Светлое', "Yorug'", 'Light')], ['dark', T('Тёмное', "Qorong'i", 'Dark')]])}` : ''}
      <h4>${T('Язык', 'Til', 'Language')}</h4>${seg('lang', Ladya.i18n ? Ladya.i18n.lang : 'ru', [['ru', 'Русский'], ['uz', "O'zbekcha"], ['en', 'English']])}
      <h4>${T('Звук', 'Ovoz', 'Sound')}</h4><div class="opts">${tg('sound', p.sound, T('Звуки игр и голос тренера', "O'yin tovushlari va murabbiy ovozi", 'Game sounds and trainer voice'))}${tg('commentary', p.commentary !== false, T('Комментатор ходов в шахматах и шашках', 'Shaxmat va shashkada yurishlar sharhlovchisi', 'Move commentator in chess and checkers'))}</div>
      <h4>${T('Шахматы и другие игры', "Shaxmat va boshqa o'yinlar", 'Chess and other games')}</h4>${`<p class="slab">${T('Сила компьютера в новой партии', "Yangi o'yinda kompyuter kuchi", 'Computer strength in a new game')}</p>`}${seg('lvl', String(p.lvl), [['1', T('Новичок', 'Yangi', 'Novice')], ['2', T('Любитель', 'Havaskor', 'Casual')], ['3', T('Опытный', 'Tajribali', 'Skilled')], ['4', T('Мастер', 'Usta', 'Master')]])}
      <div class="opts">${tg('dots', p.dots, T('Показывать, куда можно сходить', "Qayerga yurish mumkinligini ko'rsatish", 'Show where a piece can move'))}${tg('coords', p.coords, T('Буквы и цифры на доске', 'Doskada harf va raqamlar', 'Letters and numbers on the board'))}${tg('confirmResign', p.confirmResign, T('Спрашивать перед «Сдаться»', "«Taslim bo'lish»dan oldin so'rash", 'Ask before resigning'))}${tg('bg', ui.bg, T('Движущиеся фигуры на фоне', 'Fonda harakatlanuvchi shakllar', 'Moving shapes in the background'))}</div>
      <div class="btns">${document.fullscreenEnabled ? `<button type="button" class="btn ghost2" data-do="full">${document.fullscreenElement ? T('Выйти из полного экрана', "To'liq ekrandan chiqish", 'Leave full screen') : T('Во весь экран', "To'liq ekran", 'Full screen')}</button>` : ''}<button type="button" class="btn ghost2" data-do="shop">${T('Цвет доски и значки', 'Doska rangi va belgilar', 'Board colours and icons')}</button><button type="button" class="btn main" data-x>${T('Готово', 'Tayyor', 'Done')}</button></div>`;
    dlg.scrollTop = y; if (f && f[0]) { const b = [...dlg.querySelectorAll('[data-k]')].find(x => x.dataset.k === f[0] && x.dataset.v === f[1]); if (b) b.focus({ preventScroll: true }); }
  }
  const set = (k, v) => {
    if (k === 'theme' || k === 'bg') { ui[k] = v; Ladya.store(KEY, ui); apply(); }
    else if (k === 'lang') { const b = document.querySelector(`.langsw [data-l="${v}"]`); if (b) b.click(); }
    else if (k === 'sound' && Ladya.voice) { Ladya.voice.setMuted(!v); if (v && Ladya.sfx) Ladya.sfx.good(); }
    else M.setPref(k, v);
    dispatchEvent(new Event('ladya-prefs')); draw();
  };
  function open() {
    if (dlg) return;
    dlg = document.createElement('dialog'); dlg.className = 'sdlg sset'; dlg.setAttribute('translate', 'no'); document.body.appendChild(dlg);
    const end = () => { if (dlg) { dlg.remove(); dlg = null; } }, close = () => dlg.close ? dlg.close() : end();
    dlg.addEventListener('close', end);
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.closest('[data-x]')) return close();
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) set(b.dataset.k, b.dataset.v);
      else if (b.dataset.do === 'shop') { close(); Ladya.rewards.open(); }
      else if (b.dataset.do === 'full') { const f = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen(); if (f && f.then) f.then(() => dlg && draw(), () => { }); }
    });
    dlg.addEventListener('change', e => { if (e.target.type === 'checkbox') set(e.target.dataset.k, e.target.checked); });
    draw(); dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
  }
  const b = document.getElementById('gear'), name = () => b.setAttribute('aria-label', T('Настройки', 'Sozlamalar', 'Settings'));
  if (b) { b.addEventListener('click', open); name(); if (Ladya.i18n) Ladya.i18n.onChange(name); }
  apply();
  return { open };
})();
