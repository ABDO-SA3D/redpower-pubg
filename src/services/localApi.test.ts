import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createManagedAccount,
  createServerReview,
  deleteManagedAccount,
  loginLocalAccount,
  registerLocalAccount,
  shouldUseLocalApi,
  updateManagedAccountRole,
  updateServerOrderStatus,
} from './localApi.ts';

test('shouldUseLocalApi disables /api calls on static-only hosts without VITE_API_BASE_URL', () => {
  assert.equal(shouldUseLocalApi({ hostname: 'redpowe.app' }), false);
  assert.equal(shouldUseLocalApi({ hostname: 'www.redpowe.app' }), false);
  assert.equal(shouldUseLocalApi({ hostname: 'user.github.io' }), false);
  assert.equal(shouldUseLocalApi({ hostname: 'redpower.web.app' }), false);
  assert.equal(shouldUseLocalApi({ hostname: 'redpower.firebaseapp.com' }), false);
  assert.equal(shouldUseLocalApi({ hostname: 'redpower.pages.dev' }), false);
  assert.equal(shouldUseLocalApi({ hostname: 'localhost', staticHostFlag: 'true' }), false);
});

test('shouldUseLocalApi enables /api calls on localhost, Node servers, or when VITE_API_BASE_URL is configured', () => {
  assert.equal(shouldUseLocalApi({ hostname: 'localhost' }), true);
  assert.equal(shouldUseLocalApi({ hostname: '127.0.0.1' }), true);
  assert.equal(shouldUseLocalApi({ hostname: 'redpower-app.run.app' }), true);
  assert.equal(
    shouldUseLocalApi({
      hostname: 'redpowe.app',
      staticHostFlag: 'true',
      apiBaseUrl: 'https://api.redpowe.app',
    }),
    true,
  );
});

test('static-host mutations reject cleanly in Node/static mode without firing network calls', async () => {
  // In Node (no window), isLocalBackendAvailable() is false
  assert.equal(await updateServerOrderStatus('RP-1001', 'completed', ''), null);
  await assert.rejects(() => registerLocalAccount({ name: 'Test', email: 'a@b.com', password: 'secret' }));
  await assert.rejects(() => loginLocalAccount({ email: 'a@b.com', password: 'secret' }));
  await assert.rejects(() =>
    createServerReview({
      nameAr: 'عميل',
      cityAr: 'مصر',
      packAr: '60 UC',
      deliveryMinutes: 10,
      commentAr: 'خدمة ممتازة جدا',
      rating: 5,
    }),
  );
  await assert.rejects(() =>
    createManagedAccount({ name: 'Admin', email: 'a@b.com', password: 'secret', role: 'customer' }),
  );
  await assert.rejects(() => deleteManagedAccount('uid-1'));
  await assert.rejects(() => updateManagedAccountRole('uid-1', 'admin'));
});

test('GitHub Pages custom domain CNAME and Firebase config remain aligned for redpowe.app', () => {
  const root = path.resolve(import.meta.dirname, '..', '..');
  const cname = fs.readFileSync(path.join(root, 'public', 'CNAME'), 'utf8').trim();
  assert.equal(cname, 'redpowe.app');

  const fbConfig = JSON.parse(fs.readFileSync(path.join(root, 'firebase-applet-config.json'), 'utf8')) as {
    projectId: string;
  };
  assert.equal(fbConfig.projectId, 'red-power-pubg');

  const fbClient = fs.readFileSync(path.join(root, 'src', 'lib', 'firebase.ts'), 'utf8');
  assert.match(fbClient, /ACTIVE_FIRESTORE_DATABASE_ID\s*=\s*[\s\S]*'\(default\)'/);

  const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'deploy-pages.yml'), 'utf8');
  assert.match(workflow, /VITE_STATIC_HOST:\s*"true"/);
  assert.match(workflow, /touch dist\/\.nojekyll/);
  assert.match(workflow, /cp dist\/index\.html dist\/404\.html/);
  assert.doesNotMatch(workflow, /\bnpm ci\b/);
});
