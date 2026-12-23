import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldUseLocalApi } from './localApi.ts';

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
