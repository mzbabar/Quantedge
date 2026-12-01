// SEO + AI-crawler support: per-page titles/descriptions, canonical URLs, index rules,
// Open Graph / Twitter cards, JSON-LD structured data, robots.txt, sitemap.xml and llms.txt.
const QUIZ = require('./quiz-data');
const TEST = require('./test-data');
const LEARN = require('./learn');

// Set SITE_URL in Vercel to your live address (e.g. https://mzbacademy.com) so canonical links,
// the sitemap and share previews always point to one domain. Falls back to the request's host.
// The brand used in titles, structured data and AI files. (A SITE_NAME in Vercel is kept only as an alternate name.)
const BRAND = 'MZB Academy';
const IS_PREVIEW = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production';
const BUILD_DATE = new Date().toISOString().slice(0, 10);

const FAQ = [
  ['How many math questions are on the GMAT?', 'The Quantitative Reasoning section has 21 Problem Solving questions in 45 minutes. Data Insights (20 questions) also uses math skills, especially Data Sufficiency and table and graph questions.'],
  ['Can I use a calculator on GMAT Quant?', 'No. A calculator is not allowed on the Quantitative Reasoning section. An on-screen calculator is available only in Data Insights, so we train fast mental math and estimation.'],
  ['What topics does GMAT Quant cover?', 'Arithmetic and number properties, algebra (including coordinate geometry), word problems such as rates, work, mixtures, percents and interest, and statistics, counting and probability. Plane geometry is no longer tested.'],
  ['How is the GMAT Quant section scored?', 'The Quant section is scored from 60 to 90, and the total GMAT score ranges from 205 to 805. All three sections count equally toward the total.'],
  ['Is the free session really free?', "Yes. It's a 30-minute 1-on-1 Zoom call with no payment details and no obligation to join the bootcamp."],
  ['How do I schedule my bootcamp sessions?', "During your free class, you'll get the option to set up your bootcamp sessions. We'll pick class times that fit your schedule and test date."],
  ['What if I miss a live class?', 'The practice sets and class materials are posted to your secure student dashboard, and you can send your tutor questions there between classes.'],
  ['When should I start preparing?', 'Ideally 6 to 10 weeks before your test date, so you finish the bootcamp with time left for full-length practice tests.'],
  ['Do you offer online GMAT tutoring?', 'Yes. Start with a free 30-minute 1-on-1 Zoom call with your tutor, then join the 4-week live small-group bootcamp if it fits your goals.'],
  ['What GMAT score do I need for MBA admissions?', 'It depends on your schools. Check each program\'s class profile for its median GMAT score and aim at or above it. Our free study plan turns your goal into a Quant target.'],
  ['Should I take the GMAT or the GRE for an MBA?', 'Most business schools accept both. The GMAT is the business-school standard, has no essay and lets you choose the section order. Check each school\'s requirements before you decide.'],
];

// Questions about tutoring, shown on /coaching (and in its FAQPage structured data).
const COACH_FAQ = [
  ['Do you offer online GMAT tutoring?', 'Yes. Everything is online on Zoom. You start with a free 30-minute 1-on-1 call with your tutor to set your target and plan, then join the 4-week live bootcamp in a small group if it is the right fit.'],
  ['What happens on the free 1-on-1 call?', 'Your tutor reviews your study plan and practice results, works through a few timed GMAT math questions with you, and helps you decide whether to self-study or join the bootcamp. There is no payment and no obligation.'],
  ['Who is GMAT tutoring for?', 'Students who have plateaued, have a test date within about 8 weeks, need a large Quant score jump for their target MBA programs, or simply want structure and someone to answer their questions.'],
  ['Do you tutor GMAT Verbal and Data Insights?', 'We specialize in GMAT math: the Quantitative Reasoning section and the math skills used in Data Insights.'],
  ['How is the bootcamp different from private tutoring?', 'The bootcamp follows a set 4-week curriculum in a small group, with weekly timed practice sets and ask-the-tutor support between classes, at a lower cost than private sessions.'],
];

