// Automated tests run in the CI pipeline (node --test)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../server');

let server;
let base;

before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test('GET /health returns UP', async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
  assert.strictEqual((await res.json()).status, 'UP');
});

test('home page renders', async () => {
  const res = await fetch(base);
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /Vote Cats/);
});

test('voting increments the count', async () => {
  const res = await fetch(`${base}/vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ animal: 'dogs' }),
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual((await res.json()).dogs, 1);
});

test('invalid vote is rejected', async () => {
  const res = await fetch(`${base}/vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ animal: 'fish' }),
  });
  assert.strictEqual(res.status, 400);
});

test('metrics endpoint exposes Prometheus metrics', async () => {
  const res = await fetch(`${base}/metrics`);
  assert.match(await res.text(), /http_requests_total/);
});

test('home page shows the total votes', async () => {
  const res = await fetch(base);
  assert.match(await res.text(), /Total votes: <b>\d+<\/b>/);
});
