// Live numbers for pokeyz.fr: read Pokeyz's public Spotify page and keep stats.json up to date.
// Run by .github/workflows/stats.yml every 30 minutes; the result lives on the « data » branch
// and the site reads it (raw.githubusercontent.com), so the site itself is never rebuilt for it.
//   monthly listeners: Spotify's own figure;
//   streams, followers: the Songstats totals of 28 Nov 2026 (all platforms), moved by what
//   Spotify has gained since (streams scaled from the top tracks to the whole catalogue);
//   Shazams: the Songstats total (no public source to follow it).
// Usage: node stats.mjs <previous stats.json or ""> <output stats.json>
import fs from 'node:fs';

const ARTIST = '2orq9ChRxP41i7nkFpSxUS';
const BASE = {at: '2026-11-28T12:00:00Z', streams: 41645712, followers: 32249, shazams: 184215};
const [prevPath, outPath] = process.argv.slice(2);
let prev = null;
try { const t = prevPath && fs.existsSync(prevPath) ? fs.readFileSync(prevPath, 'utf8').trim() : ''; if (t) prev = JSON.parse(t); } catch { prev = null; }

const res = await fetch(`https://open.spotify.com/artist/${ARTIST}`, {headers: {'user-agent': 'Mozilla/5.0', 'accept-language': 'en'}});
if (!res.ok) throw new Error('Spotify ' + res.status);
const html = await res.text();
const m = html.match(/<script id="initialState" type="text\/plain">([^<]+)<\/script>/);
if (!m) throw new Error('Spotify page without initialState');
const txt = Buffer.from(m[1], 'base64').toString('utf8');
const num = k => { const r = txt.match(new RegExp(`"${k}":\\s*"?(\\d+)`)); return r ? +r[1] : null; };
const listeners = num('monthlyListeners'), spFollowers = num('followers');
// top tracks: every object of the page data that carries a playcount and a track uri
const tracks = {};
(function walk(o) {
  if (!o || typeof o !== 'object') return;
  if (o.playcount && typeof o.uri === 'string' && o.uri.startsWith('spotify:track:')) { const id = o.uri.slice(14); if (!(id in tracks)) tracks[id] = +o.playcount; }
  for (const v of Object.values(o)) walk(v);
})(JSON.parse(txt));
if (!listeners || !spFollowers || !Object.keys(tracks).length) throw new Error('Spotify figures missing');

const now = new Date().toISOString();
const st = prev?.state ?? {anchorFollowers: spFollowers, tracks: {}, factor: 0, history: []};
for (const [id, n] of Object.entries(tracks)) {
  if (!st.tracks[id]) st.tracks[id] = {a: n, l: n};
  else st.tracks[id].l = Math.max(st.tracks[id].l, n);
}
// Spotify's top tracks stand for this share of all streams (fixed the first time).
if (!st.factor) st.factor = BASE.streams / Object.values(tracks).reduce((s, n) => s + n, 0);
const gained = Object.values(st.tracks).reduce((s, t) => s + (t.l - t.a), 0);
const streams = Math.round(BASE.streams + gained * st.factor);
const followers = BASE.followers + (spFollowers - st.anchorFollowers);

// streams per second, from the changes seen over the last three days
const h = st.history.filter(([t]) => Date.parse(now) - Date.parse(t) < 72 * 3600e3);
if (!h.length || h[h.length - 1][1] !== streams) h.push([now, streams]);
st.history = h;
let rate = 0;
if (h.length > 1) { const [t0, v0] = h[0], [t1, v1] = h[h.length - 1], dt = (Date.parse(t1) - Date.parse(t0)) / 1e3; if (dt > 6 * 3600 && v1 > v0) rate = (v1 - v0) / dt; }
if (!rate) rate = listeners * 0.12 * 1.43 / 86400;   // until there is history: a typical day for this audience
const since = h[h.length - 1][0];

const out = {updated: now, since, streams, rate: +rate.toFixed(4), listeners, followers, shazams: BASE.shazams, state: st};
fs.writeFileSync(outPath, JSON.stringify(out));
console.log(JSON.stringify({...out, state: undefined}));
