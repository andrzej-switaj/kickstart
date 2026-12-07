/* KickStart – biblioteka ćwiczeń, domyślne treningi i nagrody */
(function () {
  const KS = (window.KS = window.KS || {});

  // cat: rozgrzewka | szybkosc | sila | core | pilka | rozciaganie
  // sides: ćwiczenie wykonywane na każdą stronę (wartość t/r dotyczy jednej strony)
  // spr: szacowane sekundy na powtórzenie
  KS.EXERCISES = {
    arm_circles: { name: 'Krążenia ramion', emoji: '🔄', cat: 'rozgrzewka', how: 'Ręce wyprostowane w bok, rób kółka. Połowę czasu do przodu, połowę do tyłu.' },
    hip_circles: { name: 'Krążenia bioder', emoji: '🌀', cat: 'rozgrzewka', how: 'Ręce na biodrach, rysuj biodrami duże koła. W połowie zmień kierunek.' },
    leg_swings: { name: 'Wymachy nóg przód–tył', emoji: '🦵', cat: 'rozgrzewka', sides: true, spr: 2.5, how: 'Złap się ściany lub krzesła i luźno machaj nogą do przodu i do tyłu.' },
    leg_swings_side: { name: 'Wymachy nóg w bok', emoji: '↔️', cat: 'rozgrzewka', sides: true, spr: 2.5, how: 'Stań przodem do ściany i machaj nogą na boki przed sobą.' },
    jumping_jacks: { name: 'Pajacyki', emoji: '⭐', cat: 'rozgrzewka', how: 'Podskok: nogi w rozkroku i ręce nad głową, potem z powrotem. Równe tempo.' },
    high_knees: { name: 'Skip A – kolana wysoko', emoji: '🏃', cat: 'szybkosc', how: 'Bieg w miejscu, kolana do wysokości bioder. Mocno pracuj rękami!' },
    butt_kicks: { name: 'Skip C – pięty do pośladków', emoji: '🏃‍♂️', cat: 'szybkosc', how: 'Bieg w miejscu, pięty dotykają pośladków. Krótkie, szybkie kroki.' },
    fast_feet: { name: 'Szybkie stopy', emoji: '⚡', cat: 'szybkosc', how: 'Lekko ugięte nogi, bardzo szybkie drobne kroki na palcach. Jak bramkarz przed karnym!' },
    line_hops: { name: 'Przeskoki przez linię', emoji: '〰️', cat: 'szybkosc', how: 'Połóż na podłodze sznurek. Skacz obunóż w bok i z powrotem, jak najszybciej i najlżej.' },
    skaters: { name: 'Łyżwiarz', emoji: '⛸️', cat: 'szybkosc', sides: true, spr: 3, how: 'Skok w bok z jednej nogi na drugą, druga noga za tobą. Ląduj miękko i utrzymaj równowagę.' },
    sprint_in_place: { name: 'Sprint w miejscu', emoji: '💨', cat: 'szybkosc', how: 'Najszybszy bieg w miejscu, na jaki cię stać. Na maksa!' },
    squats: { name: 'Przysiady', emoji: '🍑', cat: 'sila', spr: 3, how: 'Stopy na szerokość bioder, pupa w tył jak przy siadaniu na krzesło, pięty na podłodze.' },
    jump_squats: { name: 'Przysiad z wyskokiem', emoji: '🚀', cat: 'sila', spr: 3, how: 'Przysiad, a potem wybicie w górę jak do główki. Ląduj miękko na ugiętych nogach.' },
    lunges: { name: 'Wykroki', emoji: '🚶', cat: 'sila', sides: true, spr: 3, how: 'Duży krok w przód, oba kolana zgięte do kąta prostego. Kolano z tyłu prawie dotyka podłogi.' },
    pushups: { name: 'Pompki', emoji: '💪', cat: 'sila', spr: 3, how: 'Ciało proste jak deska. Jeśli jest za trudno, rób pompki na kolanach.' },
    calf_raises: { name: 'Wspięcia na palce', emoji: '🦶', cat: 'sila', spr: 2, how: 'Powoli wspinaj się na palce i opadaj. Silne łydki to mocniejszy strzał i szybszy start!' },
    burpees: { name: 'Burpees', emoji: '🔥', cat: 'sila', spr: 4, how: 'Przysiad, wyrzut nóg do podporu, powrót do przysiadu i wyskok w górę.' },
    mountain_climbers: { name: 'Wspinaczka', emoji: '🧗', cat: 'core', how: 'Pozycja do pompki, szybko przyciągaj kolana do klatki naprzemiennie.' },
    plank: { name: 'Deska', emoji: '🧱', cat: 'core', how: 'Oparcie na przedramionach i palcach stóp. Ciało w jednej linii, brzuch napięty.' },
    side_plank: { name: 'Deska boczna', emoji: '📐', cat: 'core', sides: true, how: 'Oparcie na jednym przedramieniu i boku stopy. Biodra wysoko, ciało proste.' },
    glute_bridge: { name: 'Mostek biodrowy', emoji: '🌉', cat: 'core', spr: 3, how: 'Leżenie na plecach, stopy na podłodze. Unieś biodra wysoko, zaciśnij pośladki, powoli w dół.' },
    dead_bug: { name: 'Martwy robak', emoji: '🐞', cat: 'core', sides: true, spr: 3, how: 'Leżenie na plecach, ręce i nogi w górze. Prostuj przeciwną rękę i nogę, plecy przyklejone do podłogi.' },
    superman: { name: 'Superman', emoji: '🦸', cat: 'core', spr: 3, how: 'Leżenie na brzuchu. Unieś jednocześnie ręce i nogi, wytrzymaj 2 sekundy.' },
    single_leg_balance: { name: 'Balans na jednej nodze', emoji: '🦩', cat: 'core', sides: true, how: 'Stań na jednej nodze, ręce w bok. Za łatwo? Zamknij oczy!' },
    toe_taps: { name: 'Dotykanie piłki stopami', emoji: '⚽', cat: 'pilka', how: 'Piłka przed tobą. Naprzemiennie dotykaj podeszwą czubka piłki – szybko i lekko.' },
    sole_rolls: { name: 'Przetaczanie piłki podeszwą', emoji: '🛞', cat: 'pilka', how: 'Przetaczaj piłkę podeszwą w bok przed sobą – raz prawą, raz lewą nogą.' },
    juggling: { name: 'Żonglerka', emoji: '🤹', cat: 'pilka', record: true, how: 'Podbijaj piłkę nogami i udami. Zapamiętaj swoją najdłuższą serię!' },
    dribble_slalom: { name: 'Slalom z piłką', emoji: '🚧', cat: 'pilka', how: 'Ustaw w rzędzie 4–5 butów lub butelek. Prowadź piłkę slalomem tam i z powrotem, obiema nogami.' },
    wall_passes: { name: 'Podania o ścianę', emoji: '🎯', cat: 'pilka', how: 'Podawaj piłkę o ścianę wewnętrzną częścią stopy. Przyjmij i podaj drugą nogą.' },
    cat_cow: { name: 'Koci grzbiet', emoji: '🐈', cat: 'rozciaganie', spr: 4, how: 'Na czworakach wygnij plecy w górę jak kot, potem w dół. Powoli, z oddechem.' },
    quad_stretch: { name: 'Rozciąganie przodu uda', emoji: '🧘', cat: 'rozciaganie', sides: true, how: 'Stojąc, złap stopę i przyciągnij piętę do pośladka. Kolana razem.' },
    hamstring_stretch: { name: 'Rozciąganie tyłu uda', emoji: '🙇', cat: 'rozciaganie', sides: true, how: 'Noga wyprostowana na pięcie przed tobą. Pochyl się do przodu z prostymi plecami.' },
    calf_stretch: { name: 'Rozciąganie łydek', emoji: '🧗‍♂️', cat: 'rozciaganie', sides: true, how: 'Ręce na ścianie, jedna noga wyprostowana z tyłu, pięta na podłodze.' },
    hip_flexor_stretch: { name: 'Rozciąganie biodra', emoji: '🧎', cat: 'rozciaganie', sides: true, how: 'Klęk jednonóż. Przesuń biodra do przodu, aż poczujesz rozciąganie z przodu uda nogi z tyłu.' },
    butterfly: { name: 'Motylek', emoji: '🦋', cat: 'rozciaganie', how: 'Siad, stopy złączone podeszwami, kolana opadają na boki. Delikatnie dociskaj łokciami.' },
    child_pose: { name: 'Pozycja dziecka', emoji: '🙏', cat: 'rozciaganie', how: 'Usiądź na piętach i połóż tułów na udach, ręce wyciągnięte w przód. Spokojny oddech.' },
    breathing: { name: 'Spokojne oddychanie', emoji: '🌬️', cat: 'rozciaganie', how: 'Wdech nosem na 4, wydech ustami na 6. Rozluźnij ramiona.' },
  };

  KS.CATEGORIES = {
    rozgrzewka: 'Rozgrzewka',
    szybkosc: 'Szybkość i zwinność',
    sila: 'Siła',
    core: 'Brzuch i stabilizacja',
    pilka: 'Z piłką',
    rozciaganie: 'Rozciąganie',
  };

  // Kroki: {ex, t} – na czas (sek.), {ex, r} – powtórzenia, {rest} – przerwa (sek.), {quiz} – liczba pytań
  const rest = (s) => ({ rest: s });
  const strengthBlock = (restSec) => [
    { ex: 'squats', r: 15 }, { ex: 'pushups', r: 10 }, { ex: 'lunges', r: 8 }, { ex: 'plank', t: 40 },
    { ex: 'glute_bridge', r: 15 }, { ex: 'dead_bug', r: 8 }, rest(restSec),
  ];
  const weekendStrength = () => [
    { ex: 'squats', r: 15 }, { ex: 'pushups', r: 10 }, { ex: 'lunges', r: 10 }, { ex: 'plank', t: 45 },
    { ex: 'glute_bridge', r: 15 }, { ex: 'superman', r: 10 }, { ex: 'side_plank', t: 25 }, { ex: 'calf_raises', r: 20 }, rest(60),
  ];

  KS.DEFAULT_SESSIONS = {
    morning: {
      id: 'morning', name: 'Poranny rozruch', emoji: '☀️', bonus: 30,
      desc: 'Rozbudzenie i aktywacja przed szkołą',
      steps: [
        { ex: 'arm_circles', t: 30 }, { ex: 'hip_circles', t: 30 }, { ex: 'leg_swings', r: 10 }, { ex: 'leg_swings_side', r: 10 },
        { ex: 'jumping_jacks', t: 45 }, { ex: 'squats', r: 15 }, rest(20), { ex: 'lunges', r: 8 }, { ex: 'plank', t: 30 },
        { ex: 'glute_bridge', r: 15 }, { ex: 'high_knees', t: 30 }, rest(20), { ex: 'fast_feet', t: 20 },
        { ex: 'single_leg_balance', t: 30 }, { ex: 'cat_cow', r: 8 }, { ex: 'quad_stretch', t: 30 },
        { ex: 'hamstring_stretch', t: 30 }, { ex: 'breathing', t: 30 }, { quiz: 3 },
      ],
    },
    evening: {
      id: 'evening', name: 'Wieczorny trening', emoji: '⚽', bonus: 50,
      desc: 'Szybkość, siła, piłka i rozciąganie',
      steps: [
        { ex: 'jumping_jacks', t: 45 }, { ex: 'hip_circles', t: 30 }, { ex: 'leg_swings', r: 10 },
        { ex: 'leg_swings_side', r: 10 }, { ex: 'high_knees', t: 30 }, { ex: 'butt_kicks', t: 30 },
        { ex: 'fast_feet', t: 20 }, rest(15), { ex: 'line_hops', t: 20 }, rest(15), { ex: 'skaters', r: 8 }, rest(20),
        { ex: 'sprint_in_place', t: 15 }, rest(20),
        ...strengthBlock(30), ...strengthBlock(30),
        { ex: 'toe_taps', t: 45 }, { ex: 'sole_rolls', t: 45 }, { ex: 'juggling', t: 120 }, rest(20),
        { ex: 'quad_stretch', t: 30 }, { ex: 'hamstring_stretch', t: 30 }, { ex: 'calf_stretch', t: 30 },
        { ex: 'butterfly', t: 40 }, { ex: 'child_pose', t: 40 }, { quiz: 6 },
      ],
    },
    weekend: {
      id: 'weekend', name: 'Weekendowy mecz treningowy', emoji: '🏆', bonus: 100,
      desc: 'Długi trening: zwinność, siła, technika i quiz',
      steps: [
        { ex: 'jumping_jacks', t: 60 }, { ex: 'arm_circles', t: 30 }, { ex: 'hip_circles', t: 30 }, { ex: 'leg_swings', r: 12 },
        { ex: 'leg_swings_side', r: 12 }, { ex: 'high_knees', t: 30 }, { ex: 'butt_kicks', t: 30 }, { ex: 'cat_cow', r: 8 }, rest(20),
        { ex: 'fast_feet', t: 20 }, rest(20), { ex: 'line_hops', t: 30 }, rest(20), { ex: 'skaters', r: 10 }, rest(30),
        { ex: 'sprint_in_place', t: 15 }, rest(30), { ex: 'fast_feet', t: 20 }, rest(20), { ex: 'line_hops', t: 30 }, rest(20),
        { ex: 'sprint_in_place', t: 15 }, rest(30),
        ...weekendStrength(), ...weekendStrength(), ...weekendStrength(),
        { ex: 'jump_squats', r: 10 }, rest(30), { ex: 'burpees', r: 8 }, rest(30), { ex: 'mountain_climbers', t: 30 }, rest(30),
        { ex: 'toe_taps', t: 60 }, { ex: 'sole_rolls', t: 60 }, { ex: 'juggling', t: 180 }, rest(30),
        { ex: 'dribble_slalom', t: 120 }, rest(30), { ex: 'wall_passes', t: 120 },
        { ex: 'dead_bug', r: 10 }, { ex: 'plank', t: 45 },
        { ex: 'quad_stretch', t: 30 }, { ex: 'hamstring_stretch', t: 30 }, { ex: 'calf_stretch', t: 30 },
        { ex: 'hip_flexor_stretch', t: 30 }, { ex: 'butterfly', t: 45 }, { ex: 'child_pose', t: 45 }, { ex: 'breathing', t: 45 },
        { quiz: 12 },
      ],
    },
  };

  KS.DEFAULT_REWARDS = [
    { id: 'r_game60', emoji: '🎮', name: 'Godzina gry na konsoli', cost: 600 },
    { id: 'r_dinner', emoji: '🍕', name: 'Wybieram obiad', cost: 500 },
    { id: 'r_late', emoji: '🌙', name: 'Pół godziny później spać (weekend)', cost: 600 },
    { id: 'r_cinema', emoji: '🎬', name: 'Wyjście do kina', cost: 3000 },
    { id: 'r_ball', emoji: '⚽', name: 'Nowa piłka', cost: 6000 },
    { id: 'r_cacobuy', emoji: '📦', name: 'Paczka Caco Buy', cost: 24000 },
  ];

  KS.defaultConfig = function () {
    return {
      v: 1,
      childName: 'Piłkarz',
      sessions: JSON.parse(JSON.stringify(KS.DEFAULT_SESSIONS)),
      schedule: { weekday: ['morning', 'evening'], weekend: ['weekend'] },
      rewards: JSON.parse(JSON.stringify(KS.DEFAULT_REWARDS)),
      settings: {
        reminders: { enabled: true, morning: '07:00', evening: '18:00', weekend: '10:00' },
        quizSubjects: ['math', 'en', 'pl', 'sci'],
        freeQuizDailyCap: 150,
        bedtime: { enabled: true, points: 20, streakBonus: 50, early: 60, weekday: { from: '22:00', to: '22:30' }, weekend: { from: '23:00', to: '23:30' } },
      },
      englishWords: [],
    };
  };

  // Szacowany czas kroku w sekundach (z 5 s na przygotowanie)
  KS.stepSeconds = function (step) {
    if (step.rest) return step.rest;
    if (step.quiz) return step.quiz * 25;
    const ex = KS.EXERCISES[step.ex] || {};
    const sides = ex.sides ? 2 : 1;
    const base = step.t ? step.t : (step.r || 0) * (ex.spr || 3);
    return base * sides + 5 * sides;
  };
  KS.sessionMinutes = function (session) {
    const s = session.steps.reduce((a, st) => a + KS.stepSeconds(st), 0);
    return Math.round(s / 60);
  };
})();
