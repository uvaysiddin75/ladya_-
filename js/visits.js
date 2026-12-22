/* Анонимный счётчик посетителей: одна запись в сутки на устройство (случайный код без имени, почты и IP). Читает только администратор. */
(function () {
  if (!window.Ladya || !Ladya.fb || !Ladya.fb.ready) return;
  const day = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
  try {
    if (localStorage.getItem('ladya-visit') === day) return;
    let id = localStorage.getItem('ladya-did');
    if (!id || !/^[a-z0-9]{12}$/.test(id)) { id = ''; const c = 'abcdefghijklmnopqrstuvwxyz0123456789', r = new Uint8Array(12); (crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i) => r[i] = Math.random() * 256); for (let i = 0; i < 12; i++) id += c[r[i] % 36]; localStorage.setItem('ladya-did', id); }
    Ladya.fb.ready.then(() => Ladya.fb.store().doc('visits/' + day + '_' + id).set({ d: day })).then(() => localStorage.setItem('ladya-visit', day)).catch(() => { });
  } catch (e) { }
})();
