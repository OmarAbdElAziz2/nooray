/* Cart page. */
(function () {
  const N = window.Nooray;
  N.renderHeader('');
  N.renderFooter();

  const $ = (s) => document.querySelector(s);

  function render() {
    const items = N.cart.items();
    const empty = items.length === 0;
    $('#cart-layout').classList.toggle('hidden', empty);
    $('#cart-empty').classList.toggle('hidden', !empty);
    if (empty) return;

    $('#cart-table').innerHTML = items
      .map(
        (i) => `<div class="cart-line">
          <img src="${i.image}" alt="${i.name}">
          <div>
            <b>${i.name}</b>
            <span>${N.toman(i.price)}</span>
            <div class="qty" data-slug="${i.slug}">
              <button data-act="minus" aria-label="کم کردن">−</button>
              <span>${N.fa(i.qty)}</span>
              <button data-act="plus" aria-label="زیاد کردن">+</button>
            </div>
          </div>
          <div style="text-align:left">
            <div class="price">${N.toman(i.price * i.qty)}</div>
            <button class="remove-btn" data-remove="${i.slug}">حذف</button>
          </div>
        </div>`
      )
      .join('');

    const subtotal = N.cart.subtotal();
    const ship = N.cart.shippingCost(subtotal);

    $('#cart-summary').innerHTML = `
      <h3>خلاصه سفارش</h3>
      <div class="summary-row"><span>جمع کالاها (${N.fa(items.length)} مدل)</span><span>${N.toman(subtotal)}</span></div>
      <div class="summary-row"><span>هزینه ارسال</span><span>${ship ? N.toman(ship) : 'رایگان'}</span></div>
      <div class="summary-row total"><span>مبلغ قابل پرداخت</span><span>${N.toman(subtotal + ship)}</span></div>
      ${ship ? `<p class="muted" style="font-size:12px;margin-top:8px">با ${N.toman(N.cart.FREE_SHIPPING - subtotal)} خرید بیشتر، ارسال رایگان می‌شود.</p>` : '<p class="muted" style="font-size:12px;margin-top:8px">ارسال این سفارش رایگان است.</p>'}
      <a class="btn btn-dark btn-block mt-2" href="checkout.html">ادامه و تکمیل سفارش</a>
      <a class="btn btn-light btn-block mt-2" href="shop.html">افزودن کالای دیگر</a>
      <div class="mt-3" style="font-size:12px;color:var(--muted);line-height:2">
        پرداخت امن با درگاه بانکی · امکان پرداخت در محل در تهران
      </div>`;

    $('#cart-table').querySelectorAll('.qty button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.closest('.qty').dataset.slug;
        const item = N.cart.items().find((i) => i.slug === slug);
        if (!item) return;
        if (btn.dataset.act === 'minus' && item.qty === 1) {
          N.cart.remove(slug);
        } else {
          N.cart.setQty(slug, btn.dataset.act === 'plus' ? item.qty + 1 : item.qty - 1);
        }
        render();
        N.renderDrawer();
      });
    });
    $('#cart-table').querySelectorAll('[data-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        N.cart.remove(btn.dataset.remove);
        render();
        N.renderDrawer();
        N.toast('از سبد حذف شد');
      });
    });
  }

  render();
})();
