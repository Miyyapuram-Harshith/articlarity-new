/**
 * Articlarity Client-Side PPT / PPTX & PDF Bridge Engine
 * 100% browser-based, zero server uploads.
 *
 * Capabilities:
 * - Parse & visually render OOXML .pptx slides onto high-DPI HTML5 Canvas
 *   (themes, color modifiers, slide masters, layouts, backgrounds, shapes,
 *   gradients, pictures with crop/rotation/flip, tables, groups, charts, notes)
 * - Parse legacy binary .ppt (Office 97-2003 OLE2/CFB) presentations
 *   via SheetJS CFB (with built-in pure-JS OLE2 fallback) + [MS-PPT] walker
 * - Detect misnamed .ppt (OOXML ZIP) and encrypted presentations gracefully
 * - Extract searchable text layers for pdf-lib PDF export (WinAnsi safe)
 * - Lossless OOXML .pptx slide rearrangement / deletion / duplication / export
 * - Clean .pptx generation from rendered or legacy slides
 */
(function (global) {
    'use strict';

    const EMU_PER_INCH = 914400;
    const EMU_PER_PT = 12700;
    const DEFAULT_SLIDE_W = 12192000; // 16:9 widescreen (13.333 in)
    const DEFAULT_SLIDE_H = 6858000;  // 7.5 in

    const CHART_PALETTE = [
        '#2563eb', '#0ea5e9', '#10b981', '#f59e0b',
        '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'
    ];

    const FONT_MAP = {
        'calibri': 'Calibri, "Segoe UI", Inter, Arial, sans-serif',
        'calibri light': '"Calibri Light", "Segoe UI Light", Inter, Arial, sans-serif',
        'aptos': 'Aptos, Inter, "Segoe UI", Arial, sans-serif',
        'aptos display': '"Aptos Display", Inter, "Segoe UI", Arial, sans-serif',
        'arial': 'Arial, "Helvetica Neue", Helvetica, sans-serif',
        'helvetica': '"Helvetica Neue", Helvetica, Arial, sans-serif',
        'segoe ui': '"Segoe UI", Inter, Roboto, Arial, sans-serif',
        'times new roman': '"Times New Roman", Times, Georgia, serif',
        'cambria': 'Cambria, Georgia, "Times New Roman", serif',
        'georgia': 'Georgia, Cambria, serif',
        'consolas': 'Consolas, "SFMono-Regular", Menlo, monospace',
        'courier new': '"Courier New", Courier, monospace',
        'verdana': 'Verdana, Geneva, sans-serif',
        'tahoma': 'Tahoma, Geneva, sans-serif',
        'trebuchet ms': '"Trebuchet MS", Helvetica, sans-serif',
        'garamond': 'Garamond, Georgia, serif'
    };

    const SYSTEM_COLORS = {
        windowText: '000000',
        window: 'FFFFFF',
        highlight: '2563EB',
        highlightText: 'FFFFFF',
        btnFace: 'E2E8F0',
        btnText: '0F172A',
        grayText: '64748B'
    };

    // --- Dynamic Dependency Loader (works both standalone & SPA navigation) ---
    const loadedScripts = new Map();
    function loadScriptWithFallback(urls, checkFn) {
        if (checkFn()) return Promise.resolve();
        const key = urls[0];
        if (loadedScripts.has(key)) return loadedScripts.get(key);

        const promise = (async () => {
            for (const url of urls) {
                try {
                    await new Promise((resolve, reject) => {
                        const s = document.createElement('script');
                        s.src = url;
                        s.async = true;
                        s.onload = () => resolve();
                        s.onerror = () => reject(new Error('Failed to load ' + url));
                        document.head.appendChild(s);
                    });
                    if (checkFn()) return;
                } catch (_) {
                    // Try next fallback URL
                }
            }
            if (!checkFn()) {
                throw new Error('Required client-side library could not be loaded. Check your connection.');
            }
        })();

        loadedScripts.set(key, promise);
        return promise;
    }

    async function ensureJSZip() {
        await loadScriptWithFallback([
            'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
            'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
            'https://unpkg.com/jszip@3.10.1/dist/jszip.min.js'
        ], () => typeof global.JSZip !== 'undefined');
        return global.JSZip;
    }

    async function ensureCFB() {
        try {
            await loadScriptWithFallback([
                'https://cdn.jsdelivr.net/npm/cfb@1.2.2/cfb.min.js',
                'https://unpkg.com/cfb@1.2.2/cfb.min.js'
            ], () => typeof global.CFB !== 'undefined');
            return global.CFB;
        } catch (_) {
            return null; // Built-in pure-JS fallback OLE2 reader will handle it
        }
    }

    // --- XML Helpers (namespace-prefix independent) ---
    function parseXml(xmlText) {
        if (!xmlText) return null;
        const clean = xmlText.replace(/^\uFEFF/, '');
        const doc = new DOMParser().parseFromString(clean, 'application/xml');
        if (doc.getElementsByTagName('parsererror').length > 0) return null;
        return doc;
    }

    function localName(node) {
        if (!node) return '';
        return node.localName || (node.nodeName ? node.nodeName.split(':').pop() : '');
    }

    function childrenByLocal(parent, name) {
        if (!parent || !parent.children) return [];
        const out = [];
        for (let i = 0; i < parent.children.length; i++) {
            if (localName(parent.children[i]) === name) out.push(parent.children[i]);
        }
        return out;
    }

    function childByLocal(parent, name) {
        if (!parent || !parent.children) return null;
        for (let i = 0; i < parent.children.length; i++) {
            if (localName(parent.children[i]) === name) return parent.children[i];
        }
        return null;
    }

    function descendantsByLocal(parent, name) {
        if (!parent) return [];
        const out = [];
        const walk = (el) => {
            if (!el || !el.children) return;
            for (let i = 0; i < el.children.length; i++) {
                const c = el.children[i];
                if (localName(c) === name) out.push(c);
                walk(c);
            }
        };
        walk(parent);
        return out;
    }

    function getAttrAny(el, names) {
        if (!el || !el.attributes) return null;
        for (const n of names) {
            if (el.hasAttribute(n)) return el.getAttribute(n);
            const hasPrefix = n.includes(':');
            const [prefix, shortName] = hasPrefix ? n.split(':') : ['', n];
            for (let i = 0; i < el.attributes.length; i++) {
                const a = el.attributes[i];
                if (a.name === n) return a.value;
                if (hasPrefix) {
                    if (a.localName === shortName && (a.prefix === prefix || (prefix === 'r' && (a.namespaceURI || '').includes('relationships')))) {
                        return a.value;
                    }
                } else if (!a.prefix && a.localName === shortName) {
                    return a.value;
                }
            }
        }
        return null;
    }

    function normalizeZipPath(baseDir, target) {
        if (!target) return '';
        if (target.startsWith('/')) return target.slice(1);
        const parts = (baseDir ? baseDir.split('/') : []).concat(target.split('/'));
        const stack = [];
        for (const p of parts) {
            if (!p || p === '.') continue;
            if (p === '..') stack.pop();
            else stack.push(p);
        }
        return stack.join('/');
    }

    function dirname(p) {
        const idx = p.lastIndexOf('/');
        return idx === -1 ? '' : p.slice(0, idx);
    }

    function relsPathFor(partPath) {
        const dir = dirname(partPath);
        const file = partPath.slice(dir ? dir.length + 1 : 0);
        return (dir ? dir + '/' : '') + '_rels/' + file + '.rels';
    }

    // --- Color & Math Helpers ---
    function clamp255(v) {
        return Math.max(0, Math.min(255, Math.round(v)));
    }

    function hexToRgb(hex) {
        const h = (hex || '000000').replace('#', '').trim();
        if (h.length === 3) {
            return {
                r: parseInt(h[0] + h[0], 16) || 0,
                g: parseInt(h[1] + h[1], 16) || 0,
                b: parseInt(h[2] + h[2], 16) || 0
            };
        }
        return {
            r: parseInt(h.slice(0, 2), 16) || 0,
            g: parseInt(h.slice(2, 4), 16) || 0,
            b: parseInt(h.slice(4, 6), 16) || 0
        };
    }

    function rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h = 0, s = 0;
        const l = (max + min) / 2;
        if (max !== min) {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h, s, l };
    }

    function hslToRgb(h, s, l) {
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };
        let r, g, b;
        if (s === 0) {
            r = g = b = l;
        } else {
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1 / 3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1 / 3);
        }
        return { r: clamp255(r * 255), g: clamp255(g * 255), b: clamp255(b * 255) };
    }

    function applyColorModifiers(rgb, colorEl) {
        let { r, g, b } = rgb;
        let alpha = 1;
        if (!colorEl || !colorEl.children) return { r, g, b, alpha };

        for (let i = 0; i < colorEl.children.length; i++) {
            const mod = colorEl.children[i];
            const ln = localName(mod);
            const rawVal = parseInt(getAttrAny(mod, ['val']) || '0', 10);
            const val = rawVal / 100000;

            if (ln === 'alpha') {
                alpha = Math.max(0, Math.min(1, val));
            } else if (ln === 'tint') {
                r = clamp255(r + (255 - r) * val);
                g = clamp255(g + (255 - g) * val);
                b = clamp255(b + (255 - b) * val);
            } else if (ln === 'shade') {
                r = clamp255(r * val);
                g = clamp255(g * val);
                b = clamp255(b * val);
            } else if (ln === 'lumMod' || ln === 'lumOff' || ln === 'satMod') {
                const hsl = rgbToHsl(r, g, b);
                if (ln === 'lumMod') hsl.l = Math.max(0, Math.min(1, hsl.l * val));
                if (ln === 'lumOff') hsl.l = Math.max(0, Math.min(1, hsl.l + val));
                if (ln === 'satMod') hsl.s = Math.max(0, Math.min(1, hsl.s * val));
                const next = hslToRgb(hsl.h, hsl.s, hsl.l);
                r = next.r; g = next.g; b = next.b;
            }
        }
        return { r, g, b, alpha };
    }

    function rgbaString(c) {
        if (!c) return null;
        return `rgba(${c.r}, ${c.g}, ${c.b}, ${c.alpha !== undefined ? c.alpha : 1})`;
    }

    function resolveFontFamily(rawFont, theme) {
        if (!rawFont) {
            rawFont = theme?.minorFont || 'Calibri';
        } else if (rawFont === '+mj-lt' || rawFont === '+mj-ea' || rawFont === '+mj-cs') {
            rawFont = theme?.majorFont || 'Calibri';
        } else if (rawFont === '+mn-lt' || rawFont === '+mn-ea' || rawFont === '+mn-cs') {
            rawFont = theme?.minorFont || 'Calibri';
        }
        const key = rawFont.toLowerCase().trim();
        return FONT_MAP[key] || `"${rawFont}", Inter, Arial, sans-serif`;
    }

    function parseColorNode(container, theme, clrMap) {
        if (!container) return null;
        let colorEl = childByLocal(container, 'srgbClr');
        let baseHex = null;

        if (colorEl) {
            baseHex = getAttrAny(colorEl, ['val']);
        } else if ((colorEl = childByLocal(container, 'schemeClr'))) {
            let key = getAttrAny(colorEl, ['val']) || 'tx1';
            if (key === 'phClr') key = 'accent1';
            if (clrMap && clrMap[key]) key = clrMap[key];
            baseHex = theme?.colors?.[key] || (key.startsWith('lt') || key.startsWith('bg') ? 'FFFFFF' : '0F172A');
        } else if ((colorEl = childByLocal(container, 'sysClr'))) {
            const lastClr = getAttrAny(colorEl, ['lastClr']);
            const val = getAttrAny(colorEl, ['val']);
            baseHex = lastClr || SYSTEM_COLORS[val] || '000000';
        } else if ((colorEl = childByLocal(container, 'prstClr'))) {
            const val = (getAttrAny(colorEl, ['val']) || 'black').toLowerCase();
            const map = { black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', darkGray: '404040', lightGray: 'C0C0C0' };
            baseHex = map[val] || '000000';
        }

        if (!baseHex) return null;
        return applyColorModifiers(hexToRgb(baseHex), colorEl);
    }

    function parseFill(parentEl, theme, clrMap, rels, zip) {
        if (!parentEl) return null;
        if (childByLocal(parentEl, 'noFill')) return { type: 'none' };

        const solid = childByLocal(parentEl, 'solidFill');
        if (solid) {
            const c = parseColorNode(solid, theme, clrMap);
            return c ? { type: 'solid', color: c } : null;
        }

        const grad = childByLocal(parentEl, 'gradFill');
        if (grad) {
            const gsLst = childByLocal(grad, 'gsLst');
            const stops = [];
            if (gsLst) {
                for (const gs of childrenByLocal(gsLst, 'gs')) {
                    const pos = Math.max(0, Math.min(1, parseInt(getAttrAny(gs, ['pos']) || '0', 10) / 100000));
                    const c = parseColorNode(gs, theme, clrMap);
                    if (c) stops.push({ pos, color: rgbaString(c) });
                }
            }
            stops.sort((a, b) => a.pos - b.pos);
            const lin = childByLocal(grad, 'lin');
            const ang = lin ? (parseInt(getAttrAny(lin, ['ang']) || '0', 10) / 60000) : 90;
            const pathEl = childByLocal(grad, 'path');
            return {
                type: pathEl ? 'radial' : 'linear',
                angle: ang,
                stops: stops.length ? stops : [{ pos: 0, color: '#ffffff' }, { pos: 1, color: '#e2e8f0' }]
            };
        }

        const blipFill = childByLocal(parentEl, 'blipFill');
        if (blipFill && rels && zip) {
            const blip = childByLocal(blipFill, 'blip');
            const embedId = blip ? getAttrAny(blip, ['embed', 'r:embed', 'link', 'r:link']) : null;
            if (embedId && rels[embedId]) {
                const srcRect = childByLocal(blipFill, 'srcRect');
                const crop = srcRect ? {
                    l: parseInt(getAttrAny(srcRect, ['l']) || '0', 10) / 100000,
                    t: parseInt(getAttrAny(srcRect, ['t']) || '0', 10) / 100000,
                    r: parseInt(getAttrAny(srcRect, ['r']) || '0', 10) / 100000,
                    b: parseInt(getAttrAny(srcRect, ['b']) || '0', 10) / 100000
                } : null;
                let alpha = 1;
                if (blip) {
                    const alphaFix = childByLocal(blip, 'alphaModFix');
                    if (alphaFix) {
                        alpha = Math.max(0, Math.min(1, parseInt(getAttrAny(alphaFix, ['amt']) || '100000', 10) / 100000));
                    }
                }
                return { type: 'image', target: rels[embedId].target, crop, alpha };
            }
        }

        return null;
    }

    function parseLine(spPr, theme, clrMap) {
        if (!spPr) return null;
        const ln = childByLocal(spPr, 'ln');
        if (!ln) return null;
        if (childByLocal(ln, 'noFill')) return null;

        const wEmu = parseInt(getAttrAny(ln, ['w']) || '12700', 10);
        const solid = childByLocal(ln, 'solidFill');
        let color = solid ? parseColorNode(solid, theme, clrMap) : null;
        if (!color) {
            const grad = childByLocal(ln, 'gradFill');
            if (grad) {
                const gs = descendantsByLocal(grad, 'gs')[0];
                if (gs) color = parseColorNode(gs, theme, clrMap);
            }
        }
        if (!color) return null;

        const prstDash = childByLocal(ln, 'prstDash');
        const dash = prstDash ? getAttrAny(prstDash, ['val']) : 'solid';
        const headEnd = childByLocal(ln, 'headEnd');
        const tailEnd = childByLocal(ln, 'tailEnd');
        return {
            widthEmu: wEmu,
            color,
            dash,
            headType: headEnd ? getAttrAny(headEnd, ['type']) : null,
            tailType: tailEnd ? getAttrAny(tailEnd, ['type']) : null
        };
    }

    function parseXfrm(xfrmEl) {
        if (!xfrmEl) return null;
        const off = childByLocal(xfrmEl, 'off');
        const ext = childByLocal(xfrmEl, 'ext');
        if (!off || !ext) return null;
        return {
            x: parseInt(getAttrAny(off, ['x']) || '0', 10),
            y: parseInt(getAttrAny(off, ['y']) || '0', 10),
            w: parseInt(getAttrAny(ext, ['cx']) || '0', 10),
            h: parseInt(getAttrAny(ext, ['cy']) || '0', 10),
            rot: parseInt(getAttrAny(xfrmEl, ['rot']) || '0', 10) / 60000,
            flipH: getAttrAny(xfrmEl, ['flipH']) === '1',
            flipV: getAttrAny(xfrmEl, ['flipV']) === '1'
        };
    }

    // --- OOXML .pptx Parsing ---
    async function readRels(zip, partPath) {
        const rPath = relsPathFor(partPath);
        const file = zip.file(rPath);
        if (!file) return {};
        const doc = parseXml(await file.async('string'));
        if (!doc) return {};
        const baseDir = dirname(partPath);
        const rels = {};
        for (const r of descendantsByLocal(doc.documentElement, 'Relationship')) {
            const id = getAttrAny(r, ['Id']);
            const type = getAttrAny(r, ['Type']) || '';
            const target = getAttrAny(r, ['Target']) || '';
            const targetMode = getAttrAny(r, ['TargetMode']) || '';
            if (id) {
                rels[id] = {
                    type,
                    target: targetMode === 'External' ? target : normalizeZipPath(baseDir, target),
                    external: targetMode === 'External'
                };
            }
        }
        return rels;
    }

    async function parseTheme(zip, themePath) {
        const theme = {
            colors: {
                dk1: '000000', lt1: 'FFFFFF', dk2: '1F2937', lt2: 'F1F5F9',
                accent1: '2563EB', accent2: '0EA5E9', accent3: '10B981',
                accent4: 'F59E0B', accent5: '8B5CF6', accent6: 'EF4444',
                hlink: '2563EB', folHlink: '7C3AED'
            },
            majorFont: 'Calibri',
            minorFont: 'Calibri'
        };
        if (!themePath || !zip.file(themePath)) return theme;
        const doc = parseXml(await zip.file(themePath).async('string'));
        if (!doc) return theme;

        const clrScheme = descendantsByLocal(doc.documentElement, 'clrScheme')[0];
        if (clrScheme) {
            for (let i = 0; i < clrScheme.children.length; i++) {
                const cNode = clrScheme.children[i];
                const slot = localName(cNode);
                const srgb = childByLocal(cNode, 'srgbClr');
                const sys = childByLocal(cNode, 'sysClr');
                const val = srgb ? getAttrAny(srgb, ['val']) : (sys ? getAttrAny(sys, ['lastClr']) : null);
                if (val) theme.colors[slot] = val;
            }
        }

        const fontScheme = descendantsByLocal(doc.documentElement, 'fontScheme')[0];
        if (fontScheme) {
            const maj = childByLocal(fontScheme, 'majorFont');
            const min = childByLocal(fontScheme, 'minorFont');
            const majLatin = maj ? childByLocal(maj, 'latin') : null;
            const minLatin = min ? childByLocal(min, 'latin') : null;
            if (majLatin && getAttrAny(majLatin, ['typeface'])) theme.majorFont = getAttrAny(majLatin, ['typeface']);
            if (minLatin && getAttrAny(minLatin, ['typeface'])) theme.minorFont = getAttrAny(minLatin, ['typeface']);
        }
        return theme;
    }

    function parseClrMap(el) {
        if (!el) return null;
        const map = {};
        const keys = ['bg1', 'tx1', 'bg2', 'tx2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
        for (const k of keys) {
            const v = getAttrAny(el, [k]);
            if (v) map[k] = v;
        }
        return Object.keys(map).length ? map : null;
    }

    function extractPlaceholders(spTree) {
        const byKey = {};
        if (!spTree) return byKey;
        for (const sp of childrenByLocal(spTree, 'sp')) {
            const nvSpPr = childByLocal(sp, 'nvSpPr');
            const nvPr = nvSpPr ? childByLocal(nvSpPr, 'nvPr') : null;
            const ph = nvPr ? childByLocal(nvPr, 'ph') : null;
            if (!ph) continue;
            const type = getAttrAny(ph, ['type']) || 'body';
            const idx = getAttrAny(ph, ['idx']);
            const spPr = childByLocal(sp, 'spPr');
            const xfrm = spPr ? parseXfrm(childByLocal(spPr, 'xfrm')) : null;
            const txBody = childByLocal(sp, 'txBody');
            const lstStyle = txBody ? childByLocal(txBody, 'lstStyle') : null;
            const info = { type, idx, xfrm, lstStyle, spPr };
            if (idx !== null && idx !== undefined) byKey['idx:' + idx] = info;
            if (!byKey['type:' + type]) byKey['type:' + type] = info;
        }
        return byKey;
    }

    async function parseBackground(cSld, theme, clrMap, rels, zip) {
        if (!cSld) return null;
        const bg = childByLocal(cSld, 'bg');
        if (!bg) return null;
        const bgPr = childByLocal(bg, 'bgPr');
        if (bgPr) return parseFill(bgPr, theme, clrMap, rels, zip);
        const bgRef = childByLocal(bg, 'bgRef');
        if (bgRef) {
            const c = parseColorNode(bgRef, theme, clrMap);
            if (c) return { type: 'solid', color: c };
        }
        return null;
    }

    function extractTextSummary(spTree) {
        const lines = [];
        if (!spTree) return lines;
        for (const tEl of descendantsByLocal(spTree, 't')) {
            const txt = (tEl.textContent || '').trim();
            if (txt) lines.push(txt);
        }
        return lines;
    }

    async function loadImageFromZip(zip, targetPath, imageCache) {
        if (!targetPath) return null;
        if (imageCache.has(targetPath)) return imageCache.get(targetPath);

        const file = zip.file(targetPath);
        if (!file) {
            imageCache.set(targetPath, null);
            return null;
        }
        const ext = targetPath.split('.').pop().toLowerCase();
        const mimeMap = {
            png: 'image/png',
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            gif: 'image/gif',
            webp: 'image/webp',
            bmp: 'image/bmp',
            svg: 'image/svg+xml'
        };
        const mime = mimeMap[ext];
        if (!mime) {
            // EMF/WMF/TIFF are not natively decodable in browser Canvas2D
            imageCache.set(targetPath, null);
            return null;
        }
        try {
            const u8 = await file.async('uint8array');
            const blob = new Blob([u8], { type: mime });
            const url = URL.createObjectURL(blob);
            const img = await new Promise((resolve) => {
                const el = new Image();
                el.onload = () => resolve(el);
                el.onerror = () => resolve(null);
                el.src = url;
            });
            URL.revokeObjectURL(url);
            imageCache.set(targetPath, img);
            return img;
        } catch (_) {
            imageCache.set(targetPath, null);
            return null;
        }
    }

    // --- Canvas2D Shape Path Builder ---
    function tracePresetShape(ctx, geom, w, h, adjVal) {
        const rAdj = adjVal !== null && adjVal !== undefined ? adjVal : 0.16667;
        ctx.beginPath();
        switch (geom) {
            case 'ellipse':
                ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
                break;
            case 'roundRect':
            case 'snip1Rect':
            case 'round1Rect':
            case 'round2SameRect': {
                const r = Math.max(0, Math.min(Math.min(w, h) / 2, Math.min(w, h) * rAdj));
                ctx.roundRect ? ctx.roundRect(0, 0, w, h, r) : (() => {
                    ctx.moveTo(r, 0);
                    ctx.lineTo(w - r, 0);
                    ctx.quadraticCurveTo(w, 0, w, r);
                    ctx.lineTo(w, h - r);
                    ctx.quadraticCurveTo(w, h, w - r, h);
                    ctx.lineTo(r, h);
                    ctx.quadraticCurveTo(0, h, 0, h - r);
                    ctx.lineTo(0, r);
                    ctx.quadraticCurveTo(0, 0, r, 0);
                })();
                break;
            }
            case 'triangle':
                ctx.moveTo(w / 2, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
                break;
            case 'rtTriangle':
                ctx.moveTo(0, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
                break;
            case 'diamond':
                ctx.moveTo(w / 2, 0); ctx.lineTo(w, h / 2); ctx.lineTo(w / 2, h); ctx.lineTo(0, h / 2); ctx.closePath();
                break;
            case 'parallelogram': {
                const skew = w * 0.2;
                ctx.moveTo(skew, 0); ctx.lineTo(w, 0); ctx.lineTo(w - skew, h); ctx.lineTo(0, h); ctx.closePath();
                break;
            }
            case 'trapezoid': {
                const inset = w * 0.18;
                ctx.moveTo(inset, 0); ctx.lineTo(w - inset, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
                break;
            }
            case 'pentagon':
            case 'homePlate':
                ctx.moveTo(0, 0); ctx.lineTo(w * 0.78, 0); ctx.lineTo(w, h / 2); ctx.lineTo(w * 0.78, h); ctx.lineTo(0, h); ctx.closePath();
                break;
            case 'hexagon': {
                const dx = w * 0.2;
                ctx.moveTo(dx, 0); ctx.lineTo(w - dx, 0); ctx.lineTo(w, h / 2);
                ctx.lineTo(w - dx, h); ctx.lineTo(dx, h); ctx.lineTo(0, h / 2); ctx.closePath();
                break;
            }
            case 'octagon': {
                const ox = w * 0.28, oy = h * 0.28;
                ctx.moveTo(ox, 0); ctx.lineTo(w - ox, 0); ctx.lineTo(w, oy); ctx.lineTo(w, h - oy);
                ctx.lineTo(w - ox, h); ctx.lineTo(ox, h); ctx.lineTo(0, h - oy); ctx.lineTo(0, oy); ctx.closePath();
                break;
            }
            case 'rightArrow': {
                const headW = Math.min(w * 0.4, h * 0.65);
                const shaftTop = h * 0.26, shaftBot = h * 0.74;
                ctx.moveTo(0, shaftTop); ctx.lineTo(w - headW, shaftTop); ctx.lineTo(w - headW, 0);
                ctx.lineTo(w, h / 2); ctx.lineTo(w - headW, h); ctx.lineTo(w - headW, shaftBot);
                ctx.lineTo(0, shaftBot); ctx.closePath();
                break;
            }
            case 'leftArrow': {
                const headW = Math.min(w * 0.4, h * 0.65);
                const shaftTop = h * 0.26, shaftBot = h * 0.74;
                ctx.moveTo(w, shaftTop); ctx.lineTo(headW, shaftTop); ctx.lineTo(headW, 0);
                ctx.lineTo(0, h / 2); ctx.lineTo(headW, h); ctx.lineTo(headW, shaftBot);
                ctx.lineTo(w, shaftBot); ctx.closePath();
                break;
            }
            case 'upArrow': {
                const headH = Math.min(h * 0.4, w * 0.65);
                const sL = w * 0.26, sR = w * 0.74;
                ctx.moveTo(w / 2, 0); ctx.lineTo(w, headH); ctx.lineTo(sR, headH);
                ctx.lineTo(sR, h); ctx.lineTo(sL, h); ctx.lineTo(sL, headH);
                ctx.lineTo(0, headH); ctx.closePath();
                break;
            }
            case 'downArrow': {
                const headH = Math.min(h * 0.4, w * 0.65);
                const sL = w * 0.26, sR = w * 0.74;
                ctx.moveTo(sL, 0); ctx.lineTo(sR, 0); ctx.lineTo(sR, h - headH);
                ctx.lineTo(w, h - headH); ctx.lineTo(w / 2, h); ctx.lineTo(0, h - headH);
                ctx.lineTo(sL, h - headH); ctx.closePath();
                break;
            }
            case 'star5':
            case 'star4':
            case 'star6': {
                const pts = geom === 'star4' ? 4 : (geom === 'star6' ? 6 : 5);
                const cx = w / 2, cy = h / 2;
                const outerR = Math.min(w, h) / 2;
                const innerR = outerR * 0.42;
                for (let i = 0; i < pts * 2; i++) {
                    const ang = (i * Math.PI) / pts - Math.PI / 2;
                    const rad = i % 2 === 0 ? outerR : innerR;
                    const px = cx + Math.cos(ang) * rad * (w / Math.min(w, h));
                    const py = cy + Math.sin(ang) * rad * (h / Math.min(w, h));
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                break;
            }
            case 'chevron': {
                const tip = Math.min(w * 0.3, h * 0.5);
                ctx.moveTo(0, 0); ctx.lineTo(w - tip, 0); ctx.lineTo(w, h / 2);
                ctx.lineTo(w - tip, h); ctx.lineTo(0, h); ctx.lineTo(tip, h / 2); ctx.closePath();
                break;
            }
            case 'line':
            case 'straightConnector1':
                ctx.moveTo(0, 0); ctx.lineTo(w, h);
                break;
            default:
                ctx.rect(0, 0, w, h);
                break;
        }
    }

    async function applyCanvasFill(ctx, fill, w, h, zip, imageCache) {
        if (!fill || fill.type === 'none') return false;
        if (fill.type === 'solid') {
            ctx.fillStyle = rgbaString(fill.color);
            ctx.fill();
            return true;
        }
        if (fill.type === 'linear') {
            const rad = ((fill.angle || 0) * Math.PI) / 180;
            const cx = w / 2, cy = h / 2;
            const len = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
            const dx = (Math.cos(rad) * len) / 2;
            const dy = (Math.sin(rad) * len) / 2;
            const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
            for (const s of fill.stops) g.addColorStop(s.pos, s.color);
            ctx.fillStyle = g;
            ctx.fill();
            return true;
        }
        if (fill.type === 'radial') {
            const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
            for (const s of fill.stops) g.addColorStop(s.pos, s.color);
            ctx.fillStyle = g;
            ctx.fill();
            return true;
        }
        if (fill.type === 'image') {
            const img = await loadImageFromZip(zip, fill.target, imageCache);
            if (img) {
                ctx.save();
                ctx.clip();
                if (fill.alpha !== undefined && fill.alpha < 1) ctx.globalAlpha *= fill.alpha;
                drawCroppedImage(ctx, img, 0, 0, w, h, fill.crop);
                ctx.restore();
                return true;
            }
        }
        return false;
    }

    function drawCroppedImage(ctx, img, x, y, w, h, crop) {
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        if (!iw || !ih) return;
        const cl = crop ? Math.max(0, crop.l) : 0;
        const ct = crop ? Math.max(0, crop.t) : 0;
        const cr = crop ? Math.max(0, crop.r) : 0;
        const cb = crop ? Math.max(0, crop.b) : 0;
        const sx = iw * cl;
        const sy = ih * ct;
        const sw = Math.max(1, iw * (1 - cl - cr));
        const sh = Math.max(1, ih * (1 - ct - cb));
        ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    }

    function strokeCanvasLine(ctx, line, scale, w, h, isOpenPath) {
        if (!line) return;
        ctx.save();
        ctx.strokeStyle = rgbaString(line.color);
        ctx.lineWidth = Math.max(0.75, (line.widthEmu / EMU_PER_PX_BASE()) * scale);
        if (line.dash === 'dash' || line.dash === 'lgDash') ctx.setLineDash([8 * scale, 4 * scale]);
        else if (line.dash === 'dot' || line.dash === 'sysDot') ctx.setLineDash([2 * scale, 3 * scale]);
        else if (line.dash === 'dashDot') ctx.setLineDash([7 * scale, 3 * scale, 2 * scale, 3 * scale]);
        ctx.stroke();

        if (isOpenPath && (line.tailType === 'triangle' || line.tailType === 'arrow' || line.tailType === 'stealth')) {
            const ang = Math.atan2(h, w);
            const len = Math.max(8 * scale, ctx.lineWidth * 4);
            ctx.setLineDash([]);
            ctx.fillStyle = rgbaString(line.color);
            ctx.beginPath();
            ctx.moveTo(w, h);
            ctx.lineTo(w - len * Math.cos(ang - 0.45), h - len * Math.sin(ang - 0.45));
            ctx.lineTo(w - len * Math.cos(ang + 0.45), h - len * Math.sin(ang + 0.45));
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    function EMU_PER_PX_BASE() {
        return EMU_PER_INCH / 96; // 9525
    }

    // --- Text Frame Renderer ---
    function extractDefaultStyleForLevel(lstStyle, masterStyles, phType, level) {
        const lvlName = `lvl${Math.min(9, level + 1)}pPr`;
        const candidates = [];
        if (lstStyle) {
            const el = childByLocal(lstStyle, lvlName) || childByLocal(lstStyle, 'defPPr');
            if (el) candidates.push(el);
        }
        if (masterStyles) {
            let group = masterStyles.otherStyle;
            if (phType === 'title' || phType === 'ctrTitle') group = masterStyles.titleStyle;
            else if (phType === 'body' || phType === 'subTitle' || phType === 'obj') group = masterStyles.bodyStyle;
            if (group) {
                const el = childByLocal(group, lvlName) || childByLocal(group, 'defPPr');
                if (el) candidates.push(el);
            }
        }
        return candidates;
    }

    function renderTextBody(ctx, txBody, boxW, boxH, scale, theme, clrMap, phType, phLstStyle, masterStyles, slideNumber, isDarkBg) {
        if (!txBody) return;
        const bodyPr = childByLocal(txBody, 'bodyPr');
        const pxPerEmu = scale / EMU_PER_PX_BASE();

        const lIns = bodyPr && getAttrAny(bodyPr, ['lIns']) !== null ? parseInt(getAttrAny(bodyPr, ['lIns']), 10) * pxPerEmu : 8 * scale;
        const rIns = bodyPr && getAttrAny(bodyPr, ['rIns']) !== null ? parseInt(getAttrAny(bodyPr, ['rIns']), 10) * pxPerEmu : 8 * scale;
        const tIns = bodyPr && getAttrAny(bodyPr, ['tIns']) !== null ? parseInt(getAttrAny(bodyPr, ['tIns']), 10) * pxPerEmu : 5 * scale;
        const bIns = bodyPr && getAttrAny(bodyPr, ['bIns']) !== null ? parseInt(getAttrAny(bodyPr, ['bIns']), 10) * pxPerEmu : 5 * scale;

        const normAutofit = bodyPr ? childByLocal(bodyPr, 'normAutofit') : null;
        let fontScale = normAutofit && getAttrAny(normAutofit, ['fontScale'])
            ? parseInt(getAttrAny(normAutofit, ['fontScale']), 10) / 100000
            : 1;

        const anchor = bodyPr ? (getAttrAny(bodyPr, ['anchor']) || 't') : 't';
        const lstStyle = childByLocal(txBody, 'lstStyle');
        const paragraphs = childrenByLocal(txBody, 'p');
        if (!paragraphs.length) return;

        const maxTextW = Math.max(12, boxW - lIns - rIns);
        const maxTextH = Math.max(12, boxH - tIns - bIns);
        const ptToPx = (pt) => (pt * 96 / 72) * scale;

        function layoutParagraphs(scaleFactor) {
            const laidOut = [];
            let totalH = 0;
            let autoNumCounter = 1;

            for (const p of paragraphs) {
                const pPr = childByLocal(p, 'pPr');
                const lvl = pPr && getAttrAny(pPr, ['lvl']) ? parseInt(getAttrAny(pPr, ['lvl']), 10) : 0;
                const fallbacks = extractDefaultStyleForLevel(lstStyle, masterStyles, phType, lvl);
                const fallbackPPr = fallbacks[0] || fallbacks[1];

                const algn = (pPr && getAttrAny(pPr, ['algn'])) || (fallbackPPr && getAttrAny(fallbackPPr, ['algn'])) || (phType === 'ctrTitle' ? 'ctr' : 'l');
                const marL = ((pPr && getAttrAny(pPr, ['marL'])) ? parseInt(getAttrAny(pPr, ['marL']), 10) : (fallbackPPr && getAttrAny(fallbackPPr, ['marL']) ? parseInt(getAttrAny(fallbackPPr, ['marL']), 10) : lvl * 228600)) * pxPerEmu;

                // Bullet resolution
                let bulletText = '';
                const hasBuNone = pPr && childByLocal(pPr, 'buNone');
                if (!hasBuNone) {
                    const buChar = (pPr && childByLocal(pPr, 'buChar')) || (fallbackPPr && childByLocal(fallbackPPr, 'buChar'));
                    const buAuto = (pPr && childByLocal(pPr, 'buAutoNum')) || (fallbackPPr && childByLocal(fallbackPPr, 'buAutoNum'));
                    if (buChar) {
                        const ch = getAttrAny(buChar, ['char']) || '•';
                        bulletText = (ch === 'q' || ch === 'n' || ch === 'v' || ch.charCodeAt(0) > 60000) ? '• ' : ch + ' ';
                    } else if (buAuto) {
                        bulletText = `${autoNumCounter++}. `;
                    }
                }

                // Runs
                const pDefRPr = (pPr && childByLocal(pPr, 'defRPr')) || (fallbackPPr && childByLocal(fallbackPPr, 'defRPr'));
                const defaultSizePt = phType === 'title' || phType === 'ctrTitle' ? 36 : (phType === 'subTitle' ? 22 : 18);
                const defaultColor = isDarkBg ? { r: 248, g: 250, b: 252, alpha: 1 } : { r: 15, g: 23, b: 42, alpha: 1 };

                const rawRuns = [];
                for (let ci = 0; ci < p.children.length; ci++) {
                    const child = p.children[ci];
                    const ln = localName(child);
                    if (ln === 'r' || ln === 'fld') {
                        let txt = childByLocal(child, 't')?.textContent || '';
                        if (ln === 'fld' && getAttrAny(child, ['type']) === 'slidenum') {
                            txt = String(slideNumber);
                        }
                        const rPr = childByLocal(child, 'rPr');
                        const szRaw = (rPr && getAttrAny(rPr, ['sz'])) || (pDefRPr && getAttrAny(pDefRPr, ['sz']));
                        const sizePt = (szRaw ? parseInt(szRaw, 10) / 100 : defaultSizePt) * scaleFactor;
                        const bold = (rPr && getAttrAny(rPr, ['b']) === '1') || (!rPr && pDefRPr && getAttrAny(pDefRPr, ['b']) === '1');
                        const italic = (rPr && getAttrAny(rPr, ['i']) === '1') || (!rPr && pDefRPr && getAttrAny(pDefRPr, ['i']) === '1');
                        const underline = rPr && getAttrAny(rPr, ['u']) && getAttrAny(rPr, ['u']) !== 'none';
                        const strike = rPr && getAttrAny(rPr, ['strike']) && getAttrAny(rPr, ['strike']) !== 'noStrike';

                        const latin = (rPr && childByLocal(rPr, 'latin')) || (pDefRPr && childByLocal(pDefRPr, 'latin'));
                        const fontName = latin ? getAttrAny(latin, ['typeface']) : (phType === 'title' || phType === 'ctrTitle' ? '+mj-lt' : '+mn-lt');
                        const fontFamily = resolveFontFamily(fontName, theme);

                        const solidFill = (rPr && childByLocal(rPr, 'solidFill')) || (pDefRPr && childByLocal(pDefRPr, 'solidFill'));
                        const col = solidFill ? parseColorNode(solidFill, theme, clrMap) : defaultColor;

                        rawRuns.push({
                            text: txt,
                            sizePx: Math.max(6, ptToPx(sizePt)),
                            bold,
                            italic,
                            underline,
                            strike,
                            fontFamily,
                            color: rgbaString(col || defaultColor)
                        });
                    } else if (ln === 'br') {
                        rawRuns.push({ br: true, sizePx: ptToPx(defaultSizePt * scaleFactor) });
                    }
                }

                if (bulletText && rawRuns.length > 0 && rawRuns.some(r => r.text && r.text.trim())) {
                    const first = rawRuns[0];
                    rawRuns.unshift({
                        text: bulletText,
                        sizePx: first.sizePx,
                        bold: false,
                        italic: false,
                        fontFamily: first.fontFamily,
                        color: first.color
                    });
                }

                const availW = Math.max(12, maxTextW - marL);
                const lines = [];
                let currentLine = [];
                let currentW = 0;

                const pushLine = () => {
                    const lineH = currentLine.length
                        ? Math.max(...currentLine.map(seg => seg.sizePx)) * 1.24
                        : ptToPx(defaultSizePt * scaleFactor) * 1.1;
                    const width = currentLine.reduce((acc, s) => acc + s.w, 0);
                    lines.push({ segments: currentLine, width, height: lineH });
                    totalH += lineH;
                    currentLine = [];
                    currentW = 0;
                };

                for (const run of rawRuns) {
                    if (run.br) {
                        pushLine();
                        continue;
                    }
                    ctx.font = `${run.italic ? 'italic ' : ''}${run.bold ? 'bold ' : ''}${run.sizePx}px ${run.fontFamily}`;
                    const tokens = run.text.split(/(\s+)/);
                    for (const tok of tokens) {
                        if (!tok) continue;
                        const tw = ctx.measureText(tok).width;
                        if (currentW > 0 && currentW + tw > availW && tok.trim().length > 0) {
                            pushLine();
                            if (tok.trim() === '') continue;
                        }
                        if (tw > availW && currentW === 0 && tok.length > 1) {
                            // Break very long unbroken words / URLs cleanly
                            let buf = '';
                            for (const ch of tok) {
                                const nextW = ctx.measureText(buf + ch).width;
                                if (buf && nextW > availW) {
                                    const bw = ctx.measureText(buf).width;
                                    currentLine.push({ ...run, text: buf, w: bw });
                                    pushLine();
                                    buf = ch;
                                } else {
                                    buf += ch;
                                }
                            }
                            if (buf) {
                                const bw = ctx.measureText(buf).width;
                                currentLine.push({ ...run, text: buf, w: bw });
                                currentW += bw;
                            }
                        } else {
                            currentLine.push({ ...run, text: tok, w: tw });
                            currentW += tw;
                        }
                    }
                }
                if (currentLine.length > 0 || rawRuns.length === 0) {
                    pushLine();
                }

                const spcAfter = pPr && childByLocal(pPr, 'spcAft');
                const extraGap = spcAfter && childByLocal(spcAfter, 'spcPts')
                    ? ptToPx(parseInt(getAttrAny(childByLocal(spcAfter, 'spcPts'), ['val']) || '0', 10) / 100)
                    : ptToPx(4 * scaleFactor);
                totalH += extraGap;
                laidOut.push({ lines, algn, marL, availW, extraGap });
            }
            return { laidOut, totalH };
        }

        let attempt = layoutParagraphs(fontScale);
        // Auto-shrink gracefully if text overflows box height significantly
        let tries = 0;
        while (attempt.totalH > maxTextH * 1.05 && fontScale > 0.52 && tries < 6) {
            fontScale *= Math.max(0.75, Math.sqrt(maxTextH / attempt.totalH));
            attempt = layoutParagraphs(fontScale);
            tries++;
        }

        let startY = tIns;
        if (anchor === 'ctr') startY = tIns + Math.max(0, (maxTextH - attempt.totalH) / 2);
        else if (anchor === 'b') startY = tIns + Math.max(0, maxTextH - attempt.totalH);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, boxW, boxH);
        ctx.clip();

        let cursorY = startY;
        for (const para of attempt.laidOut) {
            for (const line of para.lines) {
                let x = lIns + para.marL;
                if (para.algn === 'ctr') x = lIns + para.marL + Math.max(0, (para.availW - line.width) / 2);
                else if (para.algn === 'r') x = lIns + para.marL + Math.max(0, para.availW - line.width);

                const baselineY = cursorY + line.height * 0.78;
                for (const seg of line.segments) {
                    ctx.font = `${seg.italic ? 'italic ' : ''}${seg.bold ? 'bold ' : ''}${seg.sizePx}px ${seg.fontFamily}`;
                    ctx.fillStyle = seg.color;
                    ctx.fillText(seg.text, x, baselineY);
                    if (seg.underline) {
                        ctx.fillRect(x, baselineY + seg.sizePx * 0.12, seg.w, Math.max(1, seg.sizePx * 0.06));
                    }
                    if (seg.strike) {
                        ctx.fillRect(x, baselineY - seg.sizePx * 0.28, seg.w, Math.max(1, seg.sizePx * 0.06));
                    }
                    x += seg.w;
                }
                cursorY += line.height;
            }
            cursorY += para.extraGap;
        }
        ctx.restore();
    }

    // --- Table Renderer ---
    function renderTable(ctx, tbl, boxW, boxH, scale, theme, clrMap) {
        const tblGrid = childByLocal(tbl, 'tblGrid');
        const cols = tblGrid ? childrenByLocal(tblGrid, 'gridCol') : [];
        const rows = childrenByLocal(tbl, 'tr');
        if (!cols.length || !rows.length) return;

        const totalGridW = cols.reduce((s, c) => s + parseInt(getAttrAny(c, ['w']) || '1000000', 10), 0) || 1;
        const colWidths = cols.map(c => (parseInt(getAttrAny(c, ['w']) || '1000000', 10) / totalGridW) * boxW);
        const totalRowH = rows.reduce((s, r) => s + parseInt(getAttrAny(r, ['h']) || '370840', 10), 0) || 1;
        const rowHeights = rows.map(r => (parseInt(getAttrAny(r, ['h']) || '370840', 10) / totalRowH) * boxH);

        const tblPr = childByLocal(tbl, 'tblPr');
        const firstRow = tblPr && getAttrAny(tblPr, ['firstRow']) === '1';
        const bandRow = tblPr && getAttrAny(tblPr, ['bandRow']) === '1';

        const occupied = Array.from({ length: rows.length }, () => Array(cols.length).fill(false));
        let y = 0;

        for (let rIdx = 0; rIdx < rows.length; rIdx++) {
            const tr = rows[rIdx];
            const tcs = childrenByLocal(tr, 'tc');
            let x = 0;

            for (let cIdx = 0; cIdx < cols.length; cIdx++) {
                const tc = tcs[cIdx];
                const cw = colWidths[cIdx];
                const rh = rowHeights[rIdx];

                if (!tc || occupied[rIdx][cIdx] || getAttrAny(tc, ['hMerge']) === '1' || getAttrAny(tc, ['vMerge']) === '1') {
                    x += cw;
                    continue;
                }

                const gridSpan = Math.max(1, parseInt(getAttrAny(tc, ['gridSpan']) || '1', 10));
                const rowSpan = Math.max(1, parseInt(getAttrAny(tc, ['rowSpan']) || '1', 10));

                let spanW = 0;
                for (let k = 0; k < gridSpan && cIdx + k < cols.length; k++) spanW += colWidths[cIdx + k];
                let spanH = 0;
                for (let k = 0; k < rowSpan && rIdx + k < rows.length; k++) spanH += rowHeights[rIdx + k];

                for (let rr = 0; rr < rowSpan && rIdx + rr < rows.length; rr++) {
                    for (let cc = 0; cc < gridSpan && cIdx + cc < cols.length; cc++) {
                        occupied[rIdx + rr][cIdx + cc] = true;
                    }
                }

                const tcPr = childByLocal(tc, 'tcPr');
                const explicitFill = tcPr ? parseFill(tcPr, theme, clrMap, null, null) : null;
                let bgColor = null;
                let isDarkCell = false;

                if (explicitFill && explicitFill.type === 'solid') {
                    bgColor = rgbaString(explicitFill.color);
                    const lum = (0.299 * explicitFill.color.r + 0.587 * explicitFill.color.g + 0.114 * explicitFill.color.b) / 255;
                    isDarkCell = lum < 0.45;
                } else if (firstRow && rIdx === 0) {
                    bgColor = '#' + (theme?.colors?.accent1 || '2563EB');
                    isDarkCell = true;
                } else if (bandRow && rIdx % 2 === 1) {
                    bgColor = 'rgba(148, 163, 184, 0.14)';
                } else {
                    bgColor = 'rgba(255, 255, 255, 0.85)';
                }

                ctx.save();
                ctx.translate(x, y);
                ctx.fillStyle = bgColor;
                ctx.fillRect(0, 0, spanW, spanH);
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
                ctx.lineWidth = Math.max(0.75, 1 * scale);
                ctx.strokeRect(0, 0, spanW, spanH);

                const txBody = childByLocal(tc, 'txBody');
                if (txBody) {
                    renderTextBody(ctx, txBody, spanW, spanH, scale, theme, clrMap, 'other', null, null, 1, isDarkCell);
                }
                ctx.restore();
                x += cw;
            }
            y += rowHeights[rIdx];
        }
    }

    // --- Chart Parser & Canvas2D Renderer ---
    async function renderChartGraphic(ctx, chartPath, boxW, boxH, scale, theme, zip) {
        ctx.save();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.9)';
        ctx.lineWidth = Math.max(1, scale);
        ctx.fillRect(0, 0, boxW, boxH);
        ctx.strokeRect(0, 0, boxW, boxH);

        const chartFile = chartPath ? zip.file(chartPath) : null;
        if (!chartFile) {
            ctx.fillStyle = '#475569';
            ctx.font = `bold ${14 * scale}px Inter, Arial, sans-serif`;
            ctx.fillText('Embedded Chart', 16 * scale, boxH / 2);
            ctx.restore();
            return;
        }

        const doc = parseXml(await chartFile.async('string'));
        if (!doc) { ctx.restore(); return; }

        const titleEl = descendantsByLocal(doc.documentElement, 'title')[0];
        const titleText = titleEl
            ? descendantsByLocal(titleEl, 't').map(t => t.textContent).join(' ').trim()
            : '';

        const barChart = descendantsByLocal(doc.documentElement, 'barChart')[0];
        const lineChart = descendantsByLocal(doc.documentElement, 'lineChart')[0];
        const pieChart = descendantsByLocal(doc.documentElement, 'pieChart')[0] || descendantsByLocal(doc.documentElement, 'doughnutChart')[0];
        const areaChart = descendantsByLocal(doc.documentElement, 'areaChart')[0];
        const chartNode = barChart || lineChart || pieChart || areaChart;

        const seriesList = [];
        let categories = [];
        if (chartNode) {
            for (const ser of childrenByLocal(chartNode, 'ser')) {
                const txEl = childByLocal(ser, 'tx');
                const serName = txEl ? (descendantsByLocal(txEl, 'v')[0]?.textContent || 'Series') : `Series ${seriesList.length + 1}`;
                const catEl = childByLocal(ser, 'cat');
                if (catEl && categories.length === 0) {
                    categories = descendantsByLocal(catEl, 'v').map(v => v.textContent || '');
                }
                const valEl = childByLocal(ser, 'val');
                const values = valEl ? descendantsByLocal(valEl, 'v').map(v => parseFloat(v.textContent || '0') || 0) : [];
                seriesList.push({ name: serName, values });
            }
        }

        const palette = [
            '#' + (theme?.colors?.accent1 || '2563EB'),
            '#' + (theme?.colors?.accent2 || '0EA5E9'),
            '#' + (theme?.colors?.accent3 || '10B981'),
            '#' + (theme?.colors?.accent4 || 'F59E0B'),
            '#' + (theme?.colors?.accent5 || '8B5CF6'),
            '#' + (theme?.colors?.accent6 || 'EF4444')
        ];

        const pad = 18 * scale;
        const headerH = titleText ? 26 * scale : 8 * scale;
        if (titleText) {
            ctx.fillStyle = '#0f172a';
            ctx.font = `bold ${14 * scale}px Inter, Arial, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(titleText, boxW / 2, pad + 10 * scale, boxW - pad * 2);
            ctx.textAlign = 'left';
        }

        if (!seriesList.length || !seriesList[0].values.length) {
            ctx.fillStyle = '#64748b';
            ctx.font = `${12 * scale}px Inter, Arial, sans-serif`;
            ctx.fillText('Chart visualization', pad, boxH / 2);
            ctx.restore();
            return;
        }

        const plotX = pad + 26 * scale;
        const plotY = pad + headerH;
        const plotW = Math.max(20, boxW - plotX - pad);
        const plotH = Math.max(20, boxH - plotY - pad - 24 * scale);

        if (pieChart) {
            const vals = seriesList[0].values.map(v => Math.max(0, v));
            const total = vals.reduce((a, b) => a + b, 0) || 1;
            const cx = boxW / 2, cy = plotY + plotH / 2;
            const rad = Math.min(plotW, plotH) * 0.42;
            let startAng = -Math.PI / 2;
            vals.forEach((v, i) => {
                const slice = (v / total) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.arc(cx, cy, rad, startAng, startAng + slice);
                ctx.closePath();
                ctx.fillStyle = palette[i % palette.length];
                ctx.fill();
                startAng += slice;
            });
        } else {
            const allVals = seriesList.flatMap(s => s.values);
            const maxV = Math.max(1, ...allVals);
            const count = Math.max(1, ...seriesList.map(s => s.values.length), categories.length);

            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = Math.max(0.75, scale);
            ctx.beginPath();
            ctx.moveTo(plotX, plotY);
            ctx.lineTo(plotX, plotY + plotH);
            ctx.lineTo(plotX + plotW, plotY + plotH);
            ctx.stroke();

            if (lineChart || areaChart) {
                seriesList.forEach((ser, sIdx) => {
                    ctx.strokeStyle = palette[sIdx % palette.length];
                    ctx.lineWidth = Math.max(2, 2.5 * scale);
                    ctx.beginPath();
                    ser.values.forEach((v, i) => {
                        const px = plotX + ((i + 0.5) / count) * plotW;
                        const py = plotY + plotH - (v / maxV) * plotH;
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    });
                    ctx.stroke();
                });
            } else {
                const groupW = plotW / count;
                const barW = Math.max(2, (groupW * 0.72) / seriesList.length);
                seriesList.forEach((ser, sIdx) => {
                    ctx.fillStyle = palette[sIdx % palette.length];
                    ser.values.forEach((v, i) => {
                        const bh = Math.max(1, (v / maxV) * plotH);
                        const bx = plotX + i * groupW + groupW * 0.14 + sIdx * barW;
                        const by = plotY + plotH - bh;
                        ctx.fillRect(bx, by, barW * 0.9, bh);
                    });
                });
            }

            ctx.fillStyle = '#475569';
            ctx.font = `${9 * scale}px Inter, Arial, sans-serif`;
            ctx.textAlign = 'center';
            for (let i = 0; i < count; i++) {
                const lbl = (categories[i] || String(i + 1)).slice(0, 12);
                const lx = plotX + ((i + 0.5) / count) * plotW;
                ctx.fillText(lbl, lx, plotY + plotH + 13 * scale, plotW / count);
            }
        }
        ctx.restore();
    }

    // --- Recursive Shape Tree Renderer ---
    async function renderShapeTree(ctx, spTree, ctxOpts) {
        if (!spTree || !spTree.children) return;
        const {
            scale, slideW, slideH, theme, clrMap, rels, zip, imageCache,
            layoutPhs, masterPhs, masterStyles, slideNumber, isMasterOrLayout, isDarkBg
        } = ctxOpts;

        const pxPerEmu = scale / EMU_PER_PX_BASE();

        for (let i = 0; i < spTree.children.length; i++) {
            const node = spTree.children[i];
            const ln = localName(node);

            if (ln === 'sp') {
                const nvSpPr = childByLocal(node, 'nvSpPr');
                const nvPr = nvSpPr ? childByLocal(nvSpPr, 'nvPr') : null;
                const ph = nvPr ? childByLocal(nvPr, 'ph') : null;

                // Skip placeholder ghost boxes when painting underlying layout/master
                if (isMasterOrLayout && ph) continue;

                const phType = ph ? (getAttrAny(ph, ['type']) || 'body') : null;
                const phIdx = ph ? getAttrAny(ph, ['idx']) : null;
                const lPh = ph ? ((phIdx !== null && layoutPhs?.['idx:' + phIdx]) || (phType && layoutPhs?.['type:' + phType])) : null;
                const mPh = ph ? ((phIdx !== null && masterPhs?.['idx:' + phIdx]) || (phType && masterPhs?.['type:' + phType])) : null;

                const spPr = childByLocal(node, 'spPr');
                let xfrm = spPr ? parseXfrm(childByLocal(spPr, 'xfrm')) : null;
                if (!xfrm && lPh?.xfrm) xfrm = lPh.xfrm;
                if (!xfrm && mPh?.xfrm) xfrm = mPh.xfrm;
                if (!xfrm || xfrm.w <= 0 || xfrm.h <= 0) continue;

                const x = xfrm.x * pxPerEmu;
                const y = xfrm.y * pxPerEmu;
                const w = xfrm.w * pxPerEmu;
                const h = xfrm.h * pxPerEmu;

                const prstGeom = spPr ? childByLocal(spPr, 'prstGeom') : null;
                const geom = prstGeom ? (getAttrAny(prstGeom, ['prst']) || 'rect') : 'rect';
                const avLst = prstGeom ? childByLocal(prstGeom, 'avLst') : null;
                const firstGd = avLst ? childByLocal(avLst, 'gd') : null;
                let adj = null;
                if (firstGd) {
                    const fmla = getAttrAny(firstGd, ['fmla']) || '';
                    const m = fmla.match(/val\s+(\d+)/);
                    if (m) adj = parseInt(m[1], 10) / 100000;
                }

                let fill = parseFill(spPr, theme, clrMap, rels, zip);
                if (!fill && lPh?.spPr) fill = parseFill(lPh.spPr, theme, clrMap, rels, zip);
                if (!fill) {
                    const styleEl = childByLocal(node, 'style');
                    const fillRef = styleEl ? childByLocal(styleEl, 'fillRef') : null;
                    if (fillRef && getAttrAny(fillRef, ['idx']) !== '0') {
                        const c = parseColorNode(fillRef, theme, clrMap);
                        if (c) fill = { type: 'solid', color: c };
                    }
                }

                let line = parseLine(spPr, theme, clrMap);
                if (!line) {
                    const styleEl = childByLocal(node, 'style');
                    const lnRef = styleEl ? childByLocal(styleEl, 'lnRef') : null;
                    if (lnRef && getAttrAny(lnRef, ['idx']) !== '0') {
                        const c = parseColorNode(lnRef, theme, clrMap);
                        if (c) line = { widthEmu: 12700, color: c, dash: 'solid' };
                    }
                }

                ctx.save();
                ctx.translate(x + w / 2, y + h / 2);
                if (xfrm.rot) ctx.rotate((xfrm.rot * Math.PI) / 180);
                if (xfrm.flipH || xfrm.flipV) ctx.scale(xfrm.flipH ? -1 : 1, xfrm.flipV ? -1 : 1);
                ctx.translate(-w / 2, -h / 2);

                const isOpen = geom === 'line' || geom === 'straightConnector1';
                tracePresetShape(ctx, geom, w, h, adj);

                let shapeIsDark = isDarkBg;
                if (fill && fill.type !== 'none') {
                    await applyCanvasFill(ctx, fill, w, h, zip, imageCache);
                    if (fill.type === 'solid') {
                        const lum = (0.299 * fill.color.r + 0.587 * fill.color.g + 0.114 * fill.color.b) / 255;
                        shapeIsDark = fill.color.alpha > 0.35 ? lum < 0.45 : isDarkBg;
                    }
                }
                if (line) {
                    strokeCanvasLine(ctx, line, scale, w, h, isOpen);
                }

                const txBody = childByLocal(node, 'txBody');
                if (txBody) {
                    if (xfrm.flipH || xfrm.flipV) {
                        // Unflip text so labels stay legible
                        ctx.translate(w / 2, h / 2);
                        ctx.scale(xfrm.flipH ? -1 : 1, xfrm.flipV ? -1 : 1);
                        ctx.translate(-w / 2, -h / 2);
                    }
                    renderTextBody(ctx, txBody, w, h, scale, theme, clrMap, phType, lPh?.lstStyle || mPh?.lstStyle, masterStyles, slideNumber, shapeIsDark);
                }
                ctx.restore();
            } else if (ln === 'cxnSp') {
                const spPr = childByLocal(node, 'spPr');
                const xfrm = spPr ? parseXfrm(childByLocal(spPr, 'xfrm')) : null;
                if (!xfrm) continue;
                const line = parseLine(spPr, theme, clrMap) || { widthEmu: 19050, color: { r: 71, g: 85, b: 105, alpha: 1 }, dash: 'solid' };
                const x = xfrm.x * pxPerEmu, y = xfrm.y * pxPerEmu;
                const w = xfrm.w * pxPerEmu, h = xfrm.h * pxPerEmu;
                ctx.save();
                ctx.translate(x + w / 2, y + h / 2);
                if (xfrm.rot) ctx.rotate((xfrm.rot * Math.PI) / 180);
                if (xfrm.flipH || xfrm.flipV) ctx.scale(xfrm.flipH ? -1 : 1, xfrm.flipV ? -1 : 1);
                ctx.translate(-w / 2, -h / 2);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(w, h);
                strokeCanvasLine(ctx, line, scale, w, h, true);
                ctx.restore();
            } else if (ln === 'pic') {
                const spPr = childByLocal(node, 'spPr');
                const xfrm = spPr ? parseXfrm(childByLocal(spPr, 'xfrm')) : null;
                if (!xfrm || xfrm.w <= 0 || xfrm.h <= 0) continue;

                const blipFill = childByLocal(node, 'blipFill');
                const blip = blipFill ? childByLocal(blipFill, 'blip') : null;
                const embedId = blip ? getAttrAny(blip, ['embed', 'r:embed']) : null;
                const targetPath = embedId && rels?.[embedId] ? rels[embedId].target : null;
                const img = await loadImageFromZip(zip, targetPath, imageCache);
                if (!img) continue;

                const srcRect = blipFill ? childByLocal(blipFill, 'srcRect') : null;
                const crop = srcRect ? {
                    l: parseInt(getAttrAny(srcRect, ['l']) || '0', 10) / 100000,
                    t: parseInt(getAttrAny(srcRect, ['t']) || '0', 10) / 100000,
                    r: parseInt(getAttrAny(srcRect, ['r']) || '0', 10) / 100000,
                    b: parseInt(getAttrAny(srcRect, ['b']) || '0', 10) / 100000
                } : null;

                let alpha = 1;
                const alphaFix = blip ? childByLocal(blip, 'alphaModFix') : null;
                if (alphaFix) alpha = Math.max(0, Math.min(1, parseInt(getAttrAny(alphaFix, ['amt']) || '100000', 10) / 100000));

                const x = xfrm.x * pxPerEmu, y = xfrm.y * pxPerEmu;
                const w = xfrm.w * pxPerEmu, h = xfrm.h * pxPerEmu;
                const prstGeom = spPr ? childByLocal(spPr, 'prstGeom') : null;
                const geom = prstGeom ? (getAttrAny(prstGeom, ['prst']) || 'rect') : 'rect';
                const line = parseLine(spPr, theme, clrMap);

                ctx.save();
                ctx.translate(x + w / 2, y + h / 2);
                if (xfrm.rot) ctx.rotate((xfrm.rot * Math.PI) / 180);
                if (xfrm.flipH || xfrm.flipV) ctx.scale(xfrm.flipH ? -1 : 1, xfrm.flipV ? -1 : 1);
                ctx.translate(-w / 2, -h / 2);

                ctx.save();
                tracePresetShape(ctx, geom, w, h, null);
                ctx.clip();
                ctx.globalAlpha *= alpha;
                drawCroppedImage(ctx, img, 0, 0, w, h, crop);
                ctx.restore();

                if (line) {
                    tracePresetShape(ctx, geom, w, h, null);
                    strokeCanvasLine(ctx, line, scale, w, h, false);
                }
                ctx.restore();
            } else if (ln === 'graphicFrame') {
                const xfrmEl = childByLocal(node, 'xfrm');
                const xfrm = parseXfrm(xfrmEl);
                if (!xfrm || xfrm.w <= 0 || xfrm.h <= 0) continue;

                const x = xfrm.x * pxPerEmu, y = xfrm.y * pxPerEmu;
                const w = xfrm.w * pxPerEmu, h = xfrm.h * pxPerEmu;

                const tbl = descendantsByLocal(node, 'tbl')[0];
                const chartRef = descendantsByLocal(node, 'chart')[0];

                ctx.save();
                ctx.translate(x, y);
                if (tbl) {
                    renderTable(ctx, tbl, w, h, scale, theme, clrMap);
                } else if (chartRef) {
                    const rId = getAttrAny(chartRef, ['r:id', 'id']);
                    const chartPath = rId && rels?.[rId] ? rels[rId].target : null;
                    await renderChartGraphic(ctx, chartPath, w, h, scale, theme, zip);
                }
                ctx.restore();
            } else if (ln === 'grpSp') {
                const grpSpPr = childByLocal(node, 'grpSpPr');
                const xfrmEl = grpSpPr ? childByLocal(grpSpPr, 'xfrm') : null;
                const xfrm = parseXfrm(xfrmEl);
                const chOff = xfrmEl ? childByLocal(xfrmEl, 'chOff') : null;
                const chExt = xfrmEl ? childByLocal(xfrmEl, 'chExt') : null;

                if (xfrm && xfrm.w > 0 && xfrm.h > 0) {
                    const chX = chOff ? parseInt(getAttrAny(chOff, ['x']) || '0', 10) : 0;
                    const chY = chOff ? parseInt(getAttrAny(chOff, ['y']) || '0', 10) : 0;
                    const chW = chExt ? parseInt(getAttrAny(chExt, ['cx']) || String(xfrm.w), 10) : xfrm.w;
                    const chH = chExt ? parseInt(getAttrAny(chExt, ['cy']) || String(xfrm.h), 10) : xfrm.h;

                    const gx = xfrm.x * pxPerEmu, gy = xfrm.y * pxPerEmu;
                    const gw = xfrm.w * pxPerEmu, gh = xfrm.h * pxPerEmu;

                    ctx.save();
                    ctx.translate(gx + gw / 2, gy + gh / 2);
                    if (xfrm.rot) ctx.rotate((xfrm.rot * Math.PI) / 180);
                    if (xfrm.flipH || xfrm.flipV) ctx.scale(xfrm.flipH ? -1 : 1, xfrm.flipV ? -1 : 1);
                    ctx.translate(-gw / 2, -gh / 2);
                    ctx.scale(gw / ((chW || 1) * pxPerEmu), gh / ((chH || 1) * pxPerEmu));
                    ctx.translate(-chX * pxPerEmu, -chY * pxPerEmu);

                    await renderShapeTree(ctx, node, ctxOpts);
                    ctx.restore();
                } else {
                    await renderShapeTree(ctx, node, ctxOpts);
                }
            } else if (ln === 'AlternateContent') {
                const choice = childByLocal(node, 'Choice');
                const fallback = childByLocal(node, 'Fallback');
                if (fallback) await renderShapeTree(ctx, fallback, ctxOpts);
                else if (choice) await renderShapeTree(ctx, choice, ctxOpts);
            }
        }
    }

    // --- Load PPTX Presentation ---
    async function loadPptxPresentation(arrayBuffer, fileName) {
        const JSZip = await ensureJSZip();
        let zip;
        try {
            zip = await JSZip.loadAsync(arrayBuffer);
        } catch (err) {
            throw new Error(`"${fileName}" could not be unpacked as a valid .pptx archive.`);
        }

        const presEntry = zip.file('ppt/presentation.xml');
        if (!presEntry) {
            throw new Error(`"${fileName}" is missing ppt/presentation.xml and does not appear to be a PowerPoint .pptx file.`);
        }

        const presDoc = parseXml(await presEntry.async('string'));
        if (!presDoc) throw new Error(`Failed to parse presentation XML inside "${fileName}".`);

        const presRels = await readRels(zip, 'ppt/presentation.xml');
        const sldSz = descendantsByLocal(presDoc.documentElement, 'sldSz')[0];
        const slideWEmu = sldSz ? (parseInt(getAttrAny(sldSz, ['cx']) || String(DEFAULT_SLIDE_W), 10) || DEFAULT_SLIDE_W) : DEFAULT_SLIDE_W;
        const slideHEmu = sldSz ? (parseInt(getAttrAny(sldSz, ['cy']) || String(DEFAULT_SLIDE_H), 10) || DEFAULT_SLIDE_H) : DEFAULT_SLIDE_H;

        const baseWidthPx = slideWEmu / EMU_PER_PX_BASE();
        const baseHeightPx = slideHEmu / EMU_PER_PX_BASE();

        const defaultThemePath = Object.values(presRels).find(r => r.type.includes('/theme'))?.target || 'ppt/theme/theme1.xml';
        const defaultTheme = await parseTheme(zip, defaultThemePath);

        const sldIdLst = descendantsByLocal(presDoc.documentElement, 'sldIdLst')[0];
        const sldIdNodes = sldIdLst ? childrenByLocal(sldIdLst, 'sldId') : [];
        if (!sldIdNodes.length) throw new Error(`No slides found inside "${fileName}".`);

        const imageCache = new Map();
        const layoutCache = new Map();
        const masterCache = new Map();
        const themeCache = new Map();
        themeCache.set(defaultThemePath, defaultTheme);

        async function getThemeCached(path) {
            if (!path) return defaultTheme;
            if (!themeCache.has(path)) themeCache.set(path, await parseTheme(zip, path));
            return themeCache.get(path);
        }

        async function getMasterCached(masterPath) {
            if (!masterPath || !zip.file(masterPath)) return null;
            if (masterCache.has(masterPath)) return masterCache.get(masterPath);
            const doc = parseXml(await zip.file(masterPath).async('string'));
            const rels = await readRels(zip, masterPath);
            const themeRel = Object.values(rels).find(r => r.type.includes('/theme'));
            const theme = await getThemeCached(themeRel?.target);
            const cSld = doc ? childByLocal(doc.documentElement, 'cSld') : null;
            const spTree = cSld ? childByLocal(cSld, 'spTree') : null;
            const clrMap = parseClrMap(doc ? childByLocal(doc.documentElement, 'clrMap') : null);
            const bg = await parseBackground(cSld, theme, clrMap, rels, zip);
            const txStylesEl = doc ? childByLocal(doc.documentElement, 'txStyles') : null;
            const txStyles = txStylesEl ? {
                titleStyle: childByLocal(txStylesEl, 'titleStyle'),
                bodyStyle: childByLocal(txStylesEl, 'bodyStyle'),
                otherStyle: childByLocal(txStylesEl, 'otherStyle')
            } : null;
            const obj = { path: masterPath, doc, rels, theme, clrMap, bg, spTree, phs: extractPlaceholders(spTree), txStyles };
            masterCache.set(masterPath, obj);
            return obj;
        }

        async function getLayoutCached(layoutPath) {
            if (!layoutPath || !zip.file(layoutPath)) return null;
            if (layoutCache.has(layoutPath)) return layoutCache.get(layoutPath);
            const doc = parseXml(await zip.file(layoutPath).async('string'));
            const rels = await readRels(zip, layoutPath);
            const masterRel = Object.values(rels).find(r => r.type.includes('/slideMaster'));
            const master = await getMasterCached(masterRel?.target);
            const theme = master?.theme || defaultTheme;
            const clrMapOvr = doc ? childByLocal(doc.documentElement, 'clrMapOvr') : null;
            const overrideMap = clrMapOvr ? parseClrMap(childByLocal(clrMapOvr, 'overrideClrMapping')) : null;
            const clrMap = overrideMap || master?.clrMap || null;
            const cSld = doc ? childByLocal(doc.documentElement, 'cSld') : null;
            const spTree = cSld ? childByLocal(cSld, 'spTree') : null;
            const bg = await parseBackground(cSld, theme, clrMap, rels, zip);
            const showMasterSp = doc ? getAttrAny(doc.documentElement, ['showMasterSp']) !== '0' : true;
            const obj = { path: layoutPath, doc, rels, master, theme, clrMap, bg, spTree, phs: extractPlaceholders(spTree), showMasterSp };
            layoutCache.set(layoutPath, obj);
            return obj;
        }

        const slides = [];
        for (let idx = 0; idx < sldIdNodes.length; idx++) {
            const sldNode = sldIdNodes[idx];
            const rId = getAttrAny(sldNode, ['r:id']);
            const slideId = getAttrAny(sldNode, ['id']) || String(256 + idx);
            const rel = presRels[rId];
            if (!rel || !zip.file(rel.target)) continue;

            const slidePath = rel.target;
            const slideDoc = parseXml(await zip.file(slidePath).async('string'));
            if (!slideDoc) continue;

            const hidden = getAttrAny(slideDoc.documentElement, ['show']) === '0';
            const slideRels = await readRels(zip, slidePath);
            const layoutRel = Object.values(slideRels).find(r => r.type.includes('/slideLayout'));
            const layout = await getLayoutCached(layoutRel?.target);
            const master = layout?.master;
            const theme = layout?.theme || defaultTheme;

            const clrMapOvr = childByLocal(slideDoc.documentElement, 'clrMapOvr');
            const overrideMap = clrMapOvr ? parseClrMap(childByLocal(clrMapOvr, 'overrideClrMapping')) : null;
            const clrMap = overrideMap || layout?.clrMap || master?.clrMap || null;

            const cSld = childByLocal(slideDoc.documentElement, 'cSld');
            const spTree = cSld ? childByLocal(cSld, 'spTree') : null;
            const slideBg = await parseBackground(cSld, theme, clrMap, slideRels, zip);

            // Speaker Notes
            let notes = '';
            const notesRel = Object.values(slideRels).find(r => r.type.includes('/notesSlide'));
            if (notesRel && zip.file(notesRel.target)) {
                const notesDoc = parseXml(await zip.file(notesRel.target).async('string'));
                if (notesDoc) {
                    const bodyNotes = [];
                    for (const sp of descendantsByLocal(notesDoc.documentElement, 'sp')) {
                        const ph = descendantsByLocal(sp, 'ph')[0];
                        if (ph && getAttrAny(ph, ['type']) === 'sldNum') continue;
                        const txt = descendantsByLocal(sp, 't').map(t => t.textContent).join(' ').trim();
                        if (txt) bodyNotes.push(txt);
                    }
                    notes = bodyNotes.join('\n');
                }
            }

            const textLines = extractTextSummary(spTree);

            slides.push({
                index: idx,
                slideNumber: idx + 1,
                slideId,
                rId,
                slidePath,
                hidden,
                notes,
                textLines,
                title: textLines[0] || `Slide ${idx + 1}`,
                doc: slideDoc,
                rels: slideRels,
                spTree,
                slideBg,
                layout,
                master,
                theme,
                clrMap
            });
        }

        return {
            format: 'pptx',
            fileName,
            arrayBuffer,
            zip,
            baseWidthPx,
            baseHeightPx,
            slideWEmu,
            slideHEmu,
            slideCount: slides.length,
            slides,
            renderSlideToCanvas: async (slideIdx, targetWidthPx) => {
                const slide = slides[slideIdx];
                if (!slide) throw new Error('Slide index out of range');
                const scale = targetWidthPx / baseWidthPx;
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(targetWidthPx));
                canvas.height = Math.max(1, Math.round(baseHeightPx * scale));
                const ctx = canvas.getContext('2d');

                // Default white background
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                const bg = slide.slideBg || slide.layout?.bg || slide.master?.bg;
                let isDarkBg = false;
                if (bg && bg.type !== 'none') {
                    ctx.beginPath();
                    ctx.rect(0, 0, canvas.width, canvas.height);
                    const bgRels = slide.slideBg ? slide.rels : (slide.layout?.bg ? slide.layout.rels : slide.master?.rels);
                    await applyCanvasFill(ctx, bg, canvas.width, canvas.height, zip, imageCache);
                    if (bg.type === 'solid') {
                        const lum = (0.299 * bg.color.r + 0.587 * bg.color.g + 0.114 * bg.color.b) / 255;
                        isDarkBg = bg.color.alpha > 0.35 && lum < 0.45;
                    }
                    void bgRels;
                }

                const showMasterOnSlide = getAttrAny(slide.doc.documentElement, ['showMasterSp']) !== '0';
                if (showMasterOnSlide) {
                    if (slide.master?.spTree && (slide.layout?.showMasterSp !== false)) {
                        await renderShapeTree(ctx, slide.master.spTree, {
                            scale, slideW: canvas.width, slideH: canvas.height,
                            theme: slide.theme, clrMap: slide.clrMap, rels: slide.master.rels,
                            zip, imageCache, layoutPhs: null, masterPhs: slide.master.phs,
                            masterStyles: slide.master.txStyles, slideNumber: slide.slideNumber,
                            isMasterOrLayout: true, isDarkBg
                        });
                    }
                    if (slide.layout?.spTree) {
                        await renderShapeTree(ctx, slide.layout.spTree, {
                            scale, slideW: canvas.width, slideH: canvas.height,
                            theme: slide.theme, clrMap: slide.clrMap, rels: slide.layout.rels,
                            zip, imageCache, layoutPhs: slide.layout.phs, masterPhs: slide.master?.phs,
                            masterStyles: slide.master?.txStyles, slideNumber: slide.slideNumber,
                            isMasterOrLayout: true, isDarkBg
                        });
                    }
                }

                await renderShapeTree(ctx, slide.spTree, {
                    scale, slideW: canvas.width, slideH: canvas.height,
                    theme: slide.theme, clrMap: slide.clrMap, rels: slide.rels,
                    zip, imageCache, layoutPhs: slide.layout?.phs, masterPhs: slide.master?.phs,
                    masterStyles: slide.master?.txStyles, slideNumber: slide.slideNumber,
                    isMasterOrLayout: false, isDarkBg
                });

                return canvas;
            }
        };
    }

    // --- Minimal Pure-JS OLE2 / CFB Fallback Reader (if CFB CDN unavailable) ---
    function readOle2Fallback(uint8) {
        const dv = new DataView(uint8.buffer, uint8.byteOffset, uint8.byteLength);
        const sectorShift = dv.getUint16(30, true);
        const sectorSize = 1 << sectorShift;
        const miniSectorSize = 1 << dv.getUint16(32, true);
        const dirStartSector = dv.getUint32(48, true);
        const miniCutoff = dv.getUint32(56, true);
        const miniFatStart = dv.getUint32(60, true);
        const difatStart = dv.getUint32(68, true);
        const numDifat = dv.getUint32(72, true);

        const sectorOffset = (sec) => (sec + 1) * sectorSize;
        const fatSectors = [];
        for (let i = 0; i < 109; i++) {
            const s = dv.getUint32(76 + i * 4, true);
            if (s < 0xFFFFFFFC) fatSectors.push(s);
        }
        let curDifat = difatStart;
        for (let d = 0; d < numDifat && curDifat < 0xFFFFFFFC; d++) {
            const base = sectorOffset(curDifat);
            const entriesPerSec = (sectorSize / 4) - 1;
            for (let i = 0; i < entriesPerSec; i++) {
                const s = dv.getUint32(base + i * 4, true);
                if (s < 0xFFFFFFFC) fatSectors.push(s);
            }
            curDifat = dv.getUint32(base + entriesPerSec * 4, true);
        }

        const fat = [];
        for (const s of fatSectors) {
            const base = sectorOffset(s);
            for (let i = 0; i < sectorSize / 4; i++) {
                if (base + i * 4 + 4 <= uint8.length) fat.push(dv.getUint32(base + i * 4, true));
            }
        }

        function readChain(startSec, maxLen) {
            const chunks = [];
            let sec = startSec;
            let total = 0;
            const seen = new Set();
            while (sec !== undefined && sec < 0xFFFFFFFC && !seen.has(sec) && total < (maxLen || 128 * 1024 * 1024)) {
                seen.add(sec);
                const start = sectorOffset(sec);
                if (start >= uint8.length) break;
                const end = Math.min(uint8.length, start + sectorSize);
                chunks.push(uint8.subarray(start, end));
                total += (end - start);
                sec = fat[sec];
            }
            const out = new Uint8Array(maxLen ? Math.min(total, maxLen) : total);
            let pos = 0;
            for (const c of chunks) {
                const take = Math.min(c.length, out.length - pos);
                out.set(c.subarray(0, take), pos);
                pos += take;
                if (pos >= out.length) break;
            }
            return out;
        }

        const dirBytes = readChain(dirStartSector);
        const dirDv = new DataView(dirBytes.buffer, dirBytes.byteOffset, dirBytes.byteLength);
        const entries = [];
        for (let off = 0; off + 128 <= dirBytes.length; off += 128) {
            const nameLen = dirDv.getUint16(off + 64, true);
            const objType = dirBytes[off + 66];
            if (objType === 0 || nameLen < 2) continue;
            const nameBytes = dirBytes.subarray(off, off + Math.min(64, nameLen - 2));
            const name = new TextDecoder('utf-16le').decode(nameBytes);
            const startSector = dirDv.getUint32(off + 116, true);
            const streamSize = dirDv.getUint32(off + 120, true);
            entries.push({ name, objType, startSector, streamSize });
        }

        const rootEntry = entries.find(e => e.objType === 5);
        const miniStream = rootEntry && rootEntry.startSector < 0xFFFFFFFC
            ? readChain(rootEntry.startSector, rootEntry.streamSize)
            : new Uint8Array(0);
        const miniFatBytes = miniFatStart < 0xFFFFFFFC ? readChain(miniFatStart) : new Uint8Array(0);
        const miniFatDv = new DataView(miniFatBytes.buffer, miniFatBytes.byteOffset, miniFatBytes.byteLength);
        const miniFat = [];
        for (let i = 0; i + 4 <= miniFatBytes.length; i += 4) miniFat.push(miniFatDv.getUint32(i, true));

        function readMiniChain(startSec, size) {
            const out = new Uint8Array(size);
            let pos = 0, sec = startSec;
            const seen = new Set();
            while (sec !== undefined && sec < 0xFFFFFFFC && !seen.has(sec) && pos < size) {
                seen.add(sec);
                const start = sec * miniSectorSize;
                if (start >= miniStream.length) break;
                const take = Math.min(miniSectorSize, size - pos, miniStream.length - start);
                out.set(miniStream.subarray(start, start + take), pos);
                pos += take;
                sec = miniFat[sec];
            }
            return out;
        }

        const streams = {};
        for (const e of entries) {
            if (e.objType !== 2 || e.streamSize === 0) continue;
            streams[e.name] = (e.streamSize < miniCutoff && miniStream.length > 0)
                ? readMiniChain(e.startSector, e.streamSize)
                : readChain(e.startSector, e.streamSize);
        }
        return streams;
    }

    function decodeLatin1(bytes) {
        let s = '';
        for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
        return s;
    }

    function extractPptEmbeddedImages(picStream) {
        const images = [];
        if (!picStream || picStream.length < 32) return images;
        const dv = new DataView(picStream.buffer, picStream.byteOffset, picStream.byteLength);
        let offset = 0;

        while (offset + 8 <= picStream.length) {
            const verInst = dv.getUint16(offset, true);
            const recVer = verInst & 0x0F;
            const recInst = verInst >> 4;
            const recType = dv.getUint16(offset + 2, true);
            const recLen = dv.getUint32(offset + 4, true);

            if (recLen > picStream.length - (offset + 8)) break;

            // OfficeArt Blips: JPEG (0xF01D, 0xF02A), PNG (0xF01E), BMP/DIB (0xF01F)
            if (recType === 0xF01D || recType === 0xF01E || recType === 0xF02A) {
                const hasSecondaryUid = (recInst === 0x46B || recInst === 0x6E1 || recInst === 0x6E3);
                const headerExtra = 16 + (hasSecondaryUid ? 16 : 0) + 1;
                const payloadStart = offset + 8 + headerExtra;
                const payloadEnd = offset + 8 + recLen;
                if (payloadStart < payloadEnd) {
                    const raw = picStream.subarray(payloadStart, payloadEnd);
                    const mime = recType === 0xF01E ? 'image/png' : 'image/jpeg';
                    images.push({ mime, bytes: raw });
                }
            }
            offset += 8 + (recVer === 0x0F ? 0 : recLen);
            if (recVer === 0x0F && recLen === 0) break;
        }
        return images;
    }

    // --- Load Legacy Binary .ppt (Office 97-2003 OLE2) ---
    async function loadLegacyPptPresentation(arrayBuffer, fileName) {
        const bytes = new Uint8Array(arrayBuffer);
        const CFB = await ensureCFB();
        let streams = {};

        if (CFB) {
            try {
                const cfb = CFB.read(bytes, { type: 'array' });
                for (let i = 0; i < cfb.FileIndex.length; i++) {
                    const entry = cfb.FileIndex[i];
                    if (entry && entry.type === 2 && entry.content) {
                        const fullP = (cfb.FullPaths?.[i] || entry.name || '').replace(/^\/?(Root Entry\/)?/i, '');
                        const u8 = entry.content instanceof Uint8Array ? entry.content : new Uint8Array(entry.content);
                        streams[fullP] = u8;
                        if (entry.name && !streams[entry.name]) streams[entry.name] = u8;
                    }
                }
            } catch (_) {
                streams = readOle2Fallback(bytes);
            }
        }
        if (!streams['PowerPoint Document'] || streams['PowerPoint Document'].length < 8) {
            streams = { ...streams, ...readOle2Fallback(bytes) };
        }

        if (streams['EncryptedSummary'] || streams['Encryption'] || streams['EncryptedPackage']) {
            throw new Error(`"${fileName}" is password-protected or encrypted. Remove protection before processing client-side.`);
        }

        const pptBytes = streams['PowerPoint Document'];
        if (!pptBytes || pptBytes.length < 8) {
            throw new Error(`"${fileName}" does not contain a valid PowerPoint Document stream.`);
        }

        const dv = new DataView(pptBytes.buffer, pptBytes.byteOffset, pptBytes.byteLength);
        const slidesData = [];
        let fallbackSlides = [];

        function walkRecords(start, end, onRecord) {
            let off = start;
            while (off + 8 <= end) {
                const verInst = dv.getUint16(off, true);
                const recVer = verInst & 0x0F;
                const recInst = verInst >> 4;
                const recType = dv.getUint16(off + 2, true);
                const recLen = dv.getUint32(off + 4, true);
                const payloadStart = off + 8;
                const payloadEnd = Math.min(end, payloadStart + recLen);

                const recurse = onRecord(recType, recVer, recInst, payloadStart, payloadEnd);
                if (recVer === 0x0F && recurse !== false) {
                    walkRecords(payloadStart, payloadEnd, onRecord);
                }
                off = payloadStart + recLen;
            }
        }

        let isEncrypted = false;
        let currentSlide = null;
        let currentTextType = 4;
        let inMainSlideList = false;

        walkRecords(0, pptBytes.length, (recType, recVer, recInst, pStart, pEnd) => {
            if (recType === 0x2F14) { // RT_CryptSession10Container
                isEncrypted = true;
                return false;
            }
            if (recType === 0x0FF0) { // RT_SlideListWithText
                if (recInst === 0) {
                    inMainSlideList = true;
                    walkRecords(pStart, pEnd, (cType, _cVer, _cInst, cs, ce) => {
                        if (cType === 0x03F3) { // RT_SlidePersistAtom
                            currentSlide = { title: '', texts: [], notes: '' };
                            slidesData.push(currentSlide);
                            currentTextType = 4;
                        } else if (cType === 0x0F9F && ce - cs >= 4) { // RT_TextHeaderAtom
                            currentTextType = dv.getUint32(cs, true);
                        } else if (cType === 0x0FA8 && currentSlide) { // RT_TextCharsAtom (UTF-16LE)
                            const txt = new TextDecoder('utf-16le').decode(pptBytes.subarray(cs, ce)).replace(/\r/g, '\n').trim();
                            if (txt) {
                                if ((currentTextType === 0 || currentTextType === 6) && !currentSlide.title) currentSlide.title = txt;
                                else currentSlide.texts.push(txt);
                            }
                        } else if (cType === 0x0FA0 && currentSlide) { // RT_TextBytesAtom (Latin-1)
                            const txt = decodeLatin1(pptBytes.subarray(cs, ce)).replace(/\r/g, '\n').trim();
                            if (txt) {
                                if ((currentTextType === 0 || currentTextType === 6) && !currentSlide.title) currentSlide.title = txt;
                                else currentSlide.texts.push(txt);
                            }
                        }
                    });
                    inMainSlideList = false;
                    return false;
                }
                return false;
            }
            if (recType === 0x03EE && !inMainSlideList) { // RT_Slide container fallback
                const sObj = { title: '', texts: [], notes: '' };
                let sType = 4;
                walkRecords(pStart, pEnd, (cType, _cVer, _cInst, cs, ce) => {
                    if (cType === 0x0F9F && ce - cs >= 4) sType = dv.getUint32(cs, true);
                    else if (cType === 0x0FA8) {
                        const txt = new TextDecoder('utf-16le').decode(pptBytes.subarray(cs, ce)).replace(/\r/g, '\n').trim();
                        if (txt) {
                            if ((sType === 0 || sType === 6) && !sObj.title) sObj.title = txt;
                            else sObj.texts.push(txt);
                        }
                    } else if (cType === 0x0FA0) {
                        const txt = decodeLatin1(pptBytes.subarray(cs, ce)).replace(/\r/g, '\n').trim();
                        if (txt) {
                            if ((sType === 0 || sType === 6) && !sObj.title) sObj.title = txt;
                            else sObj.texts.push(txt);
                        }
                    }
                });
                if (sObj.title || sObj.texts.length) fallbackSlides.push(sObj);
                return false;
            }
            return true;
        });

        if (isEncrypted) {
            throw new Error(`"${fileName}" uses legacy binary encryption and cannot be decrypted in browser.`);
        }

        const rawSlides = slidesData.length ? slidesData : fallbackSlides;
        const embeddedImages = extractPptEmbeddedImages(streams['Pictures']);

        // Decode embedded images for best-effort visual attachment on slides
        const decodedImgs = [];
        for (const im of embeddedImages.slice(0, 40)) {
            try {
                const blob = new Blob([im.bytes], { type: im.mime });
                const url = URL.createObjectURL(blob);
                const el = await new Promise((resolve) => {
                    const img = new Image();
                    img.onload = () => resolve(img);
                    img.onerror = () => resolve(null);
                    img.src = url;
                });
                URL.revokeObjectURL(url);
                if (el) decodedImgs.push(el);
            } catch (_) { }
        }

        if (!rawSlides.length && decodedImgs.length === 0) {
            throw new Error(`No readable slides or text could be extracted from "${fileName}". Try converting it to .pptx first.`);
        }

        const effectiveSlides = rawSlides.length
            ? rawSlides
            : decodedImgs.map((_, i) => ({ title: `Slide ${i + 1}`, texts: [], notes: '' }));

        const baseWidthPx = 1280;
        const baseHeightPx = 720;

        const slides = effectiveSlides.map((s, idx) => {
            const allLines = [];
            if (s.title) allLines.push(s.title);
            for (const t of s.texts) allLines.push(t);
            return {
                index: idx,
                slideNumber: idx + 1,
                hidden: false,
                notes: s.notes || '',
                textLines: allLines,
                title: s.title || `Slide ${idx + 1}`,
                bodyParagraphs: s.texts.flatMap(t => t.split('\n')).filter(Boolean),
                attachedImage: (!rawSlides.length || (idx < decodedImgs.length && rawSlides.length === decodedImgs.length))
                    ? decodedImgs[idx]
                    : (idx === 0 && decodedImgs.length === 1 ? decodedImgs[0] : null)
            };
        });

        return {
            format: 'ppt',
            fileName,
            arrayBuffer,
            baseWidthPx,
            baseHeightPx,
            slideWEmu: DEFAULT_SLIDE_W,
            slideHEmu: DEFAULT_SLIDE_H,
            slideCount: slides.length,
            slides,
            renderSlideToCanvas: async (slideIdx, targetWidthPx) => {
                const slide = slides[slideIdx];
                if (!slide) throw new Error('Slide index out of range');
                const scale = targetWidthPx / baseWidthPx;
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(targetWidthPx));
                canvas.height = Math.max(1, Math.round(baseHeightPx * scale));
                const ctx = canvas.getContext('2d');

                // Clean executive presentation styling for legacy .ppt reconstruction
                const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
                grad.addColorStop(0, '#ffffff');
                grad.addColorStop(1, '#f8fafc');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                // Top accent bar
                ctx.fillStyle = '#2563eb';
                ctx.fillRect(0, 0, canvas.width, 10 * scale);

                const padX = 72 * scale;
                let cursorY = 78 * scale;

                // Title
                ctx.fillStyle = '#0f172a';
                const titleFontSize = 36 * scale;
                ctx.font = `700 ${titleFontSize}px Inter, "Segoe UI", Arial, sans-serif`;
                const titleLines = wrapCanvasLines(ctx, slide.title, canvas.width - padX * 2);
                for (const line of titleLines.slice(0, 2)) {
                    ctx.fillText(line, padX, cursorY);
                    cursorY += titleFontSize * 1.28;
                }

                // Accent divider
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(padX, cursorY - 6 * scale, canvas.width - padX * 2, Math.max(1.5, 2 * scale));
                cursorY += 32 * scale;

                const hasImg = !!slide.attachedImage;
                const textAreaW = hasImg ? (canvas.width - padX * 2) * 0.56 : (canvas.width - padX * 2);

                // Body paragraphs
                const bodySize = 21 * scale;
                ctx.font = `400 ${bodySize}px Inter, "Segoe UI", Arial, sans-serif`;
                ctx.fillStyle = '#334155';
                for (const para of slide.bodyParagraphs) {
                    const wrapped = wrapCanvasLines(ctx, '•  ' + para, textAreaW);
                    for (const wl of wrapped) {
                        if (cursorY > canvas.height - 64 * scale) break;
                        ctx.fillText(wl, padX, cursorY);
                        cursorY += bodySize * 1.45;
                    }
                    cursorY += 8 * scale;
                    if (cursorY > canvas.height - 64 * scale) break;
                }

                if (hasImg) {
                    const img = slide.attachedImage;
                    const imgBoxX = padX + textAreaW + 32 * scale;
                    const imgBoxY = 140 * scale;
                    const imgBoxW = canvas.width - imgBoxX - padX;
                    const imgBoxH = canvas.height - imgBoxY - 72 * scale;
                    const ratio = Math.min(imgBoxW / img.width, imgBoxH / img.height);
                    const dw = img.width * ratio;
                    const dh = img.height * ratio;
                    ctx.drawImage(img, imgBoxX + (imgBoxW - dw) / 2, imgBoxY + (imgBoxH - dh) / 2, dw, dh);
                }

                // Footer
                ctx.fillStyle = '#94a3b8';
                ctx.font = `500 ${13 * scale}px Inter, Arial, sans-serif`;
                ctx.fillText(`${fileName}  •  Legacy PPT Mode`, padX, canvas.height - 26 * scale);
                ctx.textAlign = 'right';
                ctx.fillText(`Slide ${slide.slideNumber} of ${slides.length}`, canvas.width - padX, canvas.height - 26 * scale);
                ctx.textAlign = 'left';

                return canvas;
            }
        };
    }

    function wrapCanvasLines(ctx, text, maxW) {
        const words = String(text || '').split(/\s+/);
        const lines = [];
        let line = '';
        for (const w of words) {
            const test = line ? line + ' ' + w : w;
            if (ctx.measureText(test).width > maxW && line) {
                lines.push(line);
                line = w;
            } else {
                line = test;
            }
        }
        if (line) lines.push(line);
        return lines;
    }

    // --- Unified Presentation Loader (auto-detects magic bytes!) ---
    async function loadPresentation(file) {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        if (bytes.length < 4) {
            throw new Error(`"${file.name}" is empty or corrupted.`);
        }

        // Check ZIP signature PK\x03\x04 (covers .pptx AND misnamed .ppt files)
        const isZip = bytes[0] === 0x50 && bytes[1] === 0x4B && bytes[2] === 0x03 && bytes[3] === 0x04;
        // Check OLE2 signature D0 CF 11 E0 A1 B1 1A E1
        const isOle2 = bytes[0] === 0xD0 && bytes[1] === 0xCF && bytes[2] === 0x11 && bytes[3] === 0xE0;

        if (isZip) {
            return await loadPptxPresentation(buffer, file.name);
        }
        if (isOle2) {
            return await loadLegacyPptPresentation(buffer, file.name);
        }

        if (/\.pptx$/i.test(file.name)) {
            return await loadPptxPresentation(buffer, file.name);
        }
        throw new Error(`"${file.name}" is not a recognized PowerPoint (.pptx / .ppt) file.`);
    }

    // --- WinAnsi Safe Text Layer for pdf-lib ---
    function sanitizeWinAnsi(text) {
        if (!text) return '';
        return String(text)
            .replace(/[\u2018\u2019\u201A]/g, "'")
            .replace(/[\u201C\u201D\u201E]/g, '"')
            .replace(/[\u2013\u2014]/g, '-')
            .replace(/\u2026/g, '...')
            .replace(/[\u2022\u25CF\u25AA]/g, '*')
            .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    async function drawSearchableSlideTextLayer(pdfPage, font, textLines, pageW, pageH) {
        if (!font || !textLines || !textLines.length) return;
        const safeText = sanitizeWinAnsi(textLines.join(' '));
        if (!safeText) return;
        try {
            pdfPage.drawText(safeText.slice(0, 4000), {
                x: 12,
                y: Math.max(12, pageH - 24),
                size: 8,
                font,
                opacity: 0,
                maxWidth: Math.max(40, pageW - 24),
                lineHeight: 10
            });
        } catch (_) {
            // Never fail PDF export due to exotic font encoding characters
        }
    }

    // --- Lossless Native .pptx Exporter / Arranger ---
    function createBlankSlideXml() {
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
    }

    function createImageSlideXml(slideWEmu, slideHEmu, rId = 'rId1', offX = 0, offY = 0) {
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree>
    <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
    <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    <p:pic>
      <p:nvPicPr><p:cNvPr id="2" name="SlideImage"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
      <p:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
      <p:spPr><a:xfrm><a:off x="${offX}" y="${offY}"/><a:ext cx="${slideWEmu}" cy="${slideHEmu}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
    </p:pic>
  </p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
    }

    /**
     * Exports a rearranged / edited presentation as a valid .pptx Blob.
     * When originating from a single .pptx deck, unrotated slides preserve 100% lossless OOXML.
     * Supports duplication, deletion, reordering, inserted blank slides, and fallback image slides.
     */
    async function exportArrangedPptx(items, sourcePptxDeck) {
        const JSZip = await ensureJSZip();
        const canLossless = sourcePptxDeck && sourcePptxDeck.format === 'pptx' && sourcePptxDeck.zip;

        if (!canLossless) {
            return await buildPptxFromVisualItems(items);
        }

        // Clone source archive cleanly
        const outZip = await JSZip.loadAsync(sourcePptxDeck.arrayBuffer);
        const presXmlStr = await outZip.file('ppt/presentation.xml').async('string');
        const presRelsStr = await outZip.file('ppt/_rels/presentation.xml.rels').async('string');
        const ctXmlStr = await outZip.file('[Content_Types].xml').async('string');

        const presDoc = parseXml(presXmlStr);
        const presRelsDoc = parseXml(presRelsStr);
        const ctDoc = parseXml(ctXmlStr);
        const serializer = new XMLSerializer();

        const pNs = presDoc.documentElement.namespaceURI || 'http://schemas.openxmlformats.org/presentationml/2006/main';
        const rNs = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
        const relNs = presRelsDoc.documentElement.namespaceURI || 'http://schemas.openxmlformats.org/package/2006/relationships';
        const ctNs = ctDoc.documentElement.namespaceURI || 'http://schemas.openxmlformats.org/package/2006/content-types';

        // Track existing slide files, rIds, and slideIds
        const existingSlideFiles = new Set(Object.keys(outZip.files).filter(k => /^ppt\/slides\/slide\d+\.xml$/.test(k)));
        let nextSlideNum = 1;
        while (existingSlideFiles.has(`ppt/slides/slide${nextSlideNum}.xml`)) nextSlideNum++;

        const existingRels = descendantsByLocal(presRelsDoc.documentElement, 'Relationship');
        let maxRid = 1;
        for (const r of existingRels) {
            const m = (getAttrAny(r, ['Id']) || '').match(/\d+/);
            if (m) maxRid = Math.max(maxRid, parseInt(m[0], 10));
        }

        const sldIdLst = descendantsByLocal(presDoc.documentElement, 'sldIdLst')[0];
        let maxSlideId = 256;
        for (const s of childrenByLocal(sldIdLst, 'sldId')) {
            const v = parseInt(getAttrAny(s, ['id']) || '256', 10);
            if (v > maxSlideId) maxSlideId = v;
        }

        // Remove all existing sldId nodes; we'll rebuild in exact item order
        while (sldIdLst.firstChild) sldIdLst.removeChild(sldIdLst.firstChild);

        const usedSlideRelIds = new Set();
        let nextMediaNum = 1;
        while (outZip.file(`ppt/media/articlarity_slide_${nextMediaNum}.png`)) nextMediaNum++;

        const ensurePngContentType = () => {
            const hasPng = descendantsByLocal(ctDoc.documentElement, 'Default').some(d => (getAttrAny(d, ['Extension']) || '').toLowerCase() === 'png');
            if (!hasPng) {
                const def = ctDoc.createElementNS(ctNs, 'Default');
                def.setAttribute('Extension', 'png');
                def.setAttribute('ContentType', 'image/png');
                ctDoc.documentElement.appendChild(def);
            }
        };

        const addSlideOverride = (partName) => {
            const ov = ctDoc.createElementNS(ctNs, 'Override');
            ov.setAttribute('PartName', partName);
            ov.setAttribute('ContentType', 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml');
            ctDoc.documentElement.appendChild(ov);
        };

        const addPresRel = (target) => {
            maxRid++;
            const newRid = `rId${maxRid}`;
            const rel = presRelsDoc.createElementNS(relNs, 'Relationship');
            rel.setAttribute('Id', newRid);
            rel.setAttribute('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide');
            rel.setAttribute('Target', target);
            presRelsDoc.documentElement.appendChild(rel);
            return newRid;
        };

        const addSldId = (rId) => {
            maxSlideId++;
            const el = presDoc.createElementNS(pNs, 'p:sldId');
            el.setAttribute('id', String(maxSlideId));
            el.setAttributeNS(rNs, 'r:id', rId);
            sldIdLst.appendChild(el);
        };

        for (const item of items) {
            const isOriginalPptxSlide = item.type === 'pptx' && item.deck === sourcePptxDeck && (!item.rotation || item.rotation % 360 === 0);

            if (isOriginalPptxSlide) {
                const slideMeta = sourcePptxDeck.slides[item.slideIndex];
                if (!usedSlideRelIds.has(slideMeta.rId)) {
                    // First occurrence: reuse original slide lossless!
                    usedSlideRelIds.add(slideMeta.rId);
                    addSldId(slideMeta.rId);
                } else {
                    // Duplicated slide: clone slide XML + slide rels cleanly
                    const newSlideFile = `ppt/slides/slide${nextSlideNum}.xml`;
                    const newSlideTarget = `slides/slide${nextSlideNum}.xml`;
                    const origXml = await outZip.file(slideMeta.slidePath).async('string');
                    outZip.file(newSlideFile, origXml);

                    const origRelsPath = relsPathFor(slideMeta.slidePath);
                    if (outZip.file(origRelsPath)) {
                        const rStr = await outZip.file(origRelsPath).async('string');
                        const rDoc = parseXml(rStr);
                        if (rDoc) {
                            // Strip notesSlide link on duplicated slide to avoid duplicate target corruption
                            for (const relNode of descendantsByLocal(rDoc.documentElement, 'Relationship')) {
                                if ((getAttrAny(relNode, ['Type']) || '').includes('/notesSlide')) {
                                    relNode.parentNode.removeChild(relNode);
                                }
                            }
                            outZip.file(relsPathFor(newSlideFile), serializer.serializeToString(rDoc));
                        }
                    }

                    addSlideOverride('/' + newSlideFile);
                    const newRid = addPresRel(newSlideTarget);
                    addSldId(newRid);
                    nextSlideNum++;
                }
            } else if (item.type === 'blank') {
                const newSlideFile = `ppt/slides/slide${nextSlideNum}.xml`;
                outZip.file(newSlideFile, createBlankSlideXml());
                addSlideOverride('/' + newSlideFile);
                const newRid = addPresRel(`slides/slide${nextSlideNum}.xml`);
                addSldId(newRid);
                nextSlideNum++;
            } else {
                // Rotated slide or mixed item -> render high-res rotated canvas as native slide picture
                const canvas = await renderItemToHighResCanvas(item, 1920);
                const pngBlob = await new Promise(res => canvas.toBlob(res, 'image/png'));
                const pngBuf = await pngBlob.arrayBuffer();
                const mediaName = `articlarity_slide_${nextMediaNum++}.png`;
                outZip.file(`ppt/media/${mediaName}`, pngBuf);
                ensurePngContentType();

                const newSlideFile = `ppt/slides/slide${nextSlideNum}.xml`;
                const sW = item.rotation && (item.rotation % 180 !== 0) ? sourcePptxDeck.slideHEmu : sourcePptxDeck.slideWEmu;
                const sH = item.rotation && (item.rotation % 180 !== 0) ? sourcePptxDeck.slideWEmu : sourcePptxDeck.slideHEmu;
                // Keep deck slide dimensions proportional
                const fitScale = Math.min(sourcePptxDeck.slideWEmu / sW, sourcePptxDeck.slideHEmu / sH);
                const picW = Math.round(sW * fitScale);
                const picH = Math.round(sH * fitScale);
                const offX = Math.round((sourcePptxDeck.slideWEmu - picW) / 2);
                const offY = Math.round((sourcePptxDeck.slideHEmu - picH) / 2);

                const customXml = createImageSlideXml(picW, picH, 'rId1', offX, offY);
                outZip.file(newSlideFile, customXml);
                outZip.file(relsPathFor(newSlideFile), `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${mediaName}"/>
</Relationships>`);
                addSlideOverride('/' + newSlideFile);
                const newRid = addPresRel(`slides/slide${nextSlideNum}.xml`);
                addSldId(newRid);
                nextSlideNum++;
            }
        }

        outZip.file('ppt/presentation.xml', serializer.serializeToString(presDoc));
        outZip.file('ppt/_rels/presentation.xml.rels', serializer.serializeToString(presRelsDoc));
        outZip.file('[Content_Types].xml', serializer.serializeToString(ctDoc));

        return await outZip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    }

    // Build a clean standard .pptx archive from any visual slide/page items (e.g. .ppt upgrade)
    async function buildPptxFromVisualItems(items) {
        const JSZip = await ensureJSZip();
        const zip = new JSZip();
        const slideWEmu = DEFAULT_SLIDE_W;
        const slideHEmu = DEFAULT_SLIDE_H;

        const slideOverrides = [];
        const presRels = [];
        const sldIds = [];

        for (let i = 0; i < items.length; i++) {
            const num = i + 1;
            const canvas = await renderItemToHighResCanvas(items[i], 1920);
            const pngBlob = await new Promise(res => canvas.toBlob(res, 'image/png'));
            const pngBuf = await pngBlob.arrayBuffer();

            const mediaName = `slide_${num}.png`;
            zip.file(`ppt/media/${mediaName}`, pngBuf);

            const ratio = Math.min(slideWEmu / canvas.width, slideHEmu / canvas.height);
            const picW = Math.round(canvas.width * ratio);
            const picH = Math.round(canvas.height * ratio);
            const offX = Math.round((slideWEmu - picW) / 2);
            const offY = Math.round((slideHEmu - picH) / 2);

            const sldXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree>
    <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
    <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    <p:pic>
      <p:nvPicPr><p:cNvPr id="2" name="Slide${num}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
      <p:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
      <p:spPr><a:xfrm><a:off x="${offX}" y="${offY}"/><a:ext cx="${picW}" cy="${picH}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
    </p:pic>
  </p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;

            zip.file(`ppt/slides/slide${num}.xml`, sldXml);
            zip.file(`ppt/slides/_rels/slide${num}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${mediaName}"/>
</Relationships>`);

            slideOverrides.push(`  <Override PartName="/ppt/slides/slide${num}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`);
            presRels.push(`  <Relationship Id="rId${num + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${num}.xml"/>`);
            sldIds.push(`    <p:sldId id="${255 + num}" r:id="rId${num + 1}"/>`);
        }

        zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
${slideOverrides.join('\n')}
</Types>`);

        zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`);

        zip.file('ppt/_rels/presentation.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
${presRels.join('\n')}
</Relationships>`);

        zip.file('ppt/presentation.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>
${sldIds.join('\n')}
  </p:sldIdLst>
  <p:sldSz cx="${slideWEmu}" cy="${slideHEmu}"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`);

        zip.file('ppt/slideMasters/slideMaster1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`);

        zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`);

        zip.file('ppt/slideLayouts/slideLayout1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`);

        zip.file('ppt/slideLayouts/_rels/slideLayout1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`);

        zip.file('ppt/theme/theme1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Articlarity">
  <a:themeElements>
    <a:clrScheme name="Office">
      <a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="1E293B"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>
      <a:accent1><a:srgbClr val="2563EB"/></a:accent1><a:accent2><a:srgbClr val="0EA5E9"/></a:accent2>
      <a:accent3><a:srgbClr val="10B981"/></a:accent3><a:accent4><a:srgbClr val="F59E0B"/></a:accent4>
      <a:accent5><a:srgbClr val="8B5CF6"/></a:accent5><a:accent6><a:srgbClr val="EF4444"/></a:accent6>
      <a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Office">
      <a:majorFont><a:latin typeface="Calibri"/></a:majorFont>
      <a:minorFont><a:latin typeface="Calibri"/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`);

        return await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    }

    function rotateCanvas(srcCanvas, rotationDeg) {
        const deg = ((rotationDeg % 360) + 360) % 360;
        if (deg === 0) return srcCanvas;
        const swap = deg === 90 || deg === 270;
        const out = document.createElement('canvas');
        out.width = swap ? srcCanvas.height : srcCanvas.width;
        out.height = swap ? srcCanvas.width : srcCanvas.height;
        const ctx = out.getContext('2d');
        ctx.translate(out.width / 2, out.height / 2);
        ctx.rotate((deg * Math.PI) / 180);
        ctx.drawImage(srcCanvas, -srcCanvas.width / 2, -srcCanvas.height / 2);
        return out;
    }

    async function renderItemToHighResCanvas(item, targetWidthPx) {
        let baseCanvas;
        if ((item.type === 'pptx' || item.type === 'ppt') && item.deck) {
            baseCanvas = await item.deck.renderSlideToCanvas(item.slideIndex, targetWidthPx);
        } else if (item.type === 'pdf' && item.pdfDoc) {
            const page = await item.pdfDoc.getPage(item.pageIndex + 1);
            const vp0 = page.getViewport({ scale: 1 });
            const scale = targetWidthPx / vp0.width;
            const vp = page.getViewport({ scale });
            baseCanvas = document.createElement('canvas');
            baseCanvas.width = Math.round(vp.width);
            baseCanvas.height = Math.round(vp.height);
            await page.render({ canvasContext: baseCanvas.getContext('2d'), viewport: vp }).promise;
        } else if (item.type === 'blank') {
            baseCanvas = document.createElement('canvas');
            baseCanvas.width = targetWidthPx;
            baseCanvas.height = Math.round(targetWidthPx * 9 / 16);
            const ctx = baseCanvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, baseCanvas.width, baseCanvas.height);
        } else if (item.type === 'image' && item.thumbData) {
            const img = await new Promise((resolve, reject) => {
                const el = new Image();
                el.onload = () => resolve(el);
                el.onerror = reject;
                el.src = item.thumbData;
            });
            baseCanvas = document.createElement('canvas');
            baseCanvas.width = img.naturalWidth || 1280;
            baseCanvas.height = img.naturalHeight || 720;
            baseCanvas.getContext('2d').drawImage(img, 0, 0);
        } else {
            baseCanvas = document.createElement('canvas');
            baseCanvas.width = targetWidthPx;
            baseCanvas.height = Math.round(targetWidthPx * 1.414);
            const ctx = baseCanvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, baseCanvas.width, baseCanvas.height);
            ctx.fillStyle = '#0f172a';
            ctx.font = '24px monospace';
            const lines = (item.textContent || item.label || '').split('\n');
            let y = 56;
            for (const l of lines.slice(0, 40)) {
                ctx.fillText(l.slice(0, 90), 48, y);
                y += 32;
            }
        }
        return rotateCanvas(baseCanvas, item.rotation || 0);
    }

    global.ArticlarityPptEngine = {
        loadPresentation,
        loadPptxPresentation,
        loadLegacyPptPresentation,
        exportArrangedPptx,
        buildPptxFromVisualItems,
        renderItemToHighResCanvas,
        drawSearchableSlideTextLayer,
        sanitizeWinAnsi,
        rotateCanvas,
        ensureJSZip,
        ensureCFB
    };
})(window);
