/* Theme toggle, mobile menu, install button and service worker registration */
(function (global) {
  'use strict';

  function getStoredTheme() {
    try {
      var v = global.localStorage.getItem('theme');
      return v === 'dark' || v === 'light' ? v : null;
    } catch (_) {
      return null;
    }
  }

  function saveTheme(mode) {
    try {
      global.localStorage.setItem('theme', mode);
    } catch (_) {
      // Ignore storage failures in restricted contexts
    }
  }

  function prefersDark() {
    return Boolean(global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function applyTheme(dark) {
    var root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.classList.toggle('dark', dark);
    var toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(dark));
      toggleBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      toggleBtn.setAttribute('title', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
  }

  function bindShell() {
    var header = document.querySelector('[data-articlarity-header]');

    var yearEl = document.getElementById('footer-year');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    var stored = getStoredTheme();
    applyTheme(stored ? stored === 'dark' : prefersDark());

    if (global.matchMedia) {
      var mq = global.matchMedia('(prefers-color-scheme: dark)');
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', function (e) {
          if (!getStoredTheme()) {
            applyTheme(e.matches);
          }
        });
      }
    }

    var toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn && toggleBtn.dataset.bound !== 'true') {
      toggleBtn.dataset.bound = 'true';
      toggleBtn.addEventListener('click', function () {
        var nextDark = document.documentElement.dataset.theme !== 'dark';
        saveTheme(nextDark ? 'dark' : 'light');
        applyTheme(nextDark);
      });
    }

    var menuBtn = document.getElementById('site-menu-toggle');
    var drawer = document.getElementById('site-mobile-menu');
    if (menuBtn && drawer && menuBtn.dataset.bound !== 'true') {
      menuBtn.dataset.bound = 'true';

      function setMenuOpen(open, restoreFocus) {
        drawer.hidden = !open;
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        if (!open && restoreFocus) {
          menuBtn.focus();
        }
      }

      menuBtn.addEventListener('click', function () {
        var isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
        setMenuOpen(!isOpen, false);
        if (!isOpen) {
          var firstLink = drawer.querySelector('a');
          if (firstLink) firstLink.focus();
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !drawer.hidden) {
          e.preventDefault();
          setMenuOpen(false, true);
        }
      });

      document.addEventListener('click', function (e) {
        if (drawer.hidden) return;
        if (header && !header.contains(e.target)) {
          setMenuOpen(false, false);
        }
      });

      drawer.addEventListener('click', function (e) {
        if (e.target && e.target.closest('a')) {
          setMenuOpen(false, false);
        }
      });
    }

    bindInstallButton();
  }

  var deferredInstallPrompt = null;

  function bindInstallButton() {
    var btn = document.getElementById('install-app-btn');
    if (!btn) return;
    if (deferredInstallPrompt) {
      btn.hidden = false;
    }
    if (btn.dataset.installBound === 'true') return;
    btn.dataset.installBound = 'true';
    btn.addEventListener('click', function () {
      if (!deferredInstallPrompt) return;
      var promptEvent = deferredInstallPrompt;
      deferredInstallPrompt = null;
      btn.hidden = true;
      promptEvent.prompt();
    });
  }

  global.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    var btn = document.getElementById('install-app-btn');
    if (btn) btn.hidden = false;
  });

  global.addEventListener('appinstalled', function () {
    deferredInstallPrompt = null;
    var btn = document.getElementById('install-app-btn');
    if (btn) btn.hidden = true;
  });

  function registerServiceWorker() {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    var ok = global.location.protocol === 'https:' ||
      global.location.hostname === 'localhost' ||
      global.location.hostname === '127.0.0.1';
    if (!ok) return;
    global.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    }, { once: true });
  }

  global.ArticlarityHomeShell = { bindShell: bindShell };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindShell);
  } else {
    bindShell();
  }
  registerServiceWorker();
})(typeof window !== 'undefined' ? window : globalThis);
