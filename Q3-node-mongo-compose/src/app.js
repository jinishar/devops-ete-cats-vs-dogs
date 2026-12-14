// Pet Adoption Board - Express app, data stored in MongoDB
const express = require('express');

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function createApp(db) {
  const app = express();
  const pets = db.collection('pets');
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  // optional ?type=Cat or ?type=Dog filter
  const typeFilter = (req) => (['Cat', 'Dog'].includes(req.query.type) ? { type: req.query.type } : {});

  app.get('/', async (req, res) => {
    const all = await pets.find({}).sort({ createdAt: -1 }).toArray();
    const list = all.filter((p) => !req.query.type || p.type === req.query.type);
    const cats = all.filter((p) => p.type === 'Cat').length;
    const dogs = all.filter((p) => p.type === 'Dog').length;
    const rows = list
      .map((p) => `<tr><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.type)}</td><td>${escapeHtml(p.age)}</td></tr>`)
      .join('');
    res.send(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Pet Adoption Board</title>
<style>body{font-family:Arial,sans-serif;max-width:720px;margin:30px auto}table{border-collapse:collapse;width:100%}
td,th{border:1px solid #ccc;padding:6px;text-align:left}th{background:#eee}form{margin:16px 0}</style></head>
<body><h1>Pet Adoption Board</h1><p>Pets waiting for a home: <b>${all.length}</b> (Cats: ${cats}, Dogs: ${dogs})</p>
<p>Show: <a href="/">All</a> | <a href="/?type=Cat">Cats</a> | <a href="/?type=Dog">Dogs</a></p>
<form method="post" action="/pets"><input name="name" placeholder="Name" required>
<select name="type"><option>Cat</option><option>Dog</option></select>
<input name="age" placeholder="Age (years)" required><button>Add pet</button></form>
<table><tr><th>Name</th><th>Type</th><th>Age</th></tr>${rows}</table>
<p style="color:#777;font-size:13px">Served by container ${escapeHtml(process.env.HOSTNAME || 'local')}</p></body></html>`);
  });

  app.get('/api/pets', async (req, res) => {
    res.json(await pets.find(typeFilter(req), { projection: { _id: 0 } }).toArray());
  });

  app.post('/pets', async (req, res) => {
    const { name, type, age } = req.body;
    if (!name || !type || !age) return res.status(400).json({ error: 'name, type and age are required' });
    await pets.insertOne({ name, type, age, createdAt: new Date() });
    if (req.is('application/json')) return res.status(201).json({ name, type, age });
    res.redirect('/');
  });

  app.get('/health', async (req, res) => {
    try {
      await db.command({ ping: 1 });
      res.json({ status: 'UP', database: 'connected' });
    } catch (e) {
      res.status(503).json({ status: 'DOWN', database: 'disconnected' });
    }
  });

  return app;
}

module.exports = { createApp };
