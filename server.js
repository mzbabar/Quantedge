require('./load-env');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cookieSession = require('cookie-session');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const db = require('./db');
const QUIZ = require('./quiz-data');
const TEST = require('./test-data');
const SEO = require('./seo');
const LEARN_ARTICLES = require('./learn').ARTICLES;
const MAIL = require('./mailer');
const LIVE = require('./live');
const BOT = require('./botcheck');
const VERIFY = require('./verify');
const BOOK = require('./book');
const PEOPLE = require('./people');
const SAMPLES = require('./samples-data');
const PROOF = require('./proof');
const QUALIFY = require('./qualify');
// Styles are inlined into every page so school/corporate web filters that break separate CSS requests can't unstyle the site.
// Minified once at startup (comments and extra whitespace removed) to keep every page small.
const INLINE_CSS = fs.readFileSync(path.join(__dirname, 'public', 'styles.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
  .replace(/\s*([{};,>])\s*/g, '$1').replace(/:\s+/g, ':').replace(/;}/g, '}').trim();
// Montserrat (the logo's typeface) is self-hosted under /public/fonts so web filters can't block a font CDN.

const IS_PROD = process.env.NODE_ENV === 'production' || !!process.env.VERCEL;
const ADMIN_EMAILS = (process.env.ADMIN_EMAIL || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
// Shows prices as "$349" whether BOOTCAMP_PRICE is set to "349", "349.00" or "$349".
function formatPrice(v) {
  const t = String(v).trim();
  if (/^\d+(\.\d+)?$/.test(t)) { const n = Number(t); return '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })); }
  return t;
}
const SITE = {
  name: 'MZB Academy', // the brand everywhere (an old SITE_NAME variable in Vercel no longer overrides it)
  bootcampPrice: formatPrice(process.env.BOOTCAMP_PRICE || '349'),
  paymentLink: process.env.PAYMENT_LINK || '', // e.g. a Stripe Payment Link
  contactEmail: process.env.CONTACT_EMAIL || 'support@mzbacademy.com',
};
if (IS_PROD && !process.env.SESSION_SECRET) console.error('WARNING: SESSION_SECRET is not set. Set it in Vercel → Settings → Environment Variables.');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);

// Security headers. The CSP allows YouTube (privacy-enhanced) embeds and https images for the testimonial section.
app.use(helmet({ contentSecurityPolicy: { directives: {
  'img-src': ["'self'", 'data:', 'https:'],
  'frame-src': ['https://www.youtube-nocookie.com', 'https://challenges.cloudflare.com'],
  'form-action': ["'self'", 'https://checkout.stripe.com'], // the book checkout redirects to Stripe
  'script-src': ["'self'", 'https://challenges.cloudflare.com'], // Cloudflare Turnstile (only loaded when its keys are set)
} } }));
app.use(express.urlencoded({ extended: false, limit: '50kb' }));
// Stripe webhook: needs the raw body for signature checks, and is called by Stripe (no session/CSRF).
app.post('/stripe/webhook', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
  try {
    const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
    if (!BOOK.verifyWebhook(raw, req.get('stripe-signature'))) return res.status(400).send('Invalid signature');
    const evt = JSON.parse(raw);
    if (evt.type === 'checkout.session.completed' || evt.type === 'checkout.session.async_payment_succeeded') {
      const { order, created } = await BOOK.fulfill(evt.data.object);
      if (order && created) await afterPurchase(req, order, false);
    }
    res.json({ received: true });
  } catch (e) { console.error('stripe webhook:', e.message); res.status(500).send('Webhook error'); }
});
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '7d' })); // local dev only; Vercel serves /public from its CDN
// Signed-cookie sessions: stateless, so they work across Vercel's serverless instances.
app.use(cookieSession({
  name: 'qe_session',
  keys: [process.env.SESSION_SECRET || 'dev-only-secret-change-me'],
  httpOnly: true, sameSite: 'lax', secure: IS_PROD, maxAge: 1000 * 60 * 60 * 24 * 7,
}));

// ---------- helpers ----------
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const clean = (s, max = 2000) => String(s || '').trim().slice(0, max);
const safeUrl = (s) => { const v = clean(s, 500); return /^https?:\/\//i.test(v) ? v : ''; };
// Where to send someone after they sign up or log in (allow-listed, never a free-form URL).
const NEXT = { free: '/dashboard#free-session', test: '/practice-test' };
const pickNext = (v) => (Object.prototype.hasOwnProperty.call(NEXT, v) ? v : '');
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const addDays = (ymd, n) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// Bot check for public forms; logs the block to the live feed. Returns true when the request was blocked.
async function blockBot(req, form) {
  const why = await BOT.check(req);
  if (!why) return false;
  console.warn(`bot check blocked ${form}: ${why}`);
  await LIVE.action(req, 'blocked', req.path, `Blocked ${form} submission (${why})`);
  return true;
}
const flash = (req, type, msg) => { req.session.flash = { type, msg }; };
const login = (req, user) => { req.session = { uid: user.id, csrf: crypto.randomBytes(24).toString('hex'), vid: req.session && req.session.vid, who: req.session && req.session.who }; }; // keeps the anonymous visit id so live activity follows one visitor

app.use(wrap(async (req, res, next) => {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  req.user = req.session.uid ? await db.get('users', req.session.uid) : null;
  res.locals.user = req.user;
  res.locals.site = SITE;
  res.locals.inlineCss = INLINE_CSS;
  res.locals.learnLinks = LEARN_ARTICLES;
  res.locals.flash = req.session.flash || null;
  req.session.flash = null;
  res.locals.csrf = req.session.csrf;
  res.locals.path = req.path;
  res.locals.verified = req.user ? VERIFY.isVerified(req.user) : true;
  res.locals.bookPrice = BOOK.priceLabel();
  res.locals.known = req.user ? { name: req.user.name, email: req.user.email } : (req.session.who || {});
  res.locals.testDateMin = addDays(dayKey(), 1);
  res.locals.testDateMax = addDays(dayKey(), 730);
  next();
}));
app.use(BOT.locals);
app.use(SEO.seoLocals(SITE));
SEO.routes(app, SITE);
app.use((req, res, next) => {
  if (req.method !== 'POST') return next();
  const sent = String((req.body && req.body._csrf) || '');
  const ok = sent.length === req.session.csrf.length && crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(req.session.csrf));
  if (!ok) return res.status(403).render('error', { title: 'Session expired', message: 'Your form expired. Please go back, refresh, and try again.' });
  next();
});

// ---------- private visit counter (shown only on /admin) ----------
// A "visit" starts when a browser arrives or returns after 30+ minutes away. Bots, the tutor's own
// browsing, the admin pages and non-page requests aren't counted. No personal data is stored: only totals.
const STATS_TZ = process.env.STATS_TZ || 'America/New_York';
const BOT_RE = /bot|crawl|spider|slurp|preview|monitor|lighthouse|headless|curl|wget|python|axios|node-fetch|go-http|scrapy|facebookexternalhit|embedly|whatsapp|vercel/i;
const TRACKED_PAGES = new Set(['/', '/book', '/coaching', '/tools', '/plan', '/guide', '/contact', '/quiz', '/practice-test', '/register', '/login', '/dashboard', '/free', '/privacy', '/terms']);
const dayKey = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: STATS_TZ }); // YYYY-MM-DD
// Weeks start on Monday; the key is that Monday's date.
const weekKey = (day) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
app.use(async (req, res, next) => {
  try {
    const ua = req.get('user-agent') || '';
    const isPage = req.method === 'GET' && !/\.[a-z0-9]{2,5}$/i.test(req.path) && !req.path.startsWith('/admin');
    if (!isPage || !ua || BOT_RE.test(ua) || (req.user && req.user.role === 'admin')) return next();
    const nowMs = Date.now();
    const newVisitor = !req.session.vid;
    const newVisit = newVisitor || !req.session.seen || nowMs - req.session.seen > 30 * 60 * 1000;
    if (newVisitor) req.session.vid = crypto.randomBytes(8).toString('hex');
    req.session.seen = nowMs;
    const counts = { views: 1 };
    if (newVisit) counts.visits = 1;
    if (newVisitor) counts.visitors = 1;
    const day = dayKey(), week = weekKey(day), month = day.slice(0, 7);
    // Unique visitors per day / week / month: each browser is counted once per period.
    const dayC = { ...counts }, weekC = { views: 1 }, monthC = { views: 1 };
    if (req.session.vd !== day) { dayC.uniques = 1; req.session.vd = day; }
    if (req.session.vw !== week) { weekC.uniques = 1; req.session.vw = week; }
    if (req.session.vm !== month) { monthC.uniques = 1; req.session.vm = month; }
    const page = TRACKED_PAGES.has(req.path) ? req.path : (req.path.startsWith('/quiz/') ? '/quiz (results)' : req.path.startsWith('/practice-test/') ? '/practice-test (taking/results)' : 'other');
    await Promise.all([
      db.incr('stats', 'stats:total', counts, { since: day }),
      db.incr('stats', `stats:day:${day}`, dayC, { day }),
      db.incr('stats', `stats:week:${week}`, weekC, { week }),
      db.incr('stats', `stats:month:${month}`, monthC, { month }),
      db.incr('stats', 'stats:pages', { [page]: 1 }),
    ]);
  } catch (e) { console.error('visit counter:', e.message); } // never let counting break the site
  next();
});

