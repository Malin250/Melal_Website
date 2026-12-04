import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { CONTENT_SECURITY_POLICY, SECURITY_HEADERS, applySecurityHeaders } from '../server/securityHeaders.js';

test('static deployment and API use the same protective response headers', async () => {
  const netlify = await readFile(new URL('../netlify.toml', import.meta.url), 'utf8');
  const configuredCsp = netlify.match(/^\s*Content-Security-Policy = "(.+)"$/m)?.[1];
  assert.equal(configuredCsp, CONTENT_SECURITY_POLICY);
  assert.equal(SECURITY_HEADERS['X-Frame-Options'], 'DENY');
  assert.equal(SECURITY_HEADERS['X-Content-Type-Options'], 'nosniff');
  assert.equal(SECURITY_HEADERS['Referrer-Policy'], 'no-referrer');
  assert.equal(SECURITY_HEADERS['Cross-Origin-Opener-Policy'], 'same-origin-allow-popups');

  const headers = new Map();
  let continued = false;
  applySecurityHeaders({}, { setHeader: (name, value) => headers.set(name, value) }, () => { continued = true; });
  assert.equal(headers.get('Content-Security-Policy'), CONTENT_SECURITY_POLICY);
  assert.equal(continued, true);
});

test('content policy blocks framing and executable inline script while allowing only the fixed JSON-LD block', async () => {
  const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const inlineData = index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(inlineData, 'expected the fixed structured-data block');
  const inlineHash = createHash('sha256').update(inlineData).digest('base64');
  const scriptPolicy = CONTENT_SECURITY_POLICY.split('; ').find((directive) => directive.startsWith('script-src '));
  assert.ok(scriptPolicy?.includes(`'sha256-${inlineHash}'`));
  assert.doesNotMatch(scriptPolicy, /unsafe-inline|unsafe-eval|\*/);
  assert.match(CONTENT_SECURITY_POLICY, /frame-ancestors 'none'/);
  assert.match(CONTENT_SECURITY_POLICY, /object-src 'none'/);
  assert.match(CONTENT_SECURITY_POLICY, /upgrade-insecure-requests/);
});
