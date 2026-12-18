const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Message = require('../models/Message');
const Review = require('../models/Review');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAdmin);

router.get('/stats', async (_req, res, next) => {
  try {
    const [orders, products, customers, messages, reviews] = await Promise.all([
      Order.find().sort({ createdAt: -1 }).lean(),
      Product.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Message.countDocuments(),
      Review.countDocuments(),
    ]);
    const revenue = orders
      .filter((o) => o.status !== 'canceled')
      .reduce((sum, o) => sum + o.total, 0);
    const itemsSold = orders
      .filter((o) => o.status !== 'canceled')
      .reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.qty, 0), 0);
    const openOrders = orders.filter((o) => ['pending', 'paid', 'processing'].includes(o.status)).length;
    res.json({
      revenue,
      orders: orders.length,
      openOrders,
      itemsSold,
      products,
      customers,
      messages,
      reviews,
      averageOrder: orders.length ? Math.round(revenue / orders.length) : 0,
      recentOrders: orders.slice(0, 5),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (req, res, next) => {
  try {
    const filter = req.query.status ? { status: req.query.status } : {};
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id', async (req, res, next) => {
  try {
    const allowed = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'canceled'];
    const status = String(req.body.status || '');
    if (!allowed.includes(status)) return res.status(400).json({ error: 'وضعیت نامعتبر است.' });
    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true }).lean();
    if (!order) return res.status(404).json({ error: 'سفارش پیدا نشد.' });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (_req, res, next) => {
  try {
    const products = await Product.find().sort({ sortOrder: 1 }).lean();
    res.json(products);
  } catch (err) {
    next(err);
  }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    const patch = {};
    if (req.body.price != null) patch.price = Number(req.body.price);
    if (req.body.stock != null) patch.stock = Number(req.body.stock);
    if (req.body.badge != null) patch.badge = String(req.body.badge);
    const product = await Product.findByIdAndUpdate(req.params.id, patch, { new: true }).lean();
    if (!product) return res.status(404).json({ error: 'محصول پیدا نشد.' });
    res.json(product);
  } catch (err) {
    next(err);
  }
});

router.get('/messages', async (_req, res, next) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

router.get('/customers', async (_req, res, next) => {
  try {
    const customers = await User.find({ role: 'customer' })
      .select('name email phone createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json(customers);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
