const { test } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

// small in-memory stand-in for a MongoDB database
function fakeDb() {
  const docs = [];
  const cursor = (list) => ({ sort: () => cursor(list), toArray: async () => list });
  return {
    collection: () => ({
      find: (q = {}) => cursor(docs.filter((d) => !q.type || d.type === q.type)),
      insertOne: async (d) => { docs.push(d); return { acknowledged: true }; },
    }),
    command: async () => ({ ok: 1 }),
  };
}

async function withServer(fn) {
  const server = createApp(fakeDb()).listen(0);
  await new Promise((r) => server.once('listening', r));
  try { await fn(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); }
}

test('health endpoint reports database connected', () => withServer(async (base) => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual((await res.json()).database, 'connected');
}));

test('adding a pet stores it', () => withServer(async (base) => {
  const res = await fetch(`${base}/pets`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Bruno', type: 'Dog', age: '2' }) });
  assert.strictEqual(res.status, 201);
  const list = await (await fetch(`${base}/api/pets`)).json();
  assert.strictEqual(list.length, 1);
}));

test('missing fields are rejected', () => withServer(async (base) => {
  const res = await fetch(`${base}/pets`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.strictEqual(res.status, 400);
}));

test('pets can be filtered by type', () => withServer(async (base) => {
  for (const pet of [{ name: 'Misty', type: 'Cat', age: '1' }, { name: 'Rocky', type: 'Dog', age: '4' }]) {
    await fetch(`${base}/pets`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pet) });
  }
  const cats = await (await fetch(`${base}/api/pets?type=Cat`)).json();
  assert.deepStrictEqual(cats.map((p) => p.name), ['Misty']);
  const page = await (await fetch(base)).text();
  assert.match(page, /Cats: 1, Dogs: 1/);
}));
