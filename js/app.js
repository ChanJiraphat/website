(() => {
  'use strict';

  const STORAGE_KEY = 'theme';
  const COPY_FEEDBACK_MS = 2000;
  const INTERACTIVE_SELECTOR = 'a, button, input, select, textarea, [role="button"]';

  const state = {
    theme: 'light'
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
    const nextLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    toggleBtn.setAttribute('aria-pressed', String(isDark));
    toggleBtn.setAttribute('aria-label', nextLabel);
    toggleBtn.setAttribute('title', nextLabel);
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

  function initExpandables() {
    const cards = Array.from(document.querySelectorAll('[data-expandable]'));

    cards.forEach((card) => {
      const trigger = card.querySelector('[data-expand-trigger]');
      if (!trigger) {
        return;
      }

      const panelId = trigger.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;

      function setExpanded(expanded) {
        card.dataset.expanded = String(expanded);
        trigger.setAttribute('aria-expanded', String(expanded));
        if (panel) {
          panel.setAttribute('aria-hidden', String(!expanded));
        }
      }

      setExpanded(trigger.getAttribute('aria-expanded') === 'true');

      trigger.addEventListener('click', (event) => {
        event.stopPropagation();
        setExpanded(card.dataset.expanded !== 'true');
      });

      card.addEventListener('click', (event) => {
        if (event.target.closest(INTERACTIVE_SELECTOR)) {
          return;
        }
        const selection = window.getSelection ? window.getSelection().toString() : '';
        if (selection) {
          return;
        }
        setExpanded(card.dataset.expanded !== 'true');
      });
    });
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
    const feedbackEl = document.querySelector('[data-copy-feedback]');
    const timers = new WeakMap();

    buttons.forEach((button) => {
      const defaultTitle = button.getAttribute('title') || 'Copy email';

      button.addEventListener('click', async () => {
        const email = button.dataset.copyEmail;
        if (!email) {
          return;
        }

        try {
          await copyText(email);
          button.dataset.copied = 'true';
          button.setAttribute('title', 'Copied');
          if (feedbackEl) {
            feedbackEl.dataset.visible = 'true';
          }
          announce(`Copied ${email} to clipboard.`);

          const existingTimer = timers.get(button);
          if (existingTimer) {
            window.clearTimeout(existingTimer);
          }

          const resetTimer = window.setTimeout(() => {
            delete button.dataset.copied;
            button.setAttribute('title', defaultTitle);
            if (feedbackEl) {
              delete feedbackEl.dataset.visible;
            }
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
    initExpandables();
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
