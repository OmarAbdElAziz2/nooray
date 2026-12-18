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
  const toman = (n) => `${N.fmtNum(n)} ر.س`;
  const fa = (n) => N.fa(n);

  const STATUS = {
    pending: 'بانتظار الدفع',
    paid: 'مدفوع',
    processing: 'قيد التجهيز',
    shipped: 'تم الشحن',
    delivered: 'تم التوصيل',
    canceled: 'ملغى',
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
    { id: 'overview', label: 'الرئيسية', icon: 'grid' },
    { id: 'orders', label: 'الطلبات', icon: 'bag' },
    { id: 'products', label: 'المنتجات', icon: 'box' },
    { id: 'categories', label: 'التصنيفات', icon: 'tags' },
    { id: 'branches', label: 'الفروع', icon: 'pin' },
    { id: 'reviews', label: 'تقييمات العملاء', icon: 'star' },
    { id: 'posts', label: 'مقالات المجلة', icon: 'doc' },
    { id: 'messages', label: 'الرسائل', icon: 'mail' },
    { id: 'customers', label: 'العملاء', icon: 'users' },
    { id: 'settings', label: 'إعدادات الموقع', icon: 'gear' },
  ];

  const imageHint = 'مسار الصورة داخل مجلد img، مثل img/p-cateye.jpg';

  const FORMS = {
    products: {
      single: 'محصول',
      note: 'الاسم والسعر مطلوبان. افصل الألوان والمزايا والصور بفاصلة.',
      fields: [
        { name: 'name', label: 'اسم المنتج', type: 'text', required: true, full: true },
        { name: 'slug', label: 'رابط الصفحة (اختياري)', type: 'text', hint: 'اتركه فارغًا ليُبنى من الاسم' },
        { name: 'category', label: 'التصنيف', type: 'select', options: () => (state.data.categories || []).map((c) => [c.slug, c.name]), required: true },
        { name: 'price', label: 'السعر (ر.س)', type: 'number', required: true },
        { name: 'oldPrice', label: 'السعر قبل التخفيض', type: 'number' },
        { name: 'stock', label: 'المخزون', type: 'number' },
        { name: 'badge', label: 'الشارة (الأكثر مبيعًا، جديد…)', type: 'text' },
        { name: 'tagline', label: 'وصف قصير', type: 'text', full: true },
        { name: 'gender', label: 'مناسب لـ', type: 'select', options: () => [['نسائي', 'نسائي'], ['رجالي', 'رجالي'], ['للجنسين', 'للجنسين'], ['أطفال', 'أطفال']] },
        { name: 'lens', label: 'العدسة', type: 'text' },
        { name: 'frame', label: 'الإطار', type: 'text' },
        { name: 'colors', label: 'الألوان', type: 'text', hint: 'أسود، بني' },
        { name: 'images', label: 'الصور', type: 'text', hint: imageHint, full: true },
        { name: 'features', label: 'المزايا', type: 'textarea', hint: 'كل ميزة بفاصلة أو في سطر', full: true },
        { name: 'description', label: 'الوصف', type: 'textarea', full: true },
        { name: 'rating', label: 'التقييم (0 إلى 5)', type: 'number' },
        { name: 'reviewCount', label: 'عدد التقييمات', type: 'number' },
        { name: 'sortOrder', label: 'ترتيب العرض', type: 'number' },
        { name: 'bestseller', label: 'يظهر في الأكثر مبيعًا', type: 'checkbox' },
        { name: 'isNew', label: 'شارة وصل حديثًا', type: 'checkbox' },
      ],
      columns: [
        { label: 'الاسم', cell: (p) => `<b>${esc(p.name)}</b><div class="muted" style="font-size:11.5px">${esc(p.tagline || '')}</div>` },
        { label: 'التصنيف', cell: (p) => esc((state.data.categories || []).find((c) => c.slug === p.category)?.name || p.category) },
        { label: 'السعر', cell: (p) => toman(p.price) },
        { label: 'المخزون', cell: (p) => fa(p.stock == null ? 0 : p.stock) },
        { label: 'الحالة', cell: (p) => `${p.bestseller ? '<span class="tag-mini on">الأكثر مبيعًا</span> ' : ''}${p.isNew ? '<span class="tag-mini">جديد</span>' : ''}` },
      ],
    },
    categories: {
      single: 'التصنيف',
      note: 'لا يمكن حذف تصنيف يحتوي منتجات؛ انقل منتجاته أولًا.',
      fields: [
        { name: 'name', label: 'اسم التصنيف', type: 'text', required: true },
        { name: 'slug', label: 'الرابط (اختياري)', type: 'text', hint: 'مثل men أو optical' },
        { name: 'caption', label: 'وصف قصير', type: 'text', full: true },
        { name: 'image', label: 'الصورة', type: 'text', hint: imageHint, full: true },
        { name: 'sortOrder', label: 'ترتيب العرض', type: 'number' },
      ],
      columns: [
        { label: 'نام', cell: (c) => `<b>${esc(c.name)}</b><div class="muted" style="font-size:11.5px">${esc(c.caption || '')}</div>` },
        { label: 'الرابط', cell: (c) => esc(c.slug) },
        { label: 'عدد المنتجات', cell: (c) => fa((state.data.products || []).filter((p) => p.category === c.slug).length) },
        { label: 'الترتيب', cell: (c) => fa(c.sortOrder) },
      ],
    },
    branches: {
      single: 'الفرع',
      fields: [
        { name: 'name', label: 'اسم الفرع', type: 'text', required: true },
        { name: 'city', label: 'المدينة', type: 'text', required: true },
        { name: 'address', label: 'العنوان', type: 'text', required: true, full: true },
        { name: 'phone', label: 'الهاتف', type: 'text', required: true },
        { name: 'hours', label: 'ساعات العمل', type: 'text' },
        { name: 'mapUrl', label: 'رابط الخريطة', type: 'text', full: true },
        { name: 'sortOrder', label: 'ترتيب العرض', type: 'number' },
      ],
      columns: [
        { label: 'الفرع', cell: (b) => `<b>${esc(b.name)}</b><div class="muted" style="font-size:11.5px">${esc(b.city)}</div>` },
        { label: 'العنوان', cell: (b) => esc(b.address) },
        { label: 'الهاتف', cell: (b) => `<span style="direction:ltr;display:inline-block">${esc(b.phone)}</span>` },
        { label: 'ساعات العمل', cell: (b) => esc(b.hours) },
      ],
    },
    reviews: {
      single: 'تقييم',
      note: 'تظهر التقييمات أسفل صفحة المنتج نفسه.',
      fields: [
        { name: 'productSlug', label: 'المنتج', type: 'select', required: true, options: () => (state.data.products || []).map((p) => [p.slug, p.name]) },
        { name: 'author', label: 'اسم الكاتب', type: 'text', required: true },
        { name: 'rating', label: 'التقييم (1 إلى 5)', type: 'number' },
        { name: 'title', label: 'عنوان التقييم', type: 'text' },
        { name: 'body', label: 'نص التقييم', type: 'textarea', required: true, full: true },
        { name: 'verified', label: 'شراء موثّق', type: 'checkbox' },
      ],
      columns: [
        { label: 'المنتج', cell: (r) => esc((state.data.products || []).find((p) => p.slug === r.productSlug)?.name || r.productSlug) },
        { label: 'الكاتب', cell: (r) => `<b>${esc(r.author)}</b>` },
        { label: 'التقييم', cell: (r) => `${N.starsHTML(r.rating)}` },
        { label: 'النص', cell: (r) => `<span style="max-width:420px;display:inline-block">${esc(r.body)}</span>` },
      ],
    },
    posts: {
      single: 'مقال',
      fields: [
        { name: 'title', label: 'العنوان', type: 'text', required: true, full: true },
        { name: 'slug', label: 'الرابط (اختياري)', type: 'text' },
        { name: 'tag', label: 'الوسم', type: 'text' },
        { name: 'excerpt', label: 'الملخص', type: 'textarea', required: true, full: true },
        { name: 'body', label: 'النص الكامل', type: 'textarea', full: true },
        { name: 'image', label: 'الصورة', type: 'text', hint: imageHint, full: true },
        { name: 'readMinutes', label: 'زمن القراءة (دقائق)', type: 'number' },
        { name: 'featured', label: 'المقال الرئيسي في الصفحة', type: 'checkbox' },
      ],
      columns: [
        { label: 'العنوان', cell: (p) => `<b>${esc(p.title)}</b><div class="muted" style="font-size:11.5px">${esc(p.excerpt || '')}</div>` },
        { label: 'الوسم', cell: (p) => `<span class="tag-mini">${esc(p.tag || '')}</span>` },
        { label: 'زمن القراءة', cell: (p) => `${fa(p.readMinutes)} دقيقة` },
      ],
    },
    settings: {
      single: 'الإعدادات',
      note: 'تظهر هذه القيم في رأس وتذييل كل الصفحات.',
      fields: [
        { name: 'brandNameAr', label: 'اسم المتجر (بالعربية)', type: 'text', required: true },
        { name: 'brandName', label: 'الاسم اللاتيني (الشعار)', type: 'text', required: true },
        { name: 'tagline', label: 'شعار المتجر', type: 'text', full: true },
        { name: 'phone', label: 'الهاتف', type: 'text', required: true },
        { name: 'phoneHref', label: 'الهاتف لرابط الاتصال', type: 'text', hint: 'بدون مسافات، مثل 0114567890' },
        { name: 'email', label: 'البريد الإلكتروني', type: 'text' },
        { name: 'address', label: 'العنوان', type: 'text', required: true, full: true },
        { name: 'hours', label: 'ساعات العمل', type: 'text', full: true },
        { name: 'instagram', label: 'إنستغرام', type: 'text' },
        { name: 'telegram', label: 'تيليغرام', type: 'text' },
        { name: 'whatsapp', label: 'واتساب', type: 'text' },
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
      .join('')}${actions ? '<th>إدارة</th>' : ''}</tr></thead><tbody>${rows
      .map(
        (row) => `<tr>${columns.map((c) => `<td>${c.cell(row)}</td>`).join('')}
          ${actions ? `<td><div class="admin-actions">
            <button class="icon-act" data-edit="${esc(row.id || row.slug)}" aria-label="تعديل">${ICONS.edit}</button>
            <button class="icon-act danger" data-del="${esc(row.id || row.slug)}" aria-label="حذف">${ICONS.trash}</button>
          </div></td>` : ''}</tr>`
      )
      .join('')}</tbody></table></div>`;
  }

  function statCards() {
    const s = state.data.stats || {};
    const cards = [
      ['إجمالي الإيرادات', toman(s.revenue || 0)],
      ['الطلبات', `${fa(s.orders || 0)} طلب`],
      ['الطلبات المفتوحة', `${fa(s.openOrders || 0)} طلب`],
      ['متوسط الطلب', toman(s.averageOrder || 0)],
      ['المنتجات المبيعة', `${fa(s.itemsSold || 0)} قطعة`],
      ['المنتجات', `${fa(s.products || 0)} موديل`],
      ['العملاء', `${fa(s.customers || 0)} عميل`],
      ['الرسائل', `${fa(s.messages || 0)} رسالة`],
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
        ${panelHead('أحدث الطلبات', 'آخر خمسة طلبات في المتجر')}
        ${tableHTML(
          [
            { label: 'الرقم', cell: (o) => `<b>${esc(o.orderNumber)}</b>` },
            { label: 'العميل', cell: (o) => esc(o.customer?.name || '') },
            { label: 'المبلغ', cell: (o) => toman(o.total) },
            { label: 'التاريخ', cell: (o) => fmtDate(o.createdAt) },
            { label: 'الحالة', cell: (o) => `<span class="tag-mini ${o.status === 'delivered' ? 'on' : ''}">${STATUS[o.status] || o.status}</span>` },
          ],
          orders,
          'لم يُسجَّل أي طلب بعد.',
          { actions: false }
        )}
      </div>
      <div class="card-box" style="margin-top:18px">
        ${panelHead('مخزون منخفض', 'موديلات تحتاج إعادة طلب')}
        ${tableHTML(
          [
            { label: 'المنتج', cell: (p) => `<b>${esc(p.name)}</b>` },
            { label: 'المخزون', cell: (p) => `${fa(p.stock)} عدد` },
            { label: 'السعر', cell: (p) => toman(p.price) },
          ],
          low,
          'كل الموديلات لديها مخزون كافٍ.',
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
        <td><div class="admin-actions"><button class="icon-act danger" data-order-del="${esc(o.id || o.orderNumber)}" aria-label="حذف طلب">${ICONS.trash}</button></div></td>
      </tr>`
    );
    const body = rows.length
      ? `<div class="table-wrap"><table class="data"><thead><tr>
          <th>رقم الطلب</th><th>العميل</th><th>الجوال</th><th>المدينة</th><th>المنتجات</th><th>المبلغ</th><th>التاريخ</th><th>الحالة</th><th>إدارة</th>
        </tr></thead><tbody>${rows.join('')}</tbody></table></div>`
      : '<div class="empty-state" style="padding:34px 10px"><p>لا طلبات مسجّلة.</p></div>';
    return `<div class="card-box">
      ${panelHead(
        'الطلبات المسجّلة',
        `${fa((state.data.orders || []).length)} طلب`,
        `<select class="select" id="order-filter" aria-label="تصفية الحالة" style="min-width:170px">
          <option value="">كل الحالات</option>
          ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${state.orderFilter === k ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
        <button class="btn btn-light btn-sm" id="refresh-all">تحديث</button>`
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
      ${tableHTML(cfg.columns, rows, `لا يوجد ${cfg.single} بعد.`)}
    </div>`;
  }

  function renderMessages() {
    const rows = state.data.messages || [];
    const body = rows.length
      ? `<div class="table-wrap"><table class="data"><thead><tr><th>النوع</th><th>المرسل</th><th>النص</th><th>التاريخ</th><th>الحالة</th><th>إدارة</th></tr></thead><tbody>
        ${rows
          .map(
            (m) => `<tr>
              <td>${m.kind === 'newsletter' ? 'خبرنامه' : 'تماس'}</td>
              <td>${esc(m.name || m.email || '—')}</td>
              <td style="max-width:340px">${esc(m.body || m.email || '')}</td>
              <td>${fmtDate(m.createdAt)}</td>
              <td><span class="tag-mini ${m.handled ? 'on' : ''}">${m.handled ? 'تمت المراجعة' : 'لم تُراجع'}</span></td>
              <td><div class="admin-actions">
                <button class="icon-act" data-msg-handle="${esc(m.id)}" aria-label="تمت المراجعة">${ICONS.check}</button>
                <button class="icon-act danger" data-msg-del="${esc(m.id)}" aria-label="حذف الرسالة">${ICONS.trash}</button>
              </div></td>
            </tr>`
          )
          .join('')}
      </tbody></table></div>`
      : '<div class="empty-state" style="padding:34px 10px"><p>لا رسائل مسجّلة.</p></div>';
    return `<div class="card-box">${panelHead('الرسائل والنشرة', `${fa(rows.length)} رسالة`)}${body}</div>`;
  }

  function renderCustomers() {
    const rows = state.data.customers || [];
    return `<div class="card-box">${panelHead('العملاء', `${fa(rows.length)} عميل`)}
      ${tableHTML(
        [
          { label: 'نام', cell: (c) => `<b>${esc(c.name)}</b>` },
          { label: 'البريد الإلكتروني', cell: (c) => `<span style="direction:ltr;display:inline-block">${esc(c.email)}</span>` },
          { label: 'الجوال', cell: (c) => `<span style="direction:ltr;display:inline-block">${esc(c.phone || '—')}</span>` },
        ],
        rows,
        'لا عملاء مسجّلين.',
        { actions: false }
      )}
    </div>`;
  }

  function renderSettings() {
    const st = state.data.settings || {};
    const cfg = FORMS.settings;
    return `<div class="card-box">
      ${panelHead('إعدادات الموقع', 'اسم المتجر والهاتف والعنوان وساعات العمل')}
      <form id="settings-form" class="form-grid" novalidate>
        ${cfg.fields.map((f) => fieldHTML(f, st)).join('')}
        <div class="field full"><div class="field-error" id="settings-error"></div></div>
        <div class="field full" style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn-dark" type="submit">حفظ الإعدادات</button>
          <button class="btn btn-light" type="button" id="settings-reset">استعادة القيم المحفوظة</button>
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
      <h3>${item ? `تعديل ${cfg.single}` : `إضافة ${cfg.single}`}</h3>
      <p class="modal-sub">${esc(cfg.note || '')}</p>
      <form id="editor-form" class="form-grid" novalidate>
        ${cfg.fields.map((f) => fieldHTML(f, item)).join('')}
        <div class="field full"><div class="field-error" id="editor-error"></div></div>
        <div class="field full modal-foot">
          <button class="btn btn-dark" type="submit">${isSettings ? 'حفظ الإعدادات' : item ? 'حفظ التعديلات' : 'تسجيل'}</button>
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
      showError(`«${missing.label}» مطلوب.`);
      form.querySelector(`[name="${missing.name}"]`)?.focus();
      return;
    }
    const badNumber = cfg.fields.find((f) => f.type === 'number' && String(body[f.name]).trim() !== '' && Number.isNaN(Number(body[f.name])));
    if (badNumber) {
      showError(`«${badNumber.label}» يجب أن يكون رقمًا.`);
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
        N.toast('تم حفظ الإعدادات', 'ok');
        closeEditor();
        renderPanel();
        return;
      }
      const path = item ? `/admin/${section}/${encodeURIComponent(item.id || item.slug)}` : `/admin/${section}`;
      await N.api(path, { method: item ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      N.toast(item ? 'تم حفظ التعديلات' : `تمت إضافة ${cfg.single}`, 'ok');
      closeEditor();
      await refresh(section);
    } catch (err) {
      showError(err.message || 'لم يتم الحفظ');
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
        <button class="btn btn-dark" id="confirm-yes">بله، يُحذف</button>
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
          `سيُحذف «${label}» نهائيًا. لا يمكن التراجع عن هذا الإجراء.`,
          async () => {
            try {
              await N.api(`/admin/${section}/${encodeURIComponent(id)}`, { method: 'DELETE' });
              N.toast('تم الحذف', 'ok');
              await refresh(section);
            } catch (err) {
              N.toast(err.message || 'لم يتم الحذف', 'err');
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
        N.toast('تم التحديث');
      });

    $$('[data-order]').forEach((sel) =>
      sel.addEventListener('change', async () => {
        try {
          await N.api(`/admin/orders/${encodeURIComponent(sel.dataset.order)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: sel.value }),
          });
          N.toast('تم تحديث حالة الطلب', 'ok');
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
        confirmDelete('حذف الطلب', 'سيُحذف هذا الطلب من اللوحة. هل أنت متأكد؟', async () => {
          try {
            await N.api(`/admin/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
            N.toast('طلب حذف شد', 'ok');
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
        confirmDelete('حذف الرسالة', 'ستُحذف هذه الرسالة من القائمة.', async () => {
          try {
            await N.api(`/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE' });
            N.toast('تم حذف الرسالة', 'ok');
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
        N.toast('أُعيدت القيم المحفوظة');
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
    $('#admin-subtitle').textContent = `مسجّل الدخول باسم ${user.name}`;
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
        N.toast('هذا الحساب لا يملك صلاحية الإدارة.', 'err');
        btn.disabled = false;
        return;
      }
      N.setSession(res);
      N.toast('أهلًا بك', 'ok');
      await boot();
    } catch (err) {
      N.toast(err.message, 'err');
      btn.disabled = false;
    }
  });

  $('#admin-logout').addEventListener('click', () => {
    N.clearSession();
    showGate();
    N.toast('تم تسجيل الخروج');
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

  boot().catch((err) => N.toast(err.message || 'تعذّر تحميل اللوحة', 'err'));
})();
