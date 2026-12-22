/* Приложение для Android: та же «Ладья», открытая внутри оболочки (см. папку android/).
   Оболочка добавляет к user agent слово LadyaApp и объект LadyaAndroid. На обычном сайте этот файл ничего не делает. */
(function () {
  if (!/LadyaApp\//.test(navigator.userAgent)) return;
  window.LADYA_APP = true;
  document.documentElement.classList.add('in-app');
  // на телефоне при прокрутке остаются только вкладки, чтобы доска помещалась на экран
  const bar = document.querySelector('.top .bar'), fit = () => document.documentElement.style.setProperty('--hh', bar.parentNode.querySelector('nav').offsetTop + 'px');
  if (bar && window.ResizeObserver) new ResizeObserver(fit).observe(bar);
  const put = (q, t) => { const x = document.querySelector(q); if (x) x.textContent = t; };
  put('.hero h1', 'Все игры в одном приложении');
  put('.hero p', 'Шахматы, шашки, головоломки и аркады. Большинство игр работает без интернета и без регистрации.');
  const A = window.LadyaAndroid; if (!A) return;
  const def = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, configurable: true, writable: true }); } catch (e) { } };

  // системное окно «Поделиться»
  def(navigator, 'share', d => { A.share([d && d.text, d && d.url].filter(Boolean).join('\n')); return Promise.resolve(); });

  // голос: в WebView нет speechSynthesis, поэтому читает голосовой движок телефона
  const subs = [];
  const voices = () => { let l = []; try { l = JSON.parse(A.voices()); } catch (e) { } return l.map(x => ({ name: x.name, lang: x.lang, localService: true, default: false, voiceURI: x.name })); };
  def(window, 'SpeechSynthesisUtterance', function (t) { this.text = t; this.lang = ''; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null; });
  def(window, 'speechSynthesis', {
    getVoices: voices,
    speak: u => A.speak(String(u.text), u.voice ? u.voice.lang : u.lang, +u.rate || 1),
    cancel: () => A.stopSpeaking(),
    addEventListener: (n, f) => { if (n === 'voiceschanged') subs.push(f); }
  });
  window.__ladyaVoices = () => subs.forEach(f => { try { f(); } catch (e) { } });

  // кнопка «Назад»: сначала закрываем открытое окно, потом уходим со страницы. true — уже обработано
  window.__ladyaBack = () => {
    const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d) { d.close ? d.close() : d.removeAttribute('open'); return true; }
    const p = document.querySelector('.pmodal .pclose'); if (p) { p.click(); return true; }
    if (document.documentElement.classList.contains('in3d')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); return true; }
    if (location.hash && location.hash !== '#home') { location.hash = 'home'; return true; }
    return false;
  };
})();
