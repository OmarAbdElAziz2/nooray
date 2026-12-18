/**
 * Self-contained API router for the NOORAY service.
 *
 * The shared demo service mounts this router at /api/<slug>:
 *
 *   const express = require('express');
 *   const app = express();
 *   app.use(express.json());
 *   app.use('/api/nooray', require('./nooray/server/router'));
 *
 * It has no top-level side effects: it does not connect to Mongo and does not
 * call listen(). server/index.js is the standalone entry point.
 */
const express = require('express');
const mongoose = require('mongoose');
const { attachUser } = require('./middleware/auth');
const catalogRoutes = require('./routes/catalog');
const authRoutes = require('./routes/auth');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');

const router = express.Router();

router.use(express.json({ limit: '1mb' }));
router.use(attachUser);

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'nooray',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    dbName: process.env.DB_NAME || 'nooray',
    time: new Date().toISOString(),
  });
});

router.use(catalogRoutes);
router.use('/auth', authRoutes);
router.use('/orders', orderRoutes);
router.use('/admin', adminRoutes);

router.use((_req, res) => res.status(404).json({ error: 'این مسیر در API وجود ندارد.' }));

// eslint-disable-next-line no-unused-vars
router.use((err, _req, res, _next) => {
  console.error('[nooray api]', err.message);
  res.status(err.status || 500).json({ error: 'خطای سرور. کمی بعد دوباره تلاش کنید.' });
});

module.exports = router;
