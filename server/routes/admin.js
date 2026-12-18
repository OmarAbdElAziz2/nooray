const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Branch = require('../models/Branch');
const Post = require('../models/Post');
const Settings = require('../models/Settings');
const User = require('../models/User');
const Message = require('../models/Message');
const Review = require('../models/Review');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAdmin);

/* ------------------------------------------------------------------ *
 * stats + orders
 * ------------------------------------------------------------------ */
router.get('/stats', async (_req, res, next) => {
  try {
    const [orders, products, customers, messages, reviews] = await Promise.all([
      Order.find().sort({ createdAt: -1 }).lean(),
      Product.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Message.countDocuments(),
      Review.countDocuments(),
    ]);
    const revenue = orders.filter((o) => o.status !== 'canceled').reduce((sum, o) => sum + o.total, 0);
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
    if (!allowed.includes(status)) return res.status(400).json({ error: 'الحالة غير صحيحة.' });
    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true }).lean();
    if (!order) return res.status(404).json({ error: 'الطلب غير موجود.' });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.delete('/orders/:id', async (req, res, next) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id).lean();
    if (!order) return res.status(404).json({ error: 'الطلب غير موجود.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ *
 * messages
 * ------------------------------------------------------------------ */
router.get('/messages', async (_req, res, next) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

router.patch('/messages/:id', async (req, res, next) => {
  try {
    const message = await Message.findByIdAndUpdate(
      req.params.id,
      { handled: req.body.handled !== false },
      { new: true }
    ).lean();
    if (!message) return res.status(404).json({ error: 'الرسالة غير موجودة.' });
    res.json(message);
  } catch (err) {
    next(err);
  }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    const message = await Message.findByIdAndDelete(req.params.id).lean();
    if (!message) return res.status(404).json({ error: 'الرسالة غير موجودة.' });
    res.json({ ok: true });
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

/* ------------------------------------------------------------------ *
 * editable content: products, categories, branches, posts, reviews
 * ------------------------------------------------------------------ */
const MODELS = { products: Product, categories: Category, branches: Branch, posts: Post, reviews: Review };
const SLUGGED = new Set(['products', 'categories', 'posts']);
const LABELS = {
  products: 'المنتج',
  categories: 'التصنيف',
  branches: 'الفرع',
  posts: 'المقال',
  reviews: 'التقييم',
};
const FIELDS = {
  products: ['slug', 'name', 'tagline', 'category', 'price', 'oldPrice', 'rating', 'reviewCount', 'badge', 'colors', 'lens', 'frame', 'gender', 'stock', 'bestseller', 'isNew', 'description', 'features', 'images', 'sortOrder'],
  categories: ['slug', 'name', 'caption', 'image', 'sortOrder'],
  branches: ['name', 'city', 'address', 'phone', 'hours', 'mapUrl', 'sortOrder'],
  posts: ['slug', 'title', 'excerpt', 'body', 'image', 'tag', 'readMinutes', 'featured', 'publishedAt'],
  reviews: ['productSlug', 'author', 'rating', 'title', 'body', 'verified'],
};
const NUMBERS = new Set(['price', 'oldPrice', 'rating', 'reviewCount', 'stock', 'sortOrder', 'readMinutes']);
const LISTS = new Set(['colors', 'features', 'images']);
const BOOLEANS = new Set(['bestseller', 'isNew', 'featured', 'verified']);
const FIELD_LABELS = {
  name: 'الاسم',
  title: 'العنوان',
  category: 'التصنيف',
  price: 'السعر',
  images: 'الصور',
  city: 'المدينة',
  address: 'العنوان',
  phone: 'الهاتف',
  excerpt: 'الملخص',
  productSlug: 'المنتج',
  author: 'اسم الكاتب',
  body: 'النص',
};

const REQUIRED = {
  products: ['name', 'category', 'price', 'images'],
  categories: ['name'],
  branches: ['name', 'city', 'address', 'phone'],
  posts: ['title', 'excerpt'],
  reviews: ['productSlug', 'author', 'body'],
};

const slugify = (v) =>
  String(v || '')
    .trim()
    .toLowerCase()
    .replace(/[\\/]+/g, '-')
    .replace(/\s+/g, '-');

const toList = (v) =>
  Array.isArray(v)
    ? v.map((x) => String(x).trim()).filter(Boolean)
    : String(v == null ? '' : v)
        .split(/[,،\n]/)
        .map((x) => x.trim())
        .filter(Boolean);

function pickBody(name, body) {
  const out = {};
  for (const f of FIELDS[name]) {
    if (!(f in body)) continue;
    const v = body[f];
    if (NUMBERS.has(f)) {
      if (v === '' || v === null) continue;
      const n = Number(v);
      if (Number.isNaN(n)) {
        const e = new Error(`«${FIELD_LABELS[f] || f}» يجب أن يكون رقمًا.`);
        e.status = 400;
        throw e;
      }
      out[f] = n;
    } else if (LISTS.has(f)) {
      out[f] = toList(v);
    } else if (BOOLEANS.has(f)) {
      out[f] = v === true || v === 'true' || v === 'on' || v === 1;
    } else {
      out[f] = String(v).trim();
    }
  }
  return out;
}

async function findDoc(name, id) {
  const Model = MODELS[name];
  if (SLUGGED.has(name)) return Model.findOne({ slug: id });
  if (!mongoose.isValidObjectId(id)) return null;
  return Model.findById(id);
}

router.get('/:collection', async (req, res, next) => {
  try {
    const name = req.params.collection;
    if (!MODELS[name]) return res.status(404).json({ error: 'هذا المسار غير موجود.' });
    const list = await MODELS[name].find().sort({ sortOrder: 1, createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.post('/:collection', async (req, res, next) => {
  try {
    const name = req.params.collection;
    if (!MODELS[name]) return res.status(404).json({ error: 'هذا المسار غير موجود.' });
    const data = pickBody(name, req.body || {});
    for (const f of REQUIRED[name]) {
      const v = data[f];
      if (v == null || v === '' || (Array.isArray(v) && !v.length) || (NUMBERS.has(f) && !(Number(v) > 0))) {
        return res.status(400).json({ error: `«${FIELD_LABELS[f] || f}» مطلوب.` });
      }
    }
    if (name === 'products') {
      const cat = await Category.findOne({ slug: data.category });
      if (!cat) return res.status(400).json({ error: 'لا يوجد تصنيف بهذا العنوان.' });
    }
    if (name === 'reviews') {
      const product = await Product.findOne({ slug: data.productSlug });
      if (!product) return res.status(400).json({ error: 'لا يوجد منتج بهذا العنوان.' });
    }
    if (SLUGGED.has(name)) {
      const base = data.slug || slugify(data.name || data.title);
      let slug = base;
      let i = 2;
      while (await MODELS[name].exists({ slug })) slug = `${base}-${i++}`;
      data.slug = slug;
    }
    const doc = await MODELS[name].create(data);
    res.status(201).json(doc.toObject());
  } catch (err) {
    next(err);
  }
});

router.patch('/:collection/:id', async (req, res, next) => {
  try {
    const name = req.params.collection;
    if (!MODELS[name]) return res.status(404).json({ error: 'هذا المسار غير موجود.' });
    const doc = await findDoc(name, req.params.id);
    if (!doc) return res.status(404).json({ error: `${LABELS[name]} پیدا نشد.` });
    const data = pickBody(name, req.body || {});
    if (name === 'products' && data.category) {
      const cat = await Category.findOne({ slug: data.category });
      if (!cat) return res.status(400).json({ error: 'لا يوجد تصنيف بهذا العنوان.' });
    }
    if (name === 'products' && 'images' in data && !data.images.length) {
      return res.status(400).json({ error: 'المنتج يحتاج صورة واحدة على الأقل.' });
    }
    if (SLUGGED.has(name) && data.slug && data.slug !== doc.slug) {
      const clash = await MODELS[name].exists({ slug: data.slug, _id: { $ne: doc._id } });
      if (clash) return res.status(400).json({ error: 'هذا العنوان مستخدم من قبل.' });
    }
    Object.assign(doc, data);
    await doc.save();
    res.json(doc.toObject());
  } catch (err) {
    next(err);
  }
});

router.delete('/:collection/:id', async (req, res, next) => {
  try {
    const name = req.params.collection;
    if (!MODELS[name]) return res.status(404).json({ error: 'هذا المسار غير موجود.' });
    const doc = await findDoc(name, req.params.id);
    if (!doc) return res.status(404).json({ error: `${LABELS[name]} پیدا نشد.` });
    if (name === 'categories') {
      const used = await Product.countDocuments({ category: doc.slug });
      if (used) {
        return res.status(400).json({ error: 'هذا التصنيف لا يزال يحتوي منتجات. انقل منتجاته أو احذفها أولًا.' });
      }
    }
    if (name === 'products') await Review.deleteMany({ productSlug: doc.slug });
    await doc.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------------------------ *
 * site settings
 * ------------------------------------------------------------------ */
const SETTING_FIELDS = ['brandName', 'brandNameAr', 'tagline', 'phone', 'phoneHref', 'email', 'address', 'hours', 'instagram', 'telegram', 'whatsapp'];

router.get('/settings', async (_req, res, next) => {
  try {
    const doc = await Settings.findOne({ key: 'site' }).lean();
    res.json(doc || {});
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', async (req, res, next) => {
  try {
    const patch = {};
    for (const f of SETTING_FIELDS) if (f in (req.body || {})) patch[f] = String(req.body[f] == null ? '' : req.body[f]).trim();
    const current = (await Settings.findOne({ key: 'site' }).lean()) || {};
    const merged = { ...current, ...patch };
    if (!merged.brandNameAr || !merged.phone || !merged.address) {
      return res.status(400).json({ error: 'اسم المتجر والهاتف والعنوان مطلوبة.' });
    }
    if (merged.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(merged.email)) {
      return res.status(400).json({ error: 'البريد الإلكتروني غير صحيح.' });
    }
    const doc = await Settings.findOneAndUpdate({ key: 'site' }, { $set: merged }, { new: true, upsert: true }).lean();
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
