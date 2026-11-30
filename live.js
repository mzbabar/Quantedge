// Live activity for /admin: who is on the site right now, pages viewed, scroll depth, clicks and key actions.
// - Page views, scroll depth (25/50/75/100%) and button clicks come from /track.js via a small beacon to POST /t.
// - Key actions (study plan, Playbook, sign-up, free-call request, bootcamp, contact) are logged by the server.
// - Location is the approximate city from Vercel's request headers. No IP address is stored.
// - Once a visitor gives their name and email (any form, sign-up, log-in or purchase), their past and future events
//   are linked to that email so /admin can show a full timeline per person.
// - Retention: events linked to a person are kept ACTIVITY_KEEP_DAYS (default 180); anonymous events 7 days.
const crypto = require('crypto');
const db = require('./db');

const KEEP_KNOWN_MS = Math.max(1, parseInt(process.env.ACTIVITY_KEEP_DAYS || '180', 10)) * 864e5;
const KEEP_ANON_MS = 7 * 864e5;
const ACTIVE_MS = 5 * 60 * 1000;
const TYPES = new Set(['view', 'scroll', 'click']);
const BOT_RE = /bot|crawl|spider|slurp|preview|monitor|lighthouse|headless|curl|wget|python|axios|node-fetch|go-http|scrapy|facebookexternalhit|embedly|whatsapp|vercel/i;
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const dec = (s) => { try { return decodeURIComponent(s || ''); } catch { return s || ''; } };

function where(req) {
  return {
    city: clean(dec(req.get('x-vercel-ip-city')), 60),
    region: clean(req.get('x-vercel-ip-country-region'), 10),
    country: clean(req.get('x-vercel-ip-country'), 2).toUpperCase(),
  };
}
function sid(req) {
  if (!req.session.vid) req.session.vid = crypto.randomBytes(8).toString('hex');
  return req.session.vid;
}
const skip = (req) => !req.get('user-agent') || BOT_RE.test(req.get('user-agent')) || (req.user && req.user.role === 'admin');

// Who is this visitor? A logged-in user, or someone who gave their name and email in this browser.
function who(req) {
  if (req.user) return { email: req.user.email, name: req.user.name };
  return req.session && req.session.who && req.session.who.email ? req.session.who : null;
}
async function save(req, ev) {
  const w = who(req);
  await db.insert('activity', { id: db.id(), createdAt: db.now(), sid: sid(req), ...where(req), ...(w ? { email: w.email, name: w.name } : {}), ...ev });
}
// Call whenever a visitor gives a name + email: remembers them for this browser and links earlier anonymous events.
async function identify(req, name, email) {
  try {
    email = clean(email, 200).toLowerCase(); name = clean(name, 100);
    if (!email) return;
    const prev = req.session.who && req.session.who.email;
    req.session.who = { email, name: name || (req.session.who && req.session.who.name) || '' };
    if (prev !== email) await db.tag('activity', 'sid', sid(req), { email, name: req.session.who.name });
  } catch (e) { console.error('live identify:', e.message); }
}

// Server-side key actions, e.g. live.action(req, 'plan', '/plan', 'Study plan: goal 705–745').
async function action(req, type, path, detail) {
  try { if (!skip(req)) await save(req, { type, path: clean(path, 200), detail: clean(detail, 120) }); }
  catch (e) { console.error('live action:', e.message); }
}

// Beacon endpoint used by /track.js.
async function beacon(req, res) {
  try {
    const b = req.body || {};
    const type = String(b.type || '');
    const path = clean(b.path, 200);
    if (skip(req) || !TYPES.has(type) || !path.startsWith('/') || path.startsWith('/admin')) return res.status(204).end();
    const ev = { type, path };
    if (type === 'view') ev.title = clean(b.title, 150);
    if (type === 'scroll') { const d = parseInt(b.depth, 10); if (![25, 50, 75, 100].includes(d)) return res.status(204).end(); ev.depth = d; }
    if (type === 'click') ev.detail = clean(b.label, 60);
    await save(req, ev);
  } catch (e) { console.error('live beacon:', e.message); }
  res.status(204).end();
}

let lastPrune = 0;
async function feed() {
  const now = Date.now();
  if (now - lastPrune > 10 * 60 * 1000) {
    lastPrune = now;
    db.prune('activity', new Date(now - KEEP_ANON_MS).toISOString(), 'email').catch(e => console.error('live prune:', e.message));
    db.prune('activity', new Date(now - KEEP_KNOWN_MS).toISOString()).catch(e => console.error('live prune:', e.message));
  }
  const events = await db.recent('activity', new Date(now - 60 * 60 * 1000).toISOString(), 400); // last hour, newest first
  const visitors = new Map();
  for (const e of events) {
    let v = visitors.get(e.sid);
    if (!v) { v = { sid: e.sid.slice(0, 6), city: e.city, region: e.region, country: e.country, page: e.path, title: e.title || '', last: e.createdAt, first: e.createdAt, views: 0, email: '', name: '' }; visitors.set(e.sid, v); }
    if (e.email && !v.email) { v.email = e.email; v.name = e.name || ''; }
    if (e.type === 'view') { v.views++; if (!v.title && v.page === e.path) v.title = e.title || ''; }
    v.first = e.createdAt; // events are newest first, so the last one seen is the earliest
  }
  const active = [...visitors.values()].filter(v => now - Date.parse(v.last) < ACTIVE_MS);
  const lastHour = visitors.size;
  const strip = (e) => ({ t: e.createdAt, type: e.type, path: e.path, title: e.title, depth: e.depth, detail: e.detail, city: e.city, region: e.region, country: e.country, sid: e.sid.slice(0, 6), email: e.email || '', name: e.name || '' });
  return { now: new Date(now).toISOString(), activeCount: active.length, lastHour, active, events: events.slice(0, 80).map(strip) };
}

module.exports = { beacon, action, feed, identify, who };
