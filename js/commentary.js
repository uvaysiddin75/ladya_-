/* Голосовой комментатор: проговаривает ходы в шахматах и шашках на русском, узбекском и английском.
   Работает в любом режиме: с компьютером, вдвоём за экраном и в онлайн-партии с другом. */
Ladya.comment = (function () {
  const L = () => (Ladya.i18n ? Ladya.i18n.lang : 'ru');
  const on = () => Ladya.me.prefs().commentary !== false;
  const sp = sq => sq.replace(/([a-h])(\d)/, '$1 $2');
  const PN = {
    ru: { K: 'король', Q: 'ферзь', R: 'ладья', B: 'слон', N: 'конь', P: 'пешка' },
    uz: { K: 'shoh', Q: 'farzin', R: 'ladya', B: 'fil', N: 'ot', P: 'piyoda' },
    en: { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' }
  };
  const PRO = { ru: { Q: 'в ферзя', R: 'в ладью', B: 'в слона', N: 'в коня' }, uz: { Q: 'farzinga', R: 'ladyaga', B: 'filga', N: 'otga' }, en: { Q: 'a queen', R: 'a rook', B: 'a bishop', N: 'a knight' } };
  const SIDE = { ru: { w: 'Белые', b: 'Чёрные' }, uz: { w: 'Oq', b: 'Qora' }, en: { w: 'White', b: 'Black' } };
  const WON = { ru: { w: 'Победили белые.', b: 'Победили чёрные.' }, uz: { w: "Oq g'alaba qozondi.", b: "Qora g'alaba qozondi." }, en: { w: 'White wins.', b: 'Black wins.' } };
  const speak = t => { if (on() && t) Ladya.voice.say(t); };

  // prev — позиция до хода, m — ход, san — запись хода (с + или #), win — кто выиграл матом
  function chess(prev, m, san) {
    if (!on()) return;
    const l = L(), col = prev.turn, p = prev.b[m.f] ? prev.b[m.f][1] : 'P';
    const cap = !!prev.b[m.t] || (p === 'P' && m.t === prev.ep);
    const f = sp(Ladya.chessSq(m.f)), t = sp(Ladya.chessSq(m.t)), side = SIDE[l][col];
    let s;
    if (m.cs) s = l === 'ru' ? side + ': рокировка.' : l === 'uz' ? side + ': rokirovka.' : side + ': castles.';
    else if (l === 'ru') s = `${side}: ${PN.ru[p]} с ${f} ${cap ? 'берёт на' : 'идёт на'} ${t}.`;
    else if (l === 'uz') s = `${side}: ${PN.uz[p]} ${f} dan ${t} ga ${cap ? 'urib oladi' : 'yuradi'}.`;
    else s = `${side}: ${PN.en[p]} from ${f} ${cap ? 'takes on' : 'to'} ${t}.`;
    if (m.pr) s += l === 'ru' ? ` Пешка превращается ${PRO.ru[m.pr]}.` : l === 'uz' ? ` Piyoda ${PRO.uz[m.pr]} aylanadi.` : ` The pawn becomes ${PRO.en[m.pr]}.`;
    if (/#/.test(san || '')) s += l === 'ru' ? ' Мат! ' + WON.ru[col] : l === 'uz' ? ' Mat! ' + WON.uz[col] : ' Checkmate! ' + WON.en[col];
    else if (/\+/.test(san || '')) s += l === 'ru' ? ' Шах!' : l === 'uz' ? ' Shah!' : ' Check!';
    speak(s);
  }
  // path — массив номеров полей, caps — сколько шашек побито, sqName — имя поля
  function checkers(turn, path, caps, sqName) {
    if (!on()) return;
    const l = L(), col = turn === 1 ? 'w' : 'b', side = SIDE[l][col];
    const f = sp(sqName(path[0])), t = sp(sqName(path[path.length - 1])), n = caps || 0;
    let s;
    if (l === 'ru') s = n ? `${side}: шашка с ${f} бьёт ${n > 1 ? n + ' шашки, ' : ''}на ${t}.` : `${side}: шашка с ${f} на ${t}.`;
    else if (l === 'uz') s = n ? `${side}: shashka ${f} dan ${t} ga ${n > 1 ? n + ' ta shashkani ' : ''}urib o'tadi.` : `${side}: shashka ${f} dan ${t} ga yuradi.`;
    else s = n ? `${side}: checker from ${f} captures ${n > 1 ? n + ' checkers ' : ''}and lands on ${t}.` : `${side}: checker from ${f} to ${t}.`;
    speak(s);
  }
  function over(text) { if (/[Мм]ат(\s|$|[^а-я])/.test(text || '')) return; speak(text); }
  return { chess, checkers, over };
})();
Ladya.chessSq = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));

// Запись хода латиницей для узбекского и английского: Кf3 → Nf3, Ф: → Qx
Ladya.latinSan = function (t) {
  if (!Ladya.i18n || Ladya.i18n.lang === 'ru') return t;
  return String(t).replace(/Кр/g, 'K').replace(/Ф/g, 'Q').replace(/Л/g, 'R').replace(/С/g, 'B').replace(/К/g, 'N').replace(/:/g, 'x');
};
