/* Викторина про футбол: три уровня, в одном тесте 15 случайных вопросов, потом итог и разбор ошибок.
   Вопрос: [русский, узбекский, английский, [верный ответ, ещё три]]. Ответ: одна строка на всех языках, 'ru|латиница' или 'ru|uz|en'.
   Продолжение списка — в quiz-more.js. В вопросах указан год, чтобы ответы не устаревали. */
Ladya.quizData = [
  ['Кто стал чемпионом мира 2026 года?', '2026-yilda kim jahon chempioni bo\'ldi?', 'Who won the 2026 World Cup?', ['Испания|Ispaniya|Spain', 'Аргентина|Argentina', 'Франция|Fransiya|France', 'Бразилия|Braziliya|Brazil']],
  ['Кто стал лучшим бомбардиром чемпионата мира 2026?', '2026-yilgi jahon chempionatining eng yaxshi to\'purari kim?', 'Who was the top scorer of the 2026 World Cup?', ['Килиан Мбаппе|Kylian Mbappe', 'Лионель Месси|Lionel Messi', 'Гарри Кейн|Harry Kane', 'Эрлинг Холанд|Erling Haaland']],
  ['Какие страны вместе принимали чемпионат мира 2026?', '2026-yilgi jahon chempionatini qaysi davlatlar birga o\'tkazdi?', 'Which countries co-hosted the 2026 World Cup?', ['США, Канада, Мексика|AQSh, Kanada, Meksika|USA, Canada, Mexico', 'Испания, Португалия, Марокко|Ispaniya, Portugaliya, Marokash|Spain, Portugal, Morocco', 'Бразилия, Аргентина, Уругвай|Braziliya, Argentina, Urugvay|Brazil, Argentina, Uruguay', 'Япония, Корея, Китай|Yaponiya, Koreya, Xitoy|Japan, Korea, China']],
  ['В каком году сборная Узбекистана впервые сыграла на чемпионате мира?', 'O\'zbekiston terma jamoasi jahon chempionatida ilk bor qaysi yili o\'ynadi?', 'In what year did Uzbekistan first play at a World Cup?', ['2026', '2014', '2018', '2022']],
  ['Кто тренировал сборную Узбекистана на чемпионате мира 2026?', '2026-yilgi jahon chempionatida O\'zbekistonni kim boshqardi?', 'Who coached Uzbekistan at the 2026 World Cup?', ['Фабио Каннаваро|Fabio Cannavaro', 'Сречко Катанец|Srecko Katanec', 'Карло Анчелотти|Carlo Ancelotti', 'Эктор Купер|Hector Cuper']],
  ['В какой клуб перешёл Абдукодир Хусанов в январе 2025 года?', 'Abduqodir Husanov 2025-yil yanvarda qaysi klubga o\'tdi?', 'Which club did Abdukodir Khusanov join in January 2025?', ['Манчестер Сити|Manchester City', 'Реал Мадрид|Real Madrid', 'Арсенал|Arsenal', 'Бавария|Bavariya|Bayern Munich']],
  ['Кто к 2026 году забил больше всех голов за сборную Узбекистана?', '2026-yilgacha O\'zbekiston terma jamoasida eng ko\'p gol urgan futbolchi kim?', 'Who was Uzbekistan\'s all-time top scorer by 2026?', ['Эльдор Шомуродов|Eldor Shomurodov', 'Максим Шацких|Maksim Shatskix|Maksim Shatskikh', 'Александр Гейнрих|Aleksandr Geynrix|Alexander Geynrikh', 'Сервер Джепаров|Server Jeparov|Server Djeparov']],
  ['На каких Олимпийских играх футболисты Узбекистана сыграли впервые?', 'O\'zbekiston futbolchilari ilk bor qaysi Olimpiadada o\'ynadi?', 'At which Olympics did Uzbekistan first play football?', ['Париж 2024|Parij 2024|Paris 2024', 'Токио 2020|Tokio 2020|Tokyo 2020', 'Рио 2016|Rio 2016', 'Лондон 2012|London 2012']],
  ['Кто выиграл молодёжный Кубок Азии (до 20 лет) 2023 года в Ташкенте?', '2023-yilda Toshkentda U-20 Osiyo kubogini kim yutdi?', 'Who won the 2023 U-20 Asian Cup in Tashkent?', ['Узбекистан|O\'zbekiston|Uzbekistan', 'Япония|Yaponiya|Japan', 'Южная Корея|Janubiy Koreya|South Korea', 'Ирак|Iroq|Iraq']],
  ['В каком городе играет клуб «Пахтакор»?', '«Paxtakor» klubi qaysi shaharda o\'ynaydi?', 'Which city is the club Pakhtakor from?', ['Ташкент|Toshkent|Tashkent', 'Самарканд|Samarqand|Samarkand', 'Бухара|Buxoro|Bukhara', 'Наманган|Namangan']],
  ['Кто выиграл чемпионат мира 2022 в Катаре?', '2022-yilda Qatardagi jahon chempionatini kim yutdi?', 'Who won the 2022 World Cup in Qatar?', ['Аргентина|Argentina', 'Франция|Fransiya|France', 'Хорватия|Xorvatiya|Croatia', 'Бразилия|Braziliya|Brazil']],
  ['Кто забил три гола в финале чемпионата мира 2022?', '2022-yilgi jahon chempionati finalida kim uchta gol urdi?', 'Who scored a hat-trick in the 2022 World Cup final?', ['Килиан Мбаппе|Kylian Mbappe', 'Лионель Месси|Lionel Messi', 'Анхель Ди Мария|Angel Di Maria', 'Антуан Гризманн|Antoine Griezmann']],
  ['Какая африканская сборная первой дошла до полуфинала чемпионата мира?', 'Qaysi Afrika terma jamoasi jahon chempionatida birinchi bo\'lib yarim finalga chiqdi?', 'Which African team was the first to reach a World Cup semi-final?', ['Марокко|Marokash|Morocco', 'Сенегал|Senegal', 'Камерун|Kamerun|Cameroon', 'Гана|Gana|Ghana']],
  ['Кто выиграл чемпионат мира 2018 в России?', '2018-yilda Rossiyadagi jahon chempionatini kim yutdi?', 'Who won the 2018 World Cup in Russia?', ['Франция|Fransiya|France', 'Хорватия|Xorvatiya|Croatia', 'Бельгия|Belgiya|Belgium', 'Англия|Angliya|England']],
  ['Кто забил победный гол в финале чемпионата мира 2014?', '2014-yilgi jahon chempionati finalida g\'alaba golini kim urdi?', 'Who scored the winner in the 2014 World Cup final?', ['Марио Гётце|Mario Gotze', 'Томас Мюллер|Thomas Muller', 'Мирослав Клозе|Miroslav Klose', 'Тони Кроос|Toni Kroos']],
  ['С каким счётом Германия обыграла Бразилию в полуфинале чемпионата мира 2014?', '2014-yilgi yarim finalda Germaniya Braziliyani qanday hisobda yutdi?', 'What was the score when Germany beat Brazil in the 2014 semi-final?', ['7:1', '5:0', '4:1', '3:0']],
  ['Кто забил победный гол Испании в финале чемпионата мира 2010?', '2010-yilgi finalda Ispaniyaning g\'alaba golini kim urdi?', 'Who scored Spain\'s winner in the 2010 World Cup final?', ['Андрес Иньеста|Andres Iniesta', 'Давид Вилья|David Villa', 'Хави|Xavi', 'Фернандо Торрес|Fernando Torres']],
  ['Где прошёл чемпионат мира 2010?', '2010-yilgi jahon chempionati qayerda o\'tdi?', 'Where was the 2010 World Cup held?', ['ЮАР|Janubiy Afrika|South Africa', 'Германия|Germaniya|Germany', 'Бразилия|Braziliya|Brazil', 'Япония|Yaponiya|Japan']],
  ['Кого ударил головой Зинедин Зидан в финале 2006 года?', '2006-yilgi finalda Zineddin Zidan kimga bosh bilan zarba berdi?', 'Whom did Zinedine Zidane headbutt in the 2006 final?', ['Марко Матерацци|Marco Materazzi', 'Фабио Каннаваро|Fabio Cannavaro', 'Андреа Пирло|Andrea Pirlo', 'Дженнаро Гаттузо|Gennaro Gattuso']],
  ['Кто выиграл чемпионат мира 2002?', '2002-yilgi jahon chempionatini kim yutdi?', 'Who won the 2002 World Cup?', ['Бразилия|Braziliya|Brazil', 'Германия|Germaniya|Germany', 'Турция|Turkiya|Turkey', 'Италия|Italiya|Italy']],
  ['Сколько раз Бразилия выиграла чемпионат мира с 1930 по 2026 год?', 'Braziliya 1930–2026-yillarda necha marta jahon chempioni bo\'lgan?', 'How many World Cups did Brazil win between 1930 and 2026?', ['5', '3', '4', '6']],
  ['Где прошёл первый чемпионат мира в 1930 году?', '1930-yilda birinchi jahon chempionati qayerda o\'tdi?', 'Where was the first World Cup held in 1930?', ['Уругвай|Urugvay|Uruguay', 'Италия|Italiya|Italy', 'Бразилия|Braziliya|Brazil', 'Франция|Fransiya|France']],
  ['Кто забил 13 голов на одном чемпионате мира (1958)?', 'Bitta jahon chempionatida (1958) kim 13 ta gol urgan?', 'Who scored 13 goals at a single World Cup (1958)?', ['Жюст Фонтен|Just Fontaine', 'Пеле|Pele', 'Герд Мюллер|Gerd Muller', 'Ференц Пушкаш|Ferenc Puskas']],
  ['Кто забил Англии гол «рукой Бога» в 1986 году?', '1986-yilda Angliyaga «Xudoning qo\'li» golini kim urdi?', 'Who scored the "Hand of God" goal against England in 1986?', ['Диего Марадона|Diego Maradona', 'Марио Кемпес|Mario Kempes', 'Пеле|Pele', 'Зико|Zico']],
  ['Кто выиграл чемпионат мира трижды как игрок?', 'Kim futbolchi sifatida uch marta jahon chempioni bo\'lgan?', 'Who won three World Cups as a player?', ['Пеле|Pele', 'Диего Марадона|Diego Maradona', 'Роналдо|Ronaldo', 'Франц Беккенбауэр|Franz Beckenbauer']],
  ['Какая из этих сборных к 2026 году ни разу не была чемпионом мира?', 'Bu jamoalardan qaysi biri 2026-yilgacha jahon chempioni bo\'lmagan?', 'Which of these teams had never won the World Cup by 2026?', ['Нидерланды|Niderlandiya|Netherlands', 'Англия|Angliya|England', 'Уругвай|Urugvay|Uruguay', 'Испания|Ispaniya|Spain']],
  ['Какой клуб чаще всех выигрывал Лигу чемпионов?', 'Chempionlar ligasini eng ko\'p yutgan klub qaysi?', 'Which club has won the most Champions League titles?', ['Реал Мадрид|Real Madrid', 'Милан|Milan', 'Барселона|Barcelona', 'Ливерпуль|Liverpool']],
  ['Кто выиграл Лигу чемпионов в сезоне 2025/26?', '2025/26 mavsumida Chempionlar ligasini kim yutdi?', 'Who won the 2025/26 Champions League?', ['ПСЖ|PSJ|PSG', 'Арсенал|Arsenal', 'Реал Мадрид|Real Madrid', 'Бавария|Bavariya|Bayern Munich']],
  ['Кого ПСЖ обыграл 5:0 в финале Лиги чемпионов 2025?', '2025-yilgi Chempionlar ligasi finalida PSJ kimni 5:0 yutdi?', 'Whom did PSG beat 5–0 in the 2025 Champions League final?', ['Интер|Inter', 'Арсенал|Arsenal', 'Барселона|Barcelona', 'Боруссия Дортмунд|Borussiya Dortmund|Borussia Dortmund']],
  ['Кто получил «Золотой мяч» 2026 года?', '2026-yilgi «Oltin to\'p»ni kim oldi?', 'Who won the 2026 Ballon d\'Or?', ['Гарри Кейн|Harry Kane', 'Килиан Мбаппе|Kylian Mbappe', 'Ламин Ямаль|Lamine Yamal', 'Родри|Rodri']],
  ['Кто получил «Золотой мяч» 2025 года?', '2025-yilgi «Oltin to\'p»ni kim oldi?', 'Who won the 2025 Ballon d\'Or?', ['Усман Дембеле|Ousmane Dembele', 'Ламин Ямаль|Lamine Yamal', 'Рафинья|Raphinha', 'Мохамед Салах|Mohamed Salah']],
  ['Кто получил «Золотой мяч» 2024 года?', '2024-yilgi «Oltin to\'p»ni kim oldi?', 'Who won the 2024 Ballon d\'Or?', ['Родри|Rodri', 'Винисиус Жуниор|Vinicius Junior', 'Джуд Беллингем|Jude Bellingham', 'Эрлинг Холанд|Erling Haaland']],
  ['Сколько «Золотых мячей» было у Лионеля Месси к концу 2023 года?', '2023-yil oxirida Lionel Messida nechta «Oltin to\'p» bor edi?', 'How many Ballons d\'Or did Lionel Messi have by the end of 2023?', ['8', '5', '6', '7']],
  ['Кто единственный вратарь с «Золотым мячом»?', '«Oltin to\'p» olgan yagona darvozabon kim?', 'Who is the only goalkeeper to win the Ballon d\'Or?', ['Лев Яшин|Lev Yashin', 'Джанлуиджи Буффон|Gianluigi Buffon', 'Мануэль Нойер|Manuel Neuer', 'Икер Касильяс|Iker Casillas']],
  ['В какой клуб перешёл Лионель Месси летом 2023 года?', 'Lionel Messi 2023-yil yozida qaysi klubga o\'tdi?', 'Which club did Lionel Messi join in summer 2023?', ['Интер Майами|Inter Miami', 'Аль-Хиляль|Al-Hilol|Al-Hilal', 'Барселона|Barcelona', 'Нью-Йорк Сити|New York City']],
  ['В каком клубе Криштиану Роналду начал взрослую карьеру?', 'Krishtianu Ronaldu professional faoliyatini qaysi klubda boshlagan?', 'At which club did Cristiano Ronaldo start his senior career?', ['Спортинг|Sporting', 'Бенфика|Benfica', 'Порту|Porto', 'Манчестер Юнайтед|Manchester United']],
  ['В какой саудовский клуб перешёл Криштиану Роналду?', 'Krishtianu Ronaldu Saudiyaning qaysi klubiga o\'tdi?', 'Which Saudi club did Cristiano Ronaldo join?', ['Аль-Наср|An-Nasr|Al-Nassr', 'Аль-Хиляль|Al-Hilol|Al-Hilal', 'Аль-Иттихад|Al-Ittihod|Al-Ittihad', 'Аль-Ахли|Al-Ahli']],
  ['За сколько миллионов евро ПСЖ купил Неймара в 2017 году?', '2017-yilda PSJ Neymarni necha million yevroga sotib oldi?', 'How many million euros did PSG pay for Neymar in 2017?', ['222', '100', '150', '180']],
  ['Кто выиграл чемпионат Европы 2024?', 'Yevro-2024 g\'olibi kim?', 'Who won Euro 2024?', ['Испания|Ispaniya|Spain', 'Англия|Angliya|England', 'Франция|Fransiya|France', 'Германия|Germaniya|Germany']],
  ['Кто выиграл Евро 2016?', 'Yevro-2016 g\'olibi kim?', 'Who won Euro 2016?', ['Португалия|Portugaliya|Portugal', 'Франция|Fransiya|France', 'Германия|Germaniya|Germany', 'Уэльс|Uels|Wales']],
  ['Какая сборная сенсационно выиграла Евро 2004?', 'Yevro-2004ni qaysi jamoa kutilmaganda yutdi?', 'Which team were the surprise winners of Euro 2004?', ['Греция|Gretsiya|Greece', 'Дания|Daniya|Denmark', 'Чехия|Chexiya|Czech Republic', 'Португалия|Portugaliya|Portugal']],
  ['Кто выиграл Кубок Азии, который прошёл в начале 2024 года?', '2024-yil boshida o\'tgan Osiyo kubogini kim yutdi?', 'Who won the Asian Cup played in early 2024?', ['Катар|Qatar', 'Иордания|Iordaniya|Jordan', 'Япония|Yaponiya|Japan', 'Иран|Eron|Iran']],
  ['Какой клуб сенсационно стал чемпионом Англии в 2016 году?', '2016-yilda qaysi klub kutilmaganda Angliya chempioni bo\'ldi?', 'Which club were the surprise champions of England in 2016?', ['Лестер Сити|Leicester City', 'Тоттенхэм|Tottenham', 'Эвертон|Everton', 'Вест Хэм|West Ham']],
  ['Какой клуб прошёл сезон АПЛ 2003/04 без поражений?', 'APLning 2003/04 mavsumini qaysi klub mag\'lubiyatsiz o\'tkazdi?', 'Which club went unbeaten in the 2003/04 Premier League?', ['Арсенал|Arsenal', 'Челси|Chelsea', 'Манчестер Юнайтед|Manchester United', 'Ливерпуль|Liverpool']],
  ['Сколько голов забил Эрлинг Холанд в АПЛ в сезоне 2022/23?', 'Erling Holand APLning 2022/23 mavsumida nechta gol urdi?', 'How many Premier League goals did Erling Haaland score in 2022/23?', ['36', '28', '31', '42']],
  ['Какой клуб взял требл в 2023 году: АПЛ, Кубок Англии и Лигу чемпионов?', '2023-yilda APL, Angliya kubogi va Chempionlar ligasini qaysi klub yutdi?', 'Which club won the Premier League, FA Cup and Champions League in 2023?', ['Манчестер Сити|Manchester City', 'Ливерпуль|Liverpool', 'Челси|Chelsea', 'Арсенал|Arsenal']],
  ['Кто забил чемпионский гол «Манчестер Сити» на 94-й минуте в 2012 году?', '2012-yilda «Manchester Siti»ga 94-daqiqada chempionlik golini kim urdi?', 'Who scored Manchester City\'s stoppage-time title winner in 2012?', ['Серхио Агуэро|Sergio Aguero', 'Марио Балотелли|Mario Balotelli', 'Карлос Тевес|Carlos Tevez', 'Давид Сильва|David Silva']],
  ['Чей домашний стадион «Олд Траффорд»?', '«Old Trafford» qaysi klubning stadioni?', 'Whose home ground is Old Trafford?', ['Манчестер Юнайтед|Manchester United', 'Манчестер Сити|Manchester City', 'Ливерпуль|Liverpool', 'Челси|Chelsea']],
  ['Чей домашний стадион «Энфилд»?', '«Enfild» qaysi klubning stadioni?', 'Whose home ground is Anfield?', ['Ливерпуль|Liverpool', 'Эвертон|Everton', 'Арсенал|Arsenal', 'Лидс|Leeds']],
  ['Какие два клуба много лет делили стадион «Сан-Сиро»?', 'Qaysi ikki klub ko\'p yillar «San-Siro» stadionida o\'ynagan?', 'Which two clubs shared the San Siro for decades?', ['Милан и Интер|Milan va Inter|Milan and Inter', 'Рома и Лацио|Roma va Latsio|Roma and Lazio', 'Ювентус и Торино|Yuventus va Torino|Juventus and Torino', 'Наполи и Дженоа|Napoli va Jenoa|Napoli and Genoa']],
  ['Какой клуб называют «Старая синьора»?', 'Qaysi klub «Keksa sinyora» deb ataladi?', 'Which club is nicknamed "The Old Lady"?', ['Ювентус|Yuventus|Juventus', 'Милан|Milan', 'Рома|Roma', 'Наполи|Napoli']],
  ['Между какими клубами проходит «Эль-Класико»?', '«El-Klasiko» qaysi klublar o\'rtasida bo\'ladi?', 'Which clubs play El Clasico?', ['Реал и Барселона|Real va Barselona|Real Madrid and Barcelona', 'Реал и Атлетико|Real va Atletiko|Real Madrid and Atletico', 'Барселона и Эспаньол|Barselona va Espanyol|Barcelona and Espanyol', 'Севилья и Бетис|Sevilya va Betis|Sevilla and Betis']],
  ['Кто выиграл Лигу чемпионов три раза подряд как тренер «Реала»?', '«Real» murabbiyi sifatida kim Chempionlar ligasini ketma-ket uch marta yutdi?', 'Who won three straight Champions Leagues as Real Madrid coach?', ['Зинедин Зидан|Zinedine Zidane', 'Жозе Моуринью|Jose Mourinho', 'Карло Анчелотти|Carlo Ancelotti', 'Висенте дель Боске|Vicente del Bosque']],
  ['За какую сборную играет Мохамед Салах?', 'Muhammad Saloh qaysi terma jamoada o\'ynaydi?', 'Which national team does Mohamed Salah play for?', ['Египет|Misr|Egypt', 'Марокко|Marokash|Morocco', 'Алжир|Jazoir|Algeria', 'Тунис|Tunis|Tunisia']],
  ['За какую сборную играет Эрлинг Холанд?', 'Erling Holand qaysi terma jamoada o\'ynaydi?', 'Which national team does Erling Haaland play for?', ['Норвегия|Norvegiya|Norway', 'Швеция|Shvetsiya|Sweden', 'Дания|Daniya|Denmark', 'Англия|Angliya|England']],
  ['С какой сборной Лука Модрич дошёл до финала чемпионата мира 2018?', 'Luka Modrich qaysi jamoa bilan 2018-yilgi jahon chempionati finaliga chiqdi?', 'With which team did Luka Modric reach the 2018 World Cup final?', ['Хорватия|Xorvatiya|Croatia', 'Сербия|Serbiya|Serbia', 'Словения|Sloveniya|Slovenia', 'Черногория|Chernogoriya|Montenegro']],
  ['За какую сборную играл Роберт Левандовский?', 'Robert Levandovski qaysi terma jamoada o\'ynagan?', 'Which national team did Robert Lewandowski play for?', ['Польша|Polsha|Poland', 'Германия|Germaniya|Germany', 'Чехия|Chexiya|Czech Republic', 'Украина|Ukraina|Ukraine']],
  ['Какая сборная прославилась «тотальным футболом» в 1974 году?', '1974-yilda qaysi jamoa «total futbol» bilan mashhur bo\'ldi?', 'Which team became famous for "total football" in 1974?', ['Нидерланды|Niderlandiya|Netherlands', 'Бразилия|Braziliya|Brazil', 'Италия|Italiya|Italy', 'Англия|Angliya|England']],
  ['На каком расстоянии от ворот ставят мяч для пенальти?', 'Penaltida to\'p darvozadan qancha masofaga qo\'yiladi?', 'How far from goal is the penalty spot?', ['11 м|11 m', '9 м|9 m', '10 м|10 m', '12 м|12 m']],
  ['Какая ширина футбольных ворот?', 'Futbol darvozasining eni qancha?', 'How wide is a football goal?', ['7,32 м|7,32 m|7.32 m', '6,50 м|6,50 m|6.50 m', '8,00 м|8,00 m|8.00 m', '7,00 м|7,00 m|7.00 m']],
  ['Сколько длится дополнительное время в плей-офф?', 'Pley-offda qo\'shimcha vaqt qancha davom etadi?', 'How long is extra time in a knockout match?', ['2 тайма по 15 минут|15 daqiqadan 2 bo\'lim|2 halves of 15 minutes', '1 тайм 15 минут|15 daqiqalik 1 bo\'lim|1 half of 15 minutes', '2 тайма по 10 минут|10 daqiqadan 2 bo\'lim|2 halves of 10 minutes', '1 тайм 20 минут|20 daqiqalik 1 bo\'lim|1 half of 20 minutes']],
  ['Что такое ВАР?', 'VAR nima?', 'What is VAR?', ['Видеопомощник судьи|Videoyordamchi hakam|Video assistant referee', 'Схема игры|O\'yin sxemasi|A formation', 'Вид штрафного удара|Jarima zarbasi turi|A type of free kick', 'Кубок Африки|Afrika kubogi|African cup']]
];

