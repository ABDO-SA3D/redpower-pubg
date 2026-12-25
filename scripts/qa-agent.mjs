import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const DIST_DIR = path.join(ROOT, 'dist');

const EXPECTED_SLUGS = [
  'pubg-uc-instapay-egypt',
  'pubg-uc-vodafone-cash',
  'pubg-kr-egypt',
  'pubg-royale-pass-egypt',
  'pubg-uc-prices-egypt',
];

const errors = [];
const warnings = [];

function checkFileExists(filePath, label) {
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing required file: ${label} (${filePath})`);
    return false;
  }
  return true;
}

// 1. Check sitemap.xml has no #fragments and lists all SEO pages
const sitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
if (checkFileExists(sitemapPath, 'public/sitemap.xml')) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  if (xml.includes('#')) {
    errors.push('public/sitemap.xml contains #fragment URLs which search engines ignore.');
  }
  for (const slug of EXPECTED_SLUGS) {
    if (!xml.includes(`https://redpowe.app/${slug}/`)) {
      errors.push(`public/sitemap.xml is missing SEO landing page URL: /${slug}/`);
    }
  }
}

// 2. Check each SEO landing page HTML & JSON-LD validity
const checkRoot = fs.existsSync(DIST_DIR) ? DIST_DIR : PUBLIC_DIR;
for (const slug of EXPECTED_SLUGS) {
  const pagePath = path.join(checkRoot, slug, 'index.html');
  if (!checkFileExists(pagePath, `${slug}/index.html`)) continue;

  const html = fs.readFileSync(pagePath, 'utf8');
  if (!html.includes(`rel="canonical" href="https://redpowe.app/${slug}/"`)) {
    errors.push(`${slug}/index.html missing exact canonical link.`);
  }
  if (!html.includes('dir="rtl"')) {
    errors.push(`${slug}/index.html missing dir="rtl" attribute.`);
  }
  const ldMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/i.exec(html);
  if (!ldMatch) {
    errors.push(`${slug}/index.html missing JSON-LD structured data.`);
  } else {
    try {
      JSON.parse(ldMatch[1]);
    } catch (err) {
      errors.push(`${slug}/index.html has invalid JSON-LD: ${err.message}`);
    }
  }
}

// 3. Check robots.txt & llms.txt & ard.json
if (checkFileExists(path.join(PUBLIC_DIR, 'robots.txt'), 'public/robots.txt')) {
  const robots = fs.readFileSync(path.join(PUBLIC_DIR, 'robots.txt'), 'utf8');
  if (!robots.includes('Sitemap: https://redpowe.app/sitemap.xml')) {
    errors.push('public/robots.txt missing Sitemap directive.');
  }
}

if (checkFileExists(path.join(PUBLIC_DIR, '.well-known', 'ard.json'), 'public/.well-known/ard.json')) {
  try {
    JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, '.well-known', 'ard.json'), 'utf8'));
  } catch (err) {
    errors.push(`Invalid public/.well-known/ard.json: ${err.message}`);
  }
}

if (errors.length > 0) {
  console.error(`[QA Agent] FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `[QA Agent] PASSED all SEO, Sitemap, JSON-LD, and Discovery integrity checks (${EXPECTED_SLUGS.length} landing pages verified in ${path.basename(checkRoot)}/).`,
);
if (warnings.length > 0) {
  for (const w of warnings) console.warn(`  [warn] ${w}`);
}
