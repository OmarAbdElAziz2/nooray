/**
 * End-to-end check of the static demo (what GitHub Pages serves).
 * Drives the real pages in Chrome: browse, add to cart, check out, then log in
 * as admin and confirm the order shows up. Saves screenshots to /tmp/shots.
 *
 *   node scripts/e2e.js http://127.0.0.1:8099
 */
const puppeteer = require('puppeteer-core');
const fs = require('fs');

const BASE = process.argv[2] || 'http://127.0.0.1:8099';
const OUT = '/tmp/shots';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const results = [];
const errors = [];
const ok = (name, extra = '') => {
  results.push(`PASS ${name}${extra ? ' :: ' + extra : ''}`);
};
const bad = (name, extra = '') => {
  results.push(`FAIL ${name}${extra ? ' :: ' + extra : ''}`);
};

async function autoScroll(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 250));
  });
}

async function shot(page, name, full = true) {
  fs.mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-proxy-server'],
    defaultViewport: { width: 1440, height: 900 },
  });
  const page = await browser.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText || ''}`));

  // ---- home ----
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#catalog-grid .product-card');
  const home = await page.evaluate(() => ({
    bestsellers: document.querySelectorAll('#bestseller-grid .product-card').length,
    catalog: document.querySelectorAll('#catalog-grid .product-card').length,
    categories: document.querySelectorAll('#cat-grid .cat-card').length,
    branches: document.querySelectorAll('#branch-grid .branch-card').length,
    posts: document.querySelectorAll('#journal-grid article').length,
    title: document.querySelector('.hero h1')?.innerText.trim(),
    price: document.querySelector('.product-card .price')?.innerText.trim(),
  }));
  home.catalog >= 16 && home.bestsellers === 4 && home.categories === 5 && home.branches === 4
    ? ok('home renders all sections', JSON.stringify(home))
    : bad('home sections', JSON.stringify(home));
  await autoScroll(page);
  await new Promise((r) => setTimeout(r, 600));
  await shot(page, '01-home-desktop');

  // images actually loaded
  const brokenImgs = await page.evaluate(() =>
    [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src)
  );
  brokenImgs.length ? bad('broken images on home', brokenImgs.slice(0, 5).join(', ')) : ok('all home images loaded');

  // ---- mobile ----
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.reload({ waitUntil: 'networkidle2' });
  await page.waitForSelector('#catalog-grid .product-card');
  await shot(page, '02-home-mobile');
  const mobileCols = await page.evaluate(() => {
    const grid = document.querySelector('#catalog-grid');
    return getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  });
  mobileCols === 2 ? ok('mobile grid is 2 columns') : bad('mobile grid columns', String(mobileCols));
  await page.setViewport({ width: 1440, height: 900 });

  // ---- shop ----
  await page.goto(`${BASE}/shop.html?category=women`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#shop-grid .product-card');
  const shop = await page.evaluate(() => ({
    cards: document.querySelectorAll('#shop-grid .product-card').length,
    count: document.querySelector('#result-count').innerText,
    title: document.querySelector('#shop-title').innerText,
  }));
  shop.cards >= 4 ? ok('shop filters by category', JSON.stringify(shop)) : bad('shop category filter', JSON.stringify(shop));
  await autoScroll(page);
  await shot(page, '03-shop');

  // search
  await page.goto(`${BASE}/shop.html`, { waitUntil: 'networkidle2' });
  await page.type('#search-input', 'چوبی');
  await new Promise((r) => setTimeout(r, 500));
  const searchCards = await page.evaluate(() => document.querySelectorAll('#shop-grid .product-card').length);
  searchCards > 0 && searchCards < 16 ? ok('search narrows results', String(searchCards)) : bad('search', String(searchCards));

  // ---- product ----
  await page.goto(`${BASE}/product.html?slug=ocean-gradient`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#pdp h1');
  const pdp = await page.evaluate(() => ({
    title: document.querySelector('#pdp h1').innerText,
    price: document.querySelector('.pdp-price .now').innerText,
    reviews: document.querySelectorAll('#pdp-panels .review').length,
    thumbs: document.querySelectorAll('#pdp-thumbs button').length,
  }));
  pdp.thumbs >= 2 && pdp.reviews > 0 ? ok('product page populated', JSON.stringify(pdp)) : bad('product page', JSON.stringify(pdp));
  await autoScroll(page);
  await shot(page, '04-product');

  await page.click('#add-to-cart');
  await new Promise((r) => setTimeout(r, 600));
  const cartBadge = await page.evaluate(() => document.querySelector('#cart-count').innerText);
  cartBadge !== '۰' && cartBadge !== '' ? ok('add to cart updates badge', cartBadge) : bad('cart badge', cartBadge);
  await shot(page, '05-cart-drawer', false);

  // ---- cart page ----
  await page.goto(`${BASE}/cart.html`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#cart-table .cart-line');
  await shot(page, '06-cart');

  // ---- checkout ----
  await page.goto(`${BASE}/checkout.html`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#checkout-form');
  await page.type('#f-name', 'مهدی آزمون');
  await page.type('#f-phone', '09121112233');
  await page.type('#f-email', 'mahdi@example.com');
  await page.select('#f-city', 'الرياض');
  await page.type('#f-address', 'خیابان آزادی، کوچه ۱۲، پلاک ۴۵، واحد ۲');
  await page.type('#f-postal', '1345678901');
  await shot(page, '07-checkout');
  await page.click('#submit-order');
  await page.waitForSelector('#order-success:not(.hidden)', { timeout: 8000 });
  const orderNumber = await page.evaluate(() => document.querySelector('#success-number').innerText.trim());
  orderNumber ? ok('checkout creates an order', orderNumber) : bad('checkout order number');
  await shot(page, '08-order-success');

  // ---- admin ----
  await page.goto(`${BASE}/admin.html`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#admin-login-form');
  await page.type('#admin-email', 'admin@nooray.ir');
  await page.type('#admin-password', 'admin1234');
  await page.click('#admin-login-form button[type="submit"]');
  await page.waitForSelector('#admin-dashboard:not(.hidden)', { timeout: 8000 });
  await new Promise((r) => setTimeout(r, 800));
  const openTab = async (label) => {
    await page.evaluate((text) => {
      [...document.querySelectorAll('#admin-nav button')].find((b) => b.textContent.includes(text)).click();
    }, label);
    await new Promise((r) => setTimeout(r, 450));
  };
  const statCount = await page.evaluate(() => document.querySelectorAll('.admin-stats .stat-card').length);
  const navCount = await page.evaluate(() => document.querySelectorAll('#admin-nav button').length);
  await openTab('سفارش');
  const admin = await page.evaluate(() => ({
    orders: document.querySelectorAll('#admin-main tbody tr').length,
    firstOrder: document.querySelector('#admin-main tbody tr td b')?.innerText || '',
    bodyText: document.body.innerText,
  }));
  await openTab('محصولات');
  admin.products = await page.evaluate(() => document.querySelectorAll('#admin-main tbody tr').length);
  await openTab('پیام‌ها');
  admin.messages = await page.evaluate(() => document.querySelectorAll('#admin-main tbody tr').length);
  admin.stats = statCount;
  admin.nav = navCount;
  admin.stats === 8 && admin.orders >= 1 ? ok('admin dashboard loads', JSON.stringify({ ...admin, bodyText: undefined })) : bad('admin dashboard', JSON.stringify({ ...admin, bodyText: undefined }));
  admin.bodyText.includes(orderNumber)
    ? ok('new order visible in admin', orderNumber)
    : bad('new order missing from admin table', orderNumber);
  await openTab('سفارش');
  await autoScroll(page);
  await shot(page, '09-admin');

  // change an order status
  await page.select('#admin-main tbody tr select.status-select', 'processing');
  await new Promise((r) => setTimeout(r, 700));
  const newStatus = await page.evaluate(() => document.querySelector('#admin-main tbody tr select.status-select').value);
  newStatus === 'processing' ? ok('admin can change order status') : bad('order status', newStatus);

  // ---- customer login ----
  await page.goto(`${BASE}/login.html`, { waitUntil: 'networkidle2' });
  await page.evaluate(() => localStorage.removeItem('nooray.user'));
  await page.goto(`${BASE}/login.html`, { waitUntil: 'networkidle2' });
  await page.type('#login-email', 'demo@nooray.ir');
  await page.type('#login-password', 'demo1234');
  await page.click('#login-form button[type="submit"]');
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 8000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 700));
  const account = await page.evaluate(() => ({
    url: location.pathname,
    name: document.querySelector('#profile-card h3')?.innerText || '',
    orders: document.querySelectorAll('#orders-list .order-row').length,
  }));
  account.url.includes('account') && account.orders >= 1
    ? ok('demo login shows account orders', JSON.stringify(account))
    : bad('demo login', JSON.stringify(account));
  await shot(page, '10-account');

  // ---- newsletter ----
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle2' });
  await page.type('#newsletter-form input[name="email"]', 'e2e-newsletter@example.com');
  await page.click('#newsletter-form button[type="submit"]');
  await new Promise((r) => setTimeout(r, 1200));
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('nooray.messages.v1') || '[]'));
  stored.some((m) => m.email === 'e2e-newsletter@example.com')
    ? ok('newsletter persists')
    : bad('newsletter did not persist');

  await browser.close();

  console.log(results.join('\n'));
  if (errors.length) {
    console.log('\n--- browser errors ---');
    console.log([...new Set(errors)].slice(0, 15).join('\n'));
  } else {
    console.log('\nno console/page/network errors');
  }
  const failed = results.filter((r) => r.startsWith('FAIL')).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error('E2E crashed:', err.message);
  process.exit(1);
});
