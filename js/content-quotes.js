/* KickStart – hasła dnia: krótkie, mobilizujące sentencje (jedna na dzień) */
(function () {
  const KS = (window.KS = window.KS || {});

  KS.QUOTES = [
    'Mistrzowie nie rodzą się na boisku. Rodzą się na treningu, kiedy nikt nie patrzy.',
    'Dziś zrób o jedno powtórzenie więcej niż wczoraj.',
    'Nie musisz być najlepszy. Musisz być lepszy niż wczoraj.',
    'Pot na treningu to radość na meczu.',
    'Każdy wielki piłkarz kiedyś nie umiał podbić piłki ani razu.',
    'Talent otwiera drzwi. Ciężka praca pozwala przez nie przejść.',
    'Nie odpuszczaj w połowie – mecz trwa do ostatniego gwizdka.',
    'Małe kroki każdego dnia dają wielkie wyniki.',
    'Zmęczenie mija, a duma z dobrze wykonanej pracy zostaje.',
    'Najtrudniejszy jest pierwszy krok. Zrób go teraz!',
    'Silna głowa jest tak samo ważna jak silne nogi.',
    'Błąd to nie porażka. To lekcja przed kolejną próbą.',
    'Trenuj tak, jakbyś grał w finale.',
    'Wymówki nie strzelają goli.',
    'Dyscyplina to robienie tego, co trzeba, nawet gdy ci się nie chce.',
    'Każdy dzień treningu to cegiełka do twojego marzenia.',
    'Kiedy inni odpoczywają, ty stajesz się lepszy.',
    'Nie licz dni. Spraw, żeby każdy dzień się liczył.',
    'Jesteś silniejszy, niż myślisz. Sprawdź to dzisiaj!',
    'Drużyna wygrywa, gdy każdy daje z siebie wszystko.',
    'Porażka uczy, zwycięstwo cieszy, a trening daje jedno i drugie.',
    'Uśmiech na twarzy, ogień w sercu, piłka przy nodze.',
    'Nie bój się trudnego ćwiczenia – boi się go twoja wymówka.',
    'Dobry piłkarz myśli szybciej niż biegnie. Dlatego ćwiczysz też głowę!',
    'Seria dni to twoja supermoc. Nie przerywaj jej!',
    'Zwycięzca to przegrany, który spróbował jeszcze raz.',
    'Rano trening, w szkole wiedza, wieczorem duma.',
    'Twoje ciało może więcej. Przekonaj o tym głowę.',
    'Gol zaczyna się od jednego dobrego podania. Dzień zaczyna się od jednego ćwiczenia.',
    'Nie czekaj na motywację. Zacznij, a motywacja przyjdzie sama.',
    'Odwaga to nie brak strachu. To granie mimo niego.',
    'Najlepsi trenują nawet wtedy, gdy pada deszcz.',
    'Kto ćwiczy codziennie, ten nie musi się martwić o formę.',
    'Ambicja to paliwo, a trening to silnik.',
    'Nie porównuj się z innymi. Porównuj się z sobą sprzed miesiąca.',
    'Jeden trening nie zmieni wszystkiego. Sto treningów zmieni ciebie.',
    'Nauka i sport to dwie nogi – na jednej daleko nie zajdziesz.',
    'Wierz w siebie, nawet gdy wynik jest 0:2.',
    'Prawdziwy kapitan daje przykład, a nie tylko rozkazy.',
    'Dziś jest dobry dzień, żeby pobić swój rekord!',
    'Ciężko trenować jest trudno. Przegrywać przez brak treningu – jeszcze trudniej.',
    'Szacunek dla przeciwnika, wiara w siebie, walka do końca.',
    'Każde powtórzenie przybliża cię do celu.',
    'Nie ma skrótów do miejsca, które warto osiągnąć.',
    'Gdy chce ci się przestać, przypomnij sobie, po co zacząłeś.',
    'Fair play wygrywa zawsze – nawet gdy przegrasz mecz.',
    'Czysta głowa, mocne nogi, wielkie serce.',
    'Sukces to suma małych wysiłków powtarzanych dzień po dniu.',
    'Twoja przyszła forma dziękuje ci za dzisiejszy trening.',
    'Wstań, zawiąż buty, daj z siebie wszystko.',
    'Lepiej spróbować i nie trafić, niż nie strzelić wcale.',
    'Mistrz to ktoś, kto upadł więcej razy, niż ty próbowałeś – i za każdym razem wstał.',
    'Bądź tym zawodnikiem, na którego drużyna zawsze może liczyć.',
    'Rozgrzewka dla ciała, quiz dla głowy, pasja dla serca.',
    'Dzisiaj trudne, jutro łatwiejsze, pojutrze – twoja nowa normalność.',
    'Wygrywa ten, kto chce bardziej.',
    'Nie mów „nie umiem”. Mów „jeszcze nie umiem”.',
    'Każdy dzień to nowy mecz. Wyjdź na boisko gotowy!',
    'Gwiazdy świecą, bo ciężko pracowały, kiedy było ciemno.',
    'Postaw sobie cel, a potem trenuj, aż go przegonisz.',
  ];

  // Hasło na dany dzień – kolejne dni = kolejne hasła, bez losowych powtórzeń
  // Hasła rodzica pojawiają się co trzeci dzień, w pozostałe dni – wbudowane
  KS.quoteOfDay = function (date = new Date(), custom = []) {
    const own = (custom || []).filter(Boolean);
    const day = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
    if (own.length && day % 3 === 0) return own[Math.floor(day / 3) % own.length];
    return KS.QUOTES[day % KS.QUOTES.length];
  };
})();
