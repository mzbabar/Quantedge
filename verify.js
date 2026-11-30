// Email checks:
//  - domainOk(email): rejects addresses whose domain can't receive mail (no MX/A record), e.g. "jo@gmial.con".
//    If DNS itself isn't working, every address is allowed, so a DNS outage never blocks real people.
//  - Verification links: a random token is emailed; only its SHA-256 hash is stored. Links expire after 48 hours.
const crypto = require('crypto');
const dns = require('dns').promises;

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'ETIMEOUT' })), ms));
const lookup = (fn, host) => Promise.race([fn(host), timeout(2500)]);
let dnsOk = null, dnsCheckedAt = 0;
async function dnsWorks() {
  if (dnsOk !== null && Date.now() - dnsCheckedAt < 10 * 60 * 1000) return dnsOk;
  try { await lookup(dns.resolveMx, 'gmail.com'); dnsOk = true; } catch { dnsOk = false; }
  dnsCheckedAt = Date.now();
  return dnsOk;
}
const NO_DOMAIN = new Set(['ENOTFOUND', 'ENODATA', 'ESERVFAIL', 'ENONAME']);
async function domainOk(email) {
  const domain = String(email).split('@')[1] || '';
  if (!domain) return false;
  try {
    const mx = await lookup(dns.resolveMx, domain);
    if (mx.some(r => r.exchange && r.exchange !== '.')) return true;   // "." = null MX: domain accepts no mail
    if (mx.length) return false;
  } catch (e) { if (!NO_DOMAIN.has(e.code)) return true; }             // timeouts etc. → don't block
  try { await lookup(dns.resolve4, domain); return true; }               // no MX but an A record can still receive mail
  catch (e) { if (!NO_DOMAIN.has(e.code)) return true; }
  return !(await dnsWorks());                                            // domain really doesn't exist (if DNS works)
}
const BAD_DOMAIN = "That email address can't receive mail. Please check it for typos.";

const hash = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
function newToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, fields: { verifyHash: hash(token), verifyExpires: new Date(Date.now() + 48 * 3600 * 1000).toISOString(), verifySentAt: new Date().toISOString() } };
}
// Accounts created before verification existed have no emailVerified field and count as verified.
const isVerified = (u) => !!u && (u.role === 'admin' || u.emailVerified !== false);

module.exports = { domainOk, BAD_DOMAIN, hash, newToken, isVerified, _dns: dns };
