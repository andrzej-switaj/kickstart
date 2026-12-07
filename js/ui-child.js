/* KickStart – ekrany syna */
(function () {
  const KS = (window.KS = window.KS || {});
  const U = KS.util;
  const esc = U.esc;
  KS.views = KS.views || {};
  KS.act = KS.act || {};

  const TIPS = [
    'Pij wodę przed i po treningu – mięśnie pracują lepiej, gdy są nawodnione 💧',
    'Ćwicz obiema nogami! Najlepsi piłkarze grają prawą i lewą tak samo dobrze.',
    'Sen to też trening – w nocy mięśnie rosną i się regenerują 😴',
    'Lewandowski zaczynał każdy dzień od rozciągania. Gibkość chroni przed kontuzjami.',
    'Przy przysiadach pięty zostają na podłodze, a kolana idą w stronę palców.',
    'Szybkie stopy = szybszy drybling. Pracuj na palcach!',
    'Śniadanie to paliwo na cały dzień w szkole i na boisku 🥣',
    'Rób ćwiczenia dokładnie, nie byle jak. Jakość jest ważniejsza niż szybkość.',
    'Żonglerka uczy czucia piłki. Codziennie choć 2 minuty!',
    'Zmęczony? Zrób chociaż poranny rozruch – seria dni się nie przerwie 🔥',
    'Silny brzuch (core) daje lepszą równowagę i mocniejszy strzał.',
    'Po wysiłku spokojny oddech: wdech nosem, długi wydech ustami.',
  ];

  // ---------- wspólne elementy ----------
  KS.ui = {
    childShell(content, tab) {
      const s = KS.store.s;
      const tabs = [
        ['home', '🏠', 'Dziś'],
        ['quizzes', '🧠', 'Quizy'],
        ['rewards', '🎁', 'Nagrody'],
        ['progress', '📈', 'Postępy'],
      ];
      return `
        <main class="page">${content}
          ${s.syncError ? `<p class="sync-err">⚠️ ${esc(s.syncError)}</p>` : ''}
        </main>
        <nav class="tabbar">${tabs
          .map(([v, i, l]) => `<button class="${tab === v ? 'on' : ''}" onclick="KS.app.go('${v}')"><span>${i}</span>${l}</button>`)
          .join('')}</nav>`;
    },
    avatar() {
      return (KS.store.s.prefs && KS.store.s.prefs.avatar) || '😎';
    },
    playerCard(st, onclick) {
      const cfg = KS.store.config;
      const c = KS.game.card(st);
      const L = st.level;
      return `<button class="pcard ${c.tier}" ${onclick ? `onclick="${onclick}"` : ''}>
        <div class="pc-top">
          <div class="pc-ovr"><b>${c.ovr}</b><span>OGÓLNA</span></div>
          <div class="pc-face">${KS.ui.avatar()}</div>
          <div class="pc-name"><b>${esc(cfg.childName)}</b><small>${L.emoji} ${esc(L.name)} · poz. ${L.n}</small></div>
        </div>
        <div class="pc-stats">${c.attrs.map((a) => `<div><b>${a.v}</b><span>${a.k}</span></div>`).join('')}</div>
        <div class="pc-lvl"><span>${st.earned} pkt</span><div class="bar"><i style="width:${Math.round(L.progress * 100)}%"></i></div>
          <span>${L.next ? `${L.next}` : 'MAX'}</span></div>
      </button>`;
    },
    tileClass(id) {
      return ['morning', 'evening', 'weekend'].includes(id) ? id : 'evening';
    },
    sessionFig(ss) {
      const first = ss.steps.find((s) => s.ex && KS.figure.has(s.ex) && KS.EXERCISES[s.ex].cat !== 'rozgrzewka');
      const pick = { morning: 'jumping_jacks', evening: 'juggling', weekend: 'skaters' }[ss.id];
      return KS.figure.svg(pick || (first ? first.ex : 'squats'));
    },
  };

  // ---------- EKRAN GŁÓWNY ----------
  KS.views.home = function () {
    const cfg = KS.store.config;
    const st = KS.game.stats();
    const today = U.dayKey();
    const doneToday = (st.byDay[today] && st.byDay[today].sessions) || [];
    const todayIds = KS.game.todaySessions();
    const others = Object.keys(cfg.sessions).filter((id) => !todayIds.includes(id));
    const allDone = todayIds.length && todayIds.every((id) => doneToday.includes(id));
    const hour = new Date().getHours();
    const hello = hour < 12 ? 'Dzień dobry' : hour < 18 ? 'Cześć' : 'Dobry wieczór';
    const sleepNow = KS.sleep.status();
    const tip = TIPS[Math.floor(Date.now() / 86400000) % TIPS.length];
    const kicker = { morning: 'Przed szkołą', evening: 'Po szkole', weekend: 'Weekend' };
    const tile = (id, small) => {
      const ss = cfg.sessions[id];
      const done = doneToday.includes(id);
      const nEx = ss.steps.filter((s) => s.ex).length;
      return `<button class="tile ${KS.ui.tileClass(id)} ${done ? 'done' : ''} ${small ? 'small' : ''}" onclick="KS.player.open('${id}')">
        ${KS.ui.sessionFig(ss)}
        <div class="t-kicker">${done ? '✅ Zaliczone' : `${ss.emoji} ${kicker[id] || 'Trening'}`}</div>
        <div class="t-title">${esc(ss.name)}</div>
        <div class="t-meta"><span>⏱ ${KS.sessionMinutes(ss)} min</span><span>💪 ${nEx}</span><span>⭐ +${ss.bonus}</span></div>
        <div class="t-go">${done ? 'Jeszcze raz ↻' : 'Graj ▶'}</div>
      </button>`;
    };
    // najbliższa nagroda
    const next = cfg.rewards.filter((r) => r.cost > st.balance).sort((a, b) => a.cost - b.cost)[0]
      || cfg.rewards.slice().sort((a, b) => b.cost - a.cost)[0];
    const content = `
      <header class="topbar">
        <div class="avatar">${KS.ui.avatar()}</div>
        <div class="who"><small>${hello} 👋</small><b>${esc(cfg.childName)}</b></div>
        <span class="pill fire">🔥 ${st.streak}</span>
        <span class="pill gold">⭐ ${st.balance}</span>
        <button class="icon-btn" onclick="KS.app.askParent()" aria-label="Tryb rodzica">🔒</button>
      </header>
      ${['open', 'late'].includes(sleepNow.state) ? KS.ui.sleepCard(sleepNow) : ''}
      <div class="quote"><div class="q-head"><span>💬 Hasło dnia</span><button class="q-say" onclick="KS.sound.unlock(); KS.sound.say(KS.quoteOfDay(new Date(), KS.store.config.customQuotes))" aria-label="Przeczytaj">🔊</button></div>
        <p>„${esc(KS.quoteOfDay(new Date(), cfg.customQuotes))}”</p></div>
      ${KS.ui.playerCard(st, "KS.app.go('progress')")}
      <div class="sec-head"><h2>${U.isWeekend() ? 'Weekend 🏆' : 'Dzisiaj'}</h2>
        <div class="day-dots">${todayIds.map((id) => `<i class="${doneToday.includes(id) ? 'on' : ''}"></i>`).join('')}</div></div>
      ${allDone ? '<div class="card perfect">✨ Idealny dzień! Wszystko zaliczone ✨</div>' : ''}
      ${todayIds.map((id) => tile(id)).join('')}
      ${KS.ui.practiceTile(st)}
      <button class="tile quiz row" onclick="KS.app.go('quizzes')"><span class="t-ico">🧠</span>
        <span class="t-body"><span class="t-kicker">Dodatkowe punkty</span><div class="t-title">Szybki quiz</div></span><span class="t-arrow">▶</span></button>
      ${next ? `<button class="tile reward row" onclick="KS.app.go('rewards')"><span class="t-ico">${next.emoji}</span>
        <span class="t-body"><span class="t-kicker">Cel: ${Math.min(st.balance, next.cost)} / ${next.cost} pkt</span><div class="t-title" style="font-size:16px">${esc(next.name)}</div>
        <div class="bar thin" style="background:rgba(0,0,0,.25)"><i style="width:${Math.min(100, Math.round((st.balance / next.cost) * 100))}%;background:#fff"></i></div></span></button>` : ''}
      ${['open', 'late'].includes(sleepNow.state) ? '' : KS.ui.sleepCard(sleepNow)}
      ${KS.push.cardHtml('child')}
      <div class="card tip"><span class="tip-ico">🧑‍🏫</span><div><b>Rada trenera</b><p>${esc(tip)}</p></div></div>
      ${others.length ? `<h3>Inne treningi</h3>${others.map((id) => tile(id, true)).join('')}` : ''}
    `;
    return KS.ui.childShell(content, 'home');
  };

  // ---------- PORA SNU ----------
  KS.ui.sleepCard = function (s) {
    if (!s || s.state === 'off') return '';
    const st = KS.game.stats();
    const win = `${s.win.from}–${s.win.to}`;
    const streak = st.sleepStreak ? `<span>🌙 seria ${st.sleepStreak}</span>` : '';
    const nextBonus = 7 - (st.sleepStreak % 7);
    const bonusTxt = KS.sleep.cfg().streakBonus ? `<span>🎁 +${KS.sleep.cfg().streakBonus} za 7 nocy (jeszcze ${nextBonus})</span>` : '';
    if (s.state === 'done') {
      const e = s.entry;
      return `<div class="sleep done"><div class="sl-ico">${e.onTime ? '😴' : '🥱'}</div><div class="sl-body">
        <div class="sl-kicker">Pora snu ${win}</div>
        <b>${e.onTime ? `Dobranoc! Spać o ${e.time} · +${e.points} pkt` : `Spać o ${e.time} – po czasie`}</b>
        <div class="sl-meta">${streak}</div></div></div>`;
    }
    if (s.state === 'open') {
      return `<div class="sleep open"><div class="sl-stars"></div>
        <div class="sl-kicker">🌙 Pora snu · ${win}</div>
        <div class="sl-title">Czas do łóżka!</div>
        <p>Zostało ${s.minutesLeft} min, żeby zgarnąć punkty.</p>
        <button class="btn huge sl-btn" onclick="KS.act.goSleep()">😴 Idę spać · +${s.points} pkt</button>
        <div class="sl-meta">${streak}${bonusTxt}</div></div>`;
    }
    if (s.state === 'late') {
      return `<div class="sleep late"><div class="sl-kicker">🌙 Pora snu minęła o ${s.win.to}</div>
        <div class="sl-title">Już bardzo późno!</div>
        <p>Dziś bez punktów, ale sen jest najważniejszy. Jutro się uda! 💪</p>
        <button class="btn big" onclick="KS.act.goSleep()">😴 Idę spać</button></div>`;
    }
    const early = s.state === 'early' ? `Okno otwiera się o ${minus(s.win.from, KS.sleep.cfg().early)}` : 'Wieczorem kliknij „Idę spać”';
    return `<div class="sleep info"><div class="sl-ico">🌙</div><div class="sl-body">
      <div class="sl-kicker">Pora snu dziś</div><b>${win} · +${s.points} pkt</b>
      <div class="muted small">${early}</div><div class="sl-meta">${streak}${bonusTxt}</div></div></div>`;
  };
  function minus(hhmm, min) {
    const [h, m] = hhmm.split(':').map(Number);
    const t = (h * 60 + m - min + 1440) % 1440;
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  }

  KS.act.goSleep = function () {
    const s = KS.sleep.status();
    const msg = s.state === 'open'
      ? `<h2>😴 Idziesz spać?</h2><p class="muted">Po kliknięciu odłóż telefon i nie używaj go już dziś. Umowa? 🤝</p>`
      : `<h2>🥱 Idziesz spać?</h2><p class="muted">Pora snu minęła, więc dziś bez punktów. Rodzic zobaczy godzinę.</p>`;
    KS.app.modal(`${msg}<div class="form-row" style="margin-top:14px"><button class="btn ghost" onclick="KS.app.closeModal()">Jeszcze nie</button>
      <button class="btn primary" onclick="KS.act.confirmSleep()">Tak, dobranoc</button></div>`);
  };
  KS.act.confirmSleep = function () {
    KS.app.closeModal();
    const before = KS.game.stats();
    const r = KS.sleep.log();
    if (!r) return KS.app.render();
    KS.app.go('goodnight', { r, before });
  };

  KS.views.goodnight = function (p) {
    const cfg = KS.store.config;
    const st = KS.game.stats();
    const r = p.r || {};
    const newBadges = p.before ? KS.BADGES.filter((b) => st.badges.includes(b.id) && !p.before.badges.includes(b.id)) : [];
    if (r.onTime) setTimeout(() => KS.sound.say(`Dobranoc, ${cfg.childName}! Śpij dobrze.`), 300);
    return `<main class="page focus center night">
      <div class="night-sky">${'<i></i>'.repeat(24)}</div>
      <div class="moon">🌙</div>
      <h1>Dobranoc, ${esc(cfg.childName)}!</h1>
      ${r.onTime ? `<div class="sum-pts">+${r.points} <small>pkt</small></div>
        ${r.bonus ? `<div class="card levelup">🎁 Bonus za ${r.streak} nocy z rzędu: +${r.bonus}!</div>` : ''}
        <p class="muted">Seria nocy o czasie: <b style="color:var(--text)">🌙 ${st.sleepStreak}</b></p>`
        : '<p class="muted">Dziś po czasie – jutro spróbuj zdążyć w oknie snu, a dostaniesz punkty.</p>'}
      ${newBadges.length ? `<div class="badges" style="margin:14px 0">${newBadges.map((b) => `<div class="badge on pop"><span>${b.emoji}</span><b>${esc(b.name)}</b></div>`).join('')}</div>` : ''}
      <div class="card night-tip">📵 Odłóż telefon poza łóżko.<br>Sen to najlepszy trening – w nocy mięśnie rosną, a mózg zapamiętuje to, czego się nauczyłeś.</div>
      <button class="btn big" onclick="KS.app.go('home')">Zamknij</button>
    </main>`;
  };

  // ---------- QUIZY ----------
  KS.views.quizzes = function () {
    const cfg = KS.store.config;
    const st = KS.game.stats();
    const subs = KS.quizSubjects(cfg);
    const cap = cfg.settings.freeQuizDailyCap;
    const left = Math.max(0, cap - st.freeQuizToday);
    const content = `
      <h1>Quizy</h1>
      ${KS.ui.practiceTile(st)}
      <p class="muted">10 pytań · ${KS.POINTS.quizCorrect} pkt za dobrą odpowiedź · dziś możesz zdobyć jeszcze <b>${left}</b> pkt</p>
      <div class="grid2">
        ${subs.map((k) => {
          const S = KS.SUBJECTS[k];
          const q = st.quiz[k];
          const pct = q && q.t ? Math.round((q.c / q.t) * 100) : null;
          return `<button class="subj" style="--c:${S.color}" onclick="KS.quiz.startFree('${k}')">
            ${pct == null ? '' : `<span class="ring-mini">${pct}%</span>`}<span class="subj-emoji">${S.emoji}</span><b>${esc(S.name)}</b>
            <span class="small">${pct == null ? 'Zagraj pierwszy raz!' : `${q.c} dobrych odpowiedzi`}</span></button>`;
        }).join('')}
        <button class="subj" style="--c:#a855f7" onclick="KS.quiz.startFree('mix')">
          <span class="subj-emoji">🎲</span><b>Wszystko po trochu</b><span class="small">Mieszanka przedmiotów</span></button>
      </div>`;
    return KS.ui.childShell(content, 'quizzes');
  };

  KS.quiz = {
    st: null,
    start(questions, onDone, title) {
      this.st = { qs: questions, i: 0, picked: null, results: {}, onDone, title };
    },
    startFree(subject) {
      const cfg = KS.store.config;
      const subs = subject === 'mix' ? KS.quizSubjects(cfg) : [subject];
      const qs = KS.buildQuiz(subs, 10, cfg);
      KS.sound.unlock();
      this.start(qs, (res) => {
        const st = KS.game.stats();
        const left = Math.max(0, cfg.settings.freeQuizDailyCap - st.freeQuizToday);
        const correct = Object.values(res).reduce((a, x) => a + x.c, 0);
        const total = Object.values(res).reduce((a, x) => a + x.t, 0);
        const points = Math.min(left, correct * KS.POINTS.quizCorrect);
        const before = KS.game.stats();
        KS.store.addEvent('quiz_done', { date: U.dayKey(), subject, quiz: res, correct, total, points });
        KS.app.go('summary', { kind: 'quiz', correct, total, points, capped: points < correct * KS.POINTS.quizCorrect, before });
      }, subject === 'mix' ? 'Mieszanka' : KS.SUBJECTS[subject].name);
      KS.app.go('quiz');
    },
    view() {
      const q = this.st;
      const cur = q.qs[q.i];
      const S = KS.SUBJECTS[cur.subject];
      const answered = q.picked != null;
      return `<div class="quiz">
        <div class="quiz-top"><span class="tag" style="--c:${S.color}">${S.emoji} ${esc(S.name)}</span>
          <span class="muted">${q.i + 1} / ${q.qs.length}</span></div>
        <div class="bar thin"><i style="width:${(q.i / q.qs.length) * 100}%"></i></div>
        <h2 class="q">${esc(cur.q)}</h2>
        ${cur.fig || ''}
        <div class="answers">${cur.options
          .map((o, i) => {
            let cls = '';
            if (answered) cls = i === cur.correct ? 'ok' : i === q.picked ? 'bad' : 'dim';
            return `<button class="ans ${cls}" ${answered ? 'disabled' : ''} onclick="KS.quiz.answer(${i})"><i>${"ABCD"[i]}</i>${esc(o)}</button>`;
          })
          .join('')}</div>
        ${answered ? `<div class="feedback ${q.picked === cur.correct ? 'ok' : 'bad'}">
            ${q.picked === cur.correct ? '🎉 Brawo! +' + KS.POINTS.quizCorrect + ' pkt' : `❌ Poprawnie: <b>${esc(cur.options[cur.correct])}</b>`}
            ${cur.explain ? `<div class="small">${esc(cur.explain)}</div>` : ''}</div>
          <button class="btn primary big" onclick="KS.quiz.next()">${q.i + 1 < q.qs.length ? 'Dalej ➜' : 'Zakończ'}</button>` : ''}
      </div>`;
    },
    answer(i) {
      const q = this.st;
      if (q.picked != null) return;
      q.picked = i;
      const cur = q.qs[q.i];
      const r = (q.results[cur.subject] = q.results[cur.subject] || { c: 0, t: 0 });
      r.t++;
      if (i === cur.correct) {
        r.c++;
        KS.sound.good();
      } else {
        KS.sound.bad();
      }
      KS.app.render();
    },
    next() {
      const q = this.st;
      if (q.i + 1 < q.qs.length) {
        q.i++;
        q.picked = null;
        KS.app.render();
      } else {
        const done = q.onDone;
        this.st = null;
        done(q.results);
      }
    },
  };

  KS.views.quiz = function () {
    if (!KS.quiz.st) return KS.views.quizzes();
    return `<main class="page focus">
      <header class="bar-head"><button class="icon-btn" onclick="KS.act.quitQuiz()">✕</button><b>${esc(KS.quiz.st.title || 'Quiz')}</b><span></span></header>
      ${KS.quiz.view()}</main>`;
  };
  KS.act.quitQuiz = function () {
    if (confirm('Przerwać quiz? Punkty nie zostaną zapisane.')) {
      KS.quiz.st = null;
      KS.app.go('quizzes');
    }
  };


  // ---------- MATEMATYKA NA SPOKOJNIE (kąty + zadania z treścią) ----------
  KS.practiceGoal = function () {
    const g = (KS.store.config.settings || {}).mathPractice;
    return g == null ? 4 : Math.max(0, g);
  };
  KS.ui.practiceTile = function (st) {
    const goal = KS.practiceGoal();
    if (!goal) return '';
    const done = st.practice[U.dayKey()] || 0;
    const ok = done >= goal;
    return `<button class="tile practice row ${ok ? 'done' : ''}" onclick="KS.practice.start()"><span class="t-ico">📐</span>
      <span class="t-body"><span class="t-kicker">${ok ? '✅ Zrobione na dziś' : `Zadania dnia · ${done} / ${goal}`}</span>
      <div class="t-title">Matematyka na spokojnie</div>
      <div class="pr-dots">${Array.from({ length: goal }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</div></span>
      <span class="t-arrow">${ok ? '+' : '▶'}</span></button>`;
  };

  const PR = { first: 15, second: 10, effort: 5, extra: 5, bonus: 20 };
  KS.practice = {
    st: null,
    start() {
      const st = KS.game.stats();
      const today = U.dayKey();
      const goal = KS.practiceGoal();
      const done = st.practice[today] || 0;
      const n = Math.max(1, goal - done);
      KS.sound.unlock();
      this.st = { tasks: KS.buildPracticeSet(n, st.practiceTopics[today] || []), i: 0, phase: 'example', shown: 1, picked: [], tries: 0, solved: null, hint: false, peek: false, earned: 0, good: 0, extra: done >= goal };
      KS.app.go('practice');
    },
    cur() { return this.st.tasks[this.st.i]; },
    more() { this.st.shown++; KS.app.render(); },
    toTask() { Object.assign(this.st, { phase: 'task', picked: [], tries: 0, solved: null, hint: false, peek: false }); KS.app.render(); scrollTo(0, 0); },
    toggle(k) { this.st[k] = !this.st[k]; KS.app.render(); },
    answer(i) {
      const q = this.st;
      const t = this.cur().task;
      if (q.solved != null || q.picked.includes(i)) return;
      q.picked.push(i);
      q.tries++;
      if (i === t.correct) { q.solved = true; KS.sound.good(); }
      else if (q.tries >= 2) { q.solved = false; KS.sound.bad(); }
      else { q.hint = true; KS.sound.bad(); }
      KS.app.render();
    },
    points() {
      const q = this.st;
      if (q.extra) return q.solved ? PR.extra : 0;
      return q.solved ? (q.tries === 1 ? PR.first : PR.second) : PR.effort;
    },
    next() {
      const q = this.st;
      const c = this.cur();
      const today = U.dayKey();
      const before = KS.game.stats();
      const doneBefore = before.practice[today] || 0;
      let points = this.points();
      const goal = KS.practiceGoal();
      const bonus = !q.extra && doneBefore + 1 === goal ? PR.bonus : 0;
      points += bonus;
      KS.store.addEvent('quiz_done', {
        date: today, subject: 'math', kind: 'practice', topic: c.topicId, title: c.title,
        quiz: { math: { c: q.solved ? 1 : 0, t: 1 } }, correct: q.solved ? 1 : 0, total: 1, tries: q.tries, points, bonus,
      });
      q.earned += points;
      if (q.solved) q.good++;
      if (q.i + 1 < q.tasks.length) {
        Object.assign(q, { i: q.i + 1, phase: 'example', shown: 1, picked: [], tries: 0, solved: null, hint: false, peek: false });
        KS.app.render();
        scrollTo(0, 0);
      } else {
        const res = { earned: q.earned, good: q.good, total: q.tasks.length, bonus, before };
        this.st = null;
        KS.app.go('practiceDone', res);
      }
    },
  };

  const stepsHtml = (steps, shown, answer) => `<ol class="pr-steps">${steps.slice(0, shown).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
    ${shown >= steps.length && answer ? `<div class="pr-answer">Odpowiedź: <b>${esc(answer)}</b></div>` : ''}`;

  KS.views.practice = function () {
    const q = KS.practice.st;
    if (!q) return KS.views.home();
    const c = KS.practice.cur();
    const kindTxt = c.kind === 'angles' ? '📐 Kąty' : '📝 Zadanie z treścią';
    const head = `<header class="bar-head"><button class="icon-btn" onclick="KS.act.quitPractice()">✕</button>
      <b>Zadanie ${q.i + 1} z ${q.tasks.length}</b><span></span></header>
      <div class="pr-top"><span class="tag" style="--c:#3b82f6">${kindTxt}</span><span class="muted small">${esc(c.title)}</span></div>`;
    if (q.phase === 'example') {
      const ex = c.example;
      const all = q.shown >= ex.steps.length;
      return `<main class="page focus">${head}
        <div class="pr-label ex">📘 Przykład – zobacz, jak to się robi</div>
        <div class="card pr-q"><p>${esc(ex.q)}</p>${ex.fig || ''}</div>
        <div class="pr-method"><b>💡 Jak to robić?</b><p>${esc(c.method)}</p></div>
        <h3>Rozwiązanie krok po kroku</h3>
        ${stepsHtml(ex.steps, q.shown, ex.answer)}
        ${all ? `<button class="btn primary big" onclick="KS.practice.toTask()">Rozumiem – teraz ja ✏️</button>`
          : `<button class="btn big" onclick="KS.practice.more()">Następny krok ▸</button>`}
      </main>`;
    }
    const t = c.task;
    const answered = q.solved != null;
    const ex = c.example;
    return `<main class="page focus">${head}
      <div class="pr-label you">✏️ Teraz Ty – spokojnie, nie ma limitu czasu</div>
      <div class="card pr-q"><p>${esc(t.q)}</p>${t.fig || ''}</div>
      <p class="muted small">Możesz liczyć na kartce. Masz dwie próby.</p>
      <div class="answers">${t.options.map((o, i) => {
        let cls = '';
        if (q.picked.includes(i)) cls = i === t.correct ? 'ok' : 'bad';
        else if (answered) cls = i === t.correct ? 'ok' : 'dim';
        return `<button class="ans ${cls}" ${answered || q.picked.includes(i) ? 'disabled' : ''} onclick="KS.practice.answer(${i})"><i>${'ABCD'[i]}</i>${esc(o)}</button>`;
      }).join('')}</div>
      ${!answered && q.hint ? `<div class="feedback soft">Nie szkodzi, spróbuj jeszcze raz 🙂<div class="small">💡 ${esc(c.method)}<br>Pierwszy krok: ${esc(t.steps[0])}</div></div>` : ''}
      ${!answered && !q.hint ? `<div class="form-row pr-help">
          <button class="btn ghost" onclick="KS.practice.toggle('hint')">💡 Podpowiedź</button>
          <button class="btn ghost" onclick="KS.practice.toggle('peek')">📘 ${q.peek ? 'Ukryj' : 'Przykład'}</button></div>` : ''}
      ${!answered && q.peek ? `<div class="card pr-peek"><p class="small muted">${esc(ex.q)}</p>${stepsHtml(ex.steps, ex.steps.length, ex.answer)}</div>` : ''}
      ${answered ? `<div class="feedback ${q.solved ? 'ok' : 'soft'}">
          ${q.solved ? `🎉 ${q.tries === 1 ? 'Brawo, za pierwszym razem!' : 'Brawo, udało się!'}` : `Poprawna odpowiedź: <b>${esc(t.answer)}</b>. Zobacz, jak do niej dojść 👇`}
          ${KS.practice.points() ? ` +${KS.practice.points()} pkt` : ''}</div>
        <h3>Krok po kroku</h3>${stepsHtml(t.steps, t.steps.length, t.answer)}
        <button class="btn primary big" onclick="KS.practice.next()">${q.i + 1 < q.tasks.length ? 'Następne zadanie ➜' : 'Zakończ'}</button>` : ''}
    </main>`;
  };

  KS.views.practiceDone = function (p) {
    const st = KS.game.stats();
    const goal = KS.practiceGoal();
    const done = st.practice[U.dayKey()] || 0;
    setTimeout(() => KS.fx.confetti(), 50);
    return `<main class="page focus center">
      <div class="big-emoji">🎯</div>
      <h1>${done >= goal ? 'Zadania dnia zrobione!' : 'Dobra robota!'}</h1>
      <div class="sum-pts">+${p.earned} <small>pkt</small></div>
      ${p.bonus ? `<div class="card levelup">🎁 Bonus za wszystkie ${goal} zadania: +${p.bonus}</div>` : ''}
      <div class="sum-grid"><div><b>${p.good}/${p.total}</b><span>dobrze</span></div><div><b>${Math.min(done, goal)}/${goal}</b><span>dziś</span></div></div>
      <p class="muted">Zadania z treścią to trening jak każdy inny – im więcej spokojnych powtórek, tym łatwiej na sprawdzianie. 💪</p>
      <button class="btn primary big" onclick="KS.app.go('home')">Super! 👍</button>
    </main>`;
  };
  KS.act.quitPractice = function () {
    if (confirm('Przerwać? Zrobione zadania zostają zapisane.')) {
      KS.practice.st = null;
      KS.app.go('home');
    }
  };

  // ---------- PODSUMOWANIE ----------
  KS.views.summary = function (p) {
    const st = KS.game.stats();
    const before = p.before;
    const newBadges = KS.BADGES.filter((b) => st.badges.includes(b.id) && !before.badges.includes(b.id));
    const levelUp = st.level.n > before.level.n;
    setTimeout(() => KS.fx.confetti(), 50);
    const title = p.kind === 'session' ? `${p.emoji} Trening ukończony!` : '🧠 Quiz ukończony!';
    return `<main class="page focus center">
      <div class="big-emoji">${levelUp ? st.level.emoji : p.kind === 'session' ? '🏆' : p.correct === p.total ? '🌟' : '👏'}</div>
      <h1>${title}</h1>
      ${levelUp ? `<div class="card levelup">⬆️ Nowy poziom: <b>${st.level.n}. ${esc(st.level.name)}</b>!</div>` : ''}
      <div class="sum-pts">+${p.points} <small>pkt</small></div>
      ${p.capped ? '<p class="muted small">Osiągnięto dzienny limit punktów za quizy – ale wiedza zostaje! 😉</p>' : ''}
      <div class="sum-grid">
        ${p.kind === 'session' ? `<div><b>${p.done}</b><span>ćwiczeń</span></div><div><b>${U.fmtTime(p.duration)}</b><span>czas</span></div>` : ''}
        ${p.total ? `<div><b>${p.correct}/${p.total}</b><span>quiz</span></div>` : ''}
        <div><b>🔥 ${st.streak}</b><span>seria dni</span></div>
      </div>
      ${p.noBonus ? '<p class="muted small">Bonus za trening wymaga zrobienia co najmniej 80% ćwiczeń.</p>' : ''}
      ${newBadges.length ? `<h3>Nowe odznaki!</h3><div class="badges">${newBadges.map((b) => `<div class="badge on pop"><span>${b.emoji}</span><b>${esc(b.name)}</b></div>`).join('')}</div>` : ''}
      <button class="btn primary big" onclick="KS.app.go('home')">Super! 👍</button>
    </main>`;
  };

  // ---------- NAGRODY ----------
  KS.views.rewards = function () {
    const cfg = KS.store.config;
    const st = KS.game.stats();
    const statusTxt = { pending: '⏳ czeka na rodzica', approved: '✅ zatwierdzona', rejected: '❌ odrzucona' };
    const content = `
      <h1>Nagrody</h1>
      <div class="card balance"><span>⭐</span><div><div class="pts">${st.balance}</div><div class="muted small">punktów do wydania</div></div></div>
      ${cfg.rewards.map((r) => {
        const ok = st.balance >= r.cost;
        const pct = Math.min(100, Math.round((st.balance / r.cost) * 100));
        return `<div class="card reward">
          <span class="r-emoji">${r.emoji}</span>
          <div class="r-body"><b>${esc(r.name)}</b><span class="muted small">${r.cost} pkt</span>
            ${ok ? '' : `<div class="bar thin"><i style="width:${pct}%"></i></div>`}</div>
          <button class="btn ${ok ? 'primary' : ''}" ${ok ? '' : 'disabled'} onclick="KS.act.redeem('${r.id}')">${ok ? 'Wymień' : `${pct}%`}</button></div>`;
      }).join('') || '<p class="muted">Rodzic nie dodał jeszcze nagród.</p>'}
      ${st.redemptions.length ? `<h3>Historia</h3>${st.redemptions.slice(0, 20).map((r) =>
        `<div class="row"><span>${r.emoji || '🎁'} ${esc(r.name)}</span><span class="muted small">${r.cost} pkt · ${statusTxt[r.status]}</span></div>`).join('')}` : ''}
    `;
    return KS.ui.childShell(content, 'rewards');
  };
  KS.act.redeem = function (id) {
    const r = KS.store.config.rewards.find((x) => x.id === id);
    const st = KS.game.stats();
    if (!r || st.balance < r.cost) return;
    if (!confirm(`Wymienić ${r.cost} pkt na „${r.name}”? Rodzic musi to zatwierdzić.`)) return;
    KS.store.addEvent('redeem_request', { rewardId: r.id, name: r.name, emoji: r.emoji, cost: r.cost });
    KS.app.toast('Wysłano prośbę do rodzica 📨');
    KS.app.render();
  };

  // ---------- POSTĘPY ----------
  KS.views.progress = function () {
    const cfg = KS.store.config;
    const st = KS.game.stats();
    const days = [];
    const start = U.addDays(new Date(), -27);
    for (let i = 0; i < 28; i++) days.push(U.addDays(start, i));
    const pad = (start.getDay() + 6) % 7; // poniedziałek = 0
    const tot = (k) => st.reps[k] || 0;
    const content = `
      <h1>Mój zawodnik</h1>
      ${KS.ui.playerCard(st)}
      <div class="card"><b>Twój awatar</b><div class="avatars" style="margin-top:10px">${['😎','🦁','🐯','🦅','🐺','🦊','🤖','👽','🥷','🧢','⚡','🔥'].map((a) => `<button class="${KS.ui.avatar() === a ? 'on' : ''}" onclick="KS.act.pref('avatar', '${a}'); KS.app.render()">${a}</button>`).join('')}</div></div>
      <h3>Oceny – jak rosną?</h3>
      <div class="card small muted">Każda minuta ćwiczeń podnosi ocenę w swojej kategorii: <b>SZY</b> szybkość, <b>SIŁ</b> siła, <b>KOR</b> brzuch i stabilizacja, <b>TEC</b> ćwiczenia z piłką, <b>GIB</b> rozciąganie, <b>GŁO</b> dobre odpowiedzi w quizach. Karta zmienia kolor: brąz → srebro (62) → złoto (75) → ikona (85)!</div>
      <div class="stats">
        <div><b>${st.totalSessions}</b><span>treningów</span></div>
        <div><b>🔥 ${st.streak}</b><span>seria</span></div>
        <div><b>${st.bestStreak}</b><span>najdłuższa seria</span></div>
        <div><b>${st.juggleRecord || '–'}</b><span>rekord żonglerki</span></div>
      </div>
      <h3>Ostatnie 4 tygodnie</h3>
      <div class="cal">
        ${['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map((d) => `<span class="cal-h">${d}</span>`).join('')}
        ${'<span></span>'.repeat(pad)}
        ${days.map((d) => {
          const k = U.dayKey(d);
          const ses = (st.byDay[k] && st.byDay[k].sessions) || [];
          const plan = U.isWeekend(d) ? cfg.schedule.weekend : cfg.schedule.weekday;
          const lvl = !ses.length ? 0 : plan.every((id) => ses.includes(id)) ? 3 : ses.length >= 1 ? 2 : 1;
          return `<span class="cal-d l${lvl} ${k === U.dayKey() ? 'today' : ''}" title="${k}">${d.getDate()}</span>`;
        }).join('')}
      </div>
      <h3>Odznaki (${st.badges.length}/${KS.BADGES.length})</h3>
      <div class="badges">${KS.BADGES.map((b) => {
        const on = st.badges.includes(b.id);
        return `<div class="badge ${on ? 'on' : ''}" onclick="KS.app.toast('${esc(b.name)}: ${esc(b.desc)}')"><span>${on ? b.emoji : '🔒'}</span><b>${esc(b.name)}</b></div>`;
      }).join('')}</div>
      <h3>Quizy – skuteczność</h3>
      ${Object.keys(KS.SUBJECTS).map((k) => {
        const q = st.quiz[k];
        const pct = q && q.t ? Math.round((q.c / q.t) * 100) : 0;
        return `<div class="row"><span>${KS.SUBJECTS[k].emoji} ${KS.SUBJECTS[k].name}</span><span class="muted small">${q ? `${q.c}/${q.t} · ${pct}%` : '–'}</span></div>
          <div class="bar thin"><i style="width:${pct}%;background:${KS.SUBJECTS[k].color}"></i></div>`;
      }).join('')}
      <h3>Łącznie zrobiłeś</h3>
      <div class="stats">
        <div><b>${tot('squats')}</b><span>przysiadów</span></div>
        <div><b>${tot('pushups')}</b><span>pompek</span></div>
        <div><b>${tot('lunges')}</b><span>wykroków</span></div>
        <div><b>${Math.round(((st.secs.plank || 0) + (st.secs.side_plank || 0)) / 60)} min</b><span>deski</span></div>
      </div>
      <div class="settings-mini">
        <label><input type="checkbox" ${KS.store.s.prefs.voice ? 'checked' : ''} onchange="KS.act.pref('voice', this.checked)"> 🗣️ Głos lektora</label>
        <label><input type="checkbox" ${KS.store.s.prefs.sound ? 'checked' : ''} onchange="KS.act.pref('sound', this.checked)"> 🔊 Dźwięki</label>
      </div>
    `;
    return KS.ui.childShell(content, 'progress');
  };
  KS.act.pref = function (k, v) {
    KS.store.s.prefs[k] = v;
    KS.store.save();
  };

  // ---------- DŹWIĘK, GŁOS, EFEKTY ----------
  let ctx = null;
  KS.sound = {
    unlock() {
      try {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
      } catch (e) { /* brak audio */ }
      if ('speechSynthesis' in window && !this._spoke) {
        const u = new SpeechSynthesisUtterance('');
        speechSynthesis.speak(u);
        this._spoke = true;
      }
    },
    tone(freq, dur = 0.12, type = 'sine', vol = 0.25) {
      if (!KS.store.s.prefs.sound || !ctx) return;
      try {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.value = freq;
        g.gain.setValueAtTime(vol, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        o.connect(g).connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + dur);
      } catch (e) { /* ignoruj */ }
    },
    tick() { this.tone(880, 0.1); },
    go() { this.tone(1320, 0.3, 'square', 0.15); },
    good() { this.tone(660, 0.1); setTimeout(() => this.tone(990, 0.15), 100); },
    bad() { this.tone(220, 0.25, 'sawtooth', 0.12); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.2, 'triangle', 0.2), i * 140)); },
    say(text) {
      if (!KS.store.s.prefs.voice || !('speechSynthesis' in window)) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'pl-PL';
        const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.startsWith('pl'));
        if (v) u.voice = v;
        u.rate = 1.05;
        speechSynthesis.speak(u);
      } catch (e) { /* ignoruj */ }
    },
  };

  KS.fx = {
    confetti() {
      const c = document.createElement('canvas');
      c.className = 'confetti';
      document.body.appendChild(c);
      const W = (c.width = innerWidth), H = (c.height = innerHeight);
      const g = c.getContext('2d');
      const colors = ['#22c55e', '#facc15', '#3b82f6', '#ef4444', '#ffffff', '#f97316'];
      const parts = Array.from({ length: 140 }, () => ({
        x: W / 2 + (Math.random() - 0.5) * 80, y: H / 3, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
        s: 5 + Math.random() * 6, c: colors[(Math.random() * colors.length) | 0], r: Math.random() * 6,
      }));
      let f = 0;
      (function frame() {
        g.clearRect(0, 0, W, H);
        for (const p of parts) {
          p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += 0.2;
          g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
        }
        if (f++ < 150) requestAnimationFrame(frame);
        else c.remove();
      })();
      KS.sound.fanfare();
    },
  };
})();
