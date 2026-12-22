/* Язык на страницах с правилами: тот же выбор, что и на сайте */
(function () {
  const set = (l, keep) => {
    document.documentElement.lang = l;
    document.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === l));
    const t = document.querySelector('h1[data-l="' + l + '"]'); if (t) document.title = t.textContent + ' — ' + (l === 'ru' ? 'Ладья' : 'Ladya');
    if (keep) try { localStorage.setItem('ladya-lang', l); } catch (e) { }
  };
  let l = null; try { l = localStorage.getItem('ladya-lang'); } catch (e) { }
  if (!/^(ru|uz|en)$/.test(l || '')) l = (/^(uz|en)/.exec((navigator.language || '').toLowerCase()) || ['ru'])[0];
  document.querySelectorAll('[data-set]').forEach(b => b.onclick = () => set(b.dataset.set, true));
  set(l);
})();
