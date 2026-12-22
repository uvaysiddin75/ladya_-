/* Перевод сайта: русский (оригинал), узбекский (латиница) и английский.
   Тексты в коде написаны по-русски; здесь они заменяются по словарю i18n-data.js.
   Работает и для текстов, которые игры создают на лету (за этим следит MutationObserver). */
(function () {
  const KEY = 'ladya-lang', LANGS = ['ru', 'uz', 'en'];
  const CYR = /[А-Яа-яЁё]/;
  const data = (window.LADYA_I18N || []).slice();
  for (let i = data.length - 1; i >= 0; i--) if (data[i][0].trim() === 'Ладья') data.splice(i, 1);
  data.push(['Ладья', 'Ladya', 'Ladya']);
  const exact = { uz: new Map(), en: new Map() };
  data.forEach(r => { exact.uz.set(r[0].trim(), r[1].trim()); exact.en.set(r[0].trim(), r[2].trim()); });
  const rows = data.slice().sort((a, b) => b[0].length - a[0].length);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = {};
  function build(idx) {
    const parts = rows.map(r => {
      const k = r[0], lead = /^\s/.test(k), trail = /\s$/.test(k), core = esc(k.trim());
      const kt = k.trim();
      return (lead ? '\\s' : CYR.test(kt[0]) ? '(?<![А-Яа-яЁё])' : '') + core + (trail ? '\\s' : CYR.test(kt[kt.length - 1]) ? '(?![А-Яа-яЁё])' : '');
    });
    // одно большое выражение с группами не нужно: делаем по очереди, но быстро (только если в тексте есть кириллица)
    return rows.map((r, i) => [new RegExp(parts[i], 'g'), r[idx]]);
  }
  function lang0() {
    let l = null; try { l = localStorage.getItem(KEY); } catch (e) { }
    if (LANGS.includes(l)) return l;
    const n = (navigator.language || 'ru').toLowerCase();
    return n.startsWith('uz') ? 'uz' : n.startsWith('en') ? 'en' : 'ru';
  }
  const I = { lang: lang0(), listeners: [] };
  function tr(s, lang) {
    lang = lang || I.lang;
    if (lang === 'ru' || !s || !CYR.test(s)) return s;
    const t = s.trim(), e = exact[lang].get(t);
    if (e !== undefined) return s.replace(t, e);
    if (!rx[lang]) rx[lang] = build(lang === 'uz' ? 1 : 2);
    let out = s;
    for (const [re, to] of rx[lang]) { if (!CYR.test(out)) break; out = out.replace(re, to); }
    return out;
  }
  I.tr = tr;

  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const orig = new WeakMap();      // текстовый узел -> {o: исходный русский, s: что показано}
  const origA = new WeakMap();     // элемент -> {attr: {o, s}}
  let busy = false;

  function doText(n) {
    const v = n.nodeValue; if (!v) return;
    const r = orig.get(n);
    if (r && r.s === v) { const t = tr(r.o); if (t !== v) { n.nodeValue = t; r.s = t; } return; }
    if (I.lang === 'ru' || !CYR.test(v)) { if (r) orig.delete(n); return; }
    const t = tr(v); orig.set(n, { o: v, s: t }); if (t !== v) n.nodeValue = t;
  }
  function doAttrs(el) {
    if (!el.getAttribute) return;
    let rec = origA.get(el);
    for (const a of ATTRS) {
      const v = el.getAttribute(a); if (v == null) continue;
      const r = rec && rec[a];
      if (r && r.s === v) { const t = tr(r.o); if (t !== v) { el.setAttribute(a, t); r.s = t; } continue; }
      if (I.lang === 'ru' || !CYR.test(v)) continue;
      const t = tr(v); (rec = rec || {}); rec[a] = { o: v, s: t }; origA.set(el, rec); if (t !== v) el.setAttribute(a, t);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    if (/^(SCRIPT|STYLE)$/.test(root.tagName) || root.getAttribute('translate') === 'no') return;
    doAttrs(root);
    for (let c = root.firstChild; c; c = c.nextSibling) walk(c);
  }
  const mo = new MutationObserver(list => {
    if (I.lang === 'ru' || busy) return;
    busy = true;
    try {
      for (const m of list) {
        const host = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        if (host && host.closest('[translate="no"]')) continue;            // карты и буквы игры «Слова» не переводим
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
        else m.addedNodes.forEach(walk);
      }
    } finally { busy = false; mo.takeRecords(); }
  });
  function meta() {
    const t = document.querySelector('title'); if (t) { if (!t.dataset.ru) t.dataset.ru = t.textContent; document.title = tr(t.dataset.ru); }
    const d = document.querySelector('meta[name="description"]'); if (d) { if (!d.dataset.ru) d.dataset.ru = d.getAttribute('content'); d.setAttribute('content', tr(d.dataset.ru)); }
    document.documentElement.lang = I.lang;
  }
  function apply() {
    busy = true; try { walk(document.body); meta(); } finally { busy = false; mo.takeRecords(); }
    document.querySelectorAll('.langsw button').forEach(b => b.classList.toggle('on', b.dataset.l === I.lang));
  }
  I.set = function (l) {
    if (!LANGS.includes(l)) return;
    I.lang = l; try { localStorage.setItem(KEY, l); } catch (e) { }
    apply(); I.listeners.forEach(f => { try { f(l); } catch (e) { } });
  };
  I.onChange = f => I.listeners.push(f);
  I.speechLang = () => ({ ru: 'ru-RU', uz: 'uz-UZ', en: 'en-US' })[I.lang];

  function init() {
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    document.querySelectorAll('.langsw').forEach(sw => sw.addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (b) I.set(b.dataset.l); }));
    apply();
  }
  window.Ladya = window.Ladya || {};
  window.Ladya.i18n = I;
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
  // переводим и после первого запуска игр
  window.addEventListener('load', () => setTimeout(apply, 50));
})();
