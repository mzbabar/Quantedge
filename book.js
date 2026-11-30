// "GMAT Quant Mastery" e-book store: Stripe Checkout (guest), order fulfillment, and per-buyer watermarked PDFs.
//
// Env vars (Vercel → Settings → Environment Variables):
//   STRIPE_SECRET_KEY      sk_live_… (or sk_test_… while testing)            required to sell
//   STRIPE_WEBHOOK_SECRET  whsec_… from Stripe → Developers → Webhooks         recommended
//   BOOK_PRICE             price in US dollars, e.g. 39 or 29.99 (default 39). Change it in Vercel and redeploy.
//   BOOK_MAX_DOWNLOADS     downloads allowed per order (default 2)
//
// The master PDF lives in /private (never served publicly). Every download is stamped on every page with
// the buyer's email and order number, plus a faint diagonal watermark, then streamed to the buyer.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { PDFDocument, StandardFonts, rgb, degrees } = require('pdf-lib');
const db = require('./db');

// Price in cents, from BOOK_PRICE (dollars). Invalid values fall back to $39 so checkout never breaks.
const PRICE = (() => {
  const raw = String(process.env.BOOK_PRICE || '').replace(/[$,\s]/g, '');
  if (/^\d+(\.\d{1,2})?$/.test(raw) && parseFloat(raw) >= 1) return Math.round(parseFloat(raw) * 100);
  if (raw) console.error(`BOOK_PRICE "${process.env.BOOK_PRICE}" is not a valid dollar amount; using $39.`);
  return 3900;
})();
const MAX_DL = Math.max(1, parseInt(process.env.BOOK_MAX_DOWNLOADS || '2', 10) || 2);
const FINAL_SALE = `Digital product: all sales are final and non-refundable. Your personalized PDF can be downloaded ${MAX_DL} times.`;
const SECRET = process.env.SESSION_SECRET || 'dev-only-secret-change-me';
const TITLE = 'GMAT Quant Mastery';
const priceLabel = () => '$' + (PRICE % 100 ? (PRICE / 100).toFixed(2) : PRICE / 100);
const enabled = () => !!process.env.STRIPE_SECRET_KEY;

// ---------- Stripe REST (no SDK) ----------
function form(obj, prefix = '', out = []) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v === undefined || v === null) continue;
    if (typeof v === 'object') form(v, key, out); else out.push([key, String(v)]);
  }
  return out;
}
async function stripe(method, endpoint, params) {
  const r = await fetch('https://api.stripe.com/v1/' + endpoint, {
    method, signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params ? new URLSearchParams(form(params)) : undefined,
  });
  const d = await r.json();
  if (!r.ok) throw new Error(`Stripe ${r.status}: ${d.error && d.error.message}`);
  return d;
}
async function createCheckout({ base, email, userId }) {
  const s = await stripe('POST', 'checkout/sessions', {
    mode: 'payment',
    line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: PRICE,
      product_data: { name: `${TITLE} (PDF e-book)`, description: '16 lessons, 338 original questions with full solutions, 4 full GMAT Quant mock exams. Instant download, personalized to you.' } } } },
    customer_email: email || undefined,
    customer_creation: 'if_required',
    allow_promotion_codes: 'true',
    custom_text: { submit: { message: FINAL_SALE } },
    success_url: `${base}/book/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/book?canceled=1`,
    metadata: { product: 'gmat-quant-mastery', userId: userId || '' },
    payment_intent_data: { metadata: { product: 'gmat-quant-mastery' } },
  });
  return s.url;
}
const getSession = (id) => stripe('GET', 'checkout/sessions/' + encodeURIComponent(id));

// Stripe signs webhooks: header "t=…,v1=…"; signature = HMAC-SHA256(secret, `${t}.${rawBody}`).
function verifyWebhook(raw, header) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const parts = Object.fromEntries(String(header).split(',').map(x => x.split('=')).map(([k, ...v]) => [k, v.join('=')]));
  const sigs = String(header).split(',').filter(x => x.startsWith('v1=')).map(x => x.slice(3));
  const t = parts.t;
  if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
  return sigs.some(s => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}

