// "People" in /admin: everyone who has given us a name and email, from every source, with a full timeline.
// Sources: study plan, Playbook, book sample, score check (leads), accounts, book orders, contact messages,
// score checks and practice tests, free-call requests, bootcamp registrations, questions to the tutor,
// and the visitor's linked activity (page views, clicks, scroll depth, key actions).
const db = require('./db');
const QUALIFY = require('./qualify');

const LEAD = { plan: 'Study plan', guide: 'Playbook', sample: 'Book sample', quiz: 'Score check' };
const low = (s) => String(s || '').trim().toLowerCase();

async function load() {
  const names = ['leads', 'users', 'orders', 'messages', 'quiz_attempts', 'test_attempts', 'bookings', 'enrollments', 'questions'];
  const rows = await Promise.all(names.map(n => db.all(n)));
  const d = Object.fromEntries(names.map((n, i) => [n, rows[i]]));
  d.userById = Object.fromEntries(d.users.map(u => [u.id, u]));
  return d;
}

// One row per email: name, tags (where they came from / what they did), first and last seen, number of records.
async function directory() {
  const d = await load();
  const P = new Map();
  const add = (email, name, tag, at) => {
    email = low(email); if (!email) return;
    let p = P.get(email);
    if (!p) { p = { email, name: '', phone: '', tags: new Set(), first: at, last: at, records: 0, views: 0, userId: null }; P.set(email, p); }
    if (name && !p.name) p.name = name;
    if (tag) p.tags.add(tag);
    if (at && (!p.first || at < p.first)) p.first = at;
    if (at && (!p.last || at > p.last)) p.last = at;
    p.records++;
    return p;
  };
  const viaUser = (rec, tag) => { const u = d.userById[rec.userId]; if (u) add(u.email, u.name, tag, rec.createdAt); };
  for (const l of d.leads) add(l.email, l.name, LEAD[l.type || 'plan'] || l.type, l.createdAt);
  for (const u of d.users) {
    if (u.role === 'admin') continue;
    const p = add(u.email, u.name, u.emailVerified === false ? 'Account (unconfirmed)' : 'Account', u.createdAt);
    if (p) { p.phone = p.phone || u.phone || ''; p.userId = u.id; }
  }
  for (const o of d.orders) add(o.email, o.name, o.status === 'paid' ? 'Book buyer' : 'Book (revoked)', o.createdAt);
  for (const m of d.messages) add(m.email, m.name, 'Contact', m.createdAt);
  for (const q of d.quiz_attempts) q.email ? add(q.email, q.name, 'Score check', q.createdAt) : viaUser(q, 'Score check');
  for (const t of d.test_attempts) viaUser(t, 'Practice test');
  for (const b of d.bookings) viaUser(b, 'Free call');
  for (const e of d.enrollments) viaUser(e, 'Bootcamp');
  for (const q of d.questions) viaUser(q, 'Question');
  // linked browsing activity: page views and last activity
  const acts = await db.recent('activity', new Date(Date.now() - 366 * 864e5).toISOString(), 50000);
  for (const a of acts) {
    const p = a.email && P.get(low(a.email));
    if (!p) continue;
    if (a.type === 'view') p.views++;
    if (a.createdAt > p.last) p.last = a.createdAt;
  }
  return [...P.values()].map(p => ({ ...p, tags: [...p.tags] })).sort((a, b) => String(b.last).localeCompare(String(a.last)));
}

