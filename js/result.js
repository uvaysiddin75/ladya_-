/* Экран результата с анимацией для всех игр и окно подтверждения («Точно сдаться?») */
Ladya.result = (function () {
  let box = null, raf = 0, onKey = null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICON = { win: '🏆', lose: '💔', draw: '🤝', info: '🎮' };

  function confetti(cv) {
    if (reduce()) return;
    const c = cv.getContext('2d'), W = cv.width = cv.offsetWidth, H = cv.height = cv.offsetHeight;
    const cols = ['#ff5a36', '#ffd84a', '#7ee0c3', '#7aa7ff', '#ff8fd1', '#ffffff'];
    const ps = Array.from({ length: 130 }, () => ({ x: W / 2 + (Math.random() - .5) * 120, y: H * .38, vx: (Math.random() - .5) * 11, vy: -Math.random() * 12 - 4, s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[(Math.random() * cols.length) | 0] }));
    const t0 = performance.now();
    (function tick(t) {
      const dt = t - t0; c.clearRect(0, 0, W, H);
      ps.forEach(p => { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.globalAlpha = Math.max(0, 1 - dt / 3800); c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); c.restore(); });
      if (dt < 3800 && box) raf = requestAnimationFrame(tick); else c.clearRect(0, 0, W, H);
    })(t0);
  }
  function count(el, to) {
    const n = parseFloat(to); if (!isFinite(n) || reduce() || String(to).includes(':') || String(to).includes('%')) { el.textContent = to; return; }
    const t0 = performance.now(), d = 700, dec = String(to).includes('.') ? 1 : 0;
    (function f(t) { const k = Math.min(1, (t - t0) / d); el.textContent = (n * (1 - Math.pow(1 - k, 3))).toFixed(dec); if (k < 1 && box) requestAnimationFrame(f); else el.textContent = to; })(t0);
  }
  function close() {
    cancelAnimationFrame(raf);
    if (onKey) { document.removeEventListener('keydown', onKey); onKey = null; }
    if (box) { box.remove(); box = null; }
  }
  // o: { kind: win|lose|draw|info, title, sub, stats: [[подпись, значение]], buttons: [{label, primary, fn}], extra(el) }
  function show(o) {
    close();
    const kind = ICON[o.kind] ? o.kind : 'info';
    box = document.createElement('div');
    box.className = 'rs rs-' + kind; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = `<canvas class="rs-cv"></canvas><div class="rs-card">
      <div class="rs-rays"></div><div class="rs-icon">${ICON[kind]}</div>
      <h2 class="rs-t">${esc(o.title)}</h2>${o.sub ? `<p class="rs-s">${esc(o.sub)}</p>` : ''}
      ${o.stats && o.stats.length ? `<div class="rs-stats">${o.stats.map((s, i) => `<div class="rs-st" style="animation-delay:${.35 + i * .08}s"><b data-v="${esc(s[1])}">0</b><span>${esc(s[0])}</span></div>`).join('')}</div>` : ''}
      <div class="rs-x"></div>
      <div class="rs-b">${(o.buttons || []).map((b, i) => `<button type="button" class="btn ${b.primary ? 'main' : 'alt'}" data-i="${i}">${esc(b.label)}</button>`).join('')}<button type="button" class="btn alt" data-close="1">Закрыть</button></div></div>`;
    document.body.appendChild(box);
    box.querySelectorAll('.rs-st b').forEach(b => count(b, b.dataset.v));
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) { if (e.target === box) close(); return; }
      if (b.dataset.close) { close(); return; }
      const bt = (o.buttons || [])[+b.dataset.i]; close(); if (bt && bt.fn) bt.fn();
    });
    onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    if (kind === 'win') requestAnimationFrame(() => confetti(box.querySelector('.rs-cv')));
    const pb = box.querySelector('.btn.main') || box.querySelector('[data-close]'); if (pb) setTimeout(() => pb.focus(), 50);
    if (o.extra) o.extra(box.querySelector('.rs-x'));
    if (Ladya.voice && o.say !== false) Ladya.voice.say(o.title + '. ' + (o.sub || ''));
    return box;
  }

  // окно «Точно сдаться?»: возвращает Promise<boolean>
  function ask(o) {
    return new Promise(res => {
      const d = document.createElement('div'); d.className = 'rs rs-ask'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
      d.innerHTML = `<div class="rs-card rs-small"><div class="rs-icon">🏳️</div><h2 class="rs-t">${esc(o.title)}</h2>${o.text ? `<p class="rs-s">${esc(o.text)}</p>` : ''}<div class="rs-b"><button type="button" class="btn main" data-y="1">${esc(o.ok)}</button><button type="button" class="btn alt" data-n="1">${esc(o.cancel)}</button></div></div>`;
      document.body.appendChild(d);
      const end = v => { document.removeEventListener('keydown', k); d.remove(); res(v); };
      const k = e => { if (e.key === 'Escape') end(false); };
      document.addEventListener('keydown', k);
      d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) end(!!b.dataset.y); else if (e.target === d) end(false); });
      setTimeout(() => { const n = d.querySelector('[data-n]'); if (n) n.focus(); }, 30);
    });
  }
  const resign = () => ask({ title: 'Точно сдаться?', text: 'Партия будет засчитана как поражение.', ok: 'Да, сдаться', cancel: 'Нет, играть дальше' });
  return { show, close, ask, resign, esc };
})();
