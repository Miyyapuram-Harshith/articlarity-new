/* Articlarity Home Page v2: Search, Group Chips, Stable Results Slot, Enter-to-Open & Safe AdSense Init */
(function (global) {
  'use strict';

  function handleLegacyRedirectParam() {
    try {
      var params = new URLSearchParams(global.location.search);
      var redirect = params.get('redirect');
      if (!redirect) return false;
      var normalized = redirect.replace(/\/+$/, '') + '/';
      if (normalized !== '/' && document.querySelector('.tool-card[href="' + normalized + '"]')) {
        global.location.replace(normalized);
        return true;
      }
    } catch (_) {
      // Ignore invalid query strings
    }
    return false;
  }

  function initHomePage() {
    var searchInput = document.getElementById('tool-search');
    var searchWrap = searchInput ? searchInput.closest('.search-input-wrap') : null;
    var clearBtn = document.getElementById('tool-search-clear');
    var emptyClearBtn = document.getElementById('tool-clear-empty');
    var emptyState = document.getElementById('tool-empty');
    var emptyQueryEl = document.getElementById('tool-empty-query');
    var statusEl = document.getElementById('tool-results-status');
    var stage = document.getElementById('finder-stage');
    var everydaySection = document.getElementById('everyday-section');
    var resultsSection = document.getElementById('results-section');
    var resultsGrid = document.getElementById('results-grid');
    var chipButtons = Array.prototype.slice.call(document.querySelectorAll('.chip-btn[data-filter]'));
    var exampleButtons = Array.prototype.slice.call(document.querySelectorAll('.example-btn[data-example]'));
    var groupNavLinks = Array.prototype.slice.call(document.querySelectorAll('a[data-group-link]'));

    // Canonical catalogue from the unique static cards across Everyday + More tools
    var catalogCards = Array.prototype.slice.call(
      document.querySelectorAll('#everyday-grid a.tool-card, #more-tools-section a.tool-card')
    );
    if (!catalogCards.length || !resultsGrid || !everydaySection || !resultsSection) return;

    var activeGroup = 'all';
    var totalCount = catalogCards.length;

    function normalize(str) {
      return String(str || '').toLowerCase().trim();
    }

    function getCardSearchText(card) {
      if (!card.dataset.searchText) {
        var titleEl = card.querySelector('.tool-title');
        var descEl = card.querySelector('.tool-desc');
        card.dataset.searchText = normalize(
          (titleEl ? titleEl.textContent : '') + ' ' +
          (descEl ? descEl.textContent : '') + ' ' +
          (card.getAttribute('data-keywords') || '') + ' ' +
          (card.getAttribute('href') || '')
        );
      }
      return card.dataset.searchText;
    }

    function renderFilterState() {
      var query = searchInput ? normalize(searchInput.value) : '';
      var terms = query ? query.split(/\s+/) : [];
      var isFiltering = Boolean(query) || activeGroup !== 'all';

      if (searchWrap) searchWrap.classList.toggle('has-value', query.length > 0);
      if (clearBtn) clearBtn.hidden = query.length === 0;

      if (!isFiltering) {
        if (stage) stage.style.minHeight = '';
        resultsGrid.innerHTML = '';
        resultsSection.hidden = true;
        everydaySection.hidden = false;
        if (emptyState) emptyState.hidden = true;
        if (statusEl) {
          statusEl.classList.add('sr-only');
          statusEl.textContent = 'Showing all ' + totalCount + ' tools.';
        }
        return;
      }

      // Lock finder-stage minimum height to Everyday section height so below-the-fold ads never jump up
      if (stage && !everydaySection.hidden) {
        var h = Math.ceil(everydaySection.getBoundingClientRect().height);
        if (h > 0) stage.style.minHeight = h + 'px';
      }

      var matches = catalogCards.filter(function (card) {
        var grp = card.getAttribute('data-group') || 'pdf';
        if (activeGroup !== 'all' && grp !== activeGroup) return false;
        if (!terms.length) return true;
        var hay = getCardSearchText(card);
        return terms.every(function (t) { return hay.indexOf(t) !== -1; });
      });

      resultsGrid.innerHTML = '';
      var frag = document.createDocumentFragment();
      matches.forEach(function (srcCard) {
        var clone = srcCard.cloneNode(true);
        clone.removeAttribute('id');
        frag.appendChild(clone);
      });
      resultsGrid.appendChild(frag);

      everydaySection.hidden = true;
      resultsSection.hidden = false;

      if (emptyState) emptyState.hidden = matches.length > 0;
      if (emptyQueryEl) {
        emptyQueryEl.textContent = searchInput && searchInput.value.trim()
          ? 'No tools matched "' + searchInput.value.trim() + '".'
          : 'No tools matched this category.';
      }

      if (statusEl) {
        var labels = {
          all: 'all categories',
          pdf: 'PDF & files',
          images: 'Images',
          writing: 'Writing',
          study: 'Study & utilities'
        };
        statusEl.classList.remove('sr-only');
        statusEl.textContent = matches.length + ' of ' + totalCount + ' tools in ' + (labels[activeGroup] || 'all categories') + '.';
      }
    }

    function applyWithTransition() {
      var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (typeof document.startViewTransition === 'function' && !reduced) {
        document.startViewTransition(renderFilterState);
      } else {
        renderFilterState();
      }
    }

    function setGroup(group, useTransition) {
      activeGroup = group || 'all';
      chipButtons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('data-filter') === activeGroup));
      });
      if (useTransition) applyWithTransition();
      else renderFilterState();
    }

    function resetFilters() {
      if (searchInput) searchInput.value = '';
      setGroup('all', true);
      if (searchInput) searchInput.focus();
    }

    chipButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setGroup(btn.getAttribute('data-filter'), true);
      });
    });

    exampleButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!searchInput) return;
        searchInput.value = btn.getAttribute('data-example') || '';
        setGroup('all', true);
        searchInput.focus();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', renderFilterState);
      searchInput.addEventListener('search', renderFilterState);
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var first = !resultsSection.hidden
            ? resultsGrid.querySelector('a.tool-card')
            : everydaySection.querySelector('a.tool-card');
          if (first && first.getAttribute('href')) {
            e.preventDefault();
            global.location.href = first.getAttribute('href');
          }
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        renderFilterState();
      });
    }

    if (emptyClearBtn) {
      emptyClearBtn.addEventListener('click', resetFilters);
    }

    groupNavLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        var grp = link.getAttribute('data-group-link');
        if (!grp) return;
        e.preventDefault();
        setGroup(grp, true);
        if (stage) {
          var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
          stage.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var active = document.activeElement;
      if (active) {
        var tag = active.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable) return;
      }
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    });

    try {
      var params = new URLSearchParams(global.location.search);
      var initialGroup = params.get('group');
      var initialQuery = params.get('q');
      if (searchInput && initialQuery) {
        searchInput.value = initialQuery;
      }
      if (initialGroup && ['all', 'pdf', 'images', 'writing', 'study'].indexOf(initialGroup) !== -1) {
        setGroup(initialGroup, false);
      } else if (initialQuery) {
        renderFilterState();
      }
    } catch (_) {
      renderFilterState();
    }
  }

  function initAds() {
    var host = (global.location && global.location.hostname) || '';
    var isLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]' ||
      (global.location && global.location.protocol === 'file:');

    var sections = Array.prototype.slice.call(document.querySelectorAll('.ad-section[data-ad-section]'));
    sections.forEach(function (section) {
      var frame = section.querySelector('.ad-slot-frame');
      var ins = section.querySelector('ins.adsbygoogle');
      if (!frame || !ins) return;

      var slotId = String(ins.getAttribute('data-ad-slot') || '').trim();
      var isPlaceholder = !slotId || slotId.indexOf('REPLACE_SLOT_') === 0 || !/^\d+$/.test(slotId);

      if (isLocalhost) {
        section.hidden = false;
        frame.classList.add('is-local-placeholder');
        ins.dataset.placeholderSlot = slotId;
        return;
      }

      if (isPlaceholder) {
        section.hidden = true;
        return;
      }

      section.hidden = false;
      if (ins.dataset.adPushed === 'true') return;
      ins.dataset.adPushed = 'true';
      try {
        (global.adsbygoogle = global.adsbygoogle || []).push({});
      } catch (_) {}
    });
  }

  function initRevealSections() {
    var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof global.IntersectionObserver !== 'function') return;

    var targets = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!targets.length) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('reveal-pending');
        entry.target.classList.add('reveal-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    targets.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      // Never hide elements already in or near the first screen
      if (rect.top <= global.innerHeight + 60) return;
      el.classList.add('reveal-ready', 'reveal-pending');
      observer.observe(el);
    });
  }

  var RECENT_KEY = 'articlarity_recent_tools';

  function loadRecentPaths() {
    try {
      var raw = global.localStorage.getItem(RECENT_KEY);
      var list = JSON.parse(raw || '[]');
      return Array.isArray(list) ? list.filter(function (p) { return typeof p === 'string' && p.indexOf('/') === 0; }).slice(0, 4) : [];
    } catch (_) {
      return [];
    }
  }

  function saveRecentPath(href) {
    if (!href || href.indexOf('/') !== 0) return;
    var clean = href.split('#')[0].split('?')[0];
    var list = loadRecentPaths().filter(function (item) { return item !== clean; });
    list.unshift(clean);
    list = list.slice(0, 4);
    try {
      global.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function initRecentTools() {
    var section = document.getElementById('recent-section');
    var grid = document.getElementById('recent-grid');
    var clearBtn = document.getElementById('recent-clear');
    if (!section || !grid) return;

    function renderRecent() {
      var paths = loadRecentPaths();
      grid.innerHTML = '';
      var validCards = [];
      paths.forEach(function (href) {
        var match = document.querySelector('#everyday-grid a.tool-card[href="' + href + '"], #more-tools-section a.tool-card[href="' + href + '"]');
        if (match) validCards.push(match);
      });

      if (!validCards.length) {
        document.documentElement.classList.remove('has-recent-tools');
        section.hidden = true;
        return;
      }

      var frag = document.createDocumentFragment();
      validCards.forEach(function (card) {
        var clone = card.cloneNode(true);
        frag.appendChild(clone);
      });
      grid.appendChild(frag);
      document.documentElement.classList.add('has-recent-tools');
      section.hidden = false;
    }

    renderRecent();

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        try { global.localStorage.removeItem(RECENT_KEY); } catch (_) {}
        document.documentElement.classList.remove('has-recent-tools');
        grid.innerHTML = '';
        section.hidden = true;
      });
    }

    // Track clicks on any tool card or common job link from Home
    document.addEventListener('click', function (e) {
      var link = e.target && e.target.closest ? e.target.closest('a.tool-card, a.job-link') : null;
      if (!link) return;
      saveRecentPath(link.getAttribute('href'));
    });
  }

  function boot() {
    if (handleLegacyRedirectParam()) return;
    initRecentTools();
    initHomePage();
    initRevealSections();
    initAds();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
