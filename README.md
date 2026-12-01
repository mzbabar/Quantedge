# MZB Academy — website

Marketing site + student login for a GMAT Quant tutoring business.

- **Home page**: GMAT Quant section facts, free intro Zoom session, 4-week bootcamp ($349), FAQ
- **Student accounts**: email + password (bcrypt-hashed), secure signed-cookie sessions, CSRF protection, login rate limiting
- **Private student dashboard**: request the free Zoom session and see the Zoom link once confirmed; register for the bootcamp; read announcements, class links and resources from the tutor; ask the tutor questions and see replies
- **Tutor admin (`/admin`)**: schedule free sessions (add time + Zoom link), mark bootcamp students as paid/active, post announcements/resources (to everyone or to enrolled bootcamp students only), reply to questions, see the student list

Built with Node.js + Express + EJS. Data is stored in Postgres (required on Vercel); locally it falls back to a JSON file.

---

## Deploy to Vercel (about 10 minutes)

1. **Put the code on GitHub.** Create a new repository and upload this folder (everything except `node_modules`, `data`, and `.env`).
2. **Import to Vercel.** On vercel.com → **Add New… → Project** → pick the repo → **Deploy**. Vercel detects Express automatically; no build settings needed.
3. **Add a database.** In your Vercel project → **Storage** → **Create Database** → choose **Neon (Postgres)** → connect it to the project. This adds `DATABASE_URL` automatically. Tables are created on first request.
4. **Add environment variables** (Project → **Settings → Environment Variables**):

   | Name | Value |
   |---|---|
   | `SESSION_SECRET` | a long random string (e.g. from https://www.random.org/strings or `openssl rand -hex 32`) |
   | `ADMIN_EMAIL` | the email you'll use as the tutor (comma-separate for several) |
   | `CONTACT_EMAIL` | the email shown on the site |
   | `SITE_NAME` | optional, defaults to `MZB Academy` |
   | `BOOTCAMP_PRICE` | optional, defaults to `$349` |
   | `PAYMENT_LINK` | optional Stripe Payment Link (see below) |
   | `SITE_URL` | your live address, e.g. `https://mzbacademy.com` (used for canonical links, sitemap and share previews) |

5. **Redeploy** (Deployments → ⋯ → Redeploy) so the variables take effect.
6. **Create your tutor account**: open your site, click *Book free session*, and register with the `ADMIN_EMAIL` address. You'll land on `/admin`.
7. Optional: add your own domain under **Settings → Domains**.

## Taking payments (optional)

Create a **Payment Link** in Stripe for the $349 bootcamp and set it as `PAYMENT_LINK`. When a student clicks *Register for the bootcamp*, their seat is held and they're sent to Stripe with their email pre-filled. When the payment arrives, open `/admin` and set the student's enrollment to **active** — that unlocks the bootcamp-only posts on their dashboard.

Without `PAYMENT_LINK`, registration simply holds the seat and you invoice the student yourself (Zelle, PayPal, etc.).

## Day-to-day use

- **New free-session request** → `/admin` → enter the confirmed time and your Zoom link → status *scheduled* → Save. The student sees a *Join Zoom session* button.
- **Bootcamp class links / practice sets** → *Share with students*, audience *Enrolled bootcamp students only*.
- **Password resets**: there's no automated email yet; the login page tells students to email you. To reset, delete their row in Neon's SQL editor (`DELETE FROM docs WHERE collection='users' AND data->>'email'='student@x.com';`) and ask them to register again — or ask me to add email-based password reset.

## Run locally

```bash
npm install
cp .env.example .env    # then edit ADMIN_EMAIL
npm start               # http://localhost:3000
```

Without `DATABASE_URL`, data is saved to `data/db.json`. Paste your Neon `DATABASE_URL` into `.env` to use the real database locally.

## Notes

- GMAT facts on the home page (21 questions, 45 minutes, no calculator, section score 60–90, total 205–805) are from mba.com as of September 2026 — re-check if GMAC changes the exam.
- The login rate limiter is per server instance; for heavier protection enable Vercel Firewall rate-limiting rules on `/login` and `/register`.

## SEO and AI search

- Every public page (/, /practice-test, /quiz) has its own title, description, canonical link, Open Graph/Twitter preview and JSON-LD structured data (EducationalOrganization, WebSite, Course, FAQPage, Quiz, BreadcrumbList). Edit titles, descriptions and the FAQ in `seo.js`.
- Private pages (dashboard, admin, login, results, the exam itself) send `noindex`. Vercel preview deployments are `noindex` automatically.
- `/robots.txt` allows search engines and named AI crawlers (GPTBot, OAI-SearchBot, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot and more) on public pages. To stop AI *training* while staying in AI *search*, change `Allow: /` to `Disallow: /` for GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, meta-externalagent and CCBot in `seo.js`.
- `/sitemap.xml` lists the public pages; `/llms.txt` gives AI assistants a plain-language summary of the site.
- After deploying: add the site to Google Search Console and Bing Webmaster Tools (Bing also powers ChatGPT search), verify ownership, and submit `https://YOUR-DOMAIN/sitemap.xml`.

## Sales funnel (v3)
- **Study plan** (`/plan`): 6 questions → target Quant range, percentile, gap, timeline → "Create my free account & book my call" (registration is pre-filled from the plan).
- **Free Playbook** (`/guide`): name + email → download `public/downloads/mzb-gmat-quant-playbook.pdf` (16 pages, original questions).
- **Tutor profile** (`/admin#tutor`): once a name is saved, the tutor card appears in the home page hero and a "Meet your tutor" section appears. Empty = hidden.
- **Cohort** (`/admin#cohort`): start date, seats, seats taken, schedule → cohort chip, seats-left bar and sticky countdown bar. Hides itself after the start date.
- Leads table in `/admin#leads` shows both score-plan and Playbook leads.

## Email (Resend)
Set these in Vercel → Settings → Environment Variables, then redeploy:
- `RESEND_API_KEY` (required to send; without it emails are skipped and logged)
- `EMAIL_FROM` = `MZB Academy <training@mzbacademy.com>` (default; mzbacademy.com must be verified in Resend → Domains)
- `NOTIFY_EMAIL` = `training@mzbacademy.com` (default) — every site notification
- `CONTACT_EMAIL` = `support@mzbacademy.com` (default) — shown as the contact address; receives the /contact form

Notifications to training@: new account, study plan, Playbook download, free-call request, bootcamp registration, student question (reply-to = the student).
Emails to students (reply-to = support@): welcome, study plan, Playbook link, free call confirmed (when you set status "scheduled" in /admin), tutor reply.

## Sign-up protection
- Bot check on sign-up, study plan, Playbook and contact forms: hidden honeypot field + signed time stamp (rejects submissions faster than 3 s or forged). Blocked attempts appear in the admin live feed as "Bot blocked".
- Optional Cloudflare Turnstile (free "verify you are human" box): create a widget at dash.cloudflare.com → Turnstile for your domain, then set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in Vercel and redeploy.
- Email domains that can't receive mail are rejected on all forms.
- Sign-up requires a future GMAT test date (within 2 years) and a valid GMAT Focus target score (205–805, ending in 5).
- Email verification: new students get a "Confirm your email" link (expires in 48 h). Free-call booking and bootcamp registration unlock after confirming; the "New account" alert to training@ is sent only after confirmation. Accounts created before this change count as confirmed. Requires RESEND_API_KEY.

## GMAT Quant Mastery e-book (Stripe)
- Sales page `/book`; free sample at `/book/sample` (name + email required; PDF in `/private`, emailed as a signed link); master PDF in `/private` (never public).
- Checkout: Stripe Checkout (guest). Each download is watermarked on every page with the buyer's email + order number (pdf-lib), max 2 downloads per order (emailed links open a page with a Download button, so email scanners can't use them up).
- Env vars: `STRIPE_SECRET_KEY` (required), `STRIPE_WEBHOOK_SECRET` (recommended), `BOOK_PRICE` in dollars (e.g. `39` or `29.99`, default 39; redeploy after changing) and `BOOK_MAX_DOWNLOADS` (default 2).
- All sales final: shown on /book (required checkbox), on Stripe's checkout page, and in the Terms.
- Stripe webhook: Dashboard → Developers → Webhooks → Add endpoint `https://YOUR-DOMAIN/stripe/webhook`, events `checkout.session.completed` and `checkout.session.async_payment_succeeded`; copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
- Admin `/admin#orders`: sales total, downloads, resend link, revoke/restore. Buyers with an account (same email) see the book in their dashboard.


