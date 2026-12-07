/* KickStart – tryb rodzica */
(function () {
  const KS = (window.KS = window.KS || {});
  const U = KS.util;
  const esc = U.esc;
  KS.views = KS.views || {};
  KS.act = KS.act || {};

  function shell(content, tab) {
    const s = KS.store.s;
    const tabs = [
      ['p-dash', '📊', 'Pulpit'],
      ['p-plans', '📋', 'Plany'],
      ['p-rewards', '🎁', 'Nagrody'],
      ['p-settings', '⚙️', 'Ustawienia'],
    ];
    const onChildDevice = s.role !== 'parent';
    return `
      <main class="page parent">
        <div class="parent-flag">👨‍👦 Tryb rodzica ${onChildDevice ? '<button class="btn small" onclick="KS.app.exitParent()">Wyjdź 🔒</button>' : '<button class="btn small" onclick="KS.app.go(\'home\')">Podgląd syna 👀</button>'}</div>
        ${content}
        ${s.syncError ? `<p class="sync-err">⚠️ ${esc(s.syncError)}</p>` : ''}
      </main>
      <nav class="tabbar">${tabs
        .map(([v, i, l]) => `<button class="${tab === v ? 'on' : ''}" onclick="KS.app.go('${v}')"><span>${i}</span>${l}</button>`)
        .join('')}</nav>`;
  }

  // ---------- PULPIT ----------
  KS.views['p-dash'] = function () {
    const cfg = KS.store.config;
    const st = KS.game.stats();
    const today = U.dayKey();
    const doneToday = (st.byDay[today] && st.byDay[today].sessions) || [];
    const pending = st.redemptions.filter((r) => r.status === 'pending');
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(U.addDays(new Date(), -i));
    const recent = KS.store.s.events
      .slice()
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .slice(0, 12);
    const evText = (e) => {
      const p = e.payload || {};
      switch (e.type) {
        case 'session_done': return `${(cfg.sessions[p.sessionId] || {}).emoji || '🏃'} ${esc(p.name || p.sessionId)} – ${p.done}/${p.total} ćw., +${p.points} pkt`;
        case 'quiz_done': if (p.kind === 'practice') return `📐 Matematyka na spokojnie (${esc(p.title || '')}) – ${p.correct ? (p.tries > 1 ? 'dobrze za 2. razem' : 'dobrze') : 'z pomocą rozwiązania'}, +${p.points} pkt`;
          return `🧠 Quiz (${p.subject === 'mix' ? 'mix' : (KS.SUBJECTS[p.subject] || {}).name}) – ${p.correct}/${p.total}, +${p.points} pkt`;
        case 'redeem_request': return `🎁 Prośba: ${esc(p.name)} (${p.cost} pkt)`;
        case 'redeem_resolve': return `${p.approved ? '✅ Zatwierdzono' : '❌ Odrzucono'} nagrodę`;
        case 'bedtime': return `${p.onTime ? '😴' : '🥱'} Spać o ${p.time}${p.onTime ? `, +${p.points} pkt` : ' – po czasie'}`;
        case 'points_adjust': return `⭐ ${p.amount > 0 ? '+' : ''}${p.amount} pkt – ${esc(p.reason || 'bonus')}`;
        default: return e.type;
      }
    };
    const content = `
      <h1>${esc(cfg.childName)} – pulpit</h1>
      <div class="stats">
        <div><b>🔥 ${st.streak}</b><span>seria dni</span></div>
        <div><b>${st.balance}</b><span>pkt do wydania</span></div>
        <div><b>${st.level.emoji} ${st.level.n}</b><span>${esc(st.level.name)}</span></div>
        <div><b>${st.totalSessions}</b><span>treningów</span></div>
      </div>
      ${pending.length ? `<h3>Prośby o nagrody</h3>${pending.map((r) => `
        <div class="card reward"><span class="r-emoji">${r.emoji || '🎁'}</span>
          <div class="r-body"><b>${esc(r.name)}</b><span class="muted small">${r.cost} pkt · ${new Date(r.created_at).toLocaleString('pl-PL')}</span></div>
          <div class="btn-col"><button class="btn primary small" onclick="KS.act.resolve('${r.id}', true)">Tak ✓</button>
          <button class="btn small" onclick="KS.act.resolve('${r.id}', false)">Nie</button></div></div>`).join('')}` : ''}
      <h3>Dziś</h3>
      ${KS.game.todaySessions().map((id) => `<div class="row"><span>${cfg.sessions[id].emoji} ${esc(cfg.sessions[id].name)}</span><b>${doneToday.includes(id) ? '✅ zrobione' : '— jeszcze nie'}</b></div>`).join('')}
      <div class="row"><span>📐 Matematyka na spokojnie</span><b>${st.practice[U.dayKey()] || 0} / ${KS.practiceGoal()}</b></div>
      <h3>Ostatnie 7 dni</h3>
      <table class="week"><tr><th>Dzień</th><th>Treningi</th><th>Quiz</th><th>📐</th><th>Sen</th><th>Pkt</th></tr>
        ${days.map((d) => {
          const k = U.dayKey(d);
          const b = st.byDay[k] || { sessions: [], quizC: 0, quizT: 0, points: 0 };
          const plan = KS.game.todaySessions(d);
          return `<tr><td>${U.fmtDate(k)}</td><td>${plan.map((id) => (b.sessions.includes(id) ? cfg.sessions[id].emoji : '·')).join(' ')}${b.sessions.filter((x) => !plan.includes(x)).map(() => ' ➕').join('')}</td>
            <td>${b.quizT ? Math.round((b.quizC / b.quizT) * 100) + '%' : '–'}</td>
            <td>${KS.practiceGoal() || st.practice[k] ? `${st.practice[k] || 0}/${KS.practiceGoal()}` : '–'}</td>
            <td>${st.sleep[k] ? `${st.sleep[k].onTime ? '😴' : '🥱'} ${st.sleep[k].time}` : '–'}</td>
            <td>${(b.points + (st.sleep[k] ? st.sleep[k].points : 0)) || '–'}</td></tr>`;
        }).join('')}
      </table>
      <h3>Bonus od rodzica</h3>
      <div class="card form-row">
        <input id="bonus-amt" class="input" type="number" inputmode="numeric" placeholder="np. 50" style="max-width:90px">
        <input id="bonus-why" class="input" placeholder="Za co? (np. świetny mecz)">
        <button class="btn primary" onclick="KS.act.bonus()">Dodaj</button>
      </div>
      <p class="muted small">Możesz też wpisać liczbę ujemną, żeby odjąć punkty.</p>
      <h3>Ostatnia aktywność</h3>
      ${recent.map((e) => `<div class="row"><span>${evText(e)}</span><span class="muted small">${new Date(e.created_at).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>`).join('') || '<p class="muted">Brak aktywności.</p>'}
      <p class="muted small center">${KS.sync.enabled && KS.store.s.family !== 'local' ? `Synchronizacja: ${KS.store.s.lastSync ? new Date(KS.store.s.lastSync).toLocaleTimeString('pl-PL') : '—'} <button class="btn small ghost" onclick="KS.act.syncNow()">🔄</button>` : 'Tryb lokalny (bez synchronizacji)'}</p>
    `;
    return shell(content, 'p-dash');
  };

  KS.act.resolve = async function (requestId, approved) {
    KS.store.addEvent('redeem_resolve', { requestId, approved });
    KS.app.toast(approved ? 'Nagroda zatwierdzona ✅' : 'Odrzucono');
    KS.app.render();
  };
  KS.act.bonus = function () {
    const amt = parseInt(document.getElementById('bonus-amt').value, 10);
    const why = document.getElementById('bonus-why').value.trim();
    if (!amt) return KS.app.toast('Wpisz liczbę punktów');
    KS.store.addEvent('points_adjust', { amount: amt, reason: why || 'bonus od rodzica' });
    KS.app.toast(`Dodano ${amt} pkt`);
    KS.app.render();
  };
  KS.act.syncNow = async function () {
    await KS.sync.run();
    KS.app.render();
    KS.app.toast('Zsynchronizowano 🔄');
  };

  // ---------- PLANY ----------
  KS.views['p-plans'] = function () {
    const cfg = KS.store.config;
    const content = `
      <h1>Plany treningów</h1>
      <p class="muted">Dni powszednie: ${cfg.schedule.weekday.map((id) => cfg.sessions[id] && cfg.sessions[id].name).filter(Boolean).join(' + ')}<br>
      Weekend: ${cfg.schedule.weekend.map((id) => cfg.sessions[id] && cfg.sessions[id].name).filter(Boolean).join(' + ')}</p>
      ${Object.values(cfg.sessions).map((s) => `
        <button class="card session" onclick="KS.parent.edit('${s.id}')">
          <span class="s-emoji">${s.emoji}</span>
          <span class="s-body"><b>${esc(s.name)}</b><span class="muted small">~${KS.sessionMinutes(s)} min · ${s.steps.filter((x) => x.ex).length} ćwiczeń · bonus ${s.bonus} pkt</span></span>
          <span class="s-go">✏️</span></button>`).join('')}
    `;
    return shell(content, 'p-plans');
  };

  KS.parent = {
    draft: null,
    edit(id) {
      this.draft = U.clone(KS.store.config.sessions[id]);
      KS.app.go('p-plan-edit');
    },
    move(i, d) {
      const s = this.draft.steps;
      const j = i + d;
      if (j < 0 || j >= s.length) return;
      [s[i], s[j]] = [s[j], s[i]];
      KS.app.render();
    },
    remove(i) {
      this.draft.steps.splice(i, 1);
      KS.app.render();
    },
    dup(i) {
      this.draft.steps.splice(i + 1, 0, U.clone(this.draft.steps[i]));
      KS.app.render();
    },
    setVal(i, v) {
      const st = this.draft.steps[i];
      const n = Math.max(1, parseInt(v, 10) || 1);
      if (st.rest != null) st.rest = n;
      else if (st.quiz != null) st.quiz = n;
      else if (st.t != null) st.t = n;
      else st.r = n;
      const est = document.getElementById('est');
      if (est) est.textContent = KS.sessionMinutes(this.draft);
    },
    setField(k, v) {
      this.draft[k] = k === 'bonus' ? Math.max(0, parseInt(v, 10) || 0) : v;
    },
    add() {
      const ex = document.getElementById('add-ex').value;
      const mode = document.getElementById('add-mode').value;
      const val = Math.max(1, parseInt(document.getElementById('add-val').value, 10) || 1);
      let step;
      if (ex === '__rest') step = { rest: val };
      else if (ex === '__quiz') step = { quiz: val };
      else step = mode === 't' ? { ex, t: val } : { ex, r: val };
      this.draft.steps.push(step);
      KS.app.render();
      setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 50);
    },
    save() {
      const cfg = U.clone(KS.store.config);
      cfg.sessions[this.draft.id] = this.draft;
      KS.store.setConfig(cfg);
      KS.app.toast('Zapisano plan ✅');
      KS.app.go('p-plans');
    },
    restore() {
      if (!confirm('Przywrócić domyślny plan? Twoje zmiany w tym treningu zostaną utracone.')) return;
      this.draft = U.clone(KS.DEFAULT_SESSIONS[this.draft.id]);
      KS.app.render();
    },
  };

  KS.views['p-plan-edit'] = function () {
    const d = KS.parent.draft;
    if (!d) return KS.views['p-plans']();
    const rows = d.steps.map((st, i) => {
      let label, val, unit;
      if (st.rest != null) { label = '😮‍💨 Przerwa'; val = st.rest; unit = 's'; }
      else if (st.quiz != null) { label = '🧠 Quiz'; val = st.quiz; unit = 'pyt.'; }
      else {
        const ex = KS.EXERCISES[st.ex] || { name: st.ex, emoji: '❓' };
        label = `${KS.figure.svg(st.ex, '', true)}<span>${esc(ex.name)}${ex.sides ? ' <small class="muted">/stronę</small>' : ''}</span>`;
        val = st.t != null ? st.t : st.r;
        unit = st.t != null ? 's' : '×';
      }
      return `<div class="step-row ${st.rest != null ? 'is-rest' : ''}">
        <span class="step-name">${label}</span>
        <input class="input num" type="number" inputmode="numeric" value="${val}" onchange="KS.parent.setVal(${i}, this.value)"><span class="unit">${unit}</span>
        <span class="step-btns"><button onclick="KS.parent.move(${i},-1)">↑</button><button onclick="KS.parent.move(${i},1)">↓</button><button onclick="KS.parent.dup(${i})">⧉</button><button class="del" onclick="KS.parent.remove(${i})">✕</button></span>
      </div>`;
    });
    const groups = {};
    for (const [id, ex] of Object.entries(KS.EXERCISES)) (groups[ex.cat] = groups[ex.cat] || []).push([id, ex]);
    const content = `
      <header class="bar-head"><button class="icon-btn" onclick="KS.app.go('p-plans')">←</button><b>Edycja planu</b><span></span></header>
      <div class="card form">
        <label>Nazwa <input class="input" value="${esc(d.name)}" onchange="KS.parent.setField('name', this.value)"></label>
        <div class="form-row">
          <label>Emoji <input class="input" value="${esc(d.emoji)}" style="max-width:70px" onchange="KS.parent.setField('emoji', this.value)"></label>
          <label>Bonus pkt <input class="input" type="number" value="${d.bonus}" style="max-width:90px" onchange="KS.parent.setField('bonus', this.value)"></label>
        </div>
        <label>Opis <input class="input" value="${esc(d.desc || '')}" onchange="KS.parent.setField('desc', this.value)"></label>
        <p class="muted">Szacowany czas: <b id="est">${KS.sessionMinutes(d)}</b> min</p>
      </div>
      <div class="steps">${rows.join('')}</div>
      <div class="card form">
        <b>Dodaj krok</b>
        <select id="add-ex" class="input" onchange="KS.act.addExChanged(this.value)">
          <option value="__rest">😮‍💨 Przerwa</option><option value="__quiz">🧠 Quiz</option>
          ${Object.entries(groups).map(([cat, list]) => `<optgroup label="${esc(KS.CATEGORIES[cat])}">${list.map(([id, ex]) => `<option value="${id}">${ex.emoji} ${esc(ex.name)}</option>`).join('')}</optgroup>`).join('')}
        </select>
        <div class="form-row">
          <select id="add-mode" class="input" disabled><option value="t">na czas (sek.)</option><option value="r">powtórzenia</option></select>
          <input id="add-val" class="input num" type="number" inputmode="numeric" value="30">
          <button class="btn primary" onclick="KS.parent.add()">Dodaj</button>
        </div>
      </div>
      <div class="sticky-actions">
        <button class="btn ghost" onclick="KS.parent.restore()">Przywróć domyślny</button>
        <button class="btn primary big" onclick="KS.parent.save()">Zapisz plan</button>
      </div>`;
    return shell(content, 'p-plans');
  };
  KS.act.addExChanged = function (v) {
    const mode = document.getElementById('add-mode');
    const val = document.getElementById('add-val');
    if (v === '__rest') { mode.disabled = true; val.value = 30; }
    else if (v === '__quiz') { mode.disabled = true; val.value = 5; }
    else {
      mode.disabled = false;
      const ex = KS.EXERCISES[v];
      mode.value = ex.spr ? 'r' : 't';
      val.value = ex.spr ? 10 : 30;
    }
  };

  // ---------- NAGRODY ----------
  KS.views['p-rewards'] = function () {
    const cfg = KS.store.config;
    const st = KS.game.stats();
    const statusTxt = { pending: '⏳ czeka', approved: '✅ zatwierdzona', rejected: '❌ odrzucona' };
    const content = `
      <h1>Nagrody</h1>
      <p class="muted">Średnio za dzień treningów syn zdobywa ok. 200–250 pkt. Ustaw ceny tak, żeby nagroda była osiągalna, ale trzeba było na nią zapracować.</p>
      ${cfg.rewards.map((r, i) => `
        <div class="card form-row reward-edit">
          <input class="input" style="max-width:56px" value="${esc(r.emoji)}" onchange="KS.act.rewardSet(${i}, 'emoji', this.value)">
          <input class="input" value="${esc(r.name)}" onchange="KS.act.rewardSet(${i}, 'name', this.value)">
          <input class="input num" type="number" inputmode="numeric" value="${r.cost}" onchange="KS.act.rewardSet(${i}, 'cost', this.value)">
          <button class="btn small" onclick="KS.act.rewardDel(${i})">✕</button>
        </div>`).join('')}
      <button class="btn" onclick="KS.act.rewardAdd()">➕ Dodaj nagrodę</button>
      ${st.redemptions.length ? `<h3>Historia wymian</h3>${st.redemptions.map((r) => `
        <div class="row"><span>${r.emoji || '🎁'} ${esc(r.name)} <small class="muted">${r.cost} pkt</small></span>
        ${r.status === 'pending' ? `<span><button class="btn primary small" onclick="KS.act.resolve('${r.id}', true)">Tak</button> <button class="btn small" onclick="KS.act.resolve('${r.id}', false)">Nie</button></span>` : `<span class="muted small">${statusTxt[r.status]}</span>`}</div>`).join('')}` : ''}
    `;
    return shell(content, 'p-rewards');
  };
  function editRewards(fn) {
    const cfg = U.clone(KS.store.config);
    fn(cfg.rewards);
    KS.store.setConfig(cfg);
  }
  KS.act.rewardSet = (i, k, v) => editRewards((r) => { r[i][k] = k === 'cost' ? Math.max(1, parseInt(v, 10) || 1) : v; });
  KS.act.rewardDel = (i) => {
    if (!confirm('Usunąć tę nagrodę?')) return;
    editRewards((r) => r.splice(i, 1));
    KS.app.render();
  };
  KS.act.rewardAdd = () => {
    editRewards((r) => r.push({ id: 'r_' + U.uid().slice(0, 8), emoji: '🎁', name: 'Nowa nagroda', cost: 500 }));
    KS.app.render();
  };

  // ---------- USTAWIENIA ----------
  KS.views['p-settings'] = function () {
    const cfg = KS.store.config;
    const s = KS.store.s;
    const r = cfg.settings.reminders;
    const bt = KS.sleep.cfg();
    const synced = KS.sync.enabled && s.family && s.family !== 'local';
    const words = (cfg.englishWords || []).map((w) => `${w.en} - ${w.pl}`).join('\n');
    const content = `
      <h1>Ustawienia</h1>
      <div class="card form">
        <label>Imię syna <input id="set-name" class="input" value="${esc(cfg.childName)}"></label>
      </div>
      <h3>Przypomnienia 🔔</h3>
      <div class="card form">
        <label class="check"><input id="set-rem" type="checkbox" ${r.enabled ? 'checked' : ''}> Wysyłaj przypomnienia na telefon syna</label>
        <div class="form-row">
          <label>Rano <input id="set-rm" class="input" type="time" value="${r.morning}"></label>
          <label>Wieczór <input id="set-re" class="input" type="time" value="${r.evening}"></label>
          <label>Weekend <input id="set-rw" class="input" type="time" value="${r.weekend}"></label>
        </div>
        <p class="muted small">Przypomnienie nie przyjdzie, jeśli trening jest już zrobiony.</p>
      </div>
      <h3>Pora snu 🌙</h3>
      <div class="card form">
        <label class="check"><input id="set-bt" type="checkbox" ${bt.enabled ? 'checked' : ''}> Punkty za chodzenie spać o czasie</label>
        <div class="form-row">
          <label>Noc przed szkołą (nd–czw) od <input id="set-bt-wd1" class="input" type="time" value="${bt.weekday.from}"></label>
          <label>do <input id="set-bt-wd2" class="input" type="time" value="${bt.weekday.to}"></label>
        </div>
        <div class="form-row">
          <label>Noc weekendowa (pt–sob) od <input id="set-bt-we1" class="input" type="time" value="${bt.weekend.from}"></label>
          <label>do <input id="set-bt-we2" class="input" type="time" value="${bt.weekend.to}"></label>
        </div>
        <div class="form-row">
          <label>Punkty za noc <input id="set-bt-pts" class="input num" type="number" value="${bt.points}"></label>
          <label>Bonus za 7 nocy z rzędu <input id="set-bt-bonus" class="input num" type="number" value="${bt.streakBonus}"></label>
        </div>
        <p class="muted small">Syn klika „Idę spać” w aplikacji. Punkty dostaje, gdy kliknie w oknie snu (lub do ${bt.early} min wcześniej). Po czasie godzina się zapisuje, ale bez punktów. Przypomnienie przychodzi na początku okna.</p>
      </div>
      <h3>Quizy 🧠</h3>
      <div class="card form">
        ${Object.entries(KS.SUBJECTS).map(([k, S]) => `<label class="check"><input type="checkbox" class="set-subj" value="${k}" ${KS.quizSubjects(cfg).includes(k) ? 'checked' : ''}> ${S.emoji} ${S.name}</label>`).join('')}
        <label>Zadania „Matematyka na spokojnie” dziennie (kąty + zadania z treścią, 0 = wyłączone) <input id="set-practice" class="input num" type="number" min="0" max="10" value="${KS.practiceGoal()}"></label>
        <p class="muted small">Każde zadanie: najpierw przykład rozwiązany krok po kroku, potem podobne zadanie do zrobienia samemu, bez limitu czasu.</p>
        <label>Dzienny limit punktów z dodatkowych quizów <input id="set-cap" class="input num" type="number" value="${cfg.settings.freeQuizDailyCap}"></label>
        <label>Własne słówka z angielskiego (np. z bieżącej lekcji) – jedno w linii: <i>słowo - tłumaczenie</i>
          <textarea id="set-words" class="input" rows="6" placeholder="goalkeeper - bramkarz&#10;to score - strzelić gola">${esc(words)}</textarea></label>
        <p class="muted small">Gdy dodasz min. 4 słówka, połowa pytań z angielskiego będzie z Twojej listy.</p>
      </div>
      <h3>Hasło dnia 💬</h3>
      <div class="card form">
        <label>Własne hasła motywacyjne – jedno w linii (pokazywane co trzeci dzień, w pozostałe – wbudowane)
          <textarea id="set-quotes" class="input" rows="4" placeholder="Jestem z Ciebie dumny – tata">${esc((cfg.customQuotes || []).join("\n"))}</textarea></label>
        <p class="muted small">Dziś syn widzi: „${esc(KS.quoteOfDay(new Date(), cfg.customQuotes))}”</p>
      </div>
      <button class="btn primary big" onclick="KS.act.saveSettings()">Zapisz ustawienia</button>

      <h3>Rodzina i synchronizacja</h3>
      <div class="card">
        ${synced ? `<p>Kod rodziny: <b class="code">${esc(s.family)}</b></p>
          <p class="muted small">Na telefonie syna: otwórz aplikację z ekranu głównego → „Jestem synem” → wpisz ten kod.</p>
          <p class="muted small">Ostatnia synchronizacja: ${s.lastSync ? new Date(s.lastSync).toLocaleString('pl-PL') : '—'}</p>
          <button class="btn" onclick="KS.act.syncNow()">🔄 Synchronizuj teraz</button>`
          : '<p class="muted">Tryb lokalny – dane są tylko na tym urządzeniu. Aby połączyć telefon rodzica i syna, skonfiguruj Supabase (patrz INSTRUKCJA.md).</p>'}
      </div>
      ${s.role === 'parent' ? `<h3>Powiadomienia dla rodzica</h3>${KS.push.cardHtml('parent', true)}` : ''}
      <h3>PIN rodzica</h3>
      <div class="card form-row">
        <input id="pin-old" class="input" type="password" inputmode="numeric" placeholder="Obecny PIN">
        <input id="pin-new" class="input" type="password" inputmode="numeric" placeholder="Nowy PIN">
        <button class="btn" onclick="KS.act.changePin()">Zmień</button>
      </div>
      <h3>Strefa zagrożenia</h3>
      <button class="btn danger" onclick="KS.act.resetDevice()">Odłącz to urządzenie</button>
      <p class="muted small">${synced ? 'Dane w chmurze zostaną. Możesz potem dołączyć ponownie kodem rodziny.' : 'Uwaga: w trybie lokalnym usunie to wszystkie dane!'}</p>
      <p class="muted small center">KickStart v${window.KICKSTART_VERSION}</p>
    `;
    return shell(content, 'p-settings');
  };

  KS.act.saveSettings = function () {
    const cfg = U.clone(KS.store.config);
    cfg.childName = document.getElementById('set-name').value.trim() || 'Piłkarz';
    cfg.settings.reminders = {
      enabled: document.getElementById('set-rem').checked,
      morning: document.getElementById('set-rm').value || '07:00',
      evening: document.getElementById('set-re').value || '18:00',
      weekend: document.getElementById('set-rw').value || '10:00',
    };
    const subs = [...document.querySelectorAll('.set-subj')].filter((x) => x.checked).map((x) => x.value);
    if (!subs.length) return KS.app.toast('Wybierz przynajmniej jeden przedmiot');
    cfg.settings.quizSubjects = subs;
    cfg.settings.mathPractice = Math.min(10, Math.max(0, parseInt(document.getElementById('set-practice').value, 10) || 0));
    cfg.settings.freeQuizDailyCap = Math.max(0, parseInt(document.getElementById('set-cap').value, 10) || 0);
    cfg.englishWords = document.getElementById('set-words').value
      .split('\n')
      .map((l) => l.split(/\s+[-–=:]\s+/))
      .filter((p) => p.length >= 2 && p[0].trim() && p[1].trim())
      .map((p) => ({ en: p[0].trim(), pl: p.slice(1).join(' - ').trim() }));
    const v = (id, d) => document.getElementById(id).value || d;
    cfg.settings.bedtime = Object.assign({}, KS.sleep.cfg(), {
      enabled: document.getElementById('set-bt').checked,
      weekday: { from: v('set-bt-wd1', '22:00'), to: v('set-bt-wd2', '22:30') },
      weekend: { from: v('set-bt-we1', '23:00'), to: v('set-bt-we2', '23:30') },
      points: Math.max(0, parseInt(v('set-bt-pts', '20'), 10) || 0),
      streakBonus: Math.max(0, parseInt(v('set-bt-bonus', '50'), 10) || 0),
    });
    cfg.customQuotes = document.getElementById("set-quotes").value.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 100);
    KS.store.setConfig(cfg);
    KS.app.toast('Zapisano ✅');
    KS.app.render();
  };

  KS.act.changePin = async function () {
    const o = document.getElementById('pin-old').value.trim();
    const n = document.getElementById('pin-new').value.trim();
    if (!/^\d{4,8}$/.test(n)) return KS.app.toast('Nowy PIN: 4–8 cyfr');
    const s = KS.store.s;
    if (KS.sync.enabled && s.family !== 'local') {
      try {
        const r = await KS.sync.rpc('change_pin', { p_code: s.family, p_old: o, p_new: n });
        if (!r || !r.ok) return KS.app.toast(r && r.error === 'locked' ? 'Za dużo prób – spróbuj za 15 min' : 'Zły obecny PIN');
      } catch (e) {
        return KS.app.toast('Brak połączenia');
      }
      if (s.role === 'parent') s.pin = n;
      if (KS.app.tempPin) KS.app.tempPin = n;
    } else {
      if (o !== s.pin) return KS.app.toast('Zły obecny PIN');
      s.pin = n;
    }
    KS.store.save();
    KS.app.toast('PIN zmieniony ✅');
    KS.app.render();
  };

  KS.act.resetDevice = function () {
    const local = !(KS.sync.enabled && KS.store.s.family !== 'local');
    if (!confirm(local ? 'Na pewno? Wszystkie dane z tego urządzenia zostaną usunięte.' : 'Odłączyć to urządzenie od rodziny?')) return;
    if (local && !confirm('Tej operacji nie da się cofnąć. Usunąć wszystkie postępy?')) return;
    KS.store.reset();
    KS.app.tempPin = null;
    KS.app.go('welcome');
  };
})();
