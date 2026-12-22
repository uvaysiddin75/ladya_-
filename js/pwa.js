/* Установка как приложение и офлайн-кэш */
(function () {
  if ((window.claude && window.claude.use) || window.LADYA_APP) return;
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
  let ev = null; const b = document.getElementById('pwa'); if (!b) return;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; b.hidden = false; });
  b.addEventListener('click', async () => { if (!ev) return; ev.prompt(); try { await ev.userChoice; } catch (e) { } ev = null; b.hidden = true; });
  addEventListener('appinstalled', () => { b.hidden = true; });
  const ios = /iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone;
  if (ios) { b.hidden = false; b.textContent = 'Как установить на iPhone'; b.addEventListener('click', () => { b.textContent = 'Нажмите «Поделиться» в Safari и выберите «На экран Домой»'; }); }
})();
