/* Короткие звуки для новых игр и общая кнопка «Поделиться». Уважают настройку звука из аккаунта. */
Ladya.sfx = (function () {
  let ac = null;
  const on = () => !(Ladya.voice && Ladya.voice.isMuted());
  const ctx = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } return ac; };
  const tone = (f, d, type, vol, f2, at) => {
    if (!on()) return; const a = ctx(); if (!a) return;
    const t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(vol || .12, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d);
  };
  return {
    tone,
    tap: () => tone(420, .06, 'triangle', .14, 240),
    dice: () => [0, .07, .15, .21].forEach((t, i) => tone(700 - i * 90, .05, 'square', .05, 300, t)),
    card: () => tone(900, .05, 'triangle', .08, 500),
    good: () => { tone(660, .12, 'sine', .14); tone(880, .18, 'sine', .14, 0, .1); },
    bad: () => tone(220, .25, 'sawtooth', .07, 120),
    kick: () => tone(190, .13, 'triangle', .25, 60),
    whistle: () => tone(1900, .3, 'sine', .1, 2100),
    goal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .32, 'sawtooth', .07, 0, i * .1))
  };
})();
// адрес сайта с вкладкой игры и отправка результата в Telegram или системное меню
Ladya.share = (function () {
  const url = g => location.origin + location.pathname + '#' + g;
  const telegram = (g, text) => { window.open('https://t.me/share/url?url=' + encodeURIComponent(url(g)) + '&text=' + encodeURIComponent(text), '_blank', 'noopener'); };
  const copy = async (g, text) => { try { await navigator.clipboard.writeText(text + '\n' + url(g)); Ladya.net.toast('Скопировано'); } catch (e) { Ladya.net.toast('Не удалось скопировать'); } };
  // ставит две кнопки в элемент; text — строка или функция
  const buttons = (el, g, text) => {
    const get = () => typeof text === 'function' ? text() : text;
    el.innerHTML = '<div class="shr"><button type="button" class="btn tgb" data-s="t">Поделиться в Telegram</button><button type="button" class="btn alt" data-s="c">Скопировать</button></div>';
    el.querySelector('[data-s=t]').onclick = e => { e.stopPropagation(); telegram(g, get()); };
    el.querySelector('[data-s=c]').onclick = e => { e.stopPropagation(); copy(g, get()); };
  };
  return { url, telegram, copy, buttons };
})();
// строка на текущем языке: для текстов, которые собираются на лету
Ladya.t3 = (ru, uz, en) => { const l = Ladya.i18n ? Ladya.i18n.lang : 'ru'; return l === 'uz' ? uz : l === 'en' ? en : ru; };
