/**
 * Articlarity Versioned Service Worker (Offline App Shell + Library Cache)
 * Bump CACHE_VERSION whenever static HTML, templates, or core JS modules change.
 */
const CACHE_VERSION = 'articlarity-v20261211-1';

const APP_SHELL_URLS = [
    '/',
    '/index.html',
    '/pdf-tools/',
    '/compress-pdf/',
    '/application-kit/',
    '/scan-to-pdf/',
    '/assignment-builder/',
    '/image-studio/',
    '/rotate-pdf/',
    '/remove-metadata/',
    '/pdf-to-images/',
    '/pdf-to-text/',
    '/pdf-to-word/',
    '/protect-pdf/',
    '/unlock-pdf/',
    '/sign-pdf/',
    '/pagenumber/',
    '/watermark/',
    '/file-merger/',
    '/pdf-arranger/',
    '/pdf-splitter/',
    '/redact-pdf/',
    '/recipes/',
    '/converter/',
    '/compressor/',
    '/img-to-pdf/',
    '/about.html',
    '/privacy-policy.html',
    '/terms.html',
    '/disclaimer.html',
    '/contact.html',
    '/theme.css',
    '/theme.js',
    '/script.js',
    '/assets/logo.png',
    '/assets/og-home.png',
    '/manifest.webmanifest',
    '/assets/icon-192.png',
    '/assets/icon-512.png',
    '/assets/home-shell.css?v=20261211',
    '/assets/home-shell.js?v=20261211',
    '/assets/home.css?v=20261211',
    '/assets/home.js?v=20261211',
    '/assets/fonts/schibsted-grotesk.woff2',
    '/assets/logo-header.webp',
    '/assets/tools-registry.js',
    '/assets/pdf-core.js',
    '/assets/site-shell.js',
    '/assets/page-templates.js',
    '/assets/pdf-tools-suite.js',
    '/assets/student-media-tools.js',
    '/assets/merger-arranger.js',
    '/assets/splitter-studio.js',
    '/assets/ppt-engine.js',
    '/assets/pdf2docx-engine.js',
    '/assets/pdf2docx-worker.js',
    '/assets/pdf2docx-ui.js'
];

const NEVER_CACHE_HOSTS = [
    'pagead2.googlesyndication.com',
    'googleads.g.doubleclick.net',
    'www.googletagmanager.com',
    'www.google-analytics.com',
    'generativelanguage.googleapis.com'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then((cache) => cache.addAll(APP_SHELL_URLS).catch(() => null))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.map((key) => (key !== CACHE_VERSION ? caches.delete(key) : null))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    let url;
    try {
        url = new URL(req.url);
    } catch (_) {
        return;
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (NEVER_CACHE_HOSTS.some((host) => url.hostname.includes(host))) return;

    // Navigations: network-first so updates arrive promptly, with cached offline fallback
    if (req.mode === 'navigate') {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.ok) {
                        const clone = res.clone();
                        caches.open(CACHE_VERSION).then((c) => c.put(req, clone));
                    }
                    return res;
                })
                .catch(async () => {
                    const cached = await caches.match(req);
                    return cached || caches.match('/index.html');
                })
        );
        return;
    }

    // Same-origin assets & trusted PDF/WASM CDN libs: cache-first with background refresh
    const isSameOrigin = url.origin === self.location.origin;
    const isTrustedLibCdn = url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'cdnjs.cloudflare.com';
    if (!isSameOrigin && !isTrustedLibCdn) return;

    event.respondWith(
        caches.match(req).then((cached) => {
            if (cached) return cached;
            return fetch(req).then((res) => {
                if (res && res.status === 200 && (res.type === 'basic' || res.type === 'cors')) {
                    const clone = res.clone();
                    caches.open(CACHE_VERSION).then((c) => c.put(req, clone));
                }
                return res;
            });
        })
    );
});