// Live activity beacon from /track.js (page views, scroll depth, clicks). CSRF token is sent with it.
const trackLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: false, legacyHeaders: false });
app.post('/t', trackLimiter, wrap(LIVE.beacon));

const requireAuth = (req, res, next) => {
  if (!req.user) { flash(req, 'info', 'Please log in to continue.'); return res.redirect('/login'); }
  next();
};
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') return res.status(403).render('error', { title: 'Not allowed', message: 'This page is for the tutor only.' });
  next();
};
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  handler: (req, res) => res.status(429).render('error', { title: 'Too many attempts', message: 'Please wait 15 minutes and try again.' }) });

// ---------- public ----------
app.get('/', wrap(async (req, res) => res.render('home', { title: 'GMAT Quant Coaching', faq: SEO.FAQ, samples: SAMPLES, proof: PROOF.view(await PROOF.getProof()) })));

// Short, memorable URLs for ads, social posts and email signatures (permanent redirects).
for (const [from, to] of Object.entries({ '/gmat-tutoring': '/coaching', '/gmat-tutor': '/coaching', '/gmat-math': '/learn/gmat-math', '/mba-admissions': '/learn/mba-admissions-gmat', '/gmat-vs-gre': '/learn/gmat-vs-gre', '/gmat-study-plan': '/plan', '/gmat-practice-test': '/practice-test' }))
  app.get(from, (req, res) => res.redirect(301, to));
require('./learn').routes(app, SITE); // free GMAT Quant lessons, Markdown copies and /llms-full.txt
app.get('/coaching', wrap(async (req, res) => res.render('coaching', { title: 'Online GMAT tutoring', proof: PROOF.view(await PROOF.getProof()), faq: SEO.FAQ, coachFaq: SEO.COACH_FAQ })));
app.get('/tools', (req, res) => res.render('tools', { title: 'Free GMAT Quant tools' }));

app.get('/register', wrap(async (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  let form = { name: (req.session.who || {}).name || "", email: (req.session.who || {}).email || "" };
  if (/^[0-9a-f-]{36}$/.test(String(req.query.lead || ''))) { const l = await db.get('leads', req.query.lead); if (l) form = { name: l.name, email: l.email }; }
  res.render('register', { title: 'Create account', form, error: null, next: pickNext(req.query.next) });
}));
app.post('/register', authLimiter, wrap(async (req, res) => {
  const form = { name: clean(req.body.name, 100), email: clean(req.body.email, 200).toLowerCase(), phone: clean(req.body.phone, 40), testDate: clean(req.body.testDate, 20), targetScore: clean(req.body.targetScore, 10) };
  const next = pickNext(req.body.next);
  const password = String(req.body.password || '');
  let error = null;
  const minDate = addDays(dayKey(), 1), maxDate = addDays(dayKey(), 730);
  const student = !ADMIN_EMAILS.includes(form.email); // the tutor's own account skips test date and target score
  if (await blockBot(req, 'sign-up')) error = BOT.MESSAGE;
  else if (!form.name) error = 'Please enter your name.';
  else if (!isEmail(form.email)) error = 'Please enter a valid email.';
  else if (!(await VERIFY.domainOk(form.email))) error = VERIFY.BAD_DOMAIN;
  else if (student && !/^\d{4}-\d{2}-\d{2}$/.test(form.testDate)) error = 'Please enter your planned GMAT test date (your best guess is fine).';
  else if (student && form.testDate < minDate) error = 'Your planned test date must be in the future.';
  else if (student && form.testDate > maxDate) error = 'Please choose a test date within the next two years.';
  else if (student && (!/^\d{3}$/.test(form.targetScore) || +form.targetScore < 205 || +form.targetScore > 805 || form.targetScore.slice(-1) !== '5')) error = 'Please enter a valid GMAT Focus target score: a number from 205 to 805 that ends in 5 (e.g. 645 or 705).';
  else if (password.length < 8) error = 'Password must be at least 8 characters.';
  else if (password !== req.body.confirm) error = 'Passwords do not match.';
  else if ((await db.where('users', 'email', form.email)).length) error = 'An account with that email already exists. Try logging in.';
  if (error) return res.status(400).render('register', { title: 'Create account', form, error, next });

  const isAdmin = ADMIN_EMAILS.includes(form.email);
  const v = VERIFY.newToken();
  const user = await db.insert('users', {
    id: db.id(), ...form,
    passwordHash: await bcrypt.hash(password, 12),
    role: isAdmin ? 'admin' : 'student',
    emailVerified: isAdmin, ...(isAdmin ? {} : v.fields), next,
    source: clean(req.session.src, 20),
    createdAt: db.now(),
  });
  login(req, user);
  if (!isAdmin) await LIVE.identify(req, user.name, user.email);
  const first = user.name.split(' ')[0];
  await LIVE.action(req, 'signup', '/register', next === 'free' ? 'Created account to book a free call (email not yet confirmed)' : 'Created account (email not yet confirmed)');
  if (isAdmin) { flash(req, 'success', `Welcome, ${first}!`); return res.redirect('/admin'); }
  await sendVerifyEmail(req, user, v.token);
  flash(req, 'info', `Almost done, ${first}! We sent a confirmation link to ${user.email}. Click it to unlock your free call booking.`);
  res.redirect('/dashboard');
}));

// ---------- email verification ----------
async function sendVerifyEmail(req, user, token) {
  const url = `${SEO.baseUrl(req)}/verify/${token}`;
  if (!process.env.RESEND_API_KEY) console.log(`[dev] verification link for ${user.email}: ${url}`);
  await MAIL.toStudent(user.email, 'Confirm your email for MZB Academy', `Confirm your email, ${user.name.split(' ')[0]}`, [
    'Thanks for creating your free MZB Academy account. Please confirm this is your email address so we can send your Zoom link and class updates.',
    'This link expires in 48 hours. If you didn\'t sign up, you can ignore this email.'],
    { url, label: 'Confirm my email' });
}
app.get('/verify/:token', wrap(async (req, res) => {
  const token = String(req.params.token || '');
  const [user] = /^[0-9a-f]{64}$/.test(token) ? await db.where('users', 'verifyHash', VERIFY.hash(token)) : [];
  if (!user) return res.status(400).render('error', { title: 'Link not valid', message: 'This confirmation link is not valid or was already used. Log in to see your account or request a new link from your dashboard.' });
  if (Date.parse(user.verifyExpires) < Date.now()) return res.status(400).render('error', { title: 'Link expired', message: 'This confirmation link has expired. Log in and use "Resend confirmation email" on your dashboard.' });
  await db.update('users', user.id, { emailVerified: true, verifiedAt: db.now(), verifyHash: null, verifyExpires: null });
  const base = SEO.baseUrl(req), first = user.name.split(' ')[0];
  await Promise.all([
    MAIL.notify(`New account: ${user.name}`, [['Name', user.name], ['Email', user.email + ' (confirmed)'], ['Phone', user.phone], ['Test date', user.testDate], ['Target score', user.targetScore], ['Next step', user.next === 'free' ? 'Booking a free call' : (user.next || '')], ['Source', user.source]], { replyTo: user.email, link: `${base}/admin` }),
    MAIL.toStudent(user.email, 'Welcome to MZB Academy', `Welcome, ${first}!`, [
      'Your email is confirmed and your free MZB Academy account is ready. From your student dashboard you can book your free 1-on-1 Zoom call, take the full-length practice test, and ask your tutor questions.',
      'On your free call we review your GMAT study plan, work a few timed questions together, and if it is the right fit you can set up your bootcamp sessions.'],
      { url: `${base}/dashboard#free-session`, label: 'Book my free call' }),
    LIVE.action(req, 'verified', '/verify', `Confirmed email (${user.name})`),
  ]);
  if (req.user && req.user.id === user.id) { flash(req, 'success', `Email confirmed. You're all set, ${first}! Book your free call below.`); return res.redirect('/dashboard#free-session'); }
  flash(req, 'success', 'Email confirmed! Log in to book your free call.');
  res.redirect('/login?next=free');
}));
app.post('/verify/resend', authLimiter, wrap(async (req, res) => {
  if (!req.user) return res.redirect('/login');
  if (VERIFY.isVerified(req.user)) return res.redirect('/dashboard');
  if (req.user.verifySentAt && Date.now() - Date.parse(req.user.verifySentAt) < 60 * 1000) { flash(req, 'info', 'We just sent a link. Please wait a minute before asking for another.'); return res.redirect('/dashboard'); }
  const v = VERIFY.newToken();
  await db.update('users', req.user.id, v.fields);
  await sendVerifyEmail(req, req.user, v.token);
  flash(req, 'success', `New confirmation link sent to ${req.user.email}. Check your inbox and spam folder.`);
  res.redirect('/dashboard');
}));
const requireVerified = (req, res, next) => {
  if (VERIFY.isVerified(req.user)) return next();
  flash(req, 'info', 'Please confirm your email first. Click the link we sent you, or resend it below.');
  res.redirect('/dashboard');
};

