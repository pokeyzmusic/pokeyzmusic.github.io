/* Mesure d'audience du site, sans cookie et sans service tiers : chaque page vue et chaque clic sur un
   lien ou un bouton sont envoyés à la base du site (Supabase), lisibles seulement sur la page admin.
   Aucune adresse IP n'est enregistrée. La visite = un onglet (sessionStorage), le visiteur = ce navigateur. */
(function () {
  var API = 'https://disryvqewllzpuqvxers.supabase.co/rest/v1/rpc/track_site';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpc3J5dnFld2xsenB1cXZ4ZXJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MDE4MzksImV4cCI6MjExMTM3NzgzOX0.dWBlBWMyy7kkXv8tj-LJAMx0aDTn5OZp2U3EaDxPEZY';
  try {
    if (navigator.webdriver || localStorage.getItem('pk-notrack') === '1') return;
  } catch (e) {}
  var rnd = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  var keep = function (store, k) { try { var v = store.getItem(k); if (!v) { v = rnd(); store.setItem(k, v); } return v; } catch (e) { return null; } };
  var sid = keep(window.sessionStorage, 'pk-sid'), vid = keep(window.localStorage, 'pk-vid');
  var device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || innerWidth < 761 ? 'mobile' : 'ordi';
  var lang = (document.documentElement.lang || navigator.language || '').slice(0, 5);
  var q = new URLSearchParams(location.search);
  var src = q.get('utm_source') || q.get('ref') || q.get('src') || null;
  var ref = null;
  try { if (document.referrer) { var r = new URL(document.referrer); if (r.host !== location.host) ref = r.host.replace(/^www\./, ''); } } catch (e) {}
  var send = function (o) {
    o.p_path = location.pathname; o.p_sid = sid; o.p_vid = vid; o.p_device = device; o.p_lang = lang;
    try {
      fetch(API, { method: 'POST', keepalive: true, headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify(o) }).catch(function () {});
    } catch (e) {}
  };
  send({ p_kind: 'view', p_ref: ref, p_src: src });

  var clean = function (s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 100); };
  var label = function (el) {
    if (el.dataset.track) return clean(el.dataset.track);
    var a = el.getAttribute('aria-label');
    if (a) { if (a.charAt(0) === '{') { try { a = JSON.parse(a).fr || a; } catch (e) {} } return clean(a); }
    var fr = el.querySelector('[lang="fr"]');
    var t = clean(fr ? fr.textContent : el.textContent);
    if (!t) { var img = el.querySelector('img[alt]'); t = img ? clean(img.alt) : ''; }
    return t || clean(el.title) || '(sans texte)';
  };
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a[href],button,[role="button"]');
    if (!el) return;
    var href = el.getAttribute('href') || '';
    if (href && !/^(#|mailto:|tel:)/.test(href)) {
      try { var u = new URL(href, location.href); href = u.host === location.host ? u.pathname + u.hash : u.host.replace(/^www\./, '') + u.pathname; } catch (e) {}
    }
    var sec = el.closest('section[id],.hero,header,footer,nav');
    var where = sec ? (sec.id || (sec.classList.contains('hero') ? 'hero' : sec.tagName.toLowerCase())) : '';
    var t = label(el);
    // the title of a track or a video next to a play button, when there is one
    var card = el.closest('[data-title],li,article,.card,.pcard,.track');
    if (card && card !== el) { var h = card.getAttribute('data-title') || (card.querySelector('h3,h4,strong,.t,.title') || {}).textContent; if (h && clean(h) !== t) t = clean(t + ' · ' + clean(h)).slice(0, 120); }
    send({ p_kind: 'click', p_target: t, p_href: href.slice(0, 300), p_section: where });
  }, { capture: true, passive: true });
})();
