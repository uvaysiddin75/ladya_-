/* Дурак подкидной, 36 карт: с компьютером и с другом онлайн. Правила — в durak-core.js */
Ladya.register('durak', function (root, api) {
  const X = DurakCore, N = Ladya.net, V = Ladya.voice, S = Ladya.sfx;
  const SU = ['♠', '♣', '♦', '♥'], SN = ['пики', 'трефы', 'бубны', 'червы'];
  const RK = () => ['6', '7', '8', '9', '10'].concat(Ladya.i18n && Ladya.i18n.lang !== 'ru' ? ['J', 'Q', 'K', 'A'] : ['В', 'Д', 'К', 'Т']);
  const RN = ['шестёрка', 'семёрка', 'восьмёрка', 'девятка', 'десятка', 'валет', 'дама', 'король', 'туз'];

  root.classList.remove('stage');
  root.innerHTML = `
  <div class="modes" role="tablist"><button data-m="cpu">С компьютером</button><button data-m="online">С другом онлайн</button></div>
  <div class="stage">
    <div class="dkw"><div class="dktop"><span class="pl" id="dkon"></span><div class="dkopp" id="dkopp"></div></div>
      <div class="dkmid"><div class="dkdeck" id="dkdeck"></div><div class="dktab" id="dktab" aria-label="Карты на столе"></div></div>
      <div class="dkact"><button class="btn alt" id="dktake">Беру</button><button class="btn alt" id="dkend">Бито</button></div>
      <div class="dkhand" id="dkhand" aria-label="Ваши карты"></div></div>
    <div class="panel">
      <div class="status" id="dks" role="status"></div>
      <div class="score"><div><b id="dkn">0</b><span>В колоде</span></div><div><b id="dkt" translate="no">♠</b><span>Козырь</span></div><div><b id="dko">0</b><span>В отбое</span></div></div>
      <label id="dklw">Соперник<select id="dkl"><option value="1">Новичок</option><option value="2">Любитель</option><option value="3">Мастер</option></select></label>
      <div id="dklobby" class="lobby"></div>
      <button class="btn" id="dknew">Новая партия</button>
      <button class="btn ghost" id="dkres">Сдаться</button>
      <details class="rules"><summary>Правила подкидного дурака</summary><ul>
        <li>Первым ходит тот, у кого младший козырь.</li>
        <li>Отбивайтесь старшей картой той же масти или козырем. Не можете или не хотите — нажмите «Беру».</li>
        <li>Подкидывать можно карты того же достоинства, что уже лежат на столе, не больше шести за кон.</li>
        <li>Отбились — ходите следующим. Взяли — снова ходит соперник.</li>
        <li>Колода кончилась, и у кого-то не осталось карт — он выиграл. Остались с картами — вы дурак.</li>
      </ul></details>
    </div>
  </div>`;
  const $ = id => root.querySelector('#' + id);
  const games = {};
  let mode = 'cpu', G = null, M = null, lob = null, job = 0, busy = false, lastKey = null;
  $('dkl').value = String(Math.min(3, Ladya.me.prefs().lvl || 2));

  const me = () => mode === 'online' ? (M && M.side >= 0 ? M.side : 0) : 0;
  const canMove = () => !busy && !!G.s && !G.over && X.actor(G.s) === me() && (mode === 'cpu' || (!!M && M.status === 'active' && M.side >= 0));
  const card = (c, tag, cls, attr) => `<${tag} class="kard ${X.suit(c) > 1 ? 'red' : ''} ${cls || ''}" ${attr || ''} aria-label="${RN[X.rank(c)]} ${SN[X.suit(c)]}"><b translate="no">${RK()[X.rank(c)]}</b><i translate="no">${SU[X.suit(c)]}</i></${tag}>`;
  const back = '<span class="kard kback"></span>';

  const draw = () => {
    const s = G.s, on = mode === 'online';
    $('dklw').hidden = on; $('dklobby').hidden = !on; $('dknew').hidden = on;
    $('dkres').hidden = !!G.over || !s || (on && !(M && M.status === 'active' && M.side >= 0));
    if (!s) {
      ['dkopp', 'dkdeck', 'dktab', 'dkhand', 'dkon'].forEach(i => { $(i).innerHTML = ''; });
      $('dktake').hidden = $('dkend').hidden = true; $('dkon').hidden = true;
      $('dks').textContent = M && M.status === 'open' ? 'Ждём соперника…' : 'Пригласите друга или выберите соперника'; return;
    }
    const m = me(), watch = on && M.side < 0, can = canMove(), ms = can ? X.legal(s) : [], ok = new Set(ms.map(x => +x.slice(1)));
    const opp = 1 - m;
    $('dkon').hidden = false;
    $('dkon').textContent = (on ? ((M.names || {})[opp ? M.b : M.a] || 'Игрок') : 'Компьютер') + ': ' + s.h[opp].length;
    $('dkon').classList.toggle('on', !G.over && X.actor(s) === opp);
    $('dkopp').innerHTML = s.h[opp].map(() => back).join('');
    $('dkdeck').innerHTML = s.deck.length ? card(s.trumpCard, 'span', 'ktr') + (s.deck.length > 1 ? back : '') + `<em>${s.deck.length}</em>` : `<span class="ksuit${s.trump > 1 ? ' red' : ''}" translate="no">${SU[s.trump]}</span>`;
    $('dktab').innerHTML = s.table.length ? s.table.map(p => `<div class="kpair">${card(p[0], 'span')}${p.length > 1 ? card(p[1], 'span', 'ktop') : ''}</div>`).join('') : '';
    const h = s.h[m].slice().sort((a, b) => (X.suit(a) === s.trump) - (X.suit(b) === s.trump) || X.suit(a) - X.suit(b) || X.rank(a) - X.rank(b));
    $('dkhand').innerHTML = watch ? h.map(() => back).join('') : h.map(c => card(c, 'button', can ? (ok.has(c) && ms.some(x => x.slice(1) === String(c)) ? 'can' : 'no') : '', `data-c="${c}"${can && ms.some(x => x.slice(1) === String(c)) ? '' : ' aria-disabled="true"'}`)).join('');
    $('dktake').hidden = !ms.includes('t'); $('dkend').hidden = !ms.includes('e'); $('dkend').textContent = s.taking ? 'Хватит' : 'Бито';
    $('dkn').textContent = s.deck.length; $('dkt').textContent = SU[s.trump]; $('dkt').style.color = s.trump > 1 ? '#e0392b' : ''; $('dko').textContent = s.out.length;
    let st;
    if (G.over) { st = G.over; maybeShow(); }
    else if (watch) st = 'Вы смотрите партию';
    else if (X.actor(s) === m) st = m !== s.att ? 'Отбивайтесь или берите' : s.taking ? 'Соперник берёт. Можно подкинуть' : s.table.length ? 'Подкиньте карту или нажмите «Бито»' : 'Ваш ход';
    else st = s.taking ? 'Вы берёте. Соперник подкидывает' : on ? 'Ход соперника' : 'Компьютер думает…';
    $('dks').textContent = st;
  };

  const fin = o => o === 'draw' ? 'Ничья: карты кончились у обоих' : o === me() ? 'Победа: соперник остался в дураках' : 'Поражение: вы остались в дураках';
  const play = m => {
    const n = X.apply(G.s, m); if (!n) return false;
    G.s = n; G.mv.push(m); S.card();
    if (n.over !== null) {
      if (mode === 'cpu') { G.over = fin(n.over); N.record('durak', 'cpu', n.over === 'draw' ? 'd' : n.over === 0 ? 'w' : 'l'); }
    }
    return true;
  };
  const cpu = () => {
    if (mode !== 'cpu' || G.over || X.actor(G.s) !== 1) return;
    const my = ++job, g0 = G; busy = true; draw();
    setTimeout(() => { if (my !== job || G !== g0) return; busy = false; play(X.think(G.s, +$('dkl').value)); draw(); cpu(); }, 850);
  };
  const act = m => {
    if (!canMove() || !play(m)) return;
    if (mode === 'online') {
      const o = G.s.over;
      if (o !== null) { busy = true; draw(); lob.push({ moves: G.mv.slice(), status: 'over', result: { win: o === 'draw' ? null : o ? M.b : M.a, why: 'финиш' } }); }
      else { lob.push({ moves: G.mv.slice() }); draw(); }
      return;
    }
    draw(); cpu();
  };
  $('dkhand').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b || !canMove()) return; const m = X.legal(G.s).find(x => x.slice(1) === b.dataset.c); if (m) act(m); else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } });
  $('dktake').onclick = () => act('t'); $('dkend').onclick = () => act('e');

  const restart = () => { job++; busy = false; G = games.cpu = { s: X.start(Math.floor(Math.random() * 4294967296)), mv: [], over: null }; draw(); cpu(); };
  $('dknew').onclick = restart;
  $('dkres').onclick = async () => {
    if (G.over || (Ladya.me.prefs().confirmResign && !(await Ladya.result.resign())) || G.over) return;
    if (mode === 'cpu') { job++; busy = false; G.over = 'Вы сдались'; N.record('durak', 'cpu', 'l'); draw(); }
    else if (M && M.status === 'active' && M.side >= 0) lob.push({ status: 'over', result: { win: M.side ? M.a : M.b, why: 'resign' } });
  };
  const maybeShow = () => {
    if (mode === 'online' && M) { if (lastKey === M.id) return; lastKey = M.id; } else { if (G.shown) return; G.shown = 1; }
    setTimeout(() => {
      if (!G.over || root.closest('[hidden]')) return;
      const t = G.over, i = t.indexOf(':'), sub = i < 0 ? '' : t.slice(i + 2);
      Ladya.result.show({ kind: /^Ничья/.test(t) ? 'draw' : /^Победа/.test(t) ? 'win' : /^Партия/.test(t) ? 'info' : 'lose', title: i < 0 ? t : t.slice(0, i), sub: sub.charAt(0).toUpperCase() + sub.slice(1), stats: [], buttons: [{ label: 'Новая партия', primary: true, fn: () => { if (mode === 'online') { lob.leave(); M = null; games.online = G = { s: null, mv: [], over: null }; draw(); } else restart(); } }] });
    }, 700);
  };

  // ---------- онлайн ----------
  const onMatch = (m, info) => {
    const side = m.a === info.me ? 0 : m.b === info.me ? 1 : -1, same = M && M.id === m.id, before = same && games.online ? games.online.mv.length : 0;
    if (m.status === 'over' && !same) lastKey = m.id;
    M = Object.assign({}, m, { me: info.me, names: info.names, side });
    if (mode !== 'online') return;
    if (m.status === 'open') { games.online = G = { s: null, mv: [], over: null }; draw(); return; }
    if (same && m.status === 'active' && before > (m.moves || []).length) return;       // наш ход ещё в пути
    const g = { s: X.start(NardyCore.hash(m.id + ':deck')), mv: [], over: null };
    for (const x of m.moves || []) { const n = X.apply(g.s, x); if (!n) break; g.s = n; g.mv.push(x); }
    games.online = G = g; busy = false;
    if (m.status === 'over' && m.result) {
      const r = m.result, w = r.win === m.a ? 0 : 1;
      G.over = side < 0 ? 'Партия окончена' : r.why === 'resign' ? (w === side ? 'Победа: соперник сдался' : 'Поражение: вы сдались') : !r.win ? (r.why === 'финиш' ? fin('draw') : 'Ничья') : fin(w);
      if (side >= 0) N.record('durak', 'online', !r.win ? 'd' : w === side ? 'w' : 'l', m.id);
    } else if (g.mv.length > before && X.actor(g.s) === side) V.say('Ваш ход');
    draw();
  };
  const setMode = md => {
    mode = md; job++; busy = false;
    root.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === md));
    if (md === 'online') {
      G = games.online || (games.online = { s: null, mv: [], over: null });
      if (!lob) lob = N.lobby($('dklobby'), 'durak', { onMatch, note: 'Дурак на рейтинг не влияет.', onError: () => Ladya.net.toast('Ход не отправился. Проверьте интернет и обновите страницу.') });
      if (M) onMatch(M, { me: M.me, names: M.names }); else draw();
    } else if (!games.cpu) restart(); else { G = games.cpu; draw(); cpu(); }
  };
  root.querySelector('.modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.m !== mode) setMode(b.dataset.m); });
  if (Ladya.i18n) Ladya.i18n.onChange(() => draw());
  setMode(N.inviteFor('durak') ? 'online' : 'cpu');
  return { show() { if (N.inviteFor('durak') && mode !== 'online') setMode('online'); } };
});