app.get('/login', (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.render('login', { title: 'Log in', email: '', error: null, next: pickNext(req.query.next) });
});
app.post('/login', authLimiter, wrap(async (req, res) => {
  const email = clean(req.body.email, 200).toLowerCase();
  const [user] = await db.where('users', 'email', email);
  const ok = user && await bcrypt.compare(String(req.body.password || ''), user.passwordHash);
  if (!ok) return res.status(401).render('login', { title: 'Log in', email, error: 'Email or password is incorrect.', next: pickNext(req.body.next) });
  const isAdmin = ADMIN_EMAILS.includes(user.email) || user.role === 'admin';
  if (isAdmin && user.role !== 'admin') await db.update('users', user.id, { role: 'admin' });
  login(req, user);
  if (!isAdmin) { await LIVE.identify(req, user.name, user.email); await LIVE.action(req, 'login', '/login', 'Logged in'); }
  res.redirect(NEXT[pickNext(req.body.next)] || (isAdmin ? '/admin' : '/dashboard'));
}));
app.post('/logout', (req, res) => { req.session = null; res.redirect('/'); });

// Short link used in videos and social bios: /free -> book the free Zoom session.
// ?src=yt|ig|tt is kept in the session so sign-ups can be attributed to a channel.
app.get('/free', (req, res) => {
  const src = clean(req.query.src, 20).replace(/[^a-z0-9_-]/gi, '');
  if (src) req.session.src = src;
  res.redirect(req.user ? '/dashboard#free-session' : '/register?next=free');
});

// ---------- full-length practice test (21 questions, 45 minutes) ----------
const TEST_SECONDS = 45 * 60;
const GRACE_SECONDS = 20; // network slack for the auto-submit at 0:00
const CATEGORIES = [...new Set(TEST.map(q => q.category))];
// A rough, practice-only estimate on the 60–90 Quant scale. The real GMAT is adaptive and scored by GMAC.
function testEstimate(correct, total) {
  const mid = Math.round(60 + 30 * (correct / total));
  const low = Math.max(60, mid - 2), high = Math.min(90, mid + 2);
  const label = correct / total >= 0.85 ? 'Excellent' : correct / total >= 0.7 ? 'Strong' : correct / total >= 0.5 ? 'Solid' : correct / total >= 0.3 ? 'Developing' : 'Starting out';
  return { low, high, label };
}
const ownAttempt = async (req, res, next) => {
  if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return next('route');
  const a = await db.get('test_attempts', req.params.id);
  if (!a || (a.userId !== req.user.id && req.user.role !== 'admin')) return res.status(404).render('error', { title: 'Not found', message: 'That test attempt doesn\'t exist.' });
  req.attempt = a; next();
};
const elapsedOf = (a) => Math.floor((Date.now() - Date.parse(a.startedAt)) / 1000);

async function gradeAttempt(a, body) {
  const answers = TEST.map(q => {
    const v = parseInt(body ? body[q.id] : NaN, 10);
    return Number.isInteger(v) && v >= 0 && v < q.choices.length ? v : null;
  });
  let times = [];
  try { times = JSON.parse(body && body.times || '[]'); } catch (_) { times = []; }
  times = TEST.map((q, i) => Math.min(Math.max(parseInt(times[i], 10) || 0, 0), TEST_SECONDS));
  const elapsed = Math.min(elapsedOf(a), TEST_SECONDS + GRACE_SECONDS);
  const correct = answers.filter((x, i) => x === TEST[i].answer).length;
  const byCategory = CATEGORIES.map(c => {
    const idx = TEST.map((q, i) => (q.category === c ? i : -1)).filter(i => i >= 0);
    return { category: c, total: idx.length, correct: idx.filter(i => answers[i] === TEST[i].answer).length };
  });
  return db.update('test_attempts', a.id, {
    status: 'completed', answers, times, correct, total: TEST.length,
    seconds: Math.min(elapsed, TEST_SECONDS), overTime: elapsed > TEST_SECONDS + GRACE_SECONDS,
    edits: Math.min(Math.max(parseInt(body && body.edits, 10) || 0, 0), 3),
    estimate: testEstimate(correct, TEST.length), byCategory, completedAt: db.now(),
  });
}

app.get('/practice-test', wrap(async (req, res) => {
  const attempts = req.user ? await db.where('test_attempts', 'userId', req.user.id) : [];
  const inProgress = attempts.find(a => a.status === 'in_progress' && elapsedOf(a) < TEST_SECONDS + GRACE_SECONDS);
  res.render('test-intro', { title: 'Full-length GMAT Quant practice test', total: TEST.length, categories: CATEGORIES,
    attempts: attempts.filter(a => a.status === 'completed'), inProgress });
}));

app.post('/practice-test/start', requireAuth, wrap(async (req, res) => {
  const attempts = await db.where('test_attempts', 'userId', req.user.id);
  const live = attempts.find(a => a.status === 'in_progress' && elapsedOf(a) < TEST_SECONDS + GRACE_SECONDS);
  if (live) return res.redirect(`/practice-test/${live.id}`);
  const a = await db.insert('test_attempts', { id: db.id(), userId: req.user.id, status: 'in_progress', startedAt: db.now(), createdAt: db.now() });
  res.redirect(`/practice-test/${a.id}`);
}));

app.get('/practice-test/:id', requireAuth, wrap(ownAttempt), wrap(async (req, res) => {
  const a = req.attempt;
  if (a.status === 'completed') return res.redirect(`/practice-test/${a.id}/results`);
  const remaining = TEST_SECONDS - elapsedOf(a);
  if (remaining <= -GRACE_SECONDS) { await gradeAttempt(a, null); return res.redirect(`/practice-test/${a.id}/results`); }
  res.render('test-exam', { title: 'Practice test in progress', questions: TEST, attempt: a, remaining: Math.max(remaining, 0) });
}));

app.post('/practice-test/:id/submit', requireAuth, wrap(ownAttempt), wrap(async (req, res) => {
  if (req.attempt.status !== 'completed') await gradeAttempt(req.attempt, req.body);
  res.redirect(`/practice-test/${req.attempt.id}/results`);
}));

app.get('/practice-test/:id/results', requireAuth, wrap(ownAttempt), wrap(async (req, res) => {
  const a = req.attempt;
  if (a.status !== 'completed') return res.redirect(`/practice-test/${a.id}`);
  res.render('test-results', { title: 'Practice test results', attempt: a, questions: TEST });
}));

