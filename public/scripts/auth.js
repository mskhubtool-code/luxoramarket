(() => {
  'use strict';

  const REMEMBER_KEY = 'luxora-market.remembered-id';
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const form = document.querySelector('[data-auth-form]');
  const feedback = document.querySelector('[data-auth-feedback]');
  const submitBtn = form?.querySelector('button[type="submit"]');

  function setFeedback(type, message) {
    if (!feedback) return;
    feedback.className = `auth-feedback ${type === 'error' ? 'is-error' : 'is-info'}`;
    feedback.textContent = message;
    feedback.hidden = !message;
  }

  function clearInvalid() {
    if (!form) return;
    for (const input of form.querySelectorAll('input')) {
      input.removeAttribute('aria-invalid');
    }
  }

  function markInvalid(input, message) {
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    }
    setFeedback('error', message);
  }

  for (const toggle of document.querySelectorAll('[data-toggle-password]')) {
    const input = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!input) continue;
    toggle.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      toggle.setAttribute('aria-pressed', String(!showing));
      toggle.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      toggle.textContent = showing ? 'Show' : 'Hide';
    });
  }

  for (const socialBtn of document.querySelectorAll('[data-oauth]')) {
    socialBtn.addEventListener('click', () => {
      const provider = socialBtn.dataset.oauth;
      setFeedback('info', `${provider} sign-in is not connected yet. OAuth integration will be enabled when authentication backend setup is added.`);
    });
  }

  if (!form) return;
  const mode = form.dataset.authForm;

  if (mode === 'login') {
    const idInput = form.elements.identifier;
    const rememberBox = form.elements.remember;
    try {
      const savedId = localStorage.getItem(REMEMBER_KEY);
      if (savedId && idInput) {
        idInput.value = savedId;
        if (rememberBox) rememberBox.checked = true;
      }
    } catch {
      // Storage unavailable
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    clearInvalid();
    setFeedback('', '');

    if (mode === 'login') {
      const idInput = form.elements.identifier;
      const passwordInput = form.elements.password;
      const rememberBox = form.elements.remember;
      const identifier = String(idInput?.value || '').trim();
      const password = String(passwordInput?.value || '');

      if (!identifier) {
        markInvalid(idInput, 'Please enter your email address or username.');
        return;
      }
      if (identifier.includes('@') && !EMAIL_RE.test(identifier)) {
        markInvalid(idInput, 'Please enter a valid email address.');
        return;
      }
      if (!password) {
        markInvalid(passwordInput, 'Please enter your password.');
        return;
      }

      try {
        if (rememberBox?.checked) {
          localStorage.setItem(REMEMBER_KEY, identifier);
        } else {
          localStorage.removeItem(REMEMBER_KEY);
        }
      } catch {
        // Storage unavailable
      }
    } else if (mode === 'register') {
      const usernameInput = form.elements.username;
      const emailInput = form.elements.email;
      const passwordInput = form.elements.password;
      const confirmInput = form.elements.confirmPassword;
      const termsBox = form.elements.terms;

      const username = String(usernameInput?.value || '').trim();
      const email = String(emailInput?.value || '').trim();
      const password = String(passwordInput?.value || '');
      const confirmPassword = String(confirmInput?.value || '');

      if (username.length < 3) {
        markInvalid(usernameInput, 'Username must be at least 3 characters.');
        return;
      }
      if (!EMAIL_RE.test(email)) {
        markInvalid(emailInput, 'Please enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        markInvalid(passwordInput, 'Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        markInvalid(confirmInput, 'Passwords do not match.');
        return;
      }
      if (!termsBox?.checked) {
        markInvalid(termsBox, 'Please agree to the Terms and Privacy Policy to continue.');
        return;
      }
    } else if (mode === 'forgot') {
      const emailInput = form.elements.email;
      const email = String(emailInput?.value || '').trim();
      if (!EMAIL_RE.test(email)) {
        markInvalid(emailInput, 'Please enter a valid email address.');
        return;
      }
    }

    if (submitBtn) {
      const labelSpan = submitBtn.querySelector('span');
      const originalLabel = labelSpan ? labelSpan.textContent : '';
      submitBtn.disabled = true;
      if (labelSpan) labelSpan.textContent = 'Checking...';

      await new Promise(resolve => setTimeout(resolve, 260));

      submitBtn.disabled = false;
      if (labelSpan) labelSpan.textContent = originalLabel;
    }

    if (mode === 'forgot') {
      setFeedback('info', 'Password reset requests are not enabled yet. Once the account backend is connected, reset links will be sent via Resend.');
    } else {
      setFeedback('info', 'Account authentication is ready in the UI and awaiting backend connection. No session was created.');
    }
  });
})();
