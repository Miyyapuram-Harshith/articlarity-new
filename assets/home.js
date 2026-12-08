/* Articlarity Home Page Behaviour: Instant Tool Search, Group Chips, `/` Shortcut & Safe AdSense Init */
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
    var chipButtons = Array.prototype.slice.call(document.querySelectorAll('.chip-btn[data-filter]'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('.tool-card[data-group]'));
    var groupNavLinks = Array.prototype.slice.call(document.querySelectorAll('a[data-group-link]'));
    var toolsSection = document.getElementById('tools');

    if (!cards.length) return;

    var activeGroup = 'all';
    var totalCount = cards.length;

    function normalize(str) {
      return String(str || '').toLowerCase().trim();
    }

    function applyFilter() {
      var query = searchInput ? normalize(searchInput.value) : '';
      var terms = query ? query.split(/\s+/) : [];
      var visible = 0;

      cards.forEach(function (card) {
        var group = card.getAttribute('data-group') || 'pdf';
        var matchesGroup = activeGroup === 'all' || group === activeGroup;
        var haystack = card.dataset.searchText;
        if (!haystack) {
          haystack = normalize(
            (card.querySelector('.tool-title') ? card.querySelector('.tool-title').textContent : '') + ' ' +
            (card.querySelector('.tool-desc') ? card.querySelector('.tool-desc').textContent : '') + ' ' +
            (card.getAttribute('data-keywords') || '')
          );
          card.dataset.searchText = haystack;
        }
        var matchesQuery = terms.every(function (term) {
          return haystack.indexOf(term) !== -1;
        });

        var show = matchesGroup && matchesQuery;
        card.hidden = !show;
        if (show) visible += 1;
      });

      if (searchWrap) {
        searchWrap.classList.toggle('has-value', query.length > 0);
      }
      if (clearBtn) {
        clearBtn.hidden = query.length === 0;
      }

      if (emptyState) {
        emptyState.hidden = visible > 0;
      }
      if (emptyQueryEl) {
        emptyQueryEl.textContent = searchInput && searchInput.value.trim()
          ? 'No tools matched "' + searchInput.value.trim() + '".'
          : 'No tools matched the current filter.';
      }

      if (statusEl) {
        var labelMap = {
          all: 'all categories',
          pdf: 'PDF & files',
          images: 'Images',
          writing: 'AI writing'
        };
        if (query || activeGroup !== 'all') {
          statusEl.textContent = 'Showing ' + visible + ' of ' + totalCount + ' tools in ' + (labelMap[activeGroup] || 'all categories') + '.';
        } else {
          statusEl.textContent = 'Showing all ' + totalCount + ' tools.';
        }
      }
    }

    function setGroup(group) {
      activeGroup = group || 'all';
      chipButtons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('data-filter') === activeGroup));
      });
      applyFilter();
    }

    function resetFilters() {
      if (searchInput) searchInput.value = '';
      setGroup('all');
      if (searchInput) searchInput.focus();
    }

    chipButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setGroup(btn.getAttribute('data-filter'));
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', applyFilter);
      searchInput.addEventListener('search', applyFilter);
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        applyFilter();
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
        setGroup(grp);
        if (toolsSection) {
          var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
          toolsSection.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var active = document.activeElement;
      if (active) {
        var tag = active.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable) {
          return;
        }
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
      if (initialGroup && ['all', 'pdf', 'images', 'writing'].indexOf(initialGroup) !== -1) {
        setGroup(initialGroup);
      } else {
        applyFilter();
      }
    } catch (_) {
      applyFilter();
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
      } catch (_) {
        // Reserve height even if ads are blocked
      }
    });
  }

  function boot() {
    if (handleLegacyRedirectParam()) return;
    initHomePage();
    initAds();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