// ---------- "Find your plan" quiz (lead capture) ----------
const planLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
app.get('/plan', (req, res) => res.render('plan', { title: 'Get your GMAT study plan', questions: QUALIFY.QUESTIONS, error: null, form: {} }));
app.post('/plan', planLimiter, wrap(async (req, res) => {
  const answers = {};
  for (const q of QUALIFY.QUESTIONS) { const v = String(req.body[q.id] || ''); if (q.options.some(o => o[0] === v)) answers[q.id] = v; }
  const form = { ...answers, name: clean(req.body.name, 100), email: clean(req.body.email, 200).toLowerCase(), consent: req.body.consent === 'yes' };
  let error = null;
  if (await blockBot(req, 'study plan')) error = BOT.MESSAGE;
  else if (Object.keys(answers).length < QUALIFY.QUESTIONS.length) error = 'Please answer every question.';
  else if (!form.name) error = 'Please enter your first name.';
  else if (!isEmail(form.email)) error = 'Please enter a valid email so we can send your plan.';
  else if (!(await VERIFY.domainOk(form.email))) error = VERIFY.BAD_DOMAIN;
  if (error) return res.status(400).render('plan', { title: 'Get your GMAT study plan', questions: QUALIFY.QUESTIONS, error, form });
  const lead = await db.insert('leads', { id: db.id(), type: 'plan', userId: req.user ? req.user.id : null, name: form.name, email: form.email,
    consent: form.consent, answers, source: clean(req.session.src, 20), status: 'new', createdAt: db.now() });
  await LIVE.identify(req, lead.name, lead.email);
  const base = SEO.baseUrl(req), pl = QUALIFY.plan(answers, null), L = QUALIFY.label;
  await Promise.all([
    MAIL.notify(`Study plan: ${lead.name} (goal ${pl.goalLabel})`, [['Name', lead.name], ['Email', lead.email], ['Goal', L('target', answers.target)], ['Programs', L('programs', answers.programs)],
      ['Quant now', L('level', answers.level)], ['Test date', L('date', answers.date)], ['Hours/week', L('hours', answers.hours)], ['Challenge', L('struggle', answers.struggle)],
      ['Quant target', `Q${pl.lo}–${pl.hi}`], ['Tips consent', lead.consent ? 'Yes' : 'No']], { replyTo: lead.email, link: `${base}/plan/${lead.id}` }),
    MAIL.toStudent(lead.email, 'Your GMAT study plan', `Your GMAT study plan, ${lead.name}`, [
      `To reach ${pl.goalLabel}, aim for Q${pl.lo}–${pl.hi} in Quant (roughly the ${pl.pLo}th–${pl.pHi}th percentile).`, pl.gapText, pl.timing,
      pl.recommend === 'coaching'
        ? `Our recommendation: get coached, starting with a free 1-on-1 call with your tutor. ${pl.recReason}`
        : `Our recommendation: study on your own with our book, GMAT Quant Mastery (${base}/book). ${pl.recReason}`,
      `Your three options are on your plan page: study on your own with the book, book a free 1-on-1 call, or join the 4-week bootcamp. The free GMAT Quant Playbook is linked there too.`],
      { url: `${base}/plan/${lead.id}`, label: 'View my study plan' }),
  ]);
  await LIVE.action(req, 'plan', '/plan', `Study plan: goal ${pl.goalLabel}, target Q${pl.lo}–${pl.hi}`);
  res.redirect(`/plan/${lead.id}`);
}));
app.get('/plan/:id', wrap(async (req, res, next) => {
  if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return next();
  const lead = await db.get('leads', req.params.id);
  if (!lead) return next();
  const cohort = PROOF.view(await PROOF.getProof()).cohort;
  res.render('plan-result', { title: 'Your GMAT study plan', lead, cohort, plan: QUALIFY.plan(lead.answers, cohort), label: QUALIFY.label, questions: QUALIFY.QUESTIONS });
}));
app.get('/privacy', (req, res) => res.render('privacy', { title: 'Privacy policy' }));
app.get('/terms', (req, res) => res.render('terms', { title: 'Terms of use' }));

// ---------- free GMAT Quant Playbook (self-study guide, email capture) ----------
const GUIDE_PDF = '/downloads/mzb-gmat-quant-playbook.pdf';
app.get('/guide', (req, res) => res.render('guide', { title: 'Free GMAT Quant Playbook', error: null, form: {} }));
app.post('/guide', planLimiter, wrap(async (req, res) => {
  const form = { name: clean(req.body.name, 100), email: clean(req.body.email, 200).toLowerCase(), consent: req.body.consent === 'yes' };
  if (await blockBot(req, 'Playbook')) return res.status(400).render('guide', { title: 'Free GMAT Quant Playbook', error: BOT.MESSAGE, form });
  if (form.name && isEmail(form.email) && !(await VERIFY.domainOk(form.email))) return res.status(400).render('guide', { title: 'Free GMAT Quant Playbook', error: VERIFY.BAD_DOMAIN, form });
  if (!form.name || !isEmail(form.email)) return res.status(400).render('guide', { title: 'Free GMAT Quant Playbook', error: 'Please enter your first name and a valid email.', form });
  const lead = await db.insert('leads', { id: db.id(), type: 'guide', userId: req.user ? req.user.id : null, name: form.name, email: form.email,
    consent: form.consent, answers: {}, source: clean(req.session.src, 20), status: 'new', createdAt: db.now() });
  await LIVE.identify(req, lead.name, lead.email);
  const base = SEO.baseUrl(req);
  await Promise.all([
    MAIL.notify(`Playbook download: ${lead.name}`, [['Name', lead.name], ['Email', lead.email], ['Tips consent', lead.consent ? 'Yes' : 'No'], ['Source', lead.source]], { replyTo: lead.email, link: `${base}/admin#leads` }),
    MAIL.toStudent(lead.email, 'Your free GMAT Quant Playbook', `Here's your Playbook, ${lead.name}`, [
      'Thanks for downloading The GMAT Quant Playbook. Read it in one sitting (about 20 minutes), then try the 8-question practice set with a 17-minute timer.',
      `When you're ready, get your free GMAT study plan (2 minutes) at ${base}/plan and book a free 1-on-1 call with your tutor.`],
      { url: `${base}${GUIDE_PDF}`, label: 'Download the Playbook (PDF)' }),
  ]);
  await LIVE.action(req, 'playbook', '/guide', 'Downloaded the GMAT Quant Playbook');
  res.redirect(`/guide/thanks/${lead.id}`);
}));
app.get('/guide/thanks/:id', wrap(async (req, res, next) => {
  if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return next();
  const lead = await db.get('leads', req.params.id);
  if (!lead) return next();
  res.render('guide-thanks', { title: 'Your GMAT Quant Playbook', lead, pdf: GUIDE_PDF });
}));

// ---------- free Quant score check ----------
// A rough, practice-only estimate on the 60–90 Quant scale. Not an official GMAT score.
function estimateBand(correct) {
  if (correct >= 11) return { low: 85, high: 90, label: 'Excellent' };
  if (correct >= 9) return { low: 80, high: 85, label: 'Strong' };
  if (correct >= 7) return { low: 76, high: 81, label: 'Solid' };
  if (correct >= 5) return { low: 72, high: 77, label: 'Developing' };
  if (correct >= 3) return { low: 66, high: 72, label: 'Building' };
  return { low: 60, high: 66, label: 'Starting out' };
}
const quizLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

app.get('/quiz', (req, res) => gateOk(req) ? res.render('quiz', { title: 'Free Quant score check', questions: QUIZ }) : renderGate(res, 'quiz'));

app.post('/quiz', quizLimiter, wrap(async (req, res) => {
  if (!gateOk(req)) return res.redirect('/quiz');
  const answers = QUIZ.map(q => {
    const v = parseInt(req.body[q.id], 10);
    return Number.isInteger(v) && v >= 0 && v < q.choices.length ? v : null;
  });
  const correct = answers.filter((a, i) => a === QUIZ[i].answer).length;
  const seconds = Math.min(Math.max(parseInt(req.body.elapsed, 10) || 0, 0), 4 * 3600);
  const who = gateInfo(req);
  const attempt = await db.insert('quiz_attempts', {
    id: db.id(), userId: req.user ? req.user.id : null,
    name: who.name || '', email: who.email || '', leadId: (req.session.gate && req.session.gate.leadId) || null,
    answers, correct, total: QUIZ.length, seconds, band: estimateBand(correct),
    missedTopics: QUIZ.filter((q, i) => answers[i] !== q.answer).map(q => q.concept),
    createdAt: db.now(),
  });
  if (attempt.leadId) await db.update('leads', attempt.leadId, { quizScore: `${correct}/${QUIZ.length}`, quizBand: `${attempt.band.low}–${attempt.band.high}` });
  res.redirect(`/quiz/result/${attempt.id}`);
}));

