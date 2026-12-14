(() => {
  'use strict';

  const STORAGE_KEY = 'theme';
  const DESKTOP_MEDIA_QUERY = '(min-width: 820px)';
  const COPY_FEEDBACK_MS = 2000;

  const state = {
    theme: 'light',
    menuOpen: false,
    activeSectionId: ''
  };

  function resolveInitialTheme(storedTheme, prefersDark) {
    if (storedTheme === 'dark' || storedTheme === 'light') {
      return storedTheme;
    }
    return prefersDark ? 'dark' : 'light';
  }

  function getNextTheme(currentTheme) {
    return currentTheme === 'dark' ? 'light' : 'dark';
  }

  function isBrokenImage(img) {
    return Boolean(img && img.complete && img.naturalWidth === 0);
  }

  function readStoredTheme() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function writeStoredTheme(theme) {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  }

  function announce(message) {
    const region = document.getElementById('status-announcer');
    if (!region) {
      return;
    }
    region.textContent = '';
    window.requestAnimationFrame(() => {
      region.textContent = message;
    });
  }

  function applyTheme(theme, toggleBtn) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;

    if (!toggleBtn) {
      return;
    }

    const isDark = theme === 'dark';
    toggleBtn.setAttribute('aria-pressed', String(isDark));
    toggleBtn.setAttribute(
      'aria-label',
      isDark ? 'Switch to light theme' : 'Switch to dark theme'
    );
  }

  function initTheme() {
    const toggleBtn = document.getElementById('theme-toggle');
    const colorSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const initialTheme = resolveInitialTheme(
      document.documentElement.dataset.theme || readStoredTheme(),
      colorSchemeQuery.matches
    );

    applyTheme(initialTheme, toggleBtn);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const nextTheme = getNextTheme(state.theme);
        writeStoredTheme(nextTheme);
        applyTheme(nextTheme, toggleBtn);
        announce(`Switched to ${nextTheme} theme.`);
      });
    }

    const handleSystemChange = (event) => {
      if (readStoredTheme()) {
        return;
      }
      applyTheme(event.matches ? 'dark' : 'light', toggleBtn);
    };

    if (typeof colorSchemeQuery.addEventListener === 'function') {
      colorSchemeQuery.addEventListener('change', handleSystemChange);
    }
  }

  function initMobileNav() {
    const header = document.querySelector('.site-header');
    const toggleBtn = document.getElementById('menu-toggle');
    const drawer = document.getElementById('mobile-drawer');

    if (!toggleBtn || !drawer) {
      return;
    }

    const drawerLinks = Array.from(drawer.querySelectorAll('a[href^="#"]'));
    const desktopQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);

    function setMenuOpen(nextOpen, options = {}) {
      state.menuOpen = nextOpen;
      toggleBtn.setAttribute('aria-expanded', String(nextOpen));
      toggleBtn.setAttribute(
        'aria-label',
        nextOpen ? 'Close navigation menu' : 'Open navigation menu'
      );
      drawer.hidden = !nextOpen;

      if (nextOpen && options.focusFirstLink && drawerLinks[0]) {
        drawerLinks[0].focus();
      } else if (!nextOpen && options.returnFocus) {
        toggleBtn.focus();
      }
    }

    toggleBtn.addEventListener('click', () => {
      setMenuOpen(!state.menuOpen, { focusFirstLink: !state.menuOpen });
    });

    drawerLinks.forEach((link) => {
      link.addEventListener('click', () => {
        setMenuOpen(false);
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && state.menuOpen) {
        setMenuOpen(false, { returnFocus: true });
      }
    });

    document.addEventListener('click', (event) => {
      if (!state.menuOpen || !header) {
        return;
      }
      if (!header.contains(event.target)) {
        setMenuOpen(false);
      }
    });

    const handleBreakpointChange = (event) => {
      if (event.matches && state.menuOpen) {
        setMenuOpen(false);
      }
    };

    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleBreakpointChange);
    }
  }

  function setActiveNavLink(sectionId, navLinks) {
    if (state.activeSectionId === sectionId) {
      return;
    }
    state.activeSectionId = sectionId;

    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${sectionId}`;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function initSectionObserver() {
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    const navLinks = Array.from(
      document.querySelectorAll('.nav-link[href^="#"], .mobile-nav-link[href^="#"]')
    );

    if (sections.length === 0 || navLinks.length === 0) {
      return;
    }

    if (!('IntersectionObserver' in window)) {
      return;
    }

    const visibleIds = new Set();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleIds.add(entry.target.id);
          } else {
            visibleIds.delete(entry.target.id);
          }
        });

        const firstVisible = sections.find((section) => visibleIds.has(section.id));
        if (firstVisible) {
          setActiveNavLink(firstVisible.id, navLinks);
        }
      },
      {
        rootMargin: '-18% 0px -65% 0px',
        threshold: 0
      }
    );

    sections.forEach((section) => observer.observe(section));
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return;
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();

    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);

    if (!copied) {
      throw new Error('Clipboard copy failed');
    }
  }

  function initCopyEmail() {
    const buttons = Array.from(document.querySelectorAll('[data-copy-email]'));
    const timers = new WeakMap();

    buttons.forEach((button) => {
      const labelEl = button.querySelector('[data-copy-label]') || button;
      const defaultLabel = labelEl.textContent.trim();

      button.addEventListener('click', async () => {
        const email = button.dataset.copyEmail;
        if (!email) {
          return;
        }

        try {
          await copyText(email);
          button.dataset.copied = 'true';
          labelEl.textContent = 'Copied';
          announce(`Copied ${email} to clipboard.`);

          const existingTimer = timers.get(button);
          if (existingTimer) {
            window.clearTimeout(existingTimer);
          }

          const resetTimer = window.setTimeout(() => {
            delete button.dataset.copied;
            labelEl.textContent = defaultLabel;
          }, COPY_FEEDBACK_MS);

          timers.set(button, resetTimer);
        } catch {
          announce(`Unable to copy automatically. Email address is ${email}.`);
        }
      });
    });
  }

  function initPrintAction() {
    const buttons = Array.from(document.querySelectorAll('[data-print-cv]'));
    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        window.print();
      });
    });
  }

  function initPortraitFallback() {
    const images = Array.from(document.querySelectorAll('img[data-fallback]'));

    function applyFallback(img) {
      const fallbackSrc = img.dataset.fallback;
      if (!fallbackSrc || img.dataset.fallbackApplied === 'true') {
        return;
      }
      img.dataset.fallbackApplied = 'true';
      img.src = fallbackSrc;
    }

    images.forEach((img) => {
      img.addEventListener('error', () => applyFallback(img));
      if (isBrokenImage(img)) {
        applyFallback(img);
      }
    });
  }

  function init() {
    initTheme();
    initMobileNav();
    initSectionObserver();
    initCopyEmail();
    initPrintAction();
    initPortraitFallback();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
