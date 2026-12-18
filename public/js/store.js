/* NOORAY static data layer.
   Implements the same request surface as the Express API in server/routes/*,
   backed by window.NOORAY_DATA (seeded catalogue) and localStorage (orders,
   accounts, newsletter). This is what the GitHub Pages demo runs on.
   The Express + MongoDB API in server/ is the production implementation. */
(function () {
  const DATA = window.NOORAY_DATA || { products: [], categories: [], branches: [], posts: [], reviews: [] };
  const API_BASE = String(window.API_BASE || '').replace(/\/$/, '');
  const API_SLUG = window.API_SLUG || 'nooray';
  const K = {
    orders: 'nooray.orders.v1',
    users: 'nooray.users.v1',
    messages: 'nooray.messages.v1',
    seeded: 'nooray.seeded.v1',
    token: 'nooray.token',
    user: 'nooray.user',
  };

  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  const SEED_USERS = [
    {
      id: 'user-demo',
      name: 'سارا محمدی',
      email: 'demo@nooray.ir',
      phone: '09121234567',
      password: 'demo1234',
      role: 'customer',
      createdAt: '2026-11-02T09:12:00.000Z',
    },
    {
      id: 'user-admin',
      name: 'مدیر نورای',
      email: 'admin@nooray.ir',
      phone: '02122134567',
      password: 'admin1234',
      role: 'admin',
      createdAt: '2026-01-04T08:00:00.000Z',
    },
  ];

  const SEED_ORDERS = [
    {
      id: 'ord-1042',
      orderNumber: 'NR-1405-1042',
      customer: {
        name: 'سارا محمدی',
        phone: '09121234567',
        email: 'demo@nooray.ir',
        city: 'تهران',
        address: 'سعادت‌آباد، بلوار دریا، کوچه صادقی، پلاک ۱۲، واحد ۳',
        postalCode: '1998745632',
        note: 'لطفا قبل از ارسال تماس بگیرید.',
      },
      items: [{ slug: 'venus-cateye', name: 'عینک آفتابی کت‌آی ونوس', price: 2850000, qty: 1, image: 'img/p-cateye.jpg' }],
      subtotal: 2850000,
      shipping: 0,
      total: 2850000,
      paymentMethod: 'online',
      shippingMethod: 'post',
      status: 'delivered',
      createdAt: '2026-12-02T10:24:00.000Z',
      seeded: true,
    },
    {
      id: 'ord-1077',
      orderNumber: 'NR-1405-1077',
      customer: {
        name: 'امیر رضایی',
        phone: '09351112233',
        email: 'amir@example.com',
        city: 'مشهد',
        address: 'بلوار وکیل‌آباد، نبش صدف، برج آسمان، طبقه ۷',
        postalCode: '9177654321',
        note: '',
      },
      items: [
        { slug: 'argo-aviator', name: 'عینک آفتابی خلبانی آرگو', price: 3250000, qty: 1, image: 'img/p-aviator.jpg' },
        { slug: 'optic-round', name: 'عینک طبی فریم گرد', price: 1650000, qty: 1, image: 'img/p-optical.jpg' },
      ],
      subtotal: 4900000,
      shipping: 0,
      total: 4900000,
      paymentMethod: 'online',
      shippingMethod: 'post',
      status: 'shipped',
      createdAt: '2026-12-09T15:40:00.000Z',
      seeded: true,
    },
    {
      id: 'ord-1103',
      orderNumber: 'NR-1405-1103',
      customer: {
        name: 'نیلوفر کاظمی',
        phone: '09127778899',
        email: 'niloofar@example.com',
        city: 'اصفهان',
        address: 'خیابان چهارباغ بالا، کوچه ۲۳، پلاک ۹',
        postalCode: '8154673210',
        note: 'هدیه است، کادو پیچ شود.',
      },
      items: [
        { slug: 'carmen-round', name: 'عینک آفتابی گرد کارمن', price: 3950000, qty: 1, image: 'img/p-redround.jpg' },
        { slug: 'mini-sun-kids', name: 'عینک آفتابی کودک مینی‌سان', price: 1450000, qty: 1, image: 'img/p-colorful.jpg' },
      ],
      subtotal: 5400000,
      shipping: 0,
      total: 5400000,
      paymentMethod: 'cod',
      shippingMethod: 'express',
      status: 'pending',
      createdAt: '2026-12-16T08:12:00.000Z',
      seeded: true,
    },
  ];

  function bootstrap() {
    if (!read(K.seeded, false)) {
      write(K.users, SEED_USERS);
      write(K.orders, SEED_ORDERS);
      write(K.messages, [
        {
          id: 'msg-1',
          kind: 'newsletter',
          email: 'newsletter.fan@example.com',
          createdAt: '2026-12-11T12:00:00.000Z',
          handled: false,
        },
        {
          id: 'msg-2',
          kind: 'contact',
          name: 'رضا ک.',
          email: 'reza@example.com',
          phone: '09123334455',
          body: 'سلام، عینک چوبی تورتل موجود است؟ امکان ارسال به کرج هست؟',
          createdAt: '2026-12-15T18:20:00.000Z',
          handled: false,
        },
      ]);
      write(K.seeded, true);
    }
  }
  bootstrap();

  const err = (message, status = 400) => {
    const e = new Error(message);
    e.status = status;
    return e;
  };

  const users = () => read(K.users, SEED_USERS);
  const orders = () => read(K.orders, []);
  const messages = () => read(K.messages, []);

  const session = () => read(K.user, null);
  const token = () => localStorage.getItem(K.token) || '';
  const isAdmin = () => (session() || {}).role === 'admin';
  const requireAdmin = () => {
    if (!session()) throw err('ابتدا وارد حساب مدیریت شوید.', 401);
    if (!isAdmin()) throw err('دسترسی مدیریت لازم است.', 403);
  };

  const slugify = (s) => String(s).toLowerCase().replace(/\s+/g, '-');
  const categoryName = (slug) => (DATA.categories.find((c) => c.slug === slug) || {}).name || slug;

  function sortProducts(list, sort) {
    const arr = [...list];
    switch (sort) {
      case 'price-asc':
        return arr.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return arr.sort((a, b) => b.price - a.price);
      case 'rating':
        return arr.sort((a, b) => b.rating - a.rating);
      case 'newest':
        return arr.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.sortOrder - a.sortOrder);
      default:
        return arr.sort(
          (a, b) => Number(b.bestseller) - Number(a.bestseller) || b.reviewCount - a.reviewCount || a.sortOrder - b.sortOrder
        );
    }
  }

  function productsWithId() {
    return DATA.products.map((p) => ({ ...p, id: p.slug, categoryName: categoryName(p.category) }));
  }

  function categoriesWithCount() {
    const counts = DATA.products.reduce((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + 1;
      return acc;
    }, {});
    return DATA.categories
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => ({ ...c, id: c.slug, count: counts[c.slug] || 0, href: `shop.html?category=${encodeURIComponent(c.slug)}` }));
  }

  const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });

  function makeToken(user) {
    return `demo.${btoa(unescape(encodeURIComponent(user.email)))}.${Date.now().toString(36)}`;
  }

  function stats() {
    const all = orders();
    const active = all.filter((o) => o.status !== 'canceled');
    const revenue = active.reduce((s, o) => s + o.total, 0);
    const itemsSold = active.reduce((s, o) => s + o.items.reduce((x, i) => x + i.qty, 0), 0);
    return {
      revenue,
      orders: all.length,
      openOrders: all.filter((o) => ['pending', 'paid', 'processing'].includes(o.status)).length,
      itemsSold,
      products: DATA.products.length,
      customers: users().filter((u) => u.role === 'customer').length,
      messages: messages().length,
      reviews: DATA.reviews.length,
      averageOrder: all.length ? Math.round(revenue / all.length) : 0,
      recentOrders: all.slice(0, 5),
    };
  }

  function createOrder(body) {
    const customer = (body && body.customer) || {};
    const items = (body && body.items) || [];
    if (!items.length) throw err('سبد خرید خالی است.');
    if (!String(customer.name || '').trim()) throw err('نام گیرنده لازم است.');
    if (!/^0?9\d{9}$/.test(String(customer.phone || '').replace(/\s/g, ''))) throw err('شماره موبایل معتبر نیست.');
    if (!String(customer.city || '').trim()) throw err('شهر لازم است.');
    if (!String(customer.address || '').trim()) throw err('نشانی لازم است.');

    const catalog = DATA.products;
    const normalized = items.map((item) => {
      const p = catalog.find((x) => x.slug === item.slug);
      if (!p) throw err('یکی از محصولات سبد موجود نیست.');
      return {
        slug: p.slug,
        name: p.name,
        price: p.price,
        qty: Math.max(1, Math.min(Number(item.qty) || 1, 10)),
        image: (p.images && p.images[0]) || '',
      };
    });
    const subtotal = normalized.reduce((s, i) => s + i.price * i.qty, 0);
    const shipping =
      body.shippingMethod === 'pickup'
        ? 0
        : subtotal >= DATA.brand.freeShippingFrom
        ? 0
        : DATA.brand.shippingCost;
    const order = {
      id: `ord-${Date.now().toString(36)}`,
      orderNumber: `NR-1405-${Math.floor(1000 + Math.random() * 9000)}`,
      customer: {
        name: String(customer.name).trim(),
        phone: String(customer.phone).replace(/\s/g, ''),
        email: String(customer.email || (session() || {}).email || '').trim(),
        city: String(customer.city).trim(),
        address: String(customer.address).trim(),
        postalCode: String(customer.postalCode || '').trim(),
        note: String(customer.note || '').trim(),
      },
      items: normalized,
      subtotal,
      shipping,
      total: subtotal + shipping,
      paymentMethod: body.paymentMethod === 'cod' ? 'cod' : 'online',
      shippingMethod: body.shippingMethod === 'pickup' ? 'pickup' : 'post',
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    const all = orders();
    all.unshift(order);
    write(K.orders, all);
    return order;
  }

  async function localRequest(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body || {};
    const [rawPath, rawQuery = ''] = String(path).split('?');
    const query = Object.fromEntries(new URLSearchParams(rawQuery));
    const seg = rawPath.split('/').filter(Boolean);
    const p = `/${seg.join('/')}`;

    // ---- catalogue ----
    if (p === '/health') return { ok: true, mode: 'static-demo', products: DATA.products.length };

    if (p === '/home') {
      return {
        categories: categoriesWithCount(),
        bestsellers: sortProducts(productsWithId().filter((x) => x.bestseller), 'popular').slice(0, 4),
        products: sortProducts(productsWithId(), 'popular'),
        branches: DATA.branches,
        posts: DATA.posts,
        stats: {
          products: DATA.products.length,
          reviews: DATA.products.reduce((s, x) => s + x.reviewCount, 0),
          branches: DATA.branches.length,
        },
      };
    }

    if (p === '/categories') return categoriesWithCount();

    if (p === '/products') {
      let list = productsWithId();
      if (query.category && query.category !== 'all') list = list.filter((x) => x.category === query.category);
      if (query.bestseller === 'true') list = list.filter((x) => x.bestseller);
      if (query.isNew === 'true') list = list.filter((x) => x.isNew);
      if (query.q) {
        const q = query.q.trim().toLowerCase();
        list = list.filter((x) =>
          [x.name, x.tagline, x.description, x.frame, x.gender].join(' ').toLowerCase().includes(q)
        );
      }
      list = sortProducts(list, query.sort || 'popular');
      if (query.limit) list = list.slice(0, Number(query.limit));
      return list;
    }

    if (seg[0] === 'products' && seg[1]) {
      const product = productsWithId().find((x) => x.slug === seg[1]);
      if (!product) throw err('محصول پیدا نشد.', 404);
      return {
        product,
        reviews: DATA.reviews.filter((r) => r.productSlug === product.slug),
        related: productsWithId().filter((x) => x.category === product.category && x.slug !== product.slug).slice(0, 4),
      };
    }

    if (p === '/branches') return DATA.branches;
    if (p === '/posts') return DATA.posts;
    if (seg[0] === 'posts' && seg[1]) {
      const post = DATA.posts.find((x) => x.slug === seg[1]);
      if (!post) throw err('مقاله پیدا نشد.', 404);
      return post;
    }
    if (p === '/reviews') {
      return query.product ? DATA.reviews.filter((r) => r.productSlug === query.product) : DATA.reviews;
    }

    if (p === '/newsletter' && method === 'POST') {
      const email = String(body.email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err('ایمیل معتبر نیست.');
      const all = messages();
      if (all.some((m) => m.kind === 'newsletter' && m.email === email)) {
        return { ok: true, message: 'قبلا در خبرنامه ثبت شده‌اید.' };
      }
      all.unshift({ id: `msg-${Date.now()}`, kind: 'newsletter', email, createdAt: new Date().toISOString(), handled: false });
      write(K.messages, all);
      return { ok: true, message: 'ایمیل شما در خبرنامه ثبت شد.' };
    }

    if (p === '/contact' && method === 'POST') {
      if (!String(body.name || '').trim() || !String(body.body || '').trim()) throw err('نام و متن پیام لازم است.');
      const all = messages();
      all.unshift({
        id: `msg-${Date.now()}`,
        kind: 'contact',
        name: body.name,
        email: body.email || '',
        phone: body.phone || '',
        body: body.body,
        createdAt: new Date().toISOString(),
        handled: false,
      });
      write(K.messages, all);
      return { ok: true, message: 'پیام شما ثبت شد.' };
    }

    // ---- auth ----
    if (p === '/auth/login' && method === 'POST') {
      const email = String(body.email || '').trim().toLowerCase();
      const user = users().find((u) => u.email === email && u.password === String(body.password || ''));
      if (!user) throw err('ایمیل یا رمز عبور درست نیست.', 401);
      localStorage.setItem(K.token, makeToken(user));
      const safe = publicUser(user);
      localStorage.setItem(K.user, JSON.stringify(safe));
      return { token: token(), user: safe };
    }

    if (p === '/auth/register' && method === 'POST') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (name.length < 3) throw err('نام را کامل وارد کنید.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err('ایمیل معتبر نیست.');
      if (password.length < 6) throw err('رمز عبور حداقل ۶ کاراکتر باشد.');
      const all = users();
      if (all.some((u) => u.email === email)) throw err('این ایمیل قبلا ثبت شده است.', 409);
      const user = {
        id: `user-${Date.now().toString(36)}`,
        name,
        email,
        phone: String(body.phone || '').trim(),
        password,
        role: 'customer',
        createdAt: new Date().toISOString(),
      };
      all.push(user);
      write(K.users, all);
      localStorage.setItem(K.token, makeToken(user));
      const safe = publicUser(user);
      localStorage.setItem(K.user, JSON.stringify(safe));
      return { token: token(), user: safe };
    }

    if (p === '/auth/me') {
      if (!session()) throw err('وارد حساب نشده‌اید.', 401);
      return { user: session() };
    }

    if (p === '/auth/me/orders') {
      const me = session();
      if (!me) throw err('وارد حساب نشده‌اید.', 401);
      return orders().filter((o) => o.customer.email === me.email);
    }

    // ---- orders ----
    if (p === '/orders' && method === 'POST') {
      const order = createOrder(body);
      return { ok: true, order };
    }

    if (seg[0] === 'orders' && seg[1] === 'track' && seg[2]) {
      const order = orders().find((o) => o.orderNumber === decodeURIComponent(seg[2]));
      if (!order) throw err('سفارش پیدا نشد.', 404);
      return order;
    }

    // ---- admin ----
    if (seg[0] === 'admin') {
      requireAdmin();
      if (p === '/admin/stats') return stats();
      if (p === '/admin/orders') {
        const all = orders();
        return query.status ? all.filter((o) => o.status === query.status) : all;
      }
      if (seg[1] === 'orders' && seg[2] && method === 'PATCH') {
        const all = orders();
        const order = all.find((o) => o.id === seg[2] || o.orderNumber === seg[2]);
        if (!order) throw err('سفارش پیدا نشد.', 404);
        const allowed = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'canceled'];
        if (!allowed.includes(body.status)) throw err('وضعیت نامعتبر است.');
        order.status = body.status;
        write(K.orders, all);
        return order;
      }
      if (p === '/admin/products') return productsWithId();
      if (seg[1] === 'products' && seg[2] && method === 'PATCH') {
        const product = DATA.products.find((x) => x.slug === seg[2]);
        if (!product) throw err('محصول پیدا نشد.', 404);
        if (body.price != null) product.price = Number(body.price);
        if (body.stock != null) product.stock = Number(body.stock);
        return productsWithId().find((x) => x.slug === seg[2]);
      }
      if (p === '/admin/messages') return messages();
      if (p === '/admin/customers') return users().filter((u) => u.role === 'customer').map(publicUser);
      throw err('این مسیر در API وجود ندارد.', 404);
    }

    throw err('این مسیر در API وجود ندارد.', 404);
  }

  async function liveRequest(path, options = {}) {
    const headers = {};
    if (options.body) headers['Content-Type'] = 'application/json';
    const t = token();
    if (t) headers.Authorization = `Bearer ${t}`;
    const res = await fetch(`${API_BASE}/api/${API_SLUG}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!res.ok) {
      const e = new Error((data && data.error) || 'خطای سرور');
      e.status = res.status;
      throw e;
    }
    return data;
  }

  /**
   * Single entry point used by every page. With API_BASE set it reads the live
   * Express + MongoDB service and falls back to the seeded module on network
   * errors or 5xx, so the demo link never goes dark.
   */
  async function request(path, options = {}) {
    if (API_BASE) {
      try {
        return await liveRequest(path, options);
      } catch (e) {
        const status = e && e.status;
        if (status && status < 500) throw e;
        console.warn('[nooray] live API unavailable, using seeded data:', e.message);
      }
    }
    return localRequest(path, options);
  }

  window.NoorayData = {
    request,
    token,
    session,
    isAdmin,
    resetDemo() {
      [K.orders, K.users, K.messages, K.seeded, K.token, K.user].forEach((k) => localStorage.removeItem(k));
      bootstrap();
    },
    stats,
    raw: DATA,
  };
})();