app.get('/quiz/result/:id', wrap(async (req, res, next) => {
  if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return next();
  const attempt = await db.get('quiz_attempts', req.params.id);
  if (!attempt) return next();
  res.render('quiz-result', { title: 'Your Quant score check', attempt, questions: QUIZ });
}));

// ---------- student area ----------
app.get('/dashboard', requireAuth, wrap(async (req, res) => {
  const [enrollment] = await db.where('enrollments', 'userId', req.user.id);
  const [freeSession] = await db.where('bookings', 'userId', req.user.id);
  const active = (enrollment && enrollment.status === 'active') || req.user.role === 'admin';
  const posts = (await db.all('posts')).filter(p => p.audience === 'all' || (p.audience === 'bootcamp' && active));
  const questions = await db.where('questions', 'userId', req.user.id);
  const [lastQuiz] = await db.where('quiz_attempts', 'userId', req.user.id);
  const myPlanLead = (await db.where('leads', 'email', req.user.email)).find(l => (!l.type || l.type === 'plan') && l.answers && l.answers.target);
  const myPlan = myPlanLead ? { id: myPlanLead.id, ...QUALIFY.plan(myPlanLead.answers, null) } : null;
  const tests = (await db.where('test_attempts', 'userId', req.user.id)).filter(t => t.status === 'completed');
  const myBook = (await db.where('orders', 'email', req.user.email)).find(o => o.status === 'paid');
  res.render('dashboard', { title: 'My dashboard', enrollment, freeSession, posts, questions, lastQuiz, tests, myPlan,
    myBook: myBook ? { link: BOOK.downloadPath(myBook), downloads: myBook.downloads || 0, max: BOOK.MAX_DL } : null });
}));

app.post('/free-session', requireAuth, requireVerified, wrap(async (req, res) => {
  const [existing] = await db.where('bookings', 'userId', req.user.id);
  if (existing && existing.status !== 'cancelled') { flash(req, 'info', 'You already have a free session request.'); return res.redirect('/dashboard#free-session'); }
  await db.insert('bookings', {
    id: db.id(), userId: req.user.id, status: 'requested',
    preferred1: clean(req.body.preferred1, 40), preferred2: clean(req.body.preferred2, 40),
    timezone: clean(req.body.timezone, 60), notes: clean(req.body.notes, 1000),
    zoomLink: '', scheduledFor: '', createdAt: db.now(),
  });
  await MAIL.notify(`Free call request: ${req.user.name}`, [['Name', req.user.name], ['Email', req.user.email], ['Phone', req.user.phone], ['Preferred time 1', clean(req.body.preferred1, 40)],
    ['Preferred time 2', clean(req.body.preferred2, 40)], ['Time zone', clean(req.body.timezone, 60)], ['Notes', clean(req.body.notes, 1000)]], { replyTo: req.user.email, link: `${SEO.baseUrl(req)}/admin#sessions` });
  await LIVE.action(req, 'freecall', '/dashboard', 'Requested a free 1-on-1 call');
  flash(req, 'success', 'Request received! You\'ll see your Zoom link here once your session is confirmed.');
  res.redirect('/dashboard#free-session');
}));

app.post('/enroll', requireAuth, requireVerified, wrap(async (req, res) => {
  let [e] = await db.where('enrollments', 'userId', req.user.id);
  if (!e) e = await db.insert('enrollments', { id: db.id(), userId: req.user.id, cohort: clean(req.body.cohort, 60), status: 'pending_payment', createdAt: db.now() });
  else if (e.status === 'cancelled') e = await db.update('enrollments', e.id, { status: 'pending_payment', cohort: clean(req.body.cohort, 60) || e.cohort });
  await MAIL.notify(`Bootcamp registration: ${req.user.name}`, [['Name', req.user.name], ['Email', req.user.email], ['Phone', req.user.phone], ['Cohort', e.cohort], ['Status', e.status]], { replyTo: req.user.email, link: `${SEO.baseUrl(req)}/admin#enrollments` });
  await LIVE.action(req, 'bootcamp', '/dashboard', 'Registered for the bootcamp');
  if (SITE.paymentLink && e.status === 'pending_payment') {
    const url = new URL(SITE.paymentLink);
    url.searchParams.set('prefilled_email', req.user.email);
    url.searchParams.set('client_reference_id', e.id);
    return res.redirect(url.toString());
  }
  flash(req, 'success', 'You\'re registered for the bootcamp! We\'ll email payment instructions and confirm your seat.');
  res.redirect('/dashboard#bootcamp');
}));

app.post('/questions', requireAuth, wrap(async (req, res) => {
  const body = clean(req.body.body, 3000);
  if (body) {
    await db.insert('questions', { id: db.id(), userId: req.user.id, topic: clean(req.body.topic, 60), body, reply: '', createdAt: db.now() });
    await MAIL.notify(`Student question: ${req.user.name}`, [['Name', req.user.name], ['Email', req.user.email], ['Topic', clean(req.body.topic, 60)], ['Question', body]], { replyTo: req.user.email, link: `${SEO.baseUrl(req)}/admin#questions` });
    flash(req, 'success', 'Question sent to your tutor.');
  }
  res.redirect('/dashboard#ask');
}));

// ---------- GMAT Quant Mastery e-book (Stripe) ----------
const BOOK_TOC = [
  ['Part I · The Game Plan', ['How the Quant Section Works']],
  ['Part II · Arithmetic and Number Properties', ['Arithmetic, Fractions and Mental Math', 'Divisibility, Primes, Factors, GCF and LCM', 'Odds and Evens, Signs, Remainders and Units Digits', 'Percents', 'Ratios and Proportions']],
  ['Part III · Algebra', ['Exponents and Roots', 'Linear Equations and Systems', 'Quadratics and Polynomials', 'Inequalities and Absolute Value', 'Functions, Sequences and Coordinate Geometry']],
  ['Part IV · Word Problems', ['Rates, Speed and Work', 'Mixtures, Interest, Profit and Overlapping Sets']],
  ['Part V · Statistics, Counting and Probability', ['Statistics', 'Counting', 'Probability']],
];
const bookLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
async function afterPurchase(req, order, live) {
  const base = SEO.baseUrl(req), link = base + BOOK.downloadPath(order);
  const amount = '$' + (order.amount / 100).toFixed(2);
  await Promise.all([
    MAIL.toStudent(order.email, `Your copy of ${BOOK.TITLE}`, 'Your book is ready', [
      `Thank you for buying ${BOOK.TITLE}. Your copy is personalized with your email address. Use the link below to download it; you can download it ${BOOK.MAX_DL} times, so save the PDF somewhere safe.`,
      'Start with "How to use this book" and Chapter 1, keep an error log, and take Mock Exam 1 after Chapter 8.',
      `Want a coach? Get your free GMAT study plan and book a free 1-on-1 call: ${base}/plan`],
      { url: link, label: 'Download my book (PDF)' }),
    MAIL.notify(`Book sale: ${order.email} (${amount})`, [['Buyer', order.email], ['Name', order.name], ['Amount', amount], ['Order', order.id], ['Stripe session', order.sessionId]], { replyTo: order.email, link: `${base}/admin#orders` }),
    live ? LIVE.action(req, 'purchase', '/book', `Bought ${BOOK.TITLE} (${amount})`) : null,
  ]);
}
app.get('/book', (req, res) => res.render('book', { title: BOOK.TITLE, price: BOOK.priceLabel(), enabled: BOOK.enabled(), canceled: req.query.canceled === '1', toc: BOOK_TOC, maxDl: BOOK.MAX_DL }));
app.post('/book/checkout', bookLimiter, wrap(async (req, res) => {
  if (!BOOK.enabled()) { flash(req, 'error', 'Checkout is not available yet. Please try again soon.'); return res.redirect('/book'); }
  if (req.body.agree !== 'yes') { flash(req, 'error', 'Please tick the box to confirm you understand all sales are final.'); return res.redirect('/book#buy'); }
  await LIVE.action(req, 'checkout', '/book', 'Started checkout for the book');
  const url = await BOOK.createCheckout({ base: SEO.baseUrl(req), email: req.user ? req.user.email : '', userId: req.user ? req.user.id : '' });
  res.redirect(303, url);
}));
app.get('/book/success', wrap(async (req, res) => {
  const sid = String(req.query.session_id || '');
  if (!BOOK.enabled() || !/^cs_[A-Za-z0-9_]{10,200}$/.test(sid)) return res.redirect('/book');
  const session = await BOOK.getSession(sid);
  const { order, created } = await BOOK.fulfill(session);
  if (order) await LIVE.identify(req, order.name, order.email);
  if (order && created) await afterPurchase(req, order, true);
  res.render('book-success', { title: 'Thank you', order, link: order ? BOOK.downloadPath(order) : null, maxDl: BOOK.MAX_DL, pending: !order });
}));
// The emailed link opens a page with a Download button (GET). Only the button (POST) counts as a download,
// so email security scanners that open links automatically can't use up a buyer's downloads.
async function loadOrder(req) {
  const { id, sig } = req.params;
  if (!/^ord_[0-9a-f]{20}$/.test(id) || !BOOK.validSig(id, sig)) return null;
  return db.get('orders', id);
}
app.get('/book/download/:id/:sig', wrap(async (req, res, next) => {
  const order = await loadOrder(req);
  if (!order) return next();
  res.set('X-Robots-Tag', 'noindex');
  res.render('book-download', { title: 'Download your book', order, used: order.downloads || 0, max: BOOK.MAX_DL, action: req.originalUrl });
}));
app.post('/book/download/:id/:sig', bookLimiter, wrap(async (req, res, next) => {
  const order = await loadOrder(req);
  if (!order) return next();
  if (order.status !== 'paid') return res.status(403).render('error', { title: 'Download unavailable', message: `This order is no longer active. Questions? Email ${SITE.contactEmail}.` });
  if ((order.downloads || 0) >= BOOK.MAX_DL) return res.status(429).render('error', { title: 'Download limit reached', message: `This copy has already been downloaded ${BOOK.MAX_DL} times. If you need help, email ${SITE.contactEmail} from ${order.email}.` });
  const pdf = await BOOK.watermarked(order);
  await db.update('orders', order.id, { downloads: (order.downloads || 0) + 1, lastDownloadAt: db.now() });
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="GMAT-Quant-Mastery-MZB-Academy.pdf"', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' });
  res.send(pdf);
}));

