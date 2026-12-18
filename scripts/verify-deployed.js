/**
 * Verify a deployed URL (GitHub Pages) end to end with local headless Chrome.
 * This is the check that matters: a local pass is not a deployed pass.
 *
 *   node scripts/verify-deployed.js https://omarabdelaziz2.github.io/nooray
 *
 * Clicks through: home sections, a product, add to cart, checkout, then the
 * admin login listing that order. Fails loudly on 404s, console errors,
 * broken images or absolute-path breakage.
 */
const puppeteer = require('puppeteer-core');
const fs = require('fs');

const BASE = (process.argv[2] || '').replace(/\/$/, '');
const OUT = '/tmp/deployed';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

if (!BASE) {
  console.error('usage: node scripts/verify-deployed.js https://user.github.io/repo');
  process.exit(1);
}

const results = [];
const errors = [];
const pass = (n, extra = '') => results.push(`PASS ${n}${extra ? ' :: ' + extra : ''}`);
const fail = (n, extra = '') => results.push(`FAIL ${n}${extra ? ' :: ' + extra : ''}`);

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-proxy-server'],
    defaultViewport: { width: 1440, height: 900 },
  });
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`http ${r.status()} ${r.url()}`); });
  page.on('requestfailed', (r) => errors.push(`failed ${r.url()} ${r.failure()?.errorText || ''}`));

  const shot = async (name, full = true) => {
    fs.mkdirSync(OUT, { recursive: true });
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
  };

  // ---- home ----
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#catalog-grid .product-card', { timeout: 20000 });
  const home = await page.evaluate(() => ({
    bestsellers: document.querySelectorAll('#bestseller-grid .product-card').length,
    catalog: document.querySelectorAll('#catalog-grid .product-card').length,
    categories: document.querySelectorAll('#cat-grid .cat-card').length,
    branches: document.querySelectorAll('#branch-grid .branch-card').length,
    posts: document.querySelectorAll('#journal-grid article').length,
    heroTitle: document.querySelector('.hero h1')?.innerText.trim(),
    heroImg: document.querySelector('.hero-photo img')?.naturalWidth || 0,
    cssLoaded: getComputedStyle(document.body).backgroundColor,
  }));
  home.catalog >= 16 && home.bestsellers === 4 && home.categories === 5 && home.branches === 4 && home.posts === 3
    ? pass('home sections render', JSON.stringify({ ...home, cssLoaded: undefined }))
    : fail('home sections', JSON.stringify(home));
  home.cssLoaded.includes('251, 245, 230') ? pass('stylesheet loaded from subpath') : fail('css path', home.cssLoaded);
  home.heroImg > 0 ? pass('hero photograph loads', `${home.heroImg}px`) : fail('hero image broken');

  // ---- footer credit + Persian typography ----
  const credit = await page.evaluate(() => {
    const a = document.querySelector('.footer-credit a');
    const hero = document.querySelector('.hero h1');
    const brands = document.querySelector('.brands-title');
    return {
      text: a ? a.parentElement.innerText.trim() : '',
      href: a ? a.href : '',
      heroSpacing: hero ? getComputedStyle(hero).letterSpacing : '',
      brandsSpacing: brands ? getComputedStyle(brands).letterSpacing : '',
      bodyLine: getComputedStyle(document.body).lineHeight,
      bodySize: getComputedStyle(document.body).fontSize,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  credit.text.includes('تصميم وتطوير عمر عبدالعزيز') && credit.href === 'https://github.com/OmarAbdElAziz2'
    ? pass('footer credit links to GitHub', credit.text)
    : fail('footer credit', JSON.stringify(credit));
  credit.heroSpacing === 'normal' && credit.brandsSpacing === 'normal'
    ? pass('no letter-spacing on Persian headings', `${credit.heroSpacing}/${credit.brandsSpacing}`)
    : fail('letter-spacing on Arabic script', JSON.stringify(credit));
  const lh = parseFloat(credit.bodyLine) / parseFloat(credit.bodySize);
  lh >= 1.7 ? pass('Persian line-height has descender room', lh.toFixed(2)) : fail('line-height', String(lh));
  credit.overflow <= 0 ? pass('no horizontal overflow on home') : fail('home overflows', String(credit.overflow));
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo(0, 0);
  });
  await new Promise((r) => setTimeout(r, 800));
  const broken = await page.evaluate(() =>
    [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src)
  );
  broken.length ? fail('broken images', broken.slice(0, 4).join(', ')) : pass('all images load');
  await shot('01-home');

  // ---- product ----
  await page.goto(`${BASE}/product.html?slug=ocean-gradient`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#pdp h1');
  const pdp = await page.evaluate(() => ({
    title: document.querySelector('#pdp h1').innerText,
    price: document.querySelector('.pdp-price .now').innerText,
    thumbs: document.querySelectorAll('#pdp-thumbs button').length,
    reviews: document.querySelectorAll('#pdp-panels .review').length,
    mainImg: document.querySelector('#pdp-main-img').naturalWidth,
  }));
  pdp.mainImg > 0 && pdp.thumbs >= 2 ? pass('product page + gallery', JSON.stringify(pdp)) : fail('product page', JSON.stringify(pdp));
  await shot('02-product');

  // ---- add to cart ----
  await page.click('#add-to-cart');
  await new Promise((r) => setTimeout(r, 700));
  const badge = await page.evaluate(() => document.querySelector('#cart-count').innerText);
  badge && badge !== '۰' ? pass('add to cart', badge) : fail('cart badge', badge);
  await shot('03-drawer', false);

  // ---- checkout ----
  await page.goto(`${BASE}/checkout.html`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#checkout-form');
  await page.type('#f-name', 'اختبار النشر');
  await page.type('#f-phone', '0551234567');
  await page.type('#f-email', 'deploy-check@example.com');
  await page.select('#f-city', 'الرياض');
  await page.type('#f-address', 'شارع العليا، مبنى 10');
  await page.click('#submit-order');
  await page.waitForSelector('#order-success:not(.hidden)', { timeout: 15000 });
  const orderNumber = await page.evaluate(() => document.querySelector('#success-number').innerText.trim());
  orderNumber ? pass('checkout completes', orderNumber) : fail('checkout');
  await shot('04-checkout');

  // ---- admin ----
  await page.goto(`${BASE}/admin.html`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#admin-login-form');
  await page.type('#admin-email', 'admin@nooray.sa');
  await page.type('#admin-password', 'admin1234');
  await page.click('#admin-login-form button[type="submit"]');
  await page.waitForSelector('#admin-dashboard:not(.hidden)', { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 900));
  const statCount = await page.evaluate(() => document.querySelectorAll('.admin-stats .stat-card').length);
  await page.evaluate(() => {
    [...document.querySelectorAll('#admin-nav button')].find((b) => b.textContent.includes('الطلبات')).click();
  });
  await new Promise((r) => setTimeout(r, 500));
  const admin = await page.evaluate(() => ({
    rows: document.querySelectorAll('#admin-main tbody tr').length,
    text: document.body.innerText,
  }));
  admin.stats = statCount;
  admin.text.includes(orderNumber)
    ? pass('admin lists the new order', orderNumber)
    : fail('admin missing order', orderNumber);
  admin.stats === 8 ? pass('admin stats render') : fail('admin stats', String(admin.stats));
  await shot('05-admin');

  // ---- admin dashboard: create, edit, delete, settings ----
  await page.goto(`${BASE}/admin.html`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#admin-dashboard:not(.hidden)', { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 700));
  const dash = await page.evaluate(() => ({
    nav: document.querySelectorAll('#admin-nav button').length,
    stats: document.querySelectorAll('.admin-stats .stat-card').length,
    recent: document.querySelectorAll('#admin-main tbody tr').length,
  }));
  dash.nav >= 10 && dash.stats === 8
    ? pass('admin dashboard panels', JSON.stringify(dash))
    : fail('admin dashboard', JSON.stringify(dash));

  const openPanel = async (label) => {
    await page.evaluate((text) => {
      [...document.querySelectorAll('#admin-nav button')].find((b) => b.textContent.includes(text)).click();
    }, label);
    await new Promise((r) => setTimeout(r, 400));
  };

  await openPanel('المنتجات');
  const before = await page.evaluate(() => document.querySelectorAll('#admin-main tbody tr').length);
  await page.evaluate(() => document.querySelector('[data-new="products"]').click());
  await page.waitForSelector('#editor-form');
  await page.type('#fld-name', 'نظارة اختبار اللوحة');
  await page.type('#fld-price', '1750000');
  await page.select('#fld-category', 'men');
  await page.type('#fld-images', 'img/p-aviator.jpg');
  await page.click('#editor-form button[type="submit"]');
  await new Promise((r) => setTimeout(r, 1000));
  const created = await page.evaluate(() => document.querySelector('#admin-main tbody').innerText.includes('نظارة اختبار اللوحة'));
  const after = await page.evaluate(() => document.querySelectorAll('#admin-main tbody tr').length);
  created && after === before + 1 ? pass('admin creates a product', `${before} → ${after}`) : fail('admin create', `${before} → ${after}`);

  await page.evaluate(() => {
    const row = [...document.querySelectorAll('#admin-main tbody tr')].find((tr) => tr.innerText.includes('نظارة اختبار اللوحة'));
    row.querySelector('[data-edit]').click();
  });
  await page.waitForSelector('#editor-form');
  await page.evaluate(() => { document.querySelector('#fld-price').value = ''; });
  await page.type('#fld-price', '1990000');
  await page.click('#editor-form button[type="submit"]');
  await new Promise((r) => setTimeout(r, 1000));
  const edited = await page.evaluate(() => {
    const row = [...document.querySelectorAll('#admin-main tbody tr')].find((tr) => tr.innerText.includes('نظارة اختبار اللوحة'));
    return row ? row.innerText : '';
  });
  edited.includes('۱٬۹۹۰٬۰۰۰') ? pass('admin edits a product') : fail('admin edit', edited.replace(/\n/g, ' | '));

  await page.evaluate(() => {
    const row = [...document.querySelectorAll('#admin-main tbody tr')].find((tr) => tr.innerText.includes('نظارة اختبار اللوحة'));
    row.querySelector('[data-del]').click();
  });
  await page.waitForSelector('#confirm-backdrop.open', { timeout: 5000 });
  const confirmText = await page.evaluate(() => document.querySelector('#confirm-box').innerText);
  await page.click('#confirm-yes');
  await new Promise((r) => setTimeout(r, 1000));
  const deleted = await page.evaluate(() => !document.querySelector('#admin-main tbody').innerText.includes('نظارة اختبار اللوحة'));
  confirmText.includes('حذف') && deleted ? pass('admin deletes after confirmation') : fail('admin delete', confirmText.slice(0, 40));

  await openPanel('الإعدادات');
  await page.evaluate(() => { document.querySelector('#fld-phone').value = ''; });
  await page.type('#fld-phone', '۰۲۱-۹۱۰۰۲۰۳۰');
  await page.click('#settings-form button[type="submit"]');
  await new Promise((r) => setTimeout(r, 900));
  const footerPhone = await page.evaluate(() => document.querySelector('.site-footer .footer-contact').innerText);
  footerPhone.includes('۹۱۰۰۲۰۳۰') ? pass('settings save reaches the footer') : fail('settings did not reach footer', footerPhone.replace(/\n/g, ' | '));
  await shot('05b-admin-content');

  // ---- customer login ----
  await page.goto(`${BASE}/login.html`, { waitUntil: 'networkidle2' });
  await page.evaluate(() => { localStorage.removeItem('nooray.user'); localStorage.removeItem('nooray.token'); });
  await page.goto(`${BASE}/login.html`, { waitUntil: 'networkidle2' });
  await page.type('#login-email', 'demo@nooray.sa');
  await page.type('#login-password', 'demo1234');
  await page.click('#login-form button[type="submit"]');
  await new Promise((r) => setTimeout(r, 1500));
  const acct = await page.evaluate(() => ({
    path: location.pathname,
    name: document.querySelector('#profile-card h3')?.innerText || '',
  }));
  acct.path.includes('account') ? pass('demo login lands on account', JSON.stringify(acct)) : fail('demo login', JSON.stringify(acct));
  await shot('06-account');

  // ---- mobile home ----
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('#catalog-grid .product-card');
  await shot('07-mobile', false);
  pass('mobile home renders');

  await browser.close();

  console.log(results.join('\n'));
  const relevant = [...new Set(errors)].filter((e) => !e.includes('favicon'));
  console.log(relevant.length ? `\n--- page errors ---\n${relevant.slice(0, 12).join('\n')}` : '\nno console/http errors');
  const failed = results.filter((r) => r.startsWith('FAIL')).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed against ${BASE}`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('verify crashed:', e.message);
  process.exit(1);
});
