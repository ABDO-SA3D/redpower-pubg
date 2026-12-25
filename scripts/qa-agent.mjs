import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');

const errors = [];

function checkFileExists(filePath, label) {
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing required file: ${label}`);
    return false;
  }
  return true;
}

if (checkFileExists(path.join(PUBLIC_DIR, 'sitemap.xml'), 'public/sitemap.xml')) {
  const xml = fs.readFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), 'utf8');
  if (!xml.includes('https://redpowe.app/')) {
    errors.push('public/sitemap.xml missing root URL https://redpowe.app/');
  }
}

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

if (checkFileExists(path.join(ROOT, 'index.html'), 'index.html')) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (!html.includes('application/ld+json')) {
    errors.push('index.html missing JSON-LD structured data.');
  }
}

if (errors.length > 0) {
  console.error(`[QA Agent] FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('[QA Agent] PASSED all storefront SEO, Sitemap, JSON-LD, and Discovery integrity checks.');