// ---------- name + email gate (book sample, score check) ----------
// Visitors give their name and email once per browser session; every submission is saved as a lead in /admin.
const GATES = {
  sample: { kicker: 'Free sample · GMAT Quant Mastery', heading: 'Read 15 pages of the book, <em class="serif">free.</em>',
    lead: 'See exactly how the book teaches: the 5-step method, the full contents, and all of Chapter 5 (Percents) with worked examples and practice.',
    points: ['How to use the book and the study plans', 'The full table of contents', 'Chapter 5: Percents, complete with worked examples, the common mistakes and a practice set'],
    formTitle: 'Where should we send your sample?', button: 'Get the free sample', next: '/book/sample/ready', label: 'Book sample' },
  quiz: { kicker: 'Free · 12 questions · about 25 minutes', heading: 'Check your GMAT <em class="serif">Quant level.</em>',
    lead: 'Twelve GMAT-style questions with a practice score range, your weak topics and step-by-step solutions.',
    points: ['A practice score range on the 60–90 scale', 'The topics that cost you the most points', 'Step-by-step solutions for every question'],
    formTitle: 'Where should we send your results?', button: 'Start the score check', next: '/quiz', label: 'Score check' },
};
const gateOk = (req) => !!(req.user || (req.session.gate && req.session.gate.email));
const gateInfo = (req) => req.user ? { name: req.user.name, email: req.user.email } : (req.session.gate || {});
const renderGate = (res, purpose, form = {}, error = null, status = 200) => res.status(status).render('gate', { title: GATES[purpose].formTitle, gate: { ...GATES[purpose], purpose }, form, error });
const sampleSig = (id) => crypto.createHmac('sha256', process.env.SESSION_SECRET || 'dev-only-secret-change-me').update('sample:' + id).digest('hex').slice(0, 32);
app.post('/gate', planLimiter, wrap(async (req, res) => {
  const purpose = GATES[req.body.purpose] ? req.body.purpose : 'quiz';
  const form = { name: clean(req.body.name, 100), email: clean(req.body.email, 200).toLowerCase(), consent: req.body.consent === 'yes' };
  let error = null;
  if (await blockBot(req, GATES[purpose].label)) error = BOT.MESSAGE;
  else if (!form.name) error = 'Please enter your name.';
  else if (!isEmail(form.email)) error = 'Please enter a valid email.';
  else if (!(await VERIFY.domainOk(form.email))) error = VERIFY.BAD_DOMAIN;
  if (error) return renderGate(res, purpose, form, error, 400);
  const lead = await db.insert('leads', { id: db.id(), type: purpose, userId: null, name: form.name, email: form.email, consent: form.consent,
    answers: {}, source: clean(req.session.src, 20), status: 'new', createdAt: db.now() });
  req.session.gate = { name: form.name, email: form.email, leadId: lead.id };
  await LIVE.identify(req, form.name, form.email);
  const base = SEO.baseUrl(req);
  await Promise.all([
    MAIL.notify(`${GATES[purpose].label}: ${form.name}`, [['Name', form.name], ['Email', form.email], ['Wants', GATES[purpose].label], ['Tips consent', form.consent ? 'Yes' : 'No'], ['Source', lead.source]], { replyTo: form.email, link: `${base}/admin#leads` }),
    purpose === 'sample' ? MAIL.toStudent(form.email, 'Your free sample of GMAT Quant Mastery', `Here's your sample, ${form.name.split(' ')[0]}`, [
      '15 pages of GMAT Quant Mastery: how the book works, the full contents, and all of Chapter 5 (Percents) with worked examples and a practice set.',
      `Ready for the full book (16 lessons, 338 questions, 4 mock exams)? ${base}/book`],
      { url: `${base}/book/sample/${lead.id}/${sampleSig(lead.id)}`, label: 'Download the free sample' }) : null,
    LIVE.action(req, purpose === 'sample' ? 'sample' : 'gate', req.path, `${GATES[purpose].label}: gave name and email`),
  ]);
  res.redirect(GATES[purpose].next);
}));
const sendSample = (res) => {
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="GMAT-Quant-Mastery-Free-Sample.pdf"', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' });
  res.send(fs.readFileSync(path.join(__dirname, 'private', 'gmat-quant-mastery-sample.pdf')));
};
app.get('/book/sample', (req, res) => gateOk(req) ? res.redirect('/book/sample/ready') : renderGate(res, 'sample'));
app.get('/book/sample/ready', (req, res) => gateOk(req) ? res.render('sample-ready', { title: 'Your free sample', file: '/book/sample/file' }) : res.redirect('/book/sample'));
app.get('/book/sample/file', (req, res) => gateOk(req) ? sendSample(res) : res.redirect('/book/sample'));
app.get('/book/sample/:id/:sig', wrap(async (req, res, next) => { // link from the sample email
  const { id, sig } = req.params; const e = sampleSig(id);
  if (!/^[0-9a-f-]{36}$/.test(id) || sig.length !== e.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(e))) return next();
  const lead = await db.get('leads', id);
  if (!lead) return next();
  if (!req.session.gate) req.session.gate = { name: lead.name, email: lead.email, leadId: lead.id };
  sendSample(res);
}));

