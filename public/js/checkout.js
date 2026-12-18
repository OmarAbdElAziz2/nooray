/* Checkout: writes the order through the data layer (Mongo API when live). */
(function () {
  const N = window.Nooray;
  N.renderHeader('');
  N.renderFooter();

  const $ = (s) => document.querySelector(s);
  const items = N.cart.items();

  if (!items.length) {
    $('#checkout-layout').classList.add('hidden');
    $('#order-success').classList.remove('hidden');
    $('#order-success').innerHTML = `<h3>سبد خرید خالی است</h3>
      <p class="muted mt-2">اول یک عینک انتخاب کنید.</p>
      <a class="btn btn-dark mt-2" href="shop.html">رفتن به فروشگاه</a>`;
    return;
  }

  const user = N.currentUser();
  if (user) {
    $('#f-name').value = user.name || '';
    $('#f-phone').value = user.phone || '';
    $('#f-email').value = user.email || '';
  }

  $('#checkout-items-count').textContent = `${N.fa(items.reduce((s, i) => s + i.qty, 0))} کالا در سفارش`;

  function currentShipping() {
    const method = document.querySelector('input[name="shippingMethod"]:checked').value;
    const subtotal = N.cart.subtotal();
    if (method === 'pickup') return 0;
    return N.cart.shippingCost(subtotal);
  }

  function renderSummary() {
    const subtotal = N.cart.subtotal();
    const ship = currentShipping();
    $('#checkout-summary').innerHTML = `
      <h3>خلاصه سفارش</h3>
      ${items
        .map(
          (i) => `<div class="summary-row">
            <span style="display:flex;gap:8px;align-items:center">
              <img src="${i.image}" alt="" style="width:38px;height:38px;border-radius:9px;object-fit:cover">
              ${i.name} × ${N.fa(i.qty)}
            </span>
            <span>${N.toman(i.price * i.qty)}</span>
          </div>`
        )
        .join('')}
      <div class="summary-row" style="border-top:1px dashed var(--line);margin-top:6px;padding-top:12px">
        <span>جمع کالاها</span><span>${N.toman(subtotal)}</span>
      </div>
      <div class="summary-row"><span>ارسال</span><span>${ship ? N.toman(ship) : 'رایگان'}</span></div>
      <div class="summary-row total"><span>مبلغ قابل پرداخت</span><span>${N.toman(subtotal + ship)}</span></div>`;
  }

  document.querySelectorAll('#ship-row .radio-card, #pay-row .radio-card').forEach((card) => {
    card.addEventListener('click', () => {
      card.parentElement.querySelectorAll('.radio-card').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      card.querySelector('input').checked = true;
      renderSummary();
    });
  });

  renderSummary();

  $('#checkout-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = $('#submit-order');
    const data = Object.fromEntries(new FormData(form).entries());
    btn.disabled = true;
    btn.textContent = 'در حال ثبت...';
    try {
      const res = await N.api('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer: {
            name: data.name,
            phone: data.phone,
            email: data.email,
            city: data.city,
            address: data.address,
            postalCode: data.postalCode,
            note: data.note,
          },
          items: items.map((i) => ({ slug: i.slug, qty: i.qty })),
          shippingMethod: data.shippingMethod,
          paymentMethod: data.paymentMethod,
        }),
      });
      const order = res.order;
      N.cart.clear();
      N.renderDrawer();
      $('#checkout-layout').classList.add('hidden');
      $('#order-success').classList.remove('hidden');
      $('#success-number').textContent = order.orderNumber;
      $('#success-total').innerHTML = N.toman(order.total);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      N.toast('سفارش با موفقیت ثبت شد', 'ok');
    } catch (err) {
      N.toast(err.message, 'err');
      btn.disabled = false;
      btn.textContent = 'ثبت سفارش';
    }
  });
})();
