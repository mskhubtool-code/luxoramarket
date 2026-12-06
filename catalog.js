(() => {
  'use strict';

  const categories = [
    { id: 'gaming', name: 'Gaming', description: 'Game passes' },
    { id: 'subscriptions', name: 'Subscriptions', description: 'Monthly memberships' },
    { id: 'software', name: 'Software', description: 'Creative tools' },
    { id: 'gift-cards', name: 'Gift cards', description: 'Digital credit' }
  ];

  const products = [
    { id: 'boosts-30', category: 'subscriptions', name: '30 Server Boosts', price: 0, format: 'Server boost package', detail: '30 Server Boosts package for maximum server perks and level upgrades.' },
    { id: 'boosts-20', category: 'subscriptions', name: '20 Server Boosts', price: 0, format: 'Server boost package', detail: '20 Server Boosts package for high-tier server perks and audio quality.' },
    { id: 'boosts-14', category: 'subscriptions', name: '14 Server Boosts', price: 0, format: 'Server boost package', detail: '14 Server Boosts package for full Level 3 server perks.' },
    { id: 'boosts-8', category: 'subscriptions', name: '8 Server Boosts', price: 0, format: 'Server boost package', detail: '8 Server Boosts package for Level 2 server perks and custom banner support.' },
    { id: 'boosts-6', category: 'subscriptions', name: '6 Server Boosts', price: 0, format: 'Server boost package', detail: '6 Server Boosts package to elevate your community server.' },
    { id: 'boosts-2', category: 'subscriptions', name: '2 Server Boosts', price: 0, format: 'Server boost package', detail: '2 Server Boosts starter package for Level 1 server perks.' }
  ];

  const byId = new Map(products.map(product => [product.id, product]));
  const categoryNames = new Map(categories.map(category => [category.id, category.name]));
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const bagKey = 'luxora-market.demo-bag.v1';
  let selected = '';
  let bag = readBag();

  function readBag() {
    try {
      const ids = JSON.parse(localStorage.getItem(bagKey));
      return new Set(Array.isArray(ids) ? ids.filter(id => byId.has(id)) : []);
    } catch {
      return new Set();
    }
  }

  function syncBag() {
    try {
      localStorage.setItem(bagKey, JSON.stringify([...bag]));
    } catch {
      // The bag still works for this visit when browser storage is unavailable.
    }
    updateBagCount();
  }

  function updateBagCount() {
    for (const count of document.querySelectorAll('[data-bag-count]')) {
      count.textContent = String(bag.size);
    }
  }

  function artwork(id) {
    return `<img src="assets/${id}.webp" alt="" loading="lazy" decoding="async">`;
  }

  function productBanner() {
    return `<span class="lx-product-media" aria-hidden="true">
      <img src="assets/server-boosts.png" alt="" decoding="async">
    </span>`;
  }

  function initialize() {
    const categoriesList = document.getElementById('category-list');
    const productsList = document.getElementById('product-list');
    if (!categoriesList || !productsList) return;

    const filterStatus = document.createElement('div');
    filterStatus.className = 'lx-filter-status';
    filterStatus.hidden = true;
    filterStatus.innerHTML = '<span role="status"></span><button type="button">Show all products</button>';
    productsList.before(filterStatus);

    const dialog = document.createElement('dialog');
    dialog.className = 'lx-dialog';
    dialog.setAttribute('aria-labelledby', 'lx-dialog-title');
    dialog.innerHTML = `
      <div class="lx-dialog-inner">
        <header class="lx-dialog-head"><h2 id="lx-dialog-title"></h2>
          <button type="button" class="lx-text-btn" data-dismiss>Close</button>
        </header>
        <div class="lx-dialog-body"></div>
      </div>`;
    document.body.append(dialog);
    const title = dialog.querySelector('h2');
    const body = dialog.querySelector('.lx-dialog-body');
    const dismiss = dialog.querySelector('[data-dismiss]');
    dismiss.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });

    function showDialog(heading, contents) {
      title.textContent = heading;
      body.innerHTML = contents;
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      dismiss.focus({ preventScroll: true });
    }

    function showProduct(product) {
      const added = bag.has(product.id);
      showDialog(product.name, `
        <div class="lx-dialog-product-art">${productBanner()}</div>
        <p class="lx-meta">${categoryNames.get(product.category)} · ${product.format}</p>
        <p>${product.detail}</p>
        <div class="lx-price-line"><strong>${dollars.format(product.price)}</strong><span>Temporary price</span></div>
        <p class="lx-fine">Proceed directly to LUXORA Checkout with NOWPayments or add to your bag.</p>
        <div class="lx-dialog-actions">
          <a class="lx-action lx-action-link" href="checkout.html?product=${encodeURIComponent(product.id)}">Continue to checkout</a>
          <button type="button" class="lx-text-btn" data-add-bag>${added ? 'View bag' : 'Add to bag'}</button>
        </div>`);
      body.querySelector('[data-add-bag]').addEventListener('click', () => {
        bag.add(product.id);
        syncBag();
        openBag();
      });
    }

    function openBag() {
      const items = [...bag].map(id => byId.get(id));
      const subtotal = items.reduce((sum, item) => sum + item.price, 0);
      const contents = items.length ? `
        <ul class="lx-bag-list">${items.map(item => `
          <li><div><strong>${item.name}</strong><span>${item.format}</span></div>
            <div><b>${dollars.format(item.price)}</b>
            <button type="button" class="lx-text-btn" data-remove="${item.id}" aria-label="Remove ${item.name}">Remove</button></div></li>`).join('')}</ul>
        <div class="lx-total"><span>Subtotal</span><strong>${dollars.format(subtotal)}</strong></div>
        <p class="lx-fine">Items stay saved in this browser. Continue to checkout to pay with NOWPayments crypto.</p>`
        : '<p>Your bag is empty.</p>';
      const actionHtml = items.length
        ? `<div class="lx-dialog-actions"><a class="lx-action lx-action-link" href="checkout.html">Continue to checkout</a><button type="button" class="lx-text-btn" data-browse>Browse products</button></div>`
        : '<button type="button" class="lx-action" data-browse>Browse products</button>';
      showDialog('Your bag', contents + actionHtml);
      body.querySelector('[data-browse]').addEventListener('click', () => {
        dialog.close();
        document.getElementById('products').scrollIntoView();
        productsList.querySelector('button')?.focus({ preventScroll: true });
      });
      for (const button of body.querySelectorAll('[data-remove]')) {
        button.addEventListener('click', () => {
          bag.delete(button.dataset.remove);
          syncBag();
          openBag();
        });
      }
    }

    function openSearch() {
      showDialog('Search the market', `
        <label for="lx-search-field" class="lx-input-label">Product name or category</label>
        <input type="search" id="lx-search-field" placeholder="Try 30 Server Boosts or 14" autocomplete="off">
        <p class="lx-fine" role="status" data-search-status></p>
        <div class="lx-search-results"></div>`);
      const input = body.querySelector('input');
      const results = body.querySelector('.lx-search-results');
      const status = body.querySelector('[data-search-status]');
      function renderMatches() {
        const query = input.value.trim().toLowerCase();
        const matches = products.filter(product =>
          [product.name, categoryNames.get(product.category), product.format].join(' ').toLowerCase().includes(query));
        status.textContent = matches.length
          ? `${matches.length} demo product${matches.length === 1 ? '' : 's'}`
          : 'No matching products. Try a different name or category.';
        results.innerHTML = matches.map(product => `<button type="button" data-product="${product.id}">
          <span><strong>${product.name}</strong><small>${categoryNames.get(product.category)}</small></span>
          <b>${dollars.format(product.price)}</b></button>`).join('');
      }
      results.addEventListener('click', handleProductClick);
      input.addEventListener('input', renderMatches);
      renderMatches();
      input.focus();
    }

    function handleProductClick(event) {
      const buyBtn = event.target.closest('.lx-buy-btn[data-product]');
      if (buyBtn) {
        window.location.href = `checkout.html?product=${encodeURIComponent(buyBtn.dataset.product)}`;
        return;
      }
      const target = event.target.closest('[data-product]');
      if (target) showProduct(byId.get(target.dataset.product));
    }

    function renderProducts() {
      const matches = products.filter(product => !selected || selected === product.category);
      filterStatus.hidden = !selected;
      filterStatus.querySelector('span').textContent = selected
        ? (matches.length ? `Showing ${categoryNames.get(selected)}` : `No packages in ${categoryNames.get(selected)} yet`)
        : '';
      for (const button of categoriesList.querySelectorAll('[data-category]')) {
        button.setAttribute('aria-pressed', String(button.dataset.category === selected));
      }
      productsList.innerHTML = matches.map(product => `
        <article class="lx-product" data-product="${product.id}">
          ${productBanner()}
          <div class="lx-product-info">
            <div class="lx-product-head">
              <strong>${product.name}</strong>
              <b>${dollars.format(product.price)}</b>
            </div>
            <div class="lx-buy-frame">
              <button type="button" class="lx-buy-btn" data-product="${product.id}" aria-label="Buy ${product.name}, ${dollars.format(product.price)}">
                <img src="assets/icon-bag.png" alt=""><span>Buy Now</span>
              </button>
            </div>
          </div>
        </article>`).join('');
    }

    categoriesList.innerHTML = categories.map(category => `
      <button type="button" class="lx-category" data-category="${category.id}" aria-pressed="false" aria-controls="product-list">
        <span class="lx-category-art">${artwork(category.id)}</span>
        <span class="lx-category-label"><strong>${category.name}</strong><small>${category.description}</small></span>
        <img class="lx-category-arrow" src="assets/icon-arrow.png" alt="" width="22" height="22" loading="lazy">
      </button>`).join('');
    categoriesList.addEventListener('click', event => {
      const button = event.target.closest('[data-category]');
      if (!button) return;
      selected = selected === button.dataset.category ? '' : button.dataset.category;
      renderProducts();
      document.getElementById('products').scrollIntoView({ block: 'start' });
      const heading = document.querySelector('#products h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
    filterStatus.querySelector('button').addEventListener('click', () => {
      selected = '';
      renderProducts();
      productsList.querySelector('button').focus({ preventScroll: true });
    });
    productsList.addEventListener('click', handleProductClick);
    window.addEventListener('storage', event => {
      if (event.key !== bagKey && event.key !== null) return;
      bag = readBag();
      updateBagCount();
      if (dialog.open && title.textContent === 'Your bag') openBag();
    });
    renderProducts();
    updateBagCount();
    window.LuxoraCatalog = { openBag, openSearch };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
