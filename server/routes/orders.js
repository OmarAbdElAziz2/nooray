const express = require('express');
const Product = require('../models/Product');
const Order = require('../models/Order');

const router = express.Router();

const FREE_SHIPPING_FROM = 2000000;
const SHIPPING_COST = 65000;

function makeOrderNumber() {
  const year = 1405;
  const n = Math.floor(1000 + Math.random() * 9000);
  return `NR-${year}-${n}`;
}

router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {};
    const customer = body.customer || {};
    const items = Array.isArray(body.items) ? body.items : [];

    if (!items.length) return res.status(400).json({ error: 'سبد خرید خالی است.' });
    if (!String(customer.name || '').trim()) return res.status(400).json({ error: 'نام گیرنده لازم است.' });
    if (!/^0?9\d{9}$/.test(String(customer.phone || '').replace(/\s/g, ''))) {
      return res.status(400).json({ error: 'شماره موبایل معتبر نیست.' });
    }
    if (!String(customer.city || '').trim()) return res.status(400).json({ error: 'شهر لازم است.' });
    if (!String(customer.address || '').trim()) return res.status(400).json({ error: 'نشانی لازم است.' });

    const slugs = items.map((i) => i.slug);
    const products = await Product.find({ slug: { $in: slugs } }).lean();
    const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));

    const normalized = [];
    for (const item of items) {
      const product = bySlug[item.slug];
      if (!product) return res.status(400).json({ error: `محصول ${item.slug} موجود نیست.` });
      const qty = Math.max(1, Math.min(Number(item.qty) || 1, 10));
      normalized.push({
        slug: product.slug,
        name: product.name,
        price: product.price,
        qty,
        image: (product.images && product.images[0]) || '',
      });
    }

    const subtotal = normalized.reduce((sum, i) => sum + i.price * i.qty, 0);
    const shipping =
      body.shippingMethod === 'pickup' ? 0 : subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST;
    const total = subtotal + shipping;

    const order = await Order.create({
      orderNumber: makeOrderNumber(),
      user: req.user ? req.user._id : null,
      customer: {
        name: String(customer.name).trim(),
        phone: String(customer.phone).replace(/\s/g, ''),
        email: String(customer.email || '').trim(),
        city: String(customer.city).trim(),
        address: String(customer.address).trim(),
        postalCode: String(customer.postalCode || '').trim(),
        note: String(customer.note || '').trim(),
      },
      items: normalized,
      subtotal,
      shipping,
      total,
      shippingMethod: body.shippingMethod === 'pickup' ? 'pickup' : 'post',
      paymentMethod: body.paymentMethod === 'cod' ? 'cod' : 'online',
      status: 'pending',
    });

    res.status(201).json({
      ok: true,
      order: {
        id: order._id,
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.status,
        createdAt: order.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/track/:orderNumber', async (req, res, next) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber }).lean();
    if (!order) return res.status(404).json({ error: 'سفارش پیدا نشد.' });
    res.json({
      orderNumber: order.orderNumber,
      status: order.status,
      total: order.total,
      createdAt: order.createdAt,
      items: order.items,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
