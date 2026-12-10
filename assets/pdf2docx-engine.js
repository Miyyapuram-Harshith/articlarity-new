/**
 * Articlarity PDF-to-DOCX Layout Reconstruction & OpenXML Engine
 * Runs identically inside a Web Worker (pdf2docx-worker.js) or on the main thread.
 * 100% client-side: no file bytes ever leave the browser.
 *
 * Pipeline:
 *  1. Safe PDF.js v4 document parsing + vector operator & annotation extraction
 *  2. Optional Tesseract.js v6 OCR on scanned pages or forced OCR mode
 *     (Pass 1 speck/edge filtering, Pass 2 ascender-height font calibration, low-conf highlighting)
 *  3. Geometric layout analysis: watermarks, tables (gridSpan/vMerge), multi-column XY-cut,
 *     tab-aligned split rows, superscripts/subscripts, hyperlinks, lists, headings, sections
 *  4. Zero-dependency OpenXML (.docx) generator + Deflate/Store ZIP packager
 */
(function (global) {
    'use strict';

    const PDFJS_VERSION = '4.10.38';
    const PDFJS_CDN_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`;
    const PDFJS_WORKER_URL = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;
    const TESSERACT_CDN_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
    const TESSERACT_WORKER_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js';
    const MAX_CANVAS_PIXELS = 16777216; // Safari mobile hard limit (4096 x 4096)

    function clamp(v, lo, hi) {
        return v < lo ? lo : v > hi ? hi : v;
    }

    function r05(v) {
        return Math.round(v * 2) / 2;
    }

    function median(arr) {
        if (!arr || !arr.length) return 0;
        const s = arr.slice().sort((a, b) => a - b);
        const m = s.length >> 1;
        return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    }

    function stripInvalidXmlChars(s) {
        return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    }

    function escapeXml(s) {
        return stripInvalidXmlChars(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    function escapeHtml(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function cleanText(s) {
        return stripInvalidXmlChars(String(s == null ? '' : s))
            .replace(/[\u200B\uFEFF]/g, '')
            .replace(/\u00A0/g, ' ');
    }

    function countWords(s) {
        const trimmed = String(s || '').trim();
        if (!trimmed) return 0;
        return trimmed.split(/\s+/).filter(Boolean).length;
    }

    function mulMatrix(m1, m2) {
        return [
            m1[0] * m2[0] + m1[2] * m2[1],
            m1[1] * m2[0] + m1[3] * m2[1],
            m1[0] * m2[2] + m1[2] * m2[3],
            m1[1] * m2[2] + m1[3] * m2[3],
            m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
            m1[1] * m2[4] + m1[3] * m2[5] + m1[5]
        ];
    }

    function applyPoint(m, x, y) {
        return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    }

    function isSafeUrl(raw) {
        if (!raw || typeof raw !== 'string') return false;
        return /^(https?:\/\/|mailto:)/i.test(raw.trim());
    }

    function hasPdfHeader(bytes) {
        if (!bytes || bytes.length < 8) return false;
        const lim = Math.min(bytes.length, 1024);
        let s = '';
        for (let i = 0; i < lim; i++) s += String.fromCharCode(bytes[i]);
        return s.includes('%PDF-');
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
        if (!tokens.length) throw new Error('Enter valid page numbers or ranges (e.g. 1-5, 8).');
        for (const token of tokens) {
            const m = token.match(/^(\d+)\s*-\s*(\d+|end|last)$/i);
            if (m) {
                const start = parseInt(m[1], 10);
                const end = /^(end|last)$/i.test(m[2]) ? total : parseInt(m[2], 10);
                if (start < 1 || end < 1 || start > end || end > total) {
                    throw new Error(`Invalid page range "${token}" for a ${total}-page PDF.`);
                }
                for (let p = start; p <= end; p++) chosen.add(p);
                continue;
            }
            if (/^\d+$/.test(token)) {
                const p = parseInt(token, 10);
                if (p < 1 || p > total) throw new Error(`Page ${p} is outside 1–${total}.`);
                chosen.add(p);
                continue;
            }
            throw new Error(`Unrecognized page token "${token}". Use "all", "odd", "even", or "1-3, 5".`);
        }
        return Array.from(chosen).sort((a, b) => a - b);
    }

    /**
     * Worker-compatible CanvasFactory using OffscreenCanvas in workers or DOM canvas on main thread.
     */
    class UniversalCanvasFactory {
        create(width, height) {
            const w = Math.max(1, Math.ceil(width));
            const h = Math.max(1, Math.ceil(height));
            if (typeof OffscreenCanvas !== 'undefined') {
                const canvas = new OffscreenCanvas(w, h);
                return { canvas, context: canvas.getContext('2d') };
            }
            if (typeof document !== 'undefined') {
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                return { canvas, context: canvas.getContext('2d') };
            }
            throw new Error('No 2D Canvas implementation available in this browser runtime.');
        }

        reset(canvasAndContext, width, height) {
            if (!canvasAndContext || !canvasAndContext.canvas) return;
            canvasAndContext.canvas.width = Math.max(1, Math.ceil(width));
            canvasAndContext.canvas.height = Math.max(1, Math.ceil(height));
        }

        destroy(canvasAndContext) {
            if (!canvasAndContext || !canvasAndContext.canvas) return;
            canvasAndContext.canvas.width = 0;
            canvasAndContext.canvas.height = 0;
            canvasAndContext.canvas = null;
            canvasAndContext.context = null;
        }
    }

    async function canvasToPngBytes(canvas) {
        if (!canvas) return null;
        if (typeof canvas.convertToBlob === 'function') {
            const blob = await canvas.convertToBlob({ type: 'image/png' });
            return new Uint8Array(await blob.arrayBuffer());
        }
        if (typeof canvas.toBlob === 'function') {
            const blob = await new Promise((resolve, reject) => {
                canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed.'))), 'image/png');
            });
            return new Uint8Array(await blob.arrayBuffer());
        }
        return null;
    }

    let cachedPdfJs = null;

    async function ensurePdfJsInContext() {
        if (cachedPdfJs) return cachedPdfJs;
        if (global.pdfjsLib && global.pdfjsLib.getDocument) {
            cachedPdfJs = global.pdfjsLib;
            return cachedPdfJs;
        }
        // Inside a Dedicated Worker, ensure fake-worker fallback handler is loaded cleanly on globalThis.pdfjsWorker
        // if nested module workers aren't supported or globalThis.document is undefined.
        const isWorker = typeof WorkerGlobalScope !== 'undefined' && global instanceof WorkerGlobalScope;
        if (isWorker && !global.pdfjsWorker) {
            try {
                const workerMod = await import(PDFJS_WORKER_URL);
                if (workerMod && workerMod.WorkerMessageHandler) {
                    global.pdfjsWorker = workerMod;
                }
            } catch (_) {
                // Fall back to workerSrc below
            }
        }
        const pdfjsLib = await import(PDFJS_CDN_URL);
        if (pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
            pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
        }
        cachedPdfJs = pdfjsLib;
        global.pdfjsLib = pdfjsLib;
        return pdfjsLib;
    }

    async function ensureTesseract() {
        if (global.Tesseract && typeof global.Tesseract.createWorker === 'function') {
            return global.Tesseract;
        }
        if (typeof document !== 'undefined') {
            await new Promise((resolve, reject) => {
                const existing = document.querySelector(`script[src="${TESSERACT_CDN_URL}"]`);
                if (existing) {
                    if (global.Tesseract) return resolve();
                    existing.addEventListener('load', resolve, { once: true });
                    existing.addEventListener('error', () => reject(new Error('Failed to load Tesseract.js')), { once: true });
                    return;
                }
                const sc = document.createElement('script');
                sc.src = TESSERACT_CDN_URL;
                sc.async = true;
                sc.crossOrigin = 'anonymous';
                sc.onload = resolve;
                sc.onerror = () => reject(new Error('Failed to load Tesseract.js OCR library.'));
                document.head.appendChild(sc);
            });
            return global.Tesseract;
        }
        // In a module Web Worker without importScripts, fetch and execute UMD bundle once
        const resp = await fetch(TESSERACT_CDN_URL);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} loading Tesseract OCR.`);
        const code = await resp.text();
        const fn = new Function(code + '\nreturn (typeof Tesseract !== "undefined" ? Tesseract : globalThis.Tesseract);');
        const tess = fn();
        if (!tess || typeof tess.createWorker !== 'function') {
            throw new Error('Failed to initialize Tesseract inside worker.');
        }
        global.Tesseract = tess;
        return tess;
    }

    /* ==================== ZERO-DEPENDENCY ZIP WRITER (CRC32 + DEFLATE) ==================== */

    const CRC_TABLE = (() => {
        const tbl = new Uint32Array(256);
        for (let n = 0; n < 256; n++) {
            let c = n;
            for (let k = 0; k < 8; k++) {
                c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            }
            tbl[n] = c >>> 0;
        }
        return tbl;
    })();

    function crc32(bytes) {
        let crc = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i++) {
            crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
        }
        return (crc ^ 0xFFFFFFFF) >>> 0;
    }

    async function deflateRawIfSupported(rawBytes) {
        if (rawBytes.length < 48 || typeof CompressionStream !== 'function') {
            return { method: 0, data: rawBytes };
        }
        try {
            const cs = new CompressionStream('deflate-raw');
            const writer = cs.writable.getWriter();
            const writePromise = writer.write(rawBytes).then(() => writer.close());
            const compressedBuf = await new Response(cs.readable).arrayBuffer();
            await writePromise;
            const out = new Uint8Array(compressedBuf);
            if (out.length < rawBytes.length) {
                return { method: 8, data: out };
            }
        } catch (_) {
            // Fall back to STORED
        }
        return { method: 0, data: rawBytes };
    }

    /**
     * Build a standard ZIP archive from entries: Array<{ name: string, data: Uint8Array|string }>.
     */
    async function buildZipBytes(entries) {
        const enc = new TextEncoder();
        const records = [];
        let offset = 0;
        const localParts = [];

        for (const entry of entries) {
            const nameBytes = enc.encode(entry.name);
            const rawBytes = entry.data instanceof Uint8Array
                ? entry.data
                : enc.encode(String(entry.data || ''));
            const crc = crc32(rawBytes);
            const skipCompress = /\.(png|jpe?g|webp|docx)$/i.test(entry.name);
            const packed = skipCompress ? { method: 0, data: rawBytes } : await deflateRawIfSupported(rawBytes);

            const lfh = new Uint8Array(30 + nameBytes.length);
            const dv = new DataView(lfh.buffer);
            dv.setUint32(0, 0x04034b50, true);
            dv.setUint16(4, 20, true);
            dv.setUint16(6, 0x0800, true); // UTF-8 flag
            dv.setUint16(8, packed.method, true);
            dv.setUint16(10, 0, true);
            dv.setUint16(12, 0x5421, true);
            dv.setUint32(14, crc, true);
            dv.setUint32(18, packed.data.length, true);
            dv.setUint32(22, rawBytes.length, true);
            dv.setUint16(26, nameBytes.length, true);
            dv.setUint16(28, 0, true);
            lfh.set(nameBytes, 30);

            localParts.push(lfh, packed.data);
            records.push({
                nameBytes,
                method: packed.method,
                crc,
                compSize: packed.data.length,
                rawSize: rawBytes.length,
                offset
            });
            offset += lfh.length + packed.data.length;
        }

        const cdParts = [];
        let cdSize = 0;
        for (const rec of records) {
            const cd = new Uint8Array(46 + rec.nameBytes.length);
            const dv = new DataView(cd.buffer);
            dv.setUint32(0, 0x02014b50, true);
            dv.setUint16(4, 20, true);
            dv.setUint16(6, 20, true);
            dv.setUint16(8, 0x0800, true);
            dv.setUint16(10, rec.method, true);
            dv.setUint16(12, 0, true);
            dv.setUint16(14, 0x5421, true);
            dv.setUint32(16, rec.crc, true);
            dv.setUint32(20, rec.compSize, true);
            dv.setUint32(24, rec.rawSize, true);
            dv.setUint16(28, rec.nameBytes.length, true);
            dv.setUint16(30, 0, true);
            dv.setUint16(32, 0, true);
            dv.setUint16(34, 0, true);
            dv.setUint16(36, 0, true);
            dv.setUint32(38, 0, true);
            dv.setUint32(42, rec.offset, true);
            cd.set(rec.nameBytes, 46);
            cdParts.push(cd);
            cdSize += cd.length;
        }

        const eocd = new Uint8Array(22);
        const edv = new DataView(eocd.buffer);
        edv.setUint32(0, 0x06054b50, true);
        edv.setUint16(4, 0, true);
        edv.setUint16(6, 0, true);
        edv.setUint16(8, records.length, true);
        edv.setUint16(10, records.length, true);
        edv.setUint32(12, cdSize, true);
        edv.setUint32(16, offset, true);
        edv.setUint16(20, 0, true);

        const totalLen = offset + cdSize + eocd.length;
        const zip = new Uint8Array(totalLen);
        let pos = 0;
        for (const p of localParts) { zip.set(p, pos); pos += p.length; }
        for (const p of cdParts) { zip.set(p, pos); pos += p.length; }
        zip.set(eocd, pos);
        return zip;
    }

    /* ==================== DIGITAL EXTRACTION (TEXT, LINKS, LINES, IMAGES) ==================== */

    function resolveImagePixelSize(imgObj) {
        if (!imgObj) return null;
        if (imgObj.bitmap && imgObj.bitmap.width > 0 && imgObj.bitmap.height > 0) {
            return { w: imgObj.bitmap.width, h: imgObj.bitmap.height, kind: 'bitmap' };
        }
        if (imgObj.data && imgObj.width > 0 && imgObj.height > 0) {
            return { w: imgObj.width, h: imgObj.height, kind: 'raw' };
        }
        return null;
    }

    async function extractImageObjectPng(imgObj, canvasFactory) {
        const info = resolveImagePixelSize(imgObj);
        if (!info || info.w < 8 || info.h < 8) return null;
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(info.w, info.h));
        const dw = Math.max(1, Math.round(info.w * scale));
        const dh = Math.max(1, Math.round(info.h * scale));
        const cObj = canvasFactory.create(dw, dh);
        try {
            const ctx = cObj.context;
            if (info.kind === 'bitmap') {
                ctx.drawImage(imgObj.bitmap, 0, 0, dw, dh);
            } else {
                const tmp = canvasFactory.create(info.w, info.h);
                try {
                    const rgba = new Uint8ClampedArray(info.w * info.h * 4);
                    const src = imgObj.data;
                    const expectedRgba = info.w * info.h * 4;
                    const expectedRgb = info.w * info.h * 3;
                    const expectedGray = info.w * info.h;
                    if (src.length === expectedRgba) {
                        rgba.set(src);
                    } else if (src.length === expectedRgb) {
                        for (let i = 0, j = 0; i < expectedRgb; i += 3, j += 4) {
                            rgba[j] = src[i];
                            rgba[j + 1] = src[i + 1];
                            rgba[j + 2] = src[i + 2];
                            rgba[j + 3] = 255;
                        }
                    } else if (src.length === expectedGray) {
                        for (let i = 0, j = 0; i < expectedGray; i++, j += 4) {
                            const g = src[i];
                            rgba[j] = g;
                            rgba[j + 1] = g;
                            rgba[j + 2] = g;
                            rgba[j + 3] = 255;
                        }
                    } else {
                        // Packed 1-bit mask
                        for (let p = 0; p < expectedGray; p++) {
                            const bit = (src[p >> 3] >> (7 - (p & 7))) & 1;
                            const val = bit ? 255 : 0;
                            const j = p * 4;
                            rgba[j] = val; rgba[j + 1] = val; rgba[j + 2] = val; rgba[j + 3] = 255;
                        }
                    }
                    const imgData = typeof ImageData !== 'undefined'
                        ? new ImageData(rgba, info.w, info.h)
                        : (() => {
                            const id = tmp.context.createImageData(info.w, info.h);
                            id.data.set(rgba);
                            return id;
                        })();
                    tmp.context.putImageData(imgData, 0, 0);
                    ctx.drawImage(tmp.canvas, 0, 0, dw, dh);
                } finally {
                    canvasFactory.destroy(tmp);
                }
            }
            const png = await canvasToPngBytes(cObj.canvas);
            return png ? { png, pxW: dw, pxH: dh } : null;
        } catch (_) {
            return null;
        } finally {
            canvasFactory.destroy(cObj);
        }
    }

    function decodePageOperators(pdfjsLib, opList, vp, page, canvasFactory, opts) {
        const OPS = pdfjsLib.OPS || {};
        const stack = [];
        let ctm = [1, 0, 0, 1, 0, 0];
        const hLines = [];
        const vLines = [];
        const rawImages = [];
        let hasImages = false;

        function addSegment(x1, y1, x2, y2) {
            const p1 = applyPoint(vp.transform, ...applyPoint(ctm, x1, y1));
            const p2 = applyPoint(vp.transform, ...applyPoint(ctm, x2, y2));
            const vx1 = p1[0], vy1 = p1[1], vx2 = p2[0], vy2 = p2[1];
            const dx = Math.abs(vx2 - vx1), dy = Math.abs(vy2 - vy1);
            if (dy <= 1.8 && dx >= 12) {
                hLines.push({ y: (vy1 + vy2) / 2, x0: Math.min(vx1, vx2), x1: Math.max(vx1, vx2) });
            } else if (dx <= 1.8 && dy >= 8) {
                vLines.push({ x: (vx1 + vx2) / 2, y0: Math.min(vy1, vy2), y1: Math.max(vy1, vy2) });
            }
        }

        function addRect(x, y, w, h) {
            const p1 = applyPoint(vp.transform, ...applyPoint(ctm, x, y));
            const p2 = applyPoint(vp.transform, ...applyPoint(ctm, x + w, y + h));
            const rw = Math.abs(p2[0] - p1[0]), rh = Math.abs(p2[1] - p1[1]);
            if (rw >= vp.width * 0.92 && rh >= vp.height * 0.92) return;
            addSegment(x, y, x + w, y);
            addSegment(x + w, y, x + w, y + h);
            addSegment(x + w, y + h, x, y + h);
            addSegment(x, y + h, x, y);
        }

        function walkConstructPath(opsArr, argsArr) {
            let cx = 0, cy = 0, sx = 0, sy = 0;
            let k = 0;
            if (!Array.isArray(opsArr) || !Array.isArray(argsArr)) return;
            for (let i = 0; i < opsArr.length; i++) {
                const sub = opsArr[i];
                if (sub === OPS.moveTo) {
                    cx = argsArr[k++]; cy = argsArr[k++]; sx = cx; sy = cy;
                } else if (sub === OPS.lineTo) {
                    const nx = argsArr[k++], ny = argsArr[k++];
                    addSegment(cx, cy, nx, ny);
                    cx = nx; cy = ny;
                } else if (sub === OPS.curveTo) {
                    k += 4; cx = argsArr[k++]; cy = argsArr[k++];
                } else if (sub === OPS.curveTo2 || sub === OPS.curveTo3) {
                    k += 2; cx = argsArr[k++]; cy = argsArr[k++];
                } else if (sub === OPS.closePath) {
                    addSegment(cx, cy, sx, sy);
                    cx = sx; cy = sy;
                } else if (sub === OPS.rectangle) {
                    const rx = argsArr[k++], ry = argsArr[k++], rw = argsArr[k++], rh = argsArr[k++];
                    addRect(rx, ry, rw, rh);
                }
            }
        }

        let curX = 0, curY = 0;
        const fnLen = opList.fnArray.length;
        for (let i = 0; i < fnLen; i++) {
            const fn = opList.fnArray[i];
            const args = opList.argsArray[i];
            if (fn === OPS.save) {
                stack.push(ctm.slice());
            } else if (fn === OPS.restore) {
                if (stack.length) ctm = stack.pop();
            } else if (fn === OPS.transform && args && args.length >= 6) {
                ctm = mulMatrix(ctm, args);
            } else if (fn === OPS.moveTo && args) {
                curX = args[0]; curY = args[1];
            } else if (fn === OPS.lineTo && args) {
                addSegment(curX, curY, args[0], args[1]);
                curX = args[0]; curY = args[1];
            } else if (fn === OPS.rectangle && args) {
                addRect(args[0], args[1], args[2], args[3]);
            } else if (fn === OPS.constructPath && args) {
                walkConstructPath(args[0], args[1]);
            } else if (
                fn === OPS.paintImageXObject ||
                fn === OPS.paintInlineImageXObject ||
                fn === OPS.paintImageMaskXObject ||
                fn === OPS.paintImageXObjectRepeat
            ) {
                hasImages = true;
                if (opts.includeImages !== false) {
                    const p00 = applyPoint(vp.transform, ...applyPoint(ctm, 0, 0));
                    const p10 = applyPoint(vp.transform, ...applyPoint(ctm, 1, 0));
                    const p01 = applyPoint(vp.transform, ...applyPoint(ctm, 0, 1));
                    const p11 = applyPoint(vp.transform, ...applyPoint(ctm, 1, 1));
                    const xs = [p00[0], p10[0], p01[0], p11[0]];
                    const ys = [p00[1], p10[1], p01[1], p11[1]];
                    const x0 = Math.min(...xs), x1 = Math.max(...xs);
                    const y0 = Math.min(...ys), y1 = Math.max(...ys);
                    const wPt = x1 - x0, hPt = y1 - y0;
                    if (wPt >= 16 && hPt >= 16) {
                        rawImages.push({
                            kind: fn === OPS.paintInlineImageXObject ? 'inline' : 'xobj',
                            objId: fn === OPS.paintInlineImageXObject ? null : args?.[0],
                            inlineObj: fn === OPS.paintInlineImageXObject ? args?.[0] : null,
                            x0, y0, x1, y1, wPt, hPt
                        });
                    }
                }
            }
        }

        return { hLines, vLines, rawImages, hasImages };
    }

    async function resolvePageImages(page, rawImages, canvasFactory, vp) {
        const out = [];
        const seen = new Set();
        for (const item of rawImages) {
            // Skip likely full-page scanner backdrops (>= 90% width & height of page)
            if (item.wPt > vp.width * 0.90 && item.hPt > vp.height * 0.90) continue;
            const key = `${Math.round(item.x0)}_${Math.round(item.y0)}_${Math.round(item.wPt)}_${item.objId || 'in'}`;
            if (seen.has(key)) continue;
            seen.add(key);

            let imgObj = item.inlineObj;
            if (!imgObj && item.objId) {
                try {
                    if (page.objs.has(item.objId)) {
                        imgObj = page.objs.get(item.objId);
                    } else if (page.commonObjs.has(item.objId)) {
                        imgObj = page.commonObjs.get(item.objId);
                    } else {
                        imgObj = await new Promise((resolve) => {
                            const timer = setTimeout(() => resolve(null), 1200);
                            try {
                                page.objs.get(item.objId, (data) => {
                                    clearTimeout(timer);
                                    resolve(data || null);
                                });
                            } catch (_) {
                                clearTimeout(timer);
                                resolve(null);
                            }
                        });
                    }
                } catch (_) {
                    imgObj = null;
                }
            }
            const encoded = await extractImageObjectPng(imgObj, canvasFactory);
            if (encoded && encoded.png) {
                out.push({
                    type: 'image',
                    x0: item.x0,
                    y0: item.y0,
                    x1: item.x1,
                    y1: item.y1,
                    wPt: item.wPt,
                    hPt: item.hPt,
                    png: encoded.png
                });
            }
            if (out.length >= 24) break;
        }
        return out;
    }

    async function extractDigitalPage(pdfjsLib, page, pageIndex, canvasFactory, opts) {
        const vp = page.getViewport({ scale: 1 });
        const pm = {
            pageIndex,
            widthPt: vp.width,
            heightPt: vp.height,
            landscape: vp.width > vp.height,
            runs: [],
            chars: 0,
            ocr: false,
            ocrWords: 0,
            ocrLowConfCount: 0,
            droppedWatermarks: 0,
            hLines: [],
            vLines: [],
            images: [],
            hasImages: false,
            linkRects: []
        };

        // 1. Annotations (external URLs / mailto links)
        try {
            const anns = await page.getAnnotations({ intent: 'display' });
            for (const ann of anns || []) {
                if (ann.subtype === 'Link' && isSafeUrl(ann.url) && Array.isArray(ann.rect) && ann.rect.length === 4) {
                    const p1 = applyPoint(vp.transform, ann.rect[0], ann.rect[1]);
                    const p2 = applyPoint(vp.transform, ann.rect[2], ann.rect[3]);
                    pm.linkRects.push({
                        url: ann.url.trim(),
                        x0: Math.min(p1[0], p2[0]),
                        y0: Math.min(p1[1], p2[1]),
                        x1: Math.max(p1[0], p2[0]),
                        y1: Math.max(p1[1], p2[1])
                    });
                }
            }
        } catch (_) {}

        // 2. Operator List (table grid segments + embedded raster images)
        try {
            const opList = await page.getOperatorList();
            const decoded = decodePageOperators(pdfjsLib, opList, vp, page, canvasFactory, opts);
            pm.hLines = decoded.hLines;
            pm.vLines = decoded.vLines;
            pm.hasImages = decoded.hasImages;
            if (opts.includeImages !== false && decoded.rawImages.length) {
                pm.images = await resolvePageImages(page, decoded.rawImages, canvasFactory, vp);
            }
        } catch (_) {}

        // 3. Text layer Extraction
        const tc = await page.getTextContent({ includeMarkedContent: false });
        const styles = tc.styles || {};

        for (const item of tc.items || []) {
            if (!item || typeof item.str !== 'string') continue;
            const s = cleanText(item.str);
            if (!s) continue;

            const m = mulMatrix(vp.transform, item.transform);
            // Visual angle relative to upright horizontal reading axis
            const angleRad = Math.atan2(m[1], m[0]);
            const angleDeg = (angleRad * 180) / Math.PI;
            const absAngleMod90 = Math.abs(Math.abs(angleDeg) % 90);
            const isDiagonal = absAngleMod90 > 8 && absAngleMod90 < 82;

            const scaleX = Math.hypot(m[0], m[1]);
            const scaleY = Math.hypot(m[2], m[3]);
            const size = clamp(r05(Math.max(scaleY, scaleX, item.height || 10)), 5, 160);

            // Detect diagonal watermarks (e.g. "DRAFT", "CONFIDENTIAL") or giant rotated stamps
            if (opts.dropWatermarks !== false && ((isDiagonal && size >= 18) || (Math.abs(angleDeg) > 15 && size >= 44))) {
                pm.droppedWatermarks += 1;
                continue;
            }
            // Skip vertically sideways labels outside tables if purely tilted
            if (isDiagonal && s.trim().length > 0 && size >= 22) {
                pm.droppedWatermarks += 1;
                continue;
            }

            const vx = m[4];
            const vy = m[5]; // Visual baseline Y from top edge
            const w = item.width > 0 ? item.width : s.length * size * 0.45;
            const cy = vy - size * 0.35;

            // Drop synthetic wide flex/gap spacer items injected by PDF generators so true tab stops & columns stay intact
            if (!s.trim() && (w >= size * 1.4 || w <= 0)) {
                continue;
            }

            const st = styles[item.fontName] || {};
            let commonFont = null;
            try {
                if (item.fontName && page.commonObjs && page.commonObjs.has(item.fontName)) {
                    commonFont = page.commonObjs.get(item.fontName);
                }
            } catch (_) {}
            const fontMeta = `${item.fontName || ''} ${st.fontFamily || ''} ${commonFont?.name || ''}`;
            const bold = Boolean(commonFont?.bold) || /bold|black|heavy|semibold|demi|700|800|900/i.test(fontMeta);
            const italic = Boolean(commonFont?.italic) || /italic|oblique|slant/i.test(fontMeta);
            const mono = /mono|courier|consolas|menlo|code|fixed/i.test(fontMeta);

            let link = null;
            const midX = vx + w * 0.5;
            for (const lr of pm.linkRects) {
                if (midX >= lr.x0 - 3 && midX <= lr.x1 + 3 && cy >= lr.y0 - 3 && cy <= lr.y1 + 3) {
                    link = lr.url;
                    break;
                }
            }

            pm.runs.push({
                s,
                x0: vx,
                x1: vx + w,
                y: vy,
                topY: vy - size * 0.85,
                size,
                bold,
                italic,
                mono,
                link,
                hasEOL: Boolean(item.hasEOL),
                sp: null,
                highlight: null
            });
            pm.chars += s.replace(/\s+/g, '').length;
        }

        return pm;
    }

    /* ==================== OCR PASS (SCANNED PAGES) ==================== */

    function collectOcrLines(res) {
        if (Array.isArray(res?.lines) && res.lines.length) return res.lines;
        const lines = [];
        for (const blk of res?.blocks || []) {
            for (const p of blk.paragraphs || []) {
                for (const ln of p.lines || []) {
                    lines.push(ln);
                }
            }
        }
        return lines;
    }

    function enhanceScanImageData(canvas, ctx) {
        const w = canvas.width, h = canvas.height;
        if (!w || !h) return;
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        // Mild local contrast boost + light greyscale smoothing
        for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const boosted = clamp(((lum - 128) * 1.18) + 128, 0, 255);
            d[i] = boosted;
            d[i + 1] = boosted;
            d[i + 2] = boosted;
        }
        ctx.putImageData(imgData, 0, 0);
    }

    async function runOcrOnPage(page, pm, tesseractWorker, canvasFactory, opts) {
        const baseVp = page.getViewport({ scale: 1 });
        const desiredScale = opts.ocrScale ?? 2.0;
        const pixelCountAtDesired = baseVp.width * baseVp.height * desiredScale * desiredScale;
        const safeScale = pixelCountAtDesired > MAX_CANVAS_PIXELS
            ? Math.sqrt(MAX_CANVAS_PIXELS / Math.max(1, baseVp.width * baseVp.height)) * 0.96
            : desiredScale;

        const vp = page.getViewport({ scale: safeScale });
        const cObj = canvasFactory.create(vp.width, vp.height);
        let res;
        try {
            cObj.context.fillStyle = '#ffffff';
            cObj.context.fillRect(0, 0, cObj.canvas.width, cObj.canvas.height);
            await page.render({ canvasContext: cObj.context, viewport: vp, canvasFactory }).promise;
            enhanceScanImageData(cObj.canvas, cObj.context);

            const pngBytes = await canvasToPngBytes(cObj.canvas);
            const blob = new Blob([pngBytes], { type: 'image/png' });
            const out = await tesseractWorker.recognize(blob, {}, { blocks: true, text: true });
            res = out?.data || out;
        } finally {
            var PW = cObj.canvas ? cObj.canvas.width : vp.width;
            canvasFactory.destroy(cObj);
        }

        const rawLines = collectOcrLines(res);
        const k = 1 / safeScale;
        const minConf = opts.ocrMinConfidence ?? 65;

        // Pass 1: filter specks, stray marks, and extreme page-edge debris; measure ascender height
        const prepared = [];
        for (const ln of rawLines) {
            const rawWords = (ln.words && ln.words.length)
                ? ln.words
                : [{ text: ln.text, bbox: ln.bbox, confidence: ln.confidence, conf: ln.confidence }];

            const words = rawWords.filter((w, wIdx) => {
                const t = cleanText(w.text).trim();
                if (!t || !w.bbox) return false;
                const bw = w.bbox.x1 - w.bbox.x0;
                const bh = w.bbox.y1 - w.bbox.y0;
                const conf = typeof w.confidence === 'number' ? w.confidence : (typeof w.conf === 'number' ? w.conf : 100);
                const isLeadBullet = wIdx === 0 && /^[•●◦▪»*-]$/.test(t);
                if (isLeadBullet && conf >= 25) return true;
                const hasAlnum = /[\p{L}\p{N}]/u.test(t);
                if (!hasAlnum && (conf < 80 || t.length > 2)) return false;
                if (conf < 40 && t.length <= 3) return false;
                if (bw < bh * 0.18 && conf < 90) return false;
                if ((w.bbox.x0 < PW * 0.02 || w.bbox.x1 > PW * 0.985) && conf < 70) return false;
                return true;
            });
            if (!words.length) continue;

            const y0 = Math.min(...words.map((w) => w.bbox.y0));
            const y1 = Math.max(...words.map((w) => w.bbox.y1));
            const basePx = ln.baseline && typeof ln.baseline.y0 === 'number'
                ? ln.baseline.y0
                : (typeof ln.baseline === 'number' ? ln.baseline : (y1 - (y1 - y0) * 0.22));
            const validBase = (basePx > y0 && basePx <= y1 + (y1 - y0) * 0.35) ? basePx : (y1 - (y1 - y0) * 0.22);
            const ascPt = Math.max(4, (validBase - y0) * k);
            const estSize = clamp(r05(ascPt * 1.32), 7, 72);
            const chars = words.reduce((acc, w) => acc + cleanText(w.text).trim().length, 0);
            prepared.push({ words, baseY: validBase * k, estSize, chars });
        }

        // Pass 2: Snap font sizes near the page's body font size so paragraphs keep one uniform size
        const sizeBuckets = new Map();
        for (const p of prepared) {
            sizeBuckets.set(p.estSize, (sizeBuckets.get(p.estSize) || 0) + p.chars);
        }
        let pageBodySize = 11;
        let bestWeight = -1;
        for (const [sz, wt] of sizeBuckets.entries()) {
            if (sz >= 8 && sz <= 16 && wt > bestWeight) {
                bestWeight = wt;
                pageBodySize = sz;
            }
        }

        const runs = [];
        let ocrWordCount = 0;
        let ocrLowConf = 0;

        for (const item of prepared) {
            const finalSize = Math.abs(item.estSize - pageBodySize) <= 1.5 ? pageBodySize : item.estSize;
            for (const w of item.words) {
                const text = cleanText(w.text).trim();
                if (!text) continue;
                const conf = typeof w.confidence === 'number' ? w.confidence : (typeof w.conf === 'number' ? w.conf : 100);
                const low = /[\p{L}\p{N}]/u.test(text) && conf < minConf;
                if (low) ocrLowConf += 1;
                ocrWordCount += 1;

                const isBold = Boolean(w.is_bold || finalSize >= pageBodySize * 1.35);
                const isItalic = Boolean(w.is_italic);
                const vx0 = w.bbox.x0 * k;
                const vx1 = w.bbox.x1 * k;

                runs.push({
                    s: text,
                    x0: vx0,
                    x1: vx1,
                    y: item.baseY,
                    topY: w.bbox.y0 * k,
                    size: finalSize,
                    bold: isBold,
                    italic: isItalic,
                    mono: Boolean(w.is_monospace),
                    link: null,
                    hasEOL: false,
                    sp: true, // OCR tokens always expect spaces where separated horizontally
                    highlight: (low && opts.highlightOcrLowConf !== false) ? 'yellow' : null
                });
            }
        }

        pm.runs = runs;
        pm.chars = runs.reduce((a, r) => a + r.s.length, 0);
        pm.ocr = true;
        pm.ocrWords = ocrWordCount;
        pm.ocrLowConfCount = ocrLowConf;
        // Scanned page images aren't re-embedded as redundant full-page photos
        pm.images = [];
    }

    /* ==================== LAYOUT ANALYSIS (TABLES, COLUMNS, LINES, PARAGRAPHS) ==================== */

    function clusterCoords(vals, tol) {
        if (!vals.length) return [];
        const sorted = vals.slice().sort((a, b) => a - b);
        const groups = [[sorted[0]]];
        for (let i = 1; i < sorted.length; i++) {
            const cur = groups[groups.length - 1];
            if (sorted[i] - cur[cur.length - 1] <= tol) cur.push(sorted[i]);
            else groups.push([sorted[i]]);
        }
        return groups.map(g => g.reduce((a, b) => a + b, 0) / g.length);
    }

    function hasHorizontalSegmentAt(hLines, y, xStart, xEnd, tol = 5.5) {
        const span = Math.max(1, xEnd - xStart);
        let covered = 0;
        for (const seg of hLines) {
            if (Math.abs(seg.y - y) <= tol) {
                const lo = Math.max(xStart, seg.x0);
                const hi = Math.min(xEnd, seg.x1);
                if (hi > lo) covered += (hi - lo);
            }
        }
        return covered >= span * 0.65;
    }

    function hasVerticalSegmentAt(vLines, x, yStart, yEnd, tol = 5.5) {
        const span = Math.max(1, yEnd - yStart);
        let covered = 0;
        for (const seg of vLines) {
            if (Math.abs(seg.x - x) <= tol) {
                const lo = Math.max(yStart, seg.y0);
                const hi = Math.min(yEnd, seg.y1);
                if (hi > lo) covered += (hi - lo);
            }
        }
        return covered >= span * 0.65;
    }

    function detectVectorTables(pm) {
        if (!pm.hLines.length || !pm.vLines.length) return [];
        const ys = clusterCoords(pm.hLines.map(l => l.y), 5.0);
        const xs = clusterCoords(pm.vLines.map(l => l.x), 5.0);
        if (xs.length < 3 || ys.length < 3) return [];

        // Verify intersections exist across a connected grid region & prune double-stroke sliver gaps
        const validXs = xs.filter(x => pm.vLines.some(v => Math.abs(v.x - x) <= 5.5 && (v.y1 - v.y0) >= 12));
        const validYs = ys.filter(y => pm.hLines.some(h => Math.abs(h.y - y) <= 5.5 && (h.x1 - h.x0) >= 24));
        if (validXs.length < 3 || validYs.length < 3) return [];

        // Split into vertically contiguous table clusters
        const yClusters = [];
        let curY = [validYs[0]];
        for (let r = 1; r < validYs.length; r++) {
            const yPrev = curY[curY.length - 1];
            const yNext = validYs[r];
            if (yNext - yPrev < 8) {
                // Merge double-stroke border lines cleanly
                curY[curY.length - 1] = (yPrev + yNext) / 2;
                continue;
            }
            const linked = validXs.some(x => hasVerticalSegmentAt(pm.vLines, x, yPrev, yNext));
            if (linked && (yNext - yPrev) < 180) {
                curY.push(yNext);
            } else {
                if (curY.length >= 3) yClusters.push(curY);
                curY = [yNext];
            }
        }
        if (curY.length >= 3) yClusters.push(curY);

        const tables = [];
        for (const rowYs of yClusters) {
            const top = rowYs[0], bot = rowYs[rowYs.length - 1];
            const rawColXs = validXs.filter(x =>
                pm.vLines.some(v => Math.abs(v.x - x) <= 5.5 && Math.min(v.y1, bot) - Math.max(v.y0, top) > 8)
            );
            const colXs = [];
            for (const x of rawColXs) {
                if (!colXs.length || x - colXs[colXs.length - 1] >= 12) colXs.push(x);
                else colXs[colXs.length - 1] = (colXs[colXs.length - 1] + x) / 2;
            }
            if (colXs.length < 3) continue;

            const nRows = rowYs.length - 1;
            const nCols = colXs.length - 1;
            const grid = Array.from({ length: nRows }, () => Array(nCols).fill(null));
            const tableY0 = top, tableY1 = bot;
            const tableX0 = colXs[0], tableX1 = colXs[nCols];

            for (let r = 0; r < nRows; r++) {
                for (let c = 0; c < nCols; c++) {
                    if (grid[r][c]) continue; // Covered by prior colspan/rowspan

                    let colSpan = 1;
                    while (c + colSpan < nCols && !hasVerticalSegmentAt(pm.vLines, colXs[c + colSpan], rowYs[r], rowYs[r + 1])) {
                        colSpan++;
                    }
                    let rowSpan = 1;
                    while (r + rowSpan < nRows && !hasHorizontalSegmentAt(pm.hLines, rowYs[r + rowSpan], colXs[c], colXs[c + colSpan])) {
                        rowSpan++;
                    }

                    const cx0 = colXs[c], cx1 = colXs[c + colSpan];
                    const cy0 = rowYs[r], cy1 = rowYs[r + rowSpan];
                    const cellRuns = pm.runs.filter(run => {
                        const midX = (run.x0 + run.x1) / 2;
                        const midY = run.y - run.size * 0.3;
                        return midX >= cx0 - 2 && midX <= cx1 + 2 && midY >= cy0 - 2 && midY <= cy1 + 2;
                    });

                    const cellObj = {
                        row: r,
                        col: c,
                        colSpan,
                        rowSpan,
                        vMerge: rowSpan > 1 ? 'restart' : null,
                        x0: cx0,
                        x1: cx1,
                        runs: cellRuns
                    };
                    grid[r][c] = cellObj;

                    for (let dr = 0; dr < rowSpan; dr++) {
                        for (let dc = 0; dc < colSpan; dc++) {
                            if (dr === 0 && dc === 0) continue;
                            if (dc > 0 && dr === 0) {
                                grid[r][c + dc] = { spannedByCol: true };
                            } else if (dr > 0 && dc === 0) {
                                grid[r + dr][c] = {
                                    row: r + dr,
                                    col: c,
                                    colSpan,
                                    rowSpan: 0,
                                    vMerge: 'continue',
                                    runs: []
                                };
                            } else {
                                grid[r + dr][c + dc] = { spannedByCol: true };
                            }
                        }
                    }
                }
            }

            const totalCellChars = grid.flat().reduce((acc, cell) => {
                if (!cell || !cell.runs) return acc;
                return acc + cell.runs.reduce((a, r) => a + r.s.length, 0);
            }, 0);
            if (totalCellChars > 0) {
                tables.push({
                    type: 'table',
                    x0: tableX0,
                    x1: tableX1,
                    y0: tableY0,
                    y1: tableY1,
                    colWidthsPt: colXs.slice(0, -1).map((x, idx) => colXs[idx + 1] - x),
                    grid
                });
            }
        }
        return tables;
    }

    /**
     * Heuristic whitespace table detector for OCR/scanned or borderless tables (>= 3 rows, >= 2 aligned columns).
     */
    function detectBorderlessOcrTables(lines) {
        const candidates = [];
        for (let i = 0; i < lines.length; i++) {
            const chunks = splitLineChunksByGaps(lines[i], 14);
            if (chunks.length >= 3) {
                candidates.push({ lineIdx: i, line: lines[i], chunks });
            }
        }
        if (candidates.length < 2) return [];

        const groups = [];
        let cur = [candidates[0]];
        for (let i = 1; i < candidates.length; i++) {
            const prev = cur[cur.length - 1];
            const next = candidates[i];
            if (next.lineIdx - prev.lineIdx <= 2 && next.chunks.length === prev.chunks.length &&
                (next.line.y - prev.line.y) < prev.line.size * 3.0) {
                cur.push(next);
            } else {
                if (cur.length >= 2) groups.push(cur);
                cur = [next];
            }
        }
        if (cur.length >= 2) groups.push(cur);

        return groups.map(grp => {
            const nCols = grp[0].chunks.length;
            const colStarts = Array.from({ length: nCols }, (_, c) => Math.min(...grp.map(row => row.chunks[c].x0)));
            const colEnds = Array.from({ length: nCols }, (_, c) => Math.max(...grp.map(row => row.chunks[c].x1)));
            const colWidthsPt = colEnds.map((end, c) => {
                const nextStart = c + 1 < nCols ? colStarts[c + 1] : end + 10;
                return Math.max(40, ((nextStart + end) / 2) - (c === 0 ? colStarts[0] : (colStarts[c] + colEnds[c - 1]) / 2));
            });

            const grid = grp.map((row, r) => row.chunks.map((ch, c) => ({
                row: r,
                col: c,
                colSpan: 1,
                rowSpan: 1,
                vMerge: null,
                runs: ch.runs
            })));

            return {
                type: 'table',
                lineIndices: new Set(grp.map(g => g.lineIdx)),
                y0: grp[0].line.y - grp[0].line.size,
                y1: grp[grp.length - 1].line.y,
                x0: colStarts[0],
                x1: colEnds[nCols - 1],
                colWidthsPt,
                grid
            };
        });
    }

    function splitLineChunksByGaps(line, minGap = 14) {
        const runs = line.runs.slice().sort((a, b) => a.x0 - b.x0);
        if (!runs.length) return [];
        const chunks = [{ x0: runs[0].x0, x1: runs[0].x1, runs: [runs[0]] }];
        for (let i = 1; i < runs.length; i++) {
            const prev = chunks[chunks.length - 1];
            const r = runs[i];
            if (r.x0 - prev.x1 >= minGap) {
                chunks.push({ x0: r.x0, x1: r.x1, runs: [r] });
            } else {
                prev.runs.push(r);
                prev.x1 = Math.max(prev.x1, r.x1);
            }
        }
        return chunks;
    }

    /**
     * Cluster runs on visual baseline Y while keeping superscripts and subscripts on the same line.
     */
    function buildVisualLines(runs) {
        if (!runs || !runs.length) return [];
        // Sort primarily top-to-bottom, with minor X tie-break
        const sorted = runs.slice().sort((a, b) => (Math.abs(a.y - b.y) < 1.5 ? a.x0 - b.x0 : a.y - b.y));
        const clusters = [];

        for (const r of sorted) {
            let bestCluster = null;
            let bestDist = Infinity;

            // Search recent clusters first for matching visual baseline
            for (let i = clusters.length - 1; i >= Math.max(0, clusters.length - 16); i--) {
                const c = clusters[i];
                const tol = Math.max(c.mainSize, r.size) * 0.48;
                const dy = r.y - c.baseY;
                // Normal baseline match
                if (Math.abs(dy) <= tol && Math.abs(dy) < bestDist) {
                    bestDist = Math.abs(dy);
                    bestCluster = c;
                    continue;
                }
                // Check inline superscript / subscript belonging to this baseline
                if (r.size <= c.mainSize * 0.86) {
                    const supDist = c.baseY - r.y; // positive if higher than baseline
                    const subDist = r.y - c.baseY; // positive if lower than baseline
                    const inlineHoriz = c.runs.some(cr =>
                        Math.abs(r.x0 - cr.x1) <= c.mainSize * 1.4 || Math.abs(cr.x0 - r.x1) <= c.mainSize * 1.4
                    );
                    if (inlineHoriz && ((supDist > 0 && supDist <= c.mainSize * 0.85) || (subDist > 0 && subDist <= c.mainSize * 0.45))) {
                        if (Math.abs(dy) < bestDist) {
                            bestDist = Math.abs(dy) * 0.5;
                            bestCluster = c;
                        }
                    }
                }
            }

            if (bestCluster) {
                bestCluster.runs.push(r);
                if (r.size >= bestCluster.mainSize * 0.88) {
                    const prevCount = bestCluster.mainCount;
                    bestCluster.baseY = (bestCluster.baseY * prevCount + r.y) / (prevCount + 1);
                    bestCluster.mainSize = Math.max(bestCluster.mainSize, r.size);
                    bestCluster.mainCount += 1;
                }
            } else {
                clusters.push({
                    baseY: r.y,
                    mainSize: r.size,
                    mainCount: 1,
                    runs: [r]
                });
            }
        }

        // Normalize each line: sort runs left-to-right, tag super/subscript, insert spaces & tabs
        return clusters
            .sort((a, b) => a.baseY - b.baseY)
            .map((c) => finalizeLineTokens(c));
    }

    function finalizeLineTokens(cluster) {
        const sorted = cluster.runs.slice().sort((a, b) => a.x0 - b.x0);
        // Compute line dominant body font size (longest char run)
        let dominantSize = cluster.mainSize;
        let maxLen = -1;
        for (const r of sorted) {
            const len = r.s.trim().length;
            if (len > maxLen) {
                maxLen = len;
                dominantSize = r.size;
            }
        }
        const mainRuns = sorted.filter(r => r.size >= dominantSize * 0.88);
        const trueBaseY = mainRuns.length ? median(mainRuns.map(r => r.y)) : cluster.baseY;

        const outRuns = [];
        for (let i = 0; i < sorted.length; i++) {
            const r = sorted[i];
            let vertAlign = null;
            if (r.size <= dominantSize * 0.86) {
                const dy = r.y - trueBaseY;
                if (dy < -dominantSize * 0.16) vertAlign = 'superscript';
                else if (dy > dominantSize * 0.12) vertAlign = 'subscript';
            }

            if (i > 0) {
                const prev = sorted[i - 1];
                const gap = r.x0 - prev.x1;
                const prevEndsSpace = /\s$/.test(prev.s);
                const nextStartsSpace = /^\s/.test(r.s);
                const prevVert = outRuns[outRuns.length - 1]?.vertAlign;

                // Large horizontal gap between 2 chunks on same line -> Tab stop!
                if (gap >= dominantSize * 2.4 && prev.s.trim() && r.s.trim()) {
                    outRuns.push({ tab: true, s: '\t', size: dominantSize, gapX1: r.x1 });
                } else if (!prevEndsSpace && !nextStartsSpace && gap >= Math.max(dominantSize * 0.16, 1.3)) {
                    outRuns.push({
                        s: ' ',
                        size: dominantSize,
                        bold: false,
                        italic: false,
                        mono: false,
                        link: (prev.link && prev.link === r.link) ? prev.link : null
                    });
                } else if (prev.sp === true && !prevEndsSpace && !nextStartsSpace && !vertAlign && !prevVert) {
                    // OCR word separator
                    outRuns.push({ s: ' ', size: dominantSize, bold: false, italic: false, mono: false, link: null });
                }
            }

            outRuns.push({
                s: r.s,
                size: r.size,
                bold: r.bold,
                italic: r.italic,
                mono: r.mono,
                link: r.link,
                highlight: r.highlight,
                vertAlign
            });
        }

        const x0 = Math.min(...sorted.map(r => r.x0));
        const x1 = Math.max(...sorted.map(r => r.x1));
        const text = outRuns.map(r => r.s).join('');
        const allBold = outRuns.filter(r => r.s.trim()).every(r => r.bold);
        const hasTabs = outRuns.some(r => r.tab);

        return {
            y: trueBaseY,
            topY: Math.min(...sorted.map(r => r.topY)),
            x0,
            x1,
            size: dominantSize,
            runs: outRuns,
            text,
            allBold,
            hasTabs
        };
    }

    /**
     * Recursive/Band XY-cut column reader: finds true 2-column zones while leaving tab-aligned single lines untouched.
     */
    function orderZoneLines(lines, pageWidth) {
        if (lines.length < 4) return lines;
        const leftMid = pageWidth * 0.35;
        const rightMid = pageWidth * 0.65;
        // Look for a strong continuous vertical gutter near middle of page
        let bestGutterX = null;
        let bestColumnScore = 0;

        for (let gx = leftMid; gx <= rightMid; gx += 6) {
            let crossingCount = 0;
            let leftCount = 0;
            let rightCount = 0;
            for (const ln of lines) {
                // Skip centered headings / full-width titles when measuring body column splits
                if (ln.x0 < gx - 6 && ln.x1 > gx + 6) {
                    const chunks = splitLineChunksByGaps(ln, 14);
                    const crossesSolid = chunks.some(ch => ch.x0 < gx - 6 && ch.x1 > gx + 6);
                    if (crossesSolid) crossingCount++;
                    else {
                        leftCount++;
                        rightCount++;
                    }
                } else if (ln.x1 <= gx + 4) {
                    leftCount++;
                } else if (ln.x0 >= gx - 4) {
                    rightCount++;
                }
            }
            if (leftCount >= 3 && rightCount >= 3 && crossingCount <= Math.max(1, Math.floor(lines.length * 0.2))) {
                const score = Math.min(leftCount, rightCount) * 2 - crossingCount * 3;
                if (score > bestColumnScore) {
                    bestColumnScore = score;
                    bestGutterX = gx;
                }
            }
        }

        if (bestGutterX == null || bestColumnScore < 4) return lines;

        // Partition lines into: top full-width banner, column bands (split Left then Right), bottom full-width
        const ordered = [];
        let leftBuf = [];
        let rightBuf = [];

        const flushCols = () => {
            if (leftBuf.length) { ordered.push(...leftBuf); leftBuf = []; }
            if (rightBuf.length) { ordered.push(...rightBuf); rightBuf = []; }
        };

        for (const ln of lines) {
            const chunks = splitLineChunksByGaps(ln, 14);
            const crosses = chunks.some(ch => ch.x0 < bestGutterX - 8 && ch.x1 > bestGutterX + 8);
            if (crosses) {
                flushCols();
                ordered.push(ln);
                continue;
            }
            if (chunks.length >= 2 && chunks[0].x1 <= bestGutterX + 6 && chunks[chunks.length - 1].x0 >= bestGutterX - 6) {
                // True 2-column prose line (left chunk + right chunk spanning across gutter): split into left & right lines!
                const lRuns = chunks.filter(c => c.x1 <= bestGutterX + 6).flatMap(c => c.runs);
                const rRuns = chunks.filter(c => c.x0 >= bestGutterX - 6).flatMap(c => c.runs);
                if (lRuns.length && rRuns.length && (rRuns[rRuns.length - 1].x1 - rRuns[0].x0) > pageWidth * 0.16) {
                    leftBuf.push(finalizeLineTokens({ baseY: ln.y, mainSize: ln.size, mainCount: lRuns.length, runs: lRuns }));
                    rightBuf.push(finalizeLineTokens({ baseY: ln.y, mainSize: ln.size, mainCount: rRuns.length, runs: rRuns }));
                    continue;
                }
            }
            if (ln.x1 <= bestGutterX + 12) {
                leftBuf.push(ln);
            } else if (ln.x0 >= bestGutterX - 12) {
                rightBuf.push(ln);
            } else {
                flushCols();
                ordered.push(ln);
            }
        }
        flushCols();
        return ordered;
    }

    function detectBodyFontSize(pages) {
        const weights = new Map();
        for (const pm of pages) {
            for (const r of pm.runs) {
                const len = r.s.trim().length;
                if (!len) continue;
                const sz = r05(r.size);
                if (sz >= 7 && sz <= 18) {
                    weights.set(sz, (weights.get(sz) || 0) + len);
                }
            }
        }
        let bestSize = 11, bestWt = -1;
        for (const [sz, wt] of weights.entries()) {
            if (wt > bestWt) { bestWt = wt; bestSize = sz; }
        }
        return bestSize;
    }

    const BULLET_RE = /^([•●◦▪▸►‣»]|[-–—*]\s+)\s*/;
    const NUMBERED_RE = /^(\d{1,3}[.)]|\([a-zA-Z0-9]{1,3}\))\s+/;
    const SECTION_NUM_HEADING_RE = /^\d+(?:\.\d+)*\.\s+\S/;

    function trimLeadingFromRuns(runs, charCount) {
        let rem = charCount;
        const out = [];
        for (const r of runs) {
            if (rem <= 0) {
                out.push({ ...r });
                continue;
            }
            if (r.s.length <= rem) {
                rem -= r.s.length;
                continue;
            }
            out.push({ ...r, s: r.s.slice(rem) });
            rem = 0;
        }
        return out;
    }

    function classifyLineAlignment(ln, contentLeft, contentRight, pageMid) {
        const width = ln.x1 - ln.x0;
        const contentW = Math.max(100, contentRight - contentLeft);
        if (ln.hasTabs) return 'LEFT';
        const lineMid = (ln.x0 + ln.x1) / 2;
        if (width < contentW * 0.78 && Math.abs(lineMid - pageMid) <= 14 && ln.x0 > contentLeft + 24) {
            return 'CENTER';
        }
        if (ln.x0 > pageMid + 10 && Math.abs(ln.x1 - contentRight) <= 16) {
            return 'RIGHT';
        }
        return 'LEFT';
    }

    function assembleBlockParagraphs(lines, bodySize, pageWidth, contentLeft, contentRight, pageBreakBeforeFlag) {
        const blocks = [];
        if (!lines.length) return blocks;
        const pageMid = (contentLeft + contentRight) / 2;
        const contentW = Math.max(120, contentRight - contentLeft);
        let firstAssigned = false;

        function classifyHeadingStyle(ln) {
            const txt = ln.text.trim();
            if (!txt || txt.length > 95) return null;
            if (ln.size >= bodySize * 1.65) return 'Heading 1';
            if (ln.size >= bodySize * 1.32) return 'Heading 2';
            if (ln.size >= bodySize * 1.14 || (ln.allBold && txt.length <= 58 && !ln.hasTabs && !/[.,;]$/.test(txt))) {
                return 'Heading 3';
            }
            return null;
        }

        function createParagraphFromLines(groupLines) {
            const first = groupLines[0];
            const txt0 = first.text.trim();
            let style = classifyHeadingStyle(first);
            let listType = null;
            let numId = null;

            let mergedRuns = [];
            for (let i = 0; i < groupLines.length; i++) {
                const gl = groupLines[i];
                let lineRuns = gl.runs.slice();
                if (i === 0 && !style) {
                    const bm = gl.text.match(BULLET_RE);
                    if (bm) {
                        style = 'List Paragraph';
                        listType = 'bullet';
                        numId = 1;
                        lineRuns = trimLeadingFromRuns(lineRuns, bm[0].length);
                    } else if (!SECTION_NUM_HEADING_RE.test(txt0)) {
                        const nm = gl.text.match(NUMBERED_RE);
                        if (nm && txt0.length < 140) {
                            style = 'List Paragraph';
                            listType = 'number';
                            numId = 2;
                            lineRuns = trimLeadingFromRuns(lineRuns, nm[0].length);
                        }
                    }
                }
                if (i > 0) {
                    mergedRuns.push({ s: ' ', size: bodySize });
                }
                mergedRuns.push(...lineRuns);
            }

            if (!style) style = 'Normal';

            let align = classifyLineAlignment(first, contentLeft, contentRight, pageMid);
            if (groupLines.length >= 2 && align === 'LEFT' && !listType && !style.startsWith('Heading')) {
                const nonLast = groupLines.slice(0, -1);
                const flushLeft = nonLast.every(l => Math.abs(l.x0 - first.x0) <= 6);
                const rightTarget = Math.max(...nonLast.map(l => l.x1));
                const flushRight = nonLast.every(l => Math.abs(l.x1 - rightTarget) <= 10) && rightTarget >= contentLeft + contentW * 0.72;
                if (flushLeft && flushRight) align = 'JUSTIFY';
            }

            // Detect block indent (e.g. blockquote)
            const indentLeftTwips = (!style.startsWith('Heading') && !listType && align === 'LEFT' && first.x0 > contentLeft + 20)
                ? Math.min(1440, Math.round((first.x0 - contentLeft) * 20))
                : 0;

            const hasTabs = mergedRuns.some(r => r.tab);
            const block = {
                type: 'paragraph',
                style,
                listType,
                numId,
                align: align === 'LEFT' ? null : align,
                indentLeftTwips,
                tabRightPosTwips: hasTabs ? Math.max(4320, Math.round((contentRight - contentLeft) * 20)) : null,
                pageBreakBefore: Boolean(pageBreakBeforeFlag && !firstAssigned),
                runs: coalesceRuns(mergedRuns),
                text: mergedRuns.map(r => r.s).join('')
            };
            firstAssigned = true;
            return block;
        }

        let buf = [lines[0]];
        for (let i = 1; i < lines.length; i++) {
            const prev = buf[buf.length - 1];
            const cur = lines[i];

            const prevHead = classifyHeadingStyle(prev);
            const curHead = classifyHeadingStyle(cur);
            const prevBullet = BULLET_RE.test(prev.text) || (!SECTION_NUM_HEADING_RE.test(prev.text) && NUMBERED_RE.test(prev.text));
            const curBullet = BULLET_RE.test(cur.text) || (!SECTION_NUM_HEADING_RE.test(cur.text) && NUMBERED_RE.test(cur.text));
            const vGap = cur.y - prev.y;
            const maxLineGap = Math.max(prev.size, bodySize) * 1.72;
            const prevAlign = classifyLineAlignment(prev, contentLeft, contentRight, pageMid);
            const curAlign = classifyLineAlignment(cur, contentLeft, contentRight, pageMid);
            const sameMargin = Math.abs(cur.x0 - buf[0].x0) <= 14;
            const prevFilled = (prev.x1 - prev.x0) >= contentW * 0.56;

            const shouldBreak =
                Boolean(prevHead || curHead || curBullet || prev.hasTabs || cur.hasTabs) ||
                prevBullet !== curBullet ||
                prevAlign !== curAlign ||
                vGap > maxLineGap ||
                !sameMargin ||
                !prevFilled;

            if (shouldBreak) {
                blocks.push(createParagraphFromLines(buf));
                buf = [cur];
            } else {
                buf.push(cur);
            }
        }
        if (buf.length) blocks.push(createParagraphFromLines(buf));
        return blocks;
    }

    function coalesceRuns(runs) {
        const merged = [];
        for (const r of runs) {
            if (!r || !r.s) continue;
            const last = merged[merged.length - 1];
            const sameProps = last &&
                !last.tab && !r.tab &&
                Boolean(last.bold) === Boolean(r.bold) &&
                Boolean(last.italic) === Boolean(r.italic) &&
                Boolean(last.mono) === Boolean(r.mono) &&
                (last.link || null) === (r.link || null) &&
                (last.highlight || null) === (r.highlight || null) &&
                (last.vertAlign || null) === (r.vertAlign || null) &&
                Math.abs((last.size || 11) - (r.size || 11)) <= 0.25;
            if (sameProps) {
                last.s += r.s;
            } else {
                merged.push({ ...r });
            }
        }
        return merged;
    }

    function buildPageFlow(pm, bodySize, isFirstPage, opts = {}) {
        // 1. Detect vector tables first (when table reconstruction is enabled)
        const tables = opts.detectTables !== false ? detectVectorTables(pm) : [];

        // Exclude runs captured inside tables from free-flow text
        const tableRegions = tables.map(t => ({ x0: t.x0 - 2, x1: t.x1 + 2, y0: t.y0 - 2, y1: t.y1 + 2 }));
        const freeRuns = pm.runs.filter(r => {
            const mx = (r.x0 + r.x1) / 2;
            const my = r.y - r.size * 0.3;
            return !tableRegions.some(tr => mx >= tr.x0 && mx <= tr.x1 && my >= tr.y0 && my <= tr.y1);
        });

        let rawLines = buildVisualLines(freeRuns);

        // 2. If no vector tables detected, check borderless / OCR tables
        let ocrTables = [];
        if (opts.detectTables !== false && !tables.length) {
            ocrTables = detectBorderlessOcrTables(rawLines);
            if (ocrTables.length) {
                const skipLineIdx = new Set();
                ocrTables.forEach(t => t.lineIndices.forEach(idx => skipLineIdx.add(idx)));
                rawLines = rawLines.filter((_, idx) => !skipLineIdx.has(idx));
            }
        }
        const allTables = tables.concat(ocrTables);

        // Determine page content margins cleanly
        const allX0 = rawLines.map(l => l.x0).concat(allTables.map(t => t.x0));
        const allX1 = rawLines.map(l => l.x1).concat(allTables.map(t => t.x1));
        const contentLeft = allX0.length ? Math.max(24, Math.min(...allX0)) : 54;
        const contentRight = allX1.length ? Math.min(pm.widthPt - 24, Math.max(...allX1)) : pm.widthPt - 54;

        // Apply XY-cut column ordering on free lines outside tables
        const orderedLines = orderZoneLines(rawLines, pm.widthPt);

        // Interleave paragraphs, tables, and embedded images in vertical visual bands
        // Split orderedLines at table/image Y thresholds
        const anchors = [
            ...allTables.map(t => ({ y: t.y0, kind: 'table', item: t })),
            ...pm.images.map(im => ({ y: im.y0, kind: 'image', item: im }))
        ].sort((a, b) => a.y - b.y);

        const elements = [];
        let cursor = 0;
        let usedPageBreak = isFirstPage; // false for p>=2 until first element emitted

        const emitLinesSlice = (slice) => {
            if (!slice.length) return;
            const blocks = assembleBlockParagraphs(slice, bodySize, pm.widthPt, contentLeft, contentRight, !usedPageBreak);
            if (blocks.length) usedPageBreak = true;
            elements.push(...blocks);
        };

        for (const anc of anchors) {
            const slice = [];
            while (cursor < orderedLines.length && orderedLines[cursor].y <= anc.y) {
                slice.push(orderedLines[cursor++]);
            }
            emitLinesSlice(slice);

            if (anc.kind === 'table') {
                const t = anc.item;
                // Format each cell's runs into clean cell paragraphs
                const builtRows = t.grid.map(rowCells => rowCells.map(cell => {
                    if (!cell || cell.spannedByCol) return cell;
                    if (cell.vMerge === 'continue') return cell;
                    const cellLines = buildVisualLines(cell.runs || []);
                    const cellText = cellLines.map(cl => cl.text.trim()).join(' ').trim();
                    const cellRuns = [];
                    cellLines.forEach((cl, idx) => {
                        if (idx > 0) cellRuns.push({ s: ' ', size: cl.size });
                        cellRuns.push(...cl.runs);
                    });
                    return {
                        ...cell,
                        text: cellText,
                        runs: coalesceRuns(cellRuns)
                    };
                }));
                elements.push({
                    type: 'table',
                    colWidthsPt: t.colWidthsPt,
                    pageBreakBefore: !usedPageBreak,
                    rows: builtRows
                });
                usedPageBreak = true;
            } else if (anc.kind === 'image') {
                elements.push({
                    type: 'image',
                    wPt: anc.item.wPt,
                    hPt: anc.item.hPt,
                    png: anc.item.png,
                    pageBreakBefore: !usedPageBreak
                });
                usedPageBreak = true;
            }
        }

        emitLinesSlice(orderedLines.slice(cursor));

        return {
            widthPt: pm.widthPt,
            heightPt: pm.heightPt,
            landscape: pm.landscape,
            elements
        };
    }

    /* ==================== OPENXML (.DOCX) ASSEMBLY ==================== */

    function buildDocxXml({ title, bodySize, pageSections }) {
        const rels = [];
        const mediaFiles = [];
        const linkRelMap = new Map();
        let nextRelId = 3; // rId1=styles, rId2=numbering

        function addHyperlinkRel(url) {
            if (linkRelMap.has(url)) return linkRelMap.get(url);
            const rId = `rId${nextRelId++}`;
            linkRelMap.set(url, rId);
            rels.push({
                id: rId,
                type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',
                target: url,
                external: true
            });
            return rId;
        }

        function addImageRel(pngBytes) {
            const idx = mediaFiles.length + 1;
            const fileName = `image${idx}.png`;
            const rId = `rId${nextRelId++}`;
            mediaFiles.push({ name: `word/media/${fileName}`, data: pngBytes });
            rels.push({
                id: rId,
                type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
                target: `media/${fileName}`,
                external: false
            });
            return { rId, docPrId: idx, fileName };
        }

        function renderRunXml(r, stylePrefix) {
            if (r.tab) return '<w:r><w:tab/></w:r>';
            const text = stripInvalidXmlChars(r.s);
            if (!text) return '';

            const szHalfPts = Math.max(10, Math.round((r.size || bodySize) * 2));
            const isHeading = stylePrefix && stylePrefix.startsWith('Heading');
            const colorHex = r.link ? '0563C1' : null;

            const rPr = [];
            if (r.mono) rPr.push('<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>');
            if (r.bold && !isHeading) rPr.push('<w:b/>');
            if (r.italic) rPr.push('<w:i/>');
            if (colorHex) rPr.push(`<w:color w:val="${colorHex}"/><w:u w:val="single"/>`);
            if (r.highlight) rPr.push(`<w:highlight w:val="${escapeXml(r.highlight)}"/>`);
            if (r.vertAlign === 'superscript' || r.vertAlign === 'subscript') {
                rPr.push(`<w:vertAlign w:val="${r.vertAlign}"/>`);
            } else if (!isHeading) {
                rPr.push(`<w:sz w:val="${szHalfPts}"/><w:szCs w:val="${szHalfPts}"/>`);
            } else {
                rPr.push(`<w:sz w:val="${szHalfPts}"/><w:szCs w:val="${szHalfPts}"/>`);
            }

            const rPrXml = rPr.length ? `<w:rPr>${rPr.join('')}</w:rPr>` : '';
            const runXml = `<w:r>${rPrXml}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;

            if (r.link && isSafeUrl(r.link)) {
                const rId = addHyperlinkRel(r.link);
                return `<w:hyperlink r:id="${rId}" w:history="1">${runXml}</w:hyperlink>`;
            }
            return runXml;
        }

        function renderParagraphXml(p, extraSectPrXml = '') {
            const styleId = (p.style || 'Normal').replace(/\s+/g, '');
            const pPr = [];
            if (styleId !== 'Normal') pPr.push(`<w:pStyle w:val="${escapeXml(styleId)}"/>`);
            if (p.pageBreakBefore) pPr.push('<w:pageBreakBefore/>');
            if (p.numId) {
                pPr.push(`<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${p.numId}"/></w:numPr>`);
            }
            if (p.align) {
                const map = { CENTER: 'center', RIGHT: 'right', JUSTIFY: 'both', LEFT: 'left' };
                const jv = map[p.align] || 'left';
                pPr.push(`<w:jc w:val="${jv}"/>`);
            }
            if (p.indentLeftTwips > 0) {
                pPr.push(`<w:ind w:left="${p.indentLeftTwips}"/>`);
            }
            if (p.tabRightPosTwips) {
                pPr.push(`<w:tabs><w:tab w:val="right" w:pos="${p.tabRightPosTwips}"/></w:tabs>`);
            }
            if (extraSectPrXml) pPr.push(extraSectPrXml);

            const pPrXml = pPr.length ? `<w:pPr>${pPr.join('')}</w:pPr>` : '';
            const runsXml = (p.runs || []).map(r => renderRunXml(r, p.style)).join('');
            return `<w:p>${pPrXml}${runsXml}</w:p>`;
        }

        function renderImageParagraphXml(im, maxWPt) {
            const media = addImageRel(im.png);
            const scaleDown = im.wPt > maxWPt ? maxWPt / im.wPt : 1;
            const emuW = Math.max(9525, Math.round(im.wPt * scaleDown * 12700));
            const emuH = Math.max(9525, Math.round(im.hPt * scaleDown * 12700));
            const pbXml = im.pageBreakBefore ? '<w:pPr><w:pageBreakBefore/></w:pPr>' : '';
            return `<w:p>${pbXml}<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">` +
                `<wp:extent cx="${emuW}" cy="${emuH}"/>` +
                `<wp:docPr id="${media.docPrId}" name="${escapeXml(media.fileName)}"/>` +
                `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
                `<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
                `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
                `<pic:nvPicPr><pic:cNvPr id="0" name="${escapeXml(media.fileName)}"/><pic:cNvPicPr/></pic:nvPicPr>` +
                `<pic:blipFill><a:blip r:embed="${media.rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
                `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emuW}" cy="${emuH}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
                `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
        }

        function renderTableXml(tbl) {
            const widthsTwips = tbl.colWidthsPt.map(w => Math.max(480, Math.round(w * 20)));
            const gridCols = widthsTwips.map(w => `<w:gridCol w:w="${w}"/>`).join('');
            const rowsXml = tbl.rows.map(row => {
                const cellsXml = row.map(cell => {
                    if (!cell || cell.spannedByCol) return '';
                    const spanW = widthsTwips.slice(cell.col, cell.col + (cell.colSpan || 1)).reduce((a, b) => a + b, 0);
                    const tcPr = [`<w:tcW w:w="${spanW}" w:type="dxa"/>`];
                    if ((cell.colSpan || 1) > 1) tcPr.push(`<w:gridSpan w:val="${cell.colSpan}"/>`);
                    if (cell.vMerge === 'restart') tcPr.push('<w:vMerge w:val="restart"/>');
                    else if (cell.vMerge === 'continue') tcPr.push('<w:vMerge/>');
                    tcPr.push('<w:tcBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/></w:tcBorders>');
                    const pXml = cell.vMerge === 'continue'
                        ? '<w:p/>'
                        : `<w:p>${(cell.runs || []).map(r => renderRunXml(r, 'Normal')).join('')}</w:p>`;
                    return `<w:tc><w:tcPr>${tcPr.join('')}</w:tcPr>${pXml}</w:tc>`;
                }).join('');
                return `<w:tr>${cellsXml}</w:tr>`;
            }).join('');

            const pb = tbl.pageBreakBefore ? '<w:p><w:pPr><w:pageBreakBefore/></w:pPr></w:p>' : '';
            return `${pb}<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="0" w:type="auto"/></w:tblPr><w:tblGrid>${gridCols}</w:tblGrid>${rowsXml}</w:tbl><w:p/>`;
        }

        function buildSectPrXml(sec) {
            const wTw = Math.max(2000, Math.round(sec.widthPt * 20));
            const hTw = Math.max(2000, Math.round(sec.heightPt * 20));
            const orientAttr = sec.landscape ? ' w:orient="landscape"' : '';
            return `<w:sectPr><w:pgSz w:w="${wTw}" w:h="${hTw}"${orientAttr}/>` +
                `<w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>`;
        }

        // Group adjacent pages sharing exact page geometry/orientation into Word sections
        const sections = [];
        for (const pSec of pageSections) {
            const prev = sections[sections.length - 1];
            const sameGeom = prev &&
                Math.abs(prev.widthPt - pSec.widthPt) < 12 &&
                Math.abs(prev.heightPt - pSec.heightPt) < 12 &&
                prev.landscape === pSec.landscape;
            if (sameGeom) {
                prev.elements.push(...pSec.elements);
            } else {
                sections.push({
                    widthPt: pSec.widthPt,
                    heightPt: pSec.heightPt,
                    landscape: pSec.landscape,
                    elements: pSec.elements.slice()
                });
            }
        }
        if (!sections.length) {
            sections.push({ widthPt: 595, heightPt: 842, landscape: false, elements: [{ type: 'paragraph', style: 'Normal', runs: [{ s: '' }] }] });
        }

        const bodyChunks = [];
        for (let si = 0; si < sections.length; si++) {
            const sec = sections[si];
            const isLast = si === sections.length - 1;
            const sectPrXml = buildSectPrXml(sec);
            const maxImgW = Math.max(180, sec.widthPt - 108);

            if (!sec.elements.length) {
                sec.elements.push({ type: 'paragraph', style: 'Normal', runs: [{ s: '' }] });
            }

            if (!isLast) {
                for (const el of sec.elements) {
                    if (el.type === 'paragraph') bodyChunks.push(renderParagraphXml(el));
                    else if (el.type === 'table') bodyChunks.push(renderTableXml(el));
                    else if (el.type === 'image') bodyChunks.push(renderImageParagraphXml(el, maxImgW));
                }
                // Closing paragraph carrying section geometry change
                bodyChunks.push(`<w:p><w:pPr>${sectPrXml}</w:pPr></w:p>`);
            } else {
                for (const el of sec.elements) {
                    if (el.type === 'paragraph') bodyChunks.push(renderParagraphXml(el));
                    else if (el.type === 'table') bodyChunks.push(renderTableXml(el));
                    else if (el.type === 'image') bodyChunks.push(renderImageParagraphXml(el, maxImgW));
                }
                bodyChunks.push(sectPrXml);
            }
        }

        const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
  <w:body>
    ${bodyChunks.join('\n    ')}
  </w:body>
