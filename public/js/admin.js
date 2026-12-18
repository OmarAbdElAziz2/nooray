/* Admin dashboard: gated by the admin login, reads orders/messages/products. */
(function () {
  const N = window.Nooray;
  N.renderHeader('');
  N.renderFooter();

  const $ = (s) => document.querySelector(s);
  const statusFa = {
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

  function showGate() {
    $('#admin-gate').classList.remove('hidden');
    $('#admin-dashboard').classList.add('hidden');
    $('#admin-logout').classList.add('hidden');
  }

  async function boot() {
    const user = N.currentUser();
    if (!user || user.role !== 'admin') return showGate();

    $('#admin-gate').classList.add('hidden');
    $('#admin-dashboard').classList.remove('hidden');
    $('#admin-logout').classList.remove('hidden');
    $('#admin-subtitle').textContent = `وارد شده به عنوان ${user.name}`;

    await Promise.all([loadStats(), loadOrders(), loadMessages(), loadProducts(), loadCustomers()]);
  }

  async function loadStats() {
    const s = await N.api('/admin/stats');
    const cards = [
      ['درآمد کل', N.toman(s.revenue)],
      ['سفارش‌ها', `${N.fa(s.orders)} سفارش`],
      ['سفارش‌های باز', `${N.fa(s.openOrders)} سفارش`],
      ['میانگین سفارش', N.toman(s.averageOrder)],
      ['کالاهای فروخته‌شده', `${N.fa(s.itemsSold)} عدد`],
      ['محصولات', `${N.fa(s.products)} مدل`],
      ['مشتریان', `${N.fa(s.customers)} نفر`],
      ['پیام‌ها', `${N.fa(s.messages)} مورد`],
    ];
    $('#admin-stats').innerHTML = cards
      .map(([label, value]) => `<div class="stat-card"><span>${label}</span><b>${value}</b></div>`)
      .join('');
  }

  async function loadOrders() {
    const filter = $('#order-filter').value;
    const orders = await N.api(`/admin/orders${filter ? `?status=${filter}` : ''}`);
    const tbody = $('#orders-table tbody');
    if (!orders.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="muted">سفارشی با این فیلتر نیست.</td></tr>`;
      return;
    }
    tbody.innerHTML = orders
      .map(
        (o) => `<tr>
          <td class="num"><b>${o.orderNumber}</b></td>
          <td>${o.customer.name}</td>
          <td class="num" style="direction:ltr;text-align:right">${o.customer.phone}</td>
          <td>${o.customer.city}</td>
          <td>${N.fa(o.items.reduce((s, i) => s + i.qty, 0))} کالا</td>
          <td class="num">${N.toman(o.total)}</td>
          <td class="num">${fmtDate(o.createdAt)}</td>
          <td>
            <select class="status-select" data-order="${o.id || o._id}">
              ${Object.entries(statusFa)
                .map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`)
                .join('')}
            </select>
          </td>
        </tr>`
      )
      .join('');

    tbody.querySelectorAll('.status-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await N.api(`/admin/orders/${sel.dataset.order}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: sel.value }),
          });
          N.toast('وضعیت سفارش به‌روز شد', 'ok');
          await loadStats();
        } catch (err) {
          N.toast(err.message, 'err');
        }
      });
    });
  }

  async function loadMessages() {
    const messages = await N.api('/admin/messages');
    const tbody = $('#messages-table tbody');
    if (!messages.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="muted">پیامی ثبت نشده.</td></tr>`;
      return;
    }
    tbody.innerHTML = messages
      .map(
        (m) => `<tr>
          <td>${m.kind === 'newsletter' ? 'خبرنامه' : 'تماس'}</td>
          <td>${m.name || m.email || '—'}</td>
          <td style="max-width:320px">${m.body || m.email || ''}</td>
          <td class="num">${fmtDate(m.createdAt)}</td>
        </tr>`
      )
      .join('');
  }

  async function loadProducts() {
    const products = await N.api('/admin/products');
    $('#products-note').textContent = `${N.fa(products.length)} مدل در کاتالوگ`;
    $('#products-table tbody').innerHTML = products
      .map(
        (p) => `<tr>
          <td>${p.name}</td>
          <td>${p.categoryName || p.category}</td>
          <td class="num">${N.toman(p.price)}</td>
          <td class="num">${N.fa(p.rating.toFixed(1))}</td>
          <td class="num">${N.fa(p.stock)}</td>
        </tr>`
      )
      .join('');
  }

  async function loadCustomers() {
    const customers = await N.api('/admin/customers');
    const tbody = $('#customers-table tbody');
    if (!customers.length) {
      tbody.innerHTML = `<tr><td colspan="3" class="muted">مشتری ثبت‌نام‌شده‌ای نیست.</td></tr>`;
      return;
    }
    tbody.innerHTML = customers
      .map(
        (c) => `<tr><td>${c.name}</td><td style="direction:ltr;text-align:right">${c.email}</td>
          <td class="num" style="direction:ltr;text-align:right">${c.phone || '—'}</td></tr>`
      )
      .join('');
  }

  $('#admin-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    try {
      const res = await N.api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: $('#admin-email').value,
          password: $('#admin-password').value,
        }),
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

  $('#order-filter').addEventListener('change', () => loadOrders().catch((e) => N.toast(e.message, 'err')));
  $('#refresh-orders').addEventListener('click', () => {
    loadStats().catch(() => {});
    loadOrders().catch(() => {});
    loadMessages().catch(() => {});
    N.toast('به‌روز شد');
  });
  $('#admin-logout').addEventListener('click', () => {
    N.clearSession();
    showGate();
    N.toast('از پنل خارج شدید');
  });

  boot().catch((err) => N.toast(err.message, 'err'));
})();
