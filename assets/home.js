/* Home page: tool search, recent tools, old-link redirects and ad slots */
(function () {
  'use strict';

  var RECENT_KEY = 'articlarity_recent_tools';
  var MAX_RECENT = 4;
  var MAX_RESULTS = 6;
  var FILLER = ['a', 'an', 'the', 'to', 'my', 'of', 'in', 'for', 'into', 'from'];

  function $(id) { return document.getElementById(id); }

  function words(text) {
    return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  }

  // The directory is the single source of truth for what can be searched.
  var catalog = Array.prototype.map.call(
    document.querySelectorAll('#tools a.tool'),
    function (link) {
      var name = link.querySelector('.tool-name').textContent;
      var rest = [
        link.querySelector('.tool-desc').textContent,
        link.getAttribute('data-keywords'),
        link.getAttribute('href')
      ].join(' ');
      return {
        link: link,
        href: link.getAttribute('href'),
        name: name,
        nameWords: words(name),
        otherWords: words(rest),
        phrases: words(name + ' ' + rest).join(' ')
      };
    }
  );

  /* ---------- Search ---------- */

  // Every term must start a word. Matches in the tool name count for more.
  function score(tool, terms, phrase) {
    var total = 0;
    for (var i = 0; i < terms.length; i++) {
      var startsWithTerm = function (word) { return word.indexOf(terms[i]) === 0; };
      if (tool.nameWords.some(startsWithTerm)) total += 3;
      else if (tool.otherWords.some(startsWithTerm)) total += 1;
      else return 0;
    }
    if (terms.length > 1 && tool.phrases.indexOf(phrase) !== -1) total += 6;
    return total;
  }

  function findTools(query) {
    var all = words(query);
    var terms = all.filter(function (word) { return FILLER.indexOf(word) === -1; });
    if (!terms.length) terms = all;
    if (!terms.length) return [];
    var phrase = all.join(' ');

    return catalog
      .map(function (tool, order) {
        return { tool: tool, order: order, score: score(tool, terms, phrase) };
      })
      .filter(function (hit) { return hit.score > 0; })
      .sort(function (a, b) { return b.score - a.score || a.order - b.order; })
      .map(function (hit) { return hit.tool; });
  }

  function initSearch() {
    var input = $('tool-search');
    var list = $('search-results');
    var empty = $('search-empty');
    var status = $('search-status');
    var hero = input.closest('.hero');
    var selected = 0;

    function select(index) {
      var options = list.children;
      if (!options.length) {
        input.removeAttribute('aria-activedescendant');
        return;
      }
      selected = (index + options.length) % options.length;
      for (var i = 0; i < options.length; i++) {
        options[i].setAttribute('aria-selected', String(i === selected));
      }
      input.setAttribute('aria-activedescendant', options[selected].id);
    }

    function render() {
      var query = input.value.trim();
      var matches = findTools(query);
      var shown = matches.slice(0, MAX_RESULTS);

      list.textContent = '';
      shown.forEach(function (tool, i) {
        var option = tool.link.cloneNode(true);
        option.id = 'result-' + i;
        option.setAttribute('role', 'option');
        option.tabIndex = -1;
        list.appendChild(option);
      });

      list.hidden = shown.length === 0;
      empty.hidden = !query || shown.length > 0;
      empty.textContent = empty.hidden ? '' : 'No tool matches “' + query + '”. Try “merge”, “compress” or “sign”.';
      status.textContent = !query ? ''
        : matches.length > shown.length ? 'Showing ' + shown.length + ' of ' + matches.length + ' tools'
        : matches.length + (matches.length === 1 ? ' tool found' : ' tools found');
      input.setAttribute('aria-expanded', String(shown.length > 0));
      hero.classList.toggle('is-searching', Boolean(query));
      select(0);
    }

    function clear() {
      input.value = '';
      render();
    }

    input.addEventListener('input', render);

    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        select(selected + (e.key === 'ArrowDown' ? 1 : -1));
      } else if (e.key === 'Enter' && list.children.length) {
        e.preventDefault();
        list.children[selected].click();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        clear();
      }
    });

    document.querySelectorAll('[data-example]').forEach(function (button) {
      button.addEventListener('click', function () {
        input.value = button.getAttribute('data-example');
        render();
        input.focus();
      });
    });

    // "/" jumps to search from anywhere on the page.
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var active = document.activeElement;
      if (active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable)) return;
      e.preventDefault();
      input.focus();
      input.select();
    });

    // Support links such as /?q=merge, and text the browser restored on "back".
    var fromUrl = new URLSearchParams(location.search).get('q');
    if (fromUrl) input.value = fromUrl;
    if (input.value) render();
    window.addEventListener('pageshow', function () {
      if (input.value) render();
    });
  }

  /* ---------- Recently used ---------- */

  function readRecent() {
    try {
      var list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function showRecent() {
    var holder = $('recent-list');
    holder.textContent = '';

    readRecent().slice(0, MAX_RECENT).forEach(function (href) {
      var tool = catalog.filter(function (item) { return item.href === href; })[0];
      if (!tool) return;
      var link = document.createElement('a');
      link.href = tool.href;
      link.textContent = tool.name;
      holder.appendChild(link);
    });

    document.documentElement.classList.toggle('has-recent-tools', holder.children.length > 0);
  }

  function initRecent() {
    // Remember a tool when it is opened from anywhere on this page.
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a');
      if (!link) return;
      var href = link.getAttribute('href');
      if (!catalog.some(function (tool) { return tool.href === href; })) return;
      var next = [href].concat(readRecent().filter(function (item) { return item !== href; }));
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next.slice(0, MAX_RECENT)));
      } catch (_) {}
    });

    $('recent-clear').addEventListener('click', function () {
      try { localStorage.removeItem(RECENT_KEY); } catch (_) {}
      showRecent();
    });

    showRecent();
    window.addEventListener('pageshow', showRecent);
  }

  /* ---------- Old links ---------- */

  // 404.html sends /some-tool to /?redirect=/some-tool/
  function followRedirectParam() {
    var target = new URLSearchParams(location.search).get('redirect');
    if (!target) return false;
    var path = target.replace(/\/+$/, '') + '/';
    var known = catalog.some(function (tool) { return tool.href === path; });
    if (known) location.replace(path);
    return known;
  }

  // Tool pages link to /?group=images#tools. Jump on to that category.
  function followGroupParam() {
    var group = new URLSearchParams(location.search).get('group');
    if (['pdf', 'images', 'writing', 'study'].indexOf(group) !== -1) {
      location.replace(location.pathname + location.search + '#' + group);
    }
  }

  /* ---------- Ads ---------- */

  function initAds() {
    var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';

    document.querySelectorAll('[data-ad-section]').forEach(function (section) {
      var ad = section.querySelector('ins.adsbygoogle');
      if (isLocal) {
        section.querySelector('.ad-slot-frame').classList.add('is-local-placeholder');
        return;
      }
      if (ad.dataset.adPushed) return;
      ad.dataset.adPushed = 'true';
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (_) {}
    });
  }

  if (followRedirectParam()) return;
  initSearch();
  initRecent();
  followGroupParam();
  initAds();
})();
