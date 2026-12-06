(() => {
  'use strict';

  const PRODUCTS = new Map([
    ['boosts-30', { id: 'boosts-30', name: '30 Server Boosts', price: 0, format: 'Server boost package' }],
    ['boosts-20', { id: 'boosts-20', name: '20 Server Boosts', price: 0, format: 'Server boost package' }],
    ['boosts-14', { id: 'boosts-14', name: '14 Server Boosts', price: 0, format: 'Server boost package' }],
    ['boosts-8', { id: 'boosts-8', name: '8 Server Boosts', price: 0, format: 'Server boost package' }],
    ['boosts-6', { id: 'boosts-6', name: '6 Server Boosts', price: 0, format: 'Server boost package' }],
    ['boosts-2', { id: 'boosts-2', name: '2 Server Boosts', price: 0, format: 'Server boost package' }]
  ]);

  const bagKey = 'luxora-market.demo-bag.v1';
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  const formView = document.querySelector('[data-view="form"]');
  const paymentView = document.querySelector('[data-view="payment"]');
  const itemsEl = document.getElementById('co-items');
  const form = document.getElementById('checkout-form');
  const emailInput = document.getElementById('co-email');
  const discordInput = document.getElementById('co-discord');
  const errorEl = document.getElementById('co-error');
  const submitBtn = document.getElementById('co-submit');
  const paymentPanel = document.getElementById('co-payment-panel');

  let selectedMethod = 'btc';
  let cart = loadInitialCart();
  let pollTimer = null;

  function loadInitialCart() {
    const params = new URLSearchParams(window.location.search);
    const directProduct = params.get('product');
    if (directProduct && PRODUCTS.has(directProduct)) {
      return [{ id: directProduct, quantity: 1 }];
    }
    try {
      const saved = JSON.parse(localStorage.getItem(bagKey));
      if (Array.isArray(saved) && saved.length) {
        const valid = saved.filter(id => PRODUCTS.has(id)).map(id => ({ id, quantity: 1 }));
        if (valid.length) return valid;
      }
    } catch {
      // Fallback below
    }
    return [{ id: 'boosts-30', quantity: 1 }];
  }

  function setStep(stepNumber) {
    for (const el of document.querySelectorAll('[data-step-indicator]')) {
      const num = Number(el.dataset.stepIndicator);
      el.classList.toggle('is-active', num === stepNumber);
      el.classList.toggle('is-done', num < stepNumber);
    }
  }

  function renderSummary() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelector('[data-summary-count]').textContent = `${count} item${count === 1 ? '' : 's'}`;

    let total = 0;
    itemsEl.innerHTML = cart.length
      ? cart
          .map(entry => {
            const product = PRODUCTS.get(entry.id);
            const lineTotal = product.price * entry.quantity;
            total += lineTotal;
            return `
              <div class="co-item">
                <div class="co-item-left">
                  <img src="assets/server-boosts.png" width="58" height="22" alt="">
                  <div>
                    <strong>${product.name}</strong>
                    <small>${product.format}</small>
                  </div>
                </div>
                <div class="co-item-right">
                  <div class="co-qty">
                    <button type="button" data-qty="-1" data-id="${entry.id}" aria-label="Decrease quantity">-</button>
                    <span>${entry.quantity}</span>
                    <button type="button" data-qty="1" data-id="${entry.id}" aria-label="Increase quantity">+</button>
                  </div>
                  <span class="co-item-price">${dollars.format(lineTotal)}</span>
                </div>
              </div>`;
          })
          .join('')
      : '<p style="margin:4px 0;color:#9c978e;font-size:13px;">No package selected. Add one from the store.</p>';

    document.querySelector('[data-co-subtotal]').textContent = dollars.format(total);
    for (const el of document.querySelectorAll('[data-co-total]')) {
      el.textContent = dollars.format(total);
    }
  }

  itemsEl.addEventListener('click', event => {
    const btn = event.target.closest('button[data-qty]');
    if (!btn) return;
    const id = btn.dataset.id;
    const delta = Number(btn.dataset.qty);
    const entry = cart.find(item => item.id === id);
    if (!entry) return;
    entry.quantity += delta;
    if (entry.quantity <= 0) {
      cart = cart.filter(item => item.id !== id);
    } else if (entry.quantity > 20) {
      entry.quantity = 20;
    }
    renderSummary();
  });

  for (const btn of document.querySelectorAll('[data-method]')) {
    btn.addEventListener('click', () => {
      selectedMethod = btn.dataset.method;
      for (const other of document.querySelectorAll('[data-method]')) {
        const active = other === btn;
        other.classList.toggle('is-selected', active);
        other.setAttribute('aria-checked', String(active));
      }
    });
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderOrderState(data) {
    formView.hidden = true;
    paymentView.hidden = false;

    const paid = data.status === 'confirmed' || data.status === 'finished';
    setStep(paid ? 3 : 2);

    for (const el of document.querySelectorAll('[data-order-id]')) {
      el.textContent = data.orderId;
    }

    const heading = document.getElementById('payment-heading');
    const sub = document.querySelector('[data-payment-subtitle]');
    if (paid) {
      heading.textContent = 'Payment confirmed';
      sub.textContent = 'Your order is confirmed and queued for delivery.';
    } else if (data.status === 'placeholder_price') {
      heading.textContent = 'Order recorded';
      sub.textContent = 'Your order was saved in MongoDB with $0.00 placeholder pricing.';
    } else {
      heading.textContent = 'Complete your payment';
      sub.textContent = 'Send the exact crypto amount below via NOWPayments.';
    }

    const p = data.payment || {};
    let bodyHtml = `
      <div class="co-kv">
        <div class="co-kv-row"><span>Order ID</span><strong>${escapeHtml(data.orderId)}</strong></div>
        <div class="co-kv-row"><span>Payment method</span><strong>${escapeHtml(data.paymentMethodName || 'NOWPayments Crypto')}</strong></div>
        <div class="co-kv-row"><span>Status</span><span class="co-status-pill">${escapeHtml(data.status)}</span></div>
      </div>`;

    if (data.notice) {
      bodyHtml += `<div class="co-notice">${escapeHtml(data.notice)}</div>`;
    }

    if (p.mode === 'direct' && p.payAddress) {
      bodyHtml += `
        <div class="co-kv">
          <div class="co-kv-row"><span>Amount due</span><strong>${escapeHtml(p.payAmount)} ${escapeHtml(p.payCurrency)}</strong></div>
          <div class="co-kv-row"><span>Send to address</span></div>
          <div class="co-copy-box">
            <code>${escapeHtml(p.payAddress)}</code>
            <button type="button" class="co-copy-btn" data-copy="${escapeHtml(p.payAddress)}">Copy</button>
          </div>
        </div>`;
    } else if (p.mode === 'invoice' && p.invoiceUrl) {
      bodyHtml += `
        <a class="co-submit" href="${escapeHtml(p.invoiceUrl)}" target="_blank" rel="noopener noreferrer">
          <span>Open NOWPayments Invoice</span>
        </a>`;
    }

    bodyHtml += `
      <div class="co-foot-strip">
        <span>${data.emailSent ? 'Confirmation email sent via Resend' : 'Receipt email queued when Resend is configured'}</span>
        <a href="/checkout" class="co-add-link">New order</a>
      </div>`;

    paymentPanel.innerHTML = bodyHtml;

    const copyBtn = paymentPanel.querySelector('[data-copy]');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(copyBtn.dataset.copy);
          copyBtn.textContent = 'Copied';
        } catch {
          copyBtn.textContent = 'Select manually';
        }
      });
    }

    if (!paid && data.status !== 'placeholder_price' && p.paymentId && !pollTimer) {
      pollTimer = setInterval(async () => {
        try {
          const resp = await fetch(`/api/checkout/status?orderId=${encodeURIComponent(data.orderId)}`);
          if (!resp.ok) return;
          const updated = await resp.json();
          renderOrderState(updated);
          if (updated.status === 'confirmed' || updated.status === 'finished' || updated.status === 'expired' || updated.status === 'failed') {
            clearInterval(pollTimer);
            pollTimer = null;
          }
        } catch {
          // Keep polling quietly
        }
      }, 6000);
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    showError('');

    const email = emailInput.value.trim();
    if (!email || !email.includes('@')) {
      showError('Please enter a valid email address.');
      emailInput.focus();
      return;
    }
    if (!cart.length) {
      showError('Please add at least one product before continuing.');
      return;
    }

    submitBtn.disabled = true;
    const originalText = submitBtn.querySelector('span').textContent;
    submitBtn.querySelector('span').textContent = 'Creating order...';

    try {
      const response = await fetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          discord: discordInput.value.trim(),
          paymentMethod: selectedMethod,
          items: cart
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Checkout request failed. Please try again.');
      }
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('product');
      nextUrl.searchParams.set('order', data.orderId);
      window.history.replaceState({}, '', nextUrl.toString());
      renderOrderState(data);
    } catch (error) {
      showError(error.message || 'Unable to reach checkout API.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.querySelector('span').textContent = originalText;
    }
  });

  async function checkExistingOrder() {
    const params = new URLSearchParams(window.location.search);
    const existingOrder = params.get('order');
    if (!existingOrder) return;
    try {
      const resp = await fetch(`/api/checkout/status?orderId=${encodeURIComponent(existingOrder)}`);
      if (!resp.ok) return;
      const data = await resp.json();
      if (Array.isArray(data.items) && data.items.length) {
        cart = data.items.map(i => ({ id: i.id, quantity: i.quantity || 1 }));
        renderSummary();
      }
      renderOrderState(data);
    } catch {
      // Fall back to checkout form
    }
  }

  renderSummary();
  setStep(1);
  checkExistingOrder();
})();
