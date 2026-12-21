/* Приветственный экран: приглашение подписаться на Telegram-канал автора.
   Сайт не может проверить подписку, поэтому выбор запоминается на устройстве. */
(function () {
  // Чтобы снова требовать подписку перед входом, поставьте true в js/config.js (LADYA_REQUIRE_SUB)
  if (!window.LADYA_REQUIRE_SUB) return;
  const KEY = 'ladya-sub-ok';
  let ok = false;
  try { ok = localStorage.getItem(KEY) === '1'; } catch (e) { }
  const g = document.getElementById('gate');
  if (!g || ok) return;
  g.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  const sub = document.getElementById('gsub'), btn = document.getElementById('gok'), note = document.getElementById('gnote');
  let t = null;
  const unlock = () => { btn.disabled = false; note.textContent = 'Сайт не может сам проверить подписку, поэтому мы верим вам на слово.'; };
  sub.addEventListener('click', () => { note.textContent = 'Подождите несколько секунд, пока открывается Telegram…'; clearTimeout(t); t = setTimeout(unlock, 3000); });
  btn.addEventListener('click', () => {
    try { localStorage.setItem(KEY, '1'); } catch (e) { }
    g.hidden = true; document.documentElement.style.overflow = '';
  });
  sub.focus();
})();