// Public pages that should be indexed, with their search titles and descriptions.
const PAGES = {
  '/': {
    title: 'GMAT Math Prep & Online GMAT Tutoring | MZB Academy',
    description: 'GMAT math (Quant) exam prep for MBA applicants: a free study plan with your target score, free lessons and practice tests, a self-study book, and online GMAT tutoring with a live bootcamp.',
    priority: '1.0', changefreq: 'weekly',
  },
  '/practice-test': {
    title: 'Free GMAT Math Practice Test (Quant, 21 Questions) | MZB Academy',
    description: 'Take a free, timed GMAT math practice test for the GMAT Focus Quant section: 21 questions in 45 minutes with real test rules, a score estimate, topic breakdown, pacing chart and solutions.',
    priority: '0.9', changefreq: 'monthly',
  },
  '/plan': {
    title: 'Free GMAT Study Plan for Your MBA Goals | MZB Academy',
    description: 'Answer 6 quick questions about your target GMAT score, MBA programs and test date. See the Quant score to aim for, your gap, your timeline and the prep path we recommend.',
    priority: '0.9', changefreq: 'monthly',
  },
  '/guide': {
    title: 'Free GMAT Math Study Guide (PDF Playbook) | MZB Academy',
    description: 'A free, 20-page GMAT Focus Quant playbook: how the section works, a pacing plan, the 8 concepts that show up most, worked examples and a 2-week study plan.',
    priority: '0.8', changefreq: 'monthly',
  },
  '/book': {
    title: 'GMAT Math Prep Book (PDF): GMAT Quant Mastery | MZB Academy',
    description: 'The complete GMAT math prep book: 16 in-depth Quant lessons, 338 original questions with solutions, 96 common mistakes explained and 4 mock exams. Instant PDF.',
    priority: '0.9', changefreq: 'monthly',
  },
  '/coaching': {
    title: 'Online GMAT Tutoring: Free 1-on-1 Call & Bootcamp | MZB Academy',
    description: 'Online GMAT math tutoring: a free 30-minute 1-on-1 call with your tutor to plan your prep, then a small-group 4-week live bootcamp on Zoom with timed practice and tutor support.',
    priority: '0.9', changefreq: 'monthly',
  },
  '/tools': {
    title: 'Free GMAT Prep Tools: Practice Test & Study Plan | MZB Academy',
    description: 'Free GMAT math prep resources: a 2-minute study plan, the GMAT Quant Playbook PDF, a 12-question score check and a full 21-question practice test.',
    priority: '0.8', changefreq: 'monthly',
  },
  '/contact': { title: 'Contact MZB Academy | GMAT Tutoring & Prep', description: 'Questions about GMAT tutoring, the free 1-on-1 call or the 4-week bootcamp? Send us a message and we will reply by email.', priority: '0.4', changefreq: 'yearly' },
  '/privacy': { title: 'Privacy Policy | MZB Academy', description: 'How MZB Academy collects, uses and protects your information.', priority: '0.2', changefreq: 'yearly' },
  '/terms': { title: 'Terms of Use | MZB Academy', description: 'The terms for using the MZB Academy website, practice tests and GMAT Quant courses.', priority: '0.2', changefreq: 'yearly' },
  '/quiz': {
    title: 'Free GMAT Math Quiz: 12-Question Score Check | MZB Academy',
    description: 'Check your GMAT Quant level in about 25 minutes. 12 GMAT-style questions with a practice score range, your weak topics and step-by-step solutions. Free, just your name and email.',
    priority: '0.8', changefreq: 'monthly',
  },
};
Object.assign(PAGES, LEARN.pages());

// Anything under these paths is private or thin, so it's kept out of search and AI indexes.
const PRIVATE = ['/book/sample', '/gate', '/book/success', '/book/download/', '/guide/thanks', '/plan/', '/admin', '/dashboard', '/login', '/register', '/free', '/practice-test/', '/quiz/', '/enroll', '/questions', '/free-session', '/logout'];
const isPrivate = (p) => PRIVATE.some(x => (x.endsWith('/') ? p.startsWith(x) : p === x || p.startsWith(x + '/')));

function baseUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  const proto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0];
  return `${proto}://${req.get('x-forwarded-host') || req.get('host')}`;
}

function orgLd(base, site) {
  return {
    '@type': 'EducationalOrganization', '@id': `${base}/#org`, name: BRAND, url: `${base}/`,
    alternateName: [...new Set(['MZB Academy QuantEdge', process.env.SITE_NAME].filter(n => n && n !== BRAND))],
    areaServed: 'Worldwide', contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: site.contactEmail, availableLanguage: 'English' },
    logo: { '@type': 'ImageObject', url: `${base}/brand/mzb-academy-logo.png`, width: 800, height: 634 },
    image: `${base}/brand/og-image.png`, slogan: 'Math Mastery · Test Prep',
    description: 'Online GMAT math (Quantitative Reasoning) prep for MBA applicants: free lessons, study plans and practice tests, the GMAT Quant Mastery self-study book, and online GMAT tutoring with a live small-group bootcamp on Zoom.',
    email: site.contactEmail, knowsAbout: ['GMAT', 'GMAT math', 'GMAT Focus Edition', 'GMAT Quantitative Reasoning', 'GMAT prep', 'GMAT tutoring', 'Test prep', 'MBA admissions', 'Business school admissions', 'GMAT vs GRE', 'Number properties', 'Algebra', 'Word problems', 'Statistics', 'Probability', 'Test preparation', 'Mathematics'],
  };
}

