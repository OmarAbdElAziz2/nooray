/* Shop page: filters, search, sort, all driven by the data layer. */
(function () {
  const N = window.Nooray;
  N.renderHeader('shop');
  N.renderFooter();

  const $ = (s) => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const state = {
    category: params.get('category') || 'all',
    sort: params.get('sort') || 'popular',
    q: params.get('q') || '',
  };

  const titleFor = (categories) => {
    const cat = categories.find((c) => c.slug === state.category);
    $('#shop-title').textContent = cat ? cat.name : 'همه عینک‌های آفتابی';
    $('#shop-subtitle').textContent = cat
      ? `${cat.caption} · ${N.fa(cat.count)} مدل آماده ارسال`
      : 'لنز UV400، ضمانت اصالت و ارسال رایگان برای سفارش بالای ۲٬۰۰۰٬۰۰۰ تومان';
  };

  function syncUrl() {
    const p = new URLSearchParams();
    if (state.category !== 'all') p.set('category', state.category);
    if (state.sort !== 'popular') p.set('sort', state.sort);
    if (state.q) p.set('q', state.q);
    const qs = p.toString();
    history.replaceState(null, '', qs ? `shop.html?${qs}` : 'shop.html');
  }

  async function load(categories) {
    const query = new URLSearchParams({ category: state.category, sort: state.sort });
    if (state.q) query.set('q', state.q);
    const list = await N.api(`/products?${query.toString()}`);
    $('#result-count').textContent = N.fa(list.length);
    $('#shop-grid').innerHTML = list.map(N.productCard).join('');
    $('#shop-empty').classList.toggle('hidden', list.length > 0);
    N.bindProductGrids($('#shop-grid'));
    if (categories) titleFor(categories);
    syncUrl();
  }

  function renderChips(categories) {
    const chips = [{ slug: 'all', name: 'همه' }, ...categories];
    $('#shop-chips').innerHTML = chips
      .map(
        (c) => `<button class="chip ${state.category === c.slug ? 'active' : ''}" data-cat="${c.slug}">
          ${c.name}${c.count != null ? ` <span style="opacity:.6">(${N.fa(c.count)})</span>` : ''}
        </button>`
      )
      .join('');
    $('#shop-chips').querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.category = btn.dataset.cat;
        $('#shop-chips').querySelectorAll('.chip').forEach((b) => b.classList.toggle('active', b === btn));
        await load(categories);
      });
    });
  }

  async function init() {
    const categories = await N.api('/categories');
    renderChips(categories);
    $('#shop-sort').value = state.sort;
    $('#search-input').value = state.q;

    let timer;
    $('#search-input').addEventListener('input', (e) => {
      clearTimeout(timer);
      const value = e.target.value;
      timer = setTimeout(async () => {
        state.q = value.trim();
        await load(categories);
      }, 220);
    });

    $('#shop-sort').addEventListener('change', async (e) => {
      state.sort = e.target.value;
      await load(categories);
    });

    $('#reset-filters').addEventListener('click', async () => {
      state.category = 'all';
      state.sort = 'popular';
      state.q = '';
      $('#search-input').value = '';
      $('#shop-sort').value = 'popular';
      renderChips(categories);
      await load(categories);
    });

    await load(categories);

    if (new URLSearchParams(location.search).get('focus') === 'search') {
      $('#search-input').focus();
    }
  }

  init().catch((err) => N.toast(err.message, 'err'));
})();
