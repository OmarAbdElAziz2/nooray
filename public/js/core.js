/* NOORAY core: API client, formatting, cart, shared chrome. */
(function () {
  const API = '/api';
  const TOKEN_KEY = 'nooray.token';
  const USER_KEY = 'nooray.user';
  const CART_KEY = 'nooray.cart';

  const nf = new Intl.NumberFormat('fa-IR');

  /* Site settings come from the admin panel (stored by the data layer) and
     fall back to the seeded defaults, so the header and footer always render. */
  const SETTINGS_FALLBACK = {
    brandName: 'NOORAY',
    brandNameFa: 'نورای',
    tagline: 'عینک آفتابی اورجینال با ضمانت اصالت',
    phone: '۰۲۱-۲۲۱۳۴۵۶۷',
    phoneHref: '02122134567',
    email: 'hello@nooray.ir',
    address: 'تهران، خیابان ولیعصر، بالاتر از پارک‌وی، پلاک ۲۳۴۱',
    hours: 'شنبه تا پنجشنبه، ۱۰ تا ۲۱',
    instagram: 'https://instagram.com',
    telegram: 'https://telegram.org',
    whatsapp: 'https://wa.me/989121234567',
  };
  function settings() {
    const live = (window.NoorayData && window.NoorayData.settings && window.NoorayData.settings()) || {};
    return Object.assign({}, SETTINGS_FALLBACK, live);
  }

  const fmtNum = (n) => nf.format(Math.round(Number(n) || 0));
  const toman = (n) => `${fmtNum(n)} <small>تومان</small>`;
  const fa = (v) => String(v).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

  const icons = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.6-3.6 4.3-5.4 7.5-5.4S18 16.4 19.5 20"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 20s-7.5-4.6-7.5-9.3A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20Z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 6l-6 6 6 6"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9L12 3.6Z"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 7h10v9H3z"/><path d="M13 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>',
    refund: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/><path d="M12 8v4l3 2"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 3l7 3v5.5c0 4.4-3 7.6-7 9.5-4-1.9-7-5.1-7-9.5V6l7-3Z"/><path d="M9 12l2 2 4-4"/></svg>',
    medal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="14" r="5"/><path d="M9 4h6l-1.5 5h-3L9 4Z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10Z"/><circle cx="12" cy="11" r="2.2"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.4"/><circle cx="17" cy="7" r="1"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M21 5L3 11l5 2 2 5 3-3 4 3 4-13Z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 12a8 8 0 0 1-11.7 7.1L4 20l1-4.1A8 8 0 1 1 20 12Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  };

  const sunMark = `
    <svg class="logo-mark" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="9.5" fill="#F7C948"/>
      <g stroke="#221F19" stroke-width="2.6" stroke-linecap="round">
        <path d="M24 4v6M24 38v6M4 24h6M38 24h6M9.9 9.9l4.2 4.2M33.9 33.9l4.2 4.2M38.1 9.9l-4.2 4.2M14.1 33.9l-4.2 4.2"/>
      </g>
    </svg>`;

  const sunBadge = `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="12" fill="#F7C948"/>
      <g stroke="#221F19" stroke-width="2.4" stroke-linecap="round">
        <path d="M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4.2 4.2M44.8 44.8L49 49M49 15l-4.2 4.2M19.2 44.8L15 49"/>
      </g>
    </svg>`;

  /* ---------------- api ---------------- */
  function token() { return localStorage.getItem(TOKEN_KEY) || ''; }
  function currentUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  }
  function setSession(data) {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  }
  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  /**
   * Data access. Talks to window.NoorayData (the static data layer in
   * js/store.js) which mirrors the Express API in server/routes/* one to one.
   * Pointing this at fetch(`${API}${path}`) switches the same pages over to the
   * real Node/MongoDB backend.
   */
  async function api(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    let body;
    if (options.body) {
      try { body = JSON.parse(options.body); } catch { body = options.body; }
    }
    return window.NoorayData.request(path, { method, body });
  }

  /* ---------------- cart ---------------- */
  function readCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch { return []; }
  }
  function writeCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    renderCartCount();
    document.dispatchEvent(new CustomEvent('cart:change', { detail: items }));
  }
  function cartItems() { return readCart(); }
  function cartCount() { return readCart().reduce((s, i) => s + i.qty, 0); }
  function cartSubtotal() { return readCart().reduce((s, i) => s + i.price * i.qty, 0); }

  function addToCart(product, qty = 1) {
    const items = readCart();
    const found = items.find((i) => i.slug === product.slug);
    if (found) found.qty = Math.min(found.qty + qty, 10);
    else
      items.push({
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: (product.images && product.images[0]) || '',
        qty,
      });
    writeCart(items);
    toast(`«${product.name}» به سبد اضافه شد`, 'ok');
    openDrawer();
  }
  function setQty(slug, qty) {
    const items = readCart();
    const item = items.find((i) => i.slug === slug);
    if (!item) return;
    item.qty = Math.max(1, Math.min(qty, 10));
    writeCart(items);
  }
  function removeFromCart(slug) {
    writeCart(readCart().filter((i) => i.slug !== slug));
  }
  function clearCart() { writeCart([]); }

  const FREE_SHIPPING = 2000000;
  const SHIPPING = 65000;
  function shippingCost(subtotal) {
    if (!subtotal) return 0;
    return subtotal >= FREE_SHIPPING ? 0 : SHIPPING;
  }

  /* ---------------- toast ---------------- */
  function toast(message, type = '') {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all .25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  /* ---------------- shared chrome ---------------- */
  function renderHeader(active = '') {
    const host = document.getElementById('site-header');
    if (!host) return;
    const user = currentUser();
    host.innerHTML = `
      <div class="topbar">
        <div class="container topbar-inner">
          <div class="topbar-note">${icons.truck}<span class="topbar-long">ارسال رایگان برای سفارش‌های بالای ${fmtNum(FREE_SHIPPING)} تومان</span><span class="topbar-short">ارسال رایگان بالای ۲ میلیون تومان</span></div>
          <div class="topbar-links">
            <a href="tel:${settings().phoneHref}">${settings().phone}</a>
            <span class="dot"></span>
            <a href="shop.html?sort=newest">تازه رسیده‌ها</a>
            <span class="dot"></span>
            <a href="index.html#branches">شعب ما</a>
          </div>
        </div>
      </div>
      <header class="site-header">
        <div class="container header-inner">
          <a class="logo" href="index.html" aria-label="${settings().brandNameFa}، صفحه اصلی">
            ${sunMark}
            <span>
              <span class="logo-word">${settings().brandName}</span>
              <span class="logo-sub">EYEWEAR · TEHRAN</span>
            </span>
          </a>
          <nav class="nav">
            <a href="index.html" class="${active === 'home' ? 'active' : ''}">صفحه اصلی</a>
            <a href="shop.html" class="${active === 'shop' ? 'active' : ''}">فروشگاه</a>
            <a href="shop.html?category=men">عینک مردانه</a>
            <a href="shop.html?category=women">عینک زنانه</a>
            <a href="index.html#journal" class="${active === 'journal' ? 'active' : ''}">مجله</a>
            <a href="index.html#branches">تماس با ما</a>
          </nav>
          <div class="header-actions">
            <button class="icon-btn" id="search-btn" aria-label="جست‌وجو">${icons.search}</button>
            <a class="icon-btn" href="${user ? 'account.html' : 'login.html'}" aria-label="حساب من">${icons.user}</a>
            <button class="icon-btn" id="cart-btn" aria-label="سبد خرید">
              ${icons.bag}<span class="cart-count" id="cart-count">۰</span>
            </button>
            <button class="icon-btn menu-btn" id="menu-btn" aria-label="منو">${icons.menu}</button>
          </div>
        </div>
      </header>
      <div class="drawer-backdrop" id="drawer-backdrop"></div>
      <aside class="drawer" id="cart-drawer" aria-label="سبد خرید">
        <div class="drawer-head">
          <h3>سبد خرید</h3>
          <button class="icon-btn" id="drawer-close" aria-label="بستن">${icons.close}</button>
        </div>
        <div class="drawer-body" id="drawer-body"></div>
        <div class="drawer-foot" id="drawer-foot"></div>
      </aside>`;

    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    const close = () => { drawer.classList.remove('open'); backdrop.classList.remove('open'); };
    const open = () => { drawer.classList.add('open'); backdrop.classList.add('open'); };
    window.openCartDrawer = open;
    window.closeCartDrawer = close;

    document.getElementById('cart-btn').addEventListener('click', open);
    document.getElementById('drawer-close').addEventListener('click', close);
    backdrop.addEventListener('click', close);
    document.getElementById('search-btn').addEventListener('click', () => {
      if (location.pathname.endsWith('shop.html')) {
        const input = document.querySelector('[data-search]');
        if (input) input.focus();
      } else {
        location.href = 'shop.html?focus=search';
      }
    });
    document.getElementById('menu-btn').addEventListener('click', () => {
      const nav = document.querySelector('.nav');
      const visible = nav.style.display === 'flex';
      nav.style.display = visible ? 'none' : 'flex';
      nav.style.position = 'absolute';
      nav.style.top = '68px';
      nav.style.insetInline = '0';
      nav.style.flexDirection = 'column';
      nav.style.background = 'var(--paper)';
      nav.style.padding = '18px 24px';
      nav.style.borderBottom = '1px solid var(--line)';
      nav.style.zIndex = '70';
      nav.style.gap = '14px';
    });

    renderCartCount();
    renderDrawer();
  }

  function openDrawer() { if (window.openCartDrawer) window.openCartDrawer(); }

  function renderCartCount() {
    const el = document.getElementById('cart-count');
    if (!el) return;
    const c = cartCount();
    el.textContent = fa(c);
    el.style.display = c ? 'grid' : 'none';
  }

  function renderDrawer() {
    const body = document.getElementById('drawer-body');
    const foot = document.getElementById('drawer-foot');
    if (!body || !foot) return;
    const items = readCart();
    if (!items.length) {
      body.innerHTML = `<div class="empty-state"><h3>سبد خرید خالی است</h3><p>از فروشگاه یک عینک انتخاب کنید.</p></div>`;
      foot.innerHTML = `<a class="btn btn-dark btn-block" href="shop.html">رفتن به فروشگاه</a>`;
      return;
    }
    body.innerHTML = items
      .map(
        (i) => `<div class="cart-line">
          <img src="${i.image}" alt="${i.name}" loading="lazy">
          <div>
            <b>${i.name}</b>
            <span>${toman(i.price)}</span>
            <div class="qty" data-slug="${i.slug}">
              <button data-act="minus" aria-label="کم کردن">−</button>
              <span>${fa(i.qty)}</span>
              <button data-act="plus" aria-label="زیاد کردن">+</button>
            </div>
          </div>
          <button class="remove-btn" data-remove="${i.slug}">حذف</button>
        </div>`
      )
      .join('');
    const subtotal = cartSubtotal();
    const ship = shippingCost(subtotal);
    foot.innerHTML = `
      <div class="row"><span>جمع کالاها</span><span>${toman(subtotal)}</span></div>
      <div class="row"><span>ارسال</span><span>${ship ? toman(ship) : 'رایگان'}</span></div>
      <div class="row total"><span>مبلغ قابل پرداخت</span><span>${toman(subtotal + ship)}</span></div>
      <a class="btn btn-dark btn-block mt-2" href="checkout.html">ادامه و پرداخت</a>
      <a class="btn btn-light btn-block mt-2" href="cart.html">مشاهده سبد</a>`;

    body.querySelectorAll('.qty button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.closest('.qty').dataset.slug;
        const item = readCart().find((i) => i.slug === slug);
        if (!item) return;
        setQty(slug, btn.dataset.act === 'plus' ? item.qty + 1 : item.qty - 1);
        renderDrawer();
      });
    });
    body.querySelectorAll('[data-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        removeFromCart(btn.dataset.remove);
        renderDrawer();
        toast('از سبد حذف شد');
      });
    });
  }

  function renderFooter() {
    const host = document.getElementById('site-footer');
    if (!host) return;
    const st = settings();
    host.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-about">
              <a class="logo" href="index.html">
                ${sunMark}
                <span><span class="logo-word">${st.brandName}</span><span class="logo-sub">EYEWEAR · TEHRAN</span></span>
              </a>
              <p>${st.brandNameFa} از سال ۱۳۹۸ عینک آفتابی با لنز UV400 می‌فروشد. دو شعبه در تهران و شعبه‌هایی در مشهد و شیراز، با ضمانت اصالت و امکان تعویض تا ۷ روز.</p>
              <div class="socials mt-2">
                <a href="${st.instagram}" target="_blank" rel="noopener" aria-label="اینستاگرام">${icons.instagram}</a>
                <a href="${st.telegram}" target="_blank" rel="noopener" aria-label="تلگرام">${icons.telegram}</a>
                <a href="${st.whatsapp}" target="_blank" rel="noopener" aria-label="واتس‌اپ">${icons.whatsapp}</a>
              </div>
            </div>
            <div class="footer-col">
              <h4>فروشگاه</h4>
              <a href="shop.html">همه عینک‌ها</a>
              <a href="shop.html?category=men">عینک مردانه</a>
              <a href="shop.html?category=women">عینک زنانه</a>
              <a href="shop.html?category=sport">عینک اسپرت</a>
              <a href="shop.html?category=optical">عینک طبی</a>
            </div>
            <div class="footer-col">
              <h4>پشتیبانی</h4>
              <a href="index.html#branches">آدرس شعب</a>
              <a href="account.html">پیگیری سفارش</a>
              <a href="index.html#journal">مجله ${st.brandNameFa}</a>
              <a href="index.html#newsletter">خبرنامه</a>
              <a href="login.html">ورود و ثبت‌نام</a>
            </div>
            <div class="footer-col">
              <h4>تماس با ما</h4>
              <ul class="footer-contact">
                <li>${icons.pin}<span>${st.address}</span></li>
                <li>${icons.phone}<span style="direction:ltr">${st.phone}</span></li>
                <li>${icons.user}<span>${st.email}</span></li>
              </ul>
              <p class="footer-hours" style="margin-top:10px">${st.hours}</p>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ۱۴۰۵ ${st.brandNameFa} · تمام حقوق محفوظ است.</span>
            <span class="footer-credit">طراحی و توسعه <a href="https://github.com/OmarAbdElAziz2" target="_blank" rel="noopener">Omar Abdelaziz</a></span>
          </div>
        </div>
      </footer>`;
  }

  /* ---------------- product card ---------------- */
  function starsHTML(rating) {
    let out = '<span class="stars">';
    for (let i = 1; i <= 5; i += 1) {
      out += `<svg viewBox="0 0 24 24" class="${i <= Math.round(rating) ? '' : 'off'}"><path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9L12 3.6Z"/></svg>`;
    }
    return out + '</span>';
  }

  function productCard(p) {
    const off = p.oldPrice && p.oldPrice > p.price
      ? `<span class="old-price">${toman(p.oldPrice)}</span>` : '';
    const badge = p.badge
      ? `<span class="badge ${p.oldPrice ? 'red' : ''}">${p.badge}</span>` : '';
    return `<article class="product-card" data-slug="${p.slug}">
      <div class="product-media">
        ${badge}
        <a href="product.html?slug=${encodeURIComponent(p.slug)}" aria-label="${p.name}">
          <img src="${(p.images && p.images[0]) || ''}" alt="${p.name}" width="900" height="900">
        </a>
        <button class="wish" aria-label="افزودن به علاقه‌مندی">${icons.heart}</button>
      </div>
      <div class="product-body">
        <span class="product-cat">${p.gender || ''}</span>
        <a class="product-name" href="product.html?slug=${encodeURIComponent(p.slug)}">${p.name}</a>
        <div class="rating">${starsHTML(p.rating)}<span class="rating-num">${fa(p.rating.toFixed(1))}</span><span class="rating-count">(${fa(p.reviewCount)})</span></div>
        <div class="price-row">
          <div>
            ${off}
            <span class="price">${toman(p.price)}</span>
          </div>
          <button class="add-btn" data-add="${p.slug}" aria-label="افزودن به سبد">${icons.plus}</button>
        </div>
      </div>
    </article>`;
  }

  function bindProductGrids(root = document) {
    root.querySelectorAll('[data-add]').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const slug = btn.dataset.add;
        try {
          const p = await api(`/products/${encodeURIComponent(slug)}`);
          addToCart(p.product);
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    });
    root.querySelectorAll('.wish').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        btn.classList.toggle('on');
      });
    });
  }

  window.Nooray = {
    api, icons, sunMark, sunBadge,
    fmtNum, toman, fa, starsHTML,
    cart: { items: cartItems, count: cartCount, subtotal: cartSubtotal, add: addToCart, setQty, remove: removeFromCart, clear: clearCart, shippingCost, FREE_SHIPPING, SHIPPING },
    toast, renderHeader, renderFooter, productCard, bindProductGrids,
    token, currentUser, setSession, clearSession, openDrawer, renderDrawer,
  };
})();
