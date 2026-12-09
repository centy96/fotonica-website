/* FOTONICA — interazioni
   Il fotone arancione è l'oggetto centrale: parte dall'orbita del logo e,
   seguendo lo scroll, attraversa ogni sezione interagendo con essa. */
(() => {
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const F_PATH = $('#f-path').getAttribute('d');

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const docY = (el) => el.getBoundingClientRect().top + scrollY;
  const centerOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };

  /* Stato condiviso tra i moduli */
  const SH = { ph: { x: -100, y: -100, size: 24, visible: false }, lit: 0 };

  const whenVisible = (el, onChange, margin = '0px') => {
    const io = new IntersectionObserver(([e]) => onChange(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
  };

  /* ---------- avvio ---------- */
  const boot = $('#boot');
  const ready = () => requestAnimationFrame(() => {
    body.classList.add('is-ready');
    setTimeout(() => body.classList.add('is-revealed'), 1500); // libera il bagliore del titolo
  });
  if (reduce || sessionStorage.getItem('fotonica-boot')) {
    boot.hidden = true;
    ready();
  } else {
    sessionStorage.setItem('fotonica-boot', '1');
    body.classList.add('is-booting');
    const lines = ['FOTONICA OS v1.0', '', '> calibrazione lenti ........ ok', '> carico fotoni ............. ok', '> messa a fuoco ............. ok', '> accendo la luce_'];
    const screen = $('#bootScreen');
    let li = 0, ci = 0, done = false, timer;
    const finish = () => {
      if (done) return;
      done = true; clearTimeout(timer);
      boot.classList.add('is-done');
      body.classList.remove('is-booting');
      ready();
      setTimeout(() => (boot.hidden = true), 700);
    };
    const type = () => {
      if (li >= lines.length) { timer = setTimeout(finish, 380); return; }
      const line = lines[li];
      if (ci <= line.length) {
        screen.textContent = lines.slice(0, li).join('\n') + (li ? '\n' : '') + line.slice(0, ci);
        ci += 2; timer = setTimeout(type, 12);
      } else { li++; ci = 0; timer = setTimeout(type, 90); }
    };
    type();
    boot.addEventListener('click', finish);
    addEventListener('keydown', finish, { once: true });
  }

  /* ---------- orologio (ora italiana) ---------- */
  const clock = $('#clock');
  const fmt = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Rome' });
  const tick = () => (clock.textContent = fmt.format(new Date()) + ' it');
  tick(); setInterval(tick, 1000);
  $('#year').textContent = new Date().getFullYear();

  /* ---------- nav ---------- */
  const nav = $('#nav');
  const toggle = $('#navToggle');
  const links = $('#navLinks');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', open);
    links.classList.toggle('is-open', open);
    toggle.querySelector('.sr-only').textContent = open ? 'Chiudi il menu' : 'Apri il menu';
    body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', links).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  const onScrollNav = () => nav.classList.toggle('is-scrolled', scrollY > 40);
  addEventListener('scroll', onScrollNav, { passive: true }); onScrollNav();

  const navMap = new Map($$('a', links).map((a) => [a.getAttribute('href').slice(1), a]));
  const secIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const a = navMap.get(e.target.id);
      if (a && e.isIntersecting) { navMap.forEach((x) => x.classList.remove('is-active')); a.classList.add('is-active'); }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navMap.forEach((_, id) => { const s = document.getElementById(id); if (s) secIO.observe(s); });

  /* ---------- reveal ---------- */
  const revIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); revIO.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 2) * 0.08 + 's'; revIO.observe(el); });

  /* ---------- cursore ad anello ---------- */
  const cursor = $('#cursor');
  if (finePointer && !reduce) {
    const m = { x: innerWidth / 2, y: innerHeight / 2 };
    let cx = m.x, cy = m.y;
    addEventListener('mousemove', (e) => { m.x = e.clientX; m.y = e.clientY; cursor.classList.add('is-on'); }, { passive: true });
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-on'));
    const loop = () => {
      cx += (m.x - cx) * 0.3; cy += (m.y - cy) * 0.3;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('mouseover', (e) => cursor.classList.toggle('is-hover', !!e.target.closest('a, button, label, .win')));
  }

  /* ---------- hero: orbita del fotone + parallasse ---------- */
  const hero = $('.hero');
  const heroMark = $('#heroMark');
  const phBack = $('#phBack'), phFront = $('#phFront');
  const t0 = performance.now();
  const updateOrbit = () => {
    const a = reduce ? 0.5 : ((performance.now() - t0) / 6000) * Math.PI * 2;
    const x = 642 + 159 * Math.cos(a), y = 519 + 12 * Math.sin(a);
    phBack.setAttribute('cx', x); phBack.setAttribute('cy', y);
    phFront.setAttribute('cx', x); phFront.setAttribute('cy', y);
  };
  if (finePointer && !reduce) {
    let tx = 0, ty = 0, px = 0, py = 0, ab = 3, lastX = 0, lastY = 0, running = false;
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      ab = Math.min(10, ab + Math.hypot(e.clientX - lastX, e.clientY - lastY) * 0.06);
      lastX = e.clientX; lastY = e.clientY;
    });
    const step = () => {
      if (!running) return;
      px += (tx - px) * 0.06; py += (ty - py) * 0.06; ab += (3 - ab) * 0.08;
      heroMark.style.transform = `translate3d(${px * -24}px, ${py * -18}px, 0) rotate(${px * -2}deg)`;
      heroMark.style.setProperty('--ab', ab.toFixed(2) + 'px');
      requestAnimationFrame(step);
    };
    whenVisible(hero, (v) => { if (v && !running) { running = true; requestAnimationFrame(step); } else if (!v) running = false; });
  }

  /* ---------- manifesto: il fotone scrive la luce ---------- */
  const mText = $('#manifestoText');
  const hot = ['luce.', 'raggio', 'direzione:', 'unico'];
  mText.innerHTML = mText.textContent.trim().split(/\s+/).map((w) => `<span class="w${hot.includes(w) ? ' hot' : ''}">${w}</span>`).join(' ');
  const words = $$('.w', mText);
  const lightWords = () => {
    const r = mText.getBoundingClientRect();
    const p = (innerHeight * 0.8 - r.top) / (r.height + innerHeight * 0.25);
    const n = reduce ? words.length : Math.round(clamp(p, 0, 1) * words.length);
    SH.lit = n;
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  let mTick = false;
  addEventListener('scroll', () => { if (!mTick) { mTick = true; requestAnimationFrame(() => { lightWords(); mTick = false; }); } }, { passive: true });
  lightWords();

  /* ---------- spettro: onde (il fotone ci surfa sopra) ---------- */
  const rows = $$('.wave-row').map((row) => ({
    row, svg: $('svg', row), path: $('path', row),
    color: getComputedStyle(row).getPropertyValue('--c').trim(),
    period: 16 + ((+row.dataset.nm - 400) / 300) * 58, amp: 6, phase: Math.random() * 10, hover: false, lit: false
  }));
  rows.forEach((w) => {
    w.row.addEventListener('mouseenter', () => (w.hover = true));
    w.row.addEventListener('mouseleave', () => (w.hover = false));
  });
  const drawWave = (w) => {
    let d = '';
    for (let x = 0; x <= 240; x += 2) d += (x ? 'L' : 'M') + x + ' ' + (20 + Math.sin((x / w.period) * Math.PI * 2 + w.phase) * w.amp).toFixed(2);
    w.path.setAttribute('d', d);
  };
  rows.forEach(drawWave);
  if (!reduce) {
    let on = false;
    const loop = () => {
      if (!on) return;
      rows.forEach((w) => {
        const active = w.hover || w.lit;
        w.amp += ((active ? 15 : 6) - w.amp) * 0.1;
        w.phase -= active ? 0.12 : 0.025;
        drawWave(w);
      });
      requestAnimationFrame(loop);
    };
    whenVisible($('#servizi'), (v) => { if (v && !on) { on = true; loop(); } else if (!v) on = false; });
  }

  /* ---------- metodo: terminale (parte quando arriva il fotone) ---------- */
  const steps = $$('#termSteps li');
  const sr = document.createElement('ol');
  sr.className = 'sr-only';
  sr.innerHTML = steps.map((li) => `<li>${li.dataset.type}</li>`).join('');
  $('#termSteps').setAttribute('aria-hidden', 'true');
  $('#termSteps').after(sr);
  const termCursor = $('.term__cursor');
  let typingStarted = false;
  SH.startTyping = () => {
    if (typingStarted) return;
    typingStarted = true;
    if (reduce) { steps.forEach((li) => (li.textContent = li.dataset.type)); return; }
    let i = 0, c = 0;
    const typeStep = () => {
      if (i >= steps.length) return;
      const txt = steps[i].dataset.type;
      steps[i].textContent = txt.slice(0, c);
      steps[i].append(termCursor);
      if (c < txt.length) { c += 1; setTimeout(typeStep, i === 0 ? 45 : 16); }
      else { i++; c = 0; setTimeout(typeStep, i === 1 ? 500 : 320); }
    };
    setTimeout(typeStep, 250);
  };
  if (reduce) SH.startTyping();
  // riserva: se il fotone non arriva (es. salto diretto) parte comunque
  whenVisible($('#term'), (v) => { if (v) setTimeout(SH.startTyping, 1600); }, '0px 0px -30% 0px');

  /* ---------- studio: sciame di cursori che forma la f ---------- */
  (() => {
    const canvas = $('#swarm');
    const ctx = canvas.getContext('2d');
    const section = $('#studio');
    const ARROW = new Path2D('M0 0 L0 15 L3.6 11.6 L6.2 17.4 L8.6 16.4 L6 10.8 L10.8 10.8 Z');
    const TIP = Math.atan2(-1, -0.45);
    let W = 0, H = 0, dpr = 1, parts = [], running = false, assembled = false;
    const cl = { x: 0, y: 0, r: 10 };
    const m = { x: -9999, y: -9999 };

    SH.cluster = () => { const r = canvas.getBoundingClientRect(); return { x: r.left + cl.x, y: r.top + cl.y, r: cl.r }; };

    const build = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr;
      const off = document.createElement('canvas');
      off.width = Math.ceil(W); off.height = Math.ceil(H);
      const o = off.getContext('2d');
      const desktop = W >= 900;
      const fh = H * (desktop ? 0.86 : 0.9);
      const s = fh / 740;
      const cx = desktop ? W * 0.7 : W * 0.5;
      const ox = cx - 620 * s, oy = (H - fh) / 2 - 240 * s;
      o.setTransform(s, 0, 0, s, ox, oy);
      o.fill(new Path2D(F_PATH), 'evenodd');
      const data = o.getImageData(0, 0, off.width, off.height).data;
      const gap = Math.max(7, Math.round(fh / (desktop ? 78 : 62)));
      const targets = [];
      for (let y = 0; y < off.height; y += gap) for (let x = 0; x < off.width; x += gap)
        if (data[(y * off.width + x) * 4 + 3] > 120) targets.push({ x, y, hot: false });
      cl.x = 795 * s + ox; cl.y = 526 * s + oy; cl.r = 30 * s;
      for (let y = -cl.r; y <= cl.r; y += gap * 0.8) for (let x = -cl.r; x <= cl.r; x += gap * 0.8)
        if (x * x + y * y <= cl.r * cl.r) targets.push({ x: cl.x + x, y: cl.y + y, hot: true });
      const scale = Math.max(0.55, Math.min(1, gap / 11));
      const old = parts;
      parts = targets.map((t, i) => {
        const p = old[i] || { x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, rot: 0 };
        return { ...p, tx: t.x, ty: t.y, ox: t.x - cl.x, oy: t.y - cl.y, hot: t.hot,
          sc: scale * (t.hot ? 1.1 : 0.85 + Math.random() * 0.3), wx: Math.random() * W, wy: Math.random() * H, seed: Math.random() * 100 };
      });
      if (reduce) parts.forEach((p) => { p.x = p.tx; p.y = p.ty; });
    };

    const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

    const frame = (t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1; ctx.lineJoin = 'round';
      const time = (t || 0) * 0.001;
      // le frecce arancioni inseguono il fotone quando passa sullo sciame
      const cr = canvas.getBoundingClientRect();
      const ph = SH.ph;
      const follow = ph.visible && ph.x > cr.left - 40 && ph.x < cr.right + 40 && ph.y > cr.top - 40 && ph.y < cr.bottom + 40;
      const fx = ph.x - cr.left, fy = ph.y - cr.top;
      for (const p of parts) {
        if (!reduce) {
          let gx, gy, k;
          if (p.hot && follow) { gx = fx + p.ox * 0.9; gy = fy + p.oy * 0.9; k = 0.05; }
          else if (assembled) { gx = p.tx; gy = p.ty; k = 0.012; }
          else { gx = p.wx + Math.sin(time * 0.4 + p.seed) * 60; gy = p.wy + Math.cos(time * 0.3 + p.seed) * 60; k = 0.002; }
          p.vx += (gx - p.x) * k; p.vy += (gy - p.y) * k;
          const dx = p.x - m.x, dy = p.y - m.y, d2 = dx * dx + dy * dy;
          if (d2 < 16000) { const d = Math.sqrt(d2) || 1, f = (1 - d / 126) * 2.4; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
          p.vx *= 0.86; p.vy *= 0.86;
          p.x += p.vx; p.y += p.vy;
        }
        const sp = Math.hypot(p.vx, p.vy);
        const want = sp > 0.6 ? Math.atan2(p.vy, p.vx) - TIP : -0.35 - TIP;
        p.rot = angLerp(p.rot, want, 0.12);
        const c = Math.cos(p.rot) * p.sc * dpr, s = Math.sin(p.rot) * p.sc * dpr;
        ctx.setTransform(c, s, -s, c, p.x * dpr, p.y * dpr);
        ctx.fillStyle = p.hot ? '#ff5418' : '#fff5e9';
        ctx.strokeStyle = p.hot ? '#3a0f00' : '#050505';
        ctx.fill(ARROW); ctx.stroke(ARROW);
      }
      if (running && !reduce) requestAnimationFrame(frame);
    };

    build();
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (!running) frame(); }, 200); });
    const pm = (e) => { const r = canvas.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; };
    section.addEventListener('pointermove', pm);
    section.addEventListener('pointerleave', () => { m.x = m.y = -9999; });
    whenVisible(section, (v) => {
      if (v && !running) { running = true; requestAnimationFrame(frame); setTimeout(() => (assembled = true), 500); }
      else if (!v) { running = false; assembled = false; }
    });
    if (reduce) frame();
  })();

  /* ---------- origine: dalla Calabria al mondo, in caratteri ASCII ----------
     La Calabria è disegnata con caratteri; scorrendo, i caratteri si staccano,
     vorticano e si ricompongono formando il globo. */
  (() => {
    const sec = $('#origine');
    const canvas = $('#globe');
    const ctx = canvas.getContext('2d');
    const lineB = $('.o-line--b');
    const hudC = $('#hudCoord'), hudZ = $('#hudZoom'), hudP = $('#hudPlace'), bar = $('#originBar');
    const D = Math.PI / 180;
    const HOME = [16.42, 39.0]; // cuore della Calabria [lon, lat]
    const LAT_W = 30;           // inclinazione del globo finale

    /* Contorni semplificati [lon, lat] */
    const CALABRIA = [[15.75,39.93],[15.78,39.88],[15.79,39.81],[15.82,39.68],[15.88,39.6],[15.94,39.52],[16.04,39.36],[16.07,39.13],[16.12,39.02],[16.2,38.92],[16.16,38.73],[16.0,38.72],[15.9,38.68],[15.83,38.62],[15.93,38.55],[15.9,38.43],[15.85,38.36],[15.8,38.29],[15.71,38.25],[15.63,38.22],[15.65,38.11],[15.68,38.0],[15.75,37.92],[15.9,37.92],[16.06,37.92],[16.15,38.09],[16.26,38.24],[16.3,38.27],[16.4,38.32],[16.55,38.45],[16.55,38.69],[16.62,38.82],[16.85,38.92],[17.03,38.91],[17.09,38.9],[17.13,39.08],[17.15,39.25],[17.13,39.37],[16.95,39.5],[16.8,39.6],[16.65,39.6],[16.47,39.75],[16.53,39.87],[16.61,39.98],[16.6,40.11],[16.35,40.05],[16.15,39.98],[15.95,39.98]];
    const ITALY = [[7.53,43.79],[8.93,44.41],[9.83,44.1],[10.31,43.55],[10.52,42.93],[11.21,42.44],[11.8,42.09],[12.29,41.73],[12.63,41.45],[13.57,41.21],[14.25,40.84],[14.33,40.58],[14.77,40.68],[15.27,40.03],[15.63,40.07],[15.75,39.93],[15.79,39.81],[15.94,39.52],[16.07,39.13],[16.2,38.92],[15.9,38.68],[15.9,38.43],[15.71,38.25],[15.65,38.11],[15.75,37.92],[16.06,37.92],[16.26,38.24],[16.55,38.45],[16.62,38.82],[17.09,38.9],[17.13,39.37],[16.65,39.6],[16.47,39.75],[16.6,40.11],[17.24,40.47],[17.99,40.06],[18.36,39.8],[18.49,40.15],[17.94,40.64],[16.87,41.13],[15.92,41.63],[16.18,41.88],[15.88,41.93],[14.99,42.0],[14.21,42.46],[13.52,43.62],[12.57,44.06],[12.28,44.42],[12.53,44.95],[12.33,45.44],[13.77,45.65],[13.72,46.52],[12.4,46.7],[10.47,46.85],[9.3,46.5],[8.45,46.25],[7.0,45.9],[6.65,45.1],[7.0,44.2]];
    const SICILY = [[15.56,38.19],[15.65,38.27],[15.24,38.22],[14.02,38.04],[13.36,38.13],[12.51,38.02],[12.43,37.8],[12.59,37.65],[13.08,37.5],[13.58,37.29],[14.25,37.07],[15.09,36.69],[15.29,37.07],[15.09,37.5],[15.29,37.85]];
    const SARDINIA = [[9.2,41.25],[9.82,40.93],[9.7,40.05],[9.65,39.3],[9.05,39.1],[8.4,38.9],[8.4,39.7],[8.45,40.6],[8.2,40.9],[8.8,41.05]];
    const WORLD = [
      // Eurasia (senza l'Italia, disegnata a parte)
      [[-9.5,38.7],[-8.9,42.9],[-1.8,43.4],[-1.2,46.1],[-4.7,48.5],[-1.6,49.6],[1.6,50.9],[4.5,52.5],[8.6,53.9],[8.1,56.9],[10.5,57.6],[10.6,54.4],[14,54],[19.6,54.4],[21.1,56.6],[23.9,59.3],[29.8,60],[23,60.5],[21.4,63.6],[25.4,65],[21.9,65.6],[17.3,62.5],[18.9,60],[16.4,56.2],[12.9,55.5],[11,58.9],[5.3,59],[5,62],[10.5,64.5],[14.5,68],[19,70],[28,71],[33,69.3],[41,67],[44,68.5],[54,68.5],[60,69.8],[68,68.5],[73,72.5],[80,73.5],[87,75],[100,77.8],[112,74],[127,73],[140,72.4],[152,70.8],[161,69.6],[170,70],[180,68.5],[179,65],[172,61],[163,59.8],[156,51],[156.7,57.8],[151,59],[142,59.3],[135,54.7],[140.5,52],[141,48],[135,43],[130,42.6],[129.4,35.5],[126.5,34.4],[126,37.7],[124.7,39.6],[121.5,40.8],[117.8,39],[122.3,37],[119,35],[121.9,31],[121,28],[117,23.5],[110.5,21],[108,21.5],[106.5,18],[109,12],[105,8.7],[100,13.5],[99.5,9],[103.5,1.3],[98.6,8],[97.5,16.5],[94,16],[92,21.7],[88.5,21.8],[86.9,20.3],[80.3,15.9],[80,9.8],[77.5,8],[76,11],[72.8,19],[70.2,22.6],[66.6,25.4],[61.6,25.2],[57.3,25.8],[56.4,27.1],[51.5,27.9],[48,30],[50.2,26.5],[51.6,24.2],[56.3,26.4],[59.8,22.5],[55,17],[52,15.8],[45,12.8],[43.3,12.7],[39,21.5],[35,28],[34.2,31.3],[35.5,35.5],[36,36.8],[30.5,36.4],[27.3,37],[26.2,39.4],[29,41],[28,43],[29.6,45.4],[31.8,46.4],[33.6,44.4],[36.5,45.3],[38.3,47.1],[40,46],[39.7,43.4],[41.6,41.6],[36.5,41.3],[31,41.1],[29,41.2],[26,40.8],[24,40.6],[22.9,40.6],[23.6,38],[22.4,36.5],[21.1,37.8],[19.4,41.8],[16,43.5],[13.77,45.65],[13.72,46.52],[12.4,46.7],[10.47,46.85],[9.3,46.5],[8.45,46.25],[7.0,45.9],[6.65,45.1],[7.0,44.2],[7.53,43.79],[6.5,43.1],[3.2,43.3],[3.2,41.9],[0,39.8],[-0.5,38.3],[-2,36.7],[-6,36.2],[-9.5,37]],
      // Africa
      [[-17.5,14.7],[-16.8,21],[-13,27.5],[-9.8,31.5],[-5.9,35.8],[3,36.9],[10.2,37.2],[11.1,33.3],[20,30.9],[25,31.6],[32.3,31.2],[34.6,28],[37.4,21],[39.5,15.5],[43.3,12.6],[51.2,11.8],[49.5,6],[44,0],[40,-4],[39.3,-8],[40.5,-15],[35.5,-23.5],[32.7,-26],[32.4,-28.8],[27.5,-33.6],[20,-34.8],[18.4,-34],[17,-29],[14.5,-22.5],[11.8,-17],[13.4,-11],[12.2,-5.5],[9.5,-1],[9.8,3.5],[6,4.3],[1,6],[-4,5.2],[-7.5,4.4],[-11.5,6.8],[-13.3,9.5],[-15.5,11.5]],
      // Nord America
      [[-168,65.6],[-162,70.3],[-156.5,71.3],[-141,69.7],[-129,70],[-117,68.9],[-108,68.3],[-95,68],[-90,69],[-82,69.5],[-81,63.5],[-93,61],[-94.5,58.8],[-92.4,57],[-87,55.5],[-82.3,52.9],[-79.5,51.5],[-78.5,55.5],[-77,60],[-78,62.3],[-73,62],[-69.5,59],[-64.5,60.3],[-61.5,56],[-56,52],[-59,48],[-64.5,49],[-66,45],[-70.5,43],[-70,41.6],[-74,40.6],[-76,37],[-75.5,35.3],[-81,31.7],[-80,27],[-80.4,25.2],[-82.7,28],[-84,30],[-89,30.3],[-94,29.6],[-97.4,27.4],[-97.7,22],[-96,19],[-94.5,18.2],[-91,19],[-90.4,21],[-87,21.5],[-88,16],[-83.4,15],[-83.7,11],[-81.7,9],[-79.5,9.6],[-77.4,8.6],[-80.2,7.4],[-85.7,11],[-87.5,13],[-91.5,14],[-94.5,16],[-98,16.3],[-105.5,20.4],[-105.5,23],[-109.4,23.2],[-112,27],[-114.7,31.7],[-112.2,29],[-110.5,26],[-115,30],[-117,32.5],[-120.6,34.6],[-122.5,37.8],[-124.2,40.5],[-124,46.2],[-124.7,48.4],[-127.5,50.6],[-130,54.5],[-135,58],[-140,59.8],[-146,61],[-152,59],[-158,57],[-164,54.6],[-158,58.6],[-162,60],[-165.5,62],[-164.5,63.2],[-161,64.5]],
      // Groenlandia
      [[-73,78],[-60,82],[-30,83.5],[-20,81.5],[-18.5,76.5],[-22,70.5],[-31,68],[-40,65],[-43.5,60],[-48,61],[-52.5,65.5],[-54,70.5],[-58,75.5],[-66,76.5]],
      // Sud America
      [[-77.4,8.6],[-75,10.8],[-71.5,12.4],[-68,10.5],[-62,10.6],[-60,8.5],[-57,6],[-52,4.5],[-50,1.8],[-48.5,-1],[-44.5,-2.5],[-39,-3.5],[-35.2,-5.5],[-35,-9],[-37.5,-12.5],[-39,-17.5],[-40.5,-21.5],[-44.5,-23.2],[-48.5,-26],[-48.8,-28.5],[-53,-33.7],[-57.5,-34.5],[-56.8,-36.3],[-57.6,-38.2],[-62.2,-39],[-65,-42],[-63.5,-42.8],[-67.5,-46],[-65.8,-47.9],[-69,-51.6],[-68.4,-54.9],[-72,-54],[-75.5,-50],[-74,-44],[-73.5,-37.5],[-71.5,-32],[-70.3,-18.5],[-76,-14],[-79.6,-7.2],[-81.2,-6],[-80.3,-3.4],[-80,0],[-78.8,1.6],[-77.3,4],[-77.4,6.6]],
      // Australia
      [[113.5,-22],[114,-26.3],[115,-34],[118,-35],[123.5,-33.9],[129,-31.6],[134,-32.6],[137.5,-35.6],[140,-38],[144,-38.3],[147.4,-38.1],[150,-37.4],[151.3,-33.8],[153.6,-28.5],[153,-25],[149.3,-21.5],[146,-18.7],[145.3,-14.9],[142.5,-10.7],[141.5,-13.5],[141.4,-17],[139.5,-17.5],[136.5,-15.5],[137,-12.2],[132.6,-11.4],[130,-13],[129.5,-15],[126.6,-14],[122,-17.3],[121,-19.5],[116.7,-20.6]],
      // Gran Bretagna, Irlanda, Islanda, Giappone, Madagascar, Sumatra, Borneo, Nuova Guinea, Nuova Zelanda
      [[-5.7,50],[1.3,51.1],[1.7,52.7],[0,53.5],[-1.6,55.6],[-2.1,57.7],[-3.3,58.6],[-5,58.6],[-6.2,56.5],[-4.9,55],[-3,53.9],[-4.6,53.3],[-4.2,51.6]],
      [[-6,52.2],[-6.3,54.2],[-8.2,55.3],[-10.2,54],[-9.9,51.7],[-8,51.6]],
      [[-24,65.5],[-22,66.4],[-16,66.5],[-13.6,65.1],[-18,63.4],[-22.6,63.8]],
      [[130.9,31.4],[132,33.9],[135.1,34.6],[136.9,34.6],[139.8,35],[140.9,36.9],[141.5,40.6],[140,40.8],[139.7,38.4],[136.7,37.3],[133,35.5],[131,34.3]],
      [[49.3,-12],[50.4,-15.5],[49.3,-18.5],[47.2,-24.9],[45.2,-25.5],[43.7,-23.5],[44.4,-16.2],[47,-15.3]],
      [[95.3,5.6],[98.5,4],[104,-1.5],[106,-5.9],[102,-4],[98.8,-0.8]],
      [[109,1.5],[113,3.2],[116.8,7],[119,5],[117.8,1],[116,-3.8],[111,-3],[109.5,-1]],
      [[131,-1.4],[138,-1.6],[147,-6],[150.5,-10.6],[143,-9],[138,-8.3],[132.5,-4]],
      [[172.7,-34.5],[178.5,-37.7],[176.8,-40.5],[174.6,-41.3],[172.7,-40.5],[174.3,-41.7],[171,-44.5],[168,-46.6],[166.5,-45.5],[170.8,-42.5]]
    ];
    const CITIES = [['cosenza', 16.25, 39.3], ['catanzaro', 16.59, 38.91], ['reggio calabria', 15.65, 38.11], ['crotone', 17.13, 39.08], ['vibo valentia', 16.1, 38.68]];
    const SEAS = [['mar tirreno', 15.25, 39.05], ['mar ionio', 17.35, 38.45]];
    const PEAKS = [['sila', 16.55, 39.32, 0.22], ['aspromonte', 15.95, 38.17, 0.15], ['serre', 16.33, 38.6, 0.12], ['pollino', 16.15, 39.9, 0.13]];
    const ia = ITALY.findIndex((q) => q[0] === 15.75 && q[1] === 39.93);
    const ib = ITALY.findIndex((q) => q[0] === 16.6 && q[1] === 40.11);
    const ce = CALABRIA.findIndex((q) => q[0] === 16.6 && q[1] === 40.11);
    const MAINLAND = [...ITALY.slice(0, ia), ...CALABRIA.slice(0, ce + 1), ...ITALY.slice(ib + 1)];

    /* maschere terra/mare disegnate una volta su canvas nascosti */
    const mask = (polys, x0, y0, x1, y1, res) => {
      const w = Math.round((x1 - x0) / res), h = Math.round((y1 - y0) / res);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.fillStyle = '#fff';
      polys.forEach((p) => {
        g.beginPath();
        p.forEach(([lo, la], i) => { const x = (lo - x0) / res, y = (y1 - la) / res; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
        g.closePath(); g.fill();
      });
      const d = g.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3] > 127 ? 1 : 0;
      return (lo, la) => { const x = Math.floor((lo - x0) / res), y = Math.floor((y1 - la) / res); return x >= 0 && y >= 0 && x < w && y < h ? a[y * w + x] : 0; };
    };
    const worldLand = mask([...WORLD, MAINLAND, SICILY, SARDINIA], -180, -90, 180, 90, 0.5);
    const nearLand = mask([MAINLAND, SICILY], 12, 35.5, 20, 42.5, 0.01);
    const calLand = mask([CALABRIA], 15, 37.5, 18, 40.5, 0.005);

    /* proiezione ortografica: diretta e inversa */
    const fwd = (lon, lat, R, lat0, lon0) => {
      const la = lat * D, dl = (lon - lon0) * D, s0 = Math.sin(lat0 * D), c0 = Math.cos(lat0 * D);
      return [R * Math.cos(la) * Math.sin(dl), -R * (c0 * Math.sin(la) - s0 * Math.cos(la) * Math.cos(dl)), s0 * Math.sin(la) + c0 * Math.cos(la) * Math.cos(dl)];
    };
    const inv = (X, Y, R, lat0, lon0) => {
      const x = X / R, y = -Y / R, rho = Math.hypot(x, y);
      if (rho > 1) return null;
      if (rho < 1e-9) return [lon0, lat0, 1];
      const c = Math.asin(rho), sc = Math.sin(c), cc = Math.cos(c), s0 = Math.sin(lat0 * D), c0 = Math.cos(lat0 * D);
      const lat = Math.asin(cc * s0 + (y * sc * c0) / rho) / D;
      const lon = ((lon0 + Math.atan2(x * sc, rho * cc * c0 - y * sc * s0) / D + 540) % 360) - 180;
      return [lon, lat, cc];
    };

    const RAMP = ' .:-=+*#%@';
    const GLYPHS = '01#%&@$*+=<>/\\|{}[]?!~^';
    const rnd = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
    const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
    const C_GREEN = '#3dff6e', C_CAL = '#c8ffd6', C_FLY = '#f2fff5', C_ORANGE = '#ff5418', C_PAPER = '#fff5e9';

    let W = 0, H = 0, dpr = 1, fs = 16, cw = 8, chh = 16, cols = 0, rows = 0, gx0 = 0, gy0 = 0;
    let cx = 0, cy = 0, R0 = 1, Rw = 1;
    let gridA = null, landA = [], labels = [], oceanB = [], parts = [];
    let running = false, spin = 0, orbA = Math.PI * 0.5, last = performance.now();
    const G = (SH.globe = { cal: null, orb: null, q: 0 });
    const FONT = () => `500 ${fs}px "Geist Mono", ui-monospace, monospace`;
    const cellX = (c) => gx0 + (c + 0.5) * cw, cellY = (r) => gy0 + (r + 0.5) * chh;

    /* scena del mondo (a una data rotazione) */
    const worldCells = (sp) => {
      const land = [], ocean = [];
      const lon0 = HOME[0] - sp;
      const r0 = Math.max(0, Math.floor((cy - Rw - gy0) / chh)), r1 = Math.min(rows - 1, Math.ceil((cy + Rw - gy0) / chh));
      const c0 = Math.max(0, Math.floor((cx - Rw - gx0) / cw)), c1 = Math.min(cols - 1, Math.ceil((cx + Rw - gx0) / cw));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const x = cellX(c), y = cellY(r), X = x - cx, Y = y - cy;
        const p = inv(X, Y, Rw, LAT_W, lon0);
        if (!p) continue;
        const [lo, la, z] = p;
        const nx = X / Rw, ny = -Y / Rw;
        const lam = clamp(0.2 + 0.85 * (-0.45 * nx + 0.55 * ny + 0.7 * z), 0, 1);
        if (worldLand(lo, la)) {
          const cal = calLand(lo, la);
          land.push({ x, y, ch: RAMP[clamp(Math.round(3 + lam * 6), 3, 9)], a: 0.4 + 0.6 * lam, k: cal ? 2 : 1 });
        } else if ((c + r) % 2 === 0 || z < 0.18) {
          ocean.push({ x, y, ch: z < 0.18 ? ':' : '.', a: z < 0.18 ? 0.5 : 0.1 + 0.22 * lam });
        }
      }
      return { land, ocean };
    };

    const setup = () => {
      const rc = canvas.getBoundingClientRect();
      W = rc.width; H = rc.height; dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr;
      const desktop = W >= 900;
      fs = desktop ? 13 : 11;
      ctx.font = FONT();
      cw = ctx.measureText('M').width || fs * 0.6;
      chh = Math.round(fs * 1.18);
      cols = Math.ceil(W / cw); rows = Math.ceil(H / chh);
      gx0 = (W - cols * cw) / 2; gy0 = (H - rows * chh) / 2;
      cx = desktop ? W * 0.63 : W * 0.5;
      cy = desktop ? H * 0.5 : H * 0.6;
      R0 = Math.min((desktop ? 0.82 : 0.52) * H / (2.3 * D), (desktop ? 0.52 : 0.86) * W / (1.6 * Math.cos(39 * D) * D));
      Rw = Math.min(H * (desktop ? 0.36 : 0.28), W * (desktop ? 0.27 : 0.42));

      /* scena A: la Calabria in caratteri */
      gridA = new Uint8Array(cols * rows);
      const ll = new Float32Array(cols * rows * 2);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const p = inv(cellX(c) - cx, cellY(r) - cy, R0, HOME[1], HOME[0]);
        if (!p) continue;
        ll[i * 2] = p[0]; ll[i * 2 + 1] = p[1];
        gridA[i] = calLand(p[0], p[1]) ? 2 : nearLand(p[0], p[1]) ? 1 : 0;
      }
      landA = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c, k = gridA[i];
        if (!k) continue;
        const coast = (c > 0 && !gridA[i - 1]) || (c < cols - 1 && !gridA[i + 1]) || (r > 0 && !gridA[i - cols]) || (r < rows - 1 && !gridA[i + cols]);
        let ch, a;
        if (k === 2) {
          const lo = ll[i * 2], la = ll[i * 2 + 1];
          let h = 0;
          PEAKS.forEach(([, plo, pla, pr]) => { const d2 = ((lo - plo) ** 2 + (la - pla) ** 2) / (pr * pr); h = Math.max(h, Math.exp(-d2)); });
          ch = coast ? '@' : RAMP[clamp(Math.round(4 + h * 4.5 + hash(c, r) * 1.6), 3, 9)];
          a = coast ? 1 : 0.6 + h * 0.4;
        } else {
          ch = coast ? '+' : (hash(c, r) > 0.5 ? ':' : '.');
          a = coast ? 0.55 : 0.3;
        }
        landA.push({ x: cellX(c), y: cellY(r), ch, a, k });
      }

      /* etichette della Calabria */
      labels = [];
      CITIES.forEach(([n, lo, la]) => { const p = fwd(lo, la, R0, HOME[1], HOME[0]); labels.push({ x: cx + p[0], y: cy + p[1], t: '+ ' + n, c: C_PAPER, al: 'left' }); });
      PEAKS.forEach(([n, lo, la]) => { const p = fwd(lo, la, R0, HOME[1], HOME[0]); labels.push({ x: cx + p[0], y: cy + p[1] - chh * 1.2, t: '^ ' + n, c: C_GREEN, al: 'center' }); });
      SEAS.forEach(([n, lo, la]) => { const p = fwd(lo, la, R0, HOME[1], HOME[0]); labels.push({ x: cx + p[0], y: cy + p[1], t: '~ ' + n + ' ~', c: C_GREEN, al: 'center' }); });

      /* scena B: il mondo, e le particelle che collegano A → B */
      const B = worldCells(0);
      oceanB = B.ocean;
      const cen = (arr) => arr.reduce((m, o) => ((m.x += o.x / arr.length), (m.y += o.y / arr.length), m), { x: 0, y: 0 });
      const ca = cen(landA), cb = cen(B.land);
      const A2 = landA.map((o) => ({ ...o, t: Math.atan2(o.y - ca.y, o.x - ca.x) + hash(o.x, o.y) * 0.3 })).sort((m, n) => m.t - n.t);
      const B2 = B.land.map((o) => ({ ...o, t: Math.atan2(o.y - cb.y, o.x - cb.x) + hash(o.y, o.x) * 0.3 })).sort((m, n) => m.t - n.t);
      const n = Math.max(A2.length, B2.length);
      const usedA = new Set(), usedB = new Set();
      parts = [];
      for (let k = 0; k < n; k++) {
        const ai = Math.floor((k * A2.length) / n), bi = Math.floor((k * B2.length) / n);
        const a = A2[ai], b = B2[bi];
        parts.push({ ax: a.x, ay: a.y, ach: a.ch, aa: a.a, ak: a.k, bx: b.x, by: b.y, bch: b.ch, ba: b.a, bk: b.k,
          dupA: usedA.has(ai), dupB: usedB.has(bi), d: Math.random() * 0.4, sw: (Math.random() - 0.5) * 2, g: rnd() });
        usedA.add(ai); usedB.add(bi);
      }
    };

    const put = (ch, x, y, color, a) => {
      if (a <= 0.01) return;
      if (ctx.fillStyle !== color) ctx.fillStyle = color;
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillText(ch, x, y);
    };

    const draw = (now) => {
      now = now || performance.now();
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = now / 1000;
      const rect = sec.getBoundingClientRect();
      const q = clamp(-rect.top / Math.max(1, rect.height - innerHeight), 0, 1);
      G.q = q;
      const u = clamp((q - 0.3) / 0.5, 0, 1);   // avanzamento della ricomposizione
      const live = q >= 0.86;                   // dopo: il globo gira davvero

      if (!reduce) {
        if (q > 0.88) spin += dt * 14 * smooth(0.88, 1, q);
        else if (q < 0.86) spin = 0;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = FONT();
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';

      // mare della Calabria: onde di tilde
      const seaA = 1 - smooth(0.26, 0.42, q);
      if (seaA > 0.01) {
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if (gridA[r * cols + c]) continue;
          const v = Math.sin(c * 0.31 + r * 0.9 - t * 1.6) + Math.sin(c * 0.07 - r * 0.21 + t * 0.6) * 0.4;
          if (v > 1.22) put('~', cellX(c), cellY(r), C_GREEN, 0.26 * seaA);
          else if ((c + r * 3) % 7 === 0) put('.', cellX(c), cellY(r), C_GREEN, 0.12 * seaA);
        }
      }

      // oceano del globo
      const ocA = smooth(0.62, 0.86, q);
      const scene = live ? worldCells(spin) : null;
      if (ocA > 0.01) (live ? scene.ocean : oceanB).forEach((o) => put(o.ch, o.x, o.y, C_GREEN, o.a * ocA));

      // terre: particelle in volo oppure globo vivo
      if (!live) {
        const scramble = smooth(0.24, 0.32, q);
        for (const p of parts) {
          const e = ease(clamp((u - p.d) / 0.6, 0, 1));
          if (e <= 0) {
            if (p.dupA) continue;
            const ch = Math.random() < scramble * 0.55 ? rnd() : p.ach;
            put(ch, p.ax, p.ay, p.ak === 2 ? C_CAL : C_GREEN, p.aa);
          } else if (e >= 1) {
            if (p.dupB) continue;
            put(p.bch, p.bx, p.by, p.bk === 2 ? C_CAL : C_GREEN, p.ba);
          } else {
            const dx = p.bx - p.ax, dy = p.by - p.ay, len = Math.hypot(dx, dy) || 1;
            const off = Math.sin(Math.PI * e) * p.sw * Math.min(240, len * 0.55);
            const x = lerp(p.ax, p.bx, e) - (dy / len) * off, y = lerp(p.ay, p.by, e) + (dx / len) * off;
            if (Math.random() < 0.3) p.g = rnd();
            put(p.g, x, y, C_FLY, 0.55 + 0.45 * Math.sin(Math.PI * e));
          }
        }
      } else {
        scene.land.forEach((o) => put(o.ch, o.x, o.y, o.k === 2 ? C_CAL : C_GREEN, o.a));
      }

      // etichette (solo sulla Calabria)
      const labA = 1 - smooth(0.2, 0.28, q);
      if (labA > 0.01) {
        labels.forEach((l) => { ctx.textAlign = l.al; put(l.t, l.x, l.y, l.c, 0.85 * labA); });
        ctx.textAlign = 'center';
      }

      // casa: anello di punti che pulsa sotto il fotone
      const hA = fwd(HOME[0], HOME[1], Rw, LAT_W, HOME[0] - spin);
      const mixH = smooth(0.3, 0.8, q);
      const hx = lerp(cx, cx + hA[0], mixH), hy = lerp(cy, cy + hA[1], mixH);
      const homeA = 1 - smooth(0.84, 0.95, q);
      if (homeA > 0.01) {
        const pulse = (t % 1.8) / 1.8, rr = 14 + pulse * 46, nDots = Math.max(8, Math.round((Math.PI * 2 * rr) / (cw * 1.6)));
        for (let k = 0; k < nDots; k++) {
          const a = (k / nDots) * Math.PI * 2;
          put('·', hx + Math.cos(a) * rr, hy + Math.sin(a) * rr * 0.9, C_ORANGE, (1 - pulse) * homeA);
        }
      }
      const cr = canvas.getBoundingClientRect();
      G.cal = { x: cr.left + hx, y: cr.top + hy };

      // orbita finale fatta di punti
      const oA = smooth(0.78, 0.92, q);
      const orx = Math.min(Rw * 1.38, W * 0.47), ory = Rw * 0.3, rot = -0.32;
      if (!reduce && q > 0.8) orbA += dt * 0.9;
      const ex = Math.cos(orbA) * orx, ey = Math.sin(orbA) * ory;
      const ox = cx + ex * Math.cos(rot) - ey * Math.sin(rot), oy = cy + ex * Math.sin(rot) + ey * Math.cos(rot);
      G.orb = { x: cr.left + ox, y: cr.top + oy, behind: Math.sin(orbA) < 0 && Math.hypot(ox - cx, oy - cy) < Rw };
      if (oA > 0.01) {
        const nDots = Math.round((Math.PI * (orx + ory)) / (cw * 0.9));
        for (let k = 0; k < nDots; k++) {
          const a = (k / nDots) * Math.PI * 2, px = Math.cos(a) * orx, py = Math.sin(a) * ory;
          const x = cx + px * Math.cos(rot) - py * Math.sin(rot), y = cy + px * Math.sin(rot) + py * Math.cos(rot);
          if (Math.sin(a) < 0 && Math.hypot(x - cx, y - cy) < Rw) continue;
          put('.', x, y, C_PAPER, 0.45 * oA);
        }
      }
      ctx.globalAlpha = 1;

      // testi e HUD
      const b = smooth(0.5, 0.68, q);
      lineB.style.opacity = b;
      lineB.style.transform = `translateY(${(1 - b) * 30}px)`;
      bar.style.width = (q * 100).toFixed(1) + '%';
      hudP.textContent = q < 0.26 ? 'calabria' : q < 0.82 ? `ricomposizione ${String(Math.round(u * 100)).padStart(3, ' ')}%` : 'mondo';
      const lat = lerp(HOME[1], LAT_W, mixH), lon = (((HOME[0] - spin) + 540) % 360) - 180;
      hudC.textContent = `${lat.toFixed(2)}°n ${lon.toFixed(2)}°e`;
      const zf = lerp(R0 / Rw, 1, mixH);
      hudZ.textContent = `zoom ×${zf >= 10 ? zf.toFixed(0) : zf.toFixed(1)}`;

      if (running) requestAnimationFrame(draw);
    };

    setup();
    document.fonts && document.fonts.load(FONT()).then(() => { setup(); if (!running) draw(); });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setup(); if (!running) draw(); }, 150); });
    whenVisible(sec, (v) => { if (v && !running) { running = true; last = performance.now(); requestAnimationFrame(draw); } else if (!v) running = false; }, '50% 0px 50% 0px');
    draw();
  })();

  /* ---------- IL FOTONE: viaggio attraverso il sito ---------- */
  (() => {
    const el = $('#photon'), light = $('#photonLight'), trail = $('#photonTrail');
    const tctx = trail.getContext('2d');
    const ORANGE = '#ff5418';
    const PH = SH.ph;
    let px = -100, py = -100, ps = 28, po = 0, color = ORANGE;
    const hist = [];
    const wins = $$('.win');

    /* Ogni stazione: un intervallo di scroll [k0,k1] in cui il fotone è "agganciato" a qualcosa */
    const stations = [];

    // 1 · orbita del logo
    stations.push({
      range: (vh) => [0, vh * 0.04],
      at: () => { const c = centerOf(phFront); return { x: c.x, y: c.y, s: c.w }; }
    });

    // 2 · manifesto: il fotone segue l'ultima parola accesa
    stations.push({
      range: (vh) => { const t = docY(mText); return [t - vh * 0.8, t - vh * 0.55 + mText.offsetHeight]; },
      at: () => {
        const n = SH.lit, w = words[Math.max(0, n - 1)], r = w.getBoundingClientRect();
        return n ? { x: r.right + 16, y: r.top + r.height * 0.55, s: 18 } : { x: r.left - 22, y: r.top + r.height * 0.55, s: 18 };
      }
    });

    // 3 · spettro: surfa sulle onde e prende il colore di ogni servizio
    let litRow = -1;
    stations.push({
      range: (vh) => {
        const f = rows[0].row, l = rows[rows.length - 1].row;
        return [docY(f) + f.offsetHeight / 2 - vh * 0.5, docY(l) + l.offsetHeight * 1.1 - vh * 0.5];
      },
      at: (p) => {
        const n = rows.length, f = Math.min(p * n, n - 0.001), i = Math.floor(f), u = f - i, w = rows[i];
        litRow = i;
        const r = w.svg.getBoundingClientRect();
        const xv = 6 + u * 228, yv = 20 + Math.sin((xv / w.period) * Math.PI * 2 + w.phase) * w.amp;
        return { x: r.left + (xv / 240) * r.width, y: r.top + (yv / 40) * r.height, s: 20, c: w.color };
      },
      each: (p, on) => rows.forEach((w, i) => { const lit = on && i === litRow; if (w.lit !== lit) { w.lit = lit; w.row.classList.toggle('is-lit', lit); } })
    });

    // 4 · lavori: diventa il sole della prima finestra
    const core = $('.vis--orbit .core');
    stations.push({
      range: (vh) => { const y = docY(core) + core.offsetHeight / 2; return [y - vh * 0.58, y - vh * 0.38]; },
      at: () => { const c = centerOf(core); return { x: c.x, y: c.y, s: c.w }; },
      each: (p, on) => body.classList.toggle('photon-orbit', on)
    });

    // 5 · metodo: diventa il cursore del terminale e avvia il programma
    const term = $('#term');
    stations.push({
      range: (vh) => { const y = docY(term) + term.offsetHeight * 0.45; return [y - vh * 0.62, y - vh * 0.3]; },
      at: () => { const c = centerOf(termCursor); return { x: c.x, y: c.y, s: Math.max(14, c.h * 0.75), c: '#3dff6e' }; },
      each: (p, on) => { body.classList.toggle('photon-term', on); if (on) SH.startTyping(); }
    });

    // 6 · studio: torna al suo posto nella f fatta di cursori
    stations.push({
      range: (vh) => { const y = SH.cluster().y + scrollY; return [y - vh * 0.6, y - vh * 0.35]; },
      at: () => { const c = SH.cluster(); return { x: c.x, y: c.y, s: c.r * 1.7 }; }
    });

    // 7 · origine: sulla Calabria, poi in orbita attorno al mondo
    const origin = $('#origine');
    stations.push({
      range: (vh) => { const t = docY(origin); return [t, t + origin.offsetHeight - vh]; },
      at: (p) => {
        const g = SH.globe;
        if (!g.cal) return { x: innerWidth / 2, y: innerHeight / 2, s: 16 };
        const w = smooth(0.82, 0.95, p);
        return { x: lerp(g.cal.x, g.orb.x, w), y: lerp(g.cal.y, g.orb.y, w), s: lerp(18, 16, w), o: g.orb.behind && w > 0.5 ? 0.25 : 1 };
      }
    });

    // 8 · firma: diventa il puntino della i di fotonica
    const dot = $('#iDot');
    stations.push({
      range: (vh) => { const y = docY(dot); return [y - vh * 0.8, y - vh * 0.55]; },
      at: () => { const c = centerOf(dot); return { x: c.x, y: c.y, s: c.w }; },
      each: (p, on) => body.classList.toggle('photon-home', on && p > 0.6)
    });

    const resizeTrail = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      trail.width = innerWidth * d; trail.height = innerHeight * d;
      tctx.setTransform(d, 0, 0, d, 0, 0);
    };
    resizeTrail(); addEventListener('resize', resizeTrail);

    const drawTrail = () => {
      tctx.clearRect(0, 0, innerWidth, innerHeight);
      if (reduce) return;
      hist.push([px, py]);
      if (hist.length > 20) hist.shift();
      if (po < 0.05) { hist.length = 0; return; }
      tctx.lineCap = 'round';
      tctx.strokeStyle = color;
      tctx.shadowColor = color; tctx.shadowBlur = 12;
      for (let i = 1; i < hist.length; i++) {
        const k = i / hist.length;
        tctx.globalAlpha = k * 0.45 * po;
        tctx.lineWidth = ps * 0.5 * k;
        tctx.beginPath(); tctx.moveTo(hist[i - 1][0], hist[i - 1][1]); tctx.lineTo(hist[i][0], hist[i][1]); tctx.stroke();
      }
      tctx.globalAlpha = 1;
    };

    const frame = () => {
      updateOrbit();
      const vh = innerHeight, sY = scrollY;
      const maxS = Math.max(1, document.documentElement.scrollHeight - vh);

      // intervalli ordinati e contenuti nello scroll disponibile
      let prev = 0;
      const R = stations.map((s) => {
        let [a, b] = s.range(vh);
        a = clamp(Math.max(a, prev), 0, maxS); b = clamp(Math.max(b, a), 0, maxS);
        prev = b; return [a, b];
      });

      let target = null, active = -1, ap = 0;
      for (let i = 0; i < stations.length; i++) {
        const [a, b] = R[i];
        if (sY > b && i < stations.length - 1) continue;
        if (sY >= a || i === 0) {
          active = i; ap = b > a ? clamp((sY - a) / (b - a), 0, 1) : 1;
          target = stations[i].at(ap);
        } else {
          // in volo tra due stazioni, con una traiettoria ad arco
          const pb = R[i - 1][1];
          const t = clamp((sY - pb) / Math.max(1, a - pb), 0, 1), e = ease(t);
          const A = stations[i - 1].at(1), B = stations[i].at(0);
          const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
          const arc = Math.sin(Math.PI * e) * Math.min(160, len * 0.35) * (i % 2 ? 1 : -1);
          let x = lerp(A.x, B.x, e) - (dy / len) * arc, y = lerp(A.y, B.y, e) + (dx / len) * arc;
          const k = Math.sin(Math.PI * t);
          x = lerp(x, clamp(x, 30, innerWidth - 30), k);
          y = lerp(y, clamp(y, vh * 0.14, vh * 0.86), k);
          target = { x, y, s: lerp(A.s, B.s, e), c: e < 0.5 ? A.c : B.c, o: 1 };
        }
        break;
      }
      stations.forEach((s, i) => s.each && s.each(i === active ? ap : 0, i === active));

      const inHero = active === 0;
      hero.classList.toggle('ph-out', !inHero);
      const k = reduce || inHero ? 1 : 0.2;
      px += (target.x - px) * k; py += (target.y - py) * k; ps += (target.s - ps) * k;
      const op = inHero ? 0 : (target.o ?? 1);
      po += (op - po) * (reduce ? 1 : 0.2);
      const c = target.c || ORANGE;
      if (c !== color) { color = c; el.style.setProperty('--pc', c); light.style.setProperty('--pc', c); }

      el.style.transform = `translate3d(${px}px, ${py}px, 0) scale(${(ps / 40).toFixed(3)})`;
      el.style.opacity = po.toFixed(3);
      light.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      light.style.opacity = (po * 0.9).toFixed(3);
      PH.x = px; PH.y = py; PH.size = ps; PH.visible = !inHero && po > 0.3;

      // le finestre si accendono quando il fotone ci passa sopra
      wins.forEach((w) => {
        const r = w.getBoundingClientRect();
        const lit = PH.visible && px > r.left && px < r.right && py > r.top && py < r.bottom;
        if (w.classList.contains('is-lit') !== lit) w.classList.toggle('is-lit', lit);
      });

      drawTrail();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  })();

  /* ---------- modulo contatti → mailto ---------- */
  const form = $('#contactForm');
  const status = $('#formStatus');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    let bad = null;
    ['nome', 'email', 'messaggio'].forEach((k) => {
      const el = form.elements[k];
      const ok = el.value.trim() && (k !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !bad) bad = el;
    });
    if (bad) {
      status.textContent = '> errore: controlla i campi evidenziati';
      status.classList.add('is-error');
      bad.focus();
      return;
    }
    const servizi = fd.getAll('servizi');
    const subject = `Nuovo progetto — ${fd.get('nome')}`;
    const bodyTxt = `${fd.get('messaggio')}\n\n—\nNome: ${fd.get('nome')}\nEmail: ${fd.get('email')}` + (servizi.length ? `\nServizi: ${servizi.join(', ')}` : '');
    status.classList.remove('is-error');
    status.textContent = '> apro il tuo programma di posta…';
    location.href = `mailto:ciao@fotonica.it?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyTxt)}`;
  });
  $$('input, textarea', form).forEach((el) => el.addEventListener('input', () => el.removeAttribute('aria-invalid')));
})();