</w:document>`;

        const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="${Math.round(bodySize * 2)}"/><w:szCs w:val="${Math.round(bodySize * 2)}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="100"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/><w:szCs w:val="30"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="540" w:hanging="300"/><w:spacing w:after="80"/></w:pPr></w:style>
  <w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style>
  <w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:left w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:right w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="auto"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="auto"/></w:tblBorders></w:tblPr></w:style>
</w:styles>`;

        const numberingXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="540" w:hanging="300"/></w:pPr></w:lvl></w:abstractNum>
  <w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="540" w:hanging="300"/></w:pPr></w:lvl></w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
  <w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
</w:numbering>`;

        const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
  ${rels.map(r => `<Relationship Id="${escapeXml(r.id)}" Type="${escapeXml(r.type)}" Target="${escapeXml(r.target)}"${r.external ? ' TargetMode="External"' : ''}/>`).join('\n  ')}
</Relationships>`;

        const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

        const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.numbering+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

        const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>${escapeXml(title || 'Converted PDF Document')}</dc:title>
  <dc:creator>Articlarity PDF to Word</dc:creator>
</cp:coreProperties>`;

        return [
            { name: '[Content_Types].xml', data: contentTypesXml },
            { name: '_rels/.rels', data: rootRelsXml },
            { name: 'docProps/core.xml', data: coreXml },
            { name: 'word/document.xml', data: documentXml },
            { name: 'word/styles.xml', data: stylesXml },
            { name: 'word/numbering.xml', data: numberingXml },
            { name: 'word/_rels/document.xml.rels', data: docRelsXml },
            ...mediaFiles
        ];
    }

    function buildPreviewHtml(pageSections) {
        const blocks = [];
        let renderedItems = 0;
        const maxItems = 180;

        for (let pi = 0; pi < pageSections.length; pi++) {
            if (renderedItems >= maxItems) break;
            const sec = pageSections[pi];
            blocks.push(`<div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 ${pi > 0 ? 'mt-5 pt-3 border-t border-slate-200 dark:border-slate-700' : 'mb-2'}">Page ${pi + 1} (${sec.landscape ? 'Landscape' : 'Portrait'})</div>`);

            for (const el of sec.elements) {
                if (renderedItems++ >= maxItems) break;
                if (el.type === 'paragraph') {
                    const cls = el.style === 'Heading 1' ? 'text-xl font-extrabold text-slate-900 dark:text-white mt-3 mb-1.5'
                        : el.style === 'Heading 2' ? 'text-lg font-bold text-slate-900 dark:text-white mt-2.5 mb-1'
                        : el.style === 'Heading 3' ? 'text-base font-bold text-slate-800 dark:text-slate-100 mt-2 mb-1'
                        : el.style === 'List Paragraph' ? 'text-sm text-slate-700 dark:text-slate-200 pl-5 mb-1 list-item'
                        : 'text-sm text-slate-700 dark:text-slate-200 mb-1.5 leading-relaxed';
                    const alignCls = el.align === 'CENTER' ? ' text-center' : el.align === 'RIGHT' ? ' text-right' : el.align === 'JUSTIFY' ? ' text-justify' : '';
                    const inline = (el.runs || []).map(r => {
                        if (r.tab) return '<span class="inline-block w-8 border-b border-dotted border-slate-300 dark:border-slate-600 mx-1"></span>';
                        let s = escapeHtml(r.s);
                        if (r.vertAlign === 'superscript') s = `<sup>${s}</sup>`;
                        else if (r.vertAlign === 'subscript') s = `<sub>${s}</sub>`;
                        if (r.mono) s = `<code class="px-1 rounded bg-slate-100 dark:bg-slate-800 text-xs">${s}</code>`;
                        if (r.bold) s = `<strong>${s}</strong>`;
                        if (r.italic) s = `<em>${s}</em>`;
                        if (r.highlight) s = `<mark class="bg-yellow-200 dark:bg-yellow-700/70 text-slate-900 dark:text-white px-0.5 rounded">${s}</mark>`;
                        if (r.link && isSafeUrl(r.link)) s = `<a href="${escapeHtml(r.link)}" target="_blank" rel="noopener" class="text-blue-600 underline">${s}</a>`;
                        return s;
                    }).join('');
                    const tag = el.style === 'Heading 1' ? 'h2' : el.style === 'Heading 2' ? 'h3' : el.style === 'Heading 3' ? 'h4' : 'p';
                    blocks.push(`<${tag} class="${cls}${alignCls}">${inline || '&nbsp;'}</${tag}>`);
                } else if (el.type === 'table') {
                    const trs = el.rows.map(row => `<tr>${row.map(c => {
                        if (!c || c.spannedByCol || c.vMerge === 'continue') return '';
                        return `<td colspan="${c.colSpan || 1}" rowspan="${c.rowSpan || 1}" class="border border-slate-300 dark:border-slate-600 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200">${escapeHtml(c.text || '')}</td>`;
                    }).join('')}</tr>`).join('');
                    blocks.push(`<div class="overflow-x-auto my-2"><table class="w-full border-collapse border border-slate-300 dark:border-slate-600">${trs}</table></div>`);
                } else if (el.type === 'image') {
                    blocks.push(`<div class="my-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">🖼️ Embedded image (${Math.round(el.wPt)}×${Math.round(el.hPt)} pt)</div>`);
                }
            }
        }
        return blocks.join('');
    }

    /* ==================== MASTER CONVERSION PIPELINE ==================== */

    /**
     * Converts raw PDF Uint8Array into OOXML .docx Uint8Array + structured audit report + HTML preview.
     */
    async function convertPdfToDocx(inputBytes, opts = {}, hooks = {}) {
        const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const progress = typeof hooks.onProgress === 'function' ? hooks.onProgress : () => {};
        const isCancelled = typeof hooks.isCancelled === 'function' ? hooks.isCancelled : () => false;

        const bytes = inputBytes instanceof Uint8Array ? inputBytes : new Uint8Array(inputBytes);
        if (!bytes || !bytes.length) throw new Error('The selected PDF is empty (0 bytes).');
        if (!hasPdfHeader(bytes)) throw new Error('This file is not a valid PDF document (missing %PDF header).');

        progress({ pct: 5, stage: 'Loading PDF engine in worker…' });
        const pdfjsLib = await ensurePdfJsInContext();
        const canvasFactory = new UniversalCanvasFactory();

        const copy = new Uint8Array(bytes.length);
        copy.set(bytes);

        let pdfDoc;
        try {
            const loadingTask = pdfjsLib.getDocument({
                data: copy,
                isEvalSupported: false,
                canvasFactory,
                useSystemFonts: true
            });
            pdfDoc = await loadingTask.promise;
        } catch (err) {
            if (err && (err.name === 'PasswordException' || /password/i.test(err.message || ''))) {
                throw new Error('This PDF is encrypted with a password. Unlock it first on /unlock-pdf/.');
            }
            throw new Error(err && err.message ? `Could not parse PDF: ${err.message}` : 'Damaged PDF document.');
        }

        const totalPages = pdfDoc.numPages || 0;
        const targetPages = parsePageRanges(opts.pageRange || 'all', totalPages);
        if (!targetPages.length) throw new Error('No pages selected for conversion.');

        const pageModels = [];
        let ocrWorker = null;
        let ocrPages = 0;
        let ocrWordsTotal = 0;
        let ocrLowConfTotal = 0;
        let droppedWatermarks = 0;

        try {
            for (let idx = 0; idx < targetPages.length; idx++) {
                if (isCancelled()) throw new Error('Conversion cancelled by user.');
                const pageNum = targetPages[idx];
                const pctBase = 10 + Math.round((idx / targetPages.length) * 68);
                progress({ pct: pctBase, stage: `Extracting layout from page ${pageNum} of ${totalPages}…`, page: idx + 1, total: targetPages.length });

                const page = await pdfDoc.getPage(pageNum);
                try {
                    const pm = await extractDigitalPage(pdfjsLib, page, pageNum - 1, canvasFactory, opts);
                    droppedWatermarks += pm.droppedWatermarks;

                    const needsOcr = opts.ocrMode === 'ocr' ||
                        (opts.ocrMode !== 'digital' && pm.chars < (opts.ocrThresholdChars ?? 18) && pm.hasImages);

                    if (needsOcr) {
                        progress({ pct: pctBase + 2, stage: `Running OCR (${opts.ocrLang || 'eng'}) on scanned page ${pageNum}…`, page: idx + 1, total: targetPages.length });
                        if (!ocrWorker) {
                            const Tesseract = await ensureTesseract();
                            const lang = opts.ocrLang || 'eng';
                            ocrWorker = await Tesseract.createWorker(lang, 1, {
                                workerPath: TESSERACT_WORKER_URL
                            });
                        }
                        await runOcrOnPage(page, pm, ocrWorker, canvasFactory, opts);
                        ocrPages += 1;
                        ocrWordsTotal += pm.ocrWords;
                        ocrLowConfTotal += pm.ocrLowConfCount;
                    }

                    pageModels.push(pm);
                } finally {
                    try { page.cleanup(); } catch (_) {}
                }
            }
        } finally {
            if (ocrWorker) {
                try { await ocrWorker.terminate(); } catch (_) {}
            }
            try { await pdfDoc.destroy(); } catch (_) {}
        }

        if (isCancelled()) throw new Error('Conversion cancelled by user.');
        progress({ pct: 84, stage: 'Rebuilding paragraphs, tables & sections…' });

        const bodyFontSize = detectBodyFontSize(pageModels);
        const pageSections = pageModels.map((pm, idx) => buildPageFlow(pm, bodyFontSize, idx === 0, opts));

        // Gather accurate report metrics
        let paragraphs = 0, headings = 0, lists = 0, tables = 0, images = 0, words = 0;
        const uniqueLinks = new Set();

        for (const sec of pageSections) {
            for (const el of sec.elements) {
                if (el.type === 'paragraph') {
                    paragraphs += 1;
                    if (el.style && el.style.startsWith('Heading')) headings += 1;
                    if (el.style === 'List Paragraph') lists += 1;
                    words += countWords(el.text);
                    for (const r of el.runs || []) {
                        if (r.link) uniqueLinks.add(r.link);
                    }
                } else if (el.type === 'table') {
                    tables += 1;
                    for (const row of el.rows) {
                        for (const cell of row) {
                            if (cell && !cell.spannedByCol && cell.vMerge !== 'continue') {
                                words += countWords(cell.text);
                            }
                        }
                    }
                } else if (el.type === 'image') {
                    images += 1;
                }
            }
        }

        const warnings = [];
        if (droppedWatermarks > 0) {
            warnings.push('Diagonal watermark text was left out of the Word file.');
        }
        if (ocrLowConfTotal > 0) {
            warnings.push(`${ocrLowConfTotal} uncertain OCR word${ocrLowConfTotal === 1 ? ' is' : 's are'} highlighted in yellow so you can proofread them.`);
        }
        if (ocrPages > 0 && tables > 0) {
            warnings.push('Complex scanned tables were inferred visually; double-check column alignment in Word.');
        }

        progress({ pct: 92, stage: 'Packing OpenXML (.docx) archive…' });
        const docxEntries = buildDocxXml({
            title: opts.title || 'Converted PDF Document',
            bodySize: bodyFontSize,
            pageSections
        });
        const docxBytes = await buildZipBytes(docxEntries);
        const previewHtml = buildPreviewHtml(pageSections);

        const elapsedMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
        const report = {
            pages: targetPages.length,
            totalPages,
            words,
            paragraphs,
            headings,
            lists,
            tables,
            images,
            links: uniqueLinks.size,
            ocrPages,
            ocrWords: ocrWordsTotal,
            ocrLowConfidence: ocrLowConfTotal,
            droppedWatermarkItems: droppedWatermarks,
            warnings,
            ms: elapsedMs,
            bodyFontSize
        };

        progress({ pct: 100, stage: 'Conversion complete!' });
        return { docxBytes, report, previewHtml };
    }

    global.ArticlarityPdf2Docx = {
        convertPdfToDocx,
        buildZipBytes,
        parsePageRanges,
        hasPdfHeader,
        PDFJS_VERSION,
        TESSERACT_CDN_URL
    };
})(typeof self !== 'undefined' ? self : this);
