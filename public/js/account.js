/* Customer account: profile + orders. */
(function () {
  const N = window.Nooray;
  N.renderHeader('');
  N.renderFooter();

  const $ = (s) => document.querySelector(s);
  const user = N.currentUser();

  if (!user) {
    $('#account-grid').classList.add('hidden');
    $('#guest-box').classList.remove('hidden');
    $('#logout-btn').classList.add('hidden');
    return;
  }

  const initials = (user.name || 'ن').trim().charAt(0);
  $('#profile-card').innerHTML = `
    <div class="avatar">${initials}</div>
    <h3 style="font-size:16px">${user.name}</h3>
    <p class="muted" style="font-size:12.5px">${user.email}</p>
    <p class="muted" style="font-size:12.5px">${user.phone || 'شماره ثبت نشده'}</p>
    <div class="mt-3" style="display:grid;gap:8px">
      <a class="btn btn-light btn-sm" href="shop.html">ادامه خرید</a>
      ${user.role === 'admin' ? '<a class="btn btn-yellow btn-sm" href="admin.html">پنل مدیریت</a>' : ''}
    </div>`;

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
      return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  async function loadOrders() {
    try {
      const orders = await N.api('/auth/me/orders');
      if (!orders.length) {
        $('#orders-list').innerHTML = `<div class="empty-state" style="padding:30px 10px">
          <h3>هنوز سفارشی ثبت نکرده‌اید</h3>
          <p>اولین عینک‌تان را انتخاب کنید.</p>
          <a class="btn btn-dark mt-2" href="shop.html">رفتن به فروشگاه</a></div>`;
        return;
      }
      $('#orders-list').innerHTML = orders
        .map(
          (o) => `<div class="order-row">
            <div class="order-row-head">
              <div>
                <b>سفارش ${o.orderNumber}</b>
                <div class="muted" style="font-size:12px">${fmtDate(o.createdAt)} · ${o.customer.city}</div>
              </div>
              <span class="status ${o.status}">${statusFa[o.status] || o.status}</span>
            </div>
            <div class="order-items">
              ${o.items.map((i) => `<img src="${i.image}" alt="${i.name}" title="${i.name}">`).join('')}
              <span class="muted" style="font-size:12.5px;align-self:center">${N.toman(o.total)}</span>
            </div>
          </div>`
        )
        .join('');
    } catch (err) {
      $('#orders-list').innerHTML = `<p class="muted">${err.message}</p>`;
    }
  }

  $('#logout-btn').addEventListener('click', () => {
    N.clearSession();
    location.href = 'index.html';
  });

  loadOrders();
})();
