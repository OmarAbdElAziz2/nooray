require('dotenv').config();
const express = require('express');
const path = require('path');
const compression = require('compression');
const cors = require('cors');
const { connect, DB_NAME } = require('./db');
const apiRouter = require('./router');

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Standalone: the API lives at /api. Mounted in the shared service it is /api/<slug>.
app.use('/api', apiRouter);
app.get('/health', (_req, res) => res.redirect('/api/health'));

app.use(
  express.static(PUBLIC_DIR, {
    extensions: ['html'],
    maxAge: '2h',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
    },
  })
);

app.use((req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'not found' });
  res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
});

async function start() {
  try {
    await connect();
    console.log(`[db] connected to ${DB_NAME}`);
  } catch (err) {
    console.error('[db] initial connection failed:', err.message);
  }
  app.listen(PORT, () => {
    console.log(`[nooray] listening on http://localhost:${PORT}`);
  });
}

if (require.main === module) start();

module.exports = app;
