/* Кнопка-«глазок» у полей пароля: показать или скрыть введённый текст */
(function () {
  const OPEN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const SHUT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10.5 7 10.5 7a17 17 0 0 1-3.2 3.9M6.6 6.6A17 17 0 0 0 1.5 12S5.5 19 12 19a10.4 10.4 0 0 0 4.1-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  function add(inp) {
    if (inp.dataset.eye || inp.classList.contains('pinin')) return;
    inp.dataset.eye = '1';
    const w = document.createElement('span'); w.className = 'pw';
    inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'eye';
    b.setAttribute('aria-label', 'Показать пароль'); b.innerHTML = OPEN;
    b.onclick = function () {
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      b.innerHTML = show ? SHUT : OPEN;
      b.setAttribute('aria-label', show ? 'Скрыть пароль' : 'Показать пароль');
      inp.focus();
    };
    w.appendChild(b);
  }
  function scan(root) { (root.querySelectorAll ? root.querySelectorAll('input[type=password]') : []).forEach(add); }
  new MutationObserver(l => { for (const m of l) m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.matches && n.matches('input[type=password]')) add(n); else scan(n); } }); })
    .observe(document.body, { childList: true, subtree: true });
  scan(document);
})();
