const express = require('express');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Branch = require('../models/Branch');
const Post = require('../models/Post');
const Review = require('../models/Review');
const Message = require('../models/Message');
const Settings = require('../models/Settings');

const router = express.Router();

const SORTS = {
  popular: { bestseller: -1, reviewCount: -1, sortOrder: 1 },
  newest: { isNew: -1, createdAt: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  rating: { rating: -1 },
};

router.get('/categories', async (_req, res, next) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ sortOrder: 1 }).lean(),
      Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    ]);
    const bySlug = Object.fromEntries(counts.map((c) => [c._id, c.count]));
    res.json(
      categories.map((c) => ({
        ...c,
        count: bySlug[c.slug] || 0,
        href: `shop.html?category=${encodeURIComponent(c.slug)}`,
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const { category, q, sort = 'popular', limit, bestseller, isNew } = req.query;
    const filter = {};
    if (category && category !== 'all') filter.category = category;
    if (bestseller === 'true') filter.bestseller = true;
    if (isNew === 'true') filter.isNew = true;
    if (q) {
      const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { tagline: rx }, { description: rx }, { frame: rx }];
    }

    const max = Math.min(Number(limit) || 60, 100);
    const products = await Product.find(filter)
      .sort(SORTS[sort] || SORTS.popular)
      .limit(max)
      .lean();

    res.json(products);
  } catch (err) {
    next(err);
  }
});

router.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug }).lean();
    if (!product) return res.status(404).json({ error: 'محصول پیدا نشد.' });
    const [reviews, related] = await Promise.all([
      Review.find({ productSlug: product.slug }).sort({ createdAt: -1 }).limit(8).lean(),
      Product.find({ category: product.category, slug: { $ne: product.slug } }).limit(4).lean(),
    ]);
    res.json({ product, reviews, related });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const doc = await Settings.findOne({ key: 'site' }).lean();
    res.json(doc || {});
  } catch (err) {
    next(err);
  }
});

router.get('/branches', async (_req, res, next) => {
  try {
    const branches = await Branch.find().sort({ sortOrder: 1 }).lean();
    res.json(branches);
  } catch (err) {
    next(err);
  }
});

router.get('/posts', async (_req, res, next) => {
  try {
    const posts = await Post.find().sort({ publishedAt: -1 }).lean();
    res.json(posts);
  } catch (err) {
    next(err);
  }
});

router.get('/posts/:slug', async (req, res, next) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug }).lean();
    if (!post) return res.status(404).json({ error: 'مقاله پیدا نشد.' });
    res.json(post);
  } catch (err) {
    next(err);
  }
});

router.get('/reviews', async (req, res, next) => {
  try {
    const filter = req.query.product ? { productSlug: req.query.product } : {};
    const reviews = await Review.find(filter).sort({ createdAt: -1 }).limit(20).lean();
    res.json(reviews);
  } catch (err) {
    next(err);
  }
});

router.post('/newsletter', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return res.status(400).json({ error: 'ایمیل معتبر نیست.' });
    }
    const existing = await Message.findOne({ kind: 'newsletter', email }).lean();
    if (existing) return res.json({ ok: true, message: 'قبلا در خبرنامه ثبت شدهاید.' });
    await Message.create({ kind: 'newsletter', email });
    res.status(201).json({ ok: true, message: 'ایمیل شما در خبرنامه ثبت شد.' });
  } catch (err) {
    next(err);
  }
});

router.post('/contact', async (req, res, next) => {
  try {
    const { name = '', email = '', phone = '', body = '' } = req.body || {};
    if (!name.trim() || !body.trim()) {
      return res.status(400).json({ error: 'نام و متن پیام لازم است.' });
    }
    const message = await Message.create({ kind: 'contact', name, email, phone, body });
    res.status(201).json({ ok: true, id: message._id, message: 'پیام شما ثبت شد.' });
  } catch (err) {
    next(err);
  }
});

router.get('/home', async (_req, res, next) => {
  try {
    const [categories, bestsellers, products, branches, posts, counts] = await Promise.all([
      Category.find().sort({ sortOrder: 1 }).lean(),
      Product.find({ bestseller: true }).sort({ reviewCount: -1 }).limit(4).lean(),
      Product.find().sort({ sortOrder: 1 }).lean(),
      Branch.find().sort({ sortOrder: 1 }).lean(),
      Post.find().sort({ publishedAt: -1 }).lean(),
      Product.aggregate([{ $group: { _id: null, products: { $sum: 1 }, reviews: { $sum: '$reviewCount' } } }]),
    ]);
    const bySlug = products.reduce((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + 1;
      return acc;
    }, {});
    res.json({
      categories: categories.map((c) => ({ ...c, count: bySlug[c.slug] || 0 })),
      bestsellers,
      products,
      branches,
      posts,
      stats: {
        products: counts[0] ? counts[0].products : products.length,
        reviews: counts[0] ? counts[0].reviews : 0,
        branches: branches.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
