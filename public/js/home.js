/* Home page: every list on this page comes from the data layer. */
(function () {
  const N = window.Nooray;
  N.renderHeader('home');
  N.renderFooter();

  const $ = (sel) => document.querySelector(sel);
  let homeState = { category: 'all', sort: 'popular' };

  function renderCategories(categories) {
    $('#cat-grid').innerHTML = categories
      .map(
        (c) => `<a class="cat-card" href="${c.href}">
          <img src="${c.image}" alt="${c.name}" loading="lazy">
          <span class="cat-label"><b>${c.name}</b><span>${N.fa(c.count)} موديل</span></span>
        </a>`
      )
      .join('');
  }

  function renderChips(categories) {
    const chips = [{ slug: 'all', name: 'همه' }, ...categories];
    $('#home-chips').innerHTML = chips
      .map(
        (c) =>
          `<button class="chip ${homeState.category === c.slug ? 'active' : ''}" data-cat="${c.slug}">${c.name}</button>`
      )
      .join('');
    $('#home-chips').querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', async () => {
        homeState.category = btn.dataset.cat;
        $('#home-chips').querySelectorAll('.chip').forEach((b) => b.classList.toggle('active', b === btn));
        await loadCatalog();
      });
    });
  }

  async function loadCatalog() {
    const params = new URLSearchParams({ category: homeState.category, sort: homeState.sort });
    const list = await N.api(`/products?${params.toString()}`);
    $('#catalog-grid').innerHTML = list.map(N.productCard).join('');
    N.bindProductGrids($('#catalog-grid'));
  }

  function renderJournal(posts) {
    const [feature, ...rest] = posts;
    if (!feature) return;
    $('#journal-grid').innerHTML = `
      <article class="feature-post">
        <img src="${feature.image}" alt="${feature.title}">
        <div>
          <span class="tag">${feature.tag}</span>
          <h3>${feature.title}</h3>
          <p>${feature.excerpt}</p>
        </div>
      </article>
      <div class="side-posts">
        ${rest
          .map(
            (p) => `<article class="side-post">
              <img src="${p.image}" alt="${p.title}" loading="lazy">
              <div>
                <h4>${p.title}</h4>
                <span>${p.tag} · ${N.fa(p.readMinutes)} دقيقة قراءة</span>
              </div>
            </article>`
          )
          .join('')}
      </div>`;
  }

  function renderBranches(branches) {
    $('#branch-grid').innerHTML = branches
      .map(
        (b) => `<article class="branch-card">
          <div class="branch-top">
            <h3>${b.name}</h3>
            <span class="branch-city">${b.city}</span>
          </div>
          <p>${b.address}</p>
          <p class="phone">${b.phone}</p>
          <p style="color:var(--muted)">${b.hours}</p>
          <a class="map" href="${b.mapUrl}" target="_blank" rel="noopener">الاتجاهات على الخريطة ←</a>
        </article>`
      )
      .join('');
  }

  async function init() {
    try {
      const data = await N.api('/home');
      const avgRating =
        data.products.reduce((s, p) => s + p.rating, 0) / (data.products.length || 1);

      $('#stat-products').textContent = N.fa(data.stats.products);
      $('#stat-rating').textContent = N.fa(avgRating.toFixed(1).replace('.', '٫'));
      $('#stat-branches').textContent = N.fa(data.stats.branches);

      const hero = data.bestsellers[0] || data.products[0];
      if (hero) {
        $('#hero-float').href = `product.html?slug=${encodeURIComponent(hero.slug)}`;
        $('#hero-float-img').src = hero.images[0];
        $('#hero-float-img').alt = hero.name;
        $('#hero-float-name').textContent = hero.name;
        $('#hero-float-price').innerHTML = N.toman(hero.price);
      }

      renderCategories(data.categories);
      renderChips(data.categories);
      renderJournal(data.posts);
      renderBranches(data.branches);

      $('#bestseller-grid').innerHTML = data.bestsellers.map(N.productCard).join('');
      N.bindProductGrids($('#bestseller-grid'));

      await loadCatalog();

      $('#home-sort').addEventListener('change', async (e) => {
        homeState.sort = e.target.value;
        await loadCatalog();
      });
    } catch (err) {
      N.toast(err.message || 'تعذّر تحميل الصفحة', 'err');
    }
  }

  $('#newsletter-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = e.target.querySelector('input[name="email"]');
    try {
      const res = await N.api('/newsletter', { method: 'POST', body: JSON.stringify({ email: input.value }) });
      N.toast(res.message || 'ثبت شد', 'ok');
      input.value = '';
    } catch (err) {
      N.toast(err.message, 'err');
    }
  });

  init();
})();
