/* KickStart – animowane postacie pokazujące ćwiczenia (SVG, bez internetu)
 * Kąty w stopniach: 0 = w dół, 90 = w prawo (przód), 180 = w górę, -90 = w lewo (tył).
 * t – tułów (od bioder do barków), aL/aR – [ramię, przedramię], lL/lR – [udo, łydka], hd – odchylenie głowy,
 * lift – uniesienie nad ziemię, hx – przesunięcie w poziomie, ball – [x względem bioder, y], wall – ściana.
 */
(function () {
  const KS = (window.KS = window.KS || {});
  const L = { torso: 24, neck: 2.5, head: 6.5, ua: 12, fa: 11, th: 16, sh: 16 };
  const GROUND = 90;
  const BASE = { t: 180, aL: [-8, -4], aR: [8, 4], lL: [-2, 0], lR: [2, 0], hd: 0, lift: 0, hx: 0 };
  const P = (o) => Object.assign({}, BASE, o);

  // Pozy wielokrotnego użytku
  const STAND = P({});
  const HANDS_HIPS = { aL: [-40, 30], aR: [40, -30] };
  const SQUAT = P({ t: 145, lL: [78, -18], lR: [82, -14], aL: [95, 95], aR: [90, 90] });
  const SQUAT_HANDS = P({ t: 125, lL: [80, -20], lR: [82, -18], aL: [25, 5], aR: [30, 8] });
  const PUSH_UP = P({ t: 116, lL: [-64, -64], lR: [-64, -64], aR: [0, 0], aL: [3, 3] });
  const PUSH_DOWN = P({ t: 103, lL: [-77, -77], lR: [-77, -77], aR: [-60, 60], aL: [-57, 62] });
  const JUMP_UP = P({ aL: [165, 170], aR: [170, 175], lL: [-4, -2], lR: [4, 2], lift: 9 });
  const RUN_A = P({ lR: [95, 0], lL: [-5, 0], aR: [-40, 30], aL: [50, 140], lift: 2 });
  const RUN_B = P({ lL: [95, 0], lR: [-5, 0], aL: [-40, 30], aR: [50, 140], lift: 2 });
  const PLANK = P({ t: 103, lL: [-77, -77], lR: [-77, -77], aR: [0, 90], aL: [3, 92] });

  const A = {
    arm_circles: { ms: 280, f: [
      P({ aL: [0, 0], aR: [12, 12] }), P({ aL: [90, 90], aR: [102, 102] }),
      P({ aL: [180, 180], aR: [192, 192] }), P({ aL: [270, 270], aR: [282, 282] }),
    ] },
    hip_circles: { ms: 450, f: [
      P({ t: 168, hx: -3, ...HANDS_HIPS }), P({ t: 180, ...HANDS_HIPS, lift: 1 }),
      P({ t: 192, hx: 3, ...HANDS_HIPS }), P({ t: 180, ...HANDS_HIPS }),
    ] },
    leg_swings: { ms: 600, wall: 82, f: [
      P({ lR: [-45, -55], aL: [90, 92], aR: [85, 90] }), P({ lR: [70, 78], aL: [90, 92], aR: [85, 90] }),
    ] },
    leg_swings_side: { ms: 600, f: [
      P({ lR: [-28, -28], aL: [-80, -80], aR: [80, 80] }), P({ lR: [48, 48], aL: [-80, -80], aR: [80, 80] }),
    ] },
    jumping_jacks: { ms: 330, f: [
      P({ aL: [-10, -8], aR: [10, 8], lL: [-4, -4], lR: [4, 4] }),
      P({ aL: [-150, -165], aR: [150, 165], lL: [-22, -20], lR: [22, 20], lift: 3 }),
    ] },
    high_knees: { ms: 250, f: [RUN_A, RUN_B] },
    sprint_in_place: { ms: 160, f: [RUN_A, RUN_B] },
    butt_kicks: { ms: 250, f: [
      P({ lR: [-15, -165], aR: [-30, 40], aL: [40, 140], lift: 2 }),
      P({ lL: [-15, -165], aL: [-30, 40], aR: [40, 140], lift: 2 }),
    ] },
    fast_feet: { ms: 110, f: [
      P({ t: 168, lR: [28, -6], lL: [14, -16], aR: [60, 130], aL: [40, 120], lift: 1 }),
      P({ t: 168, lL: [28, -6], lR: [14, -16], aL: [60, 130], aR: [40, 120], lift: 1 }),
    ] },
    line_hops: { ms: 220, line: true, f: [
      P({ hx: -11, lL: [-6, -4], lR: [6, 4], aL: [-30, -10], aR: [30, 10] }),
      P({ hx: 0, lift: 10, lL: [-35, 15], lR: [35, -15], aL: [-60, -30], aR: [60, 30] }),
      P({ hx: 11, lL: [-6, -4], lR: [6, 4], aL: [-30, -10], aR: [30, 10] }),
      P({ hx: 0, lift: 10, lL: [-35, 15], lR: [35, -15], aL: [-60, -30], aR: [60, 30] }),
    ] },
    skaters: { ms: 300, f: [
      P({ hx: -13, t: 165, lL: [-6, 0], lR: [-38, -60], aL: [45, 45], aR: [-60, -60] }),
      P({ hx: 0, lift: 8, lL: [-15, 0], lR: [15, 0], aL: [-30, -30], aR: [30, 30] }),
      P({ hx: 13, t: 195, lR: [6, 0], lL: [38, 60], aR: [-45, -45], aL: [60, 60] }),
      P({ hx: 0, lift: 8, lL: [-15, 0], lR: [15, 0], aL: [-30, -30], aR: [30, 30] }),
    ] },
    squats: { ms: 850, f: [P({ aL: [20, 30], aR: [25, 35] }), SQUAT] },
    jump_squats: { ms: 380, f: [SQUAT, JUMP_UP, STAND] },
    lunges: { ms: 900, f: [P(HANDS_HIPS), P({ lR: [85, 0], lL: [-15, -95], ...HANDS_HIPS })] },
    pushups: { ms: 800, f: [PUSH_UP, PUSH_DOWN] },
    calf_raises: { ms: 600, f: [STAND, P({ lift: 4, aL: [-6, -2], aR: [6, 2] })] },
    burpees: { ms: 360, f: [STAND, SQUAT_HANDS, PUSH_UP, SQUAT_HANDS, JUMP_UP] },
    mountain_climbers: { ms: 210, f: [
      P({ t: 116, aR: [0, 0], aL: [3, 3], lR: [55, -50], lL: [-64, -64] }),
      P({ t: 116, aR: [0, 0], aL: [3, 3], lL: [55, -50], lR: [-64, -64] }),
    ] },
    plank: { ms: 1400, f: [PLANK, P({ t: 104, lL: [-77, -77], lR: [-77, -77], aR: [0, 90], aL: [3, 92] })] },
    side_plank: { ms: 1400, f: [
      P({ t: 103, lL: [-77, -77], lR: [-77, -77], aR: [0, 90], aL: [175, 175] }),
      P({ t: 101, lL: [-78, -78], lR: [-78, -78], aR: [0, 90], aL: [178, 178] }),
    ] },
    glute_bridge: { ms: 1000, f: [
      P({ t: 88, lL: [-150, 0], lR: [-148, 2], aR: [86, 86], aL: [88, 88] }),
      P({ t: 60, lL: [-105, 5], lR: [-103, 7], aR: [60, 60], aL: [62, 62] }),
    ] },
    dead_bug: { ms: 650, f: [
      P({ t: 90, aR: [180, 180], aL: [178, 178], lR: [180, -90], lL: [178, -88] }),
      P({ t: 90, aR: [100, 100], aL: [178, 178], lR: [180, -90], lL: [-92, -92] }),
      P({ t: 90, aR: [180, 180], aL: [178, 178], lR: [180, -90], lL: [178, -88] }),
      P({ t: 90, aL: [100, 100], aR: [180, 180], lL: [180, -90], lR: [-92, -92] }),
    ] },
    superman: { ms: 900, f: [
      P({ t: 90, aR: [92, 92], aL: [93, 93], lL: [-90, -90], lR: [-90, -90] }),
      P({ t: 96, aR: [112, 112], aL: [113, 113], lL: [-108, -108], lR: [-108, -108], hd: 10 }),
    ] },
    single_leg_balance: { ms: 1200, f: [
      P({ t: 178, lR: [90, 0], aL: [-90, -90], aR: [90, 90] }),
      P({ t: 182, lR: [88, 2], aL: [-88, -88], aR: [92, 92] }),
    ] },
    cat_cow: { ms: 1300, f: [
      P({ t: 108, aR: [0, 0], aL: [2, 2], lR: [0, -90], lL: [2, -88], hd: -55 }),
      P({ t: 112, aR: [0, 0], aL: [2, 2], lR: [0, -90], lL: [2, -88], hd: 35 }),
    ] },
    quad_stretch: { ms: 1500, f: [
      P({ lR: [-5, -170], aR: [-10, -5], aL: [-80, -80] }),
      P({ t: 182, lR: [-7, -170], aR: [-12, -5], aL: [-85, -85] }),
    ] },
    hamstring_stretch: { ms: 1500, f: [
      P({ t: 125, lR: [45, 45], lL: [-12, 8], aR: [55, 45], aL: [50, 40] }),
      P({ t: 115, lR: [45, 45], lL: [-12, 8], aR: [60, 50], aL: [55, 45] }),
    ] },
    calf_stretch: { ms: 1500, wall: 86, f: [
      P({ t: 150, lR: [25, -5], lL: [-25, -25], aR: [105, 105], aL: [108, 108] }),
      P({ t: 145, lR: [28, -3], lL: [-27, -27], aR: [102, 102], aL: [105, 105] }),
    ] },
    hip_flexor_stretch: { ms: 1500, f: [
      P({ lR: [90, 0], lL: [0, -90], aR: [55, 20], aL: [50, 15] }),
      P({ t: 172, hx: 2, lR: [80, -5], lL: [-10, -95], aR: [55, 20], aL: [50, 15] }),
    ] },
    butterfly: { ms: 700, f: [
      P({ lL: [-100, 70], lR: [100, -70], aL: [-35, -10], aR: [35, 10] }),
      P({ lL: [-88, 75], lR: [88, -75], aL: [-30, -5], aR: [30, 5] }),
    ] },
    child_pose: { ms: 2000, f: [
      P({ t: 80, lR: [80, -95], lL: [82, -93], aR: [86, 90], aL: [88, 92], hd: -10 }),
      P({ t: 84, lR: [80, -95], lL: [82, -93], aR: [88, 92], aL: [90, 94], hd: -10 }),
    ] },
    breathing: { ms: 2400, f: [P({}), P({ aL: [-140, -150], aR: [140, 150] })] },
    toe_taps: { ms: 230, f: [
      P({ lR: [40, 0], lL: [0, 0], aR: [-30, 20], aL: [40, 110], lift: 1, ball: [14, 85] }),
      P({ lL: [40, 0], lR: [0, 0], aL: [-30, 20], aR: [40, 110], lift: 1, ball: [14, 85] }),
    ] },
    sole_rolls: { ms: 500, f: [
      P({ lR: [12, 0], aL: [-30, -20], aR: [30, 20], ball: [6, 85] }),
      P({ lR: [42, 10], aL: [-30, -20], aR: [30, 20], ball: [18, 85] }),
    ] },
    juggling: { ms: 300, f: [
      P({ lR: [65, 25], aL: [-60, -40], aR: [50, 60], ball: [20, 52] }),
      P({ lR: [25, 0], aL: [-50, -40], aR: [40, 60], ball: [18, 22] }),
      P({ lR: [25, 0], aL: [-50, -40], aR: [40, 60], ball: [19, 50] }),
    ] },
    dribble_slalom: { ms: 260, f: [
      P({ t: 170, lR: [50, -10], lL: [-15, -10], aR: [-35, 20], aL: [45, 110], lift: 2, ball: [24, 85] }),
      P({ t: 170, lL: [50, -10], lR: [-15, -10], aL: [-35, 20], aR: [45, 110], lift: 2, ball: [28, 85] }),
    ] },
    wall_passes: { ms: 320, wall: 94, f: [
      P({ lR: [-40, -70], aL: [40, 60], aR: [-40, -20], ball: [16, 85] }),
      P({ lR: [55, 45], aL: [-40, -20], aR: [40, 60], ball: [24, 85] }),
      P({ lR: [10, 0], ball: [38, 85] }),
    ] },
  };
  KS.ANIMS = A;

  // ---------- obliczenia ----------
  const rad = Math.PI / 180;
  const dir = (a, len) => [Math.sin(a * rad) * len, Math.cos(a * rad) * len];
  const add = (p, v) => [p[0] + v[0], p[1] + v[1]];

  function joints(p) {
    const hip = [0, 0];
    const sh = add(hip, dir(p.t, L.torso));
    const head = add(sh, dir(p.t + p.hd, L.neck + L.head));
    const eL = add(sh, dir(p.aL[0], L.ua)), hL = add(eL, dir(p.aL[1], L.fa));
    const eR = add(sh, dir(p.aR[0], L.ua)), hR = add(eR, dir(p.aR[1], L.fa));
    const kL = add(hip, dir(p.lL[0], L.th)), fL = add(kL, dir(p.lL[1], L.sh));
    const kR = add(hip, dir(p.lR[0], L.th)), fR = add(kR, dir(p.lR[1], L.sh));
    return { hip, sh, head, eL, hL, eR, hR, kL, fL, kR, fR };
  }

  function place(p, cx) {
    const j = joints(p);
    let maxY = -1e9;
    for (const k of ['hip', 'sh', 'eL', 'hL', 'eR', 'hR', 'kL', 'fL', 'kR', 'fR']) maxY = Math.max(maxY, j[k][1]);
    maxY = Math.max(maxY, j.head[1] + L.head);
    const dy = GROUND - 1.5 - (p.lift || 0) - maxY;
    const dx = cx + (p.hx || 0);
    for (const k in j) j[k] = [j[k][0] + dx, j[k][1] + dy];
    j.dx = dx;
    return j;
  }

  function centerOf(anim) {
    if (anim._cx != null) return anim._cx;
    let minX = 1e9, maxX = -1e9;
    for (const f of anim.f) {
      const j = joints(f);
      for (const k in j) { minX = Math.min(minX, j[k][0]); maxX = Math.max(maxX, j[k][0]); }
    }
    anim._cx = 50 - (minX + maxX) / 2;
    return anim._cx;
  }

  const lerpA = (a, b, u) => a + ((((b - a + 540) % 360) - 180) * u);
  function lerpPose(a, b, u) {
    const o = {};
    for (const k in a) {
      if (Array.isArray(a[k])) o[k] = a[k].map((v, i) => (k === 'ball' ? v + (b[k][i] - v) * u : lerpA(v, b[k][i], u)));
      else if (k === 't' || k === 'hd') o[k] = lerpA(a[k], b[k], u);
      else o[k] = a[k] + ((b[k] || 0) - a[k]) * u;
    }
    if (!a.ball && b.ball) o.ball = b.ball;
    return o;
  }

  function poseAt(anim, time) {
    const n = anim.f.length;
    const pos = (time / anim.ms) % n;
    const i = Math.floor(pos);
    const u = 0.5 - 0.5 * Math.cos(Math.PI * (pos - i));
    return lerpPose(anim.f[i], anim.f[(i + 1) % n], u);
  }

  // ---------- rysowanie ----------
  const seg = (cls, a, b) => `<line class="${cls}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`;

  function inner(anim, pose) {
    const j = place(pose, centerOf(anim));
    let s = '';
    if (anim.wall) s += `<rect class="fg-wall" x="${anim.wall}" y="20" width="5" height="${GROUND - 20}" rx="1"/>`;
    if (anim.line) s += `<line class="fg-line" x1="50" y1="${GROUND - 1}" x2="50" y2="${GROUND + 2}"/>`;
    s += seg('fg-far', j.sh, j.eL) + seg('fg-far', j.eL, j.hL);
    s += seg('fg-far', j.hip, j.kL) + seg('fg-far', j.kL, j.fL);
    s += seg('fg-body', j.hip, j.sh);
    s += seg('fg-near', j.hip, j.kR) + seg('fg-near', j.kR, j.fR);
    s += `<circle class="fg-head" cx="${j.head[0].toFixed(1)}" cy="${j.head[1].toFixed(1)}" r="${L.head}"/>`;
    s += seg('fg-near', j.sh, j.eR) + seg('fg-near', j.eR, j.hR);
    if (pose.ball) {
      const bx = j.dx + pose.ball[0], by = pose.ball[1];
      s += `<g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)})"><circle class="fg-ball" r="5"/><path class="fg-ball-p" d="M0,-2.2 2.1,-0.7 1.3,1.8 -1.3,1.8 -2.1,-0.7Z"/></g>`;
    }
    return s;
  }

  KS.figure = {
    has: (id) => !!A[id],
    svg(id, cls = '', still = false) {
      const anim = A[id] || A.breathing;
      return `<svg class="fig ${cls}" viewBox="0 -6 100 104" ${still ? "" : `data-anim="${A[id] ? id : "breathing"}"`} aria-hidden="true">
        <ellipse class="fg-shadow" cx="50" cy="${GROUND}" rx="30" ry="2.4"/>
        <line class="fg-ground" x1="4" y1="${GROUND}" x2="96" y2="${GROUND}"/>
        <g class="fg">${inner(anim, anim.f[0])}</g></svg>`;
    },
    paused: false,
  };

  // Jedna pętla animacji dla wszystkich postaci na ekranie
  const t0 = performance.now();
  function loop(now) {
    if (!KS.figure.paused) {
      const els = document.querySelectorAll('svg.fig[data-anim]');
      for (const el of els) {
        const anim = A[el.dataset.anim];
        const g = el.querySelector('.fg');
        if (anim && g) g.innerHTML = inner(anim, poseAt(anim, now - t0));
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
