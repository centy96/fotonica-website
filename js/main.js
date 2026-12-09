/* FOTONICA — interazioni */
(() => {
  const doc = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const F_PATH = $('#f-path').getAttribute('d');

  /* Esegue cb solo mentre l'elemento è visibile */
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
  const seen = sessionStorage.getItem('fotonica-boot');
  if (reduce || seen) {
    boot.hidden = true;
    ready();
  } else {
    sessionStorage.setItem('fotonica-boot', '1');
    body.classList.add('is-booting');
    const lines = [
      'FOTONICA OS v1.0',
      '',
      '> calibrazione lenti ........ ok',
      '> carico fotoni ............. ok',
      '> messa a fuoco ............. ok',
      '> accendo la luce_'
    ];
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
        ci += 2;
        timer = setTimeout(type, 12);
      } else { li++; ci = 0; timer = setTimeout(type, 90); }
    };
    type();
    boot.addEventListener('click', finish);
    addEventListener('keydown', finish, { once: true });
  }

  /* ---------- orologio (ora di Roma) ---------- */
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

  /* ---------- cursore fotone ---------- */
  const cursor = $('#cursor');
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  if (finePointer && !reduce) {
    let cx = mouse.x, cy = mouse.y;
    addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; cursor.classList.add('is-on'); }, { passive: true });
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-on'));
    const loop = () => {
      cx += (mouse.x - cx) * 0.22; cy += (mouse.y - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('mouseover', (e) => cursor.classList.toggle('is-hover', !!e.target.closest('a, button, label, .win')));
  }

  /* ---------- hero: parallasse + aberrazione cromatica ---------- */
  const heroMark = $('#heroMark');
  if (finePointer && !reduce) {
    let tx = 0, ty = 0, px = 0, py = 0, ab = 3, lastX = 0, lastY = 0;
    const hero = $('.hero');
    let running = false;
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      const speed = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX; lastY = e.clientY;
      ab = Math.min(10, ab + speed * 0.06);
    });
    whenVisible(hero, (v) => {
      if (v && !running) { running = true; requestAnimationFrame(step); } else if (!v) running = false;
    });
    function step() {
      if (!running) return;
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      ab += (3 - ab) * 0.08;
      heroMark.style.transform = `translate3d(${px * -24}px, ${py * -18}px, 0) rotate(${px * -2}deg)`;
      heroMark.style.setProperty('--ab', ab.toFixed(2) + 'px');
      requestAnimationFrame(step);
    }
  }

  /* ---------- manifesto: le parole si accendono ---------- */
  const mText = $('#manifestoText');
  const hot = ['luce.', 'raggio', 'direzione:', 'unico'];
  mText.innerHTML = mText.textContent.trim().split(/\s+/).map((w) =>
    `<span class="w${hot.includes(w) ? ' hot' : ''}">${w}</span>`).join(' ');
  const words = $$('.w', mText);
  const lightWords = () => {
    const r = mText.getBoundingClientRect();
    const p = (innerHeight * 0.8 - r.top) / (r.height + innerHeight * 0.25);
    const n = reduce ? words.length : Math.round(Math.max(0, Math.min(1, p)) * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  let mTick = false;
  addEventListener('scroll', () => { if (!mTick) { mTick = true; requestAnimationFrame(() => { lightWords(); mTick = false; }); } }, { passive: true });
  lightWords();

  /* ---------- spettro: onde ---------- */
  const rows = $$('.wave-row').map((row) => {
    const nm = +row.dataset.nm;
    return { row, path: $('path', row), period: 16 + ((nm - 400) / 300) * 58, amp: 6, phase: Math.random() * 10, hover: false };
  });
  rows.forEach((w) => {
    w.row.addEventListener('mouseenter', () => (w.hover = true));
    w.row.addEventListener('mouseleave', () => (w.hover = false));
  });
  const drawWave = (w) => {
    let d = '';
    for (let x = 0; x <= 240; x += 2) {
      const y = 20 + Math.sin((x / w.period) * Math.PI * 2 + w.phase) * w.amp;
      d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(2);
    }
    w.path.setAttribute('d', d);
  };
  rows.forEach(drawWave);
  if (!reduce) {
    let on = false;
    const spec = $('#servizi');
    const loop = () => {
      if (!on) return;
      rows.forEach((w) => {
        w.amp += ((w.hover ? 15 : 6) - w.amp) * 0.1;
        w.phase -= w.hover ? 0.12 : 0.025;
        drawWave(w);
      });
      requestAnimationFrame(loop);
    };
    whenVisible(spec, (v) => { if (v && !on) { on = true; loop(); } else if (!v) on = false; });
  }

  /* ---------- metodo: terminale ---------- */
  const steps = $$('#termSteps li');
  const sr = document.createElement('ol');
  sr.className = 'sr-only';
  sr.innerHTML = steps.map((li) => `<li>${li.dataset.type}</li>`).join('');
  $('#termSteps').setAttribute('aria-hidden', 'true');
  $('#termSteps').after(sr);
  const termCursor = $('.term__cursor');
  if (reduce) {
    steps.forEach((li) => (li.textContent = li.dataset.type));
  } else {
    let started = false;
    whenVisible($('#term'), (v) => {
      if (!v || started) return;
      started = true;
      let i = 0, c = 0;
      const typeStep = () => {
        if (i >= steps.length) return;
        const txt = steps[i].dataset.type;
        steps[i].textContent = txt.slice(0, c);
        steps[i].append(termCursor);
        if (c < txt.length) { c += 1; setTimeout(typeStep, i === 0 ? 45 : 16); }
        else { i++; c = 0; setTimeout(typeStep, i === 1 ? 500 : 320); }
      };
      setTimeout(typeStep, 400);
    }, '0px 0px -25% 0px');
  }

  /* ---------- studio: sciame di cursori che forma la f ---------- */
  (() => {
    const canvas = $('#swarm');
    const ctx = canvas.getContext('2d');
    const section = $('#studio');
    const ARROW = new Path2D('M0 0 L0 15 L3.6 11.6 L6.2 17.4 L8.6 16.4 L6 10.8 L10.8 10.8 Z');
    const TIP = Math.atan2(-1, -0.45); // direzione in cui "punta" la freccia a riposo
    let W = 0, H = 0, dpr = 1, parts = [], running = false, assembled = false;
    const m = { x: -9999, y: -9999 };

    const build = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr;

      // campiona i pixel della f su un canvas nascosto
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
      for (let y = 0; y < off.height; y += gap) {
        for (let x = 0; x < off.width; x += gap) {
          if (data[(y * off.width + x) * 4 + 3] > 120) targets.push({ x, y, hot: false });
        }
      }
      // il fotone: un grappolo arancione
      const phx = 795 * s + ox, phy = 526 * s + oy, pr = 30 * s;
      for (let y = -pr; y <= pr; y += gap * 0.8) for (let x = -pr; x <= pr; x += gap * 0.8)
        if (x * x + y * y <= pr * pr) targets.push({ x: phx + x, y: phy + y, hot: true });

      const scale = Math.max(0.55, Math.min(1, gap / 11));
      const old = parts;
      parts = targets.map((t, i) => {
        const p = old[i] || { x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, rot: 0 };
        return { ...p, tx: t.x, ty: t.y, hot: t.hot, sc: scale * (t.hot ? 1.1 : 0.85 + Math.random() * 0.3),
          wx: Math.random() * W, wy: Math.random() * H, seed: Math.random() * 100 };
      });
      if (reduce) parts.forEach((p) => { p.x = p.tx; p.y = p.ty; });
    };

    const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

    const frame = (t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      ctx.lineJoin = 'round';
      const time = (t || 0) * 0.001;
      for (const p of parts) {
        if (!reduce) {
          const gx = assembled ? p.tx : p.wx + Math.sin(time * 0.4 + p.seed) * 60;
          const gy = assembled ? p.ty : p.wy + Math.cos(time * 0.3 + p.seed) * 60;
          p.vx += (gx - p.x) * (assembled ? 0.012 : 0.002);
          p.vy += (gy - p.y) * (assembled ? 0.012 : 0.002);
          const dx = p.x - m.x, dy = p.y - m.y, d2 = dx * dx + dy * dy;
          if (d2 < 16000) { const d = Math.sqrt(d2) || 1, f = (1 - d / 126) * 2.4; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
          p.vx *= 0.86; p.vy *= 0.86;
          p.x += p.vx; p.y += p.vy;
        }
        const sp = Math.hypot(p.vx, p.vy);
        const want = sp > 0.6 ? Math.atan2(p.vy, p.vx) - TIP : -0.35 - TIP;
        p.rot = angLerp(p.rot, want, 0.12);
        ctx.setTransform(dpr * p.sc * Math.cos(p.rot), dpr * p.sc * Math.sin(p.rot), -dpr * p.sc * Math.sin(p.rot), dpr * p.sc * Math.cos(p.rot), p.x * dpr, p.y * dpr);
        ctx.fillStyle = p.hot ? '#ff5418' : '#fff5e9';
        ctx.strokeStyle = p.hot ? '#3a0f00' : '#050505';
        ctx.fill(ARROW); ctx.stroke(ARROW);
      }
      if (running && !reduce) requestAnimationFrame(frame);
    };

    build();
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (!running) frame(); }, 200); });
    canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; });
    canvas.addEventListener('pointerleave', () => { m.x = m.y = -9999; });
    // il canvas sta sotto il testo: ascolta anche sulla sezione
    section.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; });
    section.addEventListener('pointerleave', () => { m.x = m.y = -9999; });

    whenVisible(section, (v) => {
      if (v && !running) { running = true; requestAnimationFrame(frame); setTimeout(() => (assembled = true), 500); }
      else if (!v) { running = false; assembled = false; }
    });
    if (reduce) frame();
  })();

  /* ---------- contatti: globo wireframe ---------- */
  (() => {
    const canvas = $('#globe');
    const ctx = canvas.getContext('2d');
    let S = 0, dpr = 1, rot = 0.9, running = false;
    const tilt = 0.38;
    const size = () => { const r = canvas.getBoundingClientRect(); S = r.width; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = S * dpr; canvas.height = S * dpr; };
    const proj = (lat, lon) => {
      const la = lat * Math.PI / 180, lo = lon * Math.PI / 180 + rot;
      let x = Math.cos(la) * Math.sin(lo), y = -Math.sin(la), z = Math.cos(la) * Math.cos(lo);
      const y2 = y * Math.cos(tilt) - z * Math.sin(tilt), z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
      return [x, y2, z2];
    };
    const draw = (t) => {
      const time = (t || 0) * 0.001;
      const R = S * 0.36, c = S / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, S, S);
      const line = (pts) => {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const front = (a[2] + b[2]) / 2 > 0;
          ctx.strokeStyle = front ? 'rgba(61,255,110,.85)' : 'rgba(61,255,110,.14)';
          ctx.beginPath(); ctx.moveTo(c + a[0] * R, c + a[1] * R); ctx.lineTo(c + b[0] * R, c + b[1] * R); ctx.stroke();
        }
      };
      ctx.lineWidth = 1;
      ctx.shadowColor = 'rgba(61,255,110,.8)'; ctx.shadowBlur = 6;
      for (let lat = -75; lat <= 75; lat += 15) { const p = []; for (let lon = 0; lon <= 360; lon += 6) p.push(proj(lat, lon)); line(p); }
      for (let lon = 0; lon < 360; lon += 15) { const p = []; for (let lat = -90; lat <= 90; lat += 6) p.push(proj(lat, lon)); line(p); }

      // Italia
      const it = proj(42.5, 12.5);
      if (it[2] > 0) {
        const x = c + it[0] * R, y = c + it[1] * R, pulse = (time % 2) / 2;
        ctx.shadowColor = 'rgba(255,84,24,.9)'; ctx.shadowBlur = 16;
        ctx.fillStyle = '#ff5418'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(255,84,24,${1 - pulse})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, 5 + pulse * 26, 0, Math.PI * 2); ctx.stroke();
      }

      // orbita del fotone
      ctx.shadowBlur = 0;
      const orx = R * 1.32, ory = R * 0.28, oa = -0.32;
      ctx.save(); ctx.translate(c, c); ctx.rotate(oa);
      ctx.strokeStyle = 'rgba(255,245,233,.28)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(0, 0, orx, ory, 0, 0, Math.PI * 2); ctx.stroke();
      const th = time * 0.9;
      const ph = [Math.cos(th) * orx, Math.sin(th) * ory];
      const behind = Math.sin(th) < 0 && Math.abs(ph[0]) < R * 0.95;
      ctx.shadowColor = 'rgba(255,84,24,1)'; ctx.shadowBlur = behind ? 4 : 22;
      ctx.fillStyle = behind ? 'rgba(255,84,24,.35)' : '#ff6a2a';
      ctx.beginPath(); ctx.arc(ph[0], ph[1], 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      if (!reduce) rot += 0.0035;
      if (running && !reduce) requestAnimationFrame(draw);
    };
    size();
    addEventListener('resize', () => { size(); if (!running) draw(); });
    whenVisible(canvas, (v) => { if (v && !running) { running = true; requestAnimationFrame(draw); } else if (!v) running = false; });
    draw();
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