// ---------- contact us (emails support@mzbacademy.com) ----------
const CONTACT_TOPICS = ['General question', 'Free call', 'Bootcamp & payment', 'My account', 'Other'];
app.get('/contact', (req, res) => res.render('contact', { title: 'Contact us', topics: CONTACT_TOPICS, form: req.user ? { name: req.user.name, email: req.user.email } : { ...(req.session.who || {}) }, error: null, sent: req.query.sent === '1' }));
app.post('/contact', planLimiter, wrap(async (req, res) => {
  const form = { name: clean(req.body.name, 100), email: clean(req.body.email, 200).toLowerCase(), topic: CONTACT_TOPICS.includes(req.body.topic) ? req.body.topic : 'Other', message: clean(req.body.message, 4000) };
  let error = null;
  if (await blockBot(req, 'contact')) error = BOT.MESSAGE;
  else if (!form.name) error = 'Please enter your name.';
  else if (!isEmail(form.email)) error = 'Please enter a valid email so we can reply.';
  else if (!(await VERIFY.domainOk(form.email))) error = VERIFY.BAD_DOMAIN;
  else if (form.message.length < 5) error = 'Please write your message.';
  if (error) return res.status(400).render('contact', { title: 'Contact us', topics: CONTACT_TOPICS, form, error, sent: false });
  await db.insert('messages', { id: db.id(), ...form, createdAt: db.now() });
  await LIVE.identify(req, form.name, form.email);
  await MAIL.contact(form);
  await LIVE.action(req, 'contact', '/contact', `Contact form: ${form.topic}`);
  res.redirect('/contact?sent=1');
}));

