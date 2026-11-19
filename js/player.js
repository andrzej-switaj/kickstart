/* KickStart – odtwarzacz treningu: minutnik, powtórzenia, przerwy, quiz, głos */
(function () {
  const KS = (window.KS = window.KS || {});
  const U = KS.util;
  const esc = U.esc;
  const PREP = 5;
  const PREP_SIDE2 = 3;
  const RING = 2 * Math.PI * 46;

  function expand(steps) {
    const out = [];
    for (const st of steps) {
      if (st.rest) out.push({ kind: 'rest', t: st.rest });
      else if (st.quiz) out.push({ kind: 'quiz', n: st.quiz });
      else {
        const ex = KS.EXERCISES[st.ex];
        if (!ex) continue;
        if (ex.sides) {
          out.push({ kind: 'ex', ex: st.ex, t: st.t, r: st.r, side: 1 });
          out.push({ kind: 'ex', ex: st.ex, t: st.t, r: st.r, side: 2 });
        } else out.push({ kind: 'ex', ex: st.ex, t: st.t, r: st.r });
      }
    }
    return out;
  }

  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
      else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { /* nieobsługiwane */ }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && KS.player.st && KS.player.st.phase !== 'done') keepAwake(true);
  });

  KS.player = {
    st: null,
    timer: null,

    open(id) {
      const ss = KS.store.config.sessions[id];
      if (!ss) return;
      this.st = { id, session: ss, items: expand(ss.steps), i: 0, phase: 'intro' };
      KS.app.go('player');
    },

    begin() {
      KS.sound.unlock();
      const st = this.st;
      Object.assign(st, {
        startedAt: Date.now(), paused: false, pausedAt: 0, pausedTotal: 0,
        res: { done: 0, skipped: 0, reps: {}, secs: {}, quiz: {}, record: {} }, status: {},
      });
      keepAwake(true);
      this.enter(0);
      clearInterval(this.timer);
      this.timer = setInterval(() => this.tick(), 200);
    },

    item() { return this.st.items[this.st.i]; },

    enter(i) {
      const st = this.st;
      st.i = i;
      if (i >= st.items.length) return this.finish();
      const it = this.item();
      if (it.kind === 'rest') this.phase('rest', it.t);
      else if (it.kind === 'quiz') this.phase('quizintro');
      else this.phase('prep', it.side === 2 ? PREP_SIDE2 : PREP);
    },

    phase(name, seconds) {
      const st = this.st;
      st.phase = name;
      st.lastBeep = null;
      st.endsAt = seconds ? Date.now() + seconds * 1000 : null;
      st.total = seconds || 0;
      const it = this.item();
      const ex = it && it.ex ? KS.EXERCISES[it.ex] : null;
      if (name === 'prep') {
        const side = it.side ? (it.side === 1 ? ', pierwsza strona' : '. Zmiana strony!') : '';
        KS.sound.say(it.side === 2 ? 'Zmiana strony!' : `${ex.name}${it.r ? `, ${it.r} powtórzeń` : ''}${side}`);
      } else if (name === 'work') {
        KS.sound.go();
        if (it.r) KS.sound.say(`${it.r} razy. Dasz radę!`);
      } else if (name === 'rest') {
        const nx = this.nextEx();
        KS.sound.say(`Przerwa.${nx ? ` Następne: ${nx.name}` : ''}`);
      } else if (name === 'quizintro') {
        KS.sound.say('Czas na quiz!');
      }
      KS.app.render();
    },

    nextEx() {
      const st = this.st;
      for (let j = st.i + 1; j < st.items.length; j++) {
        if (st.items[j].kind === 'ex') return KS.EXERCISES[st.items[j].ex];
        if (st.items[j].kind === 'quiz') return { name: 'Quiz', emoji: '🧠' };
      }
      return null;
    },

    remaining() {
      const st = this.st;
      if (!st.endsAt) return 0;
      const now = st.paused ? st.pausedAt : Date.now();
      return Math.max(0, (st.endsAt - now) / 1000);
    },

    tick() {
      const st = this.st;
      if (!st || st.paused || !st.endsAt || KS.app.view !== 'player') return;
      const rem = this.remaining();
      const sec = Math.ceil(rem);
      if (sec <= 3 && sec > 0 && st.lastBeep !== sec && (st.phase === 'work' || st.phase === 'rest' || st.phase === 'prep')) {
        st.lastBeep = sec;
        KS.sound.tick();
      }
      if (rem <= 0) return this.timeUp();
      const el = document.getElementById('pl-time');
      if (el) el.textContent = st.phase === 'prep' ? String(sec) : U.fmtTime(rem);
      const ring = document.getElementById('pl-ring');
      if (ring) ring.style.strokeDashoffset = String(RING * (1 - rem / st.total));
      const el2 = document.getElementById('pl-elapsed');
      if (el2) el2.textContent = U.fmtTime((Date.now() - st.startedAt - st.pausedTotal) / 1000);
    },

    timeUp() {
      const st = this.st;
      const it = this.item();
      if (st.phase === 'prep') {
        if (it.t) this.phase('work', it.t);
        else this.phase('work'); // powtórzenia – czeka na „Zrobione”
      } else if (st.phase === 'work') {
        this.complete();
      } else if (st.phase === 'rest') {
        this.enter(st.i + 1);
      }
    },

    complete() {
      const st = this.st;
      const it = this.item();
      st.status[st.i] = 'done';
      if (it.r) st.res.reps[it.ex] = (st.res.reps[it.ex] || 0) + it.r;
      if (it.t) st.res.secs[it.ex] = (st.res.secs[it.ex] || 0) + it.t;
      const ex = KS.EXERCISES[it.ex];
      if (ex && ex.record && (!it.side || it.side === 2)) return this.phase('record');
      this.enter(st.i + 1);
    },

    saveRecord(v) {
      const n = parseInt(v, 10);
      if (n > 0) this.st.res.record.juggling = Math.max(this.st.res.record.juggling || 0, n);
      this.enter(this.st.i + 1);
    },

    skip() {
      const st = this.st;
      const it = this.item();
      if (it.kind === 'ex' && st.status[st.i] !== 'done') st.status[st.i] = 'skipped';
      if (st.paused) this.togglePause();
      this.enter(st.i + 1);
    },

    back() {
      const st = this.st;
      if (st.paused) this.togglePause();
      let j = st.i - 1;
      while (j > 0 && st.items[j].kind === 'rest') j--;
      if (j < 0) j = 0;
      for (let k = j; k <= st.i; k++) delete st.status[k];
      this.enter(j);
    },

    togglePause() {
      const st = this.st;
      if (!st.paused) {
        st.paused = true;
        st.pausedAt = Date.now();
        if ('speechSynthesis' in window) speechSynthesis.cancel();
      } else {
        const d = Date.now() - st.pausedAt;
        st.pausedTotal += d;
        if (st.endsAt) st.endsAt += d;
        st.paused = false;
      }
      KS.app.render();
    },

    startQuiz() {
      const it = this.item();
      const cfg = KS.store.config;
      const qs = KS.buildQuiz(cfg.settings.quizSubjects, it.n, cfg);
      this.st.phase = 'quiz';
      KS.quiz.start(qs, (res) => {
        for (const k in res) {
          const r = (this.st.res.quiz[k] = this.st.res.quiz[k] || { c: 0, t: 0 });
          r.c += res[k].c;
          r.t += res[k].t;
        }
        this.st.status[this.st.i] = 'done';
        this.enter(this.st.i + 1);
      }, 'Quiz');
      KS.app.render();
    },

    quit() {
      if (this.st.phase !== 'intro' && !confirm('Przerwać trening? Ten trening nie zostanie zapisany.')) return;
      this.stop();
      KS.app.go('home');
    },

    stop() {
      clearInterval(this.timer);
      keepAwake(false);
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      KS.quiz.st = null;
      this.st = null;
    },

    finish() {
      const st = this.st;
      const exItems = st.items.map((it, i) => [it, i]).filter(([it]) => it.kind === 'ex');
      const done = exItems.filter(([, i]) => st.status[i] === 'done').length;
      const skipped = exItems.length - done;
      const quizC = Object.values(st.res.quiz).reduce((a, x) => a + x.c, 0);
      const quizT = Object.values(st.res.quiz).reduce((a, x) => a + x.t, 0);
      const noBonus = skipped > exItems.length * 0.2;
      const points = done * KS.POINTS.step + (noBonus ? 0 : st.session.bonus || 0) + quizC * KS.POINTS.quizCorrect;
      const duration = Math.round((Date.now() - st.startedAt - st.pausedTotal) / 1000);
      const before = KS.game.stats();
      KS.store.addEvent('session_done', {
        sessionId: st.id, name: st.session.name, date: U.dayKey(), durationSec: duration,
        done, skipped, total: exItems.length, points, reps: st.res.reps, secs: st.res.secs, quiz: st.res.quiz, record: st.res.record,
      });
      const emoji = st.session.emoji;
      this.stop();
      KS.sound.say('Brawo! Trening ukończony!');
      KS.app.go('summary', { kind: 'session', emoji, done, points, duration, correct: quizC, total: quizT, noBonus, before });
    },

    // ---------- widok ----------
    view() {
      const st = this.st;
      if (!st) return KS.views.home();
      if (st.phase === 'intro') return this.introView();
      if (st.phase === 'quiz' && KS.quiz.st) {
        return `<main class="page focus">${this.head()}${this.segs()}${KS.quiz.view()}</main>`;
      }
      const it = this.item();
      const ex = it.kind === 'ex' ? KS.EXERCISES[it.ex] : null;
      const nxId = this.nextExId();
      const nx = nxId ? KS.EXERCISES[nxId] : null;
      let body = '';
      if (st.phase === 'quizintro') {
        body = `<div class="pl-center"><div class="pl-emoji">🧠</div><h1>Czas na quiz!</h1>
          <p class="muted">${it.n} ${it.n < 5 ? 'pytania' : 'pytań'} · ${KS.POINTS.quizCorrect} pkt za dobrą odpowiedź.<br>Złap oddech i pogłówkuj!</p>
          <button class="btn primary huge" onclick="KS.player.startQuiz()">Zaczynamy ➜</button>
          <button class="btn ghost" onclick="KS.player.skip()">Pomiń quiz</button></div>`;
      } else if (st.phase === 'record') {
        const rec = KS.game.stats().juggleRecord;
        body = `<div class="pl-center"><div class="stage">${KS.figure.svg('juggling')}</div><h1>Ile podbić?</h1>
          <p class="muted">Wpisz najdłuższą serię żonglerki${rec ? ` · rekord: <b>${rec}</b>` : ''}</p>
          <input id="rec" class="input big-num" type="number" inputmode="numeric" min="0" placeholder="0">
          <button class="btn primary big" onclick="KS.player.saveRecord(document.getElementById('rec').value)">Zapisz ✓</button>
          <button class="btn ghost" onclick="KS.player.saveRecord(0)">Pomiń</button></div>`;
      } else if (it.kind === 'rest') {
        body = `<div class="stage rest">${nxId ? KS.figure.svg(nxId) : KS.figure.svg('breathing')}${this.ring()}<div class="badge-top">😮‍💨 Przerwa</div></div>
          <div class="pl-info"><div class="timer" id="pl-time">${U.fmtTime(this.remaining())}</div>
          ${nx ? `<p class="muted">Za chwilę: <b style="color:var(--text)">${esc(nx.name)}</b></p><p class="how">${esc(nx.how)}</p>` : ''}
          <button class="btn small" onclick="KS.player.skip()">Pomiń przerwę ⏭</button></div>`;
      } else {
        const sideTxt = it.side ? `<span class="side">${it.side === 1 ? '◀ Strona 1 z 2' : 'Strona 2 z 2 ▶'}</span>` : '';
        const isReps = !it.t;
        const prep = st.phase === 'prep';
        let center;
        if (prep) center = `<div class="timer" id="pl-time">${Math.ceil(this.remaining())}</div><div class="muted">${it.r ? `${it.r} powtórzeń` : `${it.t} sekund`}</div>`;
        else if (isReps) center = `<div class="reps-big">${it.r}<small>×</small></div>
          <button class="btn primary huge" onclick="KS.player.complete()">Zrobione ✓</button>`;
        else center = `<div class="timer" id="pl-time">${U.fmtTime(this.remaining())}</div>`;
        body = `<div class="stage ${prep ? 'prep' : ''}">${KS.figure.svg(it.ex)}${this.ring(isReps && !prep)}
            ${prep ? '<div class="badge-top">Przygotuj się</div>' : ''}</div>
          <div class="pl-info"><h1>${esc(ex.name)}</h1>${sideTxt}${center}
          <p class="how">${esc(ex.how)}</p></div>
          ${nx && !isReps ? this.nextBar(nxId, nx) : ''}`;
      }
      return `<main class="page focus player">
        ${this.head()}${this.segs()}
        ${body}
        ${st.phase === 'record' || st.phase === 'quizintro' ? '' : `<div class="pl-controls">
          <button class="ctl" onclick="KS.player.back()" aria-label="Wstecz">⏮</button>
          <button class="ctl main" onclick="KS.player.togglePause()">${st.paused ? '▶' : '⏸'}</button>
          <button class="ctl" onclick="KS.player.skip()" aria-label="Pomiń">⏭</button>
        </div>`}
        ${st.paused ? '<div class="paused-banner">PAUZA</div>' : ''}
      </main>`;
    },

    nextExId() {
      const st = this.st;
      for (let j = st.i + 1; j < st.items.length; j++) {
        if (st.items[j].kind === 'ex') return st.items[j].ex;
        if (st.items[j].kind === 'quiz') return null;
      }
      return null;
    },

    nextBar(id, ex) {
      return `<div class="next-bar">${KS.figure.svg(id, '', true)}<div><small>NASTĘPNIE</small><b>${esc(ex.name)}</b></div></div>`;
    },

    segs() {
      const st = this.st;
      return `<div class="segs">${st.items.map((x, i) => (x.kind === 'rest' ? '' : `<i class="${i === st.i ? 'cur' : st.status[i] === 'done' ? 'done' : st.status[i] === 'skipped' ? 'skip' : ''}"></i>`)).join('')}</div>`;
    },

    head() {
      const st = this.st;
      return `<header class="bar-head"><button class="icon-btn" onclick="KS.player.quit()">✕</button>
        <b>${st.session.emoji} ${esc(st.session.name)}</b><span class="muted" id="pl-elapsed">${st.startedAt ? U.fmtTime((Date.now() - st.startedAt - st.pausedTotal) / 1000) : ''}</span></header>`;
    },

    ring(full) {
      const st = this.st;
      const rem = this.remaining();
      const off = full ? 0 : st.total ? RING * (1 - rem / st.total) : 0;
      return `<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" class="ring-bg"/>
        <circle id="pl-ring" cx="50" cy="50" r="46" class="ring-fg" style="stroke-dasharray:${RING};stroke-dashoffset:${off}"/></svg>`;
    },

    introView() {
      const st = this.st;
      const ss = st.session;
      const items = [];
      for (const s of ss.steps) {
        if (s.rest) continue;
        if (s.quiz) { items.push(`<li><div class="pl-emoji" style="font-size:44px;margin:12px 0">🧠</div>Quiz<small>${s.quiz} pytań</small></li>`); continue; }
        const ex = KS.EXERCISES[s.ex];
        if (!ex) continue;
        items.push(`<li>${KS.figure.svg(s.ex, '', true)}${esc(ex.name)}<small>${s.t ? `${s.t} s` : `${s.r}×`}${ex.sides ? ' / stronę' : ''}</small></li>`);
      }
      const needsBall = ss.steps.some((s) => s.ex && KS.EXERCISES[s.ex] && KS.EXERCISES[s.ex].cat === 'pilka');
      return `<main class="page focus">
        <header class="bar-head"><button class="icon-btn" onclick="KS.player.quit()">✕</button><b></b><span></span></header>
        <div class="intro-hero ${KS.ui.tileClass(ss.id)}">${KS.ui.sessionFig(ss)}
          <div class="t-kicker display" style="font-size:12px;letter-spacing:.12em">${ss.emoji} Trening</div>
          <h1>${esc(ss.name)}</h1>
          <div class="t-meta"><span>⏱ ~${KS.sessionMinutes(ss)} min</span><span>💪 ${items.length} ćwiczeń</span><span>⭐ bonus +${ss.bonus}</span></div>
        </div>
        ${needsBall ? '<div class="card note">⚽ Przygotuj piłkę i trochę miejsca. W bloku – ćwicz cicho! 🤫</div>' : ''}
        <button class="btn primary huge" onclick="KS.player.begin()">Start ▶</button>
        <h3>Plan treningu</h3>
        <ol class="ex-list">${items.join('')}</ol>
      </main>`;
    },
  };

  KS.views.player = () => KS.player.view();
})();
