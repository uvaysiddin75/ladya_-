/* Ладья: каталог, вкладки и общий каркас для игр */
// старые телефоны (WebView до версии 99) не знают roundRect
if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
  const v = (Array.isArray(r) ? r : [r]).map(k => +k || 0), [a, b = a, c = a, d = b] = v;
  const m = Math.min(Math.abs(w), Math.abs(h)) / 2, q = k => Math.max(0, Math.min(k, m));
  this.moveTo(x + q(a), y); this.arcTo(x + w, y, x + w, y + h, q(b)); this.arcTo(x + w, y + h, x, y + h, q(c)); this.arcTo(x, y + h, x, y, q(d)); this.arcTo(x, y, x + w, y, q(a)); this.closePath();
};
var Ladya = (function () {
  const C = { plum: '#1a1238', coral: '#ff5a36', lemon: '#ffd84a', cream: '#ffe9c9', teal: '#2bb8a4', sky: '#59b7f0', pink: '#ff8fb1' };
  const factories = {};
  const register = (id, f) => { factories[id] = f; };
  const load = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

  function boot() {
    const $ = id => document.getElementById(id);
    const checker=(x,y,s,n,a,b)=>{let o='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)o+=`<rect x="${x+c*s}" y="${y+r*s}" width="${s}" height="${s}" fill="${(r+c)%2?b:a}"/>`;return o};
const rookP=(x,y,s,f,sh)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="20" cy="47" rx="17" ry="4" fill="rgba(0,0,0,.2)"/><path d="M6 46h28v-5h-3l-2-17h3V11h-5v5h-4v-5h-6v5h-4v-5H6v13h3L7 41H4z" fill="${f}"/><path d="M20 11h3v5h4v-5h5v13h-3l2 17h3v5H20z" fill="${sh}"/></g>`;
const iso=(x,y,s,a,b,c)=>`<path d="M${x} ${y-s}L${x+s} ${y-s/2}L${x} ${y}L${x-s} ${y-s/2}z" fill="${a}"/><path d="M${x-s} ${y-s/2}L${x} ${y}V${y+s}L${x-s} ${y+s/2}z" fill="${b}"/><path d="M${x+s} ${y-s/2}L${x} ${y}V${y+s}L${x+s} ${y+s/2}z" fill="${c}"/>`;
const covers={
gems:`<rect width="160" height="100" fill="#59b7f0"/><rect y="50" width="160" height="50" fill="#ffd9b8"/><circle cx="132" cy="22" r="11" fill="${C.lemon}"/>${[[80,42],[64,50],[96,50],[48,58],[80,58],[112,58],[64,66],[96,66],[80,74]].map(([x,y])=>iso(x,y,16,'#5cc091','#80543f','#5f3b2e')).join('')}${iso(48,42,9,'#8b6a79','#7b5b6b','#5a4150')}${iso(48,27,16,'#ffb3c9','#f387ac','#d9608f')}${iso(98,48,13,'#27b7b5','#1c8fa0','#14707e')}<path d="M80 40l7 8-3 13h-8l-3-13z" fill="#7d9bff"/><path d="M80 40l7 8-3 13h-4z" fill="#3454d8"/>`,
penalty:`<rect width="160" height="100" fill="#2d5f8f"/><rect y="66" width="160" height="34" fill="#3fae5a"/><g stroke="#fff" stroke-width=".8" opacity=".5">${[...Array(12)].map((_,i)=>`<path d="M${30+i*9} 16v50"/>`).join('')}${[...Array(6)].map((_,i)=>`<path d="M26 ${16+i*9}h108"/>`).join('')}</g><path d="M26 66V15h108v51" fill="none" stroke="#fff" stroke-width="4"/><g transform="rotate(-48 84 48)"><rect x="76" y="36" width="16" height="24" rx="5" fill="${C.lemon}"/><circle cx="84" cy="28" r="7" fill="#e8b48c"/><path d="M78 38 68 24M90 38l10-14" stroke="${C.lemon}" stroke-width="5" stroke-linecap="round"/><path d="M80 60v14M88 60v14" stroke="${C.plum}" stroke-width="5" stroke-linecap="round"/></g><circle cx="118" cy="30" r="9" fill="#fff" stroke="${C.plum}" stroke-width="2"/><path d="m118 26 4 3-1.5 4.5h-5L114 29z" fill="${C.plum}"/>`,
nardy:`<rect width="160" height="100" fill="#5a2f1c"/><rect x="8" y="8" width="68" height="84" fill="#f3d9b1"/><rect x="84" y="8" width="68" height="84" fill="#f3d9b1"/>${[...Array(12)].map((_,i)=>{const x=8+(i%12)*11.3+(i>5?8:0);return `<path d="M${x} 8h11.3L${x+5.6} 44z" fill="${i%2?'#c8643c':'#8c3f25'}"/><path d="M${x} 92h11.3L${x+5.6} 56z" fill="${i%2?'#8c3f25':'#c8643c'}"/>`}).join('')}${[0,1,2,3].map(k=>`<circle cx="146" cy="${14+k*9}" r="5.5" fill="#fff" stroke="#9b866f"/><circle cx="14" cy="${86-k*9}" r="5.5" fill="${C.plum}" stroke="#7a6bb8"/>`).join('')}<g transform="rotate(12 64 50)"><rect x="52" y="38" width="24" height="24" rx="5" fill="#fff"/><g fill="${C.plum}"><circle cx="58" cy="44" r="2.5"/><circle cx="70" cy="44" r="2.5"/><circle cx="64" cy="50" r="2.5"/><circle cx="58" cy="56" r="2.5"/><circle cx="70" cy="56" r="2.5"/></g></g><g transform="rotate(-14 100 50)"><rect x="88" y="38" width="24" height="24" rx="5" fill="${C.coral}"/><g fill="#fff"><circle cx="94" cy="44" r="2.5"/><circle cx="106" cy="44" r="2.5"/><circle cx="94" cy="50" r="2.5"/><circle cx="106" cy="50" r="2.5"/><circle cx="94" cy="56" r="2.5"/><circle cx="106" cy="56" r="2.5"/></g></g>`,
durak:`<rect width="160" height="100" fill="#1f7a5c"/><g transform="rotate(-16 56 60)"><rect x="34" y="22" width="44" height="62" rx="6" fill="#fff"/><path d="M56 40c-9-8-15 3 0 14 15-11 9-22 0-14z" fill="#e0392b"/></g><g transform="rotate(2 82 60)"><rect x="60" y="18" width="44" height="62" rx="6" fill="#fff"/><path d="M82 36 93 49 82 62 71 49z" fill="#e0392b"/></g><g transform="rotate(18 108 60)"><rect x="86" y="22" width="44" height="62" rx="6" fill="#fff"/><path d="M108 38c-16 12-12 21-2 17l-3 7h10l-3-7c10 4 14-5-2-17z" fill="${C.plum}"/></g>`,
quiz:`<rect width="160" height="100" fill="${C.teal}"/><circle cx="62" cy="54" r="28" fill="#fff" stroke="${C.plum}" stroke-width="4"/><path d="m62 42 11 8-4 13H55l-4-13z" fill="${C.plum}"/><path d="M62 42V27M73 50l14-5M69 63l9 13M55 63l-9 13M51 50l-14-5" stroke="${C.plum}" stroke-width="4"/><path d="M96 14h42a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8h-22l-12 12V56h-8a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z" fill="${C.lemon}"/><text x="117" y="46" text-anchor="middle" font-family="Unbounded,sans-serif" font-weight="700" font-size="30" fill="${C.plum}">?</text>`,
words:`<rect width="160" height="100" fill="#4b2fb8"/>${[['С','#2bb8a4'],['Л','#ffd84a'],['О','#fff'],['В','#2bb8a4'],['О','#ff8fb1']].map(([t,f],i)=>`<rect x="${12+i*28}" y="${36+(i%2)*6}" width="25" height="25" rx="5" fill="${f}"/><text x="${24.5+i*28}" y="${54+(i%2)*6}" text-anchor="middle" font-family="Unbounded,sans-serif" font-weight="700" font-size="15" fill="${C.plum}">${t}</text>`).join('')}`,
chess:`<rect width="160" height="100" fill="${C.coral}"/><circle cx="128" cy="24" r="16" fill="${C.lemon}" opacity=".9"/>${checker(18,52,12,4,C.cream,'#e98a64').replace(/<rect/g,'<rect opacity=".95"')}${rookP(84,18,1.5,C.plum,'#0e0a22')}`,
ttt:`<rect width="160" height="100" fill="${C.lemon}"/><g stroke="${C.plum}" stroke-width="5" stroke-linecap="round"><path d="M66 14v72M96 14v72M40 40h82M40 64h82"/></g><g stroke="${C.coral}" stroke-width="7" stroke-linecap="round"><path d="M46 18l14 14M60 18 46 32M104 70l14 14M118 70l-14 14"/></g><circle cx="81" cy="52" r="8" fill="none" stroke="${C.plum}" stroke-width="6"/><circle cx="111" cy="27" r="8" fill="none" stroke="${C.plum}" stroke-width="6"/>`,
memory:`<rect width="160" height="100" fill="${C.plum}"/><g transform="rotate(-10 50 55)"><rect x="28" y="26" width="40" height="54" rx="7" fill="#3a2e6e"/></g><g transform="rotate(4 80 50)"><rect x="60" y="20" width="40" height="54" rx="7" fill="#fff"/><path d="m80 33 4.5 9 10 1.4-7.2 7 1.7 9.9-9-4.7-9 4.7 1.7-9.9-7.2-7 10-1.4z" fill="${C.coral}"/></g><g transform="rotate(14 112 55)"><rect x="94" y="30" width="40" height="54" rx="7" fill="#fff"/><path d="m114 43 4.5 9 10 1.4-7.2 7 1.7 9.9-9-4.7-9 4.7 1.7-9.9-7.2-7 10-1.4z" fill="${C.coral}"/></g>`,
checkers:`<rect width="160" height="100" fill="#e98a64"/>${checker(30,10,10,8,C.cream,'#b85a3a')}<g><circle cx="65" cy="45" r="8" fill="${C.plum}"/><circle cx="85" cy="65" r="8" fill="#fff" stroke="${C.plum}" stroke-width="2"/><circle cx="95" cy="35" r="8" fill="${C.plum}"/></g>`,
sudoku:`<rect width="160" height="100" fill="#fff"/><g stroke="${C.plum}" stroke-width="1" opacity=".3">${[...Array(10)].map((_,i)=>`<path d="M${35+i*10} 5v90M35 ${5+i*10}h90"/>`).join('')}</g><g stroke="${C.plum}" stroke-width="2.5"><path d="M65 5v90M95 5v90M35 35h90M35 65h90"/><rect x="35" y="5" width="90" height="90" fill="none"/></g><g font-family="Unbounded,sans-serif" font-size="8" fill="${C.coral}" text-anchor="middle">${[[0,0,5],[2,1,3],[4,2,9],[7,0,1],[1,5,7],[5,4,2],[8,8,6],[6,6,4],[3,7,8]].map(([c,r,n])=>`<text x="${40+c*10}" y="${13+r*10}">${n}</text>`).join('')}</g>`,
snake:`<rect width="160" height="100" fill="${C.plum}"/><path d="M20 70h40V40h40v30h30" fill="none" stroke="${C.teal}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="130" cy="70" r="8" fill="${C.teal}"/><circle cx="133" cy="67" r="2" fill="#fff"/><circle cx="140" cy="30" r="6" fill="${C.coral}"/>`,
ships:`<rect width="160" height="100" fill="${C.sky}"/><path d="M0 70q20-8 40 0t40 0 40 0 40 0v30H0z" fill="#2f86c8"/><path d="M40 62h80l-10 14H52z" fill="${C.plum}"/><rect x="62" y="48" width="30" height="14" fill="#fff"/><rect x="96" y="40" width="6" height="22" fill="${C.coral}"/>`,
blocks:`<rect width="160" height="100" fill="#2a2150"/>${[[50,70,C.coral],[62,70,C.coral],[74,70,C.lemon],[86,70,C.lemon],[86,58,C.lemon],[98,70,C.teal],[98,58,C.teal],[110,70,C.teal],[62,58,C.pink],[74,30,C.sky],[86,30,C.sky],[86,18,C.sky]].map(([x,y,f])=>`<rect x="${x}" y="${y}" width="11" height="11" rx="2" fill="${f}"/>`).join('')}`,
daily:`<rect width="160" height="100" fill="#2bb8a4"/>${checker(40,8,10,8,C.cream,'#1f8f80')}<circle cx="128" cy="22" r="14" fill="${C.lemon}"/><text x="128" y="28" text-anchor="middle" font-size="18" font-family="Unbounded,sans-serif" fill="${C.plum}">1</text><text x="80" y="66" text-anchor="middle" font-size="44" fill="${C.plum}">♚</text><text x="60" y="52" text-anchor="middle" font-size="30" fill="#fff">♛</text>`,
g2048:`<rect width="160" height="100" fill="#f59b3a"/>${[[34,18,'2','#ffe9c9'],[84,18,'4','#ffd08a'],[34,56,'8','#ff8a5c'],[84,56,'2048','#ffd84a']].map(([x,y,t,f])=>`<rect x="${x}" y="${y}" width="42" height="34" rx="6" fill="${f}"/><text x="${x+21}" y="${y+23}" text-anchor="middle" font-family="Unbounded,sans-serif" font-weight="700" font-size="${t.length>2?13:17}" fill="${C.plum}">${t}</text>`).join('')}`,
mines:`<rect width="160" height="100" fill="#59b7f0"/>${checker(34,8,14,6,'#cfe6f8','#a9d1ee')}<circle cx="80" cy="50" r="15" fill="${C.plum}"/><path d="M80 28v10M80 62v10M58 50h10M92 50h10M64 34l7 7M96 66l-7-7M96 34l-7 7M64 66l7-7" stroke="${C.plum}" stroke-width="4" stroke-linecap="round"/><circle cx="75" cy="45" r="4" fill="#fff" opacity=".8"/><path d="M110 70v-18l14 6z" fill="${C.coral}"/>`,
football:`<rect width="160" height="100" fill="#59b7f0"/><rect y="58" width="160" height="42" fill="#3fae5a"/><rect y="58" width="160" height="5" fill="#2f8f47"/><g fill="none" stroke="#fff" stroke-width="2"><path d="M8 58V30h16v28M152 58V30h-16v28"/></g><g stroke="#fff" stroke-width=".8" opacity=".7"><path d="M11 30v28M15 30v28M19 30v28M8 38h16M8 46h16M149 30v28M145 30v28M141 30v28M136 38h16M136 46h16"/></g><circle cx="52" cy="40" r="7" fill="${C.coral}"/><rect x="46" y="46" width="12" height="14" rx="3" fill="${C.coral}"/><circle cx="108" cy="40" r="7" fill="#3d6bff"/><rect x="102" y="46" width="12" height="14" rx="3" fill="#3d6bff"/><circle cx="80" cy="30" r="8" fill="#fff" stroke="${C.plum}" stroke-width="2"/><path d="M78 28l4 0 1 4-3 2-3-2z" fill="${C.plum}"/>`
};
    const games = [
      { id: 'gems', t: 'Самоцветье', c: ['Аркады', 'Приключения'], d: 'Большой 3D-мир из кубиков от первого лица: исследуйте, копайте, стройте дом, мастерите вещи и ищите самоцветы.', r: 'Добывайте блоки, мастерите инструменты и стройте что угодно. Мир каждый раз новый и сохраняется сам.' },
      { id: 'penalty', t: 'Пенальти', c: ['Аркады'], d: 'Бейте по воротам и ловите мячи. Серия 5 на 5 или удары до первого промаха, рекордом можно поделиться.', r: 'Прицельтесь, удержите и отпустите, когда шкала на зелёном. В воротах нажмите туда, куда летит мяч.' },
      { id: 'nardy', t: 'Нарды', c: ['Настольные', 'Для двоих'], d: 'Длинные нарды с компьютером, с другом онлайн или вдвоём за одним экраном. Онлайн-победы идут в рейтинг.', r: 'Проведите все 15 шашек по кругу в свой дом и снимите их раньше соперника. Кости бросаются сами.' },
      { id: 'durak', t: 'Дурак', c: ['Карточные', 'Для двоих'], d: 'Подкидной дурак на 36 карт: против компьютера или с другом онлайн.', r: 'Отбивайтесь старшей картой той же масти или козырем. Кто остался с картами, тот и дурак.' },
      { id: 'quiz', t: 'Футбольная викторина', c: ['Викторины'], d: 'Десять вопросов об игроках, клубах и чемпионатах мира. Поделитесь результатом с друзьями.', r: 'Выберите верный ответ из четырёх, пока не вышло время.' },
      { id: 'words', t: 'Слова', c: ['Головоломки', 'Логика'], d: 'Угадайте слово из пяти букв за шесть попыток. Каждый день новое слово, на русском и узбекском.', r: 'Введите слово из пяти букв. Цвета покажут, какие буквы угаданы.' },
      { id: 'football', t: 'Футбол', c: ['Для двоих', 'Аркады'], d: 'Матч вдвоём на одном экране или против компьютера: мяч с физикой, маленькие ворота и герои, которые растут с каждым матчем.', r: 'Забивайте мяч в ворота соперника, пока не вышло время. Бегайте, прыгайте и бейте. Играйте ещё, чтобы улучшить героев.' },
      { id: 'daily', t: 'Задача дня', c: ['Головоломки', 'Логика'], d: 'Каждый день три новые шахматные задачи. Решайте каждый день и растите серию.', r: 'Найдите ход, после которого сопернику ставят мат. Задачи меняются каждый день.' },
      { id: 'g2048', t: '2048', c: ['Головоломки', 'Логика'], d: 'Сдвигайте плитки и соединяйте одинаковые числа, чтобы собрать 2048.', r: 'Проводите пальцем или жмите стрелки. Две плитки с одним числом сливаются в одну.' },
      { id: 'mines', t: 'Сапёр', c: ['Головоломки', 'Логика'], d: 'Найдите все мины на поле, ориентируясь по цифрам. Три уровня сложности.', r: 'Число в клетке показывает, сколько мин рядом. Ставьте флажки на клетках с минами.' },
      { id: 'chess', t: 'Шахматы', c: ['Настольные', 'Логика', 'Для двоих'], d: 'С компьютером, с другом онлайн или вдвоём за одним экраном. Есть тренер с озвучкой для новичков.', r: 'Все правила: рокировка, взятие на проходе, выбор фигуры при превращении, мат, пат и ничьи.' },
      { id: 'checkers', t: 'Шашки', c: ['Настольные', 'Для двоих'], d: 'Русские шашки с компьютером, с другом онлайн или вдвоём. Тренер с озвучкой покажет все правила.', r: 'Шашки бьют вперёд и назад, взятие обязательно, дамка ходит и бьёт через любое число полей.' },
      { id: 'sudoku', t: 'Судоку', c: ['Головоломки', 'Логика'], d: 'Новая головоломка каждый раз, три уровня, заметки и подсказки.', r: 'В каждой строке, столбце и квадрате 3 × 3 цифры от 1 до 9 встречаются по одному разу. У каждой задачи одно решение.' },
      { id: 'ships', t: 'Морской бой', c: ['Для двоих', 'Логика'], d: 'Расставьте флот и потопите корабли компьютера раньше, чем он найдёт ваши.', r: 'Флот: один четырёхпалубный, два трёхпалубных, три двухпалубных и четыре однопалубных корабля.' },
      { id: 'blocks', t: 'Блоки', c: ['Аркады', 'Головоломки'], d: 'Собирайте сплошные ряды из падающих фигур. С каждым уровнем быстрее.', r: 'Заполненный ряд исчезает. Несколько рядов за раз дают больше очков. Фигуру можно отложить в запас.' },
      { id: 'snake', t: 'Змейка', c: ['Аркады'], d: 'Собирайте яблоки, растите и не врезайтесь в себя.', r: 'Каждое яблоко добавляет 10 очков и удлиняет змейку. Управление стрелками, свайпом или кнопками.' },
      { id: 'ttt', t: 'Крестики-нолики', c: ['Для двоих', 'Логика'], d: 'С компьютером трёх уровней или с другом на одном экране.', r: 'Поставьте три своих знака в ряд по горизонтали, вертикали или диагонали.' },
      { id: 'memory', t: 'Найди пару', c: ['Головоломки'], d: 'Откройте все пары карточек за наименьшее число ходов. Три размера поля.', r: 'Открывайте по две карточки. Совпали — остаются открытыми, нет — переворачиваются обратно.' }
    ];
    const cats = ['Все', ...new Set(games.flatMap(g => g.c))];
    let cat = 'Все';
    $('facts').innerHTML = [[games.length, window.LADYA_APP ? 'игр в приложении' : 'игр без установки'], [cats.length - 1, 'категорий'], ['0 ₽', 'бесплатно']].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('');

    // вкладки
    const icon = id => `<svg viewBox="0 0 160 100" aria-hidden="true">${covers[id]}</svg>`;
    $('tabs').innerHTML = `<a href="#home" data-v="home" class="tab"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z" fill="currentColor"/></svg>Каталог</a>` +
      games.map(g => `<a href="#${g.id}" data-v="${g.id}" class="tab">${icon(g.id)}${g.t}</a>`).join('') +
      `<a href="#account" data-v="account" class="tab"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.2" fill="currentColor"/><path d="M3.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7z" fill="currentColor"/></svg>Аккаунт</a>`;

    // каталог
    const drawChips = () => $('chips').innerHTML = cats.map(c => `<button class="chip" aria-pressed="${c === cat}" data-c="${c}">${c}</button>`).join('');
    const drawGrid = () => {
      const q = $('q').value.trim().toLowerCase();
      const list = games.filter(g => (cat === 'Все' || g.c.includes(cat)) && (!q || (g.t + ' ' + g.d + ' ' + g.c.join(' ')).toLowerCase().includes(q)));
      $('grid').innerHTML = list.map(g => `<a class="card" href="#${g.id}">${icon(g.id)}<div class="in"><h3>${g.t}</h3><p>${g.d}</p><div class="tags"><span class="tag play">Играть</span>${g.c.map(c => `<span class="tag">${c}</span>`).join('')}</div></div></a>`).join('');
      $('empty').style.display = list.length ? 'none' : 'block';
      $('count').textContent = `Найдено: ${list.length}`;
    };
    $('chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; cat = b.dataset.c; drawChips(); drawGrid(); });
    $('q').addEventListener('input', () => { if (current !== 'home') location.hash = 'catalog-list'; drawGrid(); });
    $('q').addEventListener('keydown', e => { if (e.key === 'Enter') { const first = $('grid').querySelector('.card'); if (first) location.hash = first.getAttribute('href').slice(1); } });

    /* ---------- hero art ---------- */
{
  let s='<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a4f"/><stop offset="1" stop-color="#ffb36b"/></linearGradient><linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#2c2252"/><stop offset="1" stop-color="#1a1238"/></linearGradient></defs>';
  s+='<rect width="600" height="440" rx="28" fill="url(#sky)"/><circle cx="440" cy="120" r="78" fill="#ffd84a"/><circle cx="440" cy="120" r="78" fill="#fff" opacity=".18"/>';
  s+='<path d="M0 250q90-40 170-10t160-10 150 0 120 10V260H0z" fill="#ff9a6a"/>';
  const H=240,B=440,cx=300;
  for(let r=0;r<6;r++){
    const t0=r/6,t1=(r+1)/6, y0=H+(B-H)*t0**1.6, y1=H+(B-H)*t1**1.6, w0=180+520*t0**1.6, w1=180+520*t1**1.6;
    for(let c=0;c<8;c++){
      const a0=cx-w0/2+w0*c/8,a1=cx-w0/2+w0*(c+1)/8,b0=cx-w1/2+w1*c/8,b1=cx-w1/2+w1*(c+1)/8;
      s+=`<path d="M${a0} ${y0}L${a1} ${y0}L${b1} ${y1}L${b0} ${y1}z" fill="${(r+c)%2?'#e98a64':'#ffe9c9'}"/>`;
    }
  }
  // rook
  s+='<ellipse cx="236" cy="392" rx="96" ry="18" fill="#1a1238" opacity=".25"/>';
  s+='<g transform="translate(150 120)"><path d="M10 270h160v-34h-18l-12-118h18V40h-32v30h-24V40h-36v30H42V40H10v78h18L16 236H10z" fill="url(#gl)"/><path d="M90 40h18v30h24V40h32v78h-18l12 118h18v34H90z" fill="#0e0a22"/><path d="M10 40h32v6H10zM66 40h36v6H66zM28 118h4L20 236h-4z" fill="#4a3d86"/><rect x="20" y="226" width="140" height="10" fill="#0e0a22" opacity=".5"/></g>';
  // knight
  s+='<ellipse cx="452" cy="396" rx="64" ry="13" fill="#1a1238" opacity=".22"/>';
  s+='<g transform="translate(392 214)"><path d="M6 180h112v-22h-10c-6-30-2-60 4-84 6-28-6-56-34-70l-6-4-6 12c-24 4-44 20-52 40L6 74l12 14 28-6 8 8c-14 18-30 34-34 68H12v22z" fill="#fff6ee"/><path d="M78 0c28 14 40 42 34 70-6 24-10 54-4 84h10v26H70c0-40 18-70 18-100 0-30-6-56-10-80z" fill="#f0c9a8"/><circle cx="52" cy="40" r="5" fill="#1a1238"/></g>';
  // pawn
  s+='<g transform="translate(78 300)"><ellipse cx="34" cy="96" rx="40" ry="8" fill="#1a1238" opacity=".2"/><circle cx="34" cy="20" r="18" fill="#fff6ee"/><path d="M14 92h40l-6-12c-4-14-4-28 0-40H20c4 12 4 26 0 40z" fill="#fff6ee"/><path d="M34 2a18 18 0 0 1 0 36zM34 40h14c-4 12-4 26 0 40l6 12H34z" fill="#f0c9a8"/></g>';
  $('art').innerHTML=s;
}

    // вкладки игр
    const views = {}, inst = {};
    let current = null, chessSave = null;
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(() => ({ route: current, chess: chessSave }));
    const mount = id => {
      const g = games.find(x => x.id === id);
      const v = document.createElement('section');
      v.className = 'view game'; v.id = 'v-' + id; v.hidden = true;
      v.innerHTML = `<div class="ghead"><div class="wrap"><h1>${g.t}</h1><p>${g.r}</p></div></div><div class="stage" id="st-${id}"></div>`;
      $('views').appendChild(v); views[id] = v;
      const api = {
        saved: id === 'chess' ? chessSave : null,
        save: s => { if (id === 'chess') chessSave = s; },
        load, store,
        active: () => current === id
      };
      try { inst[id] = factories[id](v.querySelector('.stage'), api) || {}; }
      catch (err) { v.querySelector('.stage').innerHTML = `<p class="note">Игра не загрузилась: ${String(err.message || err).replace(/[<>&]/g, '')}</p>`; inst[id] = {}; }
    };
    const show = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      const id = games.some(g => g.id === h) || h === 'account' ? h : 'home';
      if (id !== current) {
        if (current && inst[current] && inst[current].hide) inst[current].hide();
        $('home').hidden = id !== 'home';
        for (const k in views) views[k].hidden = k !== id;
        if (id === 'account') {
          if (!views.account) { const v = document.createElement('section'); v.className = 'view'; v.id = 'v-account'; $('views').appendChild(v); views.account = v; inst.account = Ladya.accountPage(v) || {}; }
          views.account.hidden = false; if (inst.account.refresh) inst.account.refresh();
        } else if (id !== 'home') { if (!views[id]) mount(id); views[id].hidden = false; if (inst[id].show) inst[id].show(); }
        current = id;
        document.title = id === 'home' ? 'Ладья — игры онлайн' : id === 'account' ? 'Аккаунт — Ладья' : games.find(g => g.id === id).t + ' — Ладья';
        document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-current', t.dataset.v === id ? 'page' : 'false'));
        const at = document.querySelector(`.tab[data-v="${id}"]`); if (at) at.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        if (id !== 'home') scrollTo(0, 0);
      }
      if (id === 'home') { const el = h && document.getElementById(h); if (el && h !== 'home') el.scrollIntoView({ block: 'start' }); else if (h === 'home') scrollTo(0, 0); }
    };
    const chip = () => { const p = Ladya.me.me(), c = $('mechip'); if (!c) return; c.innerHTML = p ? `<span class="ava sm" style="background:${Ladya.net.esc(p.color)}">${Ladya.rewards.mine() || Ladya.net.esc(p.nick.slice(0, 1).toUpperCase())}</span><span>${Ladya.net.esc(p.nick)}</span>` : '<span>Войти</span>'; };
    Ladya.me.on(chip); Ladya.rewards.on(chip); chip(); Ladya.me.apply();
    addEventListener('hashchange', show);
    addEventListener('claude:export', e => e.detail.setRows('#grid', games.map(g => ({ 'Игра': g.t, 'Категории': g.c.join(', '), 'Описание': g.d }))));
    drawChips(); drawGrid();
    const start = d => {
      if (d && d.chess) chessSave = d.chess;
      if (d && d.route && d.route !== 'home' && !location.hash) location.hash = d.route;
      show();
    };
    if (hot && hot.ready) hot.ready(start); else start(hot && hot.data || {});
  }
  return { C, register, boot, load, store };
})();
