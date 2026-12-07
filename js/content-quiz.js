/* KickStart – quizy dla 6 klasy SP: matematyka, angielski, polski, przyroda/geografia */
(function () {
  const KS = (window.KS = window.KS || {});

  KS.SUBJECTS = {
    math: { name: 'Matematyka', emoji: '🔢', color: '#3b82f6' },
    en: { name: 'Angielski', emoji: '🇬🇧', color: '#ef4444' },
    pl: { name: 'Polski', emoji: '📖', color: '#f59e0b' },
    sci: { name: 'Przyroda i geografia', emoji: '🌍', color: '#10b981' },
  };
  // Przedmioty w quizach (tylko te, które istnieją)
  KS.quizSubjects = function (cfg) {
    const st = (cfg && cfg.settings) || {};
    const list = (st.quizSubjects || ['math', 'en', 'pl', 'sci']).filter((k) => KS.SUBJECTS[k]);
    return list;
  };

  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  KS.shuffle = shuffle;

  // Buduje pytanie: poprawna odpowiedź + błędne, przetasowane
  function mc(subject, q, correct, wrong, explain) {
    const uniq = [];
    for (const w of wrong) {
      if (String(w) !== String(correct) && !uniq.some((u) => String(u) === String(w))) uniq.push(w);
    }
    const options = shuffle([correct, ...uniq.slice(0, 3)].map(String));
    return { subject, q, options, correct: options.indexOf(String(correct)), explain };
  }

  // ---------- MATEMATYKA ----------
  const fmtNum = (x) => {
    const r = Math.round(x * 1000) / 1000;
    return String(r).replace('.', ',');
  };
  const numWrong = (ans, opts = {}) => {
    const step = opts.step || (Math.abs(ans) >= 100 ? 10 : 1);
    const c = new Set();
    const cands = [ans + step, ans - step, ans + 2 * step, ans - 2 * step, ans + 1, ans - 1, ans * 10, ans / 10, -ans]
      .filter((v) => v !== ans && (opts.allowNeg || v >= 0) && Number.isFinite(v));
    for (const v of shuffle(cands)) {
      c.add(fmtNum(v));
      if (c.size >= 3) break;
    }
    return [...c];
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const fracStr = (n, d) => {
    const g = gcd(n, d);
    n /= g; d /= g;
    if (d === 1) return String(n);
    if (n > d) return `${Math.floor(n / d)} ${n % d}/${d}`;
    return `${n}/${d}`;
  };

  const mathGens = [
    () => { // mnożenie pisemne
      const a = rnd(12, 49), b = rnd(11, 29), ans = a * b;
      return mc('math', `Ile to ${a} · ${b}?`, ans, numWrong(ans, { step: 10 }));
    },
    () => { // dzielenie
      const b = rnd(3, 9), ans = rnd(21, 120), a = ans * b;
      return mc('math', `Ile to ${a} : ${b}?`, ans, numWrong(ans));
    },
    () => { // kolejność działań
      const a = rnd(2, 9), b = rnd(2, 6), c = rnd(2, 6), d = rnd(1, 5) * 2;
      const ans = a + b * c - d / 2;
      return mc('math', `Ile to ${a} + ${b} · ${c} − ${d} : 2?`, ans, [(a + b) * c - d / 2, a + b * c - d, ans + 2, ans - 1],
        'Najpierw mnożenie i dzielenie, potem dodawanie i odejmowanie.');
    },
    () => { // ułamki zwykłe – dodawanie
      const d1 = pick([2, 3, 4, 5, 6]), d2 = pick([2, 3, 4, 6, 8]);
      const n1 = rnd(1, d1 - 1), n2 = rnd(1, d2 - 1);
      const n = n1 * d2 + n2 * d1, d = d1 * d2;
      const ans = fracStr(n, d);
      const wrong = [fracStr(n1 + n2, d1 + d2), fracStr(n + d2, d), fracStr(n, d + d1), fracStr(Math.max(1, n - d1), d)];
      return mc('math', `Ile to ${n1}/${d1} + ${n2}/${d2}?`, ans, wrong, 'Sprowadź ułamki do wspólnego mianownika.');
    },
    () => { // ułamki – odejmowanie / skracanie
      const d = pick([6, 8, 10, 12]), a = rnd(Math.ceil(d / 2), d - 1), b = rnd(1, a - 1);
      const ans = fracStr(a - b, d);
      return mc('math', `Ile to ${a}/${d} − ${b}/${d}? (wynik skróć)`, ans, [fracStr(a + b, d), fracStr(a - b + 1, d), `${a - b}/${d * 2}`, fracStr(Math.max(1, a - b - 1), d)]);
    },
    () => { // ułamek z liczby
      const d = pick([2, 3, 4, 5, 10]), n = rnd(1, d - 1), x = d * rnd(3, 12);
      const ans = (x / d) * n;
      return mc('math', `Ile to ${n}/${d} z liczby ${x}?`, ans, numWrong(ans));
    },
    () => { // ułamki dziesiętne – dodawanie
      const a = rnd(11, 99) / 10, b = rnd(105, 495) / 100;
      const ans = Math.round((a + b) * 100) / 100;
      return mc('math', `Ile to ${fmtNum(a)} + ${fmtNum(b)}?`, fmtNum(ans), [fmtNum(ans + 0.1), fmtNum(ans - 1), fmtNum(ans + 1), fmtNum(ans + 0.01)]);
    },
    () => { // ułamki dziesiętne – mnożenie
      const a = rnd(2, 9) / 10, b = rnd(2, 9) / 10;
      const ans = Math.round(a * b * 100) / 100;
      return mc('math', `Ile to ${fmtNum(a)} · ${fmtNum(b)}?`, fmtNum(ans), [fmtNum(ans * 10), fmtNum(ans / 10), fmtNum(Math.round((a + b) * 10) / 10), fmtNum(ans + 0.1)],
        'Mnożysz jak liczby naturalne i liczysz miejsca po przecinku.');
    },
    () => { // dzielenie ułamków dziesiętnych
      const b = rnd(2, 9) / 10, ans = rnd(2, 12), a = Math.round(ans * b * 10) / 10;
      return mc('math', `Ile to ${fmtNum(a)} : ${fmtNum(b)}?`, ans, [ans / 10, ans * 10, ans + 1, ans - 1].map(fmtNum));
    },
    () => { // procenty
      const p = pick([10, 20, 25, 50, 75]), x = pick([40, 60, 80, 120, 200, 240, 360]);
      const ans = (x * p) / 100;
      return mc('math', `Ile to ${p}% z ${x}?`, fmtNum(ans), numWrong(ans, { step: 5 }));
    },
    () => { // liczby ujemne
      const a = rnd(-15, -2), b = rnd(3, 20), op = pick(['+', '−']);
      const ans = op === '+' ? a + b : a - b;
      return mc('math', `Ile to (${a}) ${op} ${b}?`, ans, numWrong(ans, { allowNeg: true, step: 2 }).concat([String(-ans)]));
    },
    () => { // potęgi
      const [b, e] = pick([[2, 3], [3, 2], [5, 2], [10, 3], [2, 5], [4, 2], [3, 3], [6, 2], [7, 2], [2, 4]]);
      const ans = Math.pow(b, e);
      return mc('math', `Ile to ${b}${e === 2 ? '²' : e === 3 ? '³' : e === 4 ? '⁴' : '⁵'}?`, ans, [b * e, ans + b, ans - 1, b + e]);
    },
    () => { // pole prostokąta
      const a = rnd(3, 15), b = rnd(2, 12), ans = a * b;
      return mc('math', `Prostokąt ma boki ${a} cm i ${b} cm. Jakie ma pole?`, `${ans} cm²`, [`${2 * (a + b)} cm²`, `${ans + a} cm²`, `${a + b} cm²`, `${ans - b} cm²`]);
    },
    () => { // obwód
      const a = rnd(3, 15), b = rnd(2, 12), ans = 2 * (a + b);
      return mc('math', `Prostokąt ma boki ${a} cm i ${b} cm. Jaki ma obwód?`, `${ans} cm`, [`${a * b} cm`, `${a + b} cm`, `${ans + 2} cm`, `${ans - 4} cm`]);
    },
    () => { // pole trójkąta
      const a = rnd(2, 10) * 2, h = rnd(3, 12), ans = (a * h) / 2;
      return mc('math', `Trójkąt ma podstawę ${a} cm i wysokość ${h} cm. Jakie ma pole?`, `${ans} cm²`, [`${a * h} cm²`, `${ans + h} cm²`, `${a + h} cm²`]);
    },
    () => { // kąty w trójkącie
      const a = rnd(30, 80), b = rnd(30, 140 - a), ans = 180 - a - b;
      return mc('math', `Dwa kąty trójkąta mają ${a}° i ${b}°. Ile stopni ma trzeci kąt?`, `${ans}°`, [`${360 - a - b}°`, `${ans + 10}°`, `${90 - Math.min(ans, 80)}°`, `${ans - 10}°`],
        'Suma kątów w trójkącie to 180°.');
    },
    () => { // zadanie tekstowe
      const price = rnd(3, 9) + pick([0, 0.5]), qty = rnd(3, 8), ans = price * qty;
      return mc('math', `Jedna puszka napoju kosztuje ${fmtNum(price)} zł. Ile zapłacisz za ${qty} puszek?`, `${fmtNum(ans)} zł`,
        [`${fmtNum(ans + price)} zł`, `${fmtNum(ans - price)} zł`, `${fmtNum(price + qty)} zł`]);
    },
    () => { // podzielność
      const n = pick([3, 4, 5, 9]);
      const good = n * rnd(12, 40);
      let wrong = [];
      while (wrong.length < 3) { const w = rnd(30, 400); if (w % n && !wrong.includes(w)) wrong.push(w); }
      return mc('math', `Która liczba jest podzielna przez ${n}?`, good, wrong);
    },
    () => { // NWW
      const pairs = [[4, 6, 12], [6, 8, 24], [3, 5, 15], [6, 9, 18], [4, 10, 20], [8, 12, 24], [5, 6, 30]];
      const [a, b, ans] = pick(pairs);
      return mc('math', `Jaka jest najmniejsza wspólna wielokrotność (NWW) liczb ${a} i ${b}?`, ans, [a * b, ans / 2 > Math.max(a, b) ? ans / 2 : ans + Math.min(a, b), Math.max(a, b), a + b]);
    },
    () => { // jednostki
      const [q, ans, wrong] = pick([
        ['Ile metrów ma 2,5 km?', '2500 m', ['250 m', '25 m', '25 000 m']],
        ['Ile centymetrów ma 1,2 m?', '120 cm', ['12 cm', '1200 cm', '102 cm']],
        ['Ile minut to 2,5 godziny?', '150 min', ['250 min', '125 min', '130 min']],
        ['Ile gramów to 0,75 kg?', '750 g', ['75 g', '7500 g', '705 g']],
        ['Ile sekund ma 3 minuty i 20 sekund?', '200 s', ['320 s', '180 s', '230 s']],
        ['Ile mililitrów to 1,5 litra?', '1500 ml', ['150 ml', '15 ml', '1050 ml']],
      ]);
      return mc('math', q, ans, wrong);
    },
  ];

  // ---------- ANGIELSKI ----------
  KS.EN_WORDS = [
    // szkoła
    ['classroom', 'klasa (sala)'], ['homework', 'praca domowa'], ['teacher', 'nauczyciel'], ['pencil case', 'piórnik'], ['ruler', 'linijka'],
    ['rubber', 'gumka do mazania'], ['timetable', 'plan lekcji'], ['break', 'przerwa'], ['test', 'sprawdzian'], ['subject', 'przedmiot'],
    ['library', 'biblioteka'], ['blackboard', 'tablica'], ['notebook', 'zeszyt'], ['dictionary', 'słownik'], ['schoolbag', 'plecak szkolny'],
    // dom
    ['kitchen', 'kuchnia'], ['bedroom', 'sypialnia'], ['bathroom', 'łazienka'], ['living room', 'salon'], ['stairs', 'schody'],
    ['wardrobe', 'szafa'], ['shelf', 'półka'], ['fridge', 'lodówka'], ['garden', 'ogród'], ['roof', 'dach'],
    // jedzenie
    ['breakfast', 'śniadanie'], ['lunch', 'obiad (lunch)'], ['dinner', 'kolacja (obiad)'], ['vegetables', 'warzywa'], ['cheese', 'ser'],
    ['bread', 'chleb'], ['strawberry', 'truskawka'], ['chicken', 'kurczak'], ['juice', 'sok'], ['egg', 'jajko'],
    // sport
    ['goalkeeper', 'bramkarz'], ['referee', 'sędzia'], ['pitch', 'boisko'], ['goal', 'bramka / gol'], ['team', 'drużyna'],
    ['match', 'mecz'], ['coach', 'trener'], ['to kick', 'kopać'], ['to win', 'wygrywać'], ['to lose', 'przegrywać'],
    ['fan', 'kibic'], ['score', 'wynik'], ['penalty', 'rzut karny'], ['corner', 'rzut rożny'], ['player', 'zawodnik'],
    // ciało i zdrowie
    ['knee', 'kolano'], ['shoulder', 'ramię (bark)'], ['ankle', 'kostka'], ['neck', 'szyja'], ['stomach', 'brzuch'],
    ['heart', 'serce'], ['tooth', 'ząb'], ['headache', 'ból głowy'], ['healthy', 'zdrowy'], ['tired', 'zmęczony'],
    // rodzina i ludzie
    ['grandparents', 'dziadkowie'], ['cousin', 'kuzyn / kuzynka'], ['uncle', 'wujek'], ['aunt', 'ciocia'], ['neighbour', 'sąsiad'],
    ['friend', 'przyjaciel'], ['brother', 'brat'], ['sister', 'siostra'],
    // pogoda i natura
    ['sunny', 'słonecznie'], ['cloudy', 'pochmurno'], ['windy', 'wietrznie'], ['rainy', 'deszczowo'], ['snow', 'śnieg'],
    ['storm', 'burza'], ['mountain', 'góra'], ['river', 'rzeka'], ['forest', 'las'], ['sea', 'morze'],
    // miejsca i miasto
    ['hospital', 'szpital'], ['post office', 'poczta'], ['bakery', 'piekarnia'], ['bridge', 'most'], ['railway station', 'dworzec kolejowy'],
    ['crossroads', 'skrzyżowanie'], ['shopping centre', 'centrum handlowe'], ['museum', 'muzeum'],
    // czasowniki
    ['to borrow', 'pożyczać (od kogoś)'], ['to choose', 'wybierać'], ['to forget', 'zapominać'], ['to remember', 'pamiętać'], ['to buy', 'kupować'],
    ['to carry', 'nieść'], ['to climb', 'wspinać się'], ['to catch', 'łapać'], ['to throw', 'rzucać'], ['to wait', 'czekać'],
    ['to explain', 'wyjaśniać'], ['to help', 'pomagać'], ['to travel', 'podróżować'], ['to clean', 'sprzątać'], ['to cook', 'gotować'],
    // przymiotniki
    ['brave', 'odważny'], ['funny', 'zabawny'], ['lazy', 'leniwy'], ['clever', 'mądry'], ['noisy', 'hałaśliwy'],
    ['expensive', 'drogi'], ['cheap', 'tani'], ['dangerous', 'niebezpieczny'], ['boring', 'nudny'], ['exciting', 'ekscytujący'],
    ['fast', 'szybki'], ['strong', 'silny'], ['friendly', 'przyjazny'], ['quiet', 'cichy'], ['difficult', 'trudny'],
    // czas
    ['yesterday', 'wczoraj'], ['tomorrow', 'jutro'], ['weekend', 'weekend'], ['always', 'zawsze'], ['never', 'nigdy'],
    ['often', 'często'], ['sometimes', 'czasami'], ['early', 'wcześnie'], ['late', 'późno'], ['month', 'miesiąc'],
  ];

  const EN_GRAMMAR = [
    ['She ___ to school every day.', 'goes', ['go', 'going', 'is go']],
    ['They ___ football yesterday.', 'played', ['play', 'plays', 'playing']],
    ['I ___ my homework now.', 'am doing', ['do', 'does', 'did']],
    ['We ___ to the cinema last Saturday.', 'went', ['go', 'goed', 'gone']],
    ['He ___ like broccoli.', "doesn't", ["don't", "isn't", "aren't"]],
    ['___ you like pizza?', 'Do', ['Does', 'Are', 'Is']],
    ['There ___ two balls in the garden.', 'are', ['is', 'be', 'am']],
    ['My brother is ___ than me.', 'taller', ['tall', 'more tall', 'tallest']],
    ['This is the ___ day of my life!', 'best', ['good', 'better', 'goodest']],
    ['I ___ a new bike next week.', 'am going to buy', ['bought', 'buy', 'buys']],
    ['Look! The dog ___ in the park.', 'is running', ['runs', 'run', 'ran']],
    ['How ___ apples are there?', 'many', ['much', 'any', 'lot']],
    ['How ___ water do you drink?', 'much', ['many', 'some', 'lot']],
    ['Czas przeszły od „eat” to:', 'ate', ['eated', 'eaten', 'eats']],
    ['Czas przeszły od „buy” to:', 'bought', ['buyed', 'brought', 'buied']],
    ['Czas przeszły od „see” to:', 'saw', ['seed', 'seen', 'sawed']],
    ['Czas przeszły od „make” to:', 'made', ['maked', 'make', 'mad']],
    ['Czas przeszły od „write” to:', 'wrote', ['writed', 'written', 'writ']],
    ['Czas przeszły od „run” to:', 'ran', ['runned', 'run', 'runed']],
    ['Liczba mnoga od „child” to:', 'children', ['childs', 'childrens', 'childes']],
    ['Liczba mnoga od „foot” to:', 'feet', ['foots', 'feets', 'footes']],
    ['Liczba mnoga od „mouse” to:', 'mice', ['mouses', 'mices', 'mouse']],
    ['I was born ___ 2014.', 'in', ['on', 'at', 'of']],
    ['The match starts ___ 5 o’clock.', 'at', ['in', 'on', 'by']],
    ['My birthday is ___ Monday.', 'on', ['in', 'at', 'of']],
    ['___ she play the piano? – Yes, she can.', 'Can', ['Does', 'Is', 'Do']],
    ['You ___ wear a helmet when you ride a bike.', 'should', ['shouldn’t to', 'must to', 'are']],
    ['___ did you go yesterday? – To the park.', 'Where', ['When', 'Who', 'What']],
  ];

  function enQuestion(customWords) {
    const useCustom = customWords && customWords.length >= 4 && Math.random() < 0.5;
    const bank = useCustom ? customWords.map((w) => [w.en, w.pl]) : KS.EN_WORDS;
    if (!useCustom && Math.random() < 0.3) {
      const [q, a, w] = pick(EN_GRAMMAR);
      return mc('en', q, a, w);
    }
    const [en, pl] = pick(bank);
    const others = shuffle(bank.filter((w) => w[0] !== en)).slice(0, 3);
    if (Math.random() < 0.5) {
      return mc('en', `Co znaczy „${en}”?`, pl, others.map((o) => o[1]));
    }
    return mc('en', `Jak po angielsku jest „${pl}”?`, en, others.map((o) => o[0]));
  }

  // ---------- POLSKI ----------
  // [wyraz z luką, poprawna, błędna, pełny wyraz]
  const PL_ORTO = [
    ['g_ra', 'ó', 'u', 'góra'], ['kr_l', 'ó', 'u', 'król'], ['ksi_żka', 'ą', 'ę', 'książka'], ['m_zyka', 'u', 'ó', 'muzyka'],
    ['ż_łw', 'ó', 'u', 'żółw'], ['dr_żyna', 'u', 'ó', 'drużyna'], ['p_łka', 'i', 'y', 'piłka'], ['bi_ro', 'u', 'ó', 'biuro'],
    ['wr_bel', 'ó', 'u', 'wróbel'], ['dw_r', 'ó', 'u', 'dwór'], ['s_kienka', 'u', 'ó', 'sukienka'], ['mal_tki', 'u', 'ó', 'malutki'],
    ['_eka', 'rz', 'ż', 'rzeka'], ['mo_e', 'rz', 'ż', 'morze'], ['_aba', 'ż', 'rz', 'żaba'],
    ['d_ewo', 'rz', 'ż', 'drzewo'], ['łó_ko', 'ż', 'rz', 'łóżko'], ['ma_enie', 'rz', 'ż', 'marzenie'], ['wie_a', 'ż', 'rz', 'wieża'],
    ['ko_yść', 'rz', 'ż', 'korzyść'], ['g_yb', 'rz', 'ż', 'grzyb'], ['pla_a', 'ż', 'rz', 'plaża'],
    ['_mura', 'ch', 'h', 'chmura'], ['_erbata', 'h', 'ch', 'herbata'], ['_ałas', 'h', 'ch', 'hałas'], ['_leb', 'ch', 'h', 'chleb'],
    ['_ulajnoga', 'h', 'ch', 'hulajnoga'], ['_omik', 'ch', 'h', 'chomik'], ['_istoria', 'h', 'ch', 'historia'], ['dmu_awiec', 'ch', 'h', 'dmuchawiec'],
    ['_okej', 'h', 'ch', 'hokej'], ['mu_a', 'ch', 'h', 'mucha'], ['_armonia', 'h', 'ch', 'harmonia'],
    ['pi_ro', 'ó', 'u', 'pióro'], ['st_dnia', 'u', 'ó', 'studnia'], ['og_rek', 'ó', 'u', 'ogórek'], ['b_rza', 'u', 'ó', 'burza'],
    ['zamkni_ty', 'ę', 'ą', 'zamknięty'], ['m_ż', 'ą', 'ę', 'mąż'], ['zr_czny', 'ę', 'ą', 'zręczny'], ['dzi_ki', 'ę', 'ą', 'dzięki'],
  ];

  const PL_FORMS = [
    ['poszedłem', ['poszłem']], ['wziąć', ['wziąść']], ['w ogóle', ['wogóle']], ['na pewno', ['napewno']],
    ['naprawdę', ['na prawdę']], ['nie wiem', ['niewiem']], ['włączać', ['włanczać']], ['wziąłem', ['wziełem']],
    ['proszę tę książkę', ['proszę tą książkę']], ['półtorej godziny', ['półtora godziny']], ['wyłączyć', ['wyłanczyć']],
    ['na razie', ['narazie']], ['niedobry', ['nie dobry']], ['nie chcę', ['niechcę']], ['pomóc', ['pomódz']],
  ];

  const PL_GRAMMAR = [
    ['Jaką częścią mowy jest słowo „szybko”?', 'przysłówek', ['przymiotnik', 'czasownik', 'rzeczownik']],
    ['Jaką częścią mowy jest słowo „bramkarz”?', 'rzeczownik', ['czasownik', 'przymiotnik', 'liczebnik']],
    ['Jaką częścią mowy jest słowo „biegać”?', 'czasownik', ['rzeczownik', 'przysłówek', 'przyimek']],
    ['Jaką częścią mowy jest słowo „zielony”?', 'przymiotnik', ['przysłówek', 'rzeczownik', 'zaimek']],
    ['Jaką częścią mowy jest słowo „piąty”?', 'liczebnik', ['przymiotnik', 'rzeczownik', 'przysłówek']],
    ['Jaką częścią mowy jest słowo „pod”?', 'przyimek', ['spójnik', 'przysłówek', 'partykuła']],
    ['Jaką częścią mowy jest słowo „i” w zdaniu „Ola i Jan”?', 'spójnik', ['przyimek', 'zaimek', 'partykuła']],
    ['Jaką częścią mowy jest słowo „my”?', 'zaimek', ['rzeczownik', 'spójnik', 'liczebnik']],
    ['Jaką częścią mowy jest słowo „ojej!”?', 'wykrzyknik', ['partykuła', 'przysłówek', 'spójnik']],
    ['Co jest podmiotem w zdaniu: „Kuba strzelił gola.”?', 'Kuba', ['strzelił', 'gola', 'całe zdanie']],
    ['Co jest orzeczeniem w zdaniu: „Drużyna wygrała mecz.”?', 'wygrała', ['Drużyna', 'mecz', 'nie ma orzeczenia']],
    ['W jakim przypadku jest słowo „piłką” w zdaniu „Gram piłką”?', 'narzędnik', ['celownik', 'biernik', 'miejscownik']],
    ['Na jakie pytania odpowiada dopełniacz?', 'kogo? czego?', ['kto? co?', 'komu? czemu?', 'z kim? z czym?']],
    ['Na jakie pytania odpowiada celownik?', 'komu? czemu?', ['kogo? co?', 'o kim? o czym?', 'kogo? czego?']],
    ['Ile jest przypadków w języku polskim?', '7', ['5', '6', '8']],
    ['Jak nazywa się część utworu, która zawiera powtarzające się wersy w piosence?', 'refren', ['strofa', 'rym', 'puenta']],
    ['Jak nazywa się utwór, w którym zwierzęta mają cechy ludzi i jest morał?', 'bajka', ['legenda', 'nowela', 'hymn']],
    ['Jak nazywa się opowieść o niezwykłych wydarzeniach, często związanych z miejscem, np. o Smoku Wawelskim?', 'legenda', ['bajka', 'reportaż', 'komiks']],
    ['Wyraz o przeciwnym znaczeniu to…', 'antonim', ['synonim', 'homonim', 'epitet']],
    ['Wyraz o podobnym znaczeniu to…', 'synonim', ['antonim', 'przyimek', 'zdrobnienie']],
    ['Który wyraz jest synonimem słowa „mądry”?', 'inteligentny', ['głupi', 'wysoki', 'szybki']],
    ['Co to jest epitet?', 'określenie rzeczownika, np. „zielony las”', ['porównanie z „jak”', 'powtórzenie wyrazu', 'pytanie retoryczne']],
    ['„Biegł szybki jak wiatr” – jaki to środek stylistyczny?', 'porównanie', ['epitet', 'przenośnia', 'wyraz dźwiękonaśladowczy']],
    ['Który wyraz jest dźwiękonaśladowczy?', 'bum', ['dom', 'las', 'mama']],
  ];

  function plQuestion() {
    const r = Math.random();
    if (r < 0.45) {
      const [gap, ok, bad, full] = pick(PL_ORTO);
      return mc('pl', `Uzupełnij: ${gap.replace('_', ' _ ')}`, ok, [bad], `Poprawnie: ${full}`);
    }
    if (r < 0.7) {
      const [ok, bad] = pick(PL_FORMS);
      return mc('pl', 'Która forma jest poprawna?', ok, bad);
    }
    const [q, a, w] = pick(PL_GRAMMAR);
    return mc('pl', q, a, w);
  }

  // ---------- PRZYRODA / GEOGRAFIA / BIOLOGIA ----------
  const SCI = [
    ['Jaka jest stolica Niemiec?', 'Berlin', ['Monachium', 'Wiedeń', 'Hamburg']],
    ['Jaka jest stolica Hiszpanii?', 'Madryt', ['Barcelona', 'Lizbona', 'Sewilla']],
    ['Jaka jest stolica Włoch?', 'Rzym', ['Mediolan', 'Wenecja', 'Neapol']],
    ['Jaka jest stolica Francji?', 'Paryż', ['Lyon', 'Marsylia', 'Bruksela']],
    ['Jaka jest stolica Czech?', 'Praga', ['Brno', 'Bratysława', 'Ostrawa']],
    ['Jaka jest stolica Ukrainy?', 'Kijów', ['Lwów', 'Charków', 'Odessa']],
    ['Jaka jest stolica Litwy?', 'Wilno', ['Kowno', 'Ryga', 'Tallin']],
    ['Jaka jest stolica Portugalii?', 'Lizbona', ['Porto', 'Madryt', 'Faro']],
    ['Jaka jest stolica Wielkiej Brytanii?', 'Londyn', ['Manchester', 'Liverpool', 'Edynburg']],
    ['Jaka jest stolica Norwegii?', 'Oslo', ['Sztokholm', 'Bergen', 'Kopenhaga']],
    ['Jaka jest stolica Węgier?', 'Budapeszt', ['Bukareszt', 'Belgrad', 'Wiedeń']],
    ['Jaka jest stolica Słowacji?', 'Bratysława', ['Koszyce', 'Praga', 'Lublana']],
    ['Który kontynent jest największy?', 'Azja', ['Afryka', 'Ameryka Północna', 'Europa']],
    ['Który ocean jest największy?', 'Spokojny', ['Atlantycki', 'Indyjski', 'Arktyczny']],
    ['Najdłuższa rzeka w Polsce to…', 'Wisła', ['Odra', 'Warta', 'Bug']],
    ['Najwyższy szczyt Polski to…', 'Rysy', ['Śnieżka', 'Giewont', 'Babia Góra']],
    ['Najwyższy szczyt Europy (często podawany) to…', 'Mont Blanc lub Elbrus', ['Rysy', 'Kilimandżaro', 'Mount Everest']],
    ['Najwyższy szczyt świata to…', 'Mount Everest', ['K2', 'Mont Blanc', 'Kilimandżaro']],
    ['Nad jakim morzem leży Polska?', 'Bałtyckim', ['Północnym', 'Śródziemnym', 'Czarnym']],
    ['W jakich górach leżą Rysy?', 'w Tatrach', ['w Sudetach', 'w Bieszczadach', 'w Alpach']],
    ['Ile województw ma Polska?', '16', ['14', '15', '18']],
    ['Z iloma państwami graniczy Polska?', '7', ['5', '6', '8']],
    ['Który kraj NIE graniczy z Polską?', 'Węgry', ['Słowacja', 'Litwa', 'Białoruś']],
    ['Największe jezioro w Polsce to…', 'Śniardwy', ['Mamry', 'Hańcza', 'Morskie Oko']],
    ['Równik dzieli Ziemię na półkule…', 'północną i południową', ['wschodnią i zachodnią', 'górną i dolną', 'gorącą i zimną']],
    ['Południk zerowy przechodzi przez…', 'Greenwich (Londyn)', ['Paryż', 'Warszawę', 'Rzym']],
    ['Kierunek, w którym wschodzi Słońce, to…', 'wschód', ['zachód', 'północ', 'południe']],
    ['Skala mapy 1:100 000 oznacza, że 1 cm na mapie to w terenie…', '1 km', ['100 m', '10 km', '100 km']],
    ['Wulkan Etna znajduje się…', 'na Sycylii (Włochy)', ['w Hiszpanii', 'na Islandii', 'w Grecji']],
    ['Który kraj ma kształt buta?', 'Włochy', ['Grecja', 'Hiszpania', 'Chorwacja']],
    ['Najdłuższa rzeka Europy to…', 'Wołga', ['Dunaj', 'Ren', 'Wisła']],
    ['Gdzie leży pustynia Sahara?', 'w Afryce', ['w Azji', 'w Australii', 'w Ameryce Południowej']],
    ['Ile kontynentów jest na Ziemi?', '7', ['5', '6', '8']],
    ['Planeta najbliżej Słońca to…', 'Merkury', ['Wenus', 'Mars', 'Ziemia']],
    ['Która planeta jest największa?', 'Jowisz', ['Saturn', 'Ziemia', 'Neptun']],
    ['Ile trwa pełny obrót Ziemi wokół własnej osi?', 'około 24 godzin', ['365 dni', '7 dni', '12 godzin']],
    ['Ile trwa obieg Ziemi wokół Słońca?', 'około 365 dni', ['24 godziny', '30 dni', '100 dni']],
    ['Do jakiej grupy zwierząt należy żaba?', 'płazy', ['gady', 'ryby', 'ssaki']],
    ['Do jakiej grupy zwierząt należy jaszczurka?', 'gady', ['płazy', 'ptaki', 'ssaki']],
    ['Do jakiej grupy zwierząt należy wieloryb?', 'ssaki', ['ryby', 'płazy', 'gady']],
    ['Do jakiej grupy zwierząt należy nietoperz?', 'ssaki', ['ptaki', 'owady', 'gady']],
    ['Ile nóg ma owad?', '6', ['4', '8', '10']],
    ['Ile nóg ma pająk?', '8', ['6', '10', '4']],
    ['Pająk należy do…', 'pajęczaków', ['owadów', 'skorupiaków', 'płazów']],
    ['Dżdżownica to…', 'pierścienica', ['owad', 'płaz', 'mięczak']],
    ['Ślimak należy do…', 'mięczaków', ['owadów', 'pierścienic', 'gadów']],
    ['Ryby oddychają…', 'skrzelami', ['płucami', 'skórą', 'tchawkami']],
    ['Zwierzęta, które mają kręgosłup, to…', 'kręgowce', ['bezkręgowce', 'owady', 'pierścienice']],
    ['Który ptak NIE potrafi latać?', 'pingwin', ['bocian', 'jaskółka', 'orzeł']],
    ['Co rośliny wytwarzają w procesie fotosyntezy?', 'tlen i glukozę (cukier)', ['dwutlenek węgla', 'wodę i sól', 'azot']],
    ['Który narząd pompuje krew?', 'serce', ['płuca', 'wątroba', 'żołądek']],
    ['Ile mniej więcej kości ma dorosły człowiek?', '206', ['106', '306', '56']],
    ['Największy narząd człowieka to…', 'skóra', ['wątroba', 'mózg', 'serce']],
    ['W jakiej temperaturze wrze woda (na poziomie morza)?', '100°C', ['50°C', '80°C', '120°C']],
    ['W jakiej temperaturze zamarza woda?', '0°C', ['−10°C', '4°C', '10°C']],
    ['Lis, który przebiegł 100 m w 10 s, biegł z prędkością…', '10 m/s', ['100 m/s', '1 m/s', '20 m/s']],
    ['Grzyby rozmnażają się przez…', 'zarodniki', ['nasiona', 'jaja', 'pąki kwiatowe']],
    ['Paprotniki (np. paproć) rozmnażają się przez…', 'zarodniki', ['nasiona', 'owoce', 'bulwy']],
    ['Mchy rosną najczęściej…', 'w miejscach wilgotnych i zacienionych', ['na pustyni', 'tylko w wodzie', 'w miejscach suchych i słonecznych']],
    ['Który z ptaków odlatuje na zimę do Afryki?', 'bocian', ['wróbel', 'sikorka', 'gołąb']],
  ];

  function sciQuestion() {
    const [q, a, w] = pick(SCI);
    return mc('sci', q, a, w);
  }


  KS.questionGen = {
    math: () => (KS.practiceQuestion && Math.random() < 0.3 ? KS.practiceQuestion() : pick(mathGens)()),
    en: (cfg) => enQuestion(cfg && cfg.englishWords),
    pl: plQuestion,
    sci: sciQuestion,
  };

  // Zestaw n pytań bez powtórzeń z wybranych przedmiotów
  KS.buildQuiz = function (subjects, n, cfg) {
    const subs = subjects && subjects.length ? subjects : KS.quizSubjects(cfg);
    const out = [];
    const seen = new Set();
    let guard = 0;
    while (out.length < n && guard++ < n * 30) {
      const s = subs[out.length % subs.length];
      const q = KS.questionGen[s](cfg);
      const key = q.q + '|' + q.options[q.correct];
      if (seen.has(key) || q.correct < 0 || q.options.length < 2) continue;
      seen.add(key);
      out.push(q);
    }
    return shuffle(out);
  };
})();
