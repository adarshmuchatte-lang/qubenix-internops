const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
process.env.NODE_ENV = 'test';
const app = require('../server');

let server;
let baseUrl;
before(async () => {
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('health endpoint reports the API is available', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.success, true);
  assert.equal(payload.status, 'ok');
});

test('unknown endpoint returns a structured 404', async () => {
  const response = await fetch(`${baseUrl}/api/does-not-exist`);
  const payload = await response.json();
  assert.equal(response.status, 404);
  assert.equal(payload.success, false);
  assert.equal(payload.message, 'Endpoint not found.');
});

test('admin-only routes reject anonymous requests', async () => {
  for (const endpoint of ['/api/dashboard', '/api/interns', '/api/tasks']) {
    const response = await fetch(`${baseUrl}${endpoint}`);
    const payload = await response.json();
    assert.equal(response.status, 401, `${endpoint} should reject an anonymous request`);
    assert.equal(payload.success, false);
  }
});

test('login validates input before attempting database lookup', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email', password: '' })
  });
  const payload = await response.json();
  assert.equal(response.status, 400);
  assert.equal(payload.success, false);
  assert.equal(payload.message, 'Enter a valid email and password.');
});