// Everything we know about one email, newest first.
async function timeline(email) {
  email = low(email);
  const d = await load();
  const user = d.users.find(u => low(u.email) === email && u.role !== 'admin');
  const mine = (r) => low(r.email) === email || (user && r.userId === user.id);
  const items = [];
  const push = (t, kind, title, detail, link) => items.push({ t, kind, title, detail: detail || '', link: link || '' });
  for (const l of d.leads.filter(mine)) {
    const a = l.answers || {};
    const det = (!l.type || l.type === 'plan')
      ? QUALIFY.QUESTIONS.map(q => `${q.q.replace('?', '')}: ${QUALIFY.label(q.id, a[q.id]) || '—'}`).join(' · ')
      : (l.quizScore ? `Score check result: ${l.quizScore} correct (Q${l.quizBand})` : '');
    push(l.createdAt, 'form', `Gave name and email: ${LEAD[l.type || 'plan'] || l.type}`, `${det}${l.consent ? ' · Agreed to tips emails' : ''} · Lead status: ${l.status || 'new'}`, (!l.type || l.type === 'plan') ? `/plan/${l.id}` : '');
  }
  if (user) {
    push(user.createdAt, 'account', 'Created an account', `Phone: ${user.phone || '—'} · Test date: ${user.testDate || '—'} · Target: ${user.targetScore || '—'}`);
    if (user.verifiedAt) push(user.verifiedAt, 'account', 'Confirmed email');
  }
  for (const o of d.orders.filter(mine)) push(o.createdAt, 'purchase', `Bought GMAT Quant Mastery ($${((o.amount || 0) / 100).toFixed(2)})`, `Order ${o.id} · ${o.status} · downloaded ${o.downloads || 0} times${o.lastDownloadAt ? ' (last ' + o.lastDownloadAt.slice(0, 10) + ')' : ''}`);
  for (const m of d.messages.filter(mine)) push(m.createdAt, 'message', `Contact form: ${m.topic || 'Message'}`, m.message);
  for (const q of d.quiz_attempts.filter(mine)) push(q.createdAt, 'test', `Score check: ${q.correct}/${q.total} correct`, q.band ? `Practice range Q${q.band.low}–${q.band.high} · ${Math.round((q.seconds || 0) / 60)} min` : '', `/quiz/result/${q.id}`);
  for (const t of d.test_attempts.filter(mine)) push(t.completedAt || t.createdAt, 'test', t.status === 'completed' ? `Practice test: ${t.correct}/${t.total} correct` : 'Started the practice test', t.status === 'completed' ? `${Math.round((t.seconds || 0) / 60)} min${t.overTime ? ' (over time)' : ''}` : '', t.status === 'completed' ? `/practice-test/${t.id}/results` : '');
  for (const b of d.bookings.filter(mine)) push(b.createdAt, 'call', `Requested a free 1-on-1 call (${b.status})`, `Preferred: ${String(b.preferred1 || '').replace('T', ' ')}${b.preferred2 ? ' / ' + String(b.preferred2).replace('T', ' ') : ''} (${b.timezone || ''})${b.notes ? ' · Notes: ' + b.notes : ''}${b.scheduledFor ? ' · Scheduled: ' + b.scheduledFor : ''}`);
  for (const e of d.enrollments.filter(mine)) push(e.createdAt, 'bootcamp', `Registered for the bootcamp (${e.status})`, e.cohort || '');
  for (const q of d.questions.filter(mine)) push(q.createdAt, 'message', `Asked the tutor${q.topic ? ': ' + q.topic : ''}`, q.body + (q.reply ? ' · Reply: ' + q.reply : ''));
  const acts = await db.where('activity', 'email', email);
  // these key actions already appear above as full records (with answers, amounts, messages), so skip the duplicates
  const covered = new Set(['plan', 'playbook', 'sample', 'gate', 'signup', 'contact', 'purchase', 'freecall', 'bootcamp', 'verified']);
  for (const a of acts) {
    if (covered.has(a.type)) continue;
    const where = [a.city, a.region, a.country].filter(Boolean).join(', ');
    if (a.type === 'view') push(a.createdAt, 'view', `Viewed ${a.path}`, [a.title, where].filter(Boolean).join(' · '));
    else if (a.type === 'scroll') push(a.createdAt, 'scroll', `Scrolled ${a.depth}% of ${a.path}`, where);
    else if (a.type === 'click') push(a.createdAt, 'click', `Clicked "${a.detail || ''}" on ${a.path}`, where);
    else push(a.createdAt, 'action', a.detail || a.type, [a.path, where].filter(Boolean).join(' · '));
  }
  items.sort((x, y) => String(y.t).localeCompare(String(x.t)));
  const dir = (await directory()).find(p => p.email === email) || null;
  return { email, person: dir, user, items };
}

const csvCell = (v) => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
async function csv() {
  const rows = await directory();
  const head = ['Name', 'Email', 'Phone', 'Sources', 'First seen', 'Last seen', 'Page views', 'Records'];
  return [head, ...rows.map(p => [p.name, p.email, p.phone, p.tags.join('; '), p.first, p.last, p.views, p.records])].map(r => r.map(csvCell).join(',')).join('\n');
}

module.exports = { directory, timeline, csv };
