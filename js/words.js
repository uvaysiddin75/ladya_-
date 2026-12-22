/* Слова: угадать слово из пяти букв за шесть попыток. Каждый день новое слово, русское и узбекское, плюс тренировка без ограничений.
   В узбекских словах oʻ, gʻ, sh и ch считаются одной буквой. */
Ladya.register('words', function (root, api) {
  const D = window.LADYA_WORDS, S = Ladya.sfx, T = Ladya.t3, KEY = 'ladya-words', LEN = 5, TRY = 6;
  const tok = w => w.match(/o'|g'|sh|ch|./g) || [];
  const LIST = { ru: D.ru.split(' '), uz: D.uz.split(' ') }, OK = new Set(D.ruAll.split(' ').concat(LIST.ru));
  const KB = { ru: ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбю'].map(r => r.split('')), uz: [['q', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', "o'"], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', "g'"], ['z', 'x', 'v', 'b', 'n', 'm', 'sh', 'ch']] };
  const show = t => t === 'sh' || t === 'ch' ? t[0].toUpperCase() + t[1] : t.replace("'", 'ʻ').toUpperCase();
  root.innerHTML = `<div class="wdw"><div class="wdg" id="wg" translate="no" role="group"></div><p class="wdm" id="wm" role="status"></p><div class="wdk" id="wk" translate="no"></div></div>
  <div class="panel"><div class="modes left" id="wt"><button data-v="day">Слово дня</button><button data-v="free">Тренировка</button></div>
  <label>Язык слов<select id="wl"><option value="ru">Русский</option><option value="uz">O'zbekcha</option></select></label>
  <div class="score"><div><b id="w1">0</b><span>Угадано</span></div><div><b id="w2">0</b><span>Дней подряд</span></div><div><b id="w3">0</b><span>Рекорд</span></div></div>
  <button class="btn" id="wn">Новое слово</button><div id="wsh"></div>
  <p class="note"><i class="wdl g"></i> буква на своём месте<br><i class="wdl y"></i> буква есть, но в другом месте<br><i class="wdl n"></i> такой буквы нет</p>
  <p class="note" id="wuz">Oʻ, Gʻ, Sh и Ch — это одна буква.</p></div>`;
  const $ = id => root.querySelector('#' + id);
  // номер дня по Ташкенту, чтобы слово менялось у всех одновременно
  const today = () => Math.floor((Date.now() + 5 * 36e5) / 864e5), D0 = 20809;
  let st = Object.assign({ day: {}, stat: {} }, api.load(KEY) || {}), lang = st.lang || (Ladya.i18n && Ladya.i18n.lang === 'uz' ? 'uz' : 'ru'), mode = 'day', cur = [], free = {}, vis = false, msg = '';
  const save = () => { st.lang = lang; api.store(KEY, st); };
  const stat = () => st.stat[lang] || (st.stat[lang] = { w: 0, streak: 0, best: 0, last: 0 });
  const dayWord = d => { const l = LIST[lang]; return l[(((d - D0) % l.length) + l.length) % l.length]; };
  const game = () => {
    if (mode === 'day') { const d = today(); let g = st.day[lang]; if (!g || g.d !== d) g = st.day[lang] = { d, w: dayWord(d), t: [] }; return g; }
    return free[lang] || (free[lang] = { w: LIST[lang][Math.floor(Math.random() * LIST[lang].length)], t: [] });
  };
  const done = g => g.t.includes(g.w) || g.t.length >= TRY;
  // раскраска попытки: сначала точные, потом «есть в слове» с учётом повторов
  const mark = (t, w) => { const a = tok(t), b = tok(w), r = a.map((c, i) => c === b[i] ? 'g' : 'n'), left = b.filter((c, i) => a[i] !== c); a.forEach((c, i) => { if (r[i] === 'g') return; const k = left.indexOf(c); if (k >= 0) { r[i] = 'y'; left.splice(k, 1); } }); return r; };
  const names = { g: () => T('на месте', 'o\'z joyida', 'correct'), y: () => T('в другом месте', 'boshqa joyda', 'wrong place'), n: () => T('нет в слове', 'so\'zda yo\'q', 'not in word') };
  const text = () => { const g = game(), win = g.t.includes(g.w), n = win ? g.t.length : 'X', sq = g.t.map(t => mark(t, g.w).map(c => ({ g: '🟩', y: '🟨', n: '⬜' })[c]).join('')).join('\n'), num = today() - D0 + 1, l = lang === 'uz' ? 'UZ' : 'RU'; return T(`Слова в «Ладье» (${l})`, `«Ladya» so'z o'yini (${l})`, `Words on Ladya (${l})`) + (mode === 'day' ? ' №' + num : '') + `: ${n}/${TRY}\n${sq}`; };
  const draw = flip => {
    const g = game(), over = done(g), best = {};
    let h = '';
    for (let r = 0; r < TRY; r++) {
      const t = g.t[r], a = t ? tok(t) : r === g.t.length && !over ? cur : [], m = t ? mark(t, g.w) : [];
      if (t) a.forEach((c, i) => { const v = { n: 1, y: 2, g: 3 }[m[i]]; if (!(best[c] > v)) best[c] = v; });
      h += `<div class="wdr">${Array.from({ length: LEN }, (_, i) => `<span class="${m[i] || (a[i] ? 'f' : '')}${flip === r ? ' flip' : ''}" style="animation-delay:${flip === r ? i * 120 : 0}ms"${m[i] ? ` role="img" aria-label="${show(a[i])}: ${names[m[i]]()}"` : ''}>${a[i] ? show(a[i]) : ''}</span>`).join('')}</div>`;
    }
    $('wg').innerHTML = h;
    $('wk').innerHTML = KB[lang].map((r, k) => `<div>${k === 2 ? `<button class="wide" data-k="enter" aria-label="${T('Проверить', 'Tekshirish', 'Enter')}">✓</button>` : ''}${r.map(c => `<button data-k="${c}" class="${['', 'n', 'y', 'g'][best[c] || 0]}">${show(c)}</button>`).join('')}${k === 2 ? `<button class="wide" data-k="back" aria-label="${T('Стереть', 'O\'chirish', 'Backspace')}">⌫</button>` : ''}</div>`).join('');
    const win = g.t.includes(g.w), W = tok(g.w).map(show).join('');
    $('wm').textContent = over ? (win ? T(`Угадали: ${W}!`, `Topdingiz: ${W}!`, `You got it: ${W}!`) : T(`Было слово ${W}`, `So'z: ${W}`, `The word was ${W}`)) + (mode === 'day' ? T(' Новое слово завтра.', ' Yangi so\'z ertaga.', ' New word tomorrow.') : '') : msg || T(`Попытка ${g.t.length + 1} из ${TRY}`, `${g.t.length + 1}-urinish, jami ${TRY} ta`, `Try ${g.t.length + 1} of ${TRY}`);
    root.querySelectorAll('#wt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === mode));
    const s = stat(), d = today(); $('w1').textContent = s.w; $('w2').textContent = s.last >= d - 1 ? s.streak : 0; $('w3').textContent = s.best;
    $('wl').value = lang; $('wn').hidden = mode === 'day'; $('wuz').hidden = lang !== 'uz';
    if (over && mode === 'day') { if (!$('wsh').firstChild) Ladya.share.buttons($('wsh'), 'words', text); } else $('wsh').innerHTML = '';
  };
  const enter = () => {
    const g = game(); if (done(g)) return;
    if (cur.length < LEN) { msg = T('Нужно пять букв', 'Beshta harf kerak', 'Five letters needed'); draw(); return; }
    const w = cur.join('');
    if (g.t.includes(w)) { msg = T('Это слово уже было', 'Bu so\'z bo\'lgan edi', 'You already tried that'); draw(); return; }
    if (lang === 'ru' && !OK.has(w)) { msg = T('Такого слова нет в словаре', 'Lug\'atda bunday so\'z yo\'q', 'Not in the dictionary'); S.bad(); draw(); return; }
    g.t.push(w); cur = []; msg = '';
    const over = done(g), win = w === g.w;
    if (over && mode === 'day') { const s = stat(); if (win) { s.w++; s.streak = s.last === g.d - 1 ? s.streak + 1 : 1; s.last = g.d; s.best = Math.max(s.best, s.streak); } else s.streak = 0; }
    else if (over && win) stat().w++;
    save(); draw(g.t.length - 1);
    if (!over) { S.tap(); return; }
    win ? S.good() : S.bad();
    const md = mode, lg = lang; setTimeout(() => { if (!vis || mode !== md || lang !== lg) return; Ladya.result.show({ kind: win ? 'win' : 'lose', say: false, title: win ? 'Слово угадано!' : 'Не угадали', sub: '', stats: win ? [['Попыток', g.t.length]] : [], extra: el => { const p = document.createElement('p'); p.className = 'wdans'; p.setAttribute('translate', 'no'); p.textContent = tok(g.w).map(show).join(''); el.appendChild(p); const b = document.createElement('div'); el.appendChild(b); if (md === 'day') Ladya.share.buttons(b, 'words', text); }, buttons: [{ label: 'Тренировка', primary: true, fn: () => { mode = 'free'; fresh(); } }] }); }, 1100);
  };
  const fresh = () => { free[lang] = null; cur = []; msg = ''; draw(); };
  const key = k => {
    if (done(game())) return; msg = '';
    if (k === 'enter') { enter(); return; }
    if (k === 'back') cur.pop(); else if (cur.length < LEN) cur.push(k);
    draw();
  };
  $('wk').addEventListener('click', e => { const b = e.target.closest('button'); if (b) key(b.dataset.k); });
  addEventListener('keydown', e => {
    if (!vis || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.rs,.pmodal') || (e.target.closest && e.target.closest('input,select,textarea'))) return;
    if (e.key === 'Enter') { if (e.target.closest && e.target.closest('button,a')) { if (!e.target.closest('#wk')) return; } e.preventDefault(); key('enter'); return; }
    if (e.key === 'Backspace') { e.preventDefault(); key('back'); return; }
    let c = e.key.toLowerCase(); if (c === 'ё') c = 'е'; if (c.length !== 1) return;
    if (lang === 'uz') {                                     // s+h, c+h, o+', g+' с клавиатуры складываются в одну букву
      const l = cur[cur.length - 1];
      if (/['`ʻʼ‘’]/.test(c)) { if (l === 'o' || l === 'g') { cur[cur.length - 1] = l + "'"; e.preventDefault(); draw(); } return; }
      if (c === 'h' && (l === 's' || l === 'c')) { cur[cur.length - 1] = l + 'h'; draw(); return; }
      if (c === 'c') { if (cur.length < LEN && !done(game())) { cur.push('c'); draw(); } return; }
    }
    if (KB[lang].flat().includes(c)) key(c);
  });
  $('wt').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { mode = b.dataset.v; cur = []; msg = ''; draw(); } });
  $('wl').onchange = () => { lang = $('wl').value; cur = []; msg = ''; $('wsh').innerHTML = ''; save(); draw(); $('wl').blur(); };
  $('wn').onclick = e => { fresh(); e.target.blur(); };
  if (Ladya.i18n) Ladya.i18n.onChange(() => draw());
  draw();
  return { show() { vis = true; draw(); }, hide() { vis = false; } };
});
