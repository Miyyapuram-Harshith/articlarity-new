/* Reusable Header, Footer, Theme Toggle, Mobile Drawer & Service Worker Registration */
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

  function renderReusableHeader(target) {
    if (!target || target.children.length > 0) return;
    target.innerHTML =
      '<div class="shell-container header-bar">' +
        '<a href="/" class="brand-link" aria-label="Articlarity home">' +
          '<span class="brand-logo-wrap">' +
            '<img src="/assets/logo.png" alt="Articlarity" class="brand-logo" width="110" height="36">' +
          '</span>' +
        '</a>' +
        '<nav class="desktop-nav" aria-label="Primary">' +
          '<a href="/?group=pdf#tools" class="nav-link" data-group-link="pdf">PDF &amp; files</a>' +
          '<a href="/?group=images#tools" class="nav-link" data-group-link="images">Images</a>' +
          '<a href="/?group=writing#tools" class="nav-link" data-group-link="writing">Writing</a>' +
          '<a href="/?group=study#tools" class="nav-link" data-group-link="study">Study &amp; utilities</a>' +
          '<a href="/contact.html" class="nav-link">Contact</a>' +
        '</nav>' +
        '<div class="header-actions">' +
          '<button type="button" id="theme-toggle" class="icon-btn" aria-label="Switch to dark theme" aria-pressed="false">' +
            '<svg class="theme-icon-sun" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>' +
            '<svg class="theme-icon-moon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' +
          '</button>' +
          '<button type="button" id="site-menu-toggle" class="icon-btn menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="site-mobile-menu">' +
            '<svg class="menu-icon-open" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>' +
            '<svg class="menu-icon-close" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div id="site-mobile-menu" class="mobile-drawer" hidden>' +
        '<nav aria-label="Mobile">' +
          '<ul class="mobile-nav-list">' +
            '<li><a href="/?group=pdf#tools" class="mobile-nav-link" data-group-link="pdf">PDF &amp; files</a></li>' +
            '<li><a href="/?group=images#tools" class="mobile-nav-link" data-group-link="images">Images</a></li>' +
            '<li><a href="/?group=writing#tools" class="mobile-nav-link" data-group-link="writing">Writing</a></li>' +
            '<li><a href="/?group=study#tools" class="mobile-nav-link" data-group-link="study">Study &amp; utilities</a></li>' +
            '<li><a href="/contact.html" class="mobile-nav-link">Contact</a></li>' +
          '</ul>' +
        '</nav>' +
      '</div>';
  }

  function renderReusableFooter(target) {
    if (!target || target.children.length > 0) return;
    var year = new Date().getFullYear();
    target.innerHTML =
      '<div class="shell-container footer-inner">' +
        '<nav aria-label="Footer">' +
          '<ul class="footer-links">' +
            '<li><a href="/about.html">About</a></li>' +
            '<li><a href="/contact.html">Contact</a></li>' +
            '<li><a href="/privacy-policy.html">Privacy</a></li>' +
            '<li><a href="/terms.html">Terms</a></li>' +
            '<li><a href="/disclaimer.html">Disclaimer</a></li>' +
          '</ul>' +
        '</nav>' +
        '<div class="footer-actions">' +
          '<button type="button" id="install-app-btn" class="install-btn" hidden>Install app</button>' +
          '<p class="footer-copy">&copy; ' + year + ' Articlarity. Developed &amp; Managed by Harshith.</p>' +
        '</div>' +
      '</div>';
  }

  function bindShell() {
    var header = document.querySelector('[data-articlarity-header]');
    var footer = document.querySelector('[data-articlarity-footer]');
    renderReusableHeader(header);
    renderReusableFooter(footer);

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
