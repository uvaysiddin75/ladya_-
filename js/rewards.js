/* Подарок дня, задания дня и магазин наград за монеты.
   Всё хранится на устройстве. Монеты нельзя купить: их дают только за игру. */
Ladya.rewards = (function () {
  const KEY = 'ladya-rewards', T = (r, u, e) => Ladya.t3(r, u, e), M = Ladya.me, A = window.LADYA_APP && window.LadyaAndroid;
  const GIFT = [10, 15, 20, 25, 30, 40, 60];
  const FACES = { fox: ['🦊', 40], cat: ['🐱', 40], owl: ['🦉', 60], tiger: ['🐯', 60], robot: ['🤖', 80], dragon: ['🐲', 120], unicorn: ['🦄', 120], crown: ['👑', 200] };
  const BOARDS = {
    sunset: { n: 'Закат', a: '#ffe3d1', b: '#c96f8b', price: 60 }, ocean: { n: 'Океан', a: '#dff3f5', b: '#3f8fa6', price: 60 },
    lemon: { n: 'Лимон', a: '#fff6c9', b: '#c9a227', price: 90 }, grape: { n: 'Виноград', a: '#ece4fa', b: '#8466c2', price: 90 },
    stone: { n: 'Камень', a: '#e4e4e4', b: '#8b8f98', price: 120 }, gem: { n: 'Самоцвет', a: '#d9fbef', b: '#2c9c8a', price: 150 }
  };
  Object.assign(M.BOARDS, BOARDS);
  const N = {
    chess: ['шахматы', 'shaxmat', 'chess'], checkers: ['шашки', 'shashka', 'checkers'], nardy: ['нарды', 'nard', 'long backgammon'], durak: ['дурака', 'durak', 'durak'],
    ttt: ['крестики-нолики', 'iks-nol', 'noughts and crosses'], ships: ['морской бой', 'dengiz jangi', 'battleship'], penalty: ['пенальти', 'penalti', 'penalties']
  };
  const FIN = Object.keys(N);
  // задания: первое лёгкое и есть всегда, второе и третье меняются каждый день
  const THIRD = [['win', 1], ['daily', 1], ['sudoku', 1], ['gems', 60], ['win', 2]];
  const day = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const num = () => Math.floor(Date.parse(day() + 'T12:00:00Z') / 864e5);
  const quests = () => { const n = num(), g = FIN[n % FIN.length], t = THIRD[n % THIRD.length]; return [{ k: 'two', need: 2, pay: 10 }, { k: 'fin', g, need: 1, pay: 20 }, { k: t[0], need: t[1], pay: 30 }]; };
  const text = q => q.k === 'two' ? T('Поиграйте в 2 разные игры', "2 xil o'yin o'ynang", 'Play 2 different games')
    : q.k === 'fin' ? T('Доиграйте партию в ' + N[q.g][0], N[q.g][1][0].toUpperCase() + N[q.g][1].slice(1) + " o'yinini oxirigacha o'ynang", 'Finish a game of ' + N[q.g][2])
      : q.k === 'win' ? (q.need === 1 ? T('Победите в любой игре', "Istalgan o'yinda g'alaba qiling", 'Win any game') : T('Победите 2 раза', "2 marta g'alaba qiling", 'Win 2 times'))
        : q.k === 'daily' ? T('Решите задачу дня', 'Kun masalasini yeching', 'Solve a problem of the day')
          : q.k === 'sudoku' ? T('Решите судоку', 'Sudokuni yeching', 'Solve a sudoku')
            : T('Проведите минуту в Самоцветье', "Javohirlar yurtida bir daqiqa o'ynang", 'Spend a minute in Gemlands');

  let s = Object.assign({ coins: 0, gifts: 0, last: '', days: 0, seen: '', own: {}, face: '', wins: 0, asked: 0 }, Ladya.load(KEY));
  const save = () => Ladya.store(KEY, s);
  const roll = () => { const d = day(); if (s.d !== d) { s.d = d; s.p = { two: 0, fin: 0, win: 0, daily: 0, sudoku: 0, gems: 0 }; s.done = [0, 0, 0]; s.t = {}; if (s.seen !== d) { s.seen = d; s.days++; } save(); return true; } return false; };
  roll();

  const add = (k, n) => { roll(); s.p[k] = (s.p[k] || 0) + (n || 1); check(); };
  const check = () => {
    quests().forEach((q, i) => {
      if (s.done[i] || (s.p[q.k] || 0) < q.need) return;
      s.done[i] = 1; s.coins += q.pay;
      Ladya.net.toast(T('Задание выполнено: +', 'Topshiriq bajarildi: +', 'Quest done: +') + q.pay + T(' монет', ' tanga', ' coins'));
    });
    save(); draw();
  };

  /* что считается: доигранные партии, задача дня, время в игре */
  const rec = M.record;
  M.record = (game, mode, res) => {
    rec(game, mode, res);
    if (game === 'sudoku') add('sudoku');
    if (quests()[1].g === game) add('fin');
    if (res === 'w') { s.wins++; add('win'); review(); }
  };
  const mark = Ladya.daily.mark;
  Ladya.daily.mark = (st, i) => { const r = mark(st, i); add('daily'); return r; };
  setInterval(() => {
    if (document.hidden) return; if (roll()) draw();
    const g = location.hash.slice(1); if (!g || !document.getElementById('v-' + g) || g === 'account') return;
    const t = s.t[g] = (s.t[g] || 0) + 5;
    if (t === 30) add('two'); if (g === 'gems') { s.p.gems = t; if (t === 60) check(); }
    if (t % 30 === 0) save();
  }, 5000);

  /* окно оценки Google Play: только в приложении, после победы, не раньше третьего дня и не чаще раза в 90 дней.
     Показывать ли его, решает сам Google; мы не спрашиваем заранее и ничего не дарим за оценку */
  const review = () => {
    if (!A || !A.review || s.wins < 5 || s.days < 3 || Date.now() - s.asked < 90 * 864e5) return;
    s.asked = Date.now(); save(); setTimeout(() => A.review(), 4000);
  };

  /* магазин */
  const has = k => !!s.own[k];
  const buy = (kind, k) => {
    const id = kind + ':' + k, price = kind === 'face' ? FACES[k][1] : BOARDS[k].price;
    if (!has(id)) { if (s.coins < price) return; s.coins -= price; s.own[id] = 1; }
    if (kind === 'face') { s.face = s.face === k ? '' : k; publish(); } else M.setPref('board', k);
    save(); draw(); shop(); subs.forEach(f => f());
  };
  const subs = [];
  const publish = () => { if (Ladya.fb && Ladya.fb.user() && Ladya.fb.profile() && (Ladya.fb.profile().face || '') !== s.face) Ladya.fb.patch({ face: s.face }).catch(() => { }); };
  if (Ladya.fb) { let was = null; Ladya.fb.on(() => { const u = Ladya.fb.user(), p = Ladya.fb.profile(); if (!u || !p) { was = null; return; } if (was === u.uid) return; was = u.uid; if (!s.face && p.face && FACES[p.face]) { s.face = p.face; s.own['face:' + p.face] = 1; save(); } else publish(); subs.forEach(f => f()); }); }
  const face = f => FACES[f] ? FACES[f][0] : '';

  const coin = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#ffd84a"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="#c98a10" stroke-width="1.4"/><path d="M8.5 17h7v-1.4h-.8l-.4-3.7h.9V8.4h-1.4v1.2h-1V8.4h-1.6v1.2h-1V8.4H8.8v3.5h.9l-.4 3.7h-.8z" fill="#8a5a06"/></svg>';
  let dlg = null;
  function shop(first) {
    if (first) {
      dlg = document.createElement('dialog'); dlg.className = 'sdlg shop'; dlg.setAttribute('translate', 'no'); document.body.appendChild(dlg);
      dlg.addEventListener('close', () => { dlg.remove(); dlg = null; });
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-x]')) return dlg.close(); const b = e.target.closest('[data-buy]'); if (b) buy(b.dataset.kind, b.dataset.buy); });
    }
    if (!dlg) return;
    const y = dlg.scrollTop, bd = M.prefs().board;
    const tile = (kind, k, art, name, price) => { const own = has(kind + ':' + k), on = kind === 'face' ? s.face === k : bd === k, no = !own && s.coins < price;
      return `<button type="button" class="stile${on ? ' on' : ''}" data-kind="${kind}" data-buy="${k}"${no ? ' disabled' : ''}>${art}<b>${name}</b><span>${on ? T('Выбрано', 'Tanlangan', 'In use') : own ? T('Выбрать', 'Tanlash', 'Use') : coin + price}</span></button>`; };
    const nm = { fox: ['Лис', 'Tulki', 'Fox'], cat: ['Кот', 'Mushuk', 'Cat'], owl: ['Сова', "Boyo'g'li", 'Owl'], tiger: ['Тигр', "Yo'lbars", 'Tiger'], robot: ['Робот', 'Robot', 'Robot'], dragon: ['Дракон', 'Ajdar', 'Dragon'], unicorn: ['Единорог', 'Yakkashox', 'Unicorn'], crown: ['Корона', 'Toj', 'Crown'],
      sunset: ['Закат', 'Shafaq', 'Sunset'], ocean: ['Океан', 'Okean', 'Ocean'], lemon: ['Лимон', 'Limon', 'Lemon'], grape: ['Виноград', 'Uzum', 'Grape'], stone: ['Камень', 'Tosh', 'Stone'], gem: ['Самоцвет', 'Javohir', 'Gem'] };
    dlg.innerHTML = `<div class="shead"><h3>${T('Магазин наград', "Sovg'alar do'koni", 'Reward shop')}</h3><span class="coins">${coin}<b>${s.coins}</b></span></div>
      <p>${T('Монеты дают за подарки дня и задания. Купить их за деньги нельзя.', "Tangalar kunlik sovg'a va topshiriqlar uchun beriladi. Ularni pulga sotib olib bo'lmaydi.", 'Coins come from daily gifts and quests. They cannot be bought with money.')}</p>
      <h4>${T('Доски для шахмат и шашек', 'Shaxmat va shashka doskalari', 'Boards for chess and checkers')}</h4><div class="stiles">${Object.entries(BOARDS).map(([k, b]) => tile('board', k, `<i class="sbd" style="background:conic-gradient(${b.b} 25%,${b.a} 0 50%,${b.b} 0 75%,${b.a} 0) 0 0/50% 50%"></i>`, T(...nm[k]), b.price)).join('')}</div>
      <h4>${T('Значок вместо буквы в профиле', "Profilda harf o'rniga belgi", 'Profile icon')}</h4><div class="stiles">${Object.entries(FACES).map(([k, f]) => tile('face', k, `<i class="sfc">${f[0]}</i>`, T(...nm[k]), f[1])).join('')}</div>
      <div class="btns"><button type="button" class="btn ghost2" data-x>${T('Закрыть', 'Yopish', 'Close')}</button></div>`;
    if (first) dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); else dlg.scrollTop = y;
  }

  /* полоса «Сегодня» на главной */
  const box = document.getElementById('today');
  const gift = () => { roll(); if (s.last === day()) return; const n = GIFT[s.gifts % 7]; s.last = day(); s.gifts++; s.coins += n; save(); Ladya.sfx && Ladya.sfx.good(); Ladya.net.toast(T('Подарок дня: +', "Kun sovg'asi: +", 'Daily gift: +') + n + T(' монет', ' tanga', ' coins')); draw(); };
  const remind = () => A && A.reminderOn && A.reminderOn();
  function draw() {
    if (!box) return;
    const got = s.last === day(), at = got ? (s.gifts - 1) % 7 : s.gifts % 7, q = quests();
    box.innerHTML = `<div class="tdg"><div class="tdh"><h2>${T('Подарок дня', "Kun sovg'asi", 'Daily gift')}</h2><button type="button" class="coins" data-t="shop">${coin}<b>${s.coins}</b><span>${T('Магазин', "Do'kon", 'Shop')}</span></button></div>
        <ol class="days">${GIFT.map((n, i) => `<li class="${i < at || (i === at && got) ? 'ok' : i === at ? 'now' : ''}">${i < at || (i === at && got) ? '✓' : '+' + n}</li>`).join('')}</ol>
        <button type="button" class="btn main" data-t="gift"${got ? ' disabled' : ''}>${got ? T('Завтра будет новый', 'Ertaga yangisi', 'Come back tomorrow') : T('Забрать', 'Olish', 'Collect') + ' +' + GIFT[at]}</button></div>
      <div class="tdq"><h2>${T('Задания дня', 'Kun topshiriqlari', "Today's quests")}</h2><ul>${q.map((x, i) => { const have = Math.min(x.need, s.p[x.k] || 0); return `<li class="${s.done[i] ? 'ok' : ''}"><a href="#${x.k === 'fin' ? x.g : x.k === 'daily' || x.k === 'sudoku' || x.k === 'gems' ? x.k : 'catalog-list'}"><span>${s.done[i] ? '✓ ' : ''}${text(x)}</span><em>${s.done[i] ? '' : x.need > 1 && x.k !== 'gems' ? have + '/' + x.need + ' ' : ''}${coin}${x.pay}</em></a></li>`; }).join('')}</ul>
        ${A && A.setReminder ? `<label class="tdr"><input type="checkbox" data-t="rem"${remind() ? ' checked' : ''}> ${T('Напоминать раз в день в 18:00', 'Har kuni 18:00 da eslatish', 'Remind me once a day at 18:00')}</label>` : ''}</div>`;
    if (A && A.reminderText) A.reminderText(T('Ладья', 'Ladya', 'Ladya'), T('Вас ждут подарок дня и новая шахматная задача', "Sizni kun sovg'asi va yangi shaxmat masalasi kutmoqda", 'Your daily gift and a new chess problem are waiting'));
  }
  if (box) {
    box.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'gift') gift(); else if (b.dataset.t === 'shop') shop(true); });
    box.addEventListener('change', e => { if (e.target.dataset.t === 'rem') A.setReminder(e.target.checked); });
    window.__ladyaReminder = draw;                    // оболочка вызывает, когда человек ответил на запрос уведомлений
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { roll(); draw(); } });
    if (Ladya.i18n) Ladya.i18n.onChange(draw);
    draw();
  }
  return { face, mine: () => face(s.face), coins: () => s.coins, open: () => shop(true), boardOk: k => !BOARDS[k] || has('board:' + k) || M.prefs().board === k, on: f => subs.push(f), draw };
})();
