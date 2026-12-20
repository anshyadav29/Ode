/* ODE · shared behaviour: nav, reveals, hero effects, scroll storytelling, videos, forms */
(() => {
  'use strict';
  const d = document, root = d.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const EMAIL = 'ode.indoxx@gmail.com';

  /* ---------- navigation ---------- */
  const nav = $('#nav');
  const page = ($('main') || {}).dataset ? $('main').dataset.page : '';
  $$('[data-nav]').forEach(a => { if (a.dataset.nav === page) a.setAttribute('aria-current', 'page'); });
  const burger = $('.burger');
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    root.style.overflow = open ? 'hidden' : '';
  };
  if (burger) {
    burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    $$('.drawer a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    d.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }
  const bar = $('.progress');
  let tick = false;
  const onScroll = () => {
    tick = false;
    const y = scrollY, max = root.scrollHeight - innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
    if (nav) nav.classList.toggle('is-stuck', y > 20);
    scrollers.forEach(fn => fn(y));
  };
  const scrollers = [];
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(onScroll));

  /* ---------- text splitting ---------- */
  const splitWords = (el, cls) => {
    let n = 0;
    const walk = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = d.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
            if (cls === 'wd') {
              const s = d.createElement('span'); s.className = 'wd'; s.textContent = part; frag.appendChild(s);
            } else {
              const w = d.createElement('span'); w.className = 'w';
              const s = d.createElement('span'); s.textContent = part; s.style.setProperty('--i', n++);
              w.appendChild(s); frag.appendChild(w);
            }
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    };
    walk(el);
  };

  /* ---------- reveal on scroll ---------- */
  const heroTitle = $('.hero__title');
  if (heroTitle) requestAnimationFrame(() => heroTitle.classList.add('split-now'));
  $$('[data-split]').forEach(el => splitWords(el));
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: .14, rootMargin: '0px 0px -6% 0px' }) : null;
  $$('.reveal, [data-split]').forEach(el => io ? io.observe(el) : el.classList.add('is-in'));

  /* ---------- word-by-word highlight (About statement) ---------- */
  $$('[data-words]').forEach(el => {
    splitWords(el, 'wd');
    const words = $$('.wd', el);
    scrollers.push(() => {
      const r = el.getBoundingClientRect();
      const p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    });
  });

  /* ---------- icons sprite is inlined at build time; stars ---------- */
  $$('.stars').forEach(box => {
    const n = innerWidth < 700 ? 40 : 90;
    for (let i = 0; i < n; i++) {
      const s = d.createElement('i');
      s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;--s:${(Math.random() * 2.4 + 1).toFixed(1)}px;--t:${(Math.random() * 4 + 2).toFixed(1)}s;--dl:${(-Math.random() * 6).toFixed(1)}s`;
      box.appendChild(s);
    }
  });

  /* ---------- bunting (flag garland) ---------- */
  const colors = ['#ffc233', '#ff5a6e', '#12b8a5', '#7b5cff', '#7bcb4a', '#16132b'];
  const buildBunting = el => {
    const w = el.clientWidth, sag = Math.min(26, w * .03), h = el.clientHeight;
    const step = w < 600 ? 40 : 62, n = Math.max(6, Math.floor(w / step));
    const yAt = t => 4 * sag * t * (1 - t) + 6;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M0,6 Q${w / 2},${2 * sag + 6} ${w},6"/></svg>`;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = t * w, y = yAt(t), slope = 4 * sag * (1 - 2 * t) / w;
      const f = d.createElement('i'); f.className = 'flag';
      const fw = w < 600 ? 24 : 32;
      f.style.cssText = `left:${x - fw / 2}px;top:${y}px;--fc:${colors[i % colors.length]};--i:${i};--tilt:${(Math.atan(slope) * 57.3).toFixed(1)}deg`;
      el.appendChild(f);
    }
  };
  $$('[data-bunting]').forEach(el => {
    buildBunting(el);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => buildBunting(el), 150); });
  });

  /* ---------- hero: parallax + golden dust ---------- */
  const stage = $('.stage__frame');
  if (stage && fine && !reduce) {
    const img = $('.stage__img', stage);
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      img.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5) * -22 + 'px');
      img.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5) * -14 + 'px');
    });
  }
  const dust = $('.dust');
  if (dust && !reduce) {
    const ctx = dust.getContext('2d');
    let w, h, dpr, parts = [], run = false;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); w = dust.clientWidth; h = dust.clientHeight;
      dust.width = w * dpr; dust.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 600 ? 26 : 64;
      parts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2.2 + .6, v: Math.random() * .45 + .12, ph: Math.random() * 6.28 }));
    };
    const frame = t => {
      if (!run) return;
      ctx.clearRect(0, 0, w, h);
      parts.forEach(p => {
        p.y -= p.v; p.x += Math.sin(t * .0007 + p.ph) * .18;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        const a = .3 + .5 * Math.abs(Math.sin(t * .0015 + p.ph));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(255,232,160,${a})`); g.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.28); ctx.fill();
      });
      requestAnimationFrame(frame);
    };
    size(); addEventListener('resize', size);
    new IntersectionObserver(([e]) => { run = e.isIntersecting; if (run) requestAnimationFrame(frame); }).observe(dust);
  }

  /* ---------- Home: step inside (scroll-driven door zoom) ---------- */
  const enter = $('[data-enter]');
  if (enter && !reduce) {
    const img = $('.enter__img', enter), a = $('.enter__copy--a', enter), b = $('.enter__copy--b', enter), fade = $('.enter__fade', enter), hint = $('.enter__hint', enter);
    scrollers.push(() => {
      const r = enter.getBoundingClientRect(), total = r.height - innerHeight;
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      const p = clamp(-r.top / total);
      img.style.transform = `scale(${1 + 2.1 * Math.pow(p, 1.35)})`;
      const inA = clamp(p / .1), outA = clamp((p - .46) / .12);
      a.style.opacity = inA * (1 - outA); a.style.transform = `translateY(${(1 - inA) * 34 - outA * 34}px)`;
      const inB = clamp((p - .66) / .14), outB = clamp((p - .95) / .05);
      b.style.opacity = inB * (1 - outB); b.style.transform = `translateY(${(1 - inB) * 34}px) scale(${.94 + .06 * inB})`;
      fade.style.opacity = clamp((p - .62) / .36);
      if (hint) hint.style.opacity = clamp(1 - p / .08) * .85;
    });
  }

  /* ---------- Home: journey line ---------- */
  $$('[data-journey]').forEach(j => {
    const steps = $$('.step', j);
    scrollers.push(() => {
      const r = j.getBoundingClientRect();
      const p = clamp((innerHeight * .72 - r.top) / (r.height + innerHeight * .1));
      j.style.setProperty('--p', p.toFixed(3));
      steps.forEach((s, i) => s.classList.toggle('on', p > (i + .25) / steps.length - .02));
    });
  });

  /* ---------- parallax helper ---------- */
  const par = $$('[data-parallax]');
  if (par.length && !reduce) scrollers.push(() => par.forEach(el => {
    const r = el.parentElement.getBoundingClientRect();
    const k = parseFloat(el.dataset.parallax) || .1;
    el.style.transform = `translate3d(0,${((r.top + r.height / 2 - innerHeight / 2) * -k).toFixed(1)}px,0)`;
  }));

  /* ---------- tilt cards ---------- */
  if (fine && !reduce) $$('[data-tilt]').forEach(c => {
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg');
      c.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -9 + 'deg');
    });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- videos ---------- */
  const deer = $('#deerVideo');
  if (deer) {
    if (innerWidth < 700) { deer.src = 'assets/video/welcome-deer-480.mp4'; }
    const snd = $('#soundBtn'), rep = $('#replayBtn'), eq = $('.eq', snd);
    const label = $('[data-label]', snd);
    const setSound = on => {
      deer.muted = !on; snd.setAttribute('aria-pressed', String(on));
      label.textContent = on ? 'Mute the welcome' : 'Hear the welcome';
      eq.classList.toggle('off', !on);
    };
    snd.addEventListener('click', () => {
      if (deer.muted) { setSound(true); deer.currentTime = 0; deer.play().catch(() => setSound(false)); } else setSound(false);
    });
    rep.addEventListener('click', () => { deer.currentTime = 0; deer.play().catch(() => {}); });
    new IntersectionObserver(([e]) => { if (e.isIntersecting) deer.play().catch(() => {}); else { deer.pause(); setSound(false); } }, { threshold: .3 }).observe(deer);
  }
  $$('video[data-auto]').forEach(v => new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: .25 }).observe(v));

  /* ---------- copy buttons ---------- */
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const text = b.dataset.copy; const span = $('span', b); const old = span ? span.textContent : '';
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const t = d.createElement('textarea'); t.value = text; d.body.appendChild(t); t.select(); try { d.execCommand('copy'); } catch (_) {} t.remove(); }
    if (span) { span.textContent = 'Copied'; setTimeout(() => span.textContent = old, 1800); }
  }));

  /* ---------- join tracks pre-select the role ---------- */
  $$('[data-role]').forEach(a => a.addEventListener('click', () => {
    const sel = $('#role'); if (sel) sel.value = a.dataset.role;
  }));

  /* ---------- forms: send to the ODE inbox (FormSubmit), with a safe fallback ---------- */
  const confetti = () => {
    if (reduce) return;
    let c = $('#confetti'); if (!c) { c = d.createElement('canvas'); c.id = 'confetti'; d.body.appendChild(c); }
    const ctx = c.getContext('2d'); const dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = ['#ffc233', '#ff5a6e', '#12b8a5', '#7b5cff', '#7bcb4a', '#ffffff'];
    const ps = Array.from({ length: 150 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .55, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 6, s: Math.random() * 8 + 4, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[(Math.random() * cols.length) | 0] }));
    const t0 = performance.now();
    const f = t => {
      const el = t - t0; ctx.clearRect(0, 0, innerWidth, innerHeight);
      ps.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.globalAlpha = clamp(1 - (el - 1400) / 1000); ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (el < 2600) requestAnimationFrame(f); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    };
    requestAnimationFrame(f);
  };

  $$('form[data-ode-form]').forEach(form => {
    const btn = $('button[type=submit]', form), notice = $('.notice', form.parentElement), card = form.closest('.formcard');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const data = Object.fromEntries(new FormData(form).entries());
      if (data._honey) return;
      delete data._honey;
      const kind = form.dataset.odeForm;
      const payload = Object.assign({}, data, {
        _subject: kind === 'join' ? `ODE join request: ${data.name} (${data.role || 'member'})` : `ODE website message: ${data.topic || 'General'} from ${data.name}`,
        _template: 'table', _captcha: 'false'
      });
      btn.disabled = true; btn.classList.add('is-loading');
      let ok = false;
      try {
        const res = await fetch('https://formsubmit.co/ajax/' + EMAIL, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        const j = await res.json();
        ok = res.ok && (j.success === true || j.success === 'true');
      } catch (err) { ok = false; }
      btn.disabled = false; btn.classList.remove('is-loading');
      if (ok) { card.classList.add('is-sent'); notice && (notice.hidden = true); confetti(); card.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); }
      else if (notice) {
        const lines = Object.entries(data).map(([k, v]) => `${k.charAt(0).toUpperCase() + k.slice(1)}: ${v}`).join('\n');
        const ta = $('textarea', notice); ta.value = `To: ${EMAIL}\nSubject: ${payload._subject}\n\n${lines}`;
        const mail = $('a[data-mailto]', notice);
        if (mail) mail.href = `mailto:${EMAIL}?subject=${encodeURIComponent(payload._subject)}&body=${encodeURIComponent(lines)}`;
        const cp = $('[data-copy-draft]', notice); if (cp) cp.dataset.copy = ta.value;
        notice.hidden = false; notice.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
    $$('[data-again]', card).forEach(b => b.addEventListener('click', () => { form.reset(); card.classList.remove('is-sent'); }));
  });

  const yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
  onScroll();
})();
