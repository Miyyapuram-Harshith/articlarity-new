/**
 * Articlarity Shared Site Shell
 * Enforces one unified header, mobile drawer, footer, API-Key visibility rule
 * (shown strictly on /humanizer/), and Service Worker registration across all pages.
 */
(function (global) {
    'use strict';

    function getAssetPrefix() {
        const clean = (global.location.pathname || '/').replace(/index\.html$/, '');
        const segments = clean.split('/').filter(Boolean);
        // Root or root .html pages (e.g., /about.html) use '', tool dirs (/compress-pdf/) use '../'
        if (segments.length === 0) return '';
        if (segments.length === 1 && /\.[a-z0-9]+$/i.test(segments[0])) return '';
        return '../'.repeat(segments.length);
    }

    function isHumanizerRoute() {
        const path = (global.location.pathname || '/').replace(/index\.html$/, '').toLowerCase();
        const hash = (global.location.hash || '').toLowerCase();
        return path.includes('/humanizer') || hash.includes('humanizer');
    }

    function buildHeaderHtml(prefix) {
        const onHumanizer = isHumanizerRoute();
        const apiButtonHtml = onHumanizer
            ? `<button id="add-api-key" type="button" class="text-xs sm:text-sm font-semibold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 border border-purple-200 dark:border-purple-800 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap">🔑 API Key</button>`
            : '';

        return `
        <nav class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <a href="/" data-route="/" class="flex items-center gap-2.5 shrink-0">
                <img src="${prefix}assets/logo.png" alt="Articlarity Logo" class="h-9 sm:h-10 w-auto object-contain rounded-lg">
            </a>

            <div class="hidden md:flex items-center gap-5 text-sm font-semibold text-slate-600 dark:text-slate-300">
                <a href="/pdf-tools/" data-route="/pdf-tools/" class="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">PDF Hub</a>
                <a href="/application-kit/" data-route="/application-kit/" class="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Application Kit</a>
                <a href="/scan-to-pdf/" data-route="/scan-to-pdf/" class="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Scan PDF</a>
                <a href="/#tools" data-route="/" class="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">All Tools</a>
                <a href="/about.html" class="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">About Us</a>
                <a href="/contact.html" class="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Contact</a>
            </div>

            <div class="flex items-center gap-2 sm:gap-3 shrink-0">
                ${apiButtonHtml}
                <label class="theme-switch scale-90 sm:scale-100" title="Toggle Dark Mode" aria-label="Toggle Dark Mode">
                    <input type="checkbox" class="theme-switch__checkbox">
                    <div class="theme-switch__container">
                        <div class="theme-switch__clouds"></div>
                        <div class="theme-switch__stars-container">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 55" fill="none">
                                <path fill-rule="evenodd" clip-rule="evenodd" d="M135.831 3.00688C135.055 3.85027 134.111 4.29946 133 4.35447C134.111 4.40947 135.055 4.85867 135.831 5.71123C136.607 6.55462 136.996 7.56303 136.996 8.72727C136.996 7.95722 137.172 7.25134 137.525 6.59129C137.886 5.93124 138.372 5.39954 138.98 5.00535C139.598 4.60199 140.268 4.39114 141 4.35447C139.88 4.2903 138.936 3.85027 138.16 3.00688C137.384 2.16348 136.996 1.16425 136.996 0C136.996 1.16425 136.607 2.16348 135.831 3.00688Z" fill="currentColor"></path>
                            </svg>
                        </div>
                        <div class="theme-switch__circle-container">
                            <div class="theme-switch__sun-moon-container">
                                <div class="theme-switch__moon">
                                    <div class="theme-switch__spot"></div>
                                    <div class="theme-switch__spot"></div>
                                    <div class="theme-switch__spot"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </label>
                <button id="art-mobile-menu-btn" type="button" aria-label="Open navigation menu" aria-expanded="false"
                    class="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
                    </svg>
                </button>
            </div>
        </nav>
        <div id="art-mobile-drawer" class="hidden md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-2 text-sm font-semibold">
            <div class="grid grid-cols-2 gap-2">
                <a href="/pdf-tools/" data-route="/pdf-tools/" class="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200">PDF Hub</a>
                <a href="/application-kit/" data-route="/application-kit/" class="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200">Application Kit</a>
                <a href="/scan-to-pdf/" data-route="/scan-to-pdf/" class="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200">Scan to PDF</a>
                <a href="/compress-pdf/" data-route="/compress-pdf/" class="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200">Compress PDF</a>
                <a href="/#tools" data-route="/" class="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200">All Tools</a>
                <a href="/about.html" class="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200">About Us</a>
            </div>
        </div>
        `;
    }

    function buildFooterHtml(prefix) {
        const privacyNote = isHumanizerRoute()
            ? 'Notice: AI Text Humanizer sends pasted text directly from your browser to Google Gemini using your own API key. All file/PDF/image tools on Articlarity run on your device. Ads and CDN assets contact third parties.'
            : 'Your files in our PDF, image, and student tools are processed on your device and never uploaded to our servers. Code libraries download via CDNs and ads contact third parties. (AI Humanizer sends pasted text to Google Gemini.)';
        return `
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
                <a href="/" data-route="/" class="inline-flex items-center gap-2 mb-3">
                    <img src="${prefix}assets/logo.png" alt="Articlarity Logo" class="h-9 w-auto object-contain rounded-lg">
                </a>
                <p class="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-4">
                    ${privacyNote}
                </p>
                <p class="text-xs text-slate-500 dark:text-slate-500 font-medium">&copy; 2026 Articlarity. All rights reserved.</p>
            </div>
            <div>
                <h4 class="font-bold text-slate-900 dark:text-white mb-3 text-sm uppercase tracking-wider">Popular Tools</h4>
                <ul class="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
                    <li><a href="/pdf-tools/" data-route="/pdf-tools/" class="hover:text-blue-600 dark:hover:text-blue-400">PDF Hub</a></li>
                    <li><a href="/application-kit/" data-route="/application-kit/" class="hover:text-blue-600 dark:hover:text-blue-400">Application Kit</a></li>
                    <li><a href="/scan-to-pdf/" data-route="/scan-to-pdf/" class="hover:text-blue-600 dark:hover:text-blue-400">Scan to PDF</a></li>
                    <li><a href="/assignment-builder/" data-route="/assignment-builder/" class="hover:text-blue-600 dark:hover:text-blue-400">Assignment Builder</a></li>
                    <li><a href="/pdf-to-word/" data-route="/pdf-to-word/" class="hover:text-blue-600 dark:hover:text-blue-400">PDF to Word</a></li>
                    <li><a href="/compress-pdf/" data-route="/compress-pdf/" class="hover:text-blue-600 dark:hover:text-blue-400">Compress PDF</a></li>
                    <li><a href="/file-merger/" data-route="/file-merger/" class="hover:text-blue-600 dark:hover:text-blue-400">Universal Merger</a></li>
                    <li><a href="/pdf-splitter/" data-route="/pdf-splitter/" class="hover:text-blue-600 dark:hover:text-blue-400">PDF Splitter</a></li>
                    <li><a href="/image-studio/" data-route="/image-studio/" class="hover:text-blue-600 dark:hover:text-blue-400">Image Studio</a></li>
                    <li><a href="/compressor/" data-route="/compressor/" class="hover:text-blue-600 dark:hover:text-blue-400">Image Compressor</a></li>
                    <li><a href="/converter/" data-route="/converter/" class="hover:text-blue-600 dark:hover:text-blue-400">Converter Hub</a></li>
                </ul>
            </div>
            <div>
                <h4 class="font-bold text-slate-900 dark:text-white mb-3 text-sm uppercase tracking-wider">Company &amp; Legal</h4>
                <ul class="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    <li><a href="/about.html" class="hover:text-blue-600 dark:hover:text-blue-400">About Us</a></li>
                    <li><a href="/contact.html" class="hover:text-blue-600 dark:hover:text-blue-400">Contact Support</a></li>
                    <li><a href="/privacy-policy.html" class="hover:text-blue-600 dark:hover:text-blue-400">Privacy Policy</a></li>
                    <li><a href="/terms.html" class="hover:text-blue-600 dark:hover:text-blue-400">Terms of Service</a></li>
                    <li><a href="/disclaimer.html" class="hover:text-blue-600 dark:hover:text-blue-400">Disclaimer</a></li>
                </ul>
            </div>
        </div>
        `;
    }

    function syncThemeCheckboxes() {
        const isDark = document.documentElement.classList.contains('dark');
        document.querySelectorAll('.theme-switch__checkbox').forEach(cb => {
            cb.checked = isDark;
            if (cb.dataset.shellBound === 'true') return;
            cb.dataset.shellBound = 'true';
            cb.addEventListener('change', (e) => {
                const dark = Boolean(e.target.checked);
                if (typeof global.applyTheme === 'function') {
                    global.applyTheme(dark);
                } else {
                    document.documentElement.classList.toggle('dark', dark);
                    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (_) {}
                }
            });
        });
    }

    function bindMobileDrawer() {
        const btn = document.getElementById('art-mobile-menu-btn');
        const drawer = document.getElementById('art-mobile-drawer');
        if (!btn || !drawer || btn.dataset.bound === 'true') return;
        btn.dataset.bound = 'true';
        btn.addEventListener('click', () => {
            const isHidden = drawer.classList.toggle('hidden');
            btn.setAttribute('aria-expanded', String(!isHidden));
        });
    }

    function bindSpaRouteLinks(root) {
        if (!root || root.dataset.spaLinksBound === 'true') return;
        root.dataset.spaLinksBound = 'true';
        root.addEventListener('click', (e) => {
            const link = e.target && e.target.closest ? e.target.closest('a[data-route]') : null;
            if (!link || typeof global.navigate !== 'function') return;
            const route = link.getAttribute('data-route');
            if (!route) return;
            e.preventDefault();
            const drawer = document.getElementById('art-mobile-drawer');
            if (drawer) drawer.classList.add('hidden');
            global.navigate(route);
        });
    }

    function syncShell() {
        const prefix = getAssetPrefix();
        const header = document.querySelector('header');
        if (header) {
            header.className = 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 transition-colors';
            header.innerHTML = buildHeaderHtml(prefix);
            bindMobileDrawer();
            bindSpaRouteLinks(header);
        }

        const footer = document.querySelector('footer');
        if (footer) {
            footer.className = 'bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-16 py-10 transition-colors';
            footer.innerHTML = buildFooterHtml(prefix);
            bindSpaRouteLinks(footer);
        }

        const apiBtn = document.getElementById('add-api-key');
        if (apiBtn && apiBtn.dataset.bound !== 'true') {
            apiBtn.dataset.bound = 'true';
            apiBtn.addEventListener('click', () => {
                const modal = document.getElementById('api-modal');
                if (modal) modal.classList.remove('hidden');
            });
        }

        // Hide API modal on non-humanizer pages so PDF privacy claims stay unambiguous
        if (!isHumanizerRoute()) {
            const modal = document.getElementById('api-modal');
            if (modal && modal.dataset.keep !== 'true') {
                modal.classList.add('hidden');
            }
        }

        syncThemeCheckboxes();
    }

    function registerServiceWorker() {
        if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
        const isLocal = global.location.protocol === 'https:' || global.location.hostname === 'localhost' || global.location.hostname === '127.0.0.1';
        if (!isLocal) return;
        global.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js').catch(() => {
                // Silent fail on unsupported environments
            });
        }, { once: true });
    }

    global.ArticlarityShell = {
        syncShell,
        isHumanizerRoute,
        getAssetPrefix
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncShell);
    } else {
        syncShell();
    }
    registerServiceWorker();
})(typeof window !== 'undefined' ? window : globalThis);
