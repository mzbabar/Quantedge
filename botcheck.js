// Bot protection for public forms (sign-up, score plan, Playbook, contact). Three layers:
//  1. Honeypot: a hidden "website" field people never see; bots that fill it are rejected.
//  2. Time trap: a signed timestamp in the form; submissions faster than 3 seconds
//     (or older than 12 hours, or with a forged stamp) are rejected.
//  3. Cloudflare Turnstile (optional, free): turned on when TURNSTILE_SITE_KEY and
//     TURNSTILE_SECRET_KEY are set in Vercel. Shows a "verify you are human" check.
const crypto = require('crypto');

const SECRET = process.env.SESSION_SECRET || 'dev-only-secret-change-me';
const SITE_KEY = process.env.TURNSTILE_SITE_KEY || '';
const TS_SECRET = process.env.TURNSTILE_SECRET_KEY || '';
const MIN_MS = 3000, MAX_MS = 12 * 3600 * 1000;

const sign = (t) => crypto.createHmac('sha256', SECRET).update('form:' + t).digest('hex').slice(0, 32);
const stamp = () => { const t = Date.now(); return `${t}.${sign(t)}`; };

// For views: res.locals.bot = { stamp, siteKey }
function locals(req, res, next) { res.locals.bot = { stamp: stamp(), siteKey: SITE_KEY && TS_SECRET ? SITE_KEY : '' }; next(); }

async function turnstile(req) {
  if (!SITE_KEY || !TS_SECRET) return true;
  const token = String(req.body['cf-turnstile-response'] || '');
  if (!token) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: TS_SECRET, response: token, remoteip: req.ip || '' }),
      signal: AbortSignal.timeout(6000),
    });
    const d = await r.json();
    return !!d.success;
  } catch (e) { console.error('turnstile:', e.message); return false; }
}

// Returns null when the submission looks human, otherwise a short reason (for logs).
async function check(req) {
  if (String(req.body.website || '').trim()) return 'honeypot';
  const [t, sig] = String(req.body._ts || '').split('.');
  const age = Date.now() - Number(t);
  if (!t || !sig || sig.length !== 32 || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(sign(t)))) return 'stamp';
  if (!(age >= MIN_MS)) return 'too-fast';
  if (age > MAX_MS) return 'expired';
  if (!(await turnstile(req))) return 'turnstile';
  return null;
}
const MESSAGE = "We couldn't confirm you're a person. Please wait a few seconds, complete the check if one is shown, and submit again.";

module.exports = { locals, check, MESSAGE, enabled: () => !!(SITE_KEY && TS_SECRET) };
