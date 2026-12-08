/**
 * Articlarity Shared PDF Core Engine (Client-Side Only)
 * Centralizes:
 *  - Safe PDF validation & loading (early encryption/corruption rejection; zero ignoreEncryption hacks)
 *  - Secure PDF.js >= 4.10.38 ESM loader with isEvalSupported: false
 *  - Page range parsing ("all", "odd", "even", "1-5, 8, 12-END")
 *  - Rotation-aware visual-to-PDF coordinate mapping (0, 90, 180, 270 deg + CropBox offsets)
 *  - Unicode/Latin text & Canvas2D high-DPI stamp rendering for watermarks & page numbers
 *  - Metadata inspection & deep scrubbing (Info dict + Catalog XMP stream + trailer removal)
 *  - Job cancellation, chunked progress notifications, ObjectURL tracking, and safe downloads
 */
(function (global) {
    'use strict';

    const PDFJS_VERSION = '4.10.38';
    const PDFJS_CDN_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`;
    const PDFJS_WORKER_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;
    const PDFLIB_CDN_URL = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
    const FONTKIT_CDN_URL = 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js';
    const JSZIP_CDN_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
    const QPDF_JS_URL = 'https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.js';
    const QPDF_WASM_URL = 'https://cdn.jsdelivr.net/npm/@neslinesli93/qpdf-wasm@0.3.1/dist/qpdf.wasm';

    const scriptPromises = new Map();
    let pdfjsPromise = null;

    function loadScriptOnce(url) {
        if (scriptPromises.has(url)) return scriptPromises.get(url);
        const promise = new Promise((resolve, reject) => {
            const existing = Array.from(document.scripts || []).find(s => s.src === url);
            if (existing && existing.dataset.loaded === 'true') {
                resolve();
                return;
            }
            const script = document.createElement('script');
            script.src = url;
            script.async = true;
            script.crossOrigin = 'anonymous';
            script.onload = () => {
                script.dataset.loaded = 'true';
                resolve();
            };
            script.onerror = () => {
                scriptPromises.delete(url);
                reject(new Error(`Failed to load script: ${url}`));
            };
            document.head.appendChild(script);
        });
        scriptPromises.set(url, promise);
        return promise;
    }

    async function ensurePdfLib() {
        if (global.PDFLib && global.PDFLib.PDFDocument) return global.PDFLib;
        await loadScriptOnce(PDFLIB_CDN_URL);
        if (!global.PDFLib) throw new Error('pdf-lib failed to initialize.');
        return global.PDFLib;
    }

    async function ensureFontkit() {
        if (global.fontkit) return global.fontkit;
        await loadScriptOnce(FONTKIT_CDN_URL);
        return global.fontkit || null;
    }

    async function ensureJSZip() {
        if (global.JSZip) return global.JSZip;
        await loadScriptOnce(JSZIP_CDN_URL);
        if (!global.JSZip) throw new Error('JSZip failed to initialize.');
        return global.JSZip;
    }

    async function ensurePdfJs() {
        if (pdfjsPromise) return pdfjsPromise;
        pdfjsPromise = (async () => {
            const mod = await import(PDFJS_CDN_URL);
            if (!mod || !mod.getDocument) {
                throw new Error('PDF.js module did not expose getDocument.');
            }
            if (mod.GlobalWorkerOptions) {
                mod.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
            }
            return mod;
        })().catch(err => {
            pdfjsPromise = null;
            throw err;
        });
        return pdfjsPromise;
    }

    async function createQpdfInstance(options = {}) {
        if (typeof global.Module !== 'function') {
            await loadScriptOnce(QPDF_JS_URL);
        }
        const createModule = global.Module;
        if (typeof createModule !== 'function') {
            throw new Error('qpdf-wasm failed to expose Module initializer.');
        }
        const stdout = [];
        const stderr = [];
        const instance = await createModule({
            locateFile: (file) => (file && file.endsWith('.wasm') ? QPDF_WASM_URL : file),
            print: (msg) => stdout.push(String(msg)),
            printErr: (msg) => stderr.push(String(msg)),
            ...(options || {})
        });
        instance._stdout = stdout;
        instance._stderr = stderr;
        return instance;
    }

    function createPdfError(code, message, cause) {
        const err = new Error(message);
        err.code = code;
        if (cause) err.cause = cause;
        return err;
    }

    async function readAsUint8Array(input) {
        if (input instanceof Uint8Array) return input;
        if (input instanceof ArrayBuffer) return new Uint8Array(input);
        if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
        if (input && typeof input.arrayBuffer === 'function') {
            return new Uint8Array(await input.arrayBuffer());
        }
        throw createPdfError('PDF_INVALID', 'Unsupported file input type.');
    }

    function hasPdfHeader(bytes) {
        if (!bytes || bytes.length < 8) return false;
        const limit = Math.min(bytes.length, 1024);
        let head = '';
        for (let i = 0; i < limit; i++) {
            head += String.fromCharCode(bytes[i]);
        }
        return head.includes('%PDF-');
    }

    async function loadPdfDocument(input, opts = {}) {
        const PDFLib = await ensurePdfLib();
        const bytes = await readAsUint8Array(input);

        if (!bytes || bytes.length === 0) {
            throw createPdfError('PDF_INVALID', 'The selected file is empty (0 bytes).');
        }
        if (!hasPdfHeader(bytes)) {
            throw createPdfError('PDF_INVALID', 'This file is not a valid PDF document (missing %PDF header).');
        }

        let pdfDoc;
        try {
            // Never pass ignoreEncryption: true when modifying PDFs;
            // encrypted PDFs can silently yield blank pages if forced past decryption.
            pdfDoc = await PDFLib.PDFDocument.load(bytes, {
                updateMetadata: Boolean(opts.updateMetadata)
            });
        } catch (err) {
            const msg = String(err && err.message ? err.message : err);
            if (/encrypt/i.test(msg)) {
                throw createPdfError(
                    'PDF_ENCRYPTED',
                    'This PDF is password-protected or encrypted. Unlock it first on /unlock-pdf/ using your password.',
                    err
                );
            }
            throw createPdfError(
                'PDF_CORRUPT',
                'This PDF appears damaged or uses an unsupported structure and cannot be parsed cleanly.',
                err
            );
        }

        if (pdfDoc.isEncrypted) {
            throw createPdfError(
                'PDF_ENCRYPTED',
                'This PDF is encrypted. Unlock it with your password on /unlock-pdf/ before editing.'
            );
        }

        return { PDFLib, pdfDoc, bytes };
    }

    async function openPdfJsDocument(input, extraOpts = {}) {
        const pdfjsLib = await ensurePdfJs();
        const rawBytes = await readAsUint8Array(input);
        if (!hasPdfHeader(rawBytes)) {
            throw createPdfError('PDF_INVALID', 'This file is not a valid PDF document (missing %PDF header).');
        }
        // Always clone buffer before passing to PDF.js worker so caller buffer stays intact.
        const copy = new Uint8Array(rawBytes.length);
        copy.set(rawBytes);

        const loadingTask = pdfjsLib.getDocument({
            data: copy,
            isEvalSupported: false,
            ...extraOpts
        });

        try {
            const pdf = await loadingTask.promise;
            return { pdfjsLib, pdf, loadingTask };
        } catch (err) {
            if (err && (err.name === 'PasswordException' || /password/i.test(err.message || ''))) {
                throw createPdfError(
                    'PDF_ENCRYPTED',
                    'This PDF requires a password. Unlock it first on /unlock-pdf/.',
                    err
                );
            }
            throw createPdfError(
                'PDF_CORRUPT',
                err && err.message ? `Could not read PDF: ${err.message}` : 'Damaged or invalid PDF file.',
                err
            );
        }
    }

    function parsePageRanges(spec, totalPages) {
        const total = Math.max(0, parseInt(totalPages, 10) || 0);
        if (total === 0) return [];
        const raw = String(spec || '').trim();
        if (!raw || /^all$/i.test(raw)) {
            return Array.from({ length: total }, (_, i) => i + 1);
        }
        if (/^odd$/i.test(raw)) {
            const out = [];
            for (let i = 1; i <= total; i += 2) out.push(i);
            return out;
        }
        if (/^even$/i.test(raw)) {
            const out = [];
            for (let i = 2; i <= total; i += 2) out.push(i);
            return out;
        }

        const chosen = new Set();
        const tokens = raw.split(',').map(t => t.trim()).filter(Boolean);
        if (!tokens.length) throw new Error('Enter valid page numbers or ranges (e.g. 1-3, 5, 8-END).');

        for (const token of tokens) {
            const m = token.match(/^(\d+)\s*-\s*(\d+|end|last)$/i);
            if (m) {
                const start = parseInt(m[1], 10);
                const end = /^(end|last)$/i.test(m[2]) ? total : parseInt(m[2], 10);
                if (start < 1 || end < 1 || start > end || end > total) {
                    throw new Error(`Invalid page range "${token}" for ${total}-page PDF.`);
                }
                for (let p = start; p <= end; p++) chosen.add(p);
                continue;
            }
            if (/^\d+$/.test(token)) {
                const p = parseInt(token, 10);
                if (p < 1 || p > total) {
                    throw new Error(`Page ${p} is outside 1–${total}.`);
                }
                chosen.add(p);
                continue;
            }
            throw new Error(`Unrecognized page token "${token}". Use formats like "1-3, 5, odd, even".`);
        }

        return Array.from(chosen).sort((a, b) => a - b);
    }

    function normalizeRotation(deg) {
        const raw = Number(deg) || 0;
        const snapped = Math.round(raw / 90) * 90;
        return ((snapped % 360) + 360) % 360;
    }

    function getVisualBox(page) {
        const crop = typeof page.getCropBox === 'function' ? page.getCropBox() : null;
        const media = page.getMediaBox();
        const box = (crop && crop.width > 0 && crop.height > 0) ? crop : media;
        const pageRot = normalizeRotation(page.getRotation().angle);
        const swapped = pageRot === 90 || pageRot === 270;
        return {
            boxX: box.x || 0,
            boxY: box.y || 0,
            rawWidth: box.width,
            rawHeight: box.height,
            visWidth: swapped ? box.height : box.width,
            visHeight: swapped ? box.width : box.height,
            pageRot
        };
    }

    /**
     * Maps a point (vx, vy) in visual bottom-left coordinates (where +X is right, +Y is up)
     * and visual counter-clockwise rotation angle (thetaDeg) into raw PDF user space.
     */
    function visualToPdfTransform(boxInfo, vx, vy, thetaDeg = 0) {
        const { boxX, boxY, rawWidth, rawHeight, pageRot } = boxInfo;
        let pdfX = boxX + vx;
        let pdfY = boxY + vy;

        if (pageRot === 90) {
            pdfX = boxX + rawWidth - vy;
            pdfY = boxY + vx;
        } else if (pageRot === 180) {
            pdfX = boxX + rawWidth - vx;
            pdfY = boxY + rawHeight - vy;
        } else if (pageRot === 270) {
            pdfX = boxX + vy;
            pdfY = boxY + rawHeight - vx;
        }

        const pdfAngle = ((pageRot + thetaDeg) % 360 + 360) % 360;
        return { x: pdfX, y: pdfY, angle: pdfAngle };
    }

    function computeCenteredRotatedOrigin(cx, cy, width, height, thetaDeg) {
        const rad = (thetaDeg * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        return {
            vx: cx + (-width / 2) * cos - (-height / 2) * sin,
            vy: cy + (-width / 2) * sin + (-height / 2) * cos
        };
    }

    function hexToRgbTuple(hex) {
        const clean = String(hex || '#000000').replace('#', '');
        const norm = clean.length === 3
            ? clean.split('').map(c => c + c).join('')
            : clean.padEnd(6, '0').slice(0, 6);
        return {
            r: parseInt(norm.slice(0, 2), 16) / 255,
            g: parseInt(norm.slice(2, 4), 16) / 255,
            b: parseInt(norm.slice(4, 6), 16) / 255
        };
    }

    function canEncodeWithFont(font, text) {
        try {
            font.encodeText(String(text || ''));
            return true;
        } catch (_) {
            return false;
        }
    }

    async function renderTextStampPngBytes(text, opts = {}) {
        const fontSize = Math.max(8, Math.min(200, Number(opts.fontSize) || 32));
        const scale = Math.max(2, Math.min(4, Number(opts.renderScale) || 3));
        const fontWeight = opts.bold ? '700' : '500';
        const fontFamily = opts.fontFamily || 'Inter, "Noto Sans", "Noto Sans Telugu", "Noto Sans Devanagari", system-ui, sans-serif';
        const color = opts.colorHex || '#1e293b';

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const cssFont = `${fontWeight} ${fontSize}px ${fontFamily}`;
        ctx.font = cssFont;

        const metrics = ctx.measureText(text);
        const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.85;
        const descent = metrics.actualBoundingBoxDescent || fontSize * 0.25;
        const padX = Math.max(4, Math.ceil(fontSize * 0.15));
        const padY = Math.max(4, Math.ceil(fontSize * 0.15));
        const cssW = Math.max(4, Math.ceil(metrics.width + padX * 2));
        const cssH = Math.max(4, Math.ceil(ascent + descent + padY * 2));

        canvas.width = cssW * scale;
        canvas.height = cssH * scale;

        ctx.scale(scale, scale);
        ctx.clearRect(0, 0, cssW, cssH);
        ctx.font = cssFont;
        ctx.fillStyle = color;
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(text, padX, padY + ascent);

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        const ab = await blob.arrayBuffer();
        return {
            pngBytes: new Uint8Array(ab),
            width: cssW,
            height: cssH
        };
    }

    function createJobController() {
        let cancelled = false;
        return {
            get cancelled() { return cancelled; },
            cancel() { cancelled = true; },
            throwIfCancelled() {
                if (cancelled) throw createPdfError('JOB_CANCELLED', 'Operation cancelled by user.');
            }
        };
    }

    function yieldToUi() {
        return new Promise(resolve => setTimeout(resolve, 0));
    }

    function createObjectUrlTracker() {
        const urls = new Set();
        return {
            create(blob) {
                const url = URL.createObjectURL(blob);
                urls.add(url);
                return url;
            },
            revoke(url) {
                if (url && urls.has(url)) {
                    URL.revokeObjectURL(url);
                    urls.delete(url);
                }
            },
            revokeAll() {
                urls.forEach(u => {
                    try { URL.revokeObjectURL(u); } catch (_) {}
                });
                urls.clear();
            }
        };
    }

    function downloadBlob(blob, filename, revokeAfterMs = 60000) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = sanitizeFilename(filename || 'articlarity_output.pdf');
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (revokeAfterMs > 0) {
            setTimeout(() => {
                try { URL.revokeObjectURL(url); } catch (_) {}
            }, revokeAfterMs);
        }
        return url;
    }

    function formatBytes(bytes) {
        const b = Number(bytes) || 0;
        if (b < 1024) return `${b} B`;
        if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
        return `${(b / (1024 * 1024)).toFixed(2)} MB`;
    }

    function sanitizeFilename(name) {
        return String(name || 'document').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'document';
    }

    function baseNameWithoutPdf(name) {
        return sanitizeFilename(String(name || 'document').replace(/\.pdf$/i, ''));
    }

    async function rotatePdfBytes(input, opts = {}, hooks = {}) {
        const { PDFLib, pdfDoc } = await loadPdfDocument(input);
        const pages = pdfDoc.getPages();
        const total = pages.length;
        const mode = opts.mode || 'relative'; // 'relative' | 'absolute'
        const defaultAngle = normalizeRotation(opts.angle ?? 90);
        const perPageMap = opts.perPageAngles || null; // Map or Object: 1-based pageNum -> deltaDeg
        const targetPages = perPageMap
            ? Array.from({ length: total }, (_, i) => i + 1)
            : parsePageRanges(opts.rangeSpec || 'all', total);
        const targetSet = new Set(targetPages);
        const job = hooks.job;

        for (let i = 0; i < total; i++) {
            if (job) job.throwIfCancelled();
            const pageNum = i + 1;
            if (targetSet.has(pageNum)) {
                const page = pages[i];
                const cur = normalizeRotation(page.getRotation().angle);
                let nextAngle = cur;
                if (perPageMap) {
                    const delta = perPageMap instanceof Map ? (perPageMap.get(pageNum) || 0) : (perPageMap[pageNum] || 0);
                    nextAngle = normalizeRotation(cur + delta);
                } else if (mode === 'absolute') {
                    nextAngle = defaultAngle;
                } else {
                    nextAngle = normalizeRotation(cur + defaultAngle);
                }
                page.setRotation(PDFLib.degrees(nextAngle));
            }
            if ((i + 1) % 25 === 0 || i + 1 === total) {
                if (hooks.onProgress) hooks.onProgress(i + 1, total);
                await yieldToUi();
            }
        }

        const outBytes = await pdfDoc.save();
        return new Uint8Array(outBytes);
    }

    async function addPageNumbersBytes(input, opts = {}, hooks = {}) {
        const { PDFLib, pdfDoc } = await loadPdfDocument(input);
        const pages = pdfDoc.getPages();
        const total = pages.length;
        const position = opts.position || 'bottom-center';
        const format = opts.format || 'nb';
        const fontSize = Math.max(6, Math.min(72, parseInt(opts.fontSize, 10) || 12));
        const startNum = parseInt(opts.startNumber, 10);
        const initialNum = Number.isFinite(startNum) ? startNum : 1;
        const margin = Math.max(8, Math.min(120, parseInt(opts.margin, 10) || 24));
        const skipFirst = Boolean(opts.skipFirst);
        const colorHex = opts.colorHex || '#111827';
        const rgb = hexToRgbTuple(colorHex);
        const color = PDFLib.rgb(rgb.r, rgb.g, rgb.b);
        const job = hooks.job;

        let font;
        if (opts.customFontBytes) {
            const fk = await ensureFontkit();
            if (fk && typeof pdfDoc.registerFontkit === 'function') {
                pdfDoc.registerFontkit(fk);
                font = await pdfDoc.embedFont(opts.customFontBytes, { subset: true });
            }
        }
        if (!font) {
            font = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
        }

        const selectedList = parsePageRanges(opts.rangeSpec || 'all', total);
        const selectedSet = new Set(selectedList.filter(p => !(skipFirst && p === 1)));
        const pngCache = new Map();

        let sequenceIndex = 0;
        for (let i = 0; i < total; i++) {
            if (job) job.throwIfCancelled();
            const pageNum = i + 1;
            if (selectedSet.has(pageNum)) {
                const page = pages[i];
                const displayNum = initialNum + (opts.resetSequenceForRange ? sequenceIndex : i);
                sequenceIndex++;

                let label = `${displayNum}`;
                if (format === 'pg_nb') label = `Page ${displayNum}`;
                else if (format === 'nb_of_total') label = `${displayNum} of ${total}`;
                else if (format === 'pg_nb_of_total') label = `Page ${displayNum} of ${total}`;
                else if (format === 'custom' && opts.customTemplate) {
                    label = String(opts.customTemplate)
                        .replace(/\{n\}/gi, String(displayNum))
                        .replace(/\{total\}/gi, String(total));
                }

                const box = getVisualBox(page);
                const useVector = canEncodeWithFont(font, label);

                if (useVector) {
                    const tw = font.widthOfTextAtSize(label, fontSize);
                    const th = fontSize * 0.78;
                    const vx = position.includes('left')
                        ? margin
                        : position.includes('center')
                            ? (box.visWidth - tw) / 2
                            : box.visWidth - margin - tw;
                    const vy = position.includes('top')
                        ? box.visHeight - margin - th
                        : margin;
                    const t = visualToPdfTransform(box, vx, vy, 0);
                    page.drawText(label, {
                        x: t.x,
                        y: t.y,
                        size: fontSize,
                        font,
                        color,
                        rotate: PDFLib.degrees(t.angle)
                    });
                } else {
                    let stamp = pngCache.get(label);
                    if (!stamp) {
                        const rendered = await renderTextStampPngBytes(label, {
                            fontSize,
                            colorHex,
                            bold: false
                        });
                        const img = await pdfDoc.embedPng(rendered.pngBytes);
                        stamp = { img, width: rendered.width, height: rendered.height };
                        pngCache.set(label, stamp);
                    }
                    const vx = position.includes('left')
                        ? margin
                        : position.includes('center')
                            ? (box.visWidth - stamp.width) / 2
                            : box.visWidth - margin - stamp.width;
                    const vy = position.includes('top')
                        ? box.visHeight - margin - stamp.height
                        : margin;
                    const t = visualToPdfTransform(box, vx, vy, 0);
                    page.drawImage(stamp.img, {
                        x: t.x,
                        y: t.y,
                        width: stamp.width,
                        height: stamp.height,
                        rotate: PDFLib.degrees(t.angle)
                    });
                }
            }

            if ((i + 1) % 20 === 0 || i + 1 === total) {
                if (hooks.onProgress) hooks.onProgress(i + 1, total);
                await yieldToUi();
            }
        }

        const outBytes = await pdfDoc.save();
        return new Uint8Array(outBytes);
    }

    async function addWatermarkBytes(input, opts = {}, hooks = {}) {
        const { PDFLib, pdfDoc } = await loadPdfDocument(input);
        const pages = pdfDoc.getPages();
        const total = pages.length;
        const text = String(opts.text || '').trim();
        if (!text) throw new Error('Please enter watermark text.');

        const fontSize = Math.max(8, Math.min(180, parseInt(opts.fontSize, 10) || 48));
        const rawOpacity = Number(opts.opacity);
        const opacity = Number.isFinite(rawOpacity) ? Math.max(0.05, Math.min(1, rawOpacity)) : 0.35;
        const rotationDeg = Number.isFinite(Number(opts.rotation)) ? Number(opts.rotation) : 45;
        const layout = opts.layout || 'center'; // 'center' | 'tiled'
        const colorHex = opts.colorHex || '#dc2626';
        const rgb = hexToRgbTuple(colorHex);
        const color = PDFLib.rgb(rgb.r, rgb.g, rgb.b);
        const job = hooks.job;

        let font = null;
        if (opts.customFontBytes) {
            const fk = await ensureFontkit();
            if (fk && typeof pdfDoc.registerFontkit === 'function') {
                pdfDoc.registerFontkit(fk);
                font = await pdfDoc.embedFont(opts.customFontBytes, { subset: true });
            }
        }
        if (!font) {
            font = await pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
        }

        const useVector = canEncodeWithFont(font, text);
        let stampImg = null;
        let stampW = 0;
        let stampH = 0;

        if (!useVector) {
            const rendered = await renderTextStampPngBytes(text, {
                fontSize,
                colorHex,
                bold: true
            });
            stampImg = await pdfDoc.embedPng(rendered.pngBytes);
            stampW = rendered.width;
            stampH = rendered.height;
        } else {
            stampW = font.widthOfTextAtSize(text, fontSize);
            stampH = fontSize * 0.72;
        }

        const targetPages = new Set(parsePageRanges(opts.rangeSpec || 'all', total));

        for (let i = 0; i < total; i++) {
            if (job) job.throwIfCancelled();
            if (targetPages.has(i + 1)) {
                const page = pages[i];
                const box = getVisualBox(page);
                const centers = layout === 'tiled'
                    ? [
                        [box.visWidth * 0.25, box.visHeight * 0.75],
                        [box.visWidth * 0.75, box.visHeight * 0.75],
                        [box.visWidth * 0.5, box.visHeight * 0.5],
                        [box.visWidth * 0.25, box.visHeight * 0.25],
                        [box.visWidth * 0.75, box.visHeight * 0.25]
                    ]
                    : [[box.visWidth * 0.5, box.visHeight * 0.5]];

                for (const [cx, cy] of centers) {
                    const scaleFactor = layout === 'tiled' ? 0.68 : 1;
                    const w = stampW * scaleFactor;
                    const h = stampH * scaleFactor;
                    const origin = computeCenteredRotatedOrigin(cx, cy, w, h, rotationDeg);
                    const t = visualToPdfTransform(box, origin.vx, origin.vy, rotationDeg);

                    if (useVector) {
                        page.drawText(text, {
                            x: t.x,
                            y: t.y,
                            size: fontSize * scaleFactor,
                            font,
                            color,
                            opacity,
                            rotate: PDFLib.degrees(t.angle)
                        });
                    } else {
                        page.drawImage(stampImg, {
                            x: t.x,
                            y: t.y,
                            width: w,
                            height: h,
                            opacity,
                            rotate: PDFLib.degrees(t.angle)
                        });
                    }
                }
            }

            if ((i + 1) % 20 === 0 || i + 1 === total) {
                if (hooks.onProgress) hooks.onProgress(i + 1, total);
                await yieldToUi();
            }
        }

        const outBytes = await pdfDoc.save();
        return new Uint8Array(outBytes);
    }

    function readMetadataSnapshot(PDFLib, pdfDoc) {
        const xmpName = PDFLib.PDFName.of('Metadata');
        const hasXmp = Boolean(pdfDoc.catalog && typeof pdfDoc.catalog.has === 'function' && pdfDoc.catalog.has(xmpName));
        let infoRawCount = 0;
        try {
            const infoDict = typeof pdfDoc.getInfoDict === 'function' ? pdfDoc.getInfoDict() : null;
            if (infoDict && typeof infoDict.keys === 'function') {
                infoRawCount = Array.from(infoDict.keys()).length;
            }
        } catch (_) {}

        const fields = {
            title: pdfDoc.getTitle() || '',
            author: pdfDoc.getAuthor() || '',
            subject: pdfDoc.getSubject() || '',
            keywords: pdfDoc.getKeywords() || '',
            creator: pdfDoc.getCreator() || '',
            producer: pdfDoc.getProducer() || '',
            creationDate: pdfDoc.getCreationDate() ? pdfDoc.getCreationDate().toISOString() : '',
            modificationDate: pdfDoc.getModificationDate() ? pdfDoc.getModificationDate().toISOString() : ''
        };
        const nonEmptyFields = Object.values(fields).filter(Boolean).length;
        return {
            pageCount: pdfDoc.getPageCount(),
            hasXmp,
            infoRawCount,
            nonEmptyFields,
            fields
        };
    }

    async function inspectPdfMetadata(input) {
        const { PDFLib, pdfDoc } = await loadPdfDocument(input);
        return readMetadataSnapshot(PDFLib, pdfDoc);
    }

    async function stripPdfMetadata(input) {
        const { PDFLib, pdfDoc } = await loadPdfDocument(input);
        const before = readMetadataSnapshot(PDFLib, pdfDoc);

        // 1. Clear standard Info fields
        pdfDoc.setTitle('');
        pdfDoc.setAuthor('');
        pdfDoc.setSubject('');
        pdfDoc.setKeywords([]);
        pdfDoc.setCreator('');
        pdfDoc.setProducer('');

        // 2. Delete every key in the Info dictionary and unlink trailer Info
        try {
            const infoDict = pdfDoc.getInfoDict();
            if (infoDict && typeof infoDict.keys === 'function') {
                for (const key of Array.from(infoDict.keys())) {
                    infoDict.delete(key);
                }
            }
        } catch (_) {}

        if (pdfDoc.context && pdfDoc.context.trailerInfo) {
            delete pdfDoc.context.trailerInfo.Info;
        }

        // 3. Delete Catalog XMP /Metadata stream
        const xmpKey = PDFLib.PDFName.of('Metadata');
        if (pdfDoc.catalog && typeof pdfDoc.catalog.delete === 'function') {
            pdfDoc.catalog.delete(xmpKey);
        }

        // Save with updateMetadata: false so pdf-lib does NOT re-inject Producer/Dates
        const outBytes = new Uint8Array(await pdfDoc.save({ updateMetadata: false }));

        // 4. Reload saved bytes independently to verify metadata removal succeeded
        const verifiedDoc = await PDFLib.PDFDocument.load(outBytes, { updateMetadata: false });
        const after = readMetadataSnapshot(PDFLib, verifiedDoc);

        return {
            bytes: outBytes,
            before,
            after,
            verifiedClean: !after.hasXmp && after.nonEmptyFields === 0
        };
    }

    global.ArticlarityPdfCore = {
        PDFJS_VERSION,
        QPDF_WASM_URL,
        ensurePdfLib,
        ensureFontkit,
        ensureJSZip,
        ensurePdfJs,
        createQpdfInstance,
        createPdfError,
        readAsUint8Array,
        hasPdfHeader,
        loadPdfDocument,
        openPdfJsDocument,
        parsePageRanges,
        normalizeRotation,
        getVisualBox,
        visualToPdfTransform,
        computeCenteredRotatedOrigin,
        hexToRgbTuple,
        canEncodeWithFont,
        renderTextStampPngBytes,
        rotatePdfBytes,
        addPageNumbersBytes,
        addWatermarkBytes,
        inspectPdfMetadata,
        stripPdfMetadata,
        createJobController,
        createObjectUrlTracker,
        yieldToUi,
        downloadBlob,
        formatBytes,
        sanitizeFilename,
        baseNameWithoutPdf
    };
})(typeof window !== 'undefined' ? window : globalThis);
