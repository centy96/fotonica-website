/* FOTONICA — interazioni */
(() => {
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const F_PATH = $('#f-path').getAttribute('d');
  // il sito scorre; un filo di caratteri accompagna lo scorrimento e compone ogni zona
  const STEPPED = false;
  const THREAD = !reduce;
  if (THREAD) document.documentElement.classList.add('is-threaded');

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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
    const now = new Date();
    const hm = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Rome' });
    const dm = new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Europe/Rome' });
    $('#bootStamp').textContent = `${hm.format(now)} | ${dm.format(now).replace('.', '')}`;
    $('#bootYear').textContent = '#' + now.getFullYear();
    const tube = $('#tube'), out = $('#bootText'), load = $('#bootLoad'), fill = $('#bootBar');
    const msg = 'Nuova luce in arrivo...';
    const STEPS = [8, 8, 17, 25, 25, 42, 58, 66, 66, 83, 92, 100]; // avanzamento a blocchi, irregolare
    let done = false, timer;
    const finish = () => {
      if (done) return;
      done = true; clearTimeout(timer);
      boot.classList.add('is-done');
      body.classList.remove('is-booting');
      ready();
      setTimeout(() => (boot.hidden = true), 600);
    };
    const powerOff = () => { tube.classList.add('is-off'); timer = setTimeout(finish, 520); };
    const bar = (k) => {
      if (k >= STEPS.length) { timer = setTimeout(powerOff, 380); return; }
      fill.style.width = STEPS[k] + '%';
      timer = setTimeout(() => bar(k + 1), 95 + Math.random() * 90);
    };
    const type = (i) => {
      out.textContent = msg.slice(0, i);
      if (i < msg.length) timer = setTimeout(() => type(i + 1), msg[i] === ' ' ? 90 : 48 + Math.random() * 30);
      else timer = setTimeout(() => { load.classList.add('is-on'); timer = setTimeout(() => bar(0), 250); }, 260);
    };
    timer = setTimeout(() => type(1), 350);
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
  const onScrollNav = () => nav.classList.toggle('is-scrolled', scrollY > 40 || document.documentElement.classList.contains('is-deep'));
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

  /* ---------- hero: la f fatta di particelle, in ciclo ----------
     disco di accrescimento → sfera che respira → la f a punti → si dissolve → di nuovo. */
  (() => {
    const cv = document.createElement('canvas');
    cv.className = 'hero__dust'; cv.setAttribute('aria-hidden', 'true');
    hero.prepend(cv);
    const g = cv.getContext('2d');
    const TAU = Math.PI * 2;
    const N = matchMedia('(max-width: 899px)').matches ? 3200 : 6400;
    const CYCLE = 11.5, HOLD = 8.2, OUT = 1.7; // durata del ciclo, inizio e durata della dissolvenza

    // punti della f, presi dal tracciato del logo (i bordi pesano di più)
    const samples = (() => {
      const k = 0.6, w = Math.ceil(640 * k), h = Math.ceil(740 * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.scale(k, k); x.translate(-300, -240);
      x.fill(new Path2D($('#f-path').getAttribute('d')), 'evenodd');
      const d = x.getImageData(0, 0, w, h).data;
      const ins = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 127;
      const pts = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        if (!ins(i, j)) continue;
        const p = [i / k + 300, j / k + 240];
        pts.push(p);
        if (!ins(i - 1, j) || !ins(i + 1, j) || !ins(i, j - 1) || !ins(i, j + 1)) pts.push(p, p);
      }
      return pts;
    })();
    const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };

    const P = Array.from({ length: N }, () => {
      const [fx, fy] = samples[(Math.random() * samples.length) | 0];
      const orbit = Math.abs(((fx - 642) / 159) ** 2 + ((fy - 519) / 12) ** 2 - 1) < 0.45 && Math.abs(fy - 519) < 16;
      let ux = gauss(), uy = gauss(), uz = gauss(); const l = Math.hypot(ux, uy, uz) || 1;
      const jet = Math.random() < 0.11;
      return {
        fx: fx + (Math.random() - 0.5) * 1.6, fy: fy + (Math.random() - 0.5) * 1.6, orbit,
        a: Math.random() * TAU, rr: 0.34 + Math.pow(Math.random(), 0.7) * 1.05, th: gauss() * 0.05,
        jet, jy: (Math.random() - 0.5) * 2.8, jx: gauss() * 0.025,
        ux: ux / l, uy: uy / l, uz: uz / l, d: Math.random() * 0.55, tw: Math.random() * TAU,
      };
    });

    let W = 0, H = 0, dpr = 1, mx0 = 0, my0 = 0, s = 1, cx = 0, cy = 0, U = 1, mw = 0, mh = 0;
    let t0 = 0, running = false, mouse = { x: -1e4, y: -1e4 };
    const setup = () => {
      W = hero.clientWidth; H = hero.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      mx0 = heroMark.offsetLeft; my0 = heroMark.offsetTop; mw = heroMark.offsetWidth; mh = heroMark.offsetHeight;
      s = mw / 640; cx = mx0 + (642 - 300) * s; cy = my0 + (519 - 240) * s; U = mw * 0.42;
    };
    if (finePointer) {
      hero.addEventListener('mousemove', (e) => { const r = hero.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; });
      hero.addEventListener('mouseleave', () => (mouse = { x: -1e4, y: -1e4 }));
    }

    const draw = (now) => {
      // con movimento ridotto: la f a punti, ferma
      if (!reduce) { if (!running) return; requestAnimationFrame(draw); if (!body.classList.contains('is-ready')) return; }
      if (!t0) t0 = now;
      const TT = reduce ? 6 : (now - t0) / 1000, T = TT % CYCLE;
      const sc = clamp(scrollY / (H * 0.8), 0, 1), es = ease(sc);
      const w1 = ease(clamp((T - 1.6) / 1.2, 0, 1));          // disco → sfera
      const fadeIn = clamp(T / 0.7, 0, 1);
      const formedK = smooth(4.4, 5.4, T) * (1 - smooth(HOLD, HOLD + 0.4, T));
      const outT = T - HOLD;                                  // la f si dissolve

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);

      // guide sottili, come in una tavola scientifica
      const guide = fadeIn * (1 - smooth(2.6, 4, T)) + es * 0.6;
      if (guide > 0.01) {
        g.lineWidth = 1;
        g.strokeStyle = `rgba(61,255,110,${0.2 * guide})`;
        g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, H); g.stroke();
        g.beginPath(); g.arc(cx, cy - U * 0.05, U * 0.56, 0, TAU); g.stroke();
        g.strokeStyle = `rgba(200,255,214,${0.45 * guide})`;
        g.beginPath(); g.arc(cx, cy + U * 0.04, U * 0.47, 0, TAU); g.stroke();
      }

      const rot = TT * 0.55, cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(0.42), st = Math.sin(0.42);
      const Rs = U * 0.78;
      let coh = 0;
      for (const p of P) {
        // 1. disco di accrescimento (o getto verticale)
        let x, y, front = 1, b = 1;
        if (p.jet) {
          const jy = ((p.jy + T * 0.22 + 1.4) % 2.8 + 2.8) % 2.8 - 1.4;
          x = cx + p.jx * U; y = cy + jy * U * 1.25; b = 0.55 * (1 - Math.abs(jy) / 1.5);
        } else {
          const ang = p.a + T * (0.75 / (p.rr + 0.25));
          const sa = Math.sin(ang);
          x = cx + Math.cos(ang) * p.rr * U * 1.22;
          y = cy + sa * p.rr * U * 0.2 + p.th * U;
          // il buco nero copre la parte di disco che gli passa dietro
          if (sa < 0 && Math.hypot((x - cx) / (U * 0.34), (y - cy) / (U * 0.3)) < 1) front = 1 - (1 - w1) * 0.95;
        }
        // 2. sfera che respira
        const X0 = p.ux * cr + p.uz * sr, Z0 = -p.ux * sr + p.uz * cr;
        const Y1 = p.uy * ct - Z0 * st, Z1 = p.uy * st + Z0 * ct;
        const n = 1 + 0.14 * Math.sin(3 * p.ux + T * 2.1) * Math.cos(2.4 * p.uy + T * 1.4) + 0.07 * Math.sin(5 * p.uz - T * 1.7);
        const per = 1 / (1.45 - Z1 * 0.35);
        const sx = cx + X0 * Rs * n * per, sy = cy + Y1 * Rs * n * per;
        const sb = 0.35 + 0.65 * Math.pow(Math.hypot(X0, Y1), 3);   // bordi più luminosi
        x = lerp(x, sx, w1); y = lerp(y, sy, w1); b = lerp(b * front, sb, w1);
        // 3. la f
        const w2 = ease(clamp((T - 2.9 - p.d) / 1.35, 0, 1));
        coh += w2;
        if (w2 > 0) {
          let fx = mx0 + (p.fx - 300) * s, fy = my0 + (p.fy - 240) * s;
          fx += Math.sin(p.fy * 0.05 + T * 1.3 + p.tw) * 0.8 * formedK;
          fy += Math.cos(p.fx * 0.05 + T * 1.1 + p.tw) * 0.8 * formedK;
          const dx = fx - mouse.x, dy = fy - mouse.y, dd = Math.hypot(dx, dy);
          if (dd < 90) { const k = (90 - dd) / 90; fx += (dx / (dd || 1)) * k * 26; fy += (dy / (dd || 1)) * k * 26; }
          x = lerp(x, fx, w2); y = lerp(y, fy, w2); b = lerp(b, 1, w2);
        }
        // fine ciclo: la f esplode in polvere e scompare
        let vanish = 1;
        if (outT > 0) {
          const k = ease(clamp((outT - p.d * 0.6) / (OUT - 0.4), 0, 1));
          const ox = x - cx, oy = y - cy, ol = Math.hypot(ox, oy) || 1;
          const push = k * U * (0.35 + p.rr * 0.55);
          x += (ox / ol) * push + Math.sin(p.tw + outT * 2) * k * 14;
          y += (oy / ol) * push * 0.6 - k * 18 * p.rr;
          vanish = 1 - k;
        }
        // scorrendo, la f torna polvere
        if (es > 0) {
          const ang = p.a + T * 0.3, dxp = cx + Math.cos(ang) * p.rr * U * 1.7, dyp = cy + Math.sin(ang) * p.rr * U * 0.28 + p.th * U;
          x = lerp(x, dxp, es * 0.9); y = lerp(y, dyp, es * 0.9);
        }
        // dopo la nascita restano come pulviscolo, tranne quando si scorre
        const a = fadeIn * vanish * b * lerp(0.9, 0.7, es) * (0.72 + 0.28 * Math.sin(TT * 3 + p.tw));
        if (a < 0.02) continue;
        const hot = p.orbit && w2 > 0.2 || (!p.jet && p.rr < 0.6 && w1 < 0.5);
        g.fillStyle = hot ? `rgba(225,255,232,${a})` : `rgba(61,255,110,${a})`;
        g.fillRect(x, y, 1.4, 1.4);
      }

      // il fotone: un grumo di luce verde che corre sull'orbita della f
      const ph = smooth(4.2, 5, T) * (1 - smooth(HOLD, HOLD + 0.5, T)) * (1 - es);
      if (ph > 0.02) {
        const oa = TT * (TAU / 6), px = cx + Math.cos(oa) * 159 * s, py = cy + Math.sin(oa) * 12 * s;
        const gr = g.createRadialGradient(px, py, 0, px, py, 26 * s + 8);
        gr.addColorStop(0, `rgba(230,255,236,${0.9 * ph})`); gr.addColorStop(0.35, `rgba(61,255,110,${0.45 * ph})`); gr.addColorStop(1, 'rgba(61,255,110,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(px, py, 26 * s + 8, 0, TAU); g.fill();
        for (let i = 0; i < 40; i++) {
          const r = Math.abs(Math.sin(i * 12.9898 + TT * 3)) * 9 * s + 1, q = i * 2.4 + TT * 4;
          g.fillStyle = `rgba(${150 + (i % 3) * 40},255,${170 + (i % 2) * 40},${ph * 0.9})`;
          g.fillRect(px + Math.cos(q) * r, py + Math.sin(q) * r * 0.8, 1.4, 1.4);
        }
      }

      // letture di strumento attorno al segno
      const hud = fadeIn * 0.5 * (1 - es) * (1 - smooth(HOLD + OUT * 0.6, CYCLE, T));
      if (hud > 0.02 && W > 600) {
        g.font = '10px "Geist Mono", monospace'; g.fillStyle = `rgba(61,255,110,${hud * 1.3})`;
        const phase = T < 1.6 ? 'disco' : T < 2.9 ? 'sfera' : T < 4.4 ? 'messa a fuoco' : T < HOLD ? 'f' : 'dissolvenza';
        g.textAlign = 'left';
        g.fillText(`particelle ${N} · ciclo ${String(Math.floor(TT / CYCLE) + 1).padStart(2, '0')}`, mx0, my0 + mh * 0.06);
        g.fillText(`fase · ${phase}`, mx0, my0 + mh * 0.06 + 14);
        g.textAlign = 'right';
        g.fillText(`coerenza ${String(Math.round((coh / N) * 100)).padStart(3, '0')}%`, mx0 + mw, cy - U * 0.62);
        g.fillText('orbita · 6 s', mx0 + mw, cy - U * 0.62 + 14);
        g.textAlign = 'left';
        g.fillText('fotone · #3dff6e', mx0, my0 + mh * 0.95);
      }
    };

    setup();
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setup(); if (reduce) draw(performance.now()); }, 150); });
    if (reduce) { draw(performance.now()); return; }
    whenVisible(hero, (v) => { if (v && !running) { running = true; requestAnimationFrame(draw); } else if (!v) running = false; });
  })();

  /* ---------- manifesto: il fotone scrive la luce ---------- */
  const mText = $('#manifestoText');
  const hot = ['luce.', 'fuoco,', 'arriva.'];
  const mw = mText.textContent.trim().split(/\s+/);
  // una frase per riga: si legge a colpo d'occhio
  mText.innerHTML = mw.map((w, i) => `<span class="w${hot.includes(w) ? ' hot' : ''}">${w}</span>${i < mw.length - 1 ? (/\.$/.test(w) ? '<br>' : ' ') : ''}`).join('');
  const words = $$('.w', mText);
  words.forEach((w, i) => w.style.setProperty('--i', i));
  const lightWords = () => {
    const r = mText.getBoundingClientRect();
    const p = (innerHeight * 0.8 - r.top) / (r.height + innerHeight * 0.25);
    const n = reduce || THREAD ? words.length : STEPPED ? (r.top < innerHeight && r.bottom > 0 ? words.length : 0) : Math.round(clamp(p, 0, 1) * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  let mTick = false;
  addEventListener('scroll', () => { if (!mTick) { mTick = true; requestAnimationFrame(() => { lightWords(); mTick = false; }); } }, { passive: true });
  lightWords();

  /* ---------- spettro: onde (il fotone ci surfa sopra) ---------- */
  const rows = $$('.wave-row').map((row) => ({
    row, svg: $('svg', row), path: $('path', row),
    color: getComputedStyle(row).getPropertyValue('--c').trim(),
    period: 16 + ((+row.dataset.nm - 400) / 300) * 58, amp: 6, phase: Math.random() * 10, hover: false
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
        const active = w.hover;
        w.amp += ((active ? 15 : 6) - w.amp) * 0.1;
        w.phase -= active ? 0.12 : 0.025;
        drawWave(w);
      });
      requestAnimationFrame(loop);
    };
    whenVisible($('#servizi'), (v) => { if (v && !on) { on = true; loop(); } else if (!v) on = false; });
  }

  /* ---------- progetti personali: lo schedario, in caratteri ----------
     dietro le schede divisorie delle categorie, al centro la scheda tirata fuori, davanti le linguette dei progetti
     e il frontale col maniglione. Scelta una linguetta, la scheda scende nel cassetto e sale la nuova, decodificandosi. */
  (() => {
    const sec = $('#personali'), canvas = $('#labDrawer'), tabsEl = $('#labTabs');
    if (!sec || !canvas || !tabsEl) return;
    const ctx = canvas.getContext('2d');
    const btns = $$('button', tabsEl);
    const P = btns.map((b) => ({ ...b.dataset }));
    const CATS = ['TIPOGRAFIA', 'MUSICA', 'EDITORIA', 'CODICE', 'FOTOGRAFIA', 'OGGETTI'];
    const STEPS = ['IDEA', 'BOZZA', 'PROVA', 'LANCIO'];
    const SCR = '!<>-_\\/[]{}=+*^?#01$%&', RAMP = ' .:-=+*#%@';
    const COL = ['rgba(61,255,110,.3)', 'rgba(61,255,110,.66)', '#3dff6e', '#eaffef'];
    const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const FONT = () => `500 ${fs}px "Geist Mono", ui-monospace, monospace`;
    let W = 0, H = 0, dpr = 1, fs = 12, cw = 7, chh = 14, cols = 0, rows = 0, ox = 0;
    let B = [], L = null, IV = null, G = null;
    let sel = 0, want = 0, phase = reduce ? 'idle' : 'hidden', t0 = 0, dec0 = -1e9, off = 0, downFrom = 0;
    let hover = -1, running = false, lastKey = '', scram = false, dp = 9, tick = 0;

    /* ---- la griglia di caratteri: chi disegna dopo copre chi sta dietro ---- */
    const put = (c, r, chr, lv = 1, inv = 0) => {
      if (c < 0 || c >= cols || r < 0 || r >= rows) return;
      if (scram && chr !== ' ' && hs(c, r) * 0.75 + 0.25 * clamp((r - G.t) / 26, 0, 1) > dp) chr = SCR[Math.floor(hs(c + tick, r) * SCR.length)];
      const i = r * cols + c; B[i] = chr; L[i] = lv; IV[i] = inv;
    };
    const text = (c, r, s, lv = 1, inv = 0) => { for (let k = 0; k < s.length; k++) put(c + k, r, s[k], lv, inv); };
    const hl = (c0, c1, r, chr, lv = 1, inv = 0) => { for (let c = c0; c <= c1; c++) put(c, r, chr, lv, inv); };
    const vl = (c, r0, r1, chr, lv = 1) => { for (let r = r0; r <= r1; r++) put(c, r, chr, lv); };
    const erase = (c0, r0, c1, r1) => {
      for (let r = Math.max(0, r0); r <= Math.min(rows - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(cols - 1, c1); c++) { const i = r * cols + c; B[i] = ' '; L[i] = 0; IV[i] = 0; }
    };
    const box = (a, t, b, btm, lv = 1) => {
      hl(a + 1, b - 1, t, '-', lv); put(a, t, '+', lv); put(b, t, '+', lv);
      vl(a, t + 1, btm - 1, '|', lv); vl(b, t + 1, btm - 1, '|', lv);
      if (btm < rows) { hl(a + 1, b - 1, btm, '-', lv); put(a, btm, '+', lv); put(b, btm, '+', lv); }
    };
    const fit = (s, n) => (s.length > n ? s.slice(0, Math.max(0, n)) : s);
    // titolo giustificato: la prima parola a sinistra, l'ultima a destra
    const justify = (c0, c1, r, s, lv, inv) => {
      const w = s.split(' '), n = c1 - c0 + 1;
      if (w.length < 2) { text(c0, r, fit(s, n), lv, inv); return; }
      const rest = w.slice(1).join(' ');
      text(c0, r, fit(w[0], n), lv, inv); text(Math.max(c0 + w[0].length + 1, c1 - rest.length + 1), r, fit(rest, n - w[0].length - 1), lv, inv);
    };
    const spaced = (s, n) => { const t = s.split('').join(' '); return t.length <= n ? t : fit(s, n); };

    /* ---- le illustrazioni delle schede: disegnate in piccolo, poi lette come luce ---- */
    const art = document.createElement('canvas'), ag = art.getContext('2d', { willReadFrequently: true });
    const ARTS = {
      type: (g, w, h) => {
        g.globalAlpha = 0.5;
        [0.2, 0.47, 0.86].forEach((y) => g.fillRect(0, h * y, w, Math.max(1, h * 0.022)));
        g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.font = `italic 700 ${h * 0.95}px Georgia, "Times New Roman", serif`; g.fillText('S', w * 0.33, h * 0.86);
        g.font = `700 ${h * 0.58}px Georgia, "Times New Roman", serif`; g.fillText('a', w * 0.74, h * 0.86);
      },
      radio: (g, w, h, t) => {
        const cx = w / 2, cy = h * 0.32, lw = Math.max(1.5, h * 0.035);
        g.lineWidth = lw;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - w * 0.14, h); g.moveTo(cx, cy); g.lineTo(cx + w * 0.14, h);
        for (let k = 1; k < 4; k++) { const y = cy + (h - cy) * (k / 4), d = w * 0.14 * (k / 4); g.moveTo(cx - d, y); g.lineTo(cx + d, y); }
        g.stroke();
        g.beginPath(); g.arc(cx, cy, lw * 1.8, 0, Math.PI * 2); g.fill();
        for (let k = 0; k < 4; k++) {
          const f = (t * 0.35 + k / 4) % 1, r = (0.12 + 0.88 * f) * Math.min(w * 0.5, h * 0.75);
          g.globalAlpha = 1 - f;
          g.beginPath(); g.arc(cx, cy, r, -0.55, 0.55); g.stroke();
          g.beginPath(); g.arc(cx, cy, r, Math.PI - 0.55, Math.PI + 0.55); g.stroke();
        }
        g.globalAlpha = 1;
      },
      zine: (g, w, h, t) => {
        const pw = w * 0.56, ph = h * 0.84, lw = Math.max(1.5, h * 0.03);
        g.lineWidth = lw;
        for (let k = 2; k >= 0; k--) {
          const x = w * 0.18 + k * w * 0.07, y = h * 0.06 + k * h * 0.035 + (k === 0 ? Math.sin(t * 2) * h * 0.012 : 0);
          g.fillStyle = '#000'; g.fillRect(x, y, pw, ph);
          g.globalAlpha = k ? 0.55 : 1; g.fillStyle = g.strokeStyle = '#fff'; g.strokeRect(x, y, pw, ph); g.globalAlpha = 1;
          if (!k) {
            g.font = `700 ${ph * 0.3}px "Geist Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText('404', x + pw / 2, y + ph * 0.25);
            const s = pw / 9;
            for (let yy = y + ph * 0.5; yy < y + ph - s * 0.4; yy += s) for (let xx = x + s * 0.7; xx < x + pw - s * 0.4; xx += s) {
              const rr = s * 0.48 * clamp((yy - (y + ph * 0.45)) / (ph * 0.55), 0.15, 1);
              g.beginPath(); g.arc(xx, yy, rr, 0, Math.PI * 2); g.fill();
            }
          }
        }
      },
      lens: (g, w, h, t) => {
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.47, lw = Math.max(1.5, h * 0.03);
        g.lineWidth = lw;
        g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(cx, cy, R * 0.8, 0, Math.PI * 2); g.fill();
        // il diaframma: sei lamelle che respirano
        const a0 = t * 0.5, rr = R * (0.36 + 0.12 * Math.sin(t * 1.3));
        g.fillStyle = '#000'; g.beginPath();
        for (let k = 0; k < 6; k++) { const a = a0 + (k / 6) * Math.PI * 2; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - rr * 0.35, cy - rr * 0.35, rr * 0.16, 0, Math.PI * 2); g.fill();
      }
    };
    const drawArt = (kind, c0, r0, nc, nr, t) => {
      if (nc < 4 || nr < 3 || !ARTS[kind]) return;
      const SX = 4, SY = 8, w = nc * cw, h = nr * chh;
      art.width = nc * SX; art.height = nr * SY;
      ag.setTransform(1, 0, 0, 1, 0, 0); ag.fillStyle = '#000'; ag.fillRect(0, 0, art.width, art.height);
      ag.setTransform(SX / cw, 0, 0, SY / chh, 0, 0);
      ag.fillStyle = ag.strokeStyle = '#fff'; ag.globalAlpha = 1;
      ARTS[kind](ag, w, h, t);
      const d = ag.getImageData(0, 0, art.width, art.height).data;
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
        let s = 0;
        for (let yy = 0; yy < SY; yy += 2) for (let xx = 0; xx < SX; xx++) s += d[((r * SY + yy) * art.width + c * SX + xx) * 4];
        const v = s / ((SY / 2) * SX * 255);
        if (v < 0.07) continue;
        put(c0 + c, r0 + r, RAMP[Math.min(9, 1 + Math.floor(v * 9))], v > 0.75 ? 3 : v > 0.4 ? 2 : 1);
      }
    };

    /* ---- i pezzi dello schedario ---- */
    // una scheda divisoria: bordo con la linguetta, fianchi giù fino al frontale. mode: 1 scelta (in negativo), 2 sotto il mouse
    const divider = (y, left, right, a, b, label, lv, mode = 0) => {
      erase(left, y + 1, right, G.yd);
      erase(a + 1, y - 1, b - 1, y);
      hl(left + 1, right - 1, y, '_', 0);
      vl(left, y + 1, G.yd, '|', 0); vl(right, y + 1, G.yd, '|', 0);
      hl(a + 1, b - 1, y - 1, '_', mode ? 2 : lv);
      put(a, y, '/', mode ? 2 : lv); put(b, y, '\\', mode ? 2 : lv);
      const lab = mode === 2 ? `>${label}<` : label, s = Math.floor((b - a - 1 - lab.length) / 2);
      if (mode === 1) hl(a + 1, b - 1, y, ' ', 3, 1);
      text(a + 1 + Math.max(0, s), y, fit(lab, b - a - 1), mode ? 3 : lv, mode === 1 ? 1 : 0);
    };
    const tabAt = (k, tw) => { const a = k % 2 ? Math.round(cols / 2) - 1 : Math.round(cols / 2) - tw + 2; return [a, a + tw]; };

    const card = (t, now) => {
      const { cl, cr, yd } = G, pj = P[sel];
      erase(cl, t + 1, cr, yd);
      hl(cl + 1, cr - 1, t, '-', 1); put(cl, t, '.', 1); put(cr, t, '.', 1);
      vl(cl, t + 1, yd, '|', 1); vl(cr, t + 1, yd, '|', 1);
      // la linguetta della scheda, in negativo, col suo numero
      const a = cl + 3, b = a + 10;
      hl(a + 2, b - 2, t - 2, '_', 2);
      put(a + 1, t - 1, '/', 2); put(b - 1, t - 1, '\\', 2); hl(a + 2, b - 2, t - 1, ' ', 3, 1);
      put(a, t, '/', 2); put(b, t, '\\', 2); hl(a + 1, b - 1, t, ' ', 3, 1);
      text(a + 3, t - 1, `_0${sel + 1}_`, 3, 1);
      // il foglio e la cornice puntinata
      const sl = cl + 2, sr = cr - 2, st = t + 2;
      hl(sl + 1, sr - 1, st, '-', 0); put(sl, st, '+', 0); put(sr, st, '+', 0);
      vl(sl, st + 1, yd, '|', 0); vl(sr, st + 1, yd, '|', 0);
      const dl = sl + 2, dr = sr - 2, dt = st + 1;
      hl(dl, dr, dt, '.', 0); vl(dl, dt + 1, yd, ':', 0); vl(dr, dt + 1, yd, ':', 0);
      const c0 = dl + 2, c1 = dr - 2, r0 = dt + 2, w = c1 - c0 + 1;
      scram = true;
      // intestazione: nome in negativo, sottotitolo spaziato, riquadro immagine con la X
      const xw = Math.max(9, Math.round(w * 0.28)), tw = w - xw - 2;
      hl(c0, c0 + tw - 1, r0, ' ', 3, 1);
      justify(c0 + 1, c0 + tw - 2, r0, pj.title, 3, 1);
      const sp = spaced(pj.sub, tw - 2);
      put(c0, r0 + 1, '|', 2); put(c0 + tw - 1, r0 + 1, '|', 2); text(c0 + 1 + Math.floor((tw - 2 - sp.length) / 2), r0 + 1, sp, 2);
      hl(c0 + 1, c0 + tw - 2, r0 + 2, '-', 1); put(c0, r0 + 2, '+', 1); put(c0 + tw - 1, r0 + 2, '+', 1);
      text(c0, r0 + 3, fit(`N.0${sel + 1} / ${pj.year} / ${pj.name}`, tw), 0);
      const xa = c0 + tw + 2, xb = c1;
      box(xa, r0, xb, r0 + 4, 1);
      // le due diagonali, basse e larghe: ogni colonna sceglie il segno alla sua altezza
      const iw = xb - xa - 1;
      for (let k = 0; k < iw; k++) {
        const y = ((k + 0.5) / iw) * 3, row = Math.min(2, Math.floor(y)), f = y - row, g = f < 0.34 ? "'" : f < 0.67 ? '-' : '.';
        put(xa + 1 + k, r0 + 1 + row, g, 1);
        put(xb - 1 - k, r0 + 1 + row, g, 1);
      }
      for (let c = c0; c <= c1; c++) put(c, r0 + 5, '.', 0);
      // sotto: lo schema a sinistra, i dati a destra
      const bw = Math.round(w * 0.44), ra = c0 + bw + 3;
      text(c0, r0 + 6, 'SCHEMA', 0); text(ra, r0 + 6, 'SCHEDA', 0);
      box(c0, r0 + 7, c0 + bw, yd + 2, 1);
      const nr = clamp(G.yf - 2 - (r0 + 8), 3, 11);
      drawArt(pj.art, c0 + 1, r0 + 8, bw - 1, nr, now / 1000);
      for (let r = r0 + 7; r <= r0 + 10; r++) hl(ra, c1, r, ' ', 3, 1);
      text(ra + 1, r0 + 8, fit(pj.type.toUpperCase(), c1 - ra - 1), 3, 1);
      text(ra + 1, r0 + 9, fit(`${pj.state.toUpperCase()} / ${pj.year}`, c1 - ra - 1), 3, 1);
      text(ra, r0 + 12, 'AVANZAMENTO', 0);
      box(ra, r0 + 13, c1, r0 + 15, 1);
      const n = +pj.steps, blink = Math.floor(now / 500) % 2;
      const dot = (k) => (k < n - 1 || (k === n - 1 && !blink) ? '@' : 'o');
      let line = STEPS.map((s, k) => `${dot(k)} ${s}`).join('  ');
      if (line.length > c1 - ra - 3) line = STEPS.map((s, k) => dot(k)).join('--') + ` ${n}/4`;
      text(ra + 2, r0 + 14, fit(line, c1 - ra - 3), 2);
      text(ra, r0 + 17, fit(`RIF. FTN-0${sel + 1}-${pj.year.slice(2)}`, c1 - ra + 1), 0);
      scram = false;
    };

    const front = () => {
      const { x0, x1, yd, hh } = G, L0 = x0 - 2, R0 = x1 + 2;
      erase(L0, yd, R0, rows - 1);
      hl(L0 + 1, R0 - 1, yd, '_', 1);
      put(L0, yd + 1, '|', 1); put(R0, yd + 1, '|', 1); hl(L0 + 1, R0 - 1, yd + 1, '_', 1);
      for (let i = 0; i < hh; i++) {
        const r = yd + 2 + i, l = L0 + 1 + i, rr = R0 - 1 - i;
        put(l, r, '\\', 1); put(rr, r, '/', 1);
        if (i === hh - 1) hl(l + 1, rr - 1, r, '_', 1);
      }
      // il maniglione: tre barre impilate
      const hw = clamp(Math.round((R0 - L0) * 0.2) | 1, 11, 21), hr = yd + 2 + Math.floor(hh * 0.38), hc = Math.round((L0 + R0) / 2 - hw / 2);
      text(hc, hr, `.${'-'.repeat(hw - 2)}.`, 2);
      text(hc, hr + 1, `(${'_'.repeat(hw - 2)})`, 2);
      text(hc + 1, hr + 2, `(${'_'.repeat(hw - 4)})`, 2);
      text(hc + 2, hr + 3, `(${'_'.repeat(hw - 6)})`, 2);
    };

    /* ---- misure ---- */
    const setup = () => {
      const rc = canvas.getBoundingClientRect();
      if (rc.width < 60 || rc.height < 60) return;
      W = rc.width; H = rc.height; dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr;
      fs = W >= 700 ? 11 : 10;
      ctx.font = FONT(); cw = ctx.measureText('M').width || fs * 0.6; chh = Math.round(fs * 1.2);
      cols = Math.floor(W / cw); rows = Math.floor(H / chh); ox = (W - cols * cw) / 2;
      B = new Array(cols * rows).fill(' '); L = new Uint8Array(cols * rows); IV = new Uint8Array(cols * rows);
      const NB = cols < 70 ? 4 : 6, hh = clamp(Math.round(rows * 0.16), 7, 10);
      const x0 = 3, x1 = cols - 4, yd = rows - 2 - hh, yf = yd - 8;
      const tw = clamp(Math.round(cols * 0.24), 14, 22);
      G = { NB, hh, x0, x1, yd, yf, tw, t: 2 + (NB - 1) * 2 + 3, cl: x0 + 1, cr: x1 - 1 };
      // le linguette vere (bottoni) sopra quelle disegnate
      btns.forEach((b, k) => {
        const [a, bb] = tabAt(k, tw), y = yf + k * 2;
        Object.assign(b.style, { left: ox + a * cw + 'px', top: (y - 1) * chh + 'px', width: (bb - a + 1) * cw + 'px', height: 2 * chh + 'px' });
      });
      lastKey = '';
    };

    const fill = () => {
      const pj = P[sel];
      $('#labName').textContent = pj.name; $('#labYear').textContent = pj.year;
      $('#labType').textContent = pj.type; $('#labState').textContent = pj.state;
      $('#labDesc').textContent = pj.desc;
      ['.lab__table', '#labDesc'].forEach((s) => { const el = $(s); el.classList.toggle('is-flick', false); void el.offsetWidth; el.classList.toggle('is-flick', true); });
      btns.forEach((b, k) => b.setAttribute('aria-pressed', k === sel ? 'true' : 'false'));
    };
    const choose = (k) => {
      want = k;
      if (reduce) { sel = k; fill(); draw(); return; }
      if (k === sel && phase !== 'down') return;
      if (phase !== 'down') { downFrom = off; phase = 'down'; t0 = performance.now(); }
      if (!running) requestAnimationFrame(draw);
    };
    btns.forEach((b, k) => {
      b.addEventListener('click', () => choose(k));
      b.addEventListener('mouseenter', () => { hover = k; if (!running) draw(); });
      b.addEventListener('mouseleave', () => { if (hover === k) hover = -1; if (!running) draw(); });
      b.addEventListener('focus', () => { hover = k; });
      b.addEventListener('blur', () => { if (hover === k) hover = -1; });
    });

    const draw = (now) => {
      now = now || performance.now();
      if (!G) { if (running) requestAnimationFrame(draw); return; }
      const low = G.yf + 3 - G.t;
      if (phase === 'hidden') off = low;
      else if (phase === 'down') {
        const k = clamp((now - t0) / 300, 0, 1);
        off = Math.round(downFrom + (low - downFrom) * k * k);
        if (k >= 1) { sel = want; fill(); phase = 'up'; t0 = now; dec0 = now; }
      } else if (phase === 'up') {
        const k = clamp((now - t0) / 620, 0, 1);
        off = Math.round(low * Math.pow(1 - k, 3));
        if (k >= 1) phase = 'idle';
      } else off = 0;
      dp = reduce ? 9 : (now - dec0) / 850;
      const busy = phase === 'down' || phase === 'up' || dp < 1.1;
      tick = Math.floor(now / 70);
      const key = `${off}|${busy ? Math.floor(now / 40) : Math.floor(now / 140)}|${hover}|${sel}|${W}x${H}`;
      if (key !== lastKey) {
        lastKey = key;
        B.fill(' '); L.fill(0); IV.fill(0);
        const pj = P[sel];
        for (let k = 0; k < G.NB; k++) {
          const y = 2 + k * 2, ins = G.NB - 1 - k, [a, b] = tabAt(k, G.tw), on = +pj.cat === k;
          divider(y, G.x0 + 2 + ins, G.x1 - 2 - ins, a, b, CATS[k], on ? 3 : 0);
        }
        card(G.t + off, now);
        for (let k = 0; k < P.length; k++) {
          const [a, b] = tabAt(k, G.tw);
          divider(G.yf + k * 2, G.x0, G.x1, a, b, P[k].title, 1, k === sel && phase !== 'down' ? 1 : k === hover ? 2 : 0);
        }
        front();
        render();
      }
      if (running && !reduce) requestAnimationFrame(draw);
    };

    const render = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.font = FONT(); ctx.textBaseline = 'top';
      // il negativo: blocchi pieni di luce, i caratteri scavati dentro
      ctx.fillStyle = '#3dff6e'; ctx.globalAlpha = 0.92;
      for (let r = 0; r < rows; r++) {
        let c = 0;
        while (c < cols) {
          if (!IV[r * cols + c]) { c++; continue; }
          const s = c; while (c < cols && IV[r * cols + c]) c++;
          ctx.fillRect(ox + s * cw, r * chh, (c - s) * cw + 0.5, chh + 0.5);
        }
      }
      ctx.globalAlpha = 1;
      for (let lv = 0; lv < 4; lv++) {
        ctx.fillStyle = COL[lv];
        for (let i = 0; i < B.length; i++) if (L[i] === lv && !IV[i] && B[i] !== ' ') ctx.fillText(B[i], ox + (i % cols) * cw, Math.floor(i / cols) * chh + 1);
      }
      ctx.fillStyle = '#010402';
      for (let i = 0; i < B.length; i++) if (IV[i] && B[i] !== ' ') ctx.fillText(B[i], ox + (i % cols) * cw, Math.floor(i / cols) * chh + 1);
    };

    setup(); fill(); draw();
    document.fonts && document.fonts.load(FONT()).then(() => { setup(); draw(); });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setup(); draw(); }, 150); });
    if (reduce) return;
    whenVisible(sec, (v) => {
      if (v && !running) { running = true; requestAnimationFrame(draw); } else if (!v) running = false;
    }, '20% 0px 20% 0px');
    // la prima volta che lo schedario entra in vista, la scheda sale dal cassetto
    whenVisible(canvas, (v) => { if (v && phase === 'hidden') { phase = 'up'; t0 = performance.now(); dec0 = t0; } }, '0px 0px -25% 0px');
  })();

  /* ---------- metodo: un circuito stampato, in caratteri ----------
     alimentazione → quattro chip collegati da piste e componenti; a ogni ingresso la corrente li accende uno dopo l'altro. */
  (() => {
    const sec = $('#metodo'), box = $('#route'), canvas = $('#routeMap');
    if (!sec || !box || !canvas) return;
    const ctx = canvas.getContext('2d');
    const items = $$('#routeSteps li');
    const DUR = 3800;                                    // ms perché la corrente attraversi tutto il circuito
    const hsh = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

    let W = 0, H = 0, dpr = 1, fs = 12, cw = 7, ch = 14, cols = 0, rows = 0, tall = false;
    let board = null, path = [], chips = [], power = null, running = false, last = '';
    const FONT = () => `500 ${fs}px "Geist Mono", ui-monospace, monospace`;
    const BOLD = () => `700 ${fs}px "Geist Mono", ui-monospace, monospace`;

    // dove stanno i chip: in fila su schermi larghi, in colonna sui telefoni
    const layout = () => tall
      ? [[0.13, 0.13, 's-r'], [0.13, 0.38, 's-r'], [0.13, 0.63, 's-r'], [0.13, 0.88, 's-r']]
      : [[0.1, 0.42, 'v-a a-l'], [0.37, 0.6, 'v-b a-c'], [0.63, 0.42, 'v-a a-c'], [0.9, 0.6, 'v-b a-r']];

    // componenti sulle piste, in orizzontale e in verticale
    const PARTS = [
      { h: '/\\/\\/', v: ['>', '<', '>', '<'] },        // resistenza
      { h: '-||-', v: ['=', ' ', '='] },                // condensatore
      { h: '->|-', v: ['V', '-'] },                     // diodo
    ];

    const setup = () => {
      W = box.clientWidth; H = box.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
      if (!W || !H) return;
      tall = H > W * 1.05;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      fs = W < 600 ? 10 : 12;
      ctx.font = FONT(); cw = ctx.measureText('M').width || fs * 0.6; ch = Math.round(fs * 1.25);
      cols = Math.floor(W / cw); rows = Math.floor(H / ch);
      const busy = new Uint8Array(cols * rows);
      const mark = (c, r, pad = 1) => { for (let dr = -pad; dr <= pad; dr++) for (let dc = -pad; dc <= pad; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) busy[rr * cols + cc] = 1; } };

      // i chip, in celle
      const half = tall ? 3 : 4;
      chips = layout().map(([x, y]) => ({ c: clamp(Math.round((x * W) / cw), half + 2, cols - half - 3), r: clamp(Math.round((y * H) / ch), 3, rows - 4), f: 0 }));
      chips.forEach((k) => { for (let dr = -1; dr <= 1; dr++) for (let dc = -half; dc <= half; dc++) mark(k.c + dc, k.r + dr, 1); });

      // la pista principale: un carattere per cella, in ordine di corrente
      path = [];
      const at = (c, r, chr) => { path.push({ c, r, chr }); mark(c, r, 1); };
      const run = (c0, r0, c1, r1) => {          // tratto dritto, estremo iniziale escluso
        const dc = Math.sign(c1 - c0), dr = Math.sign(r1 - r0);
        for (let c = c0 + dc, r = r0 + dr; ; c += dc, r += dr) { at(c, r, dc ? '=' : '|'); if (c === c1 && r === r1) break; }
      };
      const corner = () => { if (path.length) path[path.length - 1].chr = '+'; };
      const part = (from, to, p, vert) => {        // monta un componente a metà di un tratto della pista
        const g = vert ? p.v : p.h.split(''), mid = Math.floor((from + to) / 2) - Math.floor(g.length / 2);
        if (to - from < g.length + 2) return false;
        g.forEach((chr, j) => { const s = path[mid + j]; if (s) { s.chr = chr; s.part = true; } });
        return true;
      };
      if (!tall) {
        const k0 = chips[0];
        power = { c: 1, r: k0.r, txt: '[+5V]' };
        mark(1, k0.r, 1); for (let c = 1; c < 7; c++) mark(c, k0.r, 1);
        let cc = 6; at(cc, k0.r, '=');
        run(cc, k0.r, k0.c - half - 1, k0.r);
        for (let k = 0; k < chips.length; k++) {
          const a = chips[k];
          a.f = path.length;                                  // qui la corrente entra nel chip
          if (k === chips.length - 1) break;
          const b = chips[k + 1], sx = a.c + half + 1, ex = b.c - half - 1, mx = Math.round((sx + ex) / 2);
          at(sx, a.r, '=');
          const s0 = path.length; run(sx, a.r, mx, a.r); const s1 = path.length; corner();
          run(mx, a.r, mx, b.r); corner();
          const s2 = path.length; run(mx, b.r, ex, b.r); const s3 = path.length;
          if (!part(s0, s1 - 1, PARTS[k], false)) part(s2, s3 - 1, PARTS[k], false);
        }
      } else {
        const k0 = chips[0];
        power = { c: k0.c - 2, r: 0, txt: '[+5V]' };
        for (let c = k0.c - 2; c < k0.c + 3; c++) mark(c, 0, 1);
        at(k0.c, 1, '|'); run(k0.c, 1, k0.c, k0.r - 2);
        for (let k = 0; k < chips.length; k++) {
          const a = chips[k];
          a.f = path.length;
          if (k === chips.length - 1) break;
          const b = chips[k + 1];
          at(a.c, a.r + 2, '|');
          const s0 = path.length; run(a.c, a.r + 2, b.c, b.r - 2); const s1 = path.length;
          part(s0, s1 - 1, PARTS[k], true);
        }
      }
      const n = Math.max(1, path.length);
      path.forEach((s, i) => (s.f = i / n));
      chips.forEach((k) => (k.f = k.f / n));

      // la scheda: reticolo di fori, piste secondarie e piedini dei chip, fermi e tenui
      board = document.createElement('canvas');
      board.width = canvas.width; board.height = canvas.height;
      const g = board.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.font = FONT(); g.textBaseline = 'top'; g.fillStyle = '#3dff6e';
      for (let r = 1; r < rows; r += 2) for (let c = 2; c < cols; c += 4) if (!busy[r * cols + c]) { g.globalAlpha = 0.07; g.fillText('.', c * cw, r * ch); }
      // piedini sopra e sotto i chip (di lato sui telefoni non c'è posto: c'è il testo)
      g.globalAlpha = 0.32;
      chips.forEach((k) => {
        if (tall) { g.fillText('-', (k.c - half - 1) * cw, k.r * ch); return; }
        for (let dc = -half + 2; dc <= half - 2; dc += 2) { if (dc === 0) continue; g.fillText('|', (k.c + dc) * cw, (k.r - 2) * ch); g.fillText('|', (k.c + dc) * cw, (k.r + 2) * ch); }
      });
      // piste secondarie: a L, con un foro passante a ogni capo
      const free = (c, r) => c > 0 && r > 0 && c < cols - 1 && r < rows - 1 && !busy[r * cols + c];
      const tries = Math.round((cols * rows) / 18);
      for (let i = 0; i < tries; i++) {
        const c0 = Math.floor(hsh(i, 1.7) * cols), r0 = Math.floor(hsh(i, 5.3) * rows);
        const lh = 3 + Math.floor(hsh(i, 9.1) * (tall ? 7 : 14)), lv = 1 + Math.floor(hsh(i, 2.2) * 5);
        const dx = hsh(i, 3.3) < 0.5 ? -1 : 1, dy = hsh(i, 7.7) < 0.5 ? -1 : 1;
        const cells = [[c0, r0, 'o']];
        for (let j = 1; j <= lh; j++) cells.push([c0 + dx * j, r0, '-']);
        cells[cells.length - 1][2] = '+';
        for (let j = 1; j <= lv; j++) cells.push([c0 + dx * lh, r0 + dy * j, '|']);
        cells[cells.length - 1][2] = 'o';
        if (!cells.every(([c, r]) => free(c, r))) continue;
        g.globalAlpha = 0.13 + hsh(i, 4.4) * 0.1;
        cells.forEach(([c, r, chr]) => { g.fillText(chr, c * cw, r * ch); });
        cells.forEach(([c, r]) => (busy[r * cols + c] = 1));
        // un piccolo integrato ogni tanto, appoggiato alla pista
        if (!tall && hsh(i, 6.6) < 0.12) {
          const bc = c0 + dx * Math.floor(lh / 2) - 2, br = r0 - dy * 2;
          if ([0, 1, 2, 3, 4, 5].every((j) => free(bc + j, br) && free(bc + j, br - dy))) {
            g.globalAlpha = 0.16; g.fillText('[####]', bc * cw, br * ch);
            for (let j = 0; j < 6; j++) busy[br * cols + bc + j] = 1;
          }
        }
      }
      // posizioni dei testi
      layout().forEach(([, , cls], k) => {
        const li = items[k], m = chips[k]; if (!li || !m) return;
        ['s-r', 's-l', 'v-a', 'v-b', 'a-l', 'a-c', 'a-r'].forEach((x) => li.classList.toggle(x, cls.split(' ').includes(x)));
        li.style.setProperty('--x', (((m.c + 0.5) * cw) / W * 100).toFixed(2) + '%');
        li.style.setProperty('--y', (((m.r + 0.5) * ch) / H * 100).toFixed(2) + '%');
      });
      last = '';
    };

    // la corrente parte quando il circuito entra in vista e lo attraversa da sola; uscito, si riarma
    let pt0 = null;
    const progress = (now) => {
      if (reduce) return 1;
      const r = box.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) pt0 = null;
      else if (pt0 === null && r.top < innerHeight * 0.75) pt0 = now;
      return pt0 === null ? 0 : clamp((now - pt0) / DUR, 0, 1);
    };
    const glow = (x, y, r, a) => {
      const gl = ctx.createRadialGradient(x, y, 0, x, y, r);
      gl.addColorStop(0, `rgba(61,255,110,${a})`); gl.addColorStop(1, 'rgba(61,255,110,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = gl; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };

    const draw = (now) => {
      now = now || performance.now();
      if (!board || !W) { if (running) requestAnimationFrame(draw); return; }
      const p = progress(now), q = p < 1 ? 1 - Math.pow(1 - p, 1.5) : 1;
      const t = now / 1000, done = q >= 1;
      const key = `${q.toFixed(4)}|${done ? Math.floor(t * 16) : ''}|${W}x${H}`;
      if (key !== last) {
        last = key;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1; ctx.drawImage(board, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.textBaseline = 'top';
        const half = tall ? 3 : 4;

        // alimentazione
        if (power) { ctx.font = BOLD(); ctx.fillStyle = q > 0 ? '#c8ffd6' : '#3dff6e'; ctx.globalAlpha = q > 0 ? 1 : 0.4; ctx.fillText(power.txt, power.c * cw, power.r * ch); }

        // la pista: spenta, poi accesa dalla corrente; a circuito chiuso scorrono gli impulsi
        ctx.font = BOLD();
        let head = null;
        path.forEach((s, i) => {
          const lit = s.f <= q;
          if (!lit) { ctx.globalAlpha = s.part ? 0.35 : 0.2; ctx.fillStyle = '#3dff6e'; ctx.fillText(s.chr, s.c * cw, s.r * ch); return; }
          let a = 0.85, col = s.part ? '#c8ffd6' : '#3dff6e';
          if (!done) { const near = clamp(1 - (q - s.f) * 10, 0, 1); a = 0.8 + near * 0.2; if (near > 0.6) col = '#ffffff'; }
          else if (((i - t * 22) % 16 + 16) % 16 < 2.5) { col = '#ffffff'; a = 1; }      // impulsi di corrente
          ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillText(s.chr, s.c * cw, s.r * ch);
          head = s;
        });
        if (head && !done) {
          const x = head.c * cw + cw / 2, y = head.r * ch + ch / 2;
          glow(x, y, 30, 0.5);
          ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillText('@', head.c * cw, head.r * ch);
        }

        // i chip: contorno, piedino d'ingresso, numero; si accendono quando arriva la corrente
        chips.forEach((k, idx) => {
          const on = q >= k.f - 0.001, x0 = (k.c - half) * cw, y0 = (k.r - 1) * ch, w = (half * 2 + 1) * cw;
          if (on) glow(k.c * cw + cw / 2, k.r * ch + ch / 2, w * 0.9, done && idx === chips.length - 1 ? 0.3 + 0.2 * Math.sin(t * 3) : 0.22);
          ctx.globalAlpha = 0.9; ctx.fillStyle = '#010402'; ctx.fillRect(x0, y0, w, ch * 3);
          const edge = '+' + '-'.repeat(half * 2 - 1) + '+';
          const label = `U${idx + 1}`;
          const pad = half * 2 - 1 - label.length, mid = '|' + ' '.repeat(Math.floor(pad / 2)) + label + ' '.repeat(Math.ceil(pad / 2)) + '|';
          ctx.font = BOLD(); ctx.fillStyle = on ? '#c8ffd6' : '#3dff6e'; ctx.globalAlpha = on ? 1 : 0.35;
          ctx.fillText(edge, x0, y0); ctx.fillText(edge, x0, y0 + ch * 2);
          ctx.fillText(mid, x0, y0 + ch);
          if (on) { ctx.fillStyle = '#ffffff'; ctx.fillText(label, x0 + (1 + Math.floor(pad / 2)) * cw, y0 + ch); }
          items[idx] && items[idx].classList.toggle('is-on', on);
        });

        // a circuito chiuso l'ultimo chip irradia: il marchio è acceso
        if (done) {
          const m = chips[chips.length - 1], cx = m.c * cw + cw / 2, cy = m.r * ch + ch / 2;
          for (let ring = 0; ring < 3; ring++) {
            const ph = (t * 0.55 + ring / 3) % 1, rad = (half + 2) * cw + ph * Math.min(W, H) * 0.3, n = Math.floor(rad / 6);
            ctx.globalAlpha = (1 - ph) * 0.7; ctx.fillStyle = '#3dff6e';
            for (let j = 0; j < n; j++) {
              const a = (j / n) * Math.PI * 2, x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad * 0.7;
              if (x > 0 && x < W && y > 0 && y < H) ctx.fillText(j % 4 ? '.' : '*', x - cw / 2, y - ch / 2);
            }
          }
        }
        box.classList.toggle('is-lit', done);
      }
      if (running && !reduce) requestAnimationFrame(draw);
    };

    setup(); draw();
    document.fonts && document.fonts.load(FONT()).then(() => { setup(); draw(); });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setup(); draw(); }, 150); });
    sec.__paint = () => { if (!running) draw(); };
    whenVisible(sec, (v) => { if (v && !running) { running = true; requestAnimationFrame(draw); } else if (!v) running = false; }, '50% 0px 50% 0px');
  })();

  /* ---------- lavori: i progetti trasmessi in caratteri ASCII ----------
     come la Calabria e il ritratto: una schermata a tutto campo; i progetti si decodificano uno dopo l'altro. */
  (() => {
    const sec = $('#lavori'), canvas = $('#workScreen');
    if (!sec || !canvas) return;
    const ctx = canvas.getContext('2d');
    const btns = $$('#workList button');
    const P = btns.map((b) => ({ file: b.dataset.file, name: b.dataset.name, meta: b.dataset.meta }));
    const fileEl = $('#workFile'), nameEl = $('#workName'), metaEl = $('#workMeta'), now$ = $('#workNow');
    const stateEl = $('#workState'), pctEl = $('#workPct'), bar = $('#workBar');
    const PERIOD = 5600, DEC = 900;                      // ms per progetto, ms di decodifica
    const RAMP = ' .:-=+*#%@', SCR = '!<>-_\\/[]{}=+*^?#01$%&';
    const hsh = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

    let W = 0, H = 0, dpr = 1, fs = 12, cw = 7, ch = 14, cols = 0, rows = 0;
    let ax = 0, ay = 0, ac = 0, ar = 0, aw = 0, ah = 0;        // riquadro dell'immagine, in celle e in px
    let thr = null, grid = null, prev = null, val = null;
    let cur = 0, ts = null, running = false, lastKey = '', shownIdx = -1;
    const src = document.createElement('canvas'), sg = src.getContext('2d', { willReadFrequently: true });
    const FONT = () => `500 ${fs}px "Geist Mono", ui-monospace, monospace`;

    const setup = () => {
      W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
      if (!W || !H) return;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const wide = W >= 900;
      fs = wide ? 12 : 7;                                         // sui telefoni caratteri più fitti: più dettaglio
      ctx.font = FONT(); cw = ctx.measureText('M').width || fs * 0.6; ch = Math.round(fs * 1.18);
      cols = Math.floor(W / cw); rows = Math.floor(H / ch);
      // il riquadro: a destra del testo su schermi larghi, al centro sui telefoni
      const r = wide ? [0.42, 0.15, 0.96, 0.84] : [0.03, 0.29, 0.97, 0.73];
      ac = Math.round((r[0] * W) / cw) + 1; ar = Math.round((r[1] * H) / ch) + 1;
      const c1 = Math.round((r[2] * W) / cw) - 1, r1 = Math.round((r[3] * H) / ch) - 1;
      ax = ac * cw; ay = ar * ch;
      const n = Math.max(4, c1 - ac), m = Math.max(4, r1 - ar);
      aw = n * cw; ah = m * ch;
      src.width = n * 2; src.height = m * 2;
      thr = new Float32Array(n * m);
      for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) thr[y * n + x] = hsh(x, y) * 0.7 + (x / n) * 0.3;
      grid = new Array(n * m).fill(' '); prev = new Array(n * m).fill(' '); val = new Float32Array(n * m);
      lastKey = '';
    };
    const N = () => src.width / 2, M = () => src.height / 2;

    // le quattro scene, disegnate in luce bianca su nero e poi lette come caratteri
    const fit = (txt, font, maxW, size) => { sg.font = `${size}px ${font}`; const w = sg.measureText(txt).width; return w > maxW ? size * (maxW / w) : size; };
    const scenes = [
      // 01 · orbita: tre orbite e un fotone che gira
      (w, h, t) => {
        const cx = w / 2, cy = h / 2, R = Math.min(w * 0.46, h * 0.62);
        sg.lineWidth = Math.max(2, cw * 0.5); sg.strokeStyle = '#fff';
        [[t * 0.25, 1, 0.24, 1], [Math.PI / 3, 0.78, 0.36, 0.55], [-Math.PI / 6, 0.5, 0.7, 0.75]].forEach(([a, rx, ry, al]) => {
          sg.save(); sg.translate(cx, cy); sg.rotate(a); sg.globalAlpha = al; sg.beginPath(); sg.ellipse(0, 0, R * rx, R * ry, 0, 0, Math.PI * 2); sg.stroke(); sg.restore();
        });
        const g = sg.createRadialGradient(cx, cy, 0, cx, cy, R * 0.2);
        g.addColorStop(0, '#fff'); g.addColorStop(0.55, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        sg.globalAlpha = 1; sg.fillStyle = g; sg.beginPath(); sg.arc(cx, cy, R * 0.2, 0, Math.PI * 2); sg.fill();
        const a = t * 0.25, b = t * 1.3, px = R * Math.cos(b), py = R * 0.24 * Math.sin(b);
        const fx = cx + px * Math.cos(a) - py * Math.sin(a), fy = cy + px * Math.sin(a) + py * Math.cos(a);
        sg.beginPath(); sg.arc(fx, fy, cw * 1.1, 0, Math.PI * 2); sg.fill();
      },
      // 02 · Aurora: il marchio con un riflesso che lo attraversa
      (w, h, t) => {
        const size = fit('Aurora', '"VT323", monospace', w * 0.9, h * 0.62);
        sg.font = `${size}px "VT323", monospace`; sg.textAlign = 'center'; sg.textBaseline = 'middle';
        sg.globalAlpha = 0.62; sg.fillStyle = '#fff'; sg.fillText('Aurora', w / 2, h * 0.44);
        sg.globalCompositeOperation = 'source-atop';
        const sx = ((t * 0.35) % 1.6 - 0.3) * w, gr = sg.createLinearGradient(sx - w * 0.2, 0, sx + w * 0.2, h);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        sg.globalAlpha = 1; sg.fillStyle = gr; sg.fillRect(0, 0, w, h);
        sg.globalCompositeOperation = 'source-over';
        sg.font = `${size}px "VT323", monospace`;
        const tw = 0.6 + 0.4 * Math.sin(t * 2.2), fx = w / 2 + sg.measureText('Aurora').width / 2, fy = h * 0.44 - size * 0.32, L = cw * 4 * tw;
        sg.globalAlpha = tw; sg.fillRect(fx - L, fy - 1.5, L * 2, 3); sg.fillRect(fx - 1.5, fy - L * 0.6, 3, L * 1.2);
      },
      // 03 · community: si carica, più persone e meno rumore
      (w, h, t) => {
        sg.textAlign = 'left'; sg.textBaseline = 'middle'; sg.fillStyle = '#fff';
        const x0 = w * 0.06;
        const bw = w * 0.84, k = Math.floor(((t * 0.3) % 1) * 18) / 17;
        sg.globalAlpha = 0.9; sg.lineWidth = Math.max(2, cw * 0.4); sg.strokeStyle = '#fff'; sg.strokeRect(x0, h * 0.22, bw, h * 0.08);
        sg.fillRect(x0 + 4, h * 0.22 + 4, Math.max(0, (bw - 8) * Math.min(1, k)), h * 0.08 - 8);
        const big = fit('+ PERSONE.', '"VT323", monospace', w * 0.86, h * 0.3);
        sg.font = `${big}px "VT323", monospace`; sg.globalAlpha = 1;
        sg.fillText('+ PERSONE.', x0, h * 0.5); sg.globalAlpha = 0.9; sg.fillText('- RUMORE.', x0, h * 0.5 + big * 0.85);
        if (Math.floor(t * 2) % 2) { sg.globalAlpha = 0.9; sg.fillRect(x0 + sg.measureText('- RUMORE. ').width, h * 0.5 + big * 0.55, big * 0.32, big * 0.6); }   // cursore
      },
      // 04 · affissione: un manifesto inclinato sopra un retino che scorre
      (w, h, t) => {
        const step = Math.max(cw * 2.2, 10);
        sg.fillStyle = '#fff';
        for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
          const rr = (0.5 + 0.5 * Math.sin((x + y) * 0.02 - t * 2)) * step * 0.32;
          sg.globalAlpha = 0.35; sg.beginPath(); sg.arc(x, y, rr, 0, Math.PI * 2); sg.fill();
        }
        const glitch = (t % 3.4) < 0.16;
        sg.save(); sg.translate(w / 2 + (glitch ? cw * 3 : 0), h / 2); sg.rotate(-0.1);
        const size = fit('CANALE.', '"VT323", monospace', w * 0.78, h * 0.4);
        sg.font = `${size}px "VT323", monospace`; sg.textAlign = 'center'; sg.textBaseline = 'middle';
        sg.globalAlpha = 1; sg.fillStyle = '#000'; sg.fillRect(-w * 0.44, -size * 0.95, w * 0.88, size * 1.9);
        sg.fillStyle = '#fff'; sg.globalAlpha = 0.35; sg.fillText('CAMBIA', 4, -size * 0.42 + 4); sg.fillText('CANALE.', 4, size * 0.44 + 4);
        sg.globalAlpha = 1; sg.fillText('CAMBIA', 0, -size * 0.42); sg.fillText('CANALE.', 0, size * 0.44);
        sg.restore();
      },
    ];

    const render = (i, t) => {
      const n = N(), m = M();
      sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalAlpha = 1; sg.globalCompositeOperation = 'source-over';
      sg.clearRect(0, 0, src.width, src.height);                // fondo trasparente: il riflesso resta sulle lettere
      sg.setTransform(src.width / aw, 0, 0, src.height / ah, 0, 0);
      scenes[i](aw, ah, t);
      const d = sg.getImageData(0, 0, src.width, src.height).data, sw = src.width;
      for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
        let s = 0;
        for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) { const o = ((y * 2 + yy) * sw + x * 2 + xx) * 4; s += (d[o] * d[o + 3]) / 255; }
        const v = s / (4 * 255), k = y * n + x;
        val[k] = v;
        grid[k] = v < 0.07 ? ' ' : RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(v * (RAMP.length - 1)))];
      }
    };

    const show = (i) => {
      const p = P[i];
      fileEl.textContent = `> apri ${p.file}`; nameEl.textContent = p.name; metaEl.textContent = p.meta;
      btns.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      now$.classList.remove('is-flick'); void now$.offsetWidth; now$.classList.add('is-flick');
      shownIdx = i;
    };
    const jump = (i, now) => { prev = grid.slice(); cur = i; ts = now; show(i); };
    btns.forEach((b, k) => b.addEventListener('click', () => { jump(k, performance.now() - (reduce ? DEC * 2 : 0)); if (!running || reduce) draw(); }));

    const LV = 6, buckets = Array.from({ length: LV * 2 }, () => []);
    const draw = (now) => {
      now = now || performance.now();
      if (!thr) { if (running) requestAnimationFrame(draw); return; }
      const paged = document.documentElement.classList.contains('is-paged') && !reduce;
      // la scena parte da capo a ogni ingresso
      if (paged && !(sec.classList.contains('is-cur') && sec.__t0 != null && now >= sec.__t0)) {
        if (ts !== null || shownIdx !== 0) { ts = null; cur = 0; prev.fill(' '); grid.fill(' '); show(0); }
      } else {
        if (ts === null) { ts = paged ? sec.__t0 : reduce ? now - DEC * 2 : now; cur = cur || 0; if (shownIdx !== cur) show(cur); }
        if (!reduce && now - ts > PERIOD) { jump((cur + 1) % P.length, ts + PERIOD); }
      }
      const live = ts !== null, el = live ? now - ts : 0, dec = live ? clamp(el / DEC, 0, 1.4) : 0;
      const t = (reduce ? 1 : now) / 1000;
      const key = `${live ? Math.floor(now / 50) : 'idle'}|${W}x${H}|${cur}`;
      if (key === lastKey) { if (running && !reduce) requestAnimationFrame(draw); return; }
      lastKey = key;

      if (live) render(cur, t);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.font = FONT(); ctx.textBaseline = 'top';
      const n = N(), m = M();
      buckets.forEach((b) => (b.length = 0));
      const put = (hot, a, chr, x, y) => { const l = Math.max(0, Math.min(LV - 1, Math.round(a * (LV - 1)))); buckets[(hot ? LV : 0) + l].push(chr, x, y); };
      for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
        const k = y * n + x, th = thr[k];
        let chr, a, hot = false;
        if (!live) { chr = ' '; }
        else if (th < dec - 0.2) { chr = grid[k]; a = 0.3 + val[k] * 0.7; hot = val[k] > 0.8; }
        else if (th < dec) { chr = SCR[(Math.floor(t * 30) + x * 7 + y * 13) % SCR.length]; a = 0.9; hot = true; }
        else { chr = prev[k]; a = 0.35; }
        if (chr !== ' ') put(hot, a, chr, ax + x * cw, ay + y * ch);
      }
      // la cornice, come una finestra a caratteri, col nome del file
      const fx = ax - cw, fy = ay - ch, fw = n + 2, label = `[ ${P[cur].file} ]`;
      const top = '+-' + label + '-'.repeat(Math.max(0, fw - 3 - label.length)) + '+';
      const bot = '+' + '-'.repeat(fw - 2) + '+';
      for (let j = 0; j < top.length; j++) put(j > 1 && j < 2 + label.length, 0.55, top[j], fx + j * cw, fy);
      for (let j = 0; j < bot.length; j++) put(false, 0.4, bot[j], fx + j * cw, ay + m * ch);
      for (let y = 0; y < m; y++) { put(false, 0.4, '|', fx, ay + y * ch); put(false, 0.4, '|', ax + n * cw, ay + y * ch); }
      for (let k = 0; k < buckets.length; k++) {
        const q = buckets[k]; if (!q.length) continue;
        const hot = k >= LV, l = k % LV;
        ctx.fillStyle = hot ? '#c8ffd6' : '#3dff6e'; ctx.globalAlpha = 0.12 + (l / (LV - 1)) * 0.88;
        for (let i = 0; i < q.length; i += 3) ctx.fillText(q[i], q[i + 1], q[i + 2]);
      }
      ctx.globalAlpha = 1;

      const frac = live ? clamp(el / PERIOD, 0, 1) : 0;
      bar.style.width = (((cur + (paged ? frac : 1)) / P.length) * 100).toFixed(1) + '%';
      stateEl.textContent = !live ? 'in attesa' : dec < 1.2 ? 'decodifica in corso' : 'in onda';
      pctEl.textContent = `progetto ${String(cur + 1).padStart(2, '0')}/${String(P.length).padStart(2, '0')}`;
      if (running && !reduce) requestAnimationFrame(draw);
    };

    setup(); show(0); draw();
    document.fonts && document.fonts.load('40px "VT323"').then(() => { setup(); draw(); });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setup(); draw(); }, 150); });
    sec.__paint = () => { if (!running) draw(); };
    whenVisible(sec, (v) => { if (v && !running) { running = true; requestAnimationFrame(draw); } else if (!v) running = false; }, '50% 0px 50% 0px');
  })();

  /* ---------- origine: dalla Calabria al mondo, in caratteri ASCII ----------
     Solo la Calabria, disegnata con caratteri; scorrendo, gli stessi caratteri
     scivolano in un'unica trasformazione continua e si ricompongono nel globo. */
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
    const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
    const C_GREEN = '#3dff6e', C_CAL = '#c8ffd6', C_ORANGE = '#f2fff5', C_PAPER = '#8dffaa';

    let W = 0, H = 0, dpr = 1, fs = 16, cw = 8, chh = 16, cols = 0, rows = 0, gx0 = 0, gy0 = 0;
    let cx = 0, cy = 0, R0 = 1, Rw = 1;
    let gridA = null, landA = [], labels = [], oceanB = [], parts = [];
    let running = false, spin = 0, qs = -1, last = performance.now();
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
      if (rc.width < 60 || rc.height < 60) return;               // tela non ancora impaginata: si rimisura dopo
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
        gridA[i] = calLand(p[0], p[1]) ? 2 : 0;
      }
      landA = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = r * cols + c, k = gridA[i];
        if (!k) continue;
        const coast = (c > 0 && !gridA[i - 1]) || (c < cols - 1 && !gridA[i + 1]) || (r > 0 && !gridA[i - cols]) || (r < rows - 1 && !gridA[i + cols]);
        const lo = ll[i * 2], la = ll[i * 2 + 1];
        let h = 0;
        PEAKS.forEach(([, plo, pla, pr]) => { const d2 = ((lo - plo) ** 2 + (la - pla) ** 2) / (pr * pr); h = Math.max(h, Math.exp(-d2)); });
        const ch = coast ? '@' : RAMP[clamp(Math.round(4 + h * 4.5 + hash(c, r) * 1.6), 3, 9)];
        landA.push({ x: cellX(c), y: cellY(r), ch, a: coast ? 1 : 0.6 + h * 0.4, k });
      }

      /* etichette della Calabria */
      labels = [];
      CITIES.forEach(([n, lo, la]) => { const p = fwd(lo, la, R0, HOME[1], HOME[0]); labels.push({ x: cx + p[0], y: cy + p[1], t: '+ ' + n, c: C_PAPER, al: 'left' }); });
      PEAKS.forEach(([n, lo, la]) => { const p = fwd(lo, la, R0, HOME[1], HOME[0]); labels.push({ x: cx + p[0], y: cy + p[1] - chh * 1.2, t: '^ ' + n, c: C_GREEN, al: 'center' }); });
      SEAS.forEach(([n, lo, la]) => { const p = fwd(lo, la, R0, HOME[1], HOME[0]); labels.push({ x: cx + p[0], y: cy + p[1], t: '~ ' + n + ' ~', c: C_GREEN, al: 'center' }); });

      /* scena B: il mondo, e le particelle che collegano A → B */
      const B = worldCells(0);
      oceanB = B.ocean;
      const byY = (m, n) => m.y - n.y || m.x - n.x;
      const A2 = [...landA].sort(byY), B2 = [...B.land].sort(byY);
      const BANDS = 36;
      if (!A2.length || !B2.length) return;
      const yA0 = A2[0].y, yA1 = A2[A2.length - 1].y;
      parts = [];
      for (let j = 0; j < BANDS; j++) {
        const sa = A2.slice(Math.floor((j * A2.length) / BANDS), Math.floor(((j + 1) * A2.length) / BANDS)).sort((m, o) => m.x - o.x);
        const sb = B2.slice(Math.floor((j * B2.length) / BANDS), Math.floor(((j + 1) * B2.length) / BANDS)).sort((m, o) => m.x - o.x);
        const m = Math.max(sa.length, sb.length);
        if (!sa.length || !sb.length) continue;
        let lastA = -1, lastB = -1;
        for (let k = 0; k < m; k++) {
          const ai = Math.floor((k * sa.length) / m), bi = Math.floor((k * sb.length) / m);
          const A = sa[ai], Bc = sb[bi];
          parts.push({ ax: A.x, ay: A.y, ach: A.ch, aa: A.a, bx: Bc.x, by: Bc.y, bch: Bc.ch, ba: Bc.a, bk: Bc.k,
            dupA: ai === lastA, dupB: bi === lastB,
            // l'onda parte dall'alto della Calabria e scende, con piccole variazioni
            d: ((A.y - yA0) / Math.max(1, yA1 - yA0)) * 0.3 + hash(A.x, Bc.y) * 0.06 });
          lastA = ai; lastB = bi;
        }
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
      if (document.documentElement.classList.contains('is-paged')) {
        // a schermate: l'animazione parte da capo ogni volta che la scena compare
        qs = reduce ? 1 : (sec.classList.contains('is-cur') && sec.__t0 != null ? clamp((now - sec.__t0) / 5200, 0, 1) : 0);
        if (qs <= 0) spin = 0;
      } else {
        const q = clamp(-rect.top / Math.max(1, rect.height - innerHeight), 0, 1);
        // scroll ammortizzato: la rotella non produce scatti
        qs = qs < 0 || reduce ? q : qs + (q - qs) * (1 - Math.exp(-dt * (STEPPED ? 1.5 : 7)));
      }
      const u = smooth(0.1, 0.84, qs);           // un'unica trasformazione Calabria → mondo
      const e0 = ease(u);

      // rotazione: parte dolcemente a trasformazione finita, si riavvolge se si torna su
      if (!reduce) {
        if (u >= 1) spin += dt * 14 * smooth(0.84, 1, qs);
        else { spin = ((spin + 180) % 360 + 360) % 360 - 180; spin *= Math.exp(-dt * 6); if (Math.abs(spin) < 0.05) spin = 0; }
      }
      const live = u >= 1 || spin !== 0;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = FONT();
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';

      // mare attorno alla Calabria
      const seaA = 1 - smooth(0, 0.35, u);
      if (seaA > 0.01) {
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if (gridA[r * cols + c]) continue;
          const v = Math.sin(c * 0.31 + r * 0.9 - t * 1.6) + Math.sin(c * 0.07 - r * 0.21 + t * 0.6) * 0.4;
          if (v > 1.22) put('~', cellX(c), cellY(r), C_GREEN, 0.24 * seaA);
          else if ((c + r * 3) % 7 === 0) put('.', cellX(c), cellY(r), C_GREEN, 0.1 * seaA);
        }
      }

      // oceano del globo
      const ocA = smooth(0.45, 1, u);
      const scene = live ? worldCells(spin) : null;
      if (ocA > 0.01) (live ? scene.ocean : oceanB).forEach((o) => put(o.ch, o.x, o.y, C_GREEN, o.a * ocA));

      // terre: ogni carattere scivola dalla Calabria al suo posto nel mondo
      if (!live) {
        for (const p of parts) {
          const k = clamp((u - p.d) / 0.64, 0, 1);
          const e = k * k * (3 - 2 * k);
          const x = lerp(p.ax, p.bx, e), y = lerp(p.ay, p.by, e);
          const fa = p.dupA ? e : 1, fb = p.dupB ? 1 - e : 1;
          const colB = p.bk === 2 ? C_CAL : C_GREEN;
          if (e < 1) put(p.ach, x, y, C_CAL, p.aa * (1 - e) * fa * fb);
          if (e > 0) put(p.bch, x, y, colB, lerp(p.aa, p.ba, e) * e * fa * fb);
        }
      } else {
        scene.land.forEach((o) => put(o.ch, o.x, o.y, o.k === 2 ? C_CAL : C_GREEN, o.a));
      }

      // etichette (solo all'inizio)
      const labA = 1 - smooth(0, 0.14, u);
      if (labA > 0.01) {
        labels.forEach((l) => { ctx.textAlign = l.al; put(l.t, l.x, l.y, l.c, 0.85 * labA); });
        ctx.textAlign = 'center';
      }

      // "sei qui": anello chiaro sulla Calabria, la segue fino al globo
      const hW = fwd(HOME[0], HOME[1], Rw, LAT_W, HOME[0] - spin);
      const hx = lerp(cx, cx + hW[0], e0), hy = lerp(cy, cy + hW[1], e0);
      if (!live || hW[2] > 0.15) {
        const pulse = (t % 2) / 2, rr = lerp(16, 8, e0) + pulse * lerp(44, 22, e0);
        const nDots = Math.max(8, Math.round((Math.PI * 2 * rr) / (cw * 1.5)));
        for (let k = 0; k < nDots; k++) {
          const a = (k / nDots) * Math.PI * 2;
          put('·', hx + Math.cos(a) * rr, hy + Math.sin(a) * rr * 0.9, C_ORANGE, (1 - pulse) * 0.9);
        }
        put('@', hx, hy, C_ORANGE, 1);
      }
      ctx.globalAlpha = 1;

      // testi e HUD
      const b = smooth(0.4, 0.75, u);
      lineB.style.opacity = b;
      lineB.style.transform = `translateY(${(1 - b) * 30}px)`;
      bar.style.width = (qs * 100).toFixed(1) + '%';
      hudP.textContent = u <= 0 ? 'calabria' : u < 1 ? `ricomposizione ${String(Math.round(u * 100)).padStart(3, ' ')}%` : 'mondo';
      const lat = lerp(HOME[1], LAT_W, e0), lon = (((HOME[0] - spin) + 540) % 360) - 180;
      hudC.textContent = `${lat.toFixed(2)}°n ${lon.toFixed(2)}°e`;
      const zf = Math.exp(lerp(Math.log(R0 / Rw), 0, e0));
      hudZ.textContent = `zoom ×${zf >= 10 ? zf.toFixed(0) : zf.toFixed(1)}`;

      if (running) requestAnimationFrame(draw);
    };

    setup();
    document.fonts && document.fonts.load(FONT()).then(() => { setup(); if (!running) draw(); });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setup(); if (!running) draw(); }, 150); });
    sec.__paint = () => { if (!running) draw(); };
    whenVisible(sec, (v) => { if (v && !running) { running = true; last = performance.now(); requestAnimationFrame(draw); } else if (!v) running = false; }, '50% 0px 50% 0px');
    draw();
  })();

  /* ---------- the man behind the machine: dal codice al ritratto ASCII ---------- */
  (() => {
    const sec = $('#fondatore'), canvas = $('#manScreen');
    if (!sec || !canvas) return;
    const ctx = canvas.getContext('2d');
    const stateEl = $('#manState'), pctEl = $('#manPct'), bar = $('#manBar'), who = $('#manWho');
    // dal più scuro al più chiaro (su fondo nero lo spazio è il buio)
    const RAMP = " .,:;-~=+*xo#%&@";
    const SCR = '!<>-_\\/[]{}=+*^?#01$%&';
    const CODE = [
      "import { luce, rumore } from 'fotonica/core';",
      "const marchio = await ascolta(cliente);",
      "",
      "function mettiAFuoco(idea) {",
      "  const raggio = idea.filter((x) => x.vale);",
      "  return raggio.direziona(pubblico);",
      "}",
      "",
      "while (rumore > 0) {",
      "  luce.emetti({ intensita: 0.98, verso: 'chi conta' });",
      "  rumore -= segnale.forza;",
      "}",
      "",
      "// TODO: nessun template. ogni marchio ha la sua forma",
      "export const fotone = new Particella({ colore: '#3dff6e' });",
      "",
      "$ git commit -m \"nuova luce in arrivo\"",
      "$ npm run accendi -- --marchio=tuo",
      "> strategia ......... ok",
      "> identita .......... ok",
      "> campagne .......... in corso",
      "",
      "if (idea.nuova && idea.vera) lancia(idea);",
      "else torna(al_radar);",
      "",
      "class Persona extends Macchina {",
      "  constructor() { super(); this.ascolta = true; }",
      "}",
      "",
    ];
    const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
    const IMG_W = 930, IMG_H = 1334;
    const img = new Image();
    let ready = false, lum = null, lumW = 0, lumH = 0;

    let W = 0, H = 0, dpr = 1, fs = 11, cw = 7, chh = 13, cols = 0, rows = 0;
    let pc0 = 0, pr0 = 0, pcols = 0, prows = 0, cells = null, running = false, qs = -1, last = 0, lastKey = '', ver = 0;
    const FONT = () => `500 ${fs}px "Geist Mono", ui-monospace, monospace`;
    const mouse = { x: -9999, y: -9999 };

    // luminosità della foto, letta una volta
    const readImage = () => {
      lumW = 240; lumH = Math.round(lumW * IMG_H / IMG_W);
      const c = document.createElement('canvas'); c.width = lumW; c.height = lumH;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, lumW, lumH);
      const d = g.getImageData(0, 0, lumW, lumH).data;
      lum = new Float32Array(lumW * lumH);
      for (let i = 0; i < lumW * lumH; i++) lum[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
    };
    const L = (x, y) => lum[clamp(Math.round(y), 0, lumH - 1) * lumW + clamp(Math.round(x), 0, lumW - 1)];
    // valore medio di un riquadro della foto + bordo (per non perdere la sagoma scura della felpa)
    const sample = (u0, v0, u1, v1) => {
      const x0 = u0 * lumW, x1 = u1 * lumW, y0 = v0 * lumH, y1 = v1 * lumH;
      let s = 0, n = 0;
      for (let y = y0; y < y1; y += Math.max(1, (y1 - y0) / 3)) for (let x = x0; x < x1; x += Math.max(1, (x1 - x0) / 3)) { s += L(x, y); n++; }
      const m0 = s / Math.max(1, n), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, dx = (x1 - x0), dy = (y1 - y0);
      // nitidezza: il valore si stacca dalla media dei dintorni (occhiali, naso, barba)
      const around = (L(cx - dx * 2, cy) + L(cx + dx * 2, cy) + L(cx, cy - dy * 2) + L(cx, cy + dy * 2)) / 4;
      const m = m0 + (m0 - around) * 0.9;
      const gx = L(cx + dx, cy) - L(cx - dx, cy), gy = L(cx, cy + dy) - L(cx, cy - dy);
      // il fondo della foto è intorno all'8% di luce: sotto il 10% è buio
      const edge = clamp((Math.hypot(gx, gy) - 0.05) * 2.2, 0, 1);
      const tone = Math.pow(clamp((m - 0.1) / 0.62, 0, 1), 0.72);
      return Math.max(tone, edge * 0.35);
    };

    const setup = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr;
      const desk = W >= 900;
      fs = desk ? 9 : 7;
      ctx.font = FONT();
      cw = ctx.measureText('M').width || fs * 0.6;
      chh = Math.round(fs * 1.16);
      cols = Math.ceil(W / cw); rows = Math.ceil(H / chh);
      // il ritratto: a destra su desktop, in basso a tutta larghezza su mobile
      if (desk) {
        prows = Math.floor((H * 0.94) / chh);
        pcols = Math.round((prows * chh * (IMG_W / IMG_H)) / cw);
        pc0 = Math.max(0, cols - pcols - Math.round(cols * 0.07));
      } else {
        pcols = cols;
        prows = Math.min(Math.round((pcols * cw * (IMG_H / IMG_W)) / chh), Math.floor(rows * 0.6));
        pc0 = 0;
      }
      pr0 = rows - prows;
      cells = null;
      if (ready) build();
    };

    const build = () => {
      ver++;
      cells = new Array(rows * cols);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const pc = c - pc0, pr = r - pr0;
        let v = -1;
        if (pc >= 0 && pr >= 0 && pc < pcols && pr < prows) {
          // se manca altezza (mobile) si taglia in basso, sulla felpa: il volto resta intero
          const frac = Math.min(1, (prows * chh) / (pcols * cw * IMG_H / IMG_W));
          const u0 = pc / pcols, u1 = (pc + 1) / pcols;
          v = sample(u0, (pr / prows) * frac, u1, ((pr + 1) / prows) * frac);
        }
        const ch = v > 0.02 ? RAMP[Math.min(RAMP.length - 1, Math.floor(v * (RAMP.length - 1)))] : ' ';
        // la decodifica scende dall'alto, con un po' di rumore
        const thr = 0.06 + (r / rows) * 0.62 + hash(c, r) * 0.22;
        cells[r * cols + c] = { v, ch, thr };
      }
    };

    const draw = (now) => {
      now = now || performance.now();
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = now / 1000;
      const rect = sec.getBoundingClientRect();
      if (document.documentElement.classList.contains('is-paged')) {
        qs = reduce ? 1 : (sec.classList.contains('is-cur') && sec.__t0 != null ? clamp((now - sec.__t0) / 4200, 0, 1) : 0);
      } else {
        const q = clamp(-rect.top / Math.max(1, rect.height - innerHeight), 0, 1);
        qs = qs < 0 || reduce ? q : qs + (q - qs) * (1 - Math.exp(-dt * (STEPPED ? 1.5 : 7)));
      }
      const u = reduce ? 1 : smooth(0.06, 0.86, qs);

      // si ridisegna solo se cambia qualcosa: codice che scorre, decodifica, mouse sul ritratto
      const key = `${reduce ? 0 : Math.floor(t * 3)}|${u.toFixed(3)}|${u > 0 && u < 1 ? Math.floor(t * 20) : ''}|${mouse.x > -999 && u > 0.5 ? Math.floor(t * 20) + ':' + mouse.x + ',' + mouse.y : ''}|${W}x${H}|${ver}`;
      if (key === lastKey) { if (running && !reduce) requestAnimationFrame(draw); return; }
      lastKey = key;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = FONT(); ctx.textBaseline = 'top'; ctx.textAlign = 'left';

      if (cells) {
        const scroll = reduce ? 0 : Math.floor(t * 3);       // il codice scorre verso l'alto
        const codeFade = 1 - smooth(0.55, 1, u) * 0.75;
        const indent = Math.round(cols * 0.04);
        for (let r = 0; r < rows; r++) {
          const line = CODE[(r + scroll) % CODE.length];
          const y = r * chh;
          for (let c = 0; c < cols; c++) {
            const cell = cells[r * cols + c];
            const x = c * cw;
            const k = cell.v >= 0 ? clamp((u - cell.thr) / 0.05, 0, 1) : 0;
            if (k <= 0) {
              const ch = line[c - indent];
              if (!ch || ch === ' ') continue;
              const inside = cell.v >= 0;
              ctx.fillStyle = '#3dff6e';
              ctx.globalAlpha = (inside ? 0.42 : 0.3) * codeFade;
              ctx.fillText(ch, x, y);
            } else if (k < 1) {
              // decodifica: caratteri a caso che si assestano
              ctx.fillStyle = '#eaffef'; ctx.globalAlpha = 0.9;
              ctx.fillText(SCR[Math.floor(hash(c + t * 31, r) * SCR.length)], x, y);
            } else {
              let ch = cell.ch;
              if (ch === ' ') continue;
              const dx = x - mouse.x, dy = y - mouse.y;
              const near = dx * dx + dy * dy < 4200;
              if (near && !reduce) ch = SCR[Math.floor(hash(c + t * 17, r + t) * SCR.length)];
              const v = cell.v;
              ctx.fillStyle = v > 0.72 || near ? '#eaffef' : '#3dff6e';
              ctx.globalAlpha = 0.3 + 0.7 * v;
              ctx.fillText(ch, x, y);
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      who.classList.toggle('is-on', u > 0.97);
      bar.style.width = (qs * 100).toFixed(1) + '%';
      stateEl.textContent = u <= 0 ? 'in ascolto' : u < 1 ? 'decodifica in corso' : 'identità confermata';
      pctEl.textContent = `segnale ${String(Math.round(u * 100)).padStart(3, '0')}%`;

      if (running && !reduce) requestAnimationFrame(draw);
    };

    img.onload = () => { readImage(); ready = true; build(); draw(); };
    img.src = 'assets/ritratto.jpg';
    setup();
    document.fonts && document.fonts.load(FONT()).then(() => { setup(); draw(); });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { setup(); draw(); }, 150); });
    sec.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    sec.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    if (reduce) addEventListener('scroll', () => draw(), { passive: true });
    sec.__paint = () => { if (!running) draw(); };
    whenVisible(sec, (v) => { if (v && !running) { running = true; last = performance.now(); requestAnimationFrame(draw); } else if (!v) running = false; }, '50% 0px 50% 0px');
  })();

  /* ---------- footer: "fotonica" in caratteri ASCII ---------- */
  const fa = $('#footerAscii');
  if (fa) {
    const RAMPF = ' .:-=+*#%@';
    let grid = [], fw = 0;
    const render = (hi) => {
      fa.innerHTML = grid.map((row, y) => row.map((ch, x) => {
        const e = ch.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        return hi && hi(x, y) && ch !== ' ' ? `<b>${e}</b>` : e;
      }).join('')).join('\n');
    };
    const build = () => {
      const W = fa.clientWidth - parseFloat(getComputedStyle(fa).paddingLeft) * 2;
      if (W <= 0 || W === fw) return; fw = W;
      const cols = W < 560 ? 64 : W < 1000 ? 96 : 132;
      const fsz = W / (cols * 0.6);
      fa.style.fontSize = fsz + 'px';
      const rows = Math.round(cols * 0.6 * 0.26);
      const sub = 4, cw = cols * sub, ch = rows * sub;
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      const g = cv.getContext('2d');
      // ogni cella è alta il doppio di quanto è larga (0.6 : 1): il testo si schiaccia per compensare
      g.save(); g.scale(1, 0.6);
      let size = ch / 0.6 * 1.25;
      g.font = `${size}px "VT323", monospace`;
      const tw = g.measureText('fotonica').width;
      if (tw > cw * 0.96) { size *= (cw * 0.96) / tw; g.font = `${size}px "VT323", monospace`; }
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('fotonica', cw / 2, (ch / 0.6) / 2 + size * 0.04);
      g.restore();
      const d = g.getImageData(0, 0, cw, ch).data;
      grid = [];
      for (let y = 0; y < rows; y++) {
        const row = [];
        for (let x = 0; x < cols; x++) {
          let sum = 0;
          for (let yy = 0; yy < sub; yy++) for (let xx = 0; xx < sub; xx++) sum += d[((y * sub + yy) * cw + x * sub + xx) * 4 + 3];
          const v = sum / (sub * sub * 255);
          row.push(v < 0.06 ? ' ' : RAMPF[Math.min(RAMPF.length - 1, 1 + Math.floor(v * (RAMPF.length - 1)))]);
        }
        grid.push(row);
      }
      render();
    };
    (document.fonts ? document.fonts.load('40px "VT323"') : Promise.resolve()).then(build, build);
    let ft; addEventListener('resize', () => { clearTimeout(ft); ft = setTimeout(build, 200); });
    if (!reduce) {
      // una riga di scansione attraversa la scritta e la riaccende
      let on = false, t0 = 0;
      const tick = (now) => {
        if (!on) return;
        if (!t0) t0 = now;
        const rows = grid.length, pos = (((now - t0) / 1000) * 6) % (rows + 14) - 4;
        render((x, y) => Math.abs(y - pos) < 0.9 || Math.random() < 0.004);
        setTimeout(() => requestAnimationFrame(tick), 70);
      };
      whenVisible(fa, (v) => { if (v && !on) { on = true; requestAnimationFrame(tick); } else if (!v) on = false; });
    }
  }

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
  /* ---------- il filo: una fibra di caratteri segue lo scorrimento e compone ogni zona ----------
     una testa di luce scende lungo la fibra insieme allo scroll; dove passa, la fibra si sfilaccia
     e i suoi caratteri volano a comporre titoli, testi e cornici. Composti, lasciano il posto al vero. */
  if (THREAD) (() => {
    $$('.reveal').forEach((el) => el.classList.add('in'));
    const cv = document.createElement('canvas');
    cv.className = 'thread'; cv.setAttribute('aria-hidden', 'true');
    body.appendChild(cv);
    const ctx = cv.getContext('2d');
    const RAMP = ' .:-=+*#%@', SCR = '!<>-_\\/[]{}=+*^?#01$%&';
    const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
    let W = 0, H = 0, dpr = 1, fs = 13, cw = 8, chh = 15, fx0 = 20, amp = 8;
    const FONT = () => `500 ${fs}px "Geist Mono", ui-monospace, monospace`;

    /* ---- le zone da comporre: i pezzi di ogni sezione, uno per uno ---- */
    const GROUPS = '.lab__grid, .lab__copy, .section-head, .spectrum__list, .contact__intro, .footer__row, .work__stage, .work__copy, .origin__sticky, .origin__copy, .man__sticky, .man__copy';
    const NOPE = 'canvas, svg, script, .route, .lab__stage, .origin__progress, .origin__hud, .man__hud, .work__hud, [hidden]';
    const units = [];
    const add = (el, inline = false) => units.push({ el, inline, cells: null, stick: el.closest('.origin__sticky, .man__sticky'), shown: -1 });
    const walk = (el) => {
      if (el.matches(NOPE)) return;
      if (el.id === 'manifestoText') { $$('.w', el).forEach((w) => add(w, true)); return; }
      if (el.matches(GROUPS)) { [...el.children].forEach(walk); return; }
      add(el);
    };
    [...$$('main > section:not(#top)'), $('.footer')].forEach((sec) => [...sec.children].forEach(walk));
    const labels = $$('main > section:not(#top) .label');

    /* ---- ogni zona diventa una mappa di caratteri, relativa al suo angolo ---- */
    const mask = document.createElement('canvas');
    const mg = mask.getContext('2d', { willReadFrequently: true });
    const range = document.createRange();
    const raster = (u) => {
      const el = u.el, R = el.getBoundingClientRect();
      u.cells = [];
      if (!R.width || !R.height || (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true }))) return;
      const cols = Math.ceil(R.width / cw) + 1, rows = Math.ceil(R.height / chh) + 1;
      const mw = cols * 2, mh = rows * 2;
      mask.width = mw; mask.height = mh;
      mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#000'; mg.fillRect(0, 0, mw, mh);
      mg.setTransform(2 / cw, 0, 0, 2 / chh, -R.left * 2 / cw, -R.top * 2 / chh);
      // cornici: finestre, bottoni, campi
      mg.strokeStyle = '#fff'; mg.lineWidth = 1.6; mg.globalAlpha = 0.75;
      [el, ...$$('*', el)].forEach((e) => {
        if (!e.matches('.win, .btn, input, textarea, .field--chips label span, .work__list button')) return;
        const r = e.getBoundingClientRect(); if (r.width && r.height) mg.strokeRect(r.left, r.top, r.width, r.height);
      });
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), styles = new Map();
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        const txt = n.nodeValue;
        if (!txt.trim()) continue;
        const pe = n.parentElement;
        if (!pe || pe.closest('svg, [hidden], .sr-only') || (pe.checkVisibility && !pe.checkVisibility({ visibilityProperty: true }))) continue;
        let cs = styles.get(pe); if (!cs) { cs = getComputedStyle(pe); styles.set(pe, cs); }
        const size = parseFloat(cs.fontSize);
        if (size >= 22) {
          // i titoli: la forma delle lettere, riempita di caratteri
          mg.globalAlpha = 1; mg.fillStyle = '#fff'; mg.textBaseline = 'middle';
          mg.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
          const re = /\S+/g; let m;
          while ((m = re.exec(txt))) {
            range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
            const r = range.getBoundingClientRect();
            if (r.width) mg.fillText(m[0], r.left, r.top + r.height / 2);
          }
        } else {
          // i testi piccoli: le loro lettere vere, ognuna al suo posto
          const hi = pe.closest('a, button, b, strong, em, .mono') ? 1 : 0;
          for (let k = 0; k < txt.length; k++) {
            const c = txt[k]; if (c === ' ' || c === '\n' || c === '\t') continue;
            range.setStart(n, k); range.setEnd(n, k + 1);
            const r = range.getClientRects()[0];
            if (!r || !r.width) continue;
            u.cells.push(cell(r.left - R.left, r.top + r.height / 2 - chh / 2 - R.top, c, 0.55 + hi * 0.3, R.width));
          }
        }
      }
      mg.globalAlpha = 1;
      const d = mg.getImageData(0, 0, mw, mh).data;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        let sum = 0;
        for (let yy = 0; yy < 2; yy++) for (let xx = 0; xx < 2; xx++) sum += d[((r * 2 + yy) * mw + c * 2 + xx) * 4];
        const v = sum / (4 * 255);
        if (v < 0.08) continue;
        u.cells.push(cell(c * cw, r * chh, RAMP[Math.min(9, 1 + Math.floor(v * 9))], v, R.width));
      }
    };
    const cell = (x, y, ch, v, w) => { const j = hash(x * 0.37 + 1.3, y * 0.71 + 2.9); return { x, y, ch, v, j, sx: clamp(x / Math.max(320, w), 0, 1) }; };

    /* ---- misure ---- */
    const size = () => {
      W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5);
      cv.width = W * dpr; cv.height = H * dpr;
      fs = W < 600 ? 11 : 13;
      ctx.font = FONT(); cw = ctx.measureText('M').width || fs * 0.6; chh = Math.round(fs * 1.15);
      // la fibra corre nel margine sinistro, a metà strada tra il bordo e il testo
      const ref = $('#manifesto'), cl = ref.getBoundingClientRect().left + parseFloat(getComputedStyle(ref).paddingLeft);
      fx0 = clamp(cl - Math.min(64, cl * 0.5), 7, 400); amp = clamp(cl * 0.22, 2.5, 16);
    };
    const build = () => { size(); units.forEach(raster); };
    const fiberX = (d) => fx0 + amp * Math.sin(d / 190) * (0.65 + 0.35 * Math.sin(d / 610 + 1.3));
    const startDoc = () => $('#manifesto').getBoundingClientRect().top + scrollY - 70;

    /* ---- la testa: insegue lo scroll con un filo di inerzia ---- */
    let head = -1, reach = 0, last = performance.now(), lastS = 0;
    addEventListener('scroll', () => { lastS = performance.now(); }, { passive: true });
    const span = () => Math.max(200, H * 0.32);
    const headGoal = (now) => {
      // mentre si scorre la luce guida a tre quarti dello schermo;
      // appena ci si ferma corre giù e finisce di comporre tutto ciò che si vede
      const full = scrollY + H + span() + 40;
      if (now - lastS > 240) reach = Math.max(reach, full);
      reach = Math.min(reach, full);
      return Math.max(scrollY + H * 0.84, reach);
    };

    // disegno a gruppi di colore e intensità: pochi cambi di stato
    const LV = 7, buckets = Array.from({ length: LV * 2 }, () => []);
    const put = (hot, a, ch, x, y) => {
      if (a <= 0.02 || y < -chh || y > H + chh) return;
      buckets[(hot ? LV : 0) + Math.max(0, Math.min(LV - 1, Math.round(a * (LV - 1))))].push(ch, x, y);
    };
    const flush = () => {
      for (let k = 0; k < buckets.length; k++) {
        const q = buckets[k]; if (!q.length) continue;
        ctx.fillStyle = k >= LV ? '#eaffef' : '#3dff6e';
        ctx.globalAlpha = 0.15 + 0.85 * ((k % LV) / (LV - 1));
        for (let j = 0; j < q.length; j += 3) ctx.fillText(q[j], q[j + 1], q[j + 2]);
        q.length = 0;
      }
    };
    const ease3 = (t) => 1 - Math.pow(1 - t, 3);

    const frame = (now) => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = now / 1000, tick = Math.floor(t * 22), sy = scrollY, SP = span();
      const goal = headGoal(now);
      if (head < 0) head = sy > 40 ? sy + H * 0.25 : goal;
      // se si salta lontano (un link) la testa non rifà tutta la strada
      if (goal - head > H * 1.4) head = goal - H * 1.4;
      if (head - goal > H * 1.4) head = goal + H * 1.4;
      head += (goal - head) * (1 - Math.exp(-dt * 6));
      if (Math.abs(goal - head) < 0.3) head = goal;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = FONT(); ctx.textBaseline = 'top';

      /* la fibra: accesa fin dove è arrivata la testa, puntinata più avanti */
      const d0 = Math.max(startDoc(), sy - chh * 2), hv = head - sy;
      const k0 = Math.ceil(d0 / chh), k1 = Math.floor((sy + H + chh) / chh);
      for (let k = k0; k <= k1; k++) {
        const d = k * chh, y = d - sy, x = fiberX(d);
        if (d <= head) {
          const flow = 0.5 + 0.5 * Math.sin(k * 0.55 - t * 7);
          const near = smooth(SP * 1.2, 0, head - d);
          const slope = fiberX(d + chh) - x;
          const ch = Math.abs(slope) < cw * 0.18 ? (flow > 0.55 ? '|' : ':') : slope > 0 ? '\\' : '/';
          put(flow > 0.86 || near > 0.6, 0.3 + 0.45 * flow + 0.25 * near, ch, x - cw / 2, y);
        } else if (k % 2 === 0) {
          put(false, 0.22 * (1 - smooth(0, H * 0.5, d - head)), '.', x - cw / 2, y);
        }
      }
      // gli innesti: dove la fibra incontra un'etichetta, una diramazione la raggiunge
      labels.forEach((lb) => {
        const r = lb.getBoundingClientRect();
        if (r.bottom < -20 || r.top > H + 20 || !r.width) return;
        const y = r.top + r.height / 2 - chh / 2, d = y + sy, x0 = fiberX(d);
        const lit = clamp((head - d) / (SP * 0.35), 0, 1);
        if (lit <= 0) return;
        const n = Math.max(0, Math.floor((r.left - cw * 1.2 - x0) / cw));
        const m = Math.ceil(n * ease3(lit));
        put(true, 0.9, 'o', x0 - cw / 2, y);
        for (let i = 1; i <= m; i++) put(i === m && lit < 1, i === m ? 1 : 0.5, i === m && lit < 1 ? '>' : '-', x0 - cw / 2 + i * cw, y);
      });

      /* le zone: i caratteri lasciano la fibra e volano al loro posto */
      for (const u of units) {
        if (!u.cells) continue;
        const R = u.el.getBoundingClientRect();
        if (R.bottom < -H * 0.2 || R.top > H * 1.2) continue;
        // dentro le scene fisse si conta dalla posizione che la zona avrebbe senza fermarsi
        const base = u.stick ? u.stick.parentElement.getBoundingClientRect().top + sy + (R.top - u.stick.getBoundingClientRect().top) : R.top + sy;
        // il vero compare dall'alto, man mano che i caratteri si posano
        const line = head - SP;
        const shown = u.inline ? smooth(0.82, 1, (head - (base + R.height)) / SP) : clamp((line - base) / R.height, 0, 1);
        if (shown !== u.shown) {
          u.shown = shown;
          if (u.inline) u.el.style.opacity = shown >= 1 ? '' : shown.toFixed(3);
          else u.el.style.clipPath = shown >= 1 ? '' : shown <= 0 ? 'inset(0 0 100% 0)' : `inset(-40px -80px ${((1 - shown) * R.height).toFixed(1)}px -80px)`;
        }
        if ((head - base) / SP < 0 || (head - (base + R.height)) / SP > 1.4) continue;
        for (const c of u.cells) {
          const passed = (head - (base + c.y)) / SP;
          // ognuno parte al suo turno (da sinistra a destra, un po' a caso) e vola per un tratto breve
          const p = clamp((passed - c.sx * 0.5 - c.j * 0.15) / 0.35, 0, 1);
          if (p <= 0) continue;
          const fade = 1 - smooth(1, 1.4, passed);
          if (fade <= 0) continue;
          const tx = R.left + c.x, ty = R.top + c.y;
          let x = tx, y = ty, ch = c.ch, hot = c.v > 0.85, a = (0.3 + 0.7 * c.v) * fade;
          if (p < 1) {
            // in volo: parte dalla fibra, accanto al suo posto, e ci arriva ad arco
            const e = ease3(p), oy = (c.j - 0.5) * 90;
            const fy = ty + oy, fx = fiberX(fy + sy);
            x = lerp(fx, tx, e);
            y = lerp(fy, ty, e) - Math.sin(Math.PI * e) * (18 + 54 * c.j) * (c.j > 0.5 ? 1 : -1);
            if (p < 0.7) ch = SCR[Math.floor(hash(c.x + tick, c.y) * SCR.length)];
            hot = p > 0.55; a *= smooth(0, 0.18, p);
          }
          put(hot, a, ch, x, y);
        }
      }

      /* la testa: un punto di luce che scende con lo scroll */
      if (hv > -40 && hv < H + 40 && head > startDoc()) {
        const hx = fiberX(head);
        const g = ctx.createRadialGradient(hx, hv, 0, hx, hv, 46);
        g.addColorStop(0, 'rgba(61,255,110,.38)'); g.addColorStop(1, 'rgba(61,255,110,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(hx - 46, hv - 46, 92, 92);
        put(true, 1, '@', hx - cw / 2, hv - chh / 2);
        for (let i = 0; i < 5; i++) {
          const a = t * 3 + i * 1.257, rr = 9 + 7 * Math.sin(t * 5 + i);
          put(i % 2 === 0, 0.6, i % 2 ? '.' : '*', hx + Math.cos(a) * rr * 1.4 - cw / 2, hv + Math.sin(a) * rr - chh / 2);
        }
      }
      flush();
    };

    build();
    requestAnimationFrame(frame);
    document.fonts && document.fonts.ready.then(build);
    addEventListener('load', build);
    let rt, lw = innerWidth;
    addEventListener('resize', () => {
      clearTimeout(rt);
      // sul telefono la barra dell'indirizzo cambia l'altezza: basta ridimensionare la tela
      rt = setTimeout(() => { if (innerWidth !== lw) { lw = innerWidth; build(); } else size(); }, 160);
    });
  })();
})();
