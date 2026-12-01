// GMAT Quant learning hub (/learn): pillar guides and topic lessons written for the searches students make
// ("GMAT quant formulas", "GMAT probability questions", "how long to study for GMAT" ...).
// Each article is served as an HTML page for people and as Markdown (/learn/<slug>.md) for AI agents,
// and all of them are bundled into /llms-full.txt.
const MD = require('./learn-md');

const PUBLISHED = '2026-11-30';
const UPDATED = process.env.LEARN_UPDATED || PUBLISHED; // bump when articles change
const GROUPS = { guide: 'GMAT math guides', mba: 'MBA admissions and test choice', topic: 'GMAT math topic lessons' };

const ARTICLES = [...require('./learn-guides'), ...require('./learn-mba'), ...require('./learn-topics')].map(a => {
  const { html, toc } = MD.toHtml(a.body);
  const words = MD.plain(a.body).split(' ').length;
  return { ...a, path: `/learn/${a.slug}`, html, toc, words, minutes: Math.max(3, Math.round(words / 220)) };
});
const BY_SLUG = Object.fromEntries(ARTICLES.map(a => [a.slug, a]));

const INDEX = {
  title: 'Learn GMAT Math: Free Lessons, Formulas and Study Plans',
  seoTitle: 'Free GMAT Math Lessons, Formulas & Study Plans | MZB Academy',
  description: 'Free GMAT math (Quant) lessons with worked examples, a formula sheet, study plans, and guides to MBA admissions, application timelines, GMAT vs GRE and GMAT tutoring.',
};

// Entries merged into seo.js PAGES (titles, descriptions and sitemap).
function pages() {
  const out = { '/learn': { title: INDEX.seoTitle, description: INDEX.description, priority: '0.9', changefreq: 'weekly' } };
  for (const a of ARTICLES) out[a.path] = { title: `${a.seoTitle} | MZB Academy`.length <= 66 ? `${a.seoTitle} | MZB Academy` : a.seoTitle, description: a.description, priority: a.group === 'topic' ? '0.7' : '0.8', changefreq: 'monthly', lastmod: UPDATED, article: true };
  return out;
}

// Structured data for /learn pages (added to the @graph built in seo.js).
function jsonld(path, base, org) {
  const crumbs = [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/` }, { '@type': 'ListItem', position: 2, name: 'Learn GMAT math', item: `${base}/learn` }];
  if (path === '/learn') {
    return [
      { '@type': 'CollectionPage', '@id': `${base}/learn#page`, url: `${base}/learn`, name: INDEX.title, description: INDEX.description, publisher: org, inLanguage: 'en', about: { '@type': 'Thing', name: 'GMAT Quantitative Reasoning' } },
      { '@type': 'ItemList', itemListElement: ARTICLES.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}${a.path}`, name: a.title })) },
      { '@type': 'BreadcrumbList', itemListElement: crumbs },
    ];
  }
  const a = BY_SLUG[path.replace('/learn/', '')];
  if (!a) return [];
  const g = [{
    '@type': a.group === 'topic' ? ['Article', 'LearningResource'] : 'Article', '@id': `${base}${a.path}#article`,
    headline: a.title, description: a.description, url: `${base}${a.path}`, mainEntityOfPage: `${base}${a.path}`,
    datePublished: PUBLISHED, dateModified: UPDATED, author: org, publisher: org, image: `${base}/brand/og-image.png`,
    inLanguage: 'en', wordCount: a.words, timeRequired: `PT${a.minutes}M`, keywords: a.keywords.join(', '), isAccessibleForFree: true,
    about: { '@type': 'Thing', name: 'GMAT Quantitative Reasoning' },
    ...(a.group === 'topic' ? { learningResourceType: 'Lesson', educationalLevel: 'Graduate admissions test preparation', teaches: a.title.split(':')[0].replace('GMAT ', ''), educationalAlignment: { '@type': 'AlignmentObject', alignmentType: 'educationalSubject', targetName: 'GMAT Focus Edition: Quantitative Reasoning' } } : {}),
  }, { '@type': 'BreadcrumbList', itemListElement: [...crumbs, { '@type': 'ListItem', position: 3, name: a.title, item: `${base}${a.path}` }] }];
  if (a.faq && a.faq.length) g.push({ '@type': 'FAQPage', '@id': `${base}${a.path}#faq`, mainEntity: a.faq.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: ans } })) });
  return g;
}

// Markdown version of an article, with absolute links, for AI agents.
function markdown(a, base) {
  const abs = (s) => s.replace(/\]\(\//g, `](${base}/`);
  return `# ${a.title}\n\n> ${a.description}\n\nSource: ${base}${a.path} · Updated ${UPDATED} · MZB Academy\n${abs(a.body)}\n${a.faq && a.faq.length ? '\n## FAQ\n\n' + a.faq.map(([q, ans]) => `**${q}**\n${ans}\n`).join('\n') : ''}`;
}

function routes(app, site) {
  const base = (req) => require('./seo').baseUrl(req);
  app.get('/learn', (req, res) => res.render('learn-index', { title: INDEX.title, index: INDEX, groups: GROUPS, articles: ARTICLES }));
  app.get('/learn.md', (req, res) => {
    const b = base(req);
    res.type('text/markdown; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send(`# ${INDEX.title}\n\n> ${INDEX.description}\n\n${Object.entries(GROUPS).map(([k, label]) => `## ${label}\n\n${ARTICLES.filter(a => a.group === k).map(a => `- [${a.title}](${b}${a.path}.md): ${a.description}`).join('\n')}`).join('\n\n')}\n`);
  });
  app.get('/learn/:slug.md', (req, res, next) => {
    const a = BY_SLUG[req.params.slug];
    if (!a) return next();
    res.type('text/markdown; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send(markdown(a, base(req)));
  });
  app.get('/learn/:slug', (req, res, next) => {
    const a = BY_SLUG[req.params.slug];
    if (!a) return next();
    const related = (a.related || []).map(s => BY_SLUG[s]).filter(Boolean);
    res.render('learn-article', { title: a.title, a, related, updated: UPDATED, groups: GROUPS });
  });
  app.get('/llms-full.txt', (req, res) => {
    const b = base(req);
    res.type('text/plain; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send(
      `# MZB Academy: GMAT math lessons and MBA admissions guides (full text)\n\n> Free GMAT Focus math (Quant) lessons and MBA admissions guides by MZB Academy. Index: ${b}/llms.txt\n\n` +
      ARTICLES.map(a => markdown(a, b)).join('\n\n---\n\n') +
      `\n\n---\n\nGMAT is a trademark of GMAC. MZB Academy is not affiliated with or endorsed by GMAC.\n`);
  });
}

module.exports = { ARTICLES, BY_SLUG, GROUPS, INDEX, UPDATED, pages, jsonld, routes, markdown };
