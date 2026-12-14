// Cats vs Dogs voting web application
// Config comes from environment variables (ConfigMap / Secret in Kubernetes).
const express = require('express');
const client = require('prom-client');

const APP_VERSION = process.env.APP_VERSION || 'v1';
const APP_TITLE = process.env.APP_TITLE || 'Cats vs Dogs';
const THEME_COLOR = process.env.THEME_COLOR || '#4f46e5';
const ENVIRONMENT = process.env.ENVIRONMENT || 'development';
const DB_USER = process.env.DB_USER || '';
const DB_PASSWORD = process.env.DB_PASSWORD || '';

function createApp() {
  const app = express();
  const votes = { cats: 0, dogs: 0 };

  // ---- Prometheus metrics ----
  const register = new client.Registry();
  client.collectDefaultMetrics({ register });
  const httpRequests = new client.Counter({
    name: 'http_requests_total',
    help: 'Total HTTP requests',
    labelNames: ['method', 'route', 'status'],
    registers: [register],
  });
  const voteCounter = new client.Counter({
    name: 'catsvsdogs_votes_total',
    help: 'Total votes cast',
    labelNames: ['animal'],
    registers: [register],
  });

  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());
  app.use((req, res, next) => {
    res.on('finish', () => {
      const route = req.route ? req.route.path : req.path;
      httpRequests.inc({ method: req.method, route, status: res.statusCode });
    });
    next();
  });

  const page = () => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${APP_TITLE}</title>
<style>
 body{font-family:Segoe UI,Arial,sans-serif;background:#f8fafc;margin:0;text-align:center}
 header{background:${THEME_COLOR};color:#fff;padding:24px}
 .row{display:flex;justify-content:center;gap:40px;margin:40px}
 .card{background:#fff;border-radius:12px;box-shadow:0 2px 8px #0002;padding:24px;width:220px}
 .emoji{font-size:80px} button{font-size:18px;padding:8px 24px;border:0;border-radius:6px;background:${THEME_COLOR};color:#fff;cursor:pointer}
 .count{font-size:32px;font-weight:bold;margin:12px} footer{color:#64748b;font-size:14px}
</style></head>
<body><header><h1>${APP_TITLE}</h1><div>Version <b>${APP_VERSION}</b> &middot; Environment: ${ENVIRONMENT}</div></header>
<div class="row">
 <form class="card" method="post" action="/vote"><div class="emoji">🐱</div><div class="count">${votes.cats}</div>
  <input type="hidden" name="animal" value="cats"><button>Vote Cats</button></form>
 <form class="card" method="post" action="/vote"><div class="emoji">🐶</div><div class="count">${votes.dogs}</div>
  <input type="hidden" name="animal" value="dogs"><button>Vote Dogs</button></form>
</div>
<p>Total votes: <b>${votes.cats + votes.dogs}</b> &middot; Leading: <b>${votes.cats === votes.dogs ? 'Tie' : votes.cats > votes.dogs ? 'Cats' : 'Dogs'}</b></p>
<footer>Served by pod: ${process.env.HOSTNAME || 'local'} &middot; DB credentials loaded from Secret: ${DB_USER && DB_PASSWORD ? 'yes (user=' + DB_USER + ')' : 'no'}</footer>
</body></html>`;

  app.get('/', (req, res) => res.send(page()));

  app.post('/vote', (req, res) => {
    const animal = req.body.animal;
    if (!['cats', 'dogs'].includes(animal)) return res.status(400).json({ error: 'animal must be cats or dogs' });
    votes[animal] += 1;
    voteCounter.inc({ animal });
    if (req.is('application/json')) return res.json(votes);
    res.redirect('/');
  });

  app.get('/api/votes', (req, res) => res.json(votes));
  app.get('/health', (req, res) => res.json({ status: 'UP', version: APP_VERSION }));
  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });

  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  const server = createApp().listen(port, () => console.log(`${APP_TITLE} ${APP_VERSION} listening on port ${port}`));
  // Graceful shutdown so Kubernetes rolling updates terminate old pods quickly
  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.on(sig, () => {
      console.log(`${sig} received, shutting down`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 5000).unref();
    });
  }
}

module.exports = { createApp };
