/* NOORAY admin dashboard.
   One panel per thing the shop is built from: orders, products, categories,
   branches, reviews, journal posts, messages, customers and site settings.
   Every write goes through the data layer (live API first, seeded demo store
   otherwise) and the panel re-reads the list after each change. */
(function () {
  const N = window.Nooray;
  const D = window.NoorayData;
  N.renderHeader('');
  N.renderFooter();

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const esc = (v) =>
    String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toman = (n) => `${N.fmtNum(n)} تومان`;
  const fa = (n) => N.fa(n);

  const STATUS = {
    pending: 'در انتظار پرداخت',
    paid: 'پرداخت شده',
    processing: 'در حال آماده‌سازی',
    shipped: 'ارسال شده',
    delivered: 'تحویل شده',
    canceled: 'لغو شده',
  };
  const fmtDate = (iso) => {
    try {
      return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'short' }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  const state = { tab: 'overview', data: {}, loaded: false, orderFilter: '' };

  const ICONS = {
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 3l8 4v10l-8 4-8-4V7l8-4Z"/><path d="M4 7l8 4 8-4M12 21V11"/></svg>',
    tags: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 6h7l9 9-7 7-9-9V6Z"/><circle cx="8" cy="10" r="1.4"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10Z"/><circle cx="12" cy="11" r="2.2"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9L12 3.6Z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M4 8l8 5 8-5"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="9" cy="9" r="3.2"/><path d="M3 19c1.4-3 3.6-4.4 6-4.4S13.6 16 15 19"/><path d="M16 6.2A3 3 0 0 1 16 12"/><path d="M18 19c-.3-1.6-.9-3-1.8-4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.4M12 18.6V21M4.2 7.5l2 1.2M17.8 15.3l2 1.2M4.2 16.5l2-1.2M17.8 8.7l2-1.2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="M14 6l4 4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  };

  /* ------------------------------------------------------------------ *
   * what each panel shows and which fields the editor form has
   * ------------------------------------------------------------------ */
  const SECTIONS = [
    { id: 'overview', label: 'داشبورد', icon: 'grid' },
    { id: 'orders', label: 'سفارش‌ها', icon: 'bag' },
    { id: 'products', label: 'محصولات', icon: 'box' },
    { id: 'categories', label: 'دسته‌بندی‌ها', icon: 'tags' },
    { id: 'branches', label: 'شعبه‌ها', icon: 'pin' },
    { id: 'reviews', label: 'نظرات مشتریان', icon: 'star' },
    { id: 'posts', label: 'مقالات مجله', icon: 'doc' },
    { id: 'messages', label: 'پیام‌ها', icon: 'mail' },
    { id: 'customers', label: 'مشتریان', icon: 'users' },
    { id: 'settings', label: 'تنظیمات سایت', icon: 'gear' },
  ];

  const imageHint = 'مسیر تصویر داخل پوشه img، مثل img/p-cateye.jpg';

  const FORMS = {
    products: {
      single: 'محصول',
      note: 'نام و قیمت اجباری است. رنگ‌ها، ویژگی‌ها و تصاویر را با ویرگول جدا کنید.',
      fields: [
        { name: 'name', label: 'نام محصول', type: 'text', required: true, full: true },
        { name: 'slug', label: 'نشانی صفحه (اختیاری)', type: 'text', hint: 'خالی بگذارید تا از نام ساخته شود' },
        { name: 'category', label: 'دسته', type: 'select', options: () => (state.data.categories || []).map((c) => [c.slug, c.name]), required: true },
        { name: 'price', label: 'قیمت (تومان)', type: 'number', required: true },
        { name: 'oldPrice', label: 'قیمت پیش از تخفیف', type: 'number' },
        { name: 'stock', label: 'موجودی', type: 'number' },
        { name: 'badge', label: 'برچسب (پرفروش، جدید…)', type: 'text' },
        { name: 'tagline', label: 'شعار کوتاه', type: 'text', full: true },
        { name: 'gender', label: 'مناسب برای', type: 'select', options: () => [['زنانه', 'زنانه'], ['مردانه', 'مردانه'], ['یونیسکس', 'یونیسکس'], ['بچگانه', 'بچگانه']] },
        { name: 'lens', label: 'لنز', type: 'text' },
        { name: 'frame', label: 'فریم', type: 'text' },
        { name: 'colors', label: 'رنگ‌ها', type: 'text', hint: 'مشکی، قهوه‌ای' },
        { name: 'images', label: 'تصاویر', type: 'text', hint: imageHint, full: true },
        { name: 'features', label: 'ویژگی‌ها', type: 'textarea', hint: 'هر ویژگی با ویرگول یا خط جدید', full: true },
        { name: 'description', label: 'توضیحات', type: 'textarea', full: true },
        { name: 'rating', label: 'امتیاز (۰ تا ۵)', type: 'number' },
        { name: 'reviewCount', label: 'تعداد نظر', type: 'number' },
        { name: 'sortOrder', label: 'ترتیب نمایش', type: 'number' },
        { name: 'bestseller', label: 'در پرفروش‌ها نشان داده شود', type: 'checkbox' },
        { name: 'isNew', label: 'برچسب تازه رسیده', type: 'checkbox' },
      ],
      columns: [
        { label: 'نام', cell: (p) => `<b>${esc(p.name)}</b><div class="muted" style="font-size:11.5px">${esc(p.tagline || '')}</div>` },
        { label: 'دسته', cell: (p) => esc((state.data.categories || []).find((c) => c.slug === p.category)?.name || p.category) },
        { label: 'قیمت', cell: (p) => toman(p.price) },
        { label: 'موجودی', cell: (p) => fa(p.stock == null ? 0 : p.stock) },
        { label: 'وضعیت', cell: (p) => `${p.bestseller ? '<span class="tag-mini on">پرفروش</span> ' : ''}${p.isNew ? '<span class="tag-mini">جدید</span>' : ''}` },
      ],
    },
    categories: {
      single: 'دسته‌بندی',
      note: 'دسته‌ای که محصول دارد حذف نمی‌شود؛ اول محصول‌هایش را جابه‌جا کنید.',
      fields: [
        { name: 'name', label: 'نام دسته', type: 'text', required: true },
        { name: 'slug', label: 'نشانی (اختیاری)', type: 'text', hint: 'مثل men یا optical' },
        { name: 'caption', label: 'توضیح کوتاه', type: 'text', full: true },
        { name: 'image', label: 'تصویر', type: 'text', hint: imageHint, full: true },
        { name: 'sortOrder', label: 'ترتیب نمایش', type: 'number' },
      ],
      columns: [
        { label: 'نام', cell: (c) => `<b>${esc(c.name)}</b><div class="muted" style="font-size:11.5px">${esc(c.caption || '')}</div>` },
        { label: 'نشانی', cell: (c) => esc(c.slug) },
        { label: 'تعداد محصول', cell: (c) => fa((state.data.products || []).filter((p) => p.category === c.slug).length) },
        { label: 'ترتیب', cell: (c) => fa(c.sortOrder) },
      ],
    },
    branches: {
      single: 'شعبه',
      fields: [
        { name: 'name', label: 'نام شعبه', type: 'text', required: true },
        { name: 'city', label: 'شهر', type: 'text', required: true },
        { name: 'address', label: 'نشانی', type: 'text', required: true, full: true },
        { name: 'phone', label: 'تلفن', type: 'text', required: true },
        { name: 'hours', label: 'ساعات کاری', type: 'text' },
        { name: 'mapUrl', label: 'لینک نقشه', type: 'text', full: true },
        { name: 'sortOrder', label: 'ترتیب نمایش', type: 'number' },
      ],
      columns: [
        { label: 'شعبه', cell: (b) => `<b>${esc(b.name)}</b><div class="muted" style="font-size:11.5px">${esc(b.city)}</div>` },
        { label: 'نشانی', cell: (b) => esc(b.address) },
        { label: 'تلفن', cell: (b) => `<span style="direction:ltr;display:inline-block">${esc(b.phone)}</span>` },
        { label: 'ساعات کاری', cell: (b) => esc(b.hours) },
      ],
    },
    reviews: {
      single: 'نظر',
      note: 'نظرها زیر صفحه همان محصول نمایش داده می‌شوند.',
      fields: [
        { name: 'productSlug', label: 'محصول', type: 'select', required: true, options: () => (state.data.products || []).map((p) => [p.slug, p.name]) },
        { name: 'author', label: 'نام نویسنده', type: 'text', required: true },
        { name: 'rating', label: 'امتیاز (۱ تا ۵)', type: 'number' },
        { name: 'title', label: 'عنوان نظر', type: 'text' },
        { name: 'body', label: 'متن نظر', type: 'textarea', required: true, full: true },
        { name: 'verified', label: 'خرید تأییدشده', type: 'checkbox' },
      ],
      columns: [
        { label: 'محصول', cell: (r) => esc((state.data.products || []).find((p) => p.slug === r.productSlug)?.name || r.productSlug) },
        { label: 'نویسنده', cell: (r) => `<b>${esc(r.author)}</b>` },
        { label: 'امتیاز', cell: (r) => `${N.starsHTML(r.rating)}` },
        { label: 'متن', cell: (r) => `<span style="max-width:420px;display:inline-block">${esc(r.body)}</span>` },
      ],
    },
    posts: {
      single: 'مقاله',
      fields: [
        { name: 'title', label: 'عنوان', type: 'text', required: true, full: true },
        { name: 'slug', label: 'نشانی (اختیاری)', type: 'text' },
        { name: 'tag', label: 'برچسب', type: 'text' },
        { name: 'excerpt', label: 'خلاصه', type: 'textarea', required: true, full: true },
        { name: 'body', label: 'متن کامل', type: 'textarea', full: true },
        { name: 'image', label: 'تصویر', type: 'text', hint: imageHint, full: true },
        { name: 'readMinutes', label: 'زمان مطالعه (دقیقه)', type: 'number' },
        { name: 'featured', label: 'مقاله اصلی صفحه', type: 'checkbox' },
      ],
      columns: [
        { label: 'عنوان', cell: (p) => `<b>${esc(p.title)}</b><div class="muted" style="font-size:11.5px">${esc(p.excerpt || '')}</div>` },
        { label: 'برچسب', cell: (p) => `<span class="tag-mini">${esc(p.tag || '')}</span>` },
        { label: 'زمان مطالعه', cell: (p) => `${fa(p.readMinutes)} دقیقه` },
      ],
    },
    settings: {
      single: 'تنظیمات',
      note: 'این مقادیر در هدر و فوتر همه صفحه‌ها استفاده می‌شوند.',
      fields: [
        { name: 'brandNameFa', label: 'نام فروشگاه (فارسی)', type: 'text', required: true },
        { name: 'brandName', label: 'نام لاتین (لوگو)', type: 'text', required: true },
        { name: 'tagline', label: 'شعار فروشگاه', type: 'text', full: true },
        { name: 'phone', label: 'تلفن', type: 'text', required: true },
        { name: 'phoneHref', label: 'تلفن برای لینک تماس', type: 'text', hint: 'بدون فاصله، مثل 02122134567' },
        { name: 'email', label: 'ایمیل', type: 'text' },
        { name: 'address', label: 'نشانی', type: 'text', required: true, full: true },
        { name: 'hours', label: 'ساعات کاری', type: 'text', full: true },
        { name: 'instagram', label: 'اینستاگرام', type: 'text' },
        { name: 'telegram', label: 'تلگرام', type: 'text' },
        { name: 'whatsapp', label: 'واتس‌اپ', type: 'text' },
      ],
    },
  };

  /* ------------------------------------------------------------------ *
   * helpers
   * ------------------------------------------------------------------ */
  const show = (el, on = true) => el.classList.toggle('hidden', !on);

  function tableHTML(columns, rows, emptyText, opts = {}) {
    if (!rows.length) return `<div class="empty-state" style="padding:34px 10px"><p>${esc(emptyText)}</p></div>`;
    const actions = opts.actions !== false;
    return `<div class="table-wrap"><table class="data"><thead><tr>${columns
      .map((c) => `<th>${esc(c.label)}</th>`)
      .join('')}${actions ? '<th>مدیریت</th>' : ''}</tr></thead><tbody>${rows
      .map(
        (row) => `<tr>${columns.map((c) => `<td>${c.cell(row)}</td>`).join('')}
          ${actions ? `<td><div class="admin-actions">
            <button class="icon-act" data-edit="${esc(row.id || row.slug)}" aria-label="ویرایش">${ICONS.edit}</button>
            <button class="icon-act danger" data-del="${esc(row.id || row.slug)}" aria-label="حذف">${ICONS.trash}</button>
          </div></td>` : ''}</tr>`
      )
      .join('')}</tbody></table></div>`;
  }

  function statCards() {
    const s = state.data.stats || {};
    const cards = [
      ['درآمد کل', toman(s.revenue || 0)],
      ['سفارش‌ها', `${fa(s.orders || 0)} سفارش`],
      ['سفارش‌های باز', `${fa(s.openOrders || 0)} سفارش`],
      ['میانگین سفارش', toman(s.averageOrder || 0)],
      ['کالاهای فروخته‌شده', `${fa(s.itemsSold || 0)} عدد`],
      ['محصولات', `${fa(s.products || 0)} مدل`],
      ['مشتریان', `${fa(s.customers || 0)} نفر`],
      ['پیام‌ها', `${fa(s.messages || 0)} مورد`],
    ];
    return `<div class="admin-stats">${cards
      .map(([label, value]) => `<div class="stat-card"><span>${label}</span><b>${value}</b></div>`)
      .join('')}</div>`;
  }

  function panelHead(title, sub, actionHTML = '') {
    return `<div class="admin-bar"><div><h2>${title}</h2>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div style="display:flex;gap:8px;flex-wrap:wrap">${actionHTML}</div></div>`;
  }

  /* ------------------------------------------------------------------ *
   * panels
   * ------------------------------------------------------------------ */
  function renderOverview() {
    const orders = (state.data.orders || []).slice(0, 5);
    const low = (state.data.products || []).filter((p) => Number(p.stock) <= 5).slice(0, 5);
    return `
      ${statCards()}
      <div class="card-box" style="margin-top:18px">
        ${panelHead('آخرین سفارش‌ها', 'پنج سفارش تازه فروشگاه')}
        ${tableHTML(
          [
            { label: 'شماره', cell: (o) => `<b>${esc(o.orderNumber)}</b>` },
            { label: 'مشتری', cell: (o) => esc(o.customer?.name || '') },
            { label: 'مبلغ', cell: (o) => toman(o.total) },
            { label: 'تاریخ', cell: (o) => fmtDate(o.createdAt) },
            { label: 'وضعیت', cell: (o) => `<span class="tag-mini ${o.status === 'delivered' ? 'on' : ''}">${STATUS[o.status] || o.status}</span>` },
          ],
          orders,
          'هنوز سفارشی ثبت نشده است.',
          { actions: false }
        )}
      </div>
      <div class="card-box" style="margin-top:18px">
        ${panelHead('موجودی کم', 'مدل‌هایی که باید سفارش بدهید')}
        ${tableHTML(
          [
            { label: 'محصول', cell: (p) => `<b>${esc(p.name)}</b>` },
            { label: 'موجودی', cell: (p) => `${fa(p.stock)} عدد` },
            { label: 'قیمت', cell: (p) => toman(p.price) },
          ],
          low,
          'همه مدل‌ها موجودی کافی دارند.',
          { actions: false }
        )}
      </div>`;
  }

  function renderOrders() {
    const rows = (state.data.orders || []).map(
      (o) => `<tr>
        <td><b>${esc(o.orderNumber)}</b></td>
        <td>${esc(o.customer?.name || '')}</td>
        <td><span style="direction:ltr;display:inline-block">${esc(o.customer?.phone || '')}</span></td>
        <td>${esc(o.customer?.city || '')}</td>
        <td>${fa((o.items || []).reduce((s, i) => s + i.qty, 0))} کالا</td>
        <td>${toman(o.total)}</td>
        <td>${fmtDate(o.createdAt)}</td>
        <td>
          <select class="status-select" data-order="${esc(o.id || o.orderNumber)}">
            ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </td>
        <td><div class="admin-actions"><button class="icon-act danger" data-order-del="${esc(o.id || o.orderNumber)}" aria-label="حذف سفارش">${ICONS.trash}</button></div></td>
      </tr>`
    );
    const body = rows.length
      ? `<div class="table-wrap"><table class="data"><thead><tr>
          <th>شماره سفارش</th><th>مشتری</th><th>موبایل</th><th>شهر</th><th>اقلام</th><th>مبلغ</th><th>تاریخ</th><th>وضعیت</th><th>مدیریت</th>
        </tr></thead><tbody>${rows.join('')}</tbody></table></div>`
      : '<div class="empty-state" style="padding:34px 10px"><p>سفارشی ثبت نشده است.</p></div>';
    return `<div class="card-box">
      ${panelHead(
        'سفارش‌های ثبت‌شده',
        `${fa((state.data.orders || []).length)} سفارش`,
        `<select class="select" id="order-filter" aria-label="فیلتر وضعیت" style="min-width:170px">
          <option value="">همه وضعیت‌ها</option>
          ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${state.orderFilter === k ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
        <button class="btn btn-light btn-sm" id="refresh-all">به‌روزرسانی</button>`
      )}
      ${body}
    </div>`;
  }

  function renderCollection(id) {
    const cfg = FORMS[id];
    const rows = state.data[id] || [];
    return `<div class="card-box">
      ${panelHead(
        SECTIONS.find((s) => s.id === id).label,
        `${fa(rows.length)} مورد`,
        `<button class="btn btn-dark btn-sm" data-new="${id}">${ICONS.plus} افزودن ${cfg.single}</button>`
      )}
      ${tableHTML(cfg.columns, rows, `هنوز ${cfg.single}‌ای ثبت نشده است.`)}
    </div>`;
  }

  function renderMessages() {
    const rows = state.data.messages || [];
    const body = rows.length
      ? `<div class="table-wrap"><table class="data"><thead><tr><th>نوع</th><th>فرستنده</th><th>متن</th><th>تاریخ</th><th>وضعیت</th><th>مدیریت</th></tr></thead><tbody>
        ${rows
          .map(
            (m) => `<tr>
              <td>${m.kind === 'newsletter' ? 'خبرنامه' : 'تماس'}</td>
              <td>${esc(m.name || m.email || '—')}</td>
              <td style="max-width:340px">${esc(m.body || m.email || '')}</td>
              <td>${fmtDate(m.createdAt)}</td>
              <td><span class="tag-mini ${m.handled ? 'on' : ''}">${m.handled ? 'بررسی شد' : 'بررسی نشده'}</span></td>
              <td><div class="admin-actions">
                <button class="icon-act" data-msg-handle="${esc(m.id)}" aria-label="بررسی شد">${ICONS.check}</button>
                <button class="icon-act danger" data-msg-del="${esc(m.id)}" aria-label="حذف پیام">${ICONS.trash}</button>
              </div></td>
            </tr>`
          )
          .join('')}
      </tbody></table></div>`
      : '<div class="empty-state" style="padding:34px 10px"><p>پیامی ثبت نشده است.</p></div>';
    return `<div class="card-box">${panelHead('پیام‌ها و خبرنامه', `${fa(rows.length)} مورد`)}${body}</div>`;
  }

  function renderCustomers() {
    const rows = state.data.customers || [];
    return `<div class="card-box">${panelHead('مشتریان', `${fa(rows.length)} نفر`)}
      ${tableHTML(
        [
          { label: 'نام', cell: (c) => `<b>${esc(c.name)}</b>` },
          { label: 'ایمیل', cell: (c) => `<span style="direction:ltr;display:inline-block">${esc(c.email)}</span>` },
          { label: 'موبایل', cell: (c) => `<span style="direction:ltr;display:inline-block">${esc(c.phone || '—')}</span>` },
        ],
        rows,
        'مشتری ثبت‌نام‌شده‌ای نیست.',
        { actions: false }
      )}
    </div>`;
  }

  function renderSettings() {
    const st = state.data.settings || {};
    const cfg = FORMS.settings;
    return `<div class="card-box">
      ${panelHead('تنظیمات سایت', 'نام، تلفن، نشانی و ساعات کاری فروشگاه')}
      <form id="settings-form" class="form-grid" novalidate>
        ${cfg.fields.map((f) => fieldHTML(f, st)).join('')}
        <div class="field full"><div class="field-error" id="settings-error"></div></div>
        <div class="field full" style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn-dark" type="submit">ذخیره تنظیمات</button>
          <button class="btn btn-light" type="button" id="settings-reset">بازگردانی مقادیر فعلی</button>
        </div>
      </form>
    </div>`;
  }

  function renderPanel() {
    const main = $('#admin-main');
    if (state.tab === 'overview') main.innerHTML = renderOverview();
    else if (state.tab === 'orders') main.innerHTML = renderOrders();
    else if (state.tab === 'messages') main.innerHTML = renderMessages();
    else if (state.tab === 'customers') main.innerHTML = renderCustomers();
    else if (state.tab === 'settings') main.innerHTML = renderSettings();
    else main.innerHTML = renderCollection(state.tab);
    bindPanelEvents();
  }

  function renderNav() {
    $('#admin-nav').innerHTML = SECTIONS.map((s) => {
      const list = state.data[s.id];
      const count = Array.isArray(list) ? list.length : '';
      return `<button data-tab="${s.id}" class="${state.tab === s.id ? 'active' : ''}">
        <span style="width:16px;height:16px;display:inline-flex">${ICONS[s.icon]}</span>
        ${s.label}${count !== '' ? `<span class="count">${fa(count)}</span>` : ''}
      </button>`;
    }).join('');
    $$('#admin-nav button').forEach((btn) =>
      btn.addEventListener('click', () => {
        state.tab = btn.dataset.tab;
        renderNav();
        renderPanel();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      })
    );
  }

  /* ------------------------------------------------------------------ *
   * editor form
   * ------------------------------------------------------------------ */
  function fieldHTML(f, item) {
    const val = item ? item[f.name] : '';
    const id = `fld-${f.name}`;
    const hint = f.hint ? `<span class="muted" style="font-size:11px">${esc(f.hint)}</span>` : '';
    if (f.type === 'checkbox') {
      return `<div class="field" style="align-content:center">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
          <input type="checkbox" id="${id}" name="${f.name}" ${val ? 'checked' : ''} style="width:auto;accent-color:#221f19">
          ${esc(f.label)}
        </label>
      </div>`;
    }
    if (f.type === 'select') {
      const options = (f.options ? f.options() : []).map(([v, label]) => `<option value="${esc(v)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(label)}</option>`);
      return `<div class="field ${f.full ? 'full' : ''}">
        <label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>
        <select id="${id}" name="${f.name}" ${f.required ? 'required' : ''}>${options.join('')}</select>${hint}
      </div>`;
    }
    if (f.type === 'textarea') {
      return `<div class="field ${f.full ? 'full' : ''}">
        <label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>
        <textarea id="${id}" name="${f.name}" ${f.required ? 'required' : ''}>${esc(Array.isArray(val) ? val.join('، ') : val)}</textarea>${hint}
      </div>`;
    }
    const type = f.type === 'number' ? 'number' : 'text';
    const v = Array.isArray(val) ? val.join('، ') : val;
    return `<div class="field ${f.full ? 'full' : ''}">
      <label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>
      <input id="${id}" name="${f.name}" type="${type}" value="${esc(v)}" ${f.required ? 'required' : ''}>
      ${hint}
    </div>`;
  }

  let editing = { section: null, item: null };

  function openEditor(section, item) {
    const cfg = FORMS[section];
    editing = { section, item };
    const isSettings = section === 'settings';
    $('#modal').innerHTML = `
      <h3>${item ? `ویرایش ${cfg.single}` : `افزودن ${cfg.single}`}</h3>
      <p class="modal-sub">${esc(cfg.note || '')}</p>
      <form id="editor-form" class="form-grid" novalidate>
        ${cfg.fields.map((f) => fieldHTML(f, item)).join('')}
        <div class="field full"><div class="field-error" id="editor-error"></div></div>
        <div class="field full modal-foot">
          <button class="btn btn-dark" type="submit">${isSettings ? 'ذخیره تنظیمات' : item ? 'ذخیره تغییرات' : 'ثبت'}</button>
          <button class="btn btn-light" type="button" id="editor-cancel">انصراف</button>
        </div>
      </form>`;
    $('#modal').classList.remove('hidden');
    $('#modal-backdrop').classList.add('open');
    $('#editor-cancel').addEventListener('click', closeEditor);
    $('#editor-form').addEventListener('submit', submitEditor);
    setTimeout(() => $('#modal input, #modal select, #modal textarea')?.focus(), 60);
  }

  function closeEditor() {
    $('#modal-backdrop').classList.remove('open');
    $('#modal').classList.add('hidden');
    $('#modal').innerHTML = '';
  }

  async function submitEditor(e) {
    e.preventDefault();
    const isSettingsForm = e.target.id === 'settings-form';
    const section = isSettingsForm ? 'settings' : editing.section;
    const item = isSettingsForm ? null : editing.item;
    const cfg = FORMS[section];
    const form = e.target;
    const body = {};
    cfg.fields.forEach((f) => {
      const el = form.querySelector(`[name="${f.name}"]`);
      if (!el) return;
      body[f.name] = f.type === 'checkbox' ? el.checked : el.value;
    });
    const errBox = form.querySelector('.field-error');
    const btn = form.querySelector('button[type="submit"]');
    const showError = (msg) => {
      if (errBox) errBox.textContent = msg;
      N.toast(msg, 'err');
    };
    if (errBox) errBox.textContent = '';
    const missing = cfg.fields.find((f) => f.required && !String(body[f.name] == null ? '' : body[f.name]).trim());
    if (missing) {
      showError(`«${missing.label}» را کامل وارد کنید.`);
      form.querySelector(`[name="${missing.name}"]`)?.focus();
      return;
    }
    const badNumber = cfg.fields.find((f) => f.type === 'number' && String(body[f.name]).trim() !== '' && Number.isNaN(Number(body[f.name])));
    if (badNumber) {
      showError(`«${badNumber.label}» باید عدد باشد.`);
      form.querySelector(`[name="${badNumber.name}"]`)?.focus();
      return;
    }
    btn.disabled = true;
    try {
      if (section === 'settings') {
        const saved = await N.api('/admin/settings', { method: 'PATCH', body: JSON.stringify(body) });
        D.applyContent({ settings: saved });
        state.data.settings = saved;
        N.renderFooter();
        N.toast('تنظیمات ذخیره شد', 'ok');
        closeEditor();
        renderPanel();
        return;
      }
      const path = item ? `/admin/${section}/${encodeURIComponent(item.id || item.slug)}` : `/admin/${section}`;
      await N.api(path, { method: item ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      N.toast(item ? 'تغییرات ذخیره شد' : `${cfg.single} اضافه شد`, 'ok');
      closeEditor();
      await refresh(section);
    } catch (err) {
      showError(err.message || 'ذخیره نشد');
    } finally {
      btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------ *
   * delete confirmation
   * ------------------------------------------------------------------ */
  function confirmDelete(title, text, onYes) {
    $('#confirm-box').innerHTML = `
      <h3>${esc(title)}</h3>
      <p>${esc(text)}</p>
      <div class="modal-foot">
        <button class="btn btn-dark" id="confirm-yes">بله، حذف شود</button>
        <button class="btn btn-light" id="confirm-no">انصراف</button>
      </div>`;
    $('#confirm-box').classList.remove('hidden');
    $('#confirm-backdrop').classList.add('open');
    const close = () => {
      $('#confirm-backdrop').classList.remove('open');
      $('#confirm-box').classList.add('hidden');
    };
    $('#confirm-no').addEventListener('click', close);
    $('#confirm-yes').addEventListener('click', async () => {
      close();
      await onYes();
    });
  }

  /* ------------------------------------------------------------------ *
   * data
   * ------------------------------------------------------------------ */
  async function refresh(section) {
    if (section === 'settings') {
      state.data.settings = await N.api('/admin/settings');
    } else if (section === 'orders') {
      state.data.orders = await N.api(`/admin/orders${state.orderFilter ? `?status=${state.orderFilter}` : ''}`);
      state.data.stats = await N.api('/admin/stats');
    } else if (section === 'messages') {
      state.data.messages = await N.api('/admin/messages');
    } else if (section === 'customers') {
      state.data.customers = await N.api('/admin/customers');
    } else {
      const list = await N.api(`/admin/${section}`);
      state.data[section] = list;
      D.applyContent({ [section]: list });
      if (section === 'products' || section === 'categories') state.data.stats = await N.api('/admin/stats');
    }
    renderNav();
    renderPanel();
  }

  async function loadAll() {
    const [stats, orders, products, categories, branches, reviews, posts, messages, customers, settings] = await Promise.all([
      N.api('/admin/stats'),
      N.api('/admin/orders'),
      N.api('/admin/products'),
      N.api('/admin/categories'),
      N.api('/admin/branches'),
      N.api('/admin/reviews'),
      N.api('/admin/posts'),
      N.api('/admin/messages'),
      N.api('/admin/customers'),
      N.api('/admin/settings'),
    ]);
    state.data = { stats, orders, products, categories, branches, reviews, posts, messages, customers, settings };
    state.loaded = true;
  }

  /* ------------------------------------------------------------------ *
   * panel events
   * ------------------------------------------------------------------ */
  function bindPanelEvents() {
    $$('[data-new]').forEach((btn) => btn.addEventListener('click', () => openEditor(btn.dataset.new, null)));

    $$('[data-edit]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const id = btn.dataset.edit;
        const list = state.data[state.tab] || [];
        const item = list.find((x) => String(x.id) === id || String(x.slug) === id);
        if (item) openEditor(state.tab, item);
      })
    );

    $$('[data-del]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const id = btn.dataset.del;
        const list = state.data[state.tab] || [];
        const item = list.find((x) => String(x.id) === id || String(x.slug) === id);
        if (!item) return;
        const label = item.name || item.title || item.author || id;
        const section = state.tab;
        confirmDelete(
          `حذف ${FORMS[section].single}`,
          `«${label}» برای همیشه حذف می‌شود. این کار برگشت‌پذیر نیست.`,
          async () => {
            try {
              await N.api(`/admin/${section}/${encodeURIComponent(id)}`, { method: 'DELETE' });
              N.toast('حذف شد', 'ok');
              await refresh(section);
            } catch (err) {
              N.toast(err.message || 'حذف نشد', 'err');
            }
          }
        );
      })
    );

    const filter = $('#order-filter');
    if (filter)
      filter.addEventListener('change', async () => {
        state.orderFilter = filter.value;
        await refresh('orders');
      });

    const refreshBtn = $('#refresh-all');
    if (refreshBtn)
      refreshBtn.addEventListener('click', async () => {
        await refresh('orders');
        N.toast('به‌روز شد');
      });

    $$('[data-order]').forEach((sel) =>
      sel.addEventListener('change', async () => {
        try {
          await N.api(`/admin/orders/${encodeURIComponent(sel.dataset.order)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: sel.value }),
          });
          N.toast('وضعیت سفارش به‌روز شد', 'ok');
          state.data.stats = await N.api('/admin/stats');
          renderNav();
        } catch (err) {
          N.toast(err.message, 'err');
        }
      })
    );

    $$('[data-order-del]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const id = btn.dataset.orderDel;
        confirmDelete('حذف سفارش', 'این سفارش از فهرست پنل حذف می‌شود. مطمئنید؟', async () => {
          try {
            await N.api(`/admin/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
            N.toast('سفارش حذف شد', 'ok');
            await refresh('orders');
          } catch (err) {
            N.toast(err.message, 'err');
          }
        });
      })
    );

    $$('[data-msg-handle]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        try {
          await N.api(`/admin/messages/${encodeURIComponent(btn.dataset.msgHandle)}`, {
            method: 'PATCH',
            body: JSON.stringify({ handled: true }),
          });
          await refresh('messages');
        } catch (err) {
          N.toast(err.message, 'err');
        }
      })
    );

    $$('[data-msg-del]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const id = btn.dataset.msgDel;
        confirmDelete('حذف پیام', 'این پیام از فهرست پاک می‌شود.', async () => {
          try {
            await N.api(`/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE' });
            N.toast('پیام حذف شد', 'ok');
            await refresh('messages');
          } catch (err) {
            N.toast(err.message, 'err');
          }
        });
      })
    );

    const settingsForm = $('#settings-form');
    if (settingsForm) settingsForm.addEventListener('submit', submitEditor);
    const resetBtn = $('#settings-reset');
    if (resetBtn)
      resetBtn.addEventListener('click', () => {
        renderPanel();
        N.toast('فرم به مقادیر ذخیره‌شده برگشت');
      });
  }

  /* ------------------------------------------------------------------ *
   * boot
   * ------------------------------------------------------------------ */
  function showGate() {
    show($('#admin-gate'));
    show($('#admin-dashboard'), false);
    show($('#admin-logout'), false);
  }

  async function boot() {
    const user = N.currentUser();
    if (!user || user.role !== 'admin') return showGate();
    show($('#admin-gate'), false);
    show($('#admin-dashboard'));
    show($('#admin-logout'));
    $('#admin-subtitle').textContent = `وارد شده به عنوان ${user.name}`;
    await loadAll();
    renderNav();
    renderPanel();
  }

  $('#admin-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    try {
      const res = await N.api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: $('#admin-email').value, password: $('#admin-password').value }),
      });
      if (res.user.role !== 'admin') {
        N.toast('این حساب دسترسی مدیریت ندارد.', 'err');
        btn.disabled = false;
        return;
      }
      N.setSession(res);
      N.toast('خوش آمدید', 'ok');
      await boot();
    } catch (err) {
      N.toast(err.message, 'err');
      btn.disabled = false;
    }
  });

  $('#admin-logout').addEventListener('click', () => {
    N.clearSession();
    showGate();
    N.toast('از پنل خارج شدید');
  });

  $('#modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeEditor();
  });
  $('#confirm-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'confirm-backdrop') {
      $('#confirm-backdrop').classList.remove('open');
      $('#confirm-box').classList.add('hidden');
    }
  });

  boot().catch((err) => N.toast(err.message || 'خطا در بارگذاری پنل', 'err'));
})();
