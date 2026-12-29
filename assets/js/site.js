// 1. The globe: one shooting star at a time, from one light point to another.
function play(panel) {
  // the light points on the globe picture (0 to 744): every star starts at one and lands on another
  const PLACES = [[291, 184], [258, 158], [338, 132], [338, 181], [249, 223], [190, 261], [376, 240], [526, 322], [626, 342], [660, 366], [690, 185], [715, 244], [726, 377], [371, 640], [42, 543]];
  const PAD = 40, R = 372, STEPS = 30;
  const globe = panel.querySelector('.globe'), cv = globe.querySelector('canvas'), c = cv.getContext('2d');
  const calmQ = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ink = (a) => 'rgba(255,255,255,' + clamp(a, 0, 1).toFixed(3) + ')', sky = (a) => 'rgba(150,176,255,' + clamp(a, 0, 1).toFixed(3) + ')';
  const far = (a, b) => Math.hypot(PLACES[a][0] - PLACES[b][0], PLACES[a][1] - PLACES[b][1]);

  let S = 1, K = 1, G = 744, L0 = 0, R0 = 744, T0 = 0, B0 = 744, near = 210, stars = [], clock = 0, next = 0.8, last = [-1, -1], raf = 0, prev = 0, seen = true;
  const size = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1); G = globe.clientWidth; S = G / 744; K = Math.max(1, S); L0 = -globe.offsetLeft / S + 14; R0 = (panel.clientWidth - globe.offsetLeft) / S - 14; T0 = -globe.offsetTop / S + 14; B0 = (panel.clientHeight - globe.offsetTop) / S - 14; near = panel.clientHeight < G * 0.6 ? 80 : 210;
    cv.width = cv.height = Math.round((G + PAD * 2) * dpr); c.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
  };

  // one streak: an arc from place a to place b that rises off the surface
  const shoot = (a, b, wait) => {
    const p = PLACES[a], q = PLACES[b], L = far(a, b), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    let nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L; if (nx * (mx - R) + ny * (my - R - 60) < 0) { nx = -nx; ny = -ny; }
    let up = L * 0.62; while (up > 4 && Math.hypot(mx + nx * up / 2 - R, my + ny * up / 2 - R) > R - 14) up *= 0.88;
    stars.push({ a, b, p, q, m: [mx + nx * up, my + ny * up], t: clock + (wait || 0), run: 0.5 + L / 850, tail: clamp(260 / L, 0.5, 0.8), w: 3.6 });
  };
  const shown = (i) => PLACES[i][0] > L0 && PLACES[i][0] < R0 && PLACES[i][1] > T0 && PLACES[i][1] < B0;
  const goals = (a) => PLACES.map((_, i) => i).filter((i) => i !== a && shown(i) && far(a, i) > near);
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const from = (a) => { const g = goals(a), b = any(g.filter((i) => i !== last[0] && i !== last[1])) ?? any(g); if (b === undefined) return; last = [a, b]; shoot(a, b); };
  const auto = () => from(any(PLACES.map((_, i) => i).filter((i) => shown(i) && i !== last[0] && i !== last[1])));

  const on = (s, t) => { const u = 1 - t; return [(u * u * s.p[0] + 2 * u * t * s.m[0] + t * t * s.q[0]) * S, (u * u * s.p[1] + 2 * u * t * s.m[1] + t * t * s.q[1]) * S]; };
  const glow = (x, y, z, a) => { const r = z * K; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, ink(a)); g.addColorStop(0.35, sky(a * 0.45)); g.addColorStop(1, sky(0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); };
  // the tail: a thin wedge that is widest and brightest at the head
  const wedge = (s, from, to, wide, stops) => {
    const A = [], B = [];
    for (let i = 0; i <= STEPS; i++) {
      const u = i / STEPS, t = from + (to - from) * u, p = on(s, t), n = on(s, t + 0.01), d = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, w = wide * Math.pow(u, 0.8) / 2;
      const x = -(n[1] - p[1]) / d * w, y = (n[0] - p[0]) / d * w; A.push([p[0] + x, p[1] + y]); B.unshift([p[0] - x, p[1] - y]);
    }
    const p = on(s, from), q = on(s, to), e = A[STEPS], z = Math.atan2(e[1] - q[1], e[0] - q[0]);
    for (let i = 1; i < 8; i++) { const v = z - Math.PI * i / 8; A.push([q[0] + Math.cos(v) * wide / 2, q[1] + Math.sin(v) * wide / 2]); }
    const f = c.createLinearGradient(p[0], p[1], q[0], q[1]); stops.forEach(([k, v]) => f.addColorStop(k, v));
    c.beginPath(); A.concat(B).forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.closePath(); c.fillStyle = f; c.fill();
  };
  const streak = (s, from, to, a) => {
    if (to - from < 0.004) return;
    wedge(s, from, to, s.w * K * 4.2, [[0, sky(0)], [0.5, sky(0.1 * a)], [1, sky(0.42 * a)]]);
    wedge(s, from, to, s.w * K * 1.35, [[0, sky(0)], [0.45, sky(0.55 * a)], [0.8, ink(0.9 * a)], [1, ink(a)]]);
  };
  const paint = () => {
    c.clearRect(-PAD, -PAD, G + PAD * 2, G + PAD * 2); c.lineCap = 'round';
    if (calmQ.matches) { stars.forEach((s) => { streak(s, 0.12, 0.88, 0.85); const h = on(s, 0.88); glow(h[0], h[1], 11, 0.8); }); return; }
    stars.forEach((s) => {
      const q = (clock - s.t) / s.run; if (q <= 0) return;
      const head = q * (0.6 + 0.4 * Math.min(1, q)), h = Math.min(1, head), t = Math.max(0, head - s.tail);
      if (t < 1) streak(s, t, h, head < 1 ? 1 : clamp(1 - (head - 1) / s.tail, 0, 1));
      if (q < 0.5) { const p = on(s, 0); glow(p[0], p[1], 12, 0.7 * (1 - q / 0.5)); }
      if (head < 1) { const p = on(s, h); glow(p[0], p[1], 19, 1); c.beginPath(); c.arc(p[0], p[1], (1 + s.w * 0.6) * K, 0, 6.283); c.fillStyle = '#fff'; c.fill(); }
      else { const z = (clock - s.t - s.run) / 0.55; if (z < 1) { const p = on(s, 1); glow(p[0], p[1], 10 + 14 * z, 0.95 * (1 - z)); } }
    });
    stars = stars.filter((s) => clock - s.t < s.run * 2 + 0.6);
  };

  // one star, then a few quiet seconds
  const tick = (ts) => {
    clock += prev ? Math.min(0.05, (ts - prev) / 1000) : 0.016; prev = ts;
    if (clock >= next) { auto(); next = clock + 6 + Math.random() * 4; }
    paint(); raf = requestAnimationFrame(tick);
  };
  const run = () => {
    const calm = calmQ.matches, go = seen && !document.hidden && !calm;
    if (go && !raf) { prev = 0; raf = requestAnimationFrame(tick); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (calm) { if (!stars.length) { const p = [[7, 0], [13, 5]].filter(([a, b]) => shown(a) && shown(b)); p.forEach(([a, b]) => shoot(a, b)); if (!p.length) auto(); } paint(); }
  };
  const click = (e) => {
    const r = globe.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 744, y = (e.clientY - r.top) / r.width * 744;
    let a = 0, d = Infinity; PLACES.forEach((p, i) => { const q = Math.hypot(p[0] - x, p[1] - y); if (shown(i) && q < d) { d = q; a = i; } });
    if (calmQ.matches) stars = []; from(a); next = clock + 6 + Math.random() * 4; if (calmQ.matches) paint();
  };
  panel.addEventListener('click', click);

  size(); run();
  const ro = new ResizeObserver(() => { size(); paint(); }); ro.observe(globe);
  const io = new IntersectionObserver((v) => { seen = v[v.length - 1].isIntersecting; run(); }); io.observe(panel);
  document.addEventListener('visibilitychange', run); calmQ.addEventListener('change', run);
}

// 2. The Papers page: the words above the list show only the papers about them; "14 authors" opens the full list.
function list(root) {
  const words = [...root.querySelectorAll('.fs button')], rows = [...root.querySelectorAll('.yr li')], years = [...root.querySelectorAll('.yr')];
  words.forEach((w) => w.addEventListener('click', () => {
    const f = w.dataset.f;
    words.forEach((o) => o.setAttribute('aria-pressed', String(o === w)));
    rows.forEach((r) => { r.hidden = f !== 'all' && !r.querySelector('[data-tags]').dataset.tags.split(' ').includes(f); });
    years.forEach((y) => { y.hidden = !y.querySelector('li:not([hidden])'); });
  }));
  root.querySelectorAll('.more').forEach((m) => m.addEventListener('click', () => { const few = m.closest('.few'); few.nextElementSibling.hidden = false; few.hidden = true; }));
}

const panel = document.querySelector('.r');
if (panel) play(panel);
if (document.querySelector('.fs')) list(document);