// Уровни: номера лёгких и сложных вопросов (номер — место в общем списке вместе с quiz-more.js, счёт с нуля). Остальные — средние.
Ladya.quizLevels = (function () {
  const nums = s => s.split(' ').flatMap(p => { const [a, b] = p.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, k) => a + k); });
  return {
    easy: nums('0 2 3 5 8-10 13 19 20 23 26 27 34 36 38 47 48 50 51 53-56 58 60 61 76 77 92 122 123 149-151 153-156 169 170 176 182 183 191-196 199 202-206 211 231-237 239-241 243-247 249 252 254 257 265'),
    hard: nums('22 41 44 57 59 62-65 68 70 72 78-88 93-98 106 107 109-111 124 126-128 130 131 133 139-143 146 157-159 161 163-165 167 168 172 177-181 185-190 209 213-217 220-222 225 229 230 238 242 253 258 267 268')
  };
})();

Ladya.register('quiz', function (root, api) {
  const Q = Ladya.quizData, S = Ladya.sfx, T = Ladya.t3, N = 15, PASS = 10, BEST = 'ladya-quiz-best15', LAST = 'ladya-quiz-seen', TAP = 300;
  const LV = [
    { id: 'easy', sec: 25, ic: '🟢', n: () => T('Лёгкий', 'Oson', 'Easy'), d: () => T('Известные игроки, клубы и правила', 'Mashhur futbolchilar, klublar va qoidalar', 'Famous players, clubs and rules') },
    { id: 'mid', sec: 20, ic: '🟡', n: () => T('Средний', 'O\'rtacha', 'Medium'), d: () => T('Для тех, кто следит за футболом', 'Futbolni kuzatib boradiganlar uchun', 'For those who follow football') },
    { id: 'hard', sec: 15, ic: '🔴', n: () => T('Сложный', 'Qiyin', 'Hard'), d: () => T('История и редкие факты для знатоков', 'Bilimdonlar uchun tarix va kam ma\'lum faktlar', 'History and rare facts for experts') }
  ];
  const pool = LV.map(l => Q.map((_, k) => k).filter(k => { const e = Ladya.quizLevels.easy.includes(k), h = Ladya.quizLevels.hard.includes(k); return l.id === 'easy' ? e : l.id === 'hard' ? h : !e && !h; }));
  root.innerHTML = `<div class="qzw" id="qz"></div>
  <div class="panel"><div class="status" id="qs" role="status"></div><div class="score"><div><b id="qa">0</b><span>Верных</span></div><div><b id="qb">0</b><span>Рекорд</span></div></div>
  <button type="button" class="btn" id="qn"></button><p class="note" id="qi"></p></div>`;
  const $ = id => root.querySelector('#' + id), esc = s => Ladya.net.esc(s);
  const ans = a => { const p = a.split('|'); return p.length === 1 ? a : p.length === 2 ? T(p[0], p[1], p[1]) : T(p[0], p[1], p[2]); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // set — вопросы текущего теста (null: выбор уровня), log — что ответил игрок: номер варианта или -1, если вышло время
  let set = null, lv = 0, i = 0, good = 0, picked = null, left = 0, log = [], vis = false, asking = false, at = 0;
  const running = () => !!set && i < N;
  const right = j => log[j] >= 0 && set[j].o[log[j]] === set[j].q[3][0];
  const squares = () => log.map((_, j) => right(j) ? '🟩' : '🟥').join('');
  const text = () => T(`⚽ Футбольная викторина в «Ладье», уровень «${LV[lv].n()}»: ${good} из ${N}\n${squares()}\nСможешь лучше?`, `⚽ «Ladya» futbol viktorinasi, «${LV[lv].n()}» daraja: ${N} tadan ${good} ta\n${squares()}\nMendan o'ta olasanmi?`, `⚽ Football quiz on Ladya, ${LV[lv].n()} level: ${good} out of ${N}\n${squares()}\nCan you beat me?`);
  const bests = () => api.load(BEST) || {};
  const best = k => bests()[LV[k].id] || 0;
  const levels = () => `<div class="qzl">${LV.map((l, k) => `<button type="button" data-go="${k}"><i aria-hidden="true">${l.ic}</i><span><b>${l.n()}</b><small>${l.d()}</small><small>${T(`${l.sec} секунд на вопрос`, `Har savolga ${l.sec} soniya`, `${l.sec} seconds per question`)}</small></span><em>${best(k) ? `${best(k) >= PASS ? '✓ ' : ''}${best(k)}/${N}` : '▶'}</em></button>`).join('')}</div>`;
  const draw = () => {
    const view = root.closest('.view'); if (view) view.classList.toggle('qz-on', running());
    $('qa').textContent = good; $('qb').textContent = best(lv);
    $('qn').textContent = running() ? T('Закончить тест', 'Testni tugatish', 'Quit the test') : T('Выбрать уровень', 'Darajani tanlash', 'Choose a level');
    $('qn').hidden = !set;
    $('qi').textContent = T(`В одном тесте ${N} вопросов. Уровень пройден, если верных ответов ${PASS} или больше. На компьютере можно отвечать клавишами 1–4, а дальше идти клавишей Enter.`, `Bitta testda ${N} ta savol bor. ${PASS} ta yoki undan ko'p to'g'ri javob bersangiz, daraja o'tiladi. Kompyuterda 1–4 tugmalari bilan javob berib, Enter bilan davom etish mumkin.`, `One test has ${N} questions. You pass a level with ${PASS} or more correct answers. On a computer you can answer with keys 1–4 and go on with Enter.`);
    if (!set) {
      $('qs').textContent = T('Выберите уровень', 'Darajani tanlang', 'Choose a level');
      $('qz').innerHTML = `<div class="qzhead"><h2>${T('Насколько хорошо вы знаете футбол?', 'Futbolni qanchalik yaxshi bilasiz?', 'How well do you know football?')}</h2><p>${T(`Выберите уровень. В тесте ${N} вопросов.`, `Darajani tanlang. Testda ${N} ta savol bor.`, `Choose a level. The test has ${N} questions.`)}</p></div>${levels()}`;
      return;
    }
    if (i >= N) {
      const miss = log.map((_, j) => j).filter(j => !right(j));
      $('qs').textContent = T(`Итог: ${good} из ${N}`, `Natija: ${N} tadan ${good} ta`, `Result: ${good} out of ${N}`);
      $('qz').innerHTML = `<div class="qzstart"><b>${good}/${N}</b><p>${LV[lv].ic} ${LV[lv].n()}: ${good >= PASS ? T('уровень пройден', 'daraja o\'tildi', 'level passed') : T(`для прохождения нужно ${PASS}`, `o'tish uchun ${PASS} ta kerak`, `you need ${PASS} to pass`)}</p><div class="qzlog">${log.map((_, j) => `<i class="${right(j) ? 'g' : 'm'}"></i>`).join('')}</div><button type="button" class="btn main" data-go="${lv}">${T('Ещё раз', 'Yana bir bor', 'Again')}</button><div id="qsh"></div></div>${miss.length ? `<details class="qzm"><summary>${T('Разбор ошибок', 'Xatolar tahlili', 'Review mistakes')} (${miss.length})</summary><ol>${miss.map(j => `<li value="${j + 1}">${esc(T(set[j].q[0], set[j].q[1], set[j].q[2]))}<b>✓ ${esc(ans(set[j].q[3][0]))}</b><s>${log[j] < 0 ? '' : esc(ans(set[j].o[log[j]]))}</s></li>`).join('')}</ol></details>` : ''}<h3>${T('Другой уровень', 'Boshqa daraja', 'Another level')}</h3>${levels()}`;
      Ladya.share.buttons($('qsh'), 'quiz', text); return;
    }
    const { q, o } = set[i], done = picked !== null;
    $('qs').textContent = picked === -1 ? T('Время вышло', 'Vaqt tugadi', 'Time ran out') : T(`Вопрос ${i + 1} из ${N}`, `${i + 1}-savol, jami ${N} ta`, `Question ${i + 1} of ${N}`);
    $('qz').innerHTML = `<div class="qztop"><b>${i + 1}/${N}</b><span>${LV[lv].ic} ${LV[lv].n()}</span><button type="button" data-quit="1" aria-label="${T('Закончить тест', 'Testni tugatish', 'Quit the test')}">✕</button></div><div class="qzbar"><i id="qt" style="width:${Math.max(0, left / LV[lv].sec * 100)}%"></i></div><h2>${esc(T(q[0], q[1], q[2]))}</h2><div class="qzo">${o.map((a, k) => `<button type="button" data-k="${k}" class="${!done ? '' : a === q[3][0] ? 'ok' : k === picked ? 'bad' : 'dim'}"${done ? ' disabled' : ''}>${esc(ans(a))}</button>`).join('')}</div><button type="button" class="btn main qznext" data-next="1"${done ? '' : ' disabled'}>${!done ? T('Выберите ответ', 'Javobni tanlang', 'Choose an answer') : i === N - 1 ? T('Показать результат', 'Natijani ko\'rsatish', 'Show result') : T('Дальше', 'Keyingi', 'Next')}</button>`;
  };
  // карточка теста целиком под шапкой сайта: на телефоне кнопка «Дальше» не уходит за край экрана
  const toTop = () => { const h = document.querySelector('.top'), pos = h ? getComputedStyle(h).position : '', gap = pos === 'sticky' || pos === 'fixed' ? h.offsetHeight : 0; scrollTo(0, Math.max(0, $('qz').getBoundingClientRect().top + scrollY - gap - 8)); };
  const pick = k => {
    if (picked !== null || !running() || (k >= 0 && Date.now() - at < TAP)) return;
    picked = k; at = Date.now(); log.push(k); if (right(i)) { good++; S.good(); } else S.bad();
    draw(); const b = root.querySelector('[data-next]'); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
  };
  const finish = () => {
    const rec = good > best(lv); if (rec) api.store(BEST, Object.assign(bests(), { [LV[lv].id]: good }));
    draw(); toTop();
    const pass = good >= PASS, k = lv, up = pass && k < LV.length - 1, again = { label: T('Ещё раз', 'Yana bir bor', 'Again'), primary: !up, fn: () => start(k) };
    Ladya.result.show({
      kind: pass ? 'win' : 'info', title: good === N ? T('Вы эксперт!', 'Siz ekspertsiz!', 'You are an expert!') : pass ? T('Уровень пройден!', 'Daraja o\'tildi!', 'Level passed!') : good >= 6 ? T('Неплохо!', 'Yomon emas!', 'Not bad!') : T('Есть куда расти', 'Hali o\'sish mumkin', 'Room to grow'),
      sub: LV[k].n() + (rec ? '. ' + T('Новый рекорд!', 'Yangi rekord!', 'New record!') : ''), stats: [['Верных', good + '/' + N], ['Рекорд', best(k) + '/' + N]], extra: el => Ladya.share.buttons(el, 'quiz', text),
      buttons: (up ? [{ label: T('Следующий уровень', 'Keyingi daraja', 'Next level'), primary: true, fn: () => start(k + 1) }] : []).concat(again)
    });
  };
  const next = () => {
    if (picked === null || !running() || Date.now() - at < TAP) return;
    i++; picked = null; left = LV[lv].sec; at = Date.now();
    if (i >= N) finish(); else { draw(); toTop(); }
  };
  // вопрос не повторяется, пока игрок не увидит все на этом уровне; в одном тесте не больше двух вопросов на одну тему
  const choose = () => {
    const all = api.load(LAST) || {}, id = LV[lv].id, ks = pool[lv], out = [];
    let seen = (all[id] || []).filter(k => ks.includes(k));
    const take = cap => { const cnt = {}; out.forEach(k => { const t = Q[k][4]; if (t) cnt[t] = (cnt[t] || 0) + 1; }); for (const k of shuffle(ks)) { if (out.length >= N) break; if (seen.includes(k) || out.includes(k)) continue; const t = Q[k][4]; if (t && (cnt[t] || 0) >= cap) continue; if (t) cnt[t] = (cnt[t] || 0) + 1; out.push(k); } };
    take(2); take(N);
    if (out.length < N) { seen = seen.slice(-N); take(2); take(N); }              // все вопросы пройдены: начинаем новый круг
    all[id] = seen.concat(out); api.store(LAST, all); return shuffle(out);
  };
  const start = k => {
    lv = k; set = choose().map(n => ({ q: Q[n], o: shuffle([Q[n][3][0]].concat(shuffle(Q[n][3].slice(1)).slice(0, 3))) }));
    i = 0; good = 0; log = []; picked = null; left = LV[lv].sec; at = Date.now(); draw(); toTop();
  };
  const menu = () => { set = null; good = 0; log = []; picked = null; draw(); toTop(); };
  const quit = async () => {
    if (!running()) { menu(); return; }
    if (asking) return;
    asking = true;                                                                // пока открыт вопрос, время стоит
    const yes = await Ladya.result.ask({ title: T('Закончить тест?', 'Testni tugatasizmi?', 'Quit the test?'), text: T('Ответы этого теста не сохранятся.', 'Bu testdagi javoblar saqlanmaydi.', 'Your answers in this test will not be saved.'), ok: T('Да, закончить', 'Ha, tugatish', 'Yes, quit'), cancel: T('Нет, продолжить', 'Yo\'q, davom etish', 'No, keep going') });
    asking = false; if (yes) menu();
  };
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.go !== undefined) start(+b.dataset.go); else if (b.dataset.quit || b.id === 'qn') quit(); else if (b.dataset.next) next(); else if (b.dataset.k !== undefined) pick(+b.dataset.k); });
  document.addEventListener('keydown', e => {
    if (!vis || !running() || e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('.rs') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (/^[1-4]$/.test(e.key)) { e.preventDefault(); pick(+e.key - 1); } else if (e.key === 'Enter' && picked !== null && !e.target.closest('button,a')) { e.preventDefault(); next(); }
  });
  setInterval(() => { if (!vis || document.hidden || asking || !running() || picked !== null) return; left -= .25; const b = $('qt'); if (b) { b.style.width = Math.max(0, left / LV[lv].sec * 100) + '%'; b.classList.toggle('low', left < 6); } if (left <= 0) pick(-1); }, 250);
  if (Ladya.i18n) Ladya.i18n.onChange(draw);
  draw();
  return { show() { vis = true; }, hide() { vis = false; } };
});
