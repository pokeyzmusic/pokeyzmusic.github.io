// What moves on the pages: language, videos that play when seen, 30-second previews, tabs, copy and share.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  // Safari plays a video only from a server that sends it in pieces: when one will not start (an error, or nothing
  // after a few seconds), it is fetched whole and played from memory
  function rescue(v, url, then) {
    let done = false; const go = () => { if (done || v.dataset.whole === url) return; done = true; v.dataset.whole = url;
      fetch(url).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => { if (v.dataset.want !== url) return; v.src = URL.createObjectURL(b); then?.(); }).catch(() => v.dispatchEvent(new Event('error'))); };
    v.dataset.want = url;
    v.addEventListener('error', () => { if (v.dataset.want === url && !String(v.currentSrc).startsWith('blob:')) go(); }, {once: true});
    setTimeout(() => { if (v.dataset.want === url && v.readyState < 2 && !String(v.currentSrc).startsWith('blob:')) go(); }, 4500);
  }
  const calmNow = () => matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }};
  const lang = () => root.lang === 'en' ? 'en' : 'fr';
  const pick = j => { try { const o = JSON.parse(j); return o[lang()] ?? o.fr; } catch { return j; } };

  // ---- language: French or English, remembered
  function applyLang(l) {
    root.lang = l;
    $$('[data-i18n-aria-label]').forEach(e => e.setAttribute('aria-label', pick(e.dataset.i18nAriaLabel)));
    $$('.snd').forEach(b => b.setAttribute('aria-label', pick(b.classList.contains('unmuted') ? b.dataset.on : b.dataset.off)));
  }
  applyLang(lang());
  $$('[data-lang-toggle]').forEach(b => b.addEventListener('click', () => { const l = lang() === 'fr' ? 'en' : 'fr'; store.set('pk-lang', l); applyLang(l); }));
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => { const l = b.dataset.lang; store.set('pk-lang', l); applyLang(l); }));

  // ---- a short message at the bottom of the screen
  let toastEl, toastT;
  function toast(text) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = text; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
  }

  // ---- the top bar gets its line once the page has scrolled; the menu closes after a choice
  const bar = $('.bar');
  if (bar) { const f = () => bar.classList.toggle('scrolled', scrollY > 10); addEventListener('scroll', f, {passive: true}); f(); }
  $$('.menu .sheet a').forEach(a => a.addEventListener('click', () => a.closest('details').open = false));
  // the section being read is lit in the bar
  const spyLinks = $$('.pill a[href^="#"]').filter(a => a.getAttribute('href').length > 1 && a.getAttribute('href') !== '#top');
  const spyIds = [...new Set(spyLinks.map(a => a.getAttribute('href').slice(1)))].filter(id => document.getElementById(id));
  if (spyIds.length && 'IntersectionObserver' in window) {
    const seen = new Map();
    const light = () => { let best = null, top = Infinity;
      seen.forEach((r, id) => { if (r && r.top < top) { top = r.top; best = id; } });
      spyLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + best && !a.classList.contains('book'))); };
    const io = new IntersectionObserver(es => { es.forEach(e => seen.set(e.target.id, e.isIntersecting ? e.boundingClientRect : null)); light(); },
      {rootMargin: '-40% 0px -55% 0px'});
    spyIds.forEach(id => io.observe(document.getElementById(id)));
  }

  // ---- faint digital artefacts over the page: thin bars, pixel blocks, a rare tear; low resolution, a few times a second
  (function glitches() {
    if (calmNow() || !document.querySelector('.hero') || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const cv = document.createElement('canvas'), sc = document.createElement('div');
    cv.className = 'glitch-bg'; sc.className = 'glitch-scan'; cv.setAttribute('aria-hidden', 'true'); sc.setAttribute('aria-hidden', 'true');
    document.body.append(cv, sc);
    const g = cv.getContext('2d'), PX = 4, cols = ['255,58,40', '255,120,60', '255,235,225', '120,220,255'];
    let W = 0, H = 0, bits = [];
    const size = () => { W = cv.width = Math.ceil(innerWidth / PX); H = cv.height = Math.ceil(innerHeight / PX); };
    size(); addEventListener('resize', size);
    const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
    function spawn() {
      const c = pick(cols), y = Math.floor(R(0, H)), kind = Math.random();
      if (kind < .45) bits.push({t: 'bar', x: Math.floor(R(-10, W)), y, w: Math.floor(R(10, 110)), h: 1, c, a: R(.1, .26), ttl: Math.floor(R(1, 4))});
      else if (kind < .6) { const x = Math.floor(R(-20, W * .7)), w = Math.floor(R(40, 220)), n = Math.floor(R(3, 9));   // a slice: stacked lines, red and blue apart
        for (let i = 0; i < n; i++) { if (Math.random() < .3) continue; const dx = Math.floor(R(-8, 8));
          bits.push({t: 'bar', x: x + dx - 1, y: y + i, w, h: 1, c: '255,40,60', a: R(.06, .14), ttl: 2}, {t: 'bar', x: x + dx + 1, y: y + i, w, h: 1, c: '80,200,255', a: R(.05, .12), ttl: 2}); } }
      else if (kind < .9) { const x0 = R(0, W), n = Math.floor(R(4, 12));
        for (let i = 0; i < n; i++) bits.push({t: 'bar', x: Math.floor(x0 + R(-6, 6)), y: Math.floor(y + R(-4, 4)), w: Math.floor(R(1, 4)), h: Math.floor(R(1, 3)), c, a: R(.12, .3), ttl: Math.floor(R(1, 3))}); }
      else bits.push({t: 'tear', y, h: 1, c, a: R(.04, .08), ttl: 2});
    }
    function frame() {
      setTimeout(frame, 90);
      if (document.hidden) return;
      if (Math.random() < .16) spawn();
      if (Math.random() < .006) for (let i = 0; i < 5; i++) spawn();
      g.clearRect(0, 0, W, H);
      bits = bits.filter(b => b.ttl-- > 0);
      for (const b of bits) { g.fillStyle = `rgba(${b.c},${b.a})`;
        if (b.t === 'tear') g.fillRect(0, b.y, W, b.h); else g.fillRect(b.x, b.y, b.w, b.h); }
    }
    frame();
  })();

  // ---- a very soft orange light that follows the mouse over the page (mouse only; never replaces the pointer)
  if (!calmNow() && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const glow = document.createElement('div'); glow.className = 'mouse-glow'; glow.setAttribute('aria-hidden', 'true'); document.body.appendChild(glow);
    let mx = 0, my = 0, queued = false;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; glow.classList.add('on');
      if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; glow.style.setProperty('--mx', mx + 'px'); glow.style.setProperty('--my', my + 'px'); }); } }, {passive: true});
    document.documentElement.addEventListener('pointerleave', () => glow.classList.remove('on'));
  }

  // ---- videos: play muted while on screen, stop when not (none on reduced motion or data saving)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  const vids = $$('video[data-auto]');
  // stills of the videos lower down: fetched when they come near
  const lazyPosters = $$('video[data-poster]');
  if ('IntersectionObserver' in window) {
    const po = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.poster = e.target.dataset.poster; po.unobserve(e.target); } }), {rootMargin: '800px 0px'});
    lazyPosters.forEach(v => po.observe(v));
  } else lazyPosters.forEach(v => { v.poster = v.dataset.poster; });
  // the home video starts once the page has loaded (phones get a light portrait cut)
  const heroV = $('video[data-hero]');
  if (heroV) {
    const phone = matchMedia('(max-width: 760px)').matches;
    if (phone && heroV.dataset.posterM) heroV.poster = heroV.dataset.posterM;
    const go = () => { if (calmNow()) return; const u = phone ? heroV.dataset.srcM : heroV.dataset.src; heroV.src = u; heroV.play().catch(() => {}); rescue(heroV, u, () => heroV.play().catch(() => {}));
      if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? heroV.play().catch(() => {}) : heroV.pause())).observe(heroV); };
    if (document.readyState === 'complete') setTimeout(go, 300); else addEventListener('load', () => setTimeout(go, 300), {once: true});
  }
  if (!calm && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), {threshold: 0.35});
    vids.forEach(v => io.observe(v));
  } else vids.forEach(v => { v.controls = !v.classList.contains('hero-bg'); });
  // sound: one video at a time
  $$('.snd').forEach(b => b.addEventListener('click', () => {
    const v = b.closest('.vid').querySelector('video'), on = v.muted;
    $$('.snd.unmuted').forEach(o => { if (o !== b) { o.classList.remove('unmuted'); o.closest('.vid').querySelector('video').muted = true; o.setAttribute('aria-label', pick(o.dataset.off)); } });
    v.muted = !on; b.classList.toggle('unmuted', on); b.setAttribute('aria-label', pick(on ? b.dataset.on : b.dataset.off));
    if (on) { stopPreview(); v.play().catch(() => {}); }
  }));

  // ---- dates: a show whose day is gone leaves the list, even between two updates of the site
  const today = new Date().toISOString().slice(0, 10);
  $$('.show time[datetime]').forEach(t => { if (t.getAttribute('datetime') < today) t.closest('.show').remove(); });

  // ---- 30-second previews: one at a time, the ring (or bar) follows the time
  const audio = new Audio(); audio.preload = 'none'; let cur = null;
  const timeEl = $('[data-time]'), trackEl = $('.track');
  function stopPreview() { audio.pause(); if (cur) { cur.classList.remove('playing'); cur.style.removeProperty('--p'); } trackEl?.style.removeProperty('--p'); cur = null; }
  audio.addEventListener('timeupdate', () => {
    const p = audio.duration ? audio.currentTime / audio.duration : 0;
    cur?.style.setProperty('--p', p); trackEl?.style.setProperty('--p', p);
    if (timeEl && audio.duration) { const s = Math.max(0, Math.ceil(audio.duration - audio.currentTime)); timeEl.textContent = `0:${String(s).padStart(2, '0')}`; }
  });
  audio.addEventListener('ended', stopPreview);
  audio.addEventListener('error', () => { if (cur) { cur.hidden = true; } stopPreview(); });
  function playPreview(b, url) {
    if (cur === b) return stopPreview();
    stopPreview(); cur = b; audio.src = url; b.classList.add('playing');
    $$('.snd.unmuted').forEach(o => o.click());
    const ev = $('.ep-video'); if (ev && !ev.muted) { ev.muted = true; $('[data-ep-sound]')?.classList.remove('unmuted'); }
    audio.play().catch(() => stopPreview());
  }
  $$('button[data-preview]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); playPreview(b, b.dataset.preview); }));

  // ---- tabs (music): arrows move between them
  const tabs = $$('[role=tab]');
  const show = t => { tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; }); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; show(n); n.focus(); } });
  });

  // ---- photo strip arrows
  const strip = $('[data-strip-list]');
  $$('[data-strip]').forEach(b => b.addEventListener('click', () => strip?.scrollBy({left: +b.dataset.strip * strip.clientWidth * 0.8, behavior: 'smooth'})));

  // ---- copy the e-mail address; share a page
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
    }
  }
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => { if (await copy(b.dataset.copy)) toast(pick(b.dataset.done)); else { const m = $('[data-mail]'); if (m) getSelection().selectAllChildren(m); } }));
  $$('[data-share]').forEach(b => b.addEventListener('click', async () => {
    const url = location.href.split('#')[0], title = document.title;
    if (navigator.share) { try { await navigator.share({title, url}); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    if (await copy(url)) toast(pick(b.dataset.done));
  }));

  // ---- the legal notice
  $$('[data-dialog]').forEach(b => b.addEventListener('click', () => { const d = document.getElementById(b.dataset.dialog); d?.showModal ? d.showModal() : d?.setAttribute('open', ''); }));

  // ---- song pages: "back" returns to the page the visitor came from on this site
  $$('[data-back]').forEach(a => a.addEventListener('click', e => {
    try { if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); } } catch {}
  }));

  // ---- home photo: drifts gently with the pointer (not on touch screens, not with reduced motion)
  const hero = $('[data-parallax]');
  if (hero && !calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let raf = 0;
    hero.addEventListener('pointermove', e => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0;
      const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      hero.style.setProperty('--px', `${(-x * 22).toFixed(1)}px`); hero.style.setProperty('--py', `${(-y * 14).toFixed(1)}px`);
      hero.style.setProperty('--qx', `${(x * 8).toFixed(1)}px`); hero.style.setProperty('--qy', `${(y * 5).toFixed(1)}px`); }); });
    hero.addEventListener('pointerleave', () => ['--px', '--py', '--qx', '--qy'].forEach(k => hero.style.setProperty(k, '0px')));
  }

  // ---- live numbers: they count up once, when they come into view
  const counters = $('[data-count]');
  if (counters && !calm && 'IntersectionObserver' in window) {
    const fmt = (n, l) => { const f = (v, s) => (Math.round(v * 10) / 10).toLocaleString(l === 'fr' ? 'fr-FR' : 'en-US') + (l === 'fr' ? ' ' : '') + s;
      return n >= 1e6 ? f(n / 1e6, 'M') : n >= 1e3 ? f(n / 1e3, 'K') : String(Math.round(n)); };
    const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect();
      $$('dd[data-n]', counters).forEach(dd => { const end = +dd.dataset.n, spans = $$('span[lang]', dd), t0 = performance.now(), pre = dd.textContent.trim().startsWith('+') ? '+' : '';
        const step = t => { const k = Math.min(1, (t - t0) / 1400), v = end * (1 - Math.pow(1 - k, 3));
          if (spans.length) spans.forEach(s => s.textContent = fmt(v, s.lang)); else dd.textContent = pre + fmt(v, lang());
          if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step); }); }, {threshold: .4});
    io.observe(counters);
  }

  // ---- ASCENT: the helmet to step into, the episodes, the episode window
  const vaultEl = $('[data-vault]');
  if (vaultEl) {
    const view = $('[data-player]', vaultEl), video = $('.ep-video', view), still = $('.ep-still', view), sndBtn = $('[data-ep-sound]', view);
    const canvas = $('.vault-c', vaultEl), exitBtn = $('[data-exit]', vaultEl), eps = $$('.ep');
    let current = null, engine = null, inView = false;
    const scr = $('.screen', view);
    // a small spinner while the episode loads
    ['playing', 'canplay'].forEach(ev => video.addEventListener(ev, () => scr.classList.remove('loading')));
    video.addEventListener('waiting', () => scr.classList.add('loading'));
    video.addEventListener('error', () => scr.classList.remove('loading'));
    const setText = () => {
      if (!current) return;
      $('[data-ep-label]', view).textContent = pick(current.dataset.label);
      $('[data-ep-title]', view).textContent = pick(current.dataset.title);
      $('[data-ep-date]', view).textContent = pick(current.dataset.date);
      $('[data-ep-syn]', view).textContent = pick(current.dataset.syn);
    };
    const setSound = on => { video.muted = !on; sndBtn.classList.toggle('unmuted', on); sndBtn.setAttribute('aria-label', pick(on ? sndBtn.dataset.on : sndBtn.dataset.off));
      if (on) { stopPreview(); $$('.snd.unmuted').forEach(o => o.click()); } };
    function open(btn) {
      eps.forEach(b => b.classList.toggle('on', b === btn)); current = btn; setText();
      const sp = $('[data-ep-spotify]', view), pg = $('[data-ep-page]', view);
      sp.hidden = !btn.dataset.spotify; if (btn.dataset.spotify) sp.href = btn.dataset.spotify;
      pg.hidden = !btn.dataset.page; if (btn.dataset.page) pg.href = btn.dataset.page;
      view.hidden = false; engine?.stop();
      if (btn.dataset.video) {
        still.hidden = true; video.hidden = false; video.poster = btn.dataset.poster;
        // phones: the lighter cut of the episode
        const url = (matchMedia('(max-width: 760px)').matches && btn.dataset.videoM) || btn.dataset.video;
        video.src = url; scr.classList.add('loading');
        // sound when the browser allows it, else muted (the sound button turns it on)
        const start = () => { setSound(true); video.play().catch(() => { setSound(false); video.play().catch(() => {}); }); };
        start(); rescue(video, url, start);
      } else {
        video.pause(); video.hidden = true; still.src = btn.dataset.poster; still.hidden = false;
        if (btn.dataset.epPreview) playPreview(btn, btn.dataset.epPreview);
      }
      if (innerWidth < 760) vaultEl.scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'start'});
    }
    // while it plays, the title fades a little after 2 s, the buttons and summary after 1.5 s; a move brings them back
    let tUi = 0, tTitle = 0;
    const wake = () => { scr.classList.remove('idle-ui', 'idle-title'); clearTimeout(tUi); clearTimeout(tTitle);
      if (!video.paused && !video.hidden) { tUi = setTimeout(() => scr.classList.add('idle-ui'), 1500); tTitle = setTimeout(() => scr.classList.add('idle-title'), 2000); } };
    video.addEventListener('playing', wake); video.addEventListener('pause', wake);
    ['pointermove', 'pointerdown', 'focusin'].forEach(ev => scr.addEventListener(ev, wake));
    // the episode over: back to the mosaic
    video.addEventListener('ended', () => close());
    function close() { scr.classList.remove('idle-ui', 'idle-title'); clearTimeout(tUi); clearTimeout(tTitle); video.pause(); delete video.dataset.want; video.removeAttribute('src'); video.load(); scr.classList.remove('loading'); stopPreview(); view.hidden = true; eps.forEach(b => b.classList.remove('on')); if (inView) engine?.start(); }
    eps.forEach(b => b.addEventListener('click', () => open(b)));
    $('[data-ep-close]', view).addEventListener('click', close);
    addEventListener('keydown', e => { if (e.key === 'Escape' && !view.hidden) close(); });
    sndBtn.addEventListener('click', () => { setSound(video.muted); if (video.paused) video.play().catch(() => {}); });
    $$('[data-lang-toggle]').forEach(b => b.addEventListener('click', setText));
    const states = {
      diving() { vaultEl.classList.add('dive'); setTimeout(() => vaultEl.classList.remove('dive'), 1700); $('[data-hint-out]', vaultEl).hidden = true; },
      inside() { vaultEl.classList.add('inside'); exitBtn.hidden = false; const h = $('[data-hint-in]', vaultEl); h.hidden = false; h.classList.remove('gone'); moved = 0; const pg = $('[data-play-game]', vaultEl); if (pg) pg.hidden = false; },
      outside() { vaultEl.classList.remove('inside'); exitBtn.hidden = true; $('[data-hint-in]', vaultEl).hidden = true; $('[data-hint-out]', vaultEl).hidden = false; const pg = $('[data-play-game]', vaultEl); if (pg) pg.hidden = true; },
    };
    exitBtn.addEventListener('click', () => engine?.exit());
    // the hint goes away once the visitor has looked around a little
    let moved = 0, lastP = null;
    vaultEl.addEventListener('pointermove', e => { if (!vaultEl.classList.contains('inside')) return;
      if (lastP) moved += Math.hypot(e.clientX - lastP[0], e.clientY - lastP[1]); lastP = [e.clientX, e.clientY];
      if (moved > 80) $('[data-hint-in]', vaultEl).classList.add('gone'); });
    // without 3D (old device, no WebGL): the helmet picture opens the latest episode
    $('.helmet-still', vaultEl).addEventListener('click', () => { if (!engine) open(eps.filter(b => b.dataset.video).pop()); });
    const io = new IntersectionObserver(es => es.forEach(e => { inView = e.isIntersecting; if (inView && view.hidden) engine?.start(); else engine?.stop(); if (!inView && !view.hidden) video.pause(); }), {threshold: .2});
    io.observe(vaultEl);
    const near = new IntersectionObserver(async es => {
      if (!es.some(e => e.isIntersecting)) return; near.disconnect();
      try {
        const inline = $('#a3d-src');
        if (inline && !window.__ASCENT3D) { const sc = document.createElement('script'); sc.textContent = inline.textContent; document.head.appendChild(sc); inline.remove(); }
        const lib = window.__ASCENT3D || await import(new URL(vaultEl.dataset.lib, document.baseURI).href), abs = u => new URL(u, document.baseURI).href;
        engine = await lib.mountAscent(canvas, {model: abs(vaultEl.dataset.model), small: innerWidth < 760, touch: matchMedia('(hover: none)').matches,
          loops: JSON.parse(vaultEl.dataset.loops).map(l => ({...l, src: abs(l.src)})),
          onState: s => states[s]?.(), onPick: i => { const b = eps.find(x => +x.dataset.ep === i); if (b) open(b); }});
        vaultEl.classList.add('ready'); if (inView && view.hidden) engine.start();
      } catch (err) { console.warn('ascent 3d', err); vaultEl.classList.add('flat'); }
    }, {rootMargin: '500px'});
    near.observe(vaultEl);
  }

  // ---- the booking form: sent to the server, which forwards it by e-mail (the address is never in the page)
  const form = $('[data-contact]');
  if (form) {
    const msg = $('.form-msg', form), btn = $('button[type=submit]', form);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form)); msg.className = 'form-msg';
      const need = ['name', 'email', 'message'].filter(k => !String(f[k] || '').trim() || (k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f[k])));
      $$('input,textarea', form).forEach(i => i.removeAttribute('aria-invalid')); need.forEach(k => form.elements[k].setAttribute('aria-invalid', 'true'));
      if (need.length) { msg.textContent = pick(msg.dataset.missing); form.elements[need[0]].focus(); return; }
      btn.disabled = true; btn.textContent = pick(btn.dataset.busy);
      try {
        const r = await fetch(form.dataset.url, {method: 'POST', headers: {'content-type': 'application/json', apikey: form.dataset.key, authorization: 'Bearer ' + form.dataset.key},
          body: JSON.stringify({name: f.name, email: f.email, org: f.org || '', date: f.date || '', city: f.city || '', message: f.message, rider: !!f.rider, kit: !!f.kit, website: f.website || '', lang: lang()})});
        if (!r.ok) throw new Error(r.status);
        form.reset(); msg.textContent = pick(msg.dataset.ok); msg.classList.add('ok');
      } catch { msg.textContent = pick(msg.dataset.fail); }
      btn.disabled = false; btn.textContent = pick(btn.dataset.label);
    });
  }
})();
