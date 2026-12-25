import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

test('public/llms.txt is valid Markdown conforming to llms.txt audit rules', () => {
  const llmsPath = path.join(ROOT, 'public', 'llms.txt');
  assert.equal(fs.existsSync(llmsPath), true, 'public/llms.txt must exist');

  const content = fs.readFileSync(llmsPath, 'utf8').trim();
  assert.ok(content.length >= 50, 'llms.txt must be at least 50 characters');
  assert.equal(/^\s*<!doctype|^\s*<html/i.test(content), false, 'llms.txt must not be HTML');
  assert.match(content, /^#\s+\S+/m, 'llms.txt must contain an H1 heading');
  assert.match(content, /\[[^\]]+\]\(https?:\/\/[^)]+\)/, 'llms.txt must contain at least one Markdown link');
});

test('public/.well-known/ard.json is a valid ARD v1.0 JSON manifest', () => {
  const ardPath = path.join(ROOT, 'public', '.well-known', 'ard.json');
  assert.equal(fs.existsSync(ardPath), true, 'public/.well-known/ard.json must exist');

  const raw = fs.readFileSync(ardPath, 'utf8');
  assert.equal(/^\s*<!doctype|^\s*<html/i.test(raw), false, 'ard.json must not be HTML');

  const manifest = JSON.parse(raw) as {
    specVersion?: string;
    host?: { displayName?: string; url?: string };
    entries?: Array<{
      identifier?: string;
      displayName?: string;
      type?: string;
      url?: string;
      inline?: unknown;
      representativeQueries?: string[];
    }>;
  };

  assert.equal(manifest.specVersion, '1.0');
  assert.ok(manifest.host?.displayName && manifest.host?.url?.startsWith('https://'));
  assert.ok(Array.isArray(manifest.entries) && manifest.entries.length >= 1, 'ARD must have at least one entry');

  for (const entry of manifest.entries) {
    assert.match(entry.identifier || '', /^urn:air:[a-z0-9.-]+:[a-z0-9._-]+:[a-z0-9._-]+$/i);
    assert.ok(entry.displayName && entry.displayName.length > 0);
    assert.ok(entry.type && entry.type.includes('/'));
    assert.ok(Boolean(entry.url) !== Boolean(entry.inline), 'Entry must specify url or inline, mutually exclusive');
    assert.ok(
      Array.isArray(entry.representativeQueries) &&
        entry.representativeQueries.length >= 2 &&
        entry.representativeQueries.length <= 5,
      'representativeQueries should have 2 to 5 entries'
    );
  }
});

test('robots.txt, index.html, and firebase.json expose ARD and llms.txt properly', () => {
  const robots = fs.readFileSync(path.join(ROOT, 'public', 'robots.txt'), 'utf8');
  assert.match(robots, /^Sitemap:\s+https:\/\/redpowe\.app\/sitemap\.xml$/m);
  assert.equal(/^Agentmap:/m.test(robots), false, 'robots.txt must not use non-standard Agentmap directive that Google Search Console flags');

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(indexHtml, /<link\s+rel="ard"\s+href="\/\.well-known\/ard\.json"/i);

  const firebaseJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8')) as {
    hosting?: {
      ignore?: string[];
      headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
  };

  assert.ok(
    firebaseJson.hosting?.ignore?.includes('!**/.well-known/**'),
    'firebase.json must not ignore .well-known dotfiles'
  );
  const sources = (firebaseJson.hosting?.headers || []).map((h) => h.source);
  assert.ok(sources.includes('/llms.txt'), 'firebase.json should set headers for /llms.txt');
  assert.ok(sources.includes('/.well-known/ard.json'), 'firebase.json should set headers for /.well-known/ard.json');
});
