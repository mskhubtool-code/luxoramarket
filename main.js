(() => {
  const header = document.querySelector('.site-header');
  const menu = document.querySelector('.menu-button');
  const nav = document.querySelector('.site-nav');
  const navLinks = [...nav.querySelectorAll('a')];
  const mobileSheet = document.getElementById('mobile-sheet');
  const mobileBackdrop = document.querySelector('[data-mobile-backdrop]');
  const mobileMenuBtn = document.querySelector('[data-mobile-menu]');
  const mobileLinks = [...document.querySelectorAll('.mobile-sheet-links a')];
  const dockStoreLink = document.querySelector('[data-dock-store]');

  function setMenu(open) {
    header.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }

  function setMobileMenu(open) {
    document.body.classList.toggle('mobile-menu-open', open);
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
    mobileSheet.setAttribute('aria-hidden', String(!open));
    mobileBackdrop.setAttribute('aria-hidden', String(!open));
  }

  menu.addEventListener('click', () => setMenu(!header.classList.contains('menu-open')));
  mobileMenuBtn.addEventListener('click', () => setMobileMenu(!document.body.classList.contains('mobile-menu-open')));
  mobileBackdrop.addEventListener('click', () => setMobileMenu(false));
  document.querySelector('[data-mobile-close]').addEventListener('click', () => setMobileMenu(false));
  document.querySelector('[data-mobile-cta]').addEventListener('click', () => setMobileMenu(false));
  for (const link of mobileLinks) {
    link.addEventListener('click', () => setMobileMenu(false));
  }
  document.addEventListener('click', event => {
    if (event.target.closest('a') || !header.contains(event.target)) setMenu(false);
  });
  header.addEventListener('focusout', event => {
    if (!header.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (document.body.classList.contains('mobile-menu-open')) {
        setMobileMenu(false);
        mobileMenuBtn.focus();
      } else if (header.classList.contains('menu-open')) {
        setMenu(false);
        menu.focus();
      }
    }
  });
  matchMedia('(min-width: 761px)').addEventListener('change', event => {
    setMenu(false);
    if (event.matches) setMobileMenu(false);
  });
  for (const btn of document.querySelectorAll('[data-search], [data-mobile-search]')) {
    btn.addEventListener('click', () => {
      setMenu(false);
      setMobileMenu(false);
      window.LuxoraCatalog.openSearch();
    });
  }
  for (const btn of document.querySelectorAll('[data-bag], [data-mobile-bag]')) {
    btn.addEventListener('click', () => {
      setMenu(false);
      setMobileMenu(false);
      window.LuxoraCatalog.openBag();
    });
  }
  document.querySelector('[data-show-all]').addEventListener('click', () => {
    const reset = document.querySelector('.lx-filter-status:not([hidden]) button');
    if (reset) reset.click();
  });

  const sections = navLinks.map(link => document.querySelector(link.hash));
  let isScrolled = false;
  function updateHeader() {
    const y = window.scrollY;
    if (!isScrolled && y > 36) isScrolled = true;
    else if (isScrolled && y < 12) isScrolled = false;
    header.classList.toggle('is-scrolled', isScrolled);
  }
  function highlightSection() {
    updateHeader();
    const active = sections.filter(section => section.getBoundingClientRect().top <= 155).pop() || sections[0];
    for (const link of [...navLinks, ...mobileLinks]) {
      if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    dockStoreLink.classList.toggle('is-active', active.id === 'products' || active.id === 'categories');
  }
  let scheduled = false;
  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      highlightSection();
      scheduled = false;
    });
  }, { passive: true });
  highlightSection();
})();
