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
              <button data-act="minus" aria-label="إنقاص">−</button>
              <span>${N.fa(i.qty)}</span>
              <button data-act="plus" aria-label="زيادة">+</button>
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
      <h3>خلاصه طلب</h3>
      <div class="summary-row"><span>إجمالي المنتجات (${N.fa(items.length)} موديل)</span><span>${N.toman(subtotal)}</span></div>
      <div class="summary-row"><span>رسوم التوصيل</span><span>${ship ? N.toman(ship) : 'مجاني'}</span></div>
      <div class="summary-row total"><span>المبلغ المستحق</span><span>${N.toman(subtotal + ship)}</span></div>
      ${ship ? `<p class="muted" style="font-size:12px;margin-top:8px">أضف ${N.toman(N.cart.FREE_SHIPPING - subtotal)} ليصبح التوصيل مجانيًا.</p>` : '<p class="muted" style="font-size:12px;margin-top:8px">توصيل هذا الطلب مجاني.</p>'}
      <a class="btn btn-dark btn-block mt-2" href="checkout.html">متابعة وإتمام الطلب</a>
      <a class="btn btn-light btn-block mt-2" href="shop.html">إضافة منتج آخر</a>
      <div class="mt-3" style="font-size:12px;color:var(--muted);line-height:2">
        دفع آمن عبر بوابة بنكية · إمكان الدفع عند الاستلام في الرياض وجدة والدمام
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
        N.toast('از سلة حذف شد');
      });
    });
  }

  render();
})();
