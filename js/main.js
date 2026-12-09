/* ==========================================================================
   Finca Cerrillo — Animationen & Interaktionen (ohne externe Bibliotheken)
   ========================================================================== */
(() => {
  'use strict';

  const doc = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const docTop = (el) => el.getBoundingClientRect().top + scrollY;

  let vw = innerWidth;
  let vh = innerHeight;

  /* ---------- Aktive Seite in der Navigation ---------- */
  const page = location.pathname.split('/').pop() || 'index.html';
  $$('[data-nav]').forEach((a) => {
    if (a.getAttribute('href').split('#')[0] === page) a.setAttribute('aria-current', 'page');
  });
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Knöpfe: Beschriftung bekommt eine zweite Zeile zum Hochrollen ---------- */
  $$('.btn > span:first-child').forEach((label) => {
    const text = label.textContent.trim();
    const roll = document.createElement('span');
    roll.className = 'btn__roll';
    roll.dataset.text = text;
    roll.textContent = text;
    label.classList.add('btn__label');
    label.replaceChildren(roll);
  });

  /* ---------- Text in Wörter / Buchstaben zerlegen ---------- */
  function splitWords(el) {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.append(document.createTextNode(' '));
            const w = document.createElement('span');
            const wi = document.createElement('span');
            w.className = 'w';
            wi.className = 'wi';
            wi.style.setProperty('--i', i++);
            wi.textContent = part;
            w.append(wi);
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('w')) {
          walk(n);
        }
      });
    };
    walk(el);
    return $$('.wi', el);
  }

  function splitChars(el) {
    const text = el.textContent;
    el.textContent = '';
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', i);
      s.textContent = ch === ' ' ? ' ' : ch;
      el.append(s);
    });
  }

  $$('[data-split]').forEach((el) => {
    el.classList.add('split');
    splitWords(el);
  });
  $$('[data-chars]').forEach(splitChars);

  /* ---------- Erscheinen beim Scrollen ---------- */
  const countUp = (el) => {
    const target = parseFloat(el.dataset.count);
    if (reduce) return void (el.textContent = target);
    const t0 = performance.now();
    const dur = 1800;
    const step = (t) => {
      const p = clamp((t - t0) / dur);
      el.textContent = Math.round(target * easeOut(p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.classList.add('is-in');
        if (el.dataset.count) countUp(el);
        io.unobserve(el);
      }),
    // Ruhige Seiten (Angebot, Pferde) blenden etwas früher ein
    { rootMargin: body.classList.contains('calm') ? '0px 0px -4% 0px' : '0px 0px -10% 0px' }
  );
  if (!reduce) $$('[data-count]').forEach((el) => (el.textContent = '0'));
  const observeAll = (root = document) =>
    $$('[data-reveal], .split, .reveal-img, [data-count], .footer__mark', root).forEach((el) => {
      if (!el.closest('[data-wait]')) io.observe(el);
    });

  /* ---------- Ladeanimation (Startseite) ---------- */
  const loader = $('.loader');
  const startPage = () => {
    body.classList.add('is-ready');
    $$('[data-wait]').forEach((w) => {
      w.removeAttribute('data-wait');
      $$('[data-reveal], .split, .reveal-img', w).forEach((el) => el.classList.add('is-in'));
    });
  };
  observeAll();

  if (loader && !doc.classList.contains('skip-intro') && !reduce) {
    const count = $('.loader__count', loader);
    const t0 = performance.now();
    const dur = 1500;
    const tick = (t) => {
      const p = clamp((t - t0) / dur);
      count.textContent = String(Math.round(easeIO(p) * 100)).padStart(3, '0');
      if (p < 1) return requestAnimationFrame(tick);
      setTimeout(() => {
        loader.classList.add('is-done');
        try { sessionStorage.setItem('fc-intro', '1'); } catch (e) {}
        setTimeout(startPage, 350);
        setTimeout(() => loader.remove(), 1300);
      }, 180);
    };
    requestAnimationFrame(tick);
  } else {
    loader && loader.remove();
    requestAnimationFrame(startPage);
  }

  /* ---------- Weiches Scrollen für Animationen ----------
     Die Seite scrollt ganz normal. Die Animationen folgen aber einem weich
     nachgezogenen Wert – so springen sie beim Mausrad nicht in Stufen. */
  let ty = scrollY; // echte Scrollposition
  let cy = ty; // weich nachgezogene Position für Animationen
  let prevTy = ty;
  let lastCy = NaN;
  let dirty = true;
  const absTop = (el) => {
    let y = 0;
    while (el) {
      y += el.offsetTop;
      el = el.offsetParent;
    }
    return y;
  };

  /* ---------- Header: ein-/ausblenden & Farbe ---------- */
  const header = $('.site-header');
  const darkZones = $$('[data-header-dark]').map((el) => ({ el, hero: el.dataset.headerDark === 'hero', top: 0, bottom: 0 }));
  let lastDirY = ty;
  let headerHoldUntil = 0; // während eines Sprungs der Unternavigation bleibt die Kopfzeile eingeklappt
  let menuOpen = false;
  let heroDark = false;

  function headerMeasure() {
    darkZones.forEach((z) => {
      z.top = absTop(z.el);
      z.bottom = z.top + z.el.offsetHeight;
    });
  }

  function headerTick() {
    if (!header) return;
    header.classList.toggle('is-scrolled', ty > 30);
    if (Math.abs(ty - lastDirY) > 6) {
      const hide = (performance.now() < headerHoldUntil && ty > 240) || (ty > lastDirY && ty > 240 && !menuOpen);
      header.classList.toggle('is-hidden', hide);
      doc.classList.toggle('header-hidden', hide);
      lastDirY = ty;
    }
    let dark = menuOpen;
    if (!dark) {
      const y = ty + 36;
      for (const z of darkZones) {
        if (z.top <= y && z.bottom >= y) {
          dark = z.hero ? heroDark : true;
          break;
        }
      }
    }
    header.classList.toggle('is-dark', dark);
  }

  /* ---------- Mobiles Menü ---------- */
  const menuBtn = $('.menu-btn');
  const menu = $('#menu');
  const setMenu = (open) => {
    menuOpen = open;
    doc.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    const label = $('.menu-btn__label', menuBtn);
    label.textContent = open ? label.dataset.close : label.dataset.open;
    header.classList.remove('is-hidden');
    header.classList.toggle('is-dark', open);
  };
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => setMenu(!menuOpen));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', (e) => e.key === 'Escape' && menuOpen && setMenu(false));
  }

  /* ---------- Hero: Bogenfenster öffnet sich beim Scrollen ---------- */
  const hero = $('.hero');
  let H = null;
  if (hero) {
    H = {
      sticky: $('.hero__sticky', hero),
      media: $('.hero__media', hero),
      frame: $('.hero__frame', hero),
      video: $('video', hero),
      shade: $('.hero__shade', hero),
      title: $('.hero__title', hero),
      words: $$('.hero__title .w', hero),
      wordX: [],
      sideL: $$('.hero__meta--l, .hero__note', hero),
      sideR: $$('.hero__meta--r, .scroll-hint', hero),
      welcome: $('.hero__welcome', hero),
      fades: [],
      quick: $$('.hero__outline', hero),
      wins: $$('.hero__win', hero),
      top: 0, dist: 1, W: 0, Hh: 0, f: null, lastP: -1,
    };
    if (H.video) {
      new IntersectionObserver(([e]) => (e.isIntersecting ? H.video.play().catch(() => {}) : H.video.pause())).observe(hero);
    }
  }

  /* Der Bogen behält seine Form und wächst als Ganzes – nur transform,
     es wird nichts neu gezeichnet. Das Video startet zentriert im Bogen. */
  function heroMeasure() {
    if (!H) return;
    H.top = absTop(hero);
    H.dist = Math.max(1, hero.offsetHeight - H.sticky.offsetHeight);
    H.W = H.sticky.clientWidth;
    H.Hh = H.sticky.clientHeight;
    // Abstand jedes Wortes zur Bildschirmmitte (bestimmt, wohin es ausweicht)
    const tl = H.title.offsetLeft;
    H.wordX = H.words.map((w) => tl + w.offsetLeft + w.offsetWidth / 2 - H.W / 2);
    const fr = H.frame;
    const f = (H.f = { t: fr.offsetTop, l: fr.offsetLeft, w: fr.offsetWidth, h: fr.offsetHeight });
    H.k0 = Math.max(f.w / H.W, f.h / H.Hh) * 1.12;
    H.sEnd = Math.max(H.W / f.w, (H.Hh + 40) / Math.max(1, f.h - f.w / 2)) * 1.02;
    const ms = H.media.style;
    ms.width = `${f.w}px`;
    ms.height = `${f.h}px`;
    ms.borderRadius = `${f.w / 2}px ${f.w / 2}px 0 0`;
    if (H.video) {
      H.video.style.width = `${H.W}px`;
      H.video.style.height = `${H.Hh}px`;
    }
    H.lastP = -1;
  }

  function heroTick(y) {
    if (!H || !H.f) return;
    const p = clamp((y - H.top) / H.dist);
    if (p === H.lastP) return;
    H.lastP = p;
    const { f, W } = H;
    const Hh = H.Hh;
    const n = (v) => v.toFixed(2);
    const e = easeIO(clamp(p / 0.7));
    // Der Bogen wächst sofort und schiebt sich über die Überschrift,
    // die Wörter weichen dahinter langsamer zur Seite aus
    const ea = e;
    // Bogen: wächst gleichmäßig, wandert zur Mitte, Rundung verschwindet oben aus dem Bild
    const sc = lerp(1, H.sEnd, ea);
    const L = lerp(f.l + f.w / 2, W / 2, ea) - (f.w * sc) / 2;
    const T = lerp(f.t + f.h, Hh + 40, ea) - f.h * sc;
    H.media.style.transform = `translate3d(${n(L)}px,${n(T)}px,0) scale(${sc.toFixed(5)})`;
    // Video: deckt immer den sichtbaren Teil des Bogens, Mittelpunkt und Zoom gleiten zum Vollbild
    if (H.video) {
      const vx0 = Math.max(0, L);
      const vy0 = Math.max(0, T);
      const vx1 = Math.min(W, L + f.w * sc);
      const vy1 = Math.min(Hh, T + f.h * sc);
      const k = Math.max(lerp(H.k0, 1, ea), ((vx1 - vx0) / W) * 1.02, ((vy1 - vy0) / Hh) * 1.02);
      const cx = lerp((vx0 + vx1) / 2, W / 2, ea);
      const cyv = lerp((vy0 + vy1) / 2, Hh / 2, ea);
      H.video.style.transform = `translate3d(${n((cx - (k * W) / 2 - L) / sc)}px,${n((cyv - (k * Hh) / 2 - T) / sc)}px,0) scale(${(k / sc).toFixed(5)})`;
    }
    // Der Rahmen-Bogen verschwindet gleich zu Beginn ganz
    // (danach kostet er beim Scrollen nichts mehr)
    const q = 1 - clamp(e / 0.16);
    const hide = (el, o) => {
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o > 0 ? '' : 'hidden';
    };
    H.quick.forEach((el) => hide(el, q));
    if (H.shade) H.shade.style.opacity = clamp((p - 0.3) / 0.3).toFixed(3);
    // Die Wörter weichen dem wachsenden Bogen nach außen aus – wie ein Tor, das sich öffnet
    const t = clamp(e / 0.45);
    const te = t * t * (3 - 2 * t);
    const wo = 1 - clamp((t - 0.3) / 0.7);
    H.words.forEach((w, i) => {
      const dx = H.wordX[i] || 0;
      // jede Seite bewegt sich als Block: „Reiten,“ | „wo das“ und „Meer“ | „beginnt.“
      const push = Math.sign(dx || 1) * W * 0.24;
      w.style.transform = `translate3d(${n(push * te)}px,${n(-Hh * 0.04 * te)}px,0)`;
      w.style.opacity = wo.toFixed(3);
    });
    if (H.title) H.title.style.visibility = wo > 0 ? '' : 'hidden';
    // Die Seitenfenster weichen ebenfalls nach außen aus, der Bogen schiebt sich darüber
    const wf = 1 - clamp(t * 1.25);
    H.wins.forEach((el, i) => {
      const dir = i === 0 ? -1 : 1;
      el.style.transform = `translate3d(${n(dir * W * 0.1 * te)}px,${n(-Hh * (0.08 + i * 0.04) * te)}px,0)`;
      hide(el, wf);
    });
    // Ecktexte gleiten mit nach außen
    // (die Einblend-Übergänge werden dabei abgeschaltet, sonst laufen sie hinterher)
    const so = 1 - clamp(t * 1.4);
    [[H.sideL, -60], [H.sideR, 60]].forEach(([set, dir]) => set.forEach((el) => {
      if (te > 0) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${n(dir * te)}px,0,0)`;
        hide(el, so);
      } else {
        el.style.transition = el.style.transform = el.style.opacity = el.style.visibility = '';
      }
    }));
    // „Willkommen“ erscheint, sobald der Bogen fast den ganzen Bildschirm füllt
    const wv = clamp((p - 0.4) / 0.22);
    H.welcome.style.opacity = wv.toFixed(3);
    H.welcome.style.transform = `translate3d(0,${((1 - easeOut(wv)) * 48).toFixed(1)}px,0)`;
    H.welcome.classList.toggle('is-on', wv > 0.6);
    heroDark = e > 0.62;
  }

  /* Videos nur abspielen, wenn sie zu sehen sind */
  $$('video[autoplay]').forEach((v) => {
    if (v.closest('.hero')) return;
    new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())).observe(v);
  });

  /* ---------- Horizontale Pferde-Strecke ---------- */
  const hscrolls = $$('[data-hscroll]').map((sec) => ({
    sec,
    track: $('.hscroll__track', sec),
    fill: $('.hscroll__progress i', sec),
    top: 0,
    dist: 0,
    last: -1,
  }));

  /* Der Block ist nur so hoch wie sein Inhalt und bleibt beim Querscrollen
     mittig im Bildschirm stehen. */
  function hscrollMeasure() {
    hscrolls.forEach((h) => {
      const st = $('.hscroll__sticky', h.sec);
      h.track.style.transform = '';
      h.last = -1;
      if (vw <= 900 || reduce) {
        h.sec.style.height = '';
        st.style.top = '';
        h.dist = 0;
        return;
      }
      h.dist = Math.max(0, h.track.scrollWidth - vw);
      const boxH = st.offsetHeight;
      const off = Math.max(0, (vh - boxH) / 2);
      st.style.top = `${off}px`;
      h.sec.style.height = `${h.dist + boxH}px`;
      h.top = absTop(h.sec) - off;
    });
  }

  function hscrollTick(y) {
    hscrolls.forEach((h) => {
      if (!h.dist) return;
      const p = clamp((y - h.top) / h.dist);
      if (p === h.last) return;
      h.last = p;
      h.track.style.transform = `translate3d(${(-p * h.dist).toFixed(2)}px,0,0)`;
      if (h.fill) h.fill.style.transform = `scaleX(${p.toFixed(4)})`;
    });
  }

  /* Am Handy ist die Pferde-Strecke eine Wischleiste. Damit man sieht, dass es zur Seite
     weitergeht, rückt sie von selbst Karte für Karte weiter, solange sie im Bild ist.
     Wischt jemand selbst, hört das auf. Der Strich unten zeigt, wie weit man ist. */
  hscrolls.forEach((h) => {
    const tr = h.track;
    const max = () => tr.scrollWidth - tr.clientWidth;
    let touching = false;
    let mine = false;
    let seen = false;
    let timer = 0;
    tr.addEventListener('scroll', () => {
      if (vw > 900) return;
      if (h.fill) h.fill.style.transform = `scaleX(${clamp(tr.scrollLeft / Math.max(1, max())).toFixed(4)})`;
      // bewegt sich die Leiste, während ein Finger darauf liegt, wischt jemand selbst
      if (touching) {
        mine = true;
        clearTimeout(timer);
      }
    }, { passive: true });
    tr.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        mine = true;
        clearTimeout(timer);
      }
    }, { passive: true });
    if (reduce) return;
    const next = () => {
      timer = 0;
      if (mine || !seen || vw > 900) return;
      const m = max();
      if (m <= 0) return;
      const x = tr.scrollLeft;
      const pad = parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0;
      const base = tr.getBoundingClientRect().left - x;
      const stops = [...tr.children].map((c) => Math.min(m, c.getBoundingClientRect().left - base - pad));
      const to = x >= m - 2 ? 0 : (stops.find((s) => s > x + 2) ?? m);
      tr.scrollTo({ left: to, behavior: 'smooth' });
      timer = setTimeout(next, to === 0 ? 3800 : 2600);
    };
    // Fasst jemand die Leiste an, wartet sie; lässt er los, ohne zu wischen, läuft sie weiter
    tr.addEventListener('touchstart', () => {
      touching = true;
      clearTimeout(timer);
    }, { passive: true });
    const release = () => {
      touching = false;
      clearTimeout(timer);
      if (!mine && seen) timer = setTimeout(next, 2600);
    };
    tr.addEventListener('touchend', release, { passive: true });
    tr.addEventListener('touchcancel', release, { passive: true });
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      clearTimeout(timer);
      if (seen && !mine) timer = setTimeout(next, 1400);
    }, { threshold: 0.6 }).observe(tr);
  });

  /* ---------- Parallax ---------- */
  const parallax = $$('[data-speed]').map((el) => ({ el, speed: parseFloat(el.dataset.speed), top: 0, h: 0, inner: el.classList.contains('media__inner') }));
  function parallaxMeasure() {
    parallax.forEach((p) => {
      const ref = p.inner ? p.el.parentElement : p.el;
      p.top = absTop(ref);
      p.h = ref.offsetHeight;
    });
  }
  function parallaxTick(y) {
    if (reduce) return;
    parallax.forEach((p) => {
      if (p.top + p.h < y - 200 || p.top > y + vh + 200) return;
      let off = (p.top + p.h / 2 - (y + vh / 2)) * -p.speed;
      if (p.inner) off = clamp(off, -p.h * 0.13, p.h * 0.13);
      const sx = p.inner && p.el.parentElement._sx ? 1 / p.el.parentElement._sx : 1;
      p.el.style.transform = `translate3d(0,${off.toFixed(2)}px,0)${sx !== 1 ? ` scaleX(${sx.toFixed(4)})` : ''}`;
    });
  }

  /* ---------- Wörter leuchten beim Scrollen auf ---------- */
  const scrubs = $$('[data-scrub]').map((el) => ({ el, words: splitWords(el), lit: -1, top: 0, h: 0 }));
  function scrubMeasure() {
    scrubs.forEach((s) => {
      s.top = absTop(s.el);
      s.h = s.el.offsetHeight;
    });
  }
  function scrubTick(y) {
    scrubs.forEach((s) => {
      const top = s.top - y;
      if (top + s.h < 0 || top > vh) return;
      const p = clamp((vh * 0.88 - top) / (s.h + vh * 0.3));
      const lit = Math.round(p * s.words.length * 1.08);
      if (lit === s.lit) return;
      s.lit = lit;
      s.words.forEach((w, i) => w.classList.toggle('lit', i < lit));
    });
  }

  /* ---------- Rahmen, die beim Scrollen wachsen (nur transform) ---------- */
  const scalers = $$('[data-scale-in]').map((el) => ({ el, top: 0, h: 0, last: -1 }));
  const expanders = $$('[data-expand]').map((el) => ({ el, top: 0, h: 0, w: 1, last: -1 }));
  function frameMeasure() {
    scalers.forEach((s) => {
      s.top = absTop(s.el);
      s.h = s.el.offsetHeight;
      s.last = -1;
    });
    expanders.forEach((x) => {
      x.top = absTop(x.el);
      x.h = x.el.offsetHeight;
      x.w = x.el.offsetWidth || 1;
      x.last = -1;
      if (reduce) {
        x.el.style.transform = 'none';
        x.el._sx = 1;
      }
    });
  }
  function frameTick(y) {
    scalers.forEach((s) => {
      const top = s.top - y;
      if (top + s.h < 0 || top > vh) return;
      const p = clamp((vh - top) / (vh * 0.95));
      if (p === s.last) return;
      s.last = p;
      s.el.style.transform = `scale(${lerp(0.86, 1, easeOut(p)).toFixed(4)})`;
    });
    if (reduce) return;
    const pad = clamp(vw * 0.042, 20, 72);
    expanders.forEach((x) => {
      const top = x.top - y;
      if (top + x.h < 0 || top > vh) return;
      const p = easeOut(clamp((vh * 0.92 - top) / (vh * 0.75)));
      if (p === x.last) return;
      x.last = p;
      const inset = lerp(Math.min(pad, vw * 0.06), 0, p);
      const sx = (x.w - 2 * inset) / x.w;
      x.el._sx = sx;
      x.el.style.transform = `scaleX(${sx.toFixed(4)})`;
    });
  }

  /* ---------- Sprungmarken, die genau am Abschnittsanfang landen sollen ---------- */
  $$('a[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    window.scrollTo({ top: absTop(target), behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- Laufband (Richtung folgt dem Scrollen) ---------- */
  const marquees = $$('[data-marquee]').map((m) => {
    const track = $('.marquee__track', m);
    track.innerHTML += track.innerHTML;
    const o = { track, x: 0, w: 0, dir: m.dataset.marquee === 'right' ? 1 : -1, base: parseFloat(m.dataset.speed || '0.55'), visible: false };
    new IntersectionObserver(([e]) => (o.visible = e.isIntersecting)).observe(m);
    return o;
  });
  function marqueeMeasure() {
    marquees.forEach((m) => (m.w = m.track.scrollWidth / 2));
  }
  function marqueeTick(dt, v) {
    if (reduce) return;
    marquees.forEach((m) => {
      if (v > 0.5) m.dir = -Math.abs(m.dir);
      else if (v < -0.5) m.dir = Math.abs(m.dir);
      if (!m.visible || !m.w) return;
      const speed = (m.base + Math.min(Math.abs(v) * 0.22, 14)) * (dt / 16.67);
      m.x += m.dir * speed;
      if (m.x <= -m.w) m.x += m.w;
      if (m.x > 0) m.x -= m.w;
      m.track.style.transform = `translate3d(${m.x.toFixed(2)}px,0,0)`;
    });
  }

  /* ---------- Cursor-Label, Magnet-Buttons, Bild am Cursor ---------- */
  const mouse = { x: vw / 2, y: vh / 2 };
  let cursor = null;
  const cpos = { x: mouse.x, y: mouse.y };

  if (fine) {
    addEventListener('pointermove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }, { passive: true });

    cursor = document.createElement('div');
    cursor.className = 'cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<span></span>';
    body.append(cursor);
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t) {
        cursor.firstChild.textContent = t.dataset.cursor;
        cursor.classList.add('is-active');
      }
    });
    document.addEventListener('pointerout', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t && !t.contains(e.relatedTarget)) cursor.classList.remove('is-active');
    });

  }

  function pointerTick(scrolled) {
    if (!fine) return;
    if (cursor && (Math.abs(cpos.x - mouse.x) > 0.1 || Math.abs(cpos.y - mouse.y) > 0.1)) {
      cpos.x = lerp(cpos.x, mouse.x, 0.2);
      cpos.y = lerp(cpos.y, mouse.y, 0.2);
      cursor.style.setProperty('--x', `${cpos.x.toFixed(1)}px`);
      cursor.style.setProperty('--y', `${cpos.y.toFixed(1)}px`);
    }
  }

  /* ---------- Schriftzug im Footer auf volle Breite ---------- */
  const fits = $$('.fit');
  function fitMeasure() {
    fits.forEach((el) => {
      el.style.fontSize = '100px';
      const w = el.scrollWidth;
      const avail = el.parentElement.clientWidth;
      if (w) el.style.fontSize = `${(100 * avail) / w}px`;
    });
  }

  /* ---------- ScrollSpy für die Unternavigation ---------- */
  const subnav = $('.subnav');
  if (subnav) {
    const links = $$('a', subnav);
    const pill = $('.subnav__pill', subnav);
    const setActive = (a) => {
      links.forEach((l) => l.classList.toggle('is-active', l === a));
      if (!a) return (pill.style.opacity = 0);
      pill.style.opacity = 1;
      pill.style.width = `${a.offsetWidth}px`;
      pill.style.transform = `translateX(${a.offsetLeft}px)`;
      const sl = a.offsetLeft - subnav.clientWidth / 2 + a.offsetWidth / 2;
      subnav.scrollTo({ left: sl, behavior: reduce ? 'auto' : 'smooth' });
    };
    const targets = links.map((l) => $(l.getAttribute('href'))).filter(Boolean);
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(links.find((l) => l.getAttribute('href') === `#${e.target.id}`));
        });
      },
      { rootMargin: '-42% 0px -52% 0px' }
    );
    targets.forEach((t) => spy.observe(t));
    // Sprung: Kopfzeile eingeklappt lassen und den Abschnitt so setzen, dass sein Inhalt
    // immer gleich weit unter der Unternavigation beginnt – egal ob nach oben oder unten.
    links.forEach((a) => a.addEventListener('click', (e) => {
      const t = $(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      const pad = parseFloat(getComputedStyle(t).paddingTop) || 0;
      const under = 14 + subnav.offsetHeight + 24; // 14px = Abstand der Unternavigation bei eingeklappter Kopfzeile
      const y = Math.max(0, absTop(t) + pad - under);
      headerHoldUntil = performance.now() + 2200;
      if (y > 240) {
        header.classList.add('is-hidden');
        doc.classList.add('header-hidden');
      }
      addEventListener('scrollend', () => { headerHoldUntil = 0; lastDirY = ty; }, { once: true });
      history.replaceState(null, '', a.getAttribute('href'));
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }));
    addEventListener('resize', () => setActive(links.find((l) => l.classList.contains('is-active'))));
  }

  /* ---------- Akkordeon mit weicher Animation ---------- */
  $$('.acc details').forEach((d) => {
    const s = $('summary', d);
    const panel = $('.acc__body', d);
    if (d.open) d.classList.add('is-open');
    s.addEventListener('click', (e) => {
      e.preventDefault();
      if (reduce) {
        d.open = !d.open;
        return d.classList.toggle('is-open', d.open);
      }
      if (d.open) {
        d.classList.remove('is-open');
        const a = panel.animate([{ height: `${panel.scrollHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.65,0,.35,1)' });
        a.onfinish = () => (d.open = false);
      } else {
        d.open = true;
        d.classList.add('is-open');
        panel.animate([{ height: '0px', opacity: 0 }, { height: `${panel.scrollHeight}px`, opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  /* ---------- Galerie mit der Maus ziehen ---------- */
  $$('[data-drag]').forEach((el) => {
    let down = false, moved = false, x0 = 0, s0 = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft;
    });
    addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 5) { moved = true; el.classList.add('is-dragging'); }
      el.scrollLeft = s0 - dx;
    });
    addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      setTimeout(() => el.classList.remove('is-dragging'), 0);
    });
    el.addEventListener('click', (e) => moved && e.preventDefault(), true);
    el.addEventListener('dragstart', (e) => e.preventDefault());
  });

  /* ---------- Lightbox ---------- */
  const lbItems = $$('[data-lightbox]');
  if (lbItems.length) {
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Bildansicht');
    lb.innerHTML = `
      <span class="lightbox__count"></span>
      <button class="icon-btn lightbox__prev" aria-label="Vorheriges Bild"><svg class="ico"><use href="#i-arrow-left"/></svg></button>
      <figure><img alt=""><figcaption></figcaption></figure>
      <button class="icon-btn lightbox__next" aria-label="Nächstes Bild"><svg class="ico"><use href="#i-arrow-right"/></svg></button>
      <button class="icon-btn lightbox__close" aria-label="Schließen"><svg class="ico"><use href="#i-close"/></svg></button>`;
    body.append(lb);
    const img = $('img', lb);
    const cap = $('figcaption', lb);
    const cnt = $('.lightbox__count', lb);
    let group = [];
    let idx = 0;
    let opener = null;
    const show = (i) => {
      idx = (i + group.length) % group.length;
      const a = group[idx];
      img.classList.remove('is-loaded');
      img.onload = () => img.classList.add('is-loaded');
      img.src = a.getAttribute('href');
      img.alt = $('img', a)?.alt || '';
      cap.textContent = a.dataset.caption || '';
      cnt.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(group.length).padStart(2, '0')}`;
    };
    const close = () => {
      lb.classList.remove('is-open');
      doc.classList.remove('lightbox-open');
      opener && opener.focus();
    };
    lbItems.forEach((a) =>
      a.addEventListener('click', (e) => {
        e.preventDefault();
        if (a.closest('.is-dragging')) return;
        group = lbItems.filter((x) => x.dataset.lightbox === a.dataset.lightbox);
        opener = a;
        show(group.indexOf(a));
        lb.classList.add('is-open');
        doc.classList.add('lightbox-open');
        $('.lightbox__close', lb).focus();
      })
    );
    $('.lightbox__prev', lb).addEventListener('click', () => show(idx - 1));
    $('.lightbox__next', lb).addEventListener('click', () => show(idx + 1));
    $('.lightbox__close', lb).addEventListener('click', close);
    lb.addEventListener('click', (e) => e.target === lb && close());
    addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* ---------- Pferde: Filter & Detailansicht ---------- */
  const grid = $('.horse-grid');
  if (grid) {
    const cards = $$('.h-card', grid);
    const buttons = $$('[data-filter]');
    const cols = () => (vw <= 600 ? 1 : vw <= 900 ? 2 : vw <= 1100 ? 3 : 4);
    const layout = () => {
      const c = cols();
      cards.filter((x) => !x.hidden).forEach((card, i) => card.classList.toggle('is-offset', c > 1 && (c === 3 ? i % 3 === 1 : i % 2 === 1)));
    };
    layout();
    addEventListener('resize', layout);

    // Fallback, wenn ein Bild der alten Seite nicht lädt
    $$('.h-card__img img, .hcard__img img').forEach((im) => {
      const fail = () => {
        const fb = document.createElement('div');
        fb.className = 'h-card__fallback';
        fb.innerHTML = '<span class="sun" aria-hidden="true"><svg class="rays" viewBox="0 0 68.04 65.9"><use href="#sun-rays"/></svg><svg viewBox="0 0 68.04 65.9"><use href="#sun-core"/></svg></span>';
        im.replaceWith(fb);
      };
      if (im.complete && im.naturalWidth === 0) fail();
      else im.addEventListener('error', fail);
    });

    buttons.forEach((b) =>
      b.addEventListener('click', () => {
        const f = b.dataset.filter;
        buttons.forEach((x) => x.classList.toggle('is-active', x === b));
        cards.forEach((card) => card.classList.add('is-out'));
        setTimeout(() => {
          cards.forEach((card) => (card.hidden = !(f === 'all' || card.dataset.tags.split(' ').includes(f))));
          layout();
          requestAnimationFrame(() => cards.forEach((card) => !card.hidden && card.classList.remove('is-out')));
          measureAll();
        }, reduce ? 0 : 380);
      })
    );

    const drawer = $('.drawer');
    const dImg = $('.drawer__media img', drawer);
    const dCount = $('.drawer__count', drawer);
    const dName = $('.drawer__name', drawer);
    const dNick = $('.drawer__nick', drawer);
    const dFacts = $('.drawer__facts', drawer);
    const dText = $('.drawer__text', drawer);
    let current = 0;
    let opener = null;
    const visible = () => cards.filter((x) => !x.hidden);

    const fill = (card, animate) => {
      const list = visible();
      current = list.indexOf(card);
      const im = $('.h-card__img img', card);
      const apply = () => {
        dImg.src = im ? im.currentSrc || im.src : 'assets/img/ayore-dark.jpg';
        dImg.alt = im ? im.alt : '';
        dImg.classList.remove('is-swap');
      };
      if (animate) {
        dImg.classList.add('is-swap');
        setTimeout(apply, 220);
      } else apply();
      const name = card.dataset.name;
      dName.textContent = name;
      dNick.textContent = card.dataset.nick || '';
      dNick.hidden = !card.dataset.nick;
      dCount.textContent = `${String(current + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
      const tpl = $('template', card).content;
      dFacts.innerHTML = '';
      dFacts.append(...[...$('dl', tpl).cloneNode(true).children]);
      dText.innerHTML = '';
      $$('p', tpl).forEach((p) => dText.append(p.cloneNode(true)));
    };
    const open = (card) => {
      opener = $('.h-card__btn', card);
      fill(card, false);
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      doc.classList.add('drawer-open');
      $('.drawer__content', drawer).scrollTop = 0;
      setTimeout(() => $('.drawer__close', drawer).focus(), 50);
    };
    const close = () => {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      doc.classList.remove('drawer-open');
      opener && opener.focus();
    };
    const step = (d) => {
      const list = visible();
      fill(list[(current + d + list.length) % list.length], true);
      $('.drawer__content', drawer).scrollTop = 0;
    };
    cards.forEach((card) => $('.h-card__btn', card).addEventListener('click', () => open(card)));
    $('.drawer__close', drawer).addEventListener('click', close);
    $('[data-prev]', drawer).addEventListener('click', () => step(-1));
    $('[data-next]', drawer).addEventListener('click', () => step(1));
    addEventListener('keydown', (e) => {
      if (!drawer.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
    const hash = decodeURIComponent(location.hash.slice(1));
    const fromHash = cards.find((c) => c.id === hash);
    if (fromHash) setTimeout(() => open(fromHash), 600);
  }

  /* ---------- Zähler (+/−) ---------- */
  $$('.stepper').forEach((st) => {
    const input = $('input', st);
    const min = +input.min || 0;
    const max = +input.max || 99;
    const set = (v) => {
      input.value = clamp(v, min, max);
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    $('[data-dec]', st).addEventListener('click', () => set((+input.value || 0) - 1));
    $('[data-inc]', st).addEventListener('click', () => set((+input.value || 0) + 1));
  });

  /* Angebot zusammenstellen → Link zur Anfrage */
  const builder = $('[data-builder]');
  if (builder) {
    const link = $('[data-builder-link]', builder);
    const update = () => {
      const v = (n) => $(`[name="${n}"]`, builder).value;
      link.href = `kontakt.html?naechte=${v('naechte')}&fruehstueck=${v('fruehstueck')}&reiten=${v('reiten')}#anfrage`;
    };
    builder.addEventListener('change', update);
    builder.addEventListener('input', update);
    update();
  }

  /* ---------- Formulare → fertige E-Mail ---------- */
  $$('form[data-mail]').forEach((form) => {
    const params = new URLSearchParams(location.search);
    const msg = $('textarea', form);
    if (msg && (params.get('naechte') || params.get('reiten'))) {
      const parts = [];
      if (+params.get('naechte')) parts.push(`– ${params.get('naechte')} Übernachtungen`);
      if (+params.get('fruehstueck')) parts.push(`– ${params.get('fruehstueck')}× Frühstück`);
      if (+params.get('reiten')) parts.push(`– ${params.get('reiten')} Reiteinheiten`);
      if (parts.length) msg.value = `Ich interessiere mich für ein individuelles Angebot:\n${parts.join('\n')}\n\n`;
    }
    const arr = $('[name="anreise"]', form);
    const dep = $('[name="abreise"]', form);
    if (arr && dep) {
      const today = new Date().toISOString().slice(0, 10);
      arr.min = today;
      dep.min = today;
      arr.addEventListener('change', () => {
        dep.min = arr.value || today;
        if (dep.value && dep.value < arr.value) dep.value = arr.value;
      });
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const lines = [];
      $$('[data-label]', form).forEach((f) => {
        let val = f.value.trim();
        if (f.type === 'date' && val) val = val.split('-').reverse().join('.');
        if (val) lines.push(f.tagName === 'TEXTAREA' ? `\n${val}` : `${f.dataset.label}: ${val}`);
      });
      const name = $('[name="name"]', form)?.value.trim();
      const subject = `${form.dataset.mail}${name ? ` – ${name}` : ''}`;
      const href = `mailto:fincacerrillo@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      const ok = $('.form-success', form);
      ok && ok.classList.add('is-on');
      location.href = href;
    });
  });

  /* ---------- Karte erst nach Zustimmung laden ---------- */
  $$('[data-map]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const box = btn.closest('.map');
      const f = document.createElement('iframe');
      f.src = box.dataset.src;
      f.title = 'Karte: Finca Cerrillo in Roche, Conil de la Frontera';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      f.allowFullscreen = true;
      box.innerHTML = '';
      box.append(f);
    })
  );

  /* ---------- Messen & Schleife ----------
     Positionen werden nur beim Laden/bei Größenänderung gemessen, nicht in jedem Bild. */
  function measureAll() {
    vw = innerWidth;
    vh = innerHeight;
    hscrollMeasure();
    fitMeasure();
    heroMeasure();
    parallaxMeasure();
    scrubMeasure();
    frameMeasure();
    headerMeasure();
    marqueeMeasure();
    dirty = true;
  }
  measureAll();
  let rt;
  const remeasure = () => {
    clearTimeout(rt);
    rt = setTimeout(measureAll, 120);
  };
  /* Am Handy blendet der Browser beim Scrollen seine Leiste ein und aus. Das ändert nur die
     Höhe um ein paar Dutzend Pixel – dann nicht neu messen, sonst springen Hero-Bogen und Bilder. */
  const coarse = matchMedia('(pointer: coarse)').matches;
  let lastW = innerWidth;
  let lastH = innerHeight;
  addEventListener('resize', () => {
    if (coarse && innerWidth === lastW && Math.abs(innerHeight - lastH) < 180) return;
    lastW = innerWidth;
    lastH = innerHeight;
    remeasure();
  });
  addEventListener('load', remeasure);
  document.fonts && document.fonts.ready.then(remeasure);
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(body);

  let lastT = performance.now();
  function loop(t) {
    const dt = Math.min(64, t - lastT);
    lastT = t;
    ty = scrollY;
    if (reduce) cy = ty;
    else {
      cy += (ty - cy) * (1 - Math.pow(1 - 0.12, dt / 16.67));
      if (Math.abs(ty - cy) < 0.2) cy = ty;
    }
    const moved = dirty || cy !== lastCy;
    if (moved) {
      heroTick(cy);
      hscrollTick(cy);
      frameTick(cy);
      parallaxTick(cy);
      scrubTick(cy);
      lastCy = cy;
      dirty = false;
    }
    if (moved || ty !== prevTy) headerTick();
    marqueeTick(dt, ty - prevTy);
    pointerTick(ty !== prevTy);
    prevTy = ty;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
