/* KickStart – nawigacja, wdrożenie (onboarding), PIN rodzica, powiadomienia push, start */
(function () {
  const KS = (window.KS = window.KS || {});
  const U = KS.util;
  const esc = U.esc;
  const CFG = window.KICKSTART_CONFIG || {};
  const PARENT_VIEWS = ['p-dash', 'p-plans', 'p-plan-edit', 'p-rewards', 'p-settings'];

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  KS.app = {
    view: 'home',
    params: {},
    tempPin: null, // PIN rodzica odblokowany na telefonie syna (tylko w pamięci)

    get parentOK() {
      const s = KS.store.s;
      return s.role === 'parent' || !!this.tempPin;
    },

    go(view, params) {
      if (PARENT_VIEWS.includes(view) && !this.parentOK) return this.askParent(view);
      this.view = view;
      this.params = params || {};
      this.render();
      window.scrollTo(0, 0);
    },

    render() {
      const root = document.getElementById('app');
      const fn = KS.views[this.view] || KS.views.home;
      root.innerHTML = fn(this.params);
    },

    onDataChanged() {
      if (['player', 'quiz', 'summary', 'practice', 'practiceDone', 'p-plan-edit'].includes(this.view)) return;
      const a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) return;
      this.render();
    },

    toast(msg) {
      const t = document.createElement('div');
      t.className = 'toast';
      t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(() => t.classList.add('show'), 10);
      setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
    },

    modal(html) {
      this.closeModal();
      const m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = `<div class="modal-box">${html}</div>`;
      m.addEventListener('click', (e) => { if (e.target === m) this.closeModal(); });
      document.body.appendChild(m);
      const inp = m.querySelector('input');
      if (inp) setTimeout(() => inp.focus(), 50);
    },
    closeModal() {
      document.querySelectorAll('.modal').forEach((m) => m.remove());
    },

    askParent(target) {
      if (this.parentOK) return this.go(typeof target === 'string' ? target : 'p-dash');
      this._target = typeof target === 'string' ? target : 'p-dash';
      this.modal(`<h2>🔒 Tryb rodzica</h2><p class="muted">Wpisz PIN rodzica</p>
        <input id="pin-in" class="input big-num" type="password" inputmode="numeric" autocomplete="off" onkeydown="if(event.key==='Enter')KS.app.checkPin()">
        <div class="form-row"><button class="btn ghost" onclick="KS.app.closeModal()">Anuluj</button>
        <button class="btn primary" onclick="KS.app.checkPin()">Wejdź</button></div><p id="pin-err" class="err"></p>`);
    },

    async checkPin() {
      const pin = document.getElementById('pin-in').value.trim();
      const s = KS.store.s;
      const err = document.getElementById('pin-err');
      let ok = false;
      if (KS.sync.enabled && s.family && s.family !== 'local') {
        try {
          const r = await KS.sync.rpc('check_pin', { p_code: s.family, p_pin: pin });
          ok = r && r.ok;
          if (r && r.error === 'locked') { err.textContent = 'Za dużo prób. Spróbuj za 15 minut.'; return; }
        } catch (e) {
          err.textContent = 'Brak internetu – nie mogę sprawdzić PIN-u.';
          return;
        }
      } else ok = pin && pin === s.pin;
      if (!ok) { err.textContent = 'Zły PIN'; return; }
      this.tempPin = pin;
      this.closeModal();
      this.go(this._target || 'p-dash');
    },

    exitParent() {
      KS.sync.run();
      this.tempPin = null;
      this.go('home');
    },
  };

  // ---------- WDROŻENIE ----------
  function installHint() {
    if (!isIOS || isStandalone) return '';
    return `<div class="card note">📲 <b>Najpierw zainstaluj aplikację:</b> w Safari stuknij <b>Udostępnij</b> (kwadrat ze strzałką) → <b>Do ekranu początkowego</b>. Potem otwórz KickStart z ikony na ekranie i dopiero tam przejdź konfigurację.</div>`;
  }

  KS.views.welcome = function () {
    const synced = KS.sync.enabled;
    return `<main class="page focus center welcome">
      ${KS.figure.svg('juggling')}
      <h1>KickStart</h1>
      <p class="muted">Codzienny trening i quizy dla młodego piłkarza</p>
      ${installHint()}
      ${synced ? `
        <h3>Kto korzysta z tego telefonu?</h3>
        <button class="btn primary huge" onclick="KS.app.go('join')">⚽ Jestem synem – trenuję</button>
        <button class="btn big" onclick="KS.app.go('create')">👨 Jestem rodzicem</button>`
        : `
        <div class="card note">Tryb lokalny: wszystko na tym jednym urządzeniu. Rodzic wchodzi do swojego panelu PIN-em.</div>
        <button class="btn primary huge" onclick="KS.app.go('create')">Zaczynamy ➜</button>`}
    </main>`;
  };

  KS.views.join = function () {
    const pre = new URLSearchParams(location.search).get('rodzina') || '';
    return `<main class="page focus">
      <header class="bar-head"><button class="icon-btn" onclick="KS.app.go('welcome')">←</button><b>Dołącz do drużyny</b><span></span></header>
      <div class="center">
        <div class="logo">🔑</div>
        <p>Poproś rodzica o <b>kod rodziny</b> – znajdzie go w swojej aplikacji w Ustawieniach.</p>
        <input id="join-code" class="input big-num code" maxlength="8" autocapitalize="characters" autocomplete="off" value="${esc(pre)}" placeholder="KOD">
        <button class="btn primary big" onclick="KS.act.join()">Dołącz ➜</button>
        <p id="join-err" class="err"></p>
      </div></main>`;
  };

  KS.views.create = function () {
    const synced = KS.sync.enabled;
    return `<main class="page focus">
      <header class="bar-head"><button class="icon-btn" onclick="KS.app.go('welcome')">←</button><b>${synced ? 'Panel rodzica' : 'Konfiguracja'}</b><span></span></header>
      ${synced ? `<div class="seg"><button class="${KS.app.params.second ? '' : 'on'}" onclick="KS.app.go('create')">Nowa rodzina</button>
        <button class="${KS.app.params.second ? 'on' : ''}" onclick="KS.app.go('create',{second:true})">Mam już kod</button></div>` : ''}
      ${KS.app.params.second ? `
        <div class="card form">
          <p class="muted">Dołącz jako drugi rodzic (np. mama i tata na swoich telefonach).</p>
          <label>Kod rodziny <input id="c-code" class="input code" autocapitalize="characters"></label>
          <label>PIN rodzica <input id="c-pin" class="input" type="password" inputmode="numeric"></label>
          <button class="btn primary big" onclick="KS.act.joinParent()">Połącz ➜</button><p id="c-err" class="err"></p>
        </div>` : `
        <div class="card form">
          <label>Imię syna <input id="c-name" class="input" placeholder="np. Kuba"></label>
          <label>PIN rodzica (4–8 cyfr) <input id="c-pin" class="input" type="password" inputmode="numeric" autocomplete="new-password"></label>
          <label>Powtórz PIN <input id="c-pin2" class="input" type="password" inputmode="numeric" autocomplete="new-password"></label>
          <p class="muted small">PIN chroni plany i nagrody – syn go nie powinien znać. 😉</p>
          <button class="btn primary big" onclick="KS.act.create()">${synced ? 'Załóż rodzinę ➜' : 'Gotowe ➜'}</button><p id="c-err" class="err"></p>
        </div>`}
    </main>`;
  };

  KS.views.created = function () {
    const code = KS.store.s.family;
    return `<main class="page focus center">
      <div class="logo">🎉</div><h1>Rodzina założona!</h1>
      <p>Kod rodziny:</p><div class="code huge-code">${esc(code)}</div>
      <div class="card note left">
        <b>Teraz na iPhonie syna:</b>
        <ol><li>Otwórz w Safari adres aplikacji: <br><code>${esc(location.origin + location.pathname)}</code></li>
        <li>Udostępnij → <b>Do ekranu początkowego</b></li>
        <li>Otwórz KickStart z ikony → <b>Jestem synem</b> → wpisz kod <b>${esc(code)}</b></li>
        <li>Stuknij <b>🔔 Włącz przypomnienia</b> na ekranie głównym</li></ol>
      </div>
      <button class="btn primary big" onclick="KS.app.go('p-dash')">Przejdź do panelu ➜</button>
    </main>`;
  };

  KS.act.join = async function () {
    const code = document.getElementById('join-code').value.trim().toUpperCase();
    const err = document.getElementById('join-err');
    if (code.length < 6) { err.textContent = 'Kod ma 8 znaków'; return; }
    err.textContent = 'Łączę…';
    try {
      const r = await KS.sync.rpc('get_family', { p_code: code });
      if (!r || !r.ok) { err.textContent = 'Nie znam takiego kodu. Sprawdź z rodzicem.'; return; }
      const s = KS.store.s;
      Object.assign(s, { role: 'child', family: code, config: r.config, configUpdatedAt: r.updated_at, configDirty: false, events: [], outbox: [], lastSeq: 0, pin: null });
      KS.store.save();
      await KS.sync.run();
      KS.app.go('home');
      KS.app.toast(`Witaj w drużynie, ${KS.store.config.childName}! ⚽`);
    } catch (e) {
      err.textContent = 'Brak połączenia z internetem.';
    }
  };

  KS.act.create = async function () {
    const name = document.getElementById('c-name').value.trim();
    const pin = document.getElementById('c-pin').value.trim();
    const pin2 = document.getElementById('c-pin2').value.trim();
    const err = document.getElementById('c-err');
    if (!name) { err.textContent = 'Wpisz imię syna'; return; }
    if (!/^\d{4,8}$/.test(pin)) { err.textContent = 'PIN musi mieć 4–8 cyfr'; return; }
    if (pin !== pin2) { err.textContent = 'PIN-y się różnią'; return; }
    const cfg = KS.defaultConfig();
    cfg.childName = name;
    const s = KS.store.s;
    if (!KS.sync.enabled) {
      Object.assign(s, { role: 'child', family: 'local', pin, config: cfg, configDirty: false });
      KS.store.save();
      KS.app.go('home');
      return;
    }
    err.textContent = 'Zakładam…';
    try {
      const r = await KS.sync.rpc('create_family', { p_pin: pin, p_config: cfg });
      if (!r || !r.ok) { err.textContent = 'Nie udało się założyć rodziny.'; return; }
      Object.assign(s, { role: 'parent', family: r.code, pin, config: cfg, configUpdatedAt: r.updated_at, configDirty: false, events: [], outbox: [], lastSeq: 0 });
      KS.store.save();
      KS.app.go('created');
    } catch (e) {
      err.textContent = 'Brak połączenia z serwerem.';
    }
  };

  KS.act.joinParent = async function () {
    const code = document.getElementById('c-code').value.trim().toUpperCase();
    const pin = document.getElementById('c-pin').value.trim();
    const err = document.getElementById('c-err');
    err.textContent = 'Sprawdzam…';
    try {
      const r = await KS.sync.rpc('check_pin', { p_code: code, p_pin: pin });
      if (!r || !r.ok) { err.textContent = r && r.error === 'locked' ? 'Za dużo prób, spróbuj za 15 min.' : 'Zły kod lub PIN.'; return; }
      Object.assign(KS.store.s, { role: 'parent', family: code, pin, config: null, configUpdatedAt: null, configDirty: false, events: [], outbox: [], lastSeq: 0 });
      KS.store.save();
      await KS.sync.run();
      KS.app.go('p-dash');
    } catch (e) {
      err.textContent = 'Brak połączenia z serwerem.';
    }
  };

  // ---------- POWIADOMIENIA PUSH ----------
  const b64ToBytes = (b64) => {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  };
  KS.push = {
    get supported() {
      return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    },
    get available() {
      return KS.sync.enabled && !!CFG.VAPID_PUBLIC_KEY && KS.store.s.family && KS.store.s.family !== 'local';
    },
    cardHtml(role, always) {
      if (!this.available) return '';
      const s = KS.store.s;
      if (!always && (s.pushOn || (this.supported && Notification.permission === 'denied'))) return '';
      if (!this.supported) {
        return isIOS && !isStandalone
          ? '<div class="card note">🔔 Przypomnienia działają po dodaniu aplikacji do ekranu początkowego.</div>'
          : '';
      }
      if (always && s.pushOn && Notification.permission === 'granted') {
        return `<div class="card">✅ Powiadomienia włączone na tym urządzeniu. <button class="btn small ghost" onclick="KS.push.enable('${role}')">Odśwież</button></div>`;
      }
      const txt = role === 'parent' ? 'Dostawaj powiadomienia, gdy syn skończy trening lub poprosi o nagrodę.' : 'Telefon przypomni Ci o treningu rano i wieczorem.';
      return `<div class="card push-card"><b>🔔 Włącz ${role === 'parent' ? 'powiadomienia' : 'przypomnienia'}</b><p class="muted small">${txt}</p>
        <button class="btn primary" onclick="KS.push.enable('${role}')">Włącz</button></div>`;
    },
    async enable(role) {
      try {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') return KS.app.toast('Nie zezwolono na powiadomienia (można zmienić w Ustawieniach iPhone’a)');
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(CFG.VAPID_PUBLIC_KEY) });
        const r = await KS.sync.rpc('save_push_sub', { p_code: KS.store.s.family, p_role: role, p_sub: sub.toJSON() });
        if (!r || !r.ok) throw new Error('save_push_sub');
        KS.store.s.pushOn = true;
        KS.store.save();
        KS.app.toast('Powiadomienia włączone 🔔');
        KS.app.render();
      } catch (e) {
        console.warn(e);
        KS.app.toast('Nie udało się włączyć powiadomień');
      }
    },
  };

  // ---------- START ----------
  function boot() {
    KS.store.load();
    const s = KS.store.s;
    if (!s.role || !s.family) {
      KS.app.view = 'welcome';
      if (new URLSearchParams(location.search).get('rodzina') && KS.sync.enabled) KS.app.view = 'join';
    } else {
      KS.app.view = s.role === 'parent' ? 'p-dash' : 'home';
    }
    KS.app.render();
    KS.sync.run();
    setInterval(() => { if (document.visibilityState === 'visible') KS.sync.run(); }, 60000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        KS.sync.run();
        if (['home', 'p-dash'].includes(KS.app.view)) KS.app.render(); // np. nowy dzień
      }
    });
    window.addEventListener('online', () => KS.sync.run());
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
