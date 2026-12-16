// Smoke check for Cosplay Horizons.
//
// Run after a deploy:  npm run smoke
// Or against any base: node scripts/smoke.mjs https://example.vercel.app
//
// Checks the pages and behaviors a deploy could quietly break: the
// gallery loads, old numeric addresses redirect to descriptive ones,
// page titles are specific, the sitemap lists descriptive addresses
// with image entries, security headers are present, and a bad address
// gets the branded 404 page. Exits non zero when anything fails.

const base = (process.argv[2] || 'https://www.cosplayhorizons.com').replace(
  /\/$/,
  '',
);

let failures = 0;
function check(name, ok, detail = '') {
  if (ok) {
    console.log(`PASS  ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL  ${name}${detail ? ` (${detail})` : ''}`);
  }
}

async function get(path, options = {}) {
  return fetch(`${base}${path}`, { redirect: 'manual', ...options });
}

const home = await get('/');
check('home loads', home.status === 200, `status ${home.status}`);
const homeHtml = await home.text();
const homeText = homeHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
check('home shows the gallery count', /\d+ of \d+ looks/.test(homeText));
check(
  'security header nosniff present',
  home.headers.get('x-content-type-options') === 'nosniff',
);
check(
  'security header frame options present',
  Boolean(home.headers.get('x-frame-options')),
);

const legacy = await get('/cosplay/11');
check(
  'old numeric address redirects',
  legacy.status === 308 || legacy.status === 301,
  `status ${legacy.status}`,
);
const location = legacy.headers.get('location') || '';
check(
  'redirect target is descriptive',
  location.includes('/cosplay/kamen-rider-wizard-11'),
  location,
);

const detail = await get('/cosplay/kamen-rider-wizard-11');
const detailHtml = await detail.text();
check('descriptive address loads', detail.status === 200);
check(
  'detail page has a specific title',
  detailHtml.includes('Kamen Rider Wizard cosplay by Camel438'),
);

const profile = await get('/cosplayer/camel438');
const profileHtml = await profile.text();
check('profile loads', profile.status === 200);
check(
  'profile has a specific title',
  profileHtml.includes('Camel438 cosplays'),
);

for (const path of ['/armory', '/badges', '/faq', '/cosplayers', '/submit']) {
  const res = await get(path);
  check(`${path} loads`, res.status === 200, `status ${res.status}`);
}

const sitemapRes = await get('/sitemap.xml');
const sitemap = await sitemapRes.text();
check('sitemap loads', sitemapRes.status === 200);
check(
  'sitemap uses descriptive addresses',
  sitemap.includes('/cosplay/kamen-rider-wizard-11'),
);
check(
  'sitemap has no numeric only cosplay addresses',
  !/cosplayhorizons\.com\/cosplay\/\d+/.test(sitemap),
);
const isLocal = base.includes('localhost') || base.includes('127.0.0.1');
if (isLocal) {
  // Local preview photos use relative paths, which the sitemap
  // deliberately skips. This check only means something live.
  console.log('SKIP  sitemap has image entries (local preview only)');
} else {
  check('sitemap has image entries', sitemap.includes('<image:image>'));
}

const missing = await get('/this-page-does-not-exist');
const missingHtml = await missing.text();
check('bad address is a 404', missing.status === 404, `status ${missing.status}`);
check('404 page is branded', missingHtml.includes('Page not found'));

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
