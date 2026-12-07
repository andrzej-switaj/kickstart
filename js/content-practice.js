/* KickStart – „Matematyka na spokojnie”: kąty i zadania z treścią.
   Każde zadanie: najpierw przykład rozwiązany krok po kroku, potem podobne zadanie do zrobienia samemu. */
(function () {
  const KS = (window.KS = window.KS || {});

  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const rnd5 = (a, b) => 5 * rnd(Math.ceil(a / 5), Math.floor(b / 5));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const num = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
  const zl = (gr) => {
    // kwota w groszach → „12,50 zł” / „12 zł”
    const z = Math.floor(gr / 100), g = gr % 100;
    return g ? `${z},${String(g).padStart(2, '0')} zł` : `${z} zł`;
  };
  const deg = (x) => `${x}°`;
  const hhmm = (m) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
  const uniqWrong = (ans, list) => {
    const out = [];
    const add = (w) => {
      const s = String(w);
      if (s !== String(ans) && !out.includes(s) && !/^-|NaN|Infinity|undefined|^0(?![,\d])/.test(s)) out.push(s);
    };
    list.forEach(add);
    // zawsze 4 odpowiedzi: dopełnij liczbami w pobliżu poprawnej
    const m = String(ans).match(/^(\d+(?:,\d+)?)(.*)$/);
    if (m) {
      const n = parseFloat(m[1].replace(',', '.'));
      const step = n >= 100 ? 10 : n >= 20 ? 5 : 1;
      for (const d of [2, -2, 3, -1, 4, 1, 5]) {
        if (out.length >= 3) break;
        add(String(Math.round((n + d * step) * 100) / 100).replace('.', ',') + m[2]);
      }
    }
    return out.slice(0, 3);
  };

  // ---------- rysunki (SVG, poglądowe) ----------
  const W = 300, H = 170;
  const P = (cx, cy, r, a) => [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)];
  const arc = (cx, cy, r, a1, a2, cls = 'pa-arc') => {
    const [x1, y1] = P(cx, cy, r, a1), [x2, y2] = P(cx, cy, r, a2);
    return `<path class="${cls}" d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 0 ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  };
  const label = (cx, cy, r, a, text, unknown) => {
    const [x, y] = P(cx, cy, r, a);
    return `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" class="${unknown ? 'pa-q' : 'pa-t'}">${text}</text>`;
  };
  const line = (x1, y1, x2, y2, cls = 'pa-l') => `<line class="${cls}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  const svg = (body) => `<svg class="pa-fig" viewBox="0 0 ${W} ${H}" role="img" aria-label="Rysunek do zadania">${body}</svg>`;

  // kąty przyległe: prosta + ramię pod kątem a (od prawej)
  function figAdjacent(a, la, lb, qa, qb) {
    const cx = 150, cy = 135;
    const [rx, ry] = P(cx, cy, 120, a);
    return svg(line(15, cy, 285, cy) + line(cx, cy, rx, ry) + arc(cx, cy, 34, 0, a) + arc(cx, cy, 26, a, 180, 'pa-arc2')
      + label(cx, cy, 58, a / 2, la, qa) + label(cx, cy, 52, (a + 180) / 2, lb, qb) + `<circle cx="${cx}" cy="${cy}" r="3.5" class="pa-dot"/>`);
  }
  // dwie przecinające się proste; kąt a między nimi (prawa-górna ćwiartka)
  function figCross(a, labels, unknownIdx) {
    const cx = 150, cy = 85;
    const [x1, y1] = P(cx, cy, 140, a), [x2, y2] = P(cx, cy, 140, a + 180);
    const mids = [a / 2, (a + 180) / 2, 180 + a / 2, (a + 180) / 2 + 180];
    let out = line(10, cy, 290, cy) + line(x1, y1, x2, y2);
    const spans = [[0, a], [a, 180], [180, 180 + a], [180 + a, 360]];
    out += arc(cx, cy, 30, spans[0][0], spans[0][1]);
    if (unknownIdx) out += arc(cx, cy, 24, spans[unknownIdx][0], spans[unknownIdx][1], 'pa-arc2');
    labels.forEach((t, i) => { if (t) out += label(cx, cy, i % 2 ? 50 : 56, mids[i], t, i === unknownIdx); });
    return svg(out + `<circle cx="${cx}" cy="${cy}" r="3.5" class="pa-dot"/>`);
  }
  // trójkąt: etykiety [lewy dolny, prawy dolny, górny]
  function figTriangle(labels, unknownIdx, opts = {}) {
    const A = [40, 150], B = [262, 150], C = opts.iso ? [151, 22] : opts.right ? [40, 30] : [190, 25];
    let out = `<polygon class="pa-poly" points="${A} ${B} ${C}"/>`;
    if (opts.right) out += `<path class="pa-l thin" d="M40 132 H58 V150"/>`;
    if (opts.iso) out += line(88, 82, 100, 92, 'pa-l thin') + line(202, 92, 214, 82, 'pa-l thin');
    const pos = [[A[0] + 30, A[1] - 12], [B[0] - 38, B[1] - 12], [C[0] + (opts.right ? 22 : 0), C[1] + (opts.right ? 34 : 38)]];
    labels.forEach((t, i) => {
      if (t) out += `<text x="${pos[i][0]}" y="${pos[i][1]}" class="${i === unknownIdx ? 'pa-q' : 'pa-t'}">${t}</text>`;
    });
    return svg(out);
  }
  function figQuad(labels, unknownIdx) {
    const pts = [[35, 150], [270, 150], [235, 30], [80, 45]];
    let out = `<polygon class="pa-poly" points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
    const pos = [[70, 136], [228, 136], [212, 64], [100, 76]];
    labels.forEach((t, i) => { out += `<text x="${pos[i][0]}" y="${pos[i][1]}" class="${i === unknownIdx ? 'pa-q' : 'pa-t'}">${t}</text>`; });
    return svg(out);
  }
  function figParallelogram(la, lb) {
    let out = `<polygon class="pa-poly" points="30,145 210,145 270,30 90,30"/>`;
    out += `<text x="68" y="132" class="pa-t">${la}</text><text x="178" y="132" class="pa-q">${lb}</text>`;
    return svg(out);
  }
  function figClock(h) {
    const cx = 150, cy = 85, r = 70;
    let out = `<circle cx="${cx}" cy="${cy}" r="${r}" class="pa-poly"/>`;
    for (let i = 0; i < 12; i++) {
      const [x1, y1] = P(cx, cy, r - 4, 90 - i * 30), [x2, y2] = P(cx, cy, r - 13, 90 - i * 30);
      out += line(x1, y1, x2, y2, 'pa-l thin');
      const [tx, ty] = P(cx, cy, r - 24, 90 - i * 30);
      out += `<text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" class="pa-num">${i || 12}</text>`;
    }
    const k = Math.min(h, 12 - h);
    const aHour = 90 - h * 30;
    const [hx, hy] = P(cx, cy, 36, aHour), [mx, my] = P(cx, cy, 56, 90);
    out += h <= 6 ? arc(cx, cy, 20, 90 - k * 30, 90) : arc(cx, cy, 20, 90, 90 + k * 30);
    out += line(cx, cy, mx, my, 'pa-l') + line(cx, cy, hx, hy, 'pa-hand') + `<circle cx="${cx}" cy="${cy}" r="4" class="pa-dot"/>`;
    return svg(out);
  }
  function figRightSplit(a, la, lb) {
    const cx = 90, cy = 145;
    const [rx, ry] = P(cx, cy, 125, a);
    let out = line(cx, cy, 280, cy) + line(cx, cy, cx, 12) + line(cx, cy, rx, ry);
    out += `<path class="pa-l thin" d="M${cx} ${cy - 16} H${cx + 16} V${cy}"/>`;
    out += arc(cx, cy, 44, 0, a) + arc(cx, cy, 36, a, 90, 'pa-arc2');
    out += label(cx, cy, 70, a / 2, la, false) + label(cx, cy, 62, (a + 90) / 2, lb, true);
    return svg(out);
  }
  function figField(a, b) {
    return svg(`<rect x="40" y="25" width="220" height="120" rx="4" class="pa-field"/>${line(150, 25, 150, 145, 'pa-l thin')}
      <circle cx="150" cy="85" r="20" class="pa-l thin" fill="none"/>
      <text x="150" y="18" class="pa-t">${a} m</text><text x="278" y="90" class="pa-t">${b} m</text>`);
  }

  // ---------- generatory: KĄTY ----------
  const ANGLES = [
    { id: 'przylegle', title: 'Kąty przyległe',
      method: 'Kąty przyległe leżą na jednej prostej. Razem zawsze mają 180° (kąt półpełny). Szukany kąt = 180° − znany kąt.',
      gen() {
        const a = rnd5(25, 155), b = 180 - a;
        return {
          q: `Kąty α i β są przyległe. Kąt α ma ${deg(a)}. Ile stopni ma kąt β?`,
          fig: figAdjacent(a, deg(a), 'β = ?', false, true),
          answer: deg(b), wrong: uniqWrong(deg(b), [deg(a), deg(360 - a), deg(Math.abs(90 - a)), deg(b + 10), deg(b - 10)]),
          steps: ['Kąty przyległe razem tworzą kąt półpełny, czyli 180°.', `Zapisuję: α + β = 180°, czyli ${deg(a)} + β = 180°.`, `β = 180° − ${deg(a)} = ${deg(b)}`],
        };
      } },
    { id: 'wierzcholkowe', title: 'Kąty wierzchołkowe i przyległe',
      method: 'Gdy przecinają się dwie proste: kąty naprzeciwko siebie (wierzchołkowe) są RÓWNE, a kąty obok siebie (przyległe) dają razem 180°.',
      gen() {
        const a = rnd5(30, 150);
        if (Math.random() < 0.5) {
          return {
            q: `Dwie proste przecinają się. Kąt α ma ${deg(a)}. Ile stopni ma kąt γ, który leży naprzeciwko kąta α (kąt wierzchołkowy)?`,
            fig: figCross(a, [deg(a), '', 'γ = ?', ''], 2),
            answer: deg(a), wrong: uniqWrong(deg(a), [deg(180 - a), deg(360 - a), deg(90), deg(a + 10)]),
            steps: ['Kąty wierzchołkowe leżą naprzeciwko siebie, „po przekątnej”.', 'Kąty wierzchołkowe są zawsze równe.', `γ = α = ${deg(a)}`],
          };
        }
        return {
          q: `Dwie proste przecinają się. Kąt α ma ${deg(a)}. Ile stopni ma kąt β, który leży obok kąta α?`,
          fig: figCross(a, [deg(a), 'β = ?', '', ''], 1),
          answer: deg(180 - a), wrong: uniqWrong(deg(180 - a), [deg(a), deg(360 - a), deg(90 - (a % 90)), deg(180 - a + 10)]),
          steps: ['Kąty α i β leżą obok siebie na jednej prostej – to kąty przyległe.', 'Kąty przyległe razem mają 180°.', `β = 180° − ${deg(a)} = ${deg(180 - a)}`],
        };
      } },
    { id: 'trojkat', title: 'Suma kątów w trójkącie',
      method: 'Suma kątów w każdym trójkącie wynosi 180°. Dodaj znane kąty i odejmij wynik od 180°.',
      gen() {
        let a, b, c;
        do { a = rnd5(30, 100); b = rnd5(25, 95); c = 180 - a - b; } while (c < 15);
        return {
          q: `W trójkącie dwa kąty mają ${deg(a)} i ${deg(b)}. Ile stopni ma trzeci kąt?`,
          fig: figTriangle([deg(a), deg(b), '?'], 2),
          answer: deg(c), wrong: uniqWrong(deg(c), [deg(360 - a - b), deg(a + b), deg(c + 10), deg(Math.abs(a - b)), deg(c - 5)]),
          steps: ['W każdym trójkącie suma kątów to 180°.', `Dodaję znane kąty: ${deg(a)} + ${deg(b)} = ${deg(a + b)}.`, `Odejmuję od 180°: 180° − ${deg(a + b)} = ${deg(c)}`],
        };
      } },
    { id: 'rownoramienny', title: 'Trójkąt równoramienny',
      method: 'W trójkącie równoramiennym kąty przy podstawie są RÓWNE. Suma wszystkich kątów to 180°.',
      gen() {
        if (Math.random() < 0.5) {
          const top = 10 * rnd(2, 14), base = (180 - top) / 2;
          return {
            q: `Trójkąt jest równoramienny. Kąt między ramionami (na górze) ma ${deg(top)}. Ile stopni ma każdy kąt przy podstawie?`,
            fig: figTriangle(['?', '?', deg(top)], 0, { iso: true }),
            answer: deg(base), wrong: uniqWrong(deg(base), [deg(180 - top), deg(top), deg(base + 10), deg((360 - top) / 2)]),
            steps: ['Kąty przy podstawie są równe – oba są niewiadome i takie same.', `Na oba zostaje: 180° − ${deg(top)} = ${deg(180 - top)}.`, `Dzielę na dwa równe kąty: ${deg(180 - top)} : 2 = ${deg(base)}`],
          };
        }
        const base = 5 * rnd(6, 17), top = 180 - 2 * base;
        return {
          q: `Trójkąt jest równoramienny. Kąt przy podstawie ma ${deg(base)}. Ile stopni ma kąt między ramionami?`,
          fig: figTriangle([deg(base), deg(base), '?'], 2, { iso: true }),
          answer: deg(top), wrong: uniqWrong(deg(top), [deg(180 - base), deg(base), deg(top + 10), deg(90 - base)]),
          steps: ['Kąty przy podstawie są równe, więc oba mają ' + deg(base) + '.', `Razem: ${deg(base)} + ${deg(base)} = ${deg(2 * base)}.`, `Trzeci kąt: 180° − ${deg(2 * base)} = ${deg(top)}`],
        };
      } },
    { id: 'prostokatny', title: 'Trójkąt prostokątny',
      method: 'Trójkąt prostokątny ma jeden kąt prosty (90°). Dwa pozostałe kąty razem mają 90°.',
      gen() {
        const a = rnd5(15, 75), b = 90 - a;
        return {
          q: `Trójkąt jest prostokątny. Jeden z kątów ostrych ma ${deg(a)}. Ile stopni ma drugi kąt ostry?`,
          fig: figTriangle(['90°', deg(a), '?'], 2, { right: true }),
          answer: deg(b), wrong: uniqWrong(deg(b), [deg(180 - a), deg(a), deg(b + 10), deg(90 + a)]),
          steps: ['Kąt prosty ma 90°. Suma kątów w trójkącie to 180°.', `Na dwa kąty ostre zostaje 180° − 90° = 90°.`, `Drugi kąt: 90° − ${deg(a)} = ${deg(b)}`],
        };
      } },
    { id: 'czworokat', title: 'Suma kątów w czworokącie',
      method: 'Suma kątów w każdym czworokącie wynosi 360°. Dodaj trzy znane kąty i odejmij wynik od 360°.',
      gen() {
        let a, b, c, d;
        do { a = rnd5(60, 130); b = rnd5(60, 130); c = rnd5(60, 130); d = 360 - a - b - c; } while (d < 45 || d > 170);
        return {
          q: `Czworokąt ma trzy kąty: ${deg(a)}, ${deg(b)} i ${deg(c)}. Ile stopni ma czwarty kąt?`,
          fig: figQuad([deg(a), deg(b), deg(c), '?'], 3),
          answer: deg(d), wrong: uniqWrong(deg(d), [deg(Math.max(5, 180 - ((a + b + c) % 180))), deg(d + 10), deg(d - 10), deg(a + b + c - 180)]),
          steps: ['W każdym czworokącie suma kątów to 360°.', `Dodaję znane kąty: ${a} + ${b} + ${c} = ${deg(a + b + c)}.`, `Odejmuję od 360°: 360° − ${deg(a + b + c)} = ${deg(d)}`],
        };
      } },
    { id: 'rownoleglobok', title: 'Kąty w równoległoboku',
      method: 'W równoległoboku kąty naprzeciwko siebie są równe, a dwa kąty leżące przy tym samym boku dają razem 180°.',
      gen() {
        const a = rnd5(40, 80);
        return {
          q: `W równoległoboku kąt ostry ma ${deg(a)}. Ile stopni ma kąt rozwarty tego równoległoboku?`,
          fig: figParallelogram(deg(a), '?'),
          answer: deg(180 - a), wrong: uniqWrong(deg(180 - a), [deg(360 - a), deg(a), deg(90 + a), deg(180 - a + 10)]),
          steps: ['Kąt ostry i kąt rozwarty leżą przy tym samym boku.', 'Takie dwa kąty w równoległoboku dają razem 180°.', `Kąt rozwarty: 180° − ${deg(a)} = ${deg(180 - a)}`],
        };
      } },
    { id: 'prosty', title: 'Kąt prosty podzielony na dwa',
      method: 'Kąt prosty ma 90°. Jeśli ramię dzieli go na dwie części, to części razem mają 90°.',
      gen() {
        const a = rnd5(15, 75);
        return {
          q: `Kąt prosty podzielono jednym ramieniem na dwa kąty. Jeden ma ${deg(a)}. Ile stopni ma drugi?`,
          fig: figRightSplit(a, deg(a), '?'),
          answer: deg(90 - a), wrong: uniqWrong(deg(90 - a), [deg(180 - a), deg(a), deg(90 - a + 10), deg(360 - a)]),
          steps: ['Cały kąt prosty ma 90°.', 'Dwie części razem dają 90°.', `Drugi kąt: 90° − ${deg(a)} = ${deg(90 - a)}`],
        };
      } },
    { id: 'zegar', title: 'Kąt między wskazówkami zegara',
      method: 'Tarcza zegara to 360° podzielone na 12 godzin, więc jedna godzina na tarczy to 30°. Policz godziny między wskazówkami i pomnóż przez 30°.',
      gen() {
        const h = pick([1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
        const k = Math.min(h, 12 - h), ans = 30 * k;
        return {
          q: `Jest godzina ${h}:00. Jaki kąt (mniejszy) tworzą wskazówki zegara?`,
          fig: figClock(h),
          answer: deg(ans), wrong: uniqWrong(deg(ans), [deg(h * 10), deg(h * 30 === ans ? 360 - ans : h * 30), deg(ans + 30), deg(ans - 15), deg(h * 15)]),
          steps: ['Pełna tarcza to 360°, a godzin jest 12. 360° : 12 = 30° na jedną godzinę.', `O ${h}:00 duża wskazówka jest na 12, a mała na ${h}. Między nimi ${k === 1 ? 'jest 1 godzina' : k < 5 ? `są ${k} godziny` : `jest ${k} godzin`} na tarczy.`, `${k} · 30° = ${deg(ans)}`],
        };
      } },
  ];

  // ---------- generatory: ZADANIA Z TREŚCIĄ ----------
  const NAMES = ['Ola', 'Kuba', 'Zosia', 'Bartek', 'Maja', 'Antek', 'Lena', 'Filip'];
  const isGirl = (n) => /a$/.test(n) && n !== 'Kuba';
  const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
  const WORD = [
    { id: 'reszta', title: 'Zakupy i reszta',
      method: '1) Policz, ile kosztuje kilka takich samych rzeczy (mnożenie). 2) Dodaj resztę zakupów. 3) Odejmij wszystko od kwoty, którą dał sprzedawcy.',
      gen() {
        const who = pick(NAMES);
        const [one, few, many] = pick([['zeszyt', 'zeszyty', 'zeszytów'], ['batonik', 'batoniki', 'batoników'], ['naklejkę', 'naklejki', 'naklejek'], ['sok', 'soki', 'soków']]);
        const n = rnd(3, 6), p = 50 * rnd(3, 9); // grosze
        const [other, op] = pick([['piórnik', 50 * rnd(20, 40)], ['długopis', 50 * rnd(4, 10)], ['getry', 50 * rnd(30, 50)]]);
        const sum = n * p + op;
        const paid = sum < 5000 ? 5000 : 10000, rest = paid - sum;
        const things = plural(n, one, few, many), g = isGirl(who);
        return {
          q: `${who} ${g ? 'kupiła' : 'kupił'} ${n} ${things} po ${zl(p)} za sztukę i ${other} za ${zl(op)}. ${g ? 'Zapłaciła' : 'Zapłacił'} banknotem ${zl(paid)}. Ile reszty dostanie?`,
          answer: zl(rest), wrong: uniqWrong(zl(rest), [zl(paid - n * p), zl(paid - p - op), zl(rest + 100), zl(Math.abs(rest - 50)), zl(sum)]),
          steps: [`Najpierw ${few}: ${n} · ${zl(p)} = ${zl(n * p)}.`, `Dodaję ${other}: ${zl(n * p)} + ${zl(op)} = ${zl(sum)} – tyle kosztuje wszystko.`, `Reszta: ${zl(paid)} − ${zl(sum)} = ${zl(rest)}`],
        };
      } },
    { id: 'ulamek', title: 'Ułamek z liczby',
      method: '1) Podziel całość przez mianownik (to jedna część). 2) Pomnóż przez licznik. 3) Przeczytaj jeszcze raz pytanie – czasem pytają o resztę!',
      gen() {
        const d = pick([3, 4, 5, 6, 7]), k = rnd(1, d - 1), part = rnd(3, 6), N = d * part;
        const [whole, a, qA, qRest] = pick([
          [`W drużynie jest ${N} zawodników.`, 'gra w ataku', 'Ilu zawodników gra w ataku?', 'Ilu zawodników nie gra w ataku?'],
          [`W klasie jest ${N} uczniów.`, 'to dziewczynki', 'Ile jest dziewczynek?', 'Ilu jest chłopców?'],
          [`Na meczu było ${N} kibiców.`, 'miało szaliki', 'Ilu kibiców miało szaliki?', 'Ilu kibiców nie miało szalików?'],
        ]);
        const got = k * part, other = N - got;
        const askRest = Math.random() < 0.5;
        const ans = askRest ? other : got;
        return {
          q: `${whole} ${k}/${d} z nich ${a}. ${askRest ? qRest : qA}`,
          answer: String(ans), wrong: uniqWrong(ans, [askRest ? got : other, part, N - part, ans + part, Math.max(1, ans - 1)]),
          steps: [`Całość to ${N}. Dzielę na ${d} równych części: ${N} : ${d} = ${part}.`, `${k}/${d} to ${k} takie części: ${k} · ${part} = ${got}.`,
            askRest ? `Pytają o pozostałych: ${N} − ${got} = ${other}` : `Odpowiedź: ${got}`],
        };
      } },
    { id: 'procent', title: 'Obniżka ceny o procent',
      method: '1) Policz 1% ceny (podziel przez 100). 2) Pomnóż przez liczbę procent – to obniżka. 3) Odejmij obniżkę od starej ceny.',
      gen() {
        const P = 20 * rnd(4, 20), p = pick([10, 20, 25, 50, 15, 30]);
        const off = (P * p) / 100, now = P - off;
        const [item, was, is] = pick([['Korki', 'kosztowały', 'kosztują'], ['Piłka', 'kosztowała', 'kosztuje'], ['Bluza', 'kosztowała', 'kosztuje'], ['Plecak', 'kosztował', 'kosztuje'], ['Rękawice bramkarskie', 'kosztowały', 'kosztują']]);
        return {
          q: `${item} ${was} ${P} zł. Cenę obniżono o ${p}%. Ile ${is} teraz?`,
          answer: `${num(now)} zł`, wrong: uniqWrong(`${num(now)} zł`, [`${num(off)} zł`, `${P - p} zł`, `${num(P + off)} zł`, `${num(now - 5)} zł`]),
          steps: [`1% ceny: ${P} : 100 = ${num(P / 100)} zł.`, `${p}% ceny: ${p} · ${num(P / 100)} = ${num(off)} zł – o tyle taniej.`, `Nowa cena: ${P} − ${num(off)} = ${num(now)} zł`],
        };
      } },
    { id: 'droga', title: 'Droga, prędkość i czas',
      method: 'Droga = prędkość · czas. Jeśli prędkość jest w km/h, a czas w godzinach, wynik wychodzi w kilometrach.',
      gen() {
        const [who, v] = pick([['Rowerzysta', pick([12, 14, 16, 18, 20])], ['Autokar z drużyną', pick([60, 70, 80, 90])], ['Biegacz', pick([8, 10, 12])]]);
        const t = pick([1.5, 2, 2.5, 3]);
        const s = v * t;
        const tTxt = t === 1.5 ? '1,5 godziny (półtorej)' : t === 2.5 ? '2,5 godziny' : `${t} godziny`;
        return {
          q: `${who} jedzie ze stałą prędkością ${v} km/h przez ${tTxt}. Ile kilometrów pokona?`.replace('Biegacz jedzie', 'Biegacz biegnie'),
          answer: `${num(s)} km`, wrong: uniqWrong(`${num(s)} km`, [`${num(v + t)} km`, `${num(v / t)} km`, `${num(s + v / 2)} km`, `${num(v * Math.floor(t))} km`]),
          steps: ['Wzór: droga = prędkość · czas.', `${v} km/h oznacza ${v} km w każdej godzinie.`, t % 1
            ? `${v} · ${num(t)} = ${v} · ${Math.floor(t)} + połowa z ${v} = ${v * Math.floor(t)} + ${v / 2} = ${num(s)} km`
            : `${v} · ${t} = ${s} km`],
        };
      } },
    { id: 'czas', title: 'Obliczanie godziny',
      method: '1) Dodaj osobno godziny i minuty. 2) Jeśli minut jest 60 lub więcej, zamień 60 minut na 1 godzinę.',
      gen() {
        const start = 15 * 60 + 5 * rnd(6, 22), dh = rnd(1, 2), dm = 5 * rnd(3, 11);
        const end = start + dh * 60 + dm;
        const what = pick(['Trening', 'Mecz z dogrywką', 'Wycieczka', 'Film w kinie']);
        const sh = Math.floor(start / 60), sm = start % 60;
        const rawM = sm + dm;
        return {
          q: `${what} zaczął się o ${hhmm(start)} i trwał ${dh} h ${dm} min. O której godzinie się skończył?`,
          answer: hhmm(end), wrong: uniqWrong(hhmm(end), [hhmm(end - 60), hhmm(end + 40), hhmm(sh * 60 + dh * 60 + (rawM % 100)), hhmm(end + 60), hhmm(end - 10)]),
          steps: [`Dodaję godziny: ${sh} + ${dh} = ${sh + dh}.`, `Dodaję minuty: ${sm} + ${dm} = ${rawM} min.`,
            rawM >= 60 ? `${rawM} min to 1 h i ${rawM - 60} min, więc godzina rośnie o 1: koniec o ${hhmm(end)}` : `Minut jest mniej niż 60, więc koniec o ${hhmm(end)}`],
        };
      } },
    { id: 'autobusy', title: 'Dzielenie z resztą (zaokrąglanie w górę)',
      method: 'Podziel. Jeśli zostaje reszta, zastanów się: czy ta reszta też „potrzebuje miejsca”? Wtedy trzeba dodać jeszcze 1.',
      gen() {
        let S, people;
        do { S = pick([40, 45, 50, 30]); people = rnd(95, 240); } while (people % S === 0);
        const q0 = Math.floor(people / S), r = people % S;
        const [ctx, unit] = pick([[`Na turniej jedzie ${people} zawodników. Autobus ma ${S} miejsc.`, 'Ile autobusów trzeba zamówić?'],
          [`Trener ma ${people} piłek do schowania. Do jednej siatki mieści się ${S} piłek.`, 'Ile siatek potrzeba?']]);
        return {
          q: `${ctx} ${unit}`, answer: String(q0 + 1), wrong: uniqWrong(q0 + 1, [q0, q0 + 2, q0 - 1, r]),
          steps: [`Dzielę: ${people} : ${S} = ${q0} reszty ${r}.`, `Zapełnimy ${q0}, ale zostaje jeszcze ${r} – to też trzeba gdzieś zmieścić!`, `Potrzeba ${q0} + 1 = ${q0 + 1}`],
        };
      } },
    { id: 'razy', title: 'Ile razy więcej – podział na części',
      method: 'Narysuj „części”: ten, kto ma mniej, ma 1 część; ten, kto ma k razy więcej, ma k części. Podziel całość przez liczbę wszystkich części.',
      gen() {
        const k = rnd(2, 5), x = rnd(6, 25), T = x * (k + 1);
        const [a, b] = [pick(NAMES), pick(['Michał', 'Tomek', 'Staś'])];
        const askBig = Math.random() < 0.6;
        const ans = askBig ? k * x : x;
        return {
          q: `${b} ma ${k} razy więcej naklejek z piłkarzami niż ${a}. Razem mają ${T} naklejek. Ile naklejek ma ${askBig ? b : a}?`,
          answer: String(ans), wrong: uniqWrong(ans, [askBig ? x : k * x, Math.round(T / k), T - k, ans + k, Math.round(T / 2)]),
          steps: [`${a} ma 1 część, ${b} ma ${k} części. Razem ${k + 1} części.`, `Jedna część: ${T} : ${k + 1} = ${x}.`, askBig ? `${b}: ${k} · ${x} = ${k * x}` : `${a} ma 1 część, czyli ${x}`],
        };
      } },
    { id: 'o_ile', title: 'O ile więcej – dwie liczby',
      method: '1) Od sumy odejmij różnicę – zostają dwie równe części. 2) Podziel przez 2: to mniejsza liczba. 3) Dodaj różnicę: to większa.',
      gen() {
        const small = rnd(8, 30), d = rnd(3, 14), T = 2 * small + d;
        const ask = Math.random() < 0.5 ? 'big' : 'small';
        const ans = ask === 'big' ? small + d : small;
        return {
          q: `Dwie drużyny zdobyły razem ${T} punktów w lidze. Pierwsza ma o ${d} punktów więcej niż druga. Ile punktów ma ${ask === 'big' ? 'pierwsza' : 'druga'} drużyna?`,
          answer: String(ans), wrong: uniqWrong(ans, [ask === 'big' ? small : small + d, Math.round(T / 2), T - d, ans + d]),
          steps: [`Odejmuję różnicę: ${T} − ${d} = ${T - d}. Teraz obie drużyny miałyby po równo.`, `Dzielę na 2: ${T - d} : 2 = ${small} – tyle ma druga drużyna.`, ask === 'big' ? `Pierwsza: ${small} + ${d} = ${small + d}` : `Odpowiedź: druga ma ${small}`],
        };
      } },
    { id: 'srednia', title: 'Średnia arytmetyczna',
      method: 'Średnia: dodaj wszystkie liczby i podziel przez to, ile ich jest.',
      gen() {
        const n = pick([3, 4, 5]);
        let vals;
        do { vals = Array.from({ length: n }, () => rnd(0, 6)); } while (vals.reduce((a, b) => a + b, 0) % n !== 0 || vals.reduce((a, b) => a + b, 0) === 0);
        const sum = vals.reduce((a, b) => a + b, 0), avg = sum / n;
        return {
          q: `W ${n} meczach drużyna strzeliła kolejno: ${vals.join(', ')} goli. Ile goli średnio strzelała w meczu?`,
          answer: String(avg), wrong: uniqWrong(avg, [sum, avg + 1, Math.max(...vals), avg - 1, Math.round(sum / (n + 1))]),
          steps: [`Dodaję wszystkie gole: ${vals.join(' + ')} = ${sum}.`, `Meczów było ${n}.`, `Średnia: ${sum} : ${n} = ${avg}`],
        };
      } },
    { id: 'boisko', title: 'Pole i obwód prostokąta w zadaniu',
      method: 'Obwód (np. siatka, płot, linia dookoła) = suma wszystkich boków: 2·a + 2·b. Pole (np. trawa, farba na powierzchnię) = a · b.',
      gen() {
        const a = 5 * rnd(8, 14), b = 5 * rnd(4, 8);
        const per = Math.random() < 0.5;
        const ans = per ? `${2 * a + 2 * b} m` : `${a * b} m²`;
        return {
          q: per ? `Boisko ma wymiary ${a} m na ${b} m. Ile metrów siatki potrzeba, żeby ogrodzić je dookoła?` : `Boisko ma wymiary ${a} m na ${b} m. Ile metrów kwadratowych trawy trzeba posiać na całym boisku?`,
          fig: figField(a, b),
          answer: ans, wrong: per ? uniqWrong(ans, [`${a + b} m`, `${a * b} m`, `${2 * a + b} m`, `${2 * a + 2 * b + 10} m`]) : uniqWrong(ans, [`${2 * a + 2 * b} m²`, `${a + b} m²`, `${a * b + 100} m²`, `${(a * b) / 2} m²`]),
          steps: per
            ? ['Ogrodzenie idzie dookoła – to obwód.', `Obwód prostokąta: ${a} + ${b} + ${a} + ${b}.`, `2 · ${a} + 2 · ${b} = ${2 * a} + ${2 * b} = ${2 * a + 2 * b} m`]
            : ['Trawa pokrywa całą powierzchnię – to pole.', 'Pole prostokąta = długość · szerokość.', `${a} · ${b} = ${a * b} m²`],
        };
      } },
    { id: 'oszczedzanie', title: 'Oszczędzanie – ile tygodni?',
      method: '1) Policz, ile jeszcze brakuje (cena − to, co już masz). 2) Podziel przez kwotę odkładaną co tydzień. 3) Jeśli jest reszta – potrzebny jeszcze 1 tydzień.',
      gen() {
        const s = pick([10, 15, 20, 25]);
        const have = 5 * rnd(4, 16);
        let C;
        do { C = 10 * rnd(15, 35); } while (C <= have + s);
        const need = C - have, w = Math.ceil(need / s);
        const item = pick(['nowe korki', 'piłkę meczową', 'koszulkę ulubionego klubu', 'rękawice bramkarskie']);
        return {
          q: `${pick(NAMES)} chce kupić ${item} za ${C} zł. Ma już ${have} zł i co tydzień odkłada ${s} zł. Po ilu tygodniach będzie mieć wystarczająco pieniędzy?`,
          answer: String(w), wrong: uniqWrong(w, [Math.floor(C / s), Math.floor(need / s) === w ? w + 1 : Math.floor(need / s), w + 2, w - 1, Math.ceil(C / s)]),
          steps: [`Brakuje: ${C} − ${have} = ${need} zł.`, `${need} : ${s} = ${Math.floor(need / s)}${need % s ? ` reszty ${need % s}` : ''}.`,
            need % s ? `Po ${Math.floor(need / s)} tygodniach wciąż brakuje ${need % s} zł, więc potrzeba ${w} tygodni` : `Dokładnie ${w} tygodni`],
        };
      } },
  ];

  KS.PRACTICE = { angles: ANGLES, word: WORD };

  function make(topic, kind) {
    const t = topic.gen();
    const opts = KS.shuffle([t.answer, ...t.wrong].map(String));
    return Object.assign(t, { kind, topicId: topic.id, title: topic.title, method: topic.method, options: opts, correct: opts.indexOf(String(t.answer)) });
  }

  // Jedno zadanie = przykład z wyjaśnieniem + inne zadanie tego samego typu do zrobienia samemu
  KS.makePracticeTask = function (kind, topic) {
    const list = kind === 'angles' ? ANGLES : WORD;
    const tp = topic || pick(list);
    const example = make(tp, kind);
    let task, guard = 0;
    do { task = make(tp, kind); } while ((task.q === example.q || task.answer === example.answer) && guard++ < 20);
    return { kind, topicId: tp.id, title: tp.title, method: tp.method, example, task };
  };

  // Zestaw dnia: na zmianę kąty i zadania z treścią, bez powtórek tematów
  KS.buildPracticeSet = function (n, usedToday = []) {
    const out = [];
    const used = new Set(usedToday);
    for (let i = 0; i < n; i++) {
      const kind = (usedToday.length + i) % 2 ? 'word' : 'angles';
      const list = (kind === 'angles' ? ANGLES : WORD).filter((t) => !used.has(t.id));
      const tp = pick(list.length ? list : kind === 'angles' ? ANGLES : WORD);
      used.add(tp.id);
      out.push(KS.makePracticeTask(kind, tp));
    }
    return out;
  };

  // Pytanie do zwykłego quizu z matematyki (kąty / zadanie z treścią)
  KS.practiceQuestion = function () {
    const tp = pick(Math.random() < 0.5 ? ANGLES : WORD);
    const t = make(tp, '');
    return { subject: 'math', q: t.q, fig: t.fig, options: t.options, correct: t.correct, explain: t.steps.join(' ') };
  };
})();