function pageLd(path, base, site) {
  const org = { '@id': `${base}/#org` };
  const graph = [orgLd(base, site), { '@type': 'WebSite', '@id': `${base}/#website`, url: `${base}/`, name: BRAND, alternateName: 'MZB Academy GMAT Prep', publisher: org, inLanguage: 'en' }];
  const price = String(site.bootcampPrice || '').replace(/[^0-9.]/g, '');
  if (path === '/book') {
    graph.push({
      '@type': 'Book', '@id': `${base}/book#book`, name: 'GMAT Quant Mastery', bookFormat: 'https://schema.org/EBook', inLanguage: 'en', numberOfPages: 184, bookEdition: 'Expanded edition, GMAT Focus 2027–2028',
      author: org, publisher: org, url: `${base}/book`, image: `${base}/brand/og-image.png`,
      description: 'A complete GMAT Focus Quantitative Reasoning prep book: 16 in-depth lessons, 338 original questions with full solutions, 96 common mistakes explained with how to avoid them, and 4 full mock exams.',
      offers: { '@type': 'Offer', price: (require('./book').PRICE / 100).toFixed(2), priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: `${base}/book` },
    });
  }
  if (path === '/') {
    graph.push({
      '@type': 'Course', '@id': `${base}/#bootcamp`, name: 'GMAT Quant Bootcamp (4 weeks, live on Zoom)',
      description: 'A 4-week live online course covering every GMAT Focus Quantitative Reasoning topic: arithmetic and number properties, algebra, word problems, and statistics, counting and probability, with timed practice and no-calculator strategies.',
      provider: org, educationalLevel: 'Graduate admissions test preparation', inLanguage: 'en',
      teaches: ['GMAT Quantitative Reasoning', 'Number properties', 'Algebra', 'Word problems', 'Statistics and probability', 'Test pacing'],
      offers: price ? { '@type': 'Offer', price, priceCurrency: 'USD', category: 'Paid', availability: 'https://schema.org/InStock', url: `${base}/#bootcamp` } : undefined,
      hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', location: { '@type': 'VirtualLocation', url: `${base}/` }, courseSchedule: { '@type': 'Schedule', duration: 'PT1H', repeatFrequency: 'P1W', repeatCount: 8 }, courseWorkload: 'P4W' },
    });
    graph.push({ '@type': 'FAQPage', '@id': `${base}/#faq`, mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  }
  if (path === '/learn' || path.startsWith('/learn/')) graph.push(...LEARN.jsonld(path, base, org));
  const crumb = { '/coaching': 'Online GMAT tutoring', '/book': 'GMAT Quant Mastery book', '/tools': 'Free GMAT prep tools', '/guide': 'GMAT Quant Playbook', '/plan': 'Free GMAT study plan' }[path];
  if (crumb) graph.push({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/` }, { '@type': 'ListItem', position: 2, name: crumb, item: `${base}${path}` }] });
  if (path === '/coaching') {
    graph.push({
      '@type': 'Service', '@id': `${base}/coaching#service`, name: 'Online GMAT tutoring', serviceType: 'GMAT tutoring and test prep',
      description: 'Online GMAT math (Quantitative Reasoning) tutoring: a free 30-minute 1-on-1 call with a tutor, then a 4-week live small-group bootcamp on Zoom.',
      provider: org, areaServed: 'Worldwide', availableChannel: { '@type': 'ServiceChannel', serviceUrl: `${base}/coaching` }, audience: { '@type': 'Audience', audienceType: 'MBA and business school applicants' },
      hasOfferCatalog: { '@type': 'OfferCatalog', name: 'GMAT coaching', itemListElement: [
        { '@type': 'Offer', name: 'Free 1-on-1 GMAT tutoring call (30 minutes)', price: '0', priceCurrency: 'USD', url: `${base}/coaching` },
        ...(price ? [{ '@type': 'Offer', name: '4-week live GMAT Quant bootcamp', price, priceCurrency: 'USD', url: `${base}/coaching#bootcamp` }] : []),
      ] },
    });
    graph.push({ '@type': 'FAQPage', '@id': `${base}/coaching#faq`, mainEntity: COACH_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  }
  if (path === '/quiz' || path === '/practice-test') {
    const isTest = path === '/practice-test';
    graph.push({
      '@type': 'Quiz', '@id': `${base}${path}#quiz`, name: isTest ? 'Full-length GMAT Quant practice test' : 'GMAT Quant score check',
      description: PAGES[path].description, url: `${base}${path}`, provider: org, isAccessibleForFree: true, inLanguage: 'en',
      educationalLevel: 'Graduate admissions test preparation', timeRequired: isTest ? 'PT45M' : 'PT25M',
      about: { '@type': 'Thing', name: 'GMAT Quantitative Reasoning' },
      educationalAlignment: { '@type': 'AlignmentObject', alignmentType: 'educationalSubject', targetName: 'GMAT Focus Edition: Quantitative Reasoning' },
      numberOfQuestions: isTest ? TEST.length : QUIZ.length,
    });
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/` },
      { '@type': 'ListItem', position: 2, name: isTest ? 'Practice test' : 'Quant score check', item: `${base}${path}` },
    ] });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

// Middleware: puts everything the <head> needs into res.locals, and sends X-Robots-Tag for private pages.
function seoLocals(site) {
  return (req, res, next) => {
    const base = baseUrl(req);
    const page = PAGES[req.path];
    const noindex = IS_PREVIEW || !page || isPrivate(req.path);
    res.locals.seo = {
      base, canonical: `${base}${req.path === '/' ? '/' : req.path}`,
      title: page ? page.title : null, description: page ? page.description : 'Live GMAT Quant coaching on Zoom from MZB Academy.',
      robots: noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1',
      indexable: !noindex, jsonld: page ? pageLd(req.path, base, site) : null,
      ogType: page && page.article ? 'article' : 'website',
      markdown: page && (req.path === '/learn' || page.article) ? `${base}${req.path}.md` : null,
    };
    if (noindex) res.set('X-Robots-Tag', 'noindex, nofollow');
    next();
  };
}

// AI and search crawlers we explicitly welcome on public pages. Private paths are closed to everyone.
const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', // OpenAI: training, ChatGPT search, user-requested fetches
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User', // Anthropic
  'PerplexityBot', 'Perplexity-User', // Perplexity
  'Google-Extended', 'Applebot', 'Applebot-Extended', // Gemini / Apple Intelligence usage tokens
  'meta-externalagent', 'meta-externalfetcher', 'Amazonbot', 'DuckAssistBot', 'MistralAI-User', 'CCBot',
];

// IndexNow: tells Bing, Yandex, Seznam and Naver (and through Bing, ChatGPT search and Copilot) about new or
// changed pages right away. Set INDEXNOW_KEY in Vercel to any 32-character letters-and-numbers string.
const INDEXNOW_KEY = (process.env.INDEXNOW_KEY || '').replace(/[^a-zA-Z0-9-]/g, '');
async function indexNow(base) {
  if (!INDEXNOW_KEY) return { ok: false, msg: 'Set INDEXNOW_KEY in Vercel first.' };
  const urlList = Object.keys(PAGES).map(p => base + p);
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(base).host, key: INDEXNOW_KEY, keyLocation: `${base}/${INDEXNOW_KEY}.txt`, urlList }),
  });
  return { ok: r.status === 200 || r.status === 202, msg: `IndexNow answered ${r.status} for ${urlList.length} pages.` };
}

function routes(app, site) {
  if (INDEXNOW_KEY) app.get(`/${INDEXNOW_KEY}.txt`, (req, res) => res.type('text/plain').send(INDEXNOW_KEY));
  app.get('/robots.txt', (req, res) => {
    const base = baseUrl(req);
    res.type('text/plain').set('Cache-Control', 'public, max-age=3600');
    if (IS_PREVIEW) return res.send('User-agent: *\nDisallow: /\n');
    const disallow = ['/book/success', '/book/download/', '/guide/thanks/', '/plan/', '/admin', '/dashboard', '/login', '/register', '/free', '/practice-test/', '/quiz/result/'].map(p => `Disallow: ${p}`).join('\n');
    res.send([
      '# MZB Academy: search engines and AI assistants are welcome on public pages.',
      'User-agent: *', 'Allow: /', disallow, '',
      '# AI crawlers (named explicitly so the policy is unambiguous)',
      ...AI_BOTS.map(b => `User-agent: ${b}`), 'Allow: /', disallow, '',
      `Sitemap: ${base}/sitemap.xml`, '',
    ].join('\n'));
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = baseUrl(req);
    const urls = Object.entries(PAGES).map(([p, m]) =>
      `  <url><loc>${base}${p}</loc><lastmod>${m.lastmod || BUILD_DATE}</lastmod><changefreq>${m.changefreq}</changefreq><priority>${m.priority}</priority></url>`).join('\n');
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  // llms.txt: a plain-language summary for AI assistants and agents (llmstxt.org format).
  app.get('/llms.txt', (req, res) => {
    const base = baseUrl(req);
    res.type('text/plain; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send(`# ${BRAND}

> ${BRAND} ("Math Mastery · Test Prep") is an online GMAT math prep and GMAT tutoring service for MBA applicants. It helps students prepare for the GMAT Focus Quantitative Reasoning section three ways: free tools (a 2-minute GMAT study plan, free GMAT math lessons, a 12-question score check and a full-length practice test), the GMAT Quant Mastery self-study PDF book (${require('./book').priceLabel()}), and online coaching on Zoom (a free 30-minute 1-on-1 call with a tutor, then a 4-week live small-group bootcamp, ${site.bootcampPrice}).

Use this site for: GMAT math / GMAT Quant help, online GMAT tutoring, GMAT exam prep and study plans, GMAT practice questions, and guidance on GMAT scores for MBA admissions, MBA application timelines and GMAT vs GRE.

## Key pages
- [Home: GMAT math prep and online GMAT tutoring](${base}/): the three paths (free study plan, self-study book, coaching), the bootcamp curriculum and price, FAQ.
- [Online GMAT tutoring](${base}/coaching): free 1-on-1 call with a tutor, then a 4-week live small-group bootcamp on Zoom.
- [Free GMAT study plan](${base}/plan): a 2-minute quiz that shows the Quant score to aim for, the gap, and a recommended path.
- [Free GMAT math practice test](${base}/practice-test): 21 questions, 45 minutes, real test rules. Free account required.
- [Free GMAT math score check](${base}/quiz): 12 timed questions with a practice score range, weak topics and step-by-step solutions. Free; asks only for a name and email.
- [Free GMAT prep tools](${base}/tools): study plan, Playbook PDF, score check, full practice test.
- [Free GMAT Quant Playbook (PDF)](${base}/guide): a self-study guide with a pacing plan, core concepts and a 2-week study plan.
- [GMAT Quant Mastery (PDF book)](${base}/book): 184 pages: 16 in-depth lessons with worked solutions (each with "why it works" and "the trap"), 96 common mistakes and how to avoid them, 338 original questions and 4 full mock exams.
- [Learn GMAT math (free lessons and MBA admissions guides)](${base}/learn): Markdown index ${base}/learn.md; full text of every lesson: ${base}/llms-full.txt
${LEARN.ARTICLES.map(a => `  - [${a.title}](${base}${a.path}.md): ${a.description}`).join('\n')}
- [Book a free 1-on-1 GMAT tutoring call](${base}/free): set your goal and plan with a tutor; set up bootcamp sessions if it is the right fit.

## GMAT Quant facts (GMAT Focus Edition)
- 21 Problem Solving questions in 45 minutes (about 2 minutes 8 seconds each); no calculator.
- Topics: arithmetic and number properties, algebra, word problems, statistics, counting and probability. Plane geometry was removed; Data Sufficiency moved to Data Insights.
- Quant section score 60 to 90; total GMAT score 205 to 805.

## 4-week GMAT Quant bootcamp (${site.bootcampPrice})
- Week 1: number properties, arithmetic, mental math shortcuts
- Week 2: algebra, inequalities, functions, exponents and roots
- Week 3: word problems (rates, work, mixtures, percents, ratios)
- Week 4: statistics, counting and probability, full timed sections, pacing plan
- 8 live Zoom classes, weekly timed practice sets with solutions, ask-the-tutor support.

## FAQ
${FAQ.map(([q, a]) => `- **${q}** ${a}`).join('\n')}

## Contact
- Email: ${site.contactEmail}

GMAT is a trademark of GMAC. ${BRAND} is not affiliated with or endorsed by GMAC.
`);
  });
}

module.exports = { seoLocals, routes, FAQ, COACH_FAQ, PAGES, BUILD_DATE, baseUrl, indexNow, INDEXNOW_ON: !!INDEXNOW_KEY };
