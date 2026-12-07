/* KickStart – narzędzia, magazyn danych, synchronizacja z Supabase, punkty/poziomy/odznaki */
(function () {
  const KS = (window.KS = window.KS || {});
  const CFG = window.KICKSTART_CONFIG || {};

  // ---------- narzędzia ----------
  const U = (KS.util = {
    dayKey(d = new Date()) {
      const p = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    },
    parseDay(k) {
      const [y, m, d] = k.split('-').map(Number);
      return new Date(y, m - 1, d);
    },
    addDays(d, n) {
      const x = new Date(d);
      x.setDate(x.getDate() + n);
      return x;
    },
    isWeekend(d = new Date()) {
      const w = d.getDay();
      return w === 0 || w === 6;
    },
    uid() {
      if (crypto.randomUUID) return crypto.randomUUID();
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });
    },
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    fmtTime(sec) {
      sec = Math.max(0, Math.ceil(sec));
      return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    },
    fmtDate(k) {
      const d = U.parseDay(k);
      return d.toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' });
    },
    clone: (o) => JSON.parse(JSON.stringify(o)),
  });

  // ---------- magazyn (localStorage) ----------
  const KEY = 'kickstart_v1';
  const blank = () => ({
    role: null, // 'child' | 'parent'
    family: null, // kod rodziny lub 'local'
    pin: null, // tylko na urządzeniu rodzica (lub w trybie lokalnym)
    config: null,
    configUpdatedAt: null,
    configDirty: false,
    events: [],
    outbox: [],
    lastSeq: 0,
    prefs: { voice: true, sound: true },
    lastSync: null,
    syncError: null,
  });

  KS.store = {
    s: blank(),
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) this.s = Object.assign(blank(), JSON.parse(raw));
      } catch (e) {
        console.warn('Nie udało się wczytać danych', e);
      }
      return this.s;
    },
    save() {
      try {
        localStorage.setItem(KEY, JSON.stringify(this.s));
      } catch (e) {
        console.warn('Nie udało się zapisać danych', e);
      }
      KS.game.invalidate();
    },
    reset() {
      this.s = blank();
      localStorage.removeItem(KEY);
      KS.game.invalidate();
    },
    get config() {
      return this.s.config || KS.defaultConfig();
    },
    setConfig(cfg) {
      this.s.config = cfg;
      this.s.configDirty = true;
      this.save();
      KS.sync.soon();
    },
    addEvent(type, payload) {
      const ev = { id: U.uid(), type, payload, created_at: new Date().toISOString() };
      this.s.events.push(ev);
      this.s.outbox.push(ev);
      this.save();
      KS.sync.soon();
      return ev;
    },
  };

  // ---------- synchronizacja z Supabase ----------
  KS.sync = {
    get enabled() {
      return !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
    },
    busy: false,
    timer: null,
    async rpc(fn, args) {
      const res = await fetch(`${CFG.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: {
          apikey: CFG.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${CFG.SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(args || {}),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`${fn}: ${res.status} ${text}`);
      return text ? JSON.parse(text) : null;
    },
    soon() {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.run(), 400);
    },
    async run() {
      const s = KS.store.s;
      if (!this.enabled || !s.family || s.family === 'local' || this.busy || !navigator.onLine) return false;
      this.busy = true;
      let changed = false;
      const pin = s.pin || (KS.app && KS.app.tempPin) || null;
      try {
        // 1. wyślij zaległe zdarzenia
        if (s.outbox.length) {
          const batch = s.outbox.slice(0, 100);
          const r = await this.rpc('push_events', { p_code: s.family, p_pin: pin, p_events: batch });
          if (r && r.ok === false) throw new Error(r.error || 'push_events');
          const sent = new Set(batch.map((e) => e.id));
          s.outbox = s.outbox.filter((e) => !sent.has(e.id));
        }
        // 2. wyślij zmienioną konfigurację (tylko rodzic)
        if (s.configDirty && pin) {
          const r = await this.rpc('save_config', { p_code: s.family, p_pin: pin, p_config: s.config });
          if (r && r.ok) {
            s.configDirty = false;
            s.configUpdatedAt = r.updated_at;
          } else if (r && r.error === 'pin') {
            s.syncError = 'Zły PIN rodzica – zmiany planu nie zostały zapisane w chmurze.';
          }
        }
        // 3. pobierz nowe zdarzenia
        let more = true;
        while (more) {
          const rows = await this.rpc('pull_events', { p_code: s.family, p_since: s.lastSeq || 0 });
          if (!Array.isArray(rows)) break;
          const byId = new Map(s.events.map((e) => [e.id, e]));
          for (const row of rows) {
            if (!byId.has(row.id)) {
              s.events.push({ id: row.id, type: row.type, payload: row.payload, created_at: row.created_at, seq: row.seq });
              changed = true;
            } else byId.get(row.id).seq = row.seq;
            s.lastSeq = Math.max(s.lastSeq || 0, row.seq);
          }
          more = rows.length >= 500;
        }
        // 4. pobierz konfigurację
        if (!s.configDirty) {
          const f = await this.rpc('get_family', { p_code: s.family });
          if (f && f.ok && f.config && f.updated_at !== s.configUpdatedAt) {
            s.config = f.config;
            s.configUpdatedAt = f.updated_at;
            changed = true;
          } else if (f && f.ok === false && f.error === 'not_found') {
            s.syncError = 'Nie znaleziono rodziny o tym kodzie.';
          }
        }
        s.lastSync = new Date().toISOString();
        if (!s.syncError || !s.syncError.startsWith('Zły PIN')) s.syncError = null;
      } catch (e) {
        console.warn('Sync error', e);
        s.syncError = 'Brak połączenia z serwerem – dane zapiszą się później.';
      } finally {
        this.busy = false;
        KS.store.save();
      }
      if (changed && KS.app && KS.app.onDataChanged) KS.app.onDataChanged();
      return changed;
    },
  };

  // ---------- grywalizacja ----------
  const LEVELS = [
    [0, 'Żak', '🐣'], [300, 'Orlik', '🦅'], [800, 'Młodzik', '🌱'], [1500, 'Trampkarz', '👟'], [2500, 'Junior', '⚡'],
    [4000, 'Rezerwowy', '🪑'], [6000, 'Pierwsza jedenastka', '🎽'], [8500, 'Kapitan', '©️'], [11500, 'Reprezentant', '🇵🇱'],
    [15000, 'Gwiazda ligi', '🌟'], [19000, 'Złota piłka', '🏅'], [24000, 'Legenda', '👑'],
  ];
  KS.LEVELS = LEVELS;

  KS.POINTS = { step: 2, quizCorrect: 5 };

  const BADGES = [
    { id: 'first', emoji: '🎉', name: 'Pierwszy gwizdek', desc: 'Ukończ pierwszy trening', test: (s) => s.totalSessions >= 1 },
    { id: 's10', emoji: '🔟', name: 'Dziesiątka', desc: 'Ukończ 10 treningów', test: (s) => s.totalSessions >= 10 },
    { id: 's50', emoji: '🏟️', name: 'Pół setki', desc: 'Ukończ 50 treningów', test: (s) => s.totalSessions >= 50 },
    { id: 's100', emoji: '💯', name: 'Setka', desc: 'Ukończ 100 treningów', test: (s) => s.totalSessions >= 100 },
    { id: 'streak3', emoji: '🔥', name: 'Rozgrzany', desc: 'Seria 3 dni z rzędu', test: (s) => s.bestStreak >= 3 },
    { id: 'streak7', emoji: '📅', name: 'Cały tydzień', desc: 'Seria 7 dni z rzędu', test: (s) => s.bestStreak >= 7 },
    { id: 'streak30', emoji: '🗓️', name: 'Żelazna forma', desc: 'Seria 30 dni z rzędu', test: (s) => s.bestStreak >= 30 },
    { id: 'early', emoji: '🐓', name: 'Ranny ptaszek', desc: '10 porannych treningów', test: (s) => (s.sessionCounts.morning || 0) >= 10 },
    { id: 'evening', emoji: '🌆', name: 'Wieczorny wojownik', desc: '10 wieczornych treningów', test: (s) => (s.sessionCounts.evening || 0) >= 10 },
    { id: 'weekend', emoji: '🏆', name: 'Weekendowy mistrz', desc: '5 treningów weekendowych', test: (s) => (s.sessionCounts.weekend || 0) >= 5 },
    { id: 'perfectday', emoji: '✨', name: 'Idealny dzień', desc: 'Wszystkie treningi zaplanowane na dzień', test: (s) => s.perfectDays >= 1 },
    { id: 'squats500', emoji: '🍑', name: '500 przysiadów', desc: 'Łącznie 500 przysiadów', test: (s) => (s.reps.squats || 0) >= 500 },
    { id: 'pushups300', emoji: '💪', name: '300 pompek', desc: 'Łącznie 300 pompek', test: (s) => (s.reps.pushups || 0) >= 300 },
    { id: 'plank30m', emoji: '🧱', name: 'Skała', desc: 'Łącznie 30 minut deski', test: (s) => (s.secs.plank || 0) + (s.secs.side_plank || 0) >= 1800 },
    { id: 'juggle20', emoji: '🤹', name: 'Żongler', desc: 'Rekord żonglerki: 20', test: (s) => s.juggleRecord >= 20 },
    { id: 'juggle50', emoji: '🎪', name: 'Magik piłki', desc: 'Rekord żonglerki: 50', test: (s) => s.juggleRecord >= 50 },
    { id: 'juggle100', emoji: '🪄', name: 'Freestyler', desc: 'Rekord żonglerki: 100', test: (s) => s.juggleRecord >= 100 },
    { id: 'quiz10', emoji: '🧠', name: 'Bystrzak', desc: '10 quizów bez błędu', test: (s) => s.perfectQuizzes >= 10 },
    { id: 'math100', emoji: '🔢', name: 'Matematyk', desc: '100 dobrych odpowiedzi z matematyki', test: (s) => (s.quiz.math ? s.quiz.math.c : 0) >= 100 },
    { id: 'en100', emoji: '🇬🇧', name: 'Poliglota', desc: '100 dobrych odpowiedzi z angielskiego', test: (s) => (s.quiz.en ? s.quiz.en.c : 0) >= 100 },
    { id: 'pl100', emoji: '📖', name: 'Mistrz ortografii', desc: '100 dobrych odpowiedzi z polskiego', test: (s) => (s.quiz.pl ? s.quiz.pl.c : 0) >= 100 },
    { id: 'sci100', emoji: '🌍', name: 'Odkrywca', desc: '100 dobrych odpowiedzi z przyrody', test: (s) => (s.quiz.sci ? s.quiz.sci.c : 0) >= 100 },
    { id: 'lvl5', emoji: '⚡', name: 'Junior', desc: 'Osiągnij poziom 5', test: (s) => s.level.n >= 5 },
    { id: 'lvl10', emoji: '🌟', name: 'Gwiazda', desc: 'Osiągnij poziom 10', test: (s) => s.level.n >= 10 },
    { id: 'sleep1', emoji: '😴', name: 'Dobranoc!', desc: 'Pierwszy raz spać o czasie', test: (s) => s.sleepOnTime >= 1 },
    { id: 'sleep7', emoji: '🌙', name: 'Śpiący rycerz', desc: '7 nocy z rzędu spać o czasie', test: (s) => s.bestSleepStreak >= 7 },
    { id: 'sleep30', emoji: '🛌', name: 'Mistrz regeneracji', desc: '30 nocy z rzędu spać o czasie', test: (s) => s.bestSleepStreak >= 30 },
    { id: 'reward1', emoji: '🎁', name: 'Zasłużona nagroda', desc: 'Wymień punkty na pierwszą nagrodę', test: (s) => s.redemptions.some((r) => r.status === 'approved') },
  ];
  KS.BADGES = BADGES;

  function levelFor(points) {
    let i = 0;
    while (i + 1 < LEVELS.length && points >= LEVELS[i + 1][0]) i++;
    const [min, name, emoji] = LEVELS[i];
    const next = LEVELS[i + 1];
    return {
      n: i + 1, name, emoji, min,
      next: next ? next[0] : null,
      nextName: next ? next[1] : null,
      progress: next ? (points - min) / (next[0] - min) : 1,
    };
  }

  let cache = null;
  KS.game = {
    invalidate() { cache = null; },
    levelFor,
    stats() {
      if (cache) return cache;
      const s = KS.store.s;
      const cfg = KS.store.config;
      const st = {
        earned: 0, reserved: 0, balance: 0, totalSessions: 0, sessionCounts: {}, byDay: {}, reps: {}, secs: {},
        quiz: {}, perfectQuizzes: 0, juggleRecord: 0, redemptions: [], freeQuizToday: 0, bonuses: [], perfectDays: 0,
        sleep: {}, sleepStreak: 0, bestSleepStreak: 0, sleepOnTime: 0, practice: {}, practiceTopics: {},
      };
      const today = U.dayKey();
      const resolved = {};
      const evs = s.events.slice().sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
      for (const e of evs) if (e.type === 'redeem_resolve') resolved[e.payload.requestId] = e.payload.approved ? 'approved' : 'rejected';

      const addQuiz = (q) => {
        for (const k in q || {}) {
          st.quiz[k] = st.quiz[k] || { c: 0, t: 0 };
          st.quiz[k].c += q[k].c;
          st.quiz[k].t += q[k].t;
        }
      };
      for (const e of evs) {
        const p = e.payload || {};
        if (e.type === 'session_done') {
          st.earned += p.points || 0;
          st.totalSessions++;
          st.sessionCounts[p.sessionId] = (st.sessionCounts[p.sessionId] || 0) + 1;
          (st.byDay[p.date] = st.byDay[p.date] || { sessions: [], quizC: 0, quizT: 0, points: 0 }).sessions.push(p.sessionId);
          st.byDay[p.date].points += p.points || 0;
          for (const k in p.reps || {}) st.reps[k] = (st.reps[k] || 0) + p.reps[k];
          for (const k in p.secs || {}) st.secs[k] = (st.secs[k] || 0) + p.secs[k];
          addQuiz(p.quiz);
          if (p.record && p.record.juggling) st.juggleRecord = Math.max(st.juggleRecord, p.record.juggling);
          const qt = Object.values(p.quiz || {}).reduce((a, x) => [a[0] + x.c, a[1] + x.t], [0, 0]);
          st.byDay[p.date].quizC += qt[0];
          st.byDay[p.date].quizT += qt[1];
          if (qt[1] >= 3 && qt[0] === qt[1]) st.perfectQuizzes++;
        } else if (e.type === 'quiz_done') {
          st.earned += p.points || 0;
          addQuiz(p.quiz);
          const qt = Object.values(p.quiz || {}).reduce((a, x) => [a[0] + x.c, a[1] + x.t], [0, 0]);
          const day = (st.byDay[p.date] = st.byDay[p.date] || { sessions: [], quizC: 0, quizT: 0, points: 0 });
          day.quizC += qt[0];
          day.quizT += qt[1];
          day.points += p.points || 0;
          if (qt[1] >= 5 && qt[0] === qt[1]) st.perfectQuizzes++;
          if (p.kind === 'practice') {
            st.practice[p.date] = (st.practice[p.date] || 0) + 1;
            (st.practiceTopics[p.date] = st.practiceTopics[p.date] || []).push(p.topic);
          } else if (p.date === today) st.freeQuizToday += p.points || 0;
        } else if (e.type === 'redeem_request') {
          const status = resolved[e.id] || 'pending';
          st.redemptions.push({ id: e.id, name: p.name, emoji: p.emoji, cost: p.cost, status, created_at: e.created_at });
          if (status !== 'rejected') st.reserved += p.cost || 0;
        } else if (e.type === 'bedtime') {
          if (st.sleep[p.date]) continue; // jedna noc = jeden wpis
          st.sleep[p.date] = { time: p.time, onTime: !!p.onTime, points: p.points || 0 };
          st.earned += p.points || 0;
          if (p.onTime) st.sleepOnTime++;
        } else if (e.type === 'points_adjust') {
          st.earned += p.amount || 0;
          st.bonuses.push({ amount: p.amount, reason: p.reason, created_at: e.created_at });
        }
      }
      st.balance = st.earned - st.reserved;
      st.level = levelFor(Math.max(0, st.earned));

      // idealne dni
      for (const d in st.byDay) {
        const sched = U.isWeekend(U.parseDay(d)) ? cfg.schedule.weekend : cfg.schedule.weekday;
        if (sched.length && sched.every((id) => st.byDay[d].sessions.includes(id))) st.perfectDays++;
      }

      // seria nocy przespanych o czasie (ostatnia noc lub dzisiejsza)
      {
        const ok = (k) => st.sleep[k] && st.sleep[k].onTime;
        const tonight = KS.sleep.nightKey();
        let c = ok(tonight) ? U.parseDay(tonight) : U.addDays(U.parseDay(tonight), -1);
        while (ok(U.dayKey(c))) { st.sleepStreak++; c = U.addDays(c, -1); }
        let best = 0, run = 0, prev = null;
        for (const k of Object.keys(st.sleep).sort()) {
          run = ok(k) ? (prev && U.dayKey(U.addDays(U.parseDay(prev), 1)) === k ? run + 1 : 1) : 0;
          if (ok(k)) prev = k; else prev = null;
          best = Math.max(best, run);
        }
        st.bestSleepStreak = Math.max(best, st.sleepStreak);
      }

      // serie dni
      const days = Object.keys(st.byDay).filter((d) => st.byDay[d].sessions.length).sort();
      const set = new Set(days);
      let streak = 0;
      let cur = new Date();
      if (!set.has(U.dayKey(cur))) cur = U.addDays(cur, -1);
      while (set.has(U.dayKey(cur))) {
        streak++;
        cur = U.addDays(cur, -1);
      }
      let best = 0, run = 0, prev = null;
      for (const d of days) {
        run = prev && U.dayKey(U.addDays(U.parseDay(prev), 1)) === d ? run + 1 : 1;
        best = Math.max(best, run);
        prev = d;
      }
      st.streak = streak;
      st.bestStreak = Math.max(best, streak);
      st.redemptions.reverse();
      st.badges = BADGES.filter((b) => b.test(st)).map((b) => b.id);
      cache = st;
      return st;
    },
    // Karta zawodnika: oceny 40–99 rosną z minutami ćwiczeń w danej kategorii
    card(st) {
      st = st || this.stats();
      const min = { szybkosc: 0, sila: 0, core: 0, pilka: 0, rozciaganie: 0, rozgrzewka: 0 };
      const add = (id, sec) => {
        const ex = KS.EXERCISES[id];
        if (ex) min[ex.cat] += sec / 60;
      };
      for (const id in st.secs) add(id, st.secs[id]);
      for (const id in st.reps) add(id, st.reps[id] * ((KS.EXERCISES[id] || {}).spr || 3));
      const rate = (m) => Math.min(99, Math.round(42 + 9 * Math.log2(1 + m / 4)));
      const correct = Object.values(st.quiz).reduce((a, x) => a + x.c, 0);
      const attrs = [
        { k: 'SZY', name: 'Szybkość', v: rate(min.szybkosc + min.rozgrzewka / 2) },
        { k: 'SIŁ', name: 'Siła', v: rate(min.sila) },
        { k: 'KOR', name: 'Korpus', v: rate(min.core) },
        { k: 'TEC', name: 'Technika', v: rate(min.pilka) },
        { k: 'GIB', name: 'Gibkość', v: rate(min.rozciaganie + min.rozgrzewka / 2) },
        { k: 'GŁO', name: 'Głowa (quizy)', v: Math.min(99, Math.round(42 + 9 * Math.log2(1 + correct / 8))) },
      ];
      const ovr = Math.round(attrs.reduce((a, x) => a + x.v, 0) / attrs.length);
      const tier = ovr >= 85 ? 'icon' : ovr >= 75 ? 'gold' : ovr >= 62 ? 'silver' : 'bronze';
      return { ovr, attrs, tier };
    },
    todaySessions(date = new Date()) {
      const cfg = KS.store.config;
      const ids = U.isWeekend(date) ? cfg.schedule.weekend : cfg.schedule.weekday;
      return ids.filter((id) => cfg.sessions[id]);
    },
  };
  // ---------- pora snu ----------
  // Noc należy do wieczoru, w którym się zaczyna. Noc przed sobotą lub niedzielą (pt, sob) = okno weekendowe.
  const toMin = (hhmm) => {
    const [h, m] = String(hhmm || '0:0').split(':').map(Number);
    return h * 60 + (m || 0);
  };
  KS.sleep = {
    DEF: { enabled: true, points: 20, streakBonus: 50, early: 60, weekday: { from: '22:00', to: '22:30' }, weekend: { from: '23:00', to: '23:30' } },
    cfg() {
      const c = (KS.store.config.settings || {}).bedtime || {};
      return Object.assign({}, this.DEF, c, {
        weekday: Object.assign({}, this.DEF.weekday, c.weekday),
        weekend: Object.assign({}, this.DEF.weekend, c.weekend),
      });
    },
    // data wieczoru: między północą a 5:00 to jeszcze poprzednia noc
    nightDate(now = new Date()) {
      return now.getHours() < 5 ? U.addDays(now, -1) : now;
    },
    nightKey(now = new Date()) {
      return U.dayKey(this.nightDate(now));
    },
    windowFor(eveningDate) {
      const c = this.cfg();
      const weekendNight = U.isWeekend(U.addDays(eveningDate, 1));
      const w = weekendNight ? c.weekend : c.weekday;
      return { from: w.from, to: w.to, weekendNight };
    },
    // minuty liczone od północy dnia wieczoru (po północy > 1440)
    minutesNow(now = new Date()) {
      const m = now.getHours() * 60 + now.getMinutes();
      return now.getHours() < 5 ? m + 1440 : m;
    },
    status(now = new Date()) {
      const c = this.cfg();
      const key = this.nightKey(now);
      const win = this.windowFor(this.nightDate(now));
      const st = KS.game.stats();
      const base = { key, win, points: c.points, entry: st.sleep[key] };
      if (!c.enabled) return Object.assign(base, { state: 'off' });
      if (st.sleep[key]) return Object.assign(base, { state: 'done' });
      const m = this.minutesNow(now);
      const from = toMin(win.from), to = toMin(win.to) < toMin(win.from) ? toMin(win.to) + 1440 : toMin(win.to);
      if (m < 19 * 60) return Object.assign(base, { state: 'day' });
      if (m < from - c.early) return Object.assign(base, { state: 'early', minutesTo: from - m });
      if (m <= to) return Object.assign(base, { state: 'open', minutesLeft: to - m });
      return Object.assign(base, { state: 'late' });
    },
    // syn kliknął „Idę spać”
    log(now = new Date()) {
      const s = this.status(now);
      if (s.state === 'done' || s.state === 'off' || s.state === 'day') return null;
      const c = this.cfg();
      const onTime = s.state === 'open';
      const streakAfter = onTime ? KS.game.stats().sleepStreak + 1 : 0;
      const bonus = onTime && streakAfter > 0 && streakAfter % 7 === 0 ? c.streakBonus : 0;
      const points = onTime ? c.points + bonus : 0;
      const p = (n) => String(n).padStart(2, '0');
      const ev = KS.store.addEvent('bedtime', {
        date: s.key, time: `${p(now.getHours())}:${p(now.getMinutes())}`, onTime, points, bonus,
        window: `${s.win.from}–${s.win.to}`,
      });
      return { ev, onTime, points, bonus, streak: streakAfter };
    },
  };
})();
