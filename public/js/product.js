/* Product detail page. */
(function () {
  const N = window.Nooray;
  N.renderHeader('shop');
  N.renderFooter();

  const $ = (s) => document.querySelector(s);
  const slug = new URLSearchParams(location.search).get('slug') || 'venus-cateye';
  let qty = 1;
  let selectedColor = '';

  const specRows = (p) => [
    ['التصنيف', p.categoryName || p.category],
    ['العدسة', p.lens],
    ['الإطار', p.frame],
    ['مناسب لـ', p.gender],
    ['الألوان', (p.colors || []).join('، ')],
    ['المخزون', p.stock > 0 ? `${N.fa(p.stock)} قطعة` : 'غير متوفر'],
  ];

  function render(p, reviews, related) {
    selectedColor = (p.colors && p.colors[0]) || '';
    document.title = `${p.name} | نوراي`;
    $('#crumb').innerHTML = `<a href="index.html">الرئيسية</a><span>/</span>
      <a href="shop.html?category=${p.category}">${p.categoryName || p.category}</a><span>/</span><span>${p.name}</span>`;

    const images = p.images && p.images.length ? p.images : ['img/p-cateye.jpg'];
    const was = p.oldPrice && p.oldPrice > p.price
      ? `<span class="was">${N.toman(p.oldPrice)}</span>
         <span class="off">${N.fa(Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100))}٪ خصم</span>`
      : '';

    $('#pdp').innerHTML = `
      <div class="pdp-gallery">
        <div class="pdp-main"><img id="pdp-main-img" src="${images[0]}" alt="${p.name}"></div>
        <div class="pdp-thumbs" id="pdp-thumbs">
          ${images
            .map(
              (src, i) => `<button data-i="${i}" class="${i === 0 ? 'active' : ''}" aria-label="صورة ${N.fa(i + 1)}">
                <img src="${src}" alt="صورة ${N.fa(i + 1)} من ${p.name}">
              </button>`
            )
            .join('')}
        </div>
      </div>
      <div class="pdp-info">
        <span class="product-cat">${p.categoryName || p.category}${p.badge ? ` · ${p.badge}` : ''}</span>
        <h1>${p.name}</h1>
        <p class="pdp-tagline">${p.tagline || ''}</p>
        <div class="rating" style="margin-top:8px">${N.starsHTML(p.rating)}
          <span>${N.fa(p.rating.toFixed(1))} من ۵ · ${N.fa(p.reviewCount)} تقييم مسجّل</span>
        </div>
        <div class="pdp-price">
          <span class="now">${N.toman(p.price)}</span>
          ${was}
        </div>
        <div class="option-row">
          <h4>اللون</h4>
          <div class="swatches" id="color-swatches">
            ${(p.colors || ['أسود'])
              .map(
                (c, i) => `<button class="swatch ${i === 0 ? 'active' : ''}" data-color="${c}">${c}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="buy-row">
          <div class="qty">
            <button id="qty-minus" aria-label="إنقاص">−</button>
            <span id="qty-value">۱</span>
            <button id="qty-plus" aria-label="زيادة">+</button>
          </div>
          <button class="btn btn-dark" id="add-to-cart">إضافة إلى السلة</button>
          <button class="btn btn-light" id="buy-now">شراء فوري</button>
        </div>
        <div class="pdp-facts">
          <div class="fact"><b>توصيل خلال 24 ساعة</b><span>الرياض وجدة</span></div>
          <div class="fact"><b>ضمان 7 أيام</b><span>استبدال دون شروط</span></div>
          <div class="fact"><b>عدسة UV400</b><span>اختبار UV على كل شحنة</span></div>
        </div>
      </div>`;

    $('#pdp-thumbs').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('#pdp-main-img').src = images[Number(btn.dataset.i)];
        $('#pdp-thumbs').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('#color-swatches').querySelectorAll('.swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedColor = btn.dataset.color;
        $('#color-swatches').querySelectorAll('.swatch').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('#qty-plus').addEventListener('click', () => {
      qty = Math.min(qty + 1, 10);
      $('#qty-value').textContent = N.fa(qty);
    });
    $('#qty-minus').addEventListener('click', () => {
      qty = Math.max(qty - 1, 1);
      $('#qty-value').textContent = N.fa(qty);
    });
    $('#add-to-cart').addEventListener('click', () => N.cart.add(p, qty));
    $('#buy-now').addEventListener('click', () => {
      N.cart.add(p, qty);
      setTimeout(() => { location.href = 'checkout.html'; }, 300);
    });

    $('#pdp-panels').innerHTML = `
      <div class="panel">
        <h3>عن هذه النظارة</h3>
        <p>${p.description || ''}</p>
        <ul class="mt-2" style="display:grid;gap:6px;margin-top:14px">
          ${(p.features || []).map((f) => `<li style="font-size:13.5px;color:var(--ink-soft)">• ${f}</li>`).join('')}
        </ul>
      </div>
      <div class="panel">
        <h3>المواصفات</h3>
        <div class="spec-table">
          ${specRows(p).map(([k, v]) => `<div><span>${k}</span><span>${v}</span></div>`).join('')}
        </div>
      </div>
      <div class="panel">
        <h3>تقييمات المشترين (${N.fa(reviews.length)})</h3>
        ${
          reviews.length
            ? reviews
                .map(
                  (r) => `<div class="review">
                    <div class="review-head">
                      <b>${r.author}</b>
                      ${N.starsHTML(r.rating)}
                      ${r.verified ? '<span class="verified">شراء موثّق</span>' : ''}
                    </div>
                    ${r.title ? `<b style="font-size:13px">${r.title}</b>` : ''}
                    <p>${r.body}</p>
                  </div>`
                )
                .join('')
            : '<p class="muted">لا توجد تقييمات لهذا الموديل بعد.</p>'
        }
      </div>`;

    $('#related-grid').innerHTML = related.map(N.productCard).join('');
    N.bindProductGrids($('#related-grid'));
  }

  N.api(`/products/${encodeURIComponent(slug)}`)
    .then((data) => render(data.product, data.reviews || [], data.related || []))
    .catch((err) => {
      $('#pdp').innerHTML = `<div class="empty-state"><h3>المنتج غير موجود</h3><p>${err.message}</p>
        <a class="btn btn-dark mt-2" href="shop.html">العودة إلى المتجر</a></div>`;
    });
})();