// ---------- tutor/admin ----------
app.get('/admin', requireAuth, requireAdmin, wrap(async (req, res) => {
  const users = await db.all('users');
  const byId = Object.fromEntries(users.map(u => [u.id, u]));
  const withStudent = (x) => ({ ...x, student: byId[x.userId] || { name: '(deleted)', email: '' } });
  const stats = await db.all('stats');
  const total = stats.find(x => x.id === 'stats:total') || {};
  const pages = stats.find(x => x.id === 'stats:pages') || {};
  const days = {}; stats.filter(x => x.day).forEach(x => { days[x.day] = x; });
  const last = (n) => { const out = []; for (let i = n - 1; i >= 0; i--) { const k = dayKey(new Date(Date.now() - i * 864e5)); out.push({ day: k, ...(days[k] || {}) }); } return out; };
  const last30 = last(30);
  const sum = (arr, f) => arr.reduce((t, d) => t + (d[f] || 0), 0);
  const today = dayKey(), thisWeek = stats.find(x => x.id === `stats:week:${weekKey(today)}`) || {}, thisMonth = stats.find(x => x.id === `stats:month:${today.slice(0, 7)}`) || {};
  const visits = {
    since: total.since, last30,
    views: { today: last30[29].views || 0, week: thisWeek.views || 0, month: thisMonth.views || 0, total: total.views || 0 },
    uniques: { today: last30[29].uniques || 0, week: thisWeek.uniques || 0, month: thisMonth.uniques || 0, total: total.visitors || 0 },
    sessions: { today: last30[29].visits || 0, month: sum(last30, 'visits'), total: total.visits || 0 },
    weekStart: weekKey(today),
    pages: Object.entries(pages).filter(([k, v]) => typeof v === 'number').sort((a, b) => b[1] - a[1]),
  };

  const proof = await PROOF.getProof();
  const leads = await db.all('leads');
  const orders = await db.all('orders');
  const people = await PEOPLE.directory();
  const messages = await db.all('messages');
  res.render('admin', {
    proof, leads, planLabel: QUALIFY.label, orders, people, messages, bookPath: BOOK.downloadPath, bookEnabled: BOOK.enabled(),
    visits,
    title: 'Tutor admin',
    students: users.filter(x => x.role !== 'admin'),
    sessions: (await db.all('bookings')).map(withStudent),
    enrollments: (await db.all('enrollments')).map(withStudent),
    posts: await db.all('posts'),
    questions: (await db.all('questions')).map(withStudent),
    quizAttempts: await db.all('quiz_attempts'),
    testAttempts: (await db.all('test_attempts')).filter(t => t.status === 'completed'),
    seoIndexNow: SEO.INDEXNOW_ON,
  });
}));
app.post('/admin/indexnow', requireAuth, requireAdmin, wrap(async (req, res) => {
  try { const r = await SEO.indexNow(SEO.baseUrl(req)); flash(req, r.ok ? 'success' : 'error', r.msg); }
  catch (e) { flash(req, 'error', 'IndexNow request failed: ' + e.message); }
  res.redirect('/admin#seo');
}));
app.post('/admin/order/:id/resend', requireAuth, requireAdmin, wrap(async (req, res) => {
  const order = await db.get('orders', req.params.id);
  if (order) {
    await MAIL.toStudent(order.email, `Your copy of ${BOOK.TITLE}`, 'Your download link', [`Here is your personal download link for ${BOOK.TITLE}.`], { url: SEO.baseUrl(req) + BOOK.downloadPath(order), label: 'Download my book (PDF)' });
    flash(req, 'success', `Download link re-sent to ${order.email}.`);
  }
  res.redirect('/admin#orders');
}));
app.post('/admin/order/:id/reset', requireAuth, requireAdmin, wrap(async (req, res) => {
  await db.update('orders', req.params.id, { downloads: 0 });
  flash(req, 'success', 'Download count reset.'); res.redirect('/admin#orders');
}));
app.post('/admin/order/:id/status', requireAuth, requireAdmin, wrap(async (req, res) => {
  if (['paid', 'revoked'].includes(req.body.status)) await db.update('orders', req.params.id, { status: req.body.status });
  flash(req, 'success', 'Order updated.'); res.redirect('/admin#orders');
}));
app.get('/admin/person', requireAuth, requireAdmin, wrap(async (req, res, next) => {
  const email = String(req.query.email || '').toLowerCase().slice(0, 200);
  if (!isEmail(email)) return next();
  const data = await PEOPLE.timeline(email);
  if (!data.person && !data.items.length) return next();
  res.set('X-Robots-Tag', 'noindex').render('admin-person', { title: 'Person', ...data, planLabel: QUALIFY.label });
}));
app.get('/admin/people.csv', requireAuth, requireAdmin, wrap(async (req, res) => {
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="mzb-people-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' });
  res.send('\ufeff' + await PEOPLE.csv());
}));
app.post('/admin/message/:id/delete', requireAuth, requireAdmin, wrap(async (req, res) => {
  await db.remove('messages', req.params.id); flash(req, 'success', 'Message deleted.'); res.redirect('/admin#messages');
}));
app.get('/admin/live.json', requireAuth, requireAdmin, wrap(async (req, res) => {
  res.set('Cache-Control', 'no-store').json(await LIVE.feed());
}));
app.post('/admin/session/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const patch = { scheduledFor: clean(req.body.scheduledFor, 60), zoomLink: safeUrl(req.body.zoomLink) };
  if (['requested', 'scheduled', 'completed', 'cancelled'].includes(req.body.status)) patch.status = req.body.status;
  const b0 = await db.get('bookings', req.params.id), before = b0 && { ...b0 };
  const bk = await db.update('bookings', req.params.id, patch);
  const changed = before && (before.status !== bk.status || before.scheduledFor !== bk.scheduledFor || before.zoomLink !== bk.zoomLink);
  if (bk && bk.status === 'scheduled' && changed) {
    const st = await db.get('users', bk.userId);
    if (st) await MAIL.toStudent(st.email, 'Your free GMAT call is confirmed', `You're booked, ${st.name.split(' ')[0]}!`, [
      `Your free 1-on-1 GMAT Quant call is confirmed${bk.scheduledFor ? ' for ' + bk.scheduledFor : ''}.`,
      bk.zoomLink ? `Zoom link: ${bk.zoomLink}` : 'Your Zoom link will appear in your dashboard.',
      'Bring your study plan and any questions. If you have read the Playbook, bring your practice-set results too.'],
      { url: `${SEO.baseUrl(req)}/dashboard#free-session`, label: 'Open my dashboard' });
  }
  flash(req, 'success', 'Free session updated.');
  res.redirect('/admin#sessions');
}));
app.post('/admin/enrollment/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  if (['pending_payment', 'active', 'cancelled'].includes(req.body.status)) await db.update('enrollments', req.params.id, { status: req.body.status });
  flash(req, 'success', 'Enrollment updated.');
  res.redirect('/admin#enrollments');
}));
app.post('/admin/tutor', requireAuth, requireAdmin, wrap(async (req, res) => {
  const f = (k, n) => clean(req.body[k], n);
  await PROOF.saveProof({ tutorName: f('tutorName', 80), tutorTitle: f('tutorTitle', 120), tutorPhoto: safeUrl(req.body.tutorPhoto),
    tutorScore: f('tutorScore', 60), tutorBio: f('tutorBio', 400), tutorStory: f('tutorStory', 3000), tutorCreds: f('tutorCreds', 800),
    tutorVideoUrl: PROOF.youtubeId(req.body.tutorVideoUrl) ? f('tutorVideoUrl', 200) : '' });
  flash(req, 'success', 'Tutor profile saved. It now leads the home page.');
  res.redirect('/admin#tutor');
}));
app.post('/admin/cohort', requireAuth, requireAdmin, wrap(async (req, res) => {
  const start = clean(req.body.cohortStart, 10);
  await PROOF.saveProof({ cohortStart: /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : '', cohortSeats: String(parseInt(req.body.cohortSeats, 10) || ''),
    cohortTaken: String(parseInt(req.body.cohortTaken, 10) || 0), cohortSchedule: clean(req.body.cohortSchedule, 120) });
  flash(req, 'success', start ? 'Cohort saved. The countdown and seats left now show on the site.' : 'Cohort cleared. The countdown is hidden.');
  res.redirect('/admin#cohort');
}));
app.post('/admin/proof', requireAuth, requireAdmin, wrap(async (req, res) => {
  const f = (k, n = 60) => clean(req.body[k], n);
  const rating = f('rating', 4);
  await PROOF.saveProof({
    rating: /^[0-5](\.\d)?$/.test(rating) ? rating : '', ratingCount: f('ratingCount', 12),
    statStudents: f('statStudents', 12), statYears: f('statYears', 12), statGain: f('statGain', 16), statGainLabel: f('statGainLabel', 60),
    videoUrl: PROOF.youtubeId(req.body.videoUrl) ? f('videoUrl', 200) : '', videoTitle: f('videoTitle', 120), schools: clean(req.body.schools, 1200),
  });
  flash(req, 'success', 'Social proof updated. It now shows on the home page.');
  res.redirect('/admin#proof');
}));
app.post('/admin/testimonial', requireAuth, requireAdmin, wrap(async (req, res) => {
  const p = await PROOF.getProof();
  const t = { id: db.id(), name: clean(req.body.name, 80), detail: clean(req.body.detail, 120), quote: clean(req.body.quote, 600),
    before: clean(req.body.before, 12), after: clean(req.body.after, 12), photo: safeUrl(req.body.photo), confirmed: req.body.confirmed === 'yes' };
  if (t.name && t.quote && t.confirmed) { await PROOF.saveProof({ testimonials: [...p.testimonials, t].slice(-24) }); flash(req, 'success', 'Testimonial added.'); }
  else flash(req, 'error', 'Add a name and a quote, and confirm the student gave permission.');
  res.redirect('/admin#proof');
}));
app.post('/admin/testimonial/:id/delete', requireAuth, requireAdmin, wrap(async (req, res) => {
  const p = await PROOF.getProof();
  await PROOF.saveProof({ testimonials: p.testimonials.filter(t => t.id !== req.params.id) });
  res.redirect('/admin#proof');
}));
// Delete one lead / registration, or clear them all (clear-all needs the confirm checkbox).
app.post('/admin/session/:id/delete', requireAuth, requireAdmin, wrap(async (req, res) => {
  await db.remove('bookings', req.params.id); flash(req, 'success', 'Free session request deleted.'); res.redirect('/admin#sessions');
}));
app.post('/admin/sessions/clear', requireAuth, requireAdmin, wrap(async (req, res) => {
  if (req.body.confirm !== 'yes') { flash(req, 'error', 'Tick the confirmation box to delete all free session requests.'); return res.redirect('/admin#sessions'); }
  const all = await db.all('bookings'); for (const b of all) await db.remove('bookings', b.id);
  flash(req, 'success', `Deleted ${all.length} free session requests.`); res.redirect('/admin#sessions');
}));
// Delete a student account and everything linked to it (never an admin account).
async function deleteStudent(id) {
  const u = await db.get('users', id);
  if (!u || u.role === 'admin') return false;
  for (const c of ['bookings', 'enrollments', 'questions', 'quiz_attempts', 'test_attempts']) {
    for (const d of await db.where(c, 'userId', id)) await db.remove(c, d.id);
  }
  await db.remove('users', id);
  return true;
}
app.post('/admin/student/:id/delete', requireAuth, requireAdmin, wrap(async (req, res) => {
  const ok = await deleteStudent(req.params.id);
  flash(req, ok ? 'success' : 'error', ok ? 'Student deleted.' : 'That account can\'t be deleted here.');
  res.redirect('/admin#students');
}));
app.post('/admin/students/clear', requireAuth, requireAdmin, wrap(async (req, res) => {
  if (req.body.confirm !== 'yes') { flash(req, 'error', 'Tick the confirmation box to delete all students.'); return res.redirect('/admin#students'); }
  let n = 0;
  for (const u of await db.all('users')) if (u.role !== 'admin' && await deleteStudent(u.id)) n++;
  flash(req, 'success', `Deleted ${n} student accounts.`); res.redirect('/admin#students');
}));
app.post('/admin/lead/:id/delete', requireAuth, requireAdmin, wrap(async (req, res) => {
  await db.remove('leads', req.params.id); flash(req, 'success', 'Lead deleted.'); res.redirect('/admin#leads');
}));
app.post('/admin/leads/clear', requireAuth, requireAdmin, wrap(async (req, res) => {
  if (req.body.confirm !== 'yes') { flash(req, 'error', 'Tick the confirmation box to delete all leads.'); return res.redirect('/admin#leads'); }
  const all = await db.all('leads'); for (const l of all) await db.remove('leads', l.id);
  flash(req, 'success', `Deleted ${all.length} leads.`); res.redirect('/admin#leads');
}));
app.post('/admin/enrollment/:id/delete', requireAuth, requireAdmin, wrap(async (req, res) => {
  await db.remove('enrollments', req.params.id); flash(req, 'success', 'Bootcamp registration deleted.'); res.redirect('/admin#enrollments');
}));
app.post('/admin/enrollments/clear', requireAuth, requireAdmin, wrap(async (req, res) => {
  if (req.body.confirm !== 'yes') { flash(req, 'error', 'Tick the confirmation box to delete all bootcamp registrations.'); return res.redirect('/admin#enrollments'); }
  const all = await db.all('enrollments'); for (const e of all) await db.remove('enrollments', e.id);
  flash(req, 'success', `Deleted ${all.length} bootcamp registrations.`); res.redirect('/admin#enrollments');
}));
app.post('/admin/lead/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  if (['new', 'contacted', 'booked', 'enrolled', 'not a fit'].includes(req.body.status)) await db.update('leads', req.params.id, { status: req.body.status });
  res.redirect('/admin#leads');
}));
app.post('/admin/post', requireAuth, requireAdmin, wrap(async (req, res) => {
  const title = clean(req.body.title, 150);
  if (title) {
    await db.insert('posts', {
      id: db.id(), title, body: clean(req.body.body, 5000), link: safeUrl(req.body.link),
      kind: ['announcement', 'resource', 'class'].includes(req.body.kind) ? req.body.kind : 'announcement',
      audience: req.body.audience === 'bootcamp' ? 'bootcamp' : 'all', createdAt: db.now(),
    });
    flash(req, 'success', 'Posted to student dashboards.');
  }
  res.redirect('/admin#posts');
}));
app.post('/admin/post/:id/delete', requireAuth, requireAdmin, wrap(async (req, res) => {
  await db.remove('posts', req.params.id);
  res.redirect('/admin#posts');
}));
app.post('/admin/question/:id/reply', requireAuth, requireAdmin, wrap(async (req, res) => {
  const q = await db.update('questions', req.params.id, { reply: clean(req.body.reply, 5000), repliedAt: db.now() });
  const st = q && q.reply && await db.get('users', q.userId);
  if (st) await MAIL.toStudent(st.email, 'Your tutor replied to your question', 'Your tutor replied', [`Your question: ${q.body.slice(0, 500)}`, `Reply: ${q.reply}`],
    { url: `${SEO.baseUrl(req)}/dashboard#ask`, label: 'See it in my dashboard' });
  flash(req, 'success', 'Reply saved.');
  res.redirect('/admin#questions');
}));

app.use((req, res) => res.status(404).render('error', { title: 'Not found', message: 'That page doesn\'t exist.' }));
app.use((err, req, res, next) => { console.error(err); res.status(500).render('error', { title: 'Error', message: 'Something went wrong. Please try again.' }); });

// Vercel imports the app; locally we start a server.
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`${SITE.name} running at http://localhost:${PORT}`));
}
module.exports = app;
