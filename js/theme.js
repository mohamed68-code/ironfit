/* ==========================================================================
   IRONFIT — theme.js
   Loaded in <head> and runs before the first paint, so the page never flashes
   the wrong theme. Stores the choice in LocalStorage under ironfit.theme.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'ironfit.theme';
  var root = document.documentElement;

  function read() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function write(value) {
    try { localStorage.setItem(KEY, value); } catch (e) { /* storage may be blocked */ }
  }

  // IRONFIT opens in the dark theme the design was built around; the visitor's
  // own choice is always remembered and wins on the next visit.
  function systemTheme() {
    return 'dark';
  }

  var current = read() === 'light' || read() === 'dark' ? read() : systemTheme();
  root.setAttribute('data-theme', current);
  root.setAttribute('data-theme-source', read() ? 'stored' : 'system');

  var IronTheme = {
    get: function () { return root.getAttribute('data-theme'); },

    apply: function (theme, animate) {
      current = theme === 'light' ? 'light' : 'dark';
      if (animate) {
        root.classList.add('theme-anim');
        window.setTimeout(function () { root.classList.remove('theme-anim'); }, 420);
      }
      root.setAttribute('data-theme', current);
      root.setAttribute('data-theme-source', 'stored');
      write(current);
      syncButtons();
      document.dispatchEvent(new CustomEvent('campushub:theme', { detail: { theme: current } }));
    },

    toggle: function () {
      IronTheme.apply(IronTheme.get() === 'dark' ? 'light' : 'dark', true);
    }
  };

  function syncButtons() {
    var btn = document.getElementById('themeToggle');
    if (!btn) { return; }
    var isDark = IronTheme.get() === 'dark';
    btn.innerHTML = isDark
      ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M20.5 14.6A8.6 8.6 0 1 1 9.4 3.5a6.9 6.9 0 0 0 11.1 11.1Z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.1"/><path d="M12 2.6v2.1M12 19.3v2.1M2.6 12h2.1M19.3 12h2.1M5.2 5.2l1.5 1.5M17.3 17.3l1.5 1.5M18.8 5.2l-1.5 1.5M6.7 17.3l-1.5 1.5"/></svg>';
    btn.setAttribute('aria-pressed', String(!isDark));
    btn.setAttribute('data-tip', isDark ? 'Switch to light' : 'Switch to dark');
    btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  window.IronTheme = IronTheme;

  document.addEventListener('DOMContentLoaded', function () {
    syncButtons();
    var btn = document.getElementById('themeToggle');
    if (btn) {
      btn.addEventListener('click', function () { IronTheme.toggle(); });
    }
  });

  // Follow the operating system only while the visitor has not chosen a theme.
  try {
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (event) {
        if (!read()) {
          current = event.matches ? 'light' : 'dark';
          root.setAttribute('data-theme', current);
        }
      });
    }
  } catch (e) { /* older browsers */ }
})();