## Name + email gate
- `/book/sample` and the `/quiz` score check ask for name and email first (bot check + email-domain check). Each submission is saved as a lead (Leads table in /admin: "Book sample" / "Score check", with the quiz result) and training@ is notified. The full practice test requires a free account.


## SEO and AI-agent content (/learn)
- Free GMAT Quant lessons live at /learn: 5 guides (Quant section, formulas, study plan, tips, score scale) and 9 topic lessons with worked examples and practice questions. Content lives in learn-guides.js and learn-topics.js (Markdown). Check the math with `node scripts/check-learn.js`.
- Each lesson also has a Markdown version (/learn/<slug>.md); /learn.md, /llms.txt and /llms-full.txt are for AI assistants.
- Each lesson has Article/LearningResource, BreadcrumbList and FAQPage structured data; the sitemap lists every lesson.
- Optional Vercel variables: INDEXNOW_KEY (any 32 letters/numbers; adds an Admin button that notifies Bing and others), LEARN_UPDATED (YYYY-MM-DD, set when you edit lessons).

- Keyword pages (Nov 30): /learn/gmat-math, /learn/gmat-tutoring-vs-self-study, and MBA guides /learn/mba-admissions-gmat, /learn/mba-application-timeline, /learn/gmat-vs-gre (learn-mba.js). /coaching is the "online GMAT tutoring" page (Service + FAQPage data). Short redirect URLs: /gmat-tutoring, /gmat-tutor, /gmat-math, /mba-admissions, /gmat-vs-gre, /gmat-study-plan, /gmat-practice-test.
- The brand is always "MZB Academy" (server.js). An old SITE_NAME variable in Vercel is now only used as an alternate name in structured data; you can delete it.