// ---------- orders ----------
const sign = (orderId) => crypto.createHmac('sha256', SECRET).update('book:' + orderId).digest('hex').slice(0, 32);
const downloadPath = (order) => `/book/download/${order.id}/${sign(order.id)}`;
const validSig = (orderId, sig) => { const e = sign(orderId); return typeof sig === 'string' && sig.length === e.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(e)); };

// Idempotent: the webhook and the success page may both call this for the same session.
async function fulfill(session) {
  if (!session || session.payment_status !== 'paid' || (session.metadata && session.metadata.product !== 'gmat-quant-mastery')) return { order: null, created: false };
  const id = 'ord_' + crypto.createHash('sha256').update(session.id).digest('hex').slice(0, 20);
  const existing = await db.get('orders', id);
  if (existing) return { order: existing, created: false };
  const email = String((session.customer_details && session.customer_details.email) || session.customer_email || '').toLowerCase().slice(0, 200);
  try {
    const order = await db.insert('orders', { id, sessionId: session.id, product: 'gmat-quant-mastery', email,
      name: String((session.customer_details && session.customer_details.name) || '').slice(0, 100),
      amount: session.amount_total, currency: session.currency, status: 'paid', downloads: 0,
      userId: (session.metadata && session.metadata.userId) || null, createdAt: db.now() });
    return { order, created: true };
  } catch (e) { // the webhook and the success page raced: the other one created it
    const again = await db.get('orders', id);
    if (again) return { order: again, created: false };
    throw e;
  }
}

// ---------- watermarking ----------
let masterBytes = null;
const ascii = (s) => String(s).replace(/[^\x20-\x7E]/g, '?');
async function watermarked(order) {
  // Literal path so Vercel's file tracer bundles /private with the function.
  if (!masterBytes) masterBytes = fs.readFileSync(path.join(__dirname, 'private', 'gmat-quant-mastery.pdf'));
  const doc = await PDFDocument.load(masterBytes, { updateMetadata: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const email = ascii(order.email), short = order.id.slice(4, 12).toUpperCase();
  const date = new Date(order.createdAt).toISOString().slice(0, 10);
  const line = `Licensed to ${email}  |  Order ${short}  |  ${date}  |  Personal use only. Sharing is prohibited.`;
  doc.getPages().forEach((pg, i) => {
    const { width, height } = pg.getSize();
    pg.drawText(line, { x: 58, y: 14, size: 6.5, font, color: rgb(0.6, 0.54, 0.42) });
    const w = bold.widthOfTextAtSize(email, 26);
    pg.drawText(email, { x: width / 2 - (w / 2) * Math.cos(Math.PI / 5), y: height / 2 - (w / 2) * Math.sin(Math.PI / 5), size: 26, font: bold, color: rgb(0.45, 0.45, 0.5), opacity: 0.05, rotate: degrees(36) });
    if (i === 1) { // license page: name the licensee clearly
      pg.drawRectangle({ x: 58, y: 70, width: width - 116, height: 46, color: rgb(0.97, 0.93, 0.83) });
      pg.drawText('This copy is licensed to:', { x: 70, y: 98, size: 9, font, color: rgb(0.35, 0.3, 0.2) });
      pg.drawText(`${email}   (order ${short}, ${date})`, { x: 70, y: 82, size: 11, font: bold, color: rgb(0.05, 0.12, 0.23) });
    }
  });
  doc.setTitle(`${TITLE} (licensed to ${email})`); doc.setAuthor('MZB Academy'); doc.setSubject(`Licensed to ${email}, order ${order.id}`);
  doc.setKeywords(['GMAT', 'Quant', order.id]); doc.setProducer('MZB Academy'); doc.setCreator('MZB Academy');
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}

module.exports = { enabled, PRICE, priceLabel, MAX_DL, FINAL_SALE, TITLE, createCheckout, getSession, verifyWebhook, fulfill, watermarked, downloadPath, validSig };
