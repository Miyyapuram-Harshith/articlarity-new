/**
 * Articlarity Student, Image & Document Studio Suite (Client-Side Only)
 * Powers:
 *  - Image Compressor Exam & Form Presets (/compressor/)
 *  - Application Kit: Photo + Signature + Certificate KB/px/ZIP (/application-kit/)
 *  - Image Resize, Crop & Format Converter (/image-studio/)
 *  - Scan to PDF with Camera Clean-up & Tesseract.js EN/HI/TE OCR (/scan-to-pdf/)
 *  - Assignment Builder: Cover Page + Mixed Inputs + Numbers + Target MB (/assignment-builder/)
 *  - Secure PDF Redactor: Permanent Blackout + Flatten + Scrub + Re-Verify (/redact-pdf/)
 *  - Workflow Recipes (/recipes/) + Universal Converter Hub (/converter/)
 */
(function (global) {
    'use strict';

    const MAX_CANVAS_PIXELS = 16777216; // Safari mobile hard limit (4096 x 4096)
    const TESSERACT_CDN_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
    const MAMMOTH_CDN_URL = 'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js';
    const DOMPURIFY_CDN_URL = 'https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.0.6/purify.min.js';

    const libPromises = new Map();

    function loadScript(url) {
        if (libPromises.has(url)) return libPromises.get(url);
        const p = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = url;
            s.async = true;
            s.crossOrigin = 'anonymous';
            s.onload = () => resolve();
            s.onerror = () => {
                libPromises.delete(url);
                reject(new Error(`Failed to load library: ${url}`));
            };
            document.head.appendChild(s);
        });
        libPromises.set(url, p);
        return p;
    }

    function core() {
        if (!global.ArticlarityPdfCore) throw new Error('ArticlarityPdfCore is required.');
        return global.ArticlarityPdfCore;
    }

    function registry() {
        return global.ArticlarityRegistry || null;
    }

    function escapeHtml(str) {
        return (registry()?.escapeHtml || ((s) => String(s || '')))(str);
    }

    function clampCanvasSize(w, h) {
        let width = Math.max(1, Math.round(w));
        let height = Math.max(1, Math.round(h));
        const area = width * height;
        if (area > MAX_CANVAS_PIXELS) {
            const factor = Math.sqrt(MAX_CANVAS_PIXELS / area) * 0.99;
            width = Math.max(1, Math.floor(width * factor));
            height = Math.max(1, Math.floor(height * factor));
        }
        return { width, height };
    }

    async function loadImageElement(fileOrDataUrl) {
        let src = fileOrDataUrl;
        let revokeAfter = false;
        if (fileOrDataUrl instanceof Blob) {
            src = URL.createObjectURL(fileOrDataUrl);
            revokeAfter = true;
        }
        try {
            return await new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = () => reject(new Error('Could not decode image file.'));
                img.src = src;
            });
        } finally {
            if (revokeAfter) {
                try { URL.revokeObjectURL(src); } catch (_) {}
            }
        }
    }

    function canvasToBlob(canvas, mime = 'image/jpeg', quality = 0.85) {
        return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
    }

    async function fitCanvasToKbLimits(sourceCanvas, {
        mime = 'image/jpeg',
        minKb = 0,
        maxKb = 100,
        allowResizeOnOverflow = false
    }) {
        const targetMaxBytes = Math.max(2048, (Number(maxKb) || 100) * 1024);
        const targetMinBytes = Math.max(0, (Number(minKb) || 0) * 1024);

        let workingCanvas = sourceCanvas;
        let blob = null;

        if (mime === 'image/png') {
            blob = await canvasToBlob(workingCanvas, 'image/png');
            let scalePass = 0;
            while (allowResizeOnOverflow && blob.size > targetMaxBytes && scalePass < 4) {
                scalePass++;
                const next = clampCanvasSize(workingCanvas.width * 0.8, workingCanvas.height * 0.8);
                const c2 = document.createElement('canvas');
                c2.width = next.width;
                c2.height = next.height;
                c2.getContext('2d').drawImage(workingCanvas, 0, 0, next.width, next.height);
                if (workingCanvas !== sourceCanvas) { workingCanvas.width = 0; workingCanvas.height = 0; }
                workingCanvas = c2;
                blob = await canvasToBlob(workingCanvas, 'image/png');
            }
        } else {
            // Binary search quality to land inside [minKb, maxKb], preferring crispest valid file
            let low = 0.1;
            let high = 0.98;
            let bestUnder = null;
            for (let step = 0; step < 8; step++) {
                const mid = (low + high) / 2;
                const cand = await canvasToBlob(workingCanvas, mime, mid);
                if (cand.size <= targetMaxBytes) {
                    bestUnder = cand;
                    low = mid + 0.01;
                } else {
                    high = mid - 0.01;
                }
            }
            blob = bestUnder || await canvasToBlob(workingCanvas, mime, 0.1);

            if (allowResizeOnOverflow && blob.size > targetMaxBytes) {
                let scalePass = 0;
                while (blob.size > targetMaxBytes && scalePass < 4) {
                    scalePass++;
                    const next = clampCanvasSize(workingCanvas.width * 0.82, workingCanvas.height * 0.82);
                    const c2 = document.createElement('canvas');
                    c2.width = next.width;
                    c2.height = next.height;
                    c2.getContext('2d').drawImage(workingCanvas, 0, 0, next.width, next.height);
                    if (workingCanvas !== sourceCanvas) { workingCanvas.width = 0; workingCanvas.height = 0; }
                    workingCanvas = c2;
                    blob = await canvasToBlob(workingCanvas, mime, 0.65);
                }
            }

            if (targetMinBytes > 0 && blob.size < targetMinBytes) {
                const highQual = await canvasToBlob(workingCanvas, mime, 0.99);
                if (highQual.size <= targetMaxBytes && highQual.size > blob.size) {
                    blob = highQual;
                }
            }
        }

        const outW = workingCanvas.width;
        const outH = workingCanvas.height;
        if (workingCanvas !== sourceCanvas) { workingCanvas.width = 0; workingCanvas.height = 0; }
        const ok = blob.size <= targetMaxBytes && (targetMinBytes === 0 || blob.size >= targetMinBytes);
        return { blob, width: outW, height: outH, withinBounds: ok };
    }

    function applyDocumentFilter(imageData, mode) {
        const data = imageData.data;
        if (mode === 'bw' || mode === 'high-contrast') {
            for (let i = 0; i < data.length; i += 4) {
                const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                if (mode === 'bw') {
                    const v = lum > 152 ? 255 : lum < 92 ? 12 : Math.round((lum - 92) * (243 / 60));
                    data[i] = data[i + 1] = data[i + 2] = v;
                } else {
                    const stretched = Math.max(0, Math.min(255, (lum - 35) * 1.45));
                    data[i] = data[i + 1] = data[i + 2] = Math.round(stretched);
                }
            }
        } else if (mode === 'grayscale') {
            for (let i = 0; i < data.length; i += 4) {
                const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
                data[i] = data[i + 1] = data[i + 2] = lum;
            }
        } else if (mode === 'signature-clean') {
            // Pulls paper grays cleanly to solid white while keeping dark blue/black pen ink crisp
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i], g = data[i + 1], b = data[i + 2];
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                if (lum > 168) {
                    data[i] = 255; data[i + 1] = 255; data[i + 2] = 255;
                } else {
                    data[i] = Math.max(0, Math.round(r * 0.72));
                    data[i + 1] = Math.max(0, Math.round(g * 0.72));
                    data[i + 2] = Math.max(0, Math.round(b * 0.78));
                }
            }
        }
        return imageData;
    }

    function bindRelated(toolId) {
        if (global.ArticlarityPdfTools && typeof global.ArticlarityPdfTools.mountRelatedTools === 'function') {
            global.ArticlarityPdfTools.mountRelatedTools(toolId);
        }
    }

    /* =========================================================================
       1. APPLICATION KIT (/application-kit/)
       ========================================================================= */
    function initApplicationKit() {
        const root = document.getElementById('appkit-root');
        if (!root || root.dataset.bound === 'true') return;
        root.dataset.bound = 'true';

        const c = core();
        const tracker = c.createObjectUrlTracker();

        const PRESETS = {
            general: { label: 'Standard Exam Form', photoW: 200, photoH: 230, photoMin: 20, photoMax: 50, signW: 140, signH: 60, signMin: 10, signMax: 20, certMaxKb: 300 },
            ssc: { label: 'SSC Portal Style', photoW: 276, photoH: 354, photoMin: 20, photoMax: 50, signW: 151, signH: 76, signMin: 10, signMax: 20, certMaxKb: 500 },
            upsc: { label: 'UPSC / Civil Exam Style', photoW: 350, photoH: 350, photoMin: 20, photoMax: 300, signW: 350, signH: 350, signMin: 20, signMax: 300, certMaxKb: 300 },
            gate: { label: 'GATE / Technical Form', photoW: 240, photoH: 320, photoMin: 5, photoMax: 200, signW: 280, signH: 80, signMin: 5, signMax: 150, certMaxKb: 500 },
            passport: { label: 'Passport / Visa Photo', photoW: 413, photoH: 531, photoMin: 20, photoMax: 300, signW: 200, signH: 80, signMin: 10, signMax: 50, certMaxKb: 500 }
        };

        const presetSel = document.getElementById('kit-preset');
        const zipBtn = document.getElementById('btn-kit-zip');
        const statusSummary = document.getElementById('kit-checklist');

        const state = {
            photo: { img: null, blob: null, filename: 'photo.jpg', ok: false, meta: 'Waiting for image' },
            signature: { img: null, blob: null, filename: 'signature.jpg', ok: false, meta: 'Waiting for signature' },
            certs: { files: [], blob: null, filename: 'certificates.pdf', ok: false, meta: 'Waiting for certificates' }
        };

        function readSlotConfig(slot) {
            const prefix = slot === 'photo' ? 'kit-ph' : 'kit-sg';
            return {
                w: Math.max(40, Math.min(2400, parseInt(document.getElementById(`${prefix}-w`)?.value || '200', 10) || 200)),
                h: Math.max(40, Math.min(2400, parseInt(document.getElementById(`${prefix}-h`)?.value || '230', 10) || 230)),
                minKb: Math.max(0, parseInt(document.getElementById(`${prefix}-min`)?.value || '0', 10) || 0),
                maxKb: Math.max(5, parseInt(document.getElementById(`${prefix}-max`)?.value || '50', 10) || 50),
                fmt: document.getElementById(`${prefix}-fmt`)?.value || 'image/jpeg',
                cleanBg: slot === 'signature' && Boolean(document.getElementById('kit-sg-clean')?.checked)
            };
        }

        function updateChecklist() {
            if (!statusSummary) return;
            const rows = [
                { key: 'Photo', item: state.photo },
                { key: 'Signature', item: state.signature },
                { key: 'Certificates PDF', item: state.certs }
            ];
            statusSummary.innerHTML = rows.map(r => `
                <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                    <span class="font-bold text-slate-700 dark:text-slate-200">${r.key}</span>
                    <span class="font-bold ${r.item.ok ? 'text-emerald-600 dark:text-emerald-400' : r.item.blob ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}">
                        ${r.item.ok ? 'PASS' : r.item.blob ? 'CHECK' : 'PENDING'} • ${escapeHtml(r.item.meta)}
                    </span>
                </div>
            `).join('');

            if (zipBtn) {
                const readyCount = [state.photo.blob, state.signature.blob, state.certs.blob].filter(Boolean).length;
                zipBtn.disabled = readyCount === 0;
            }
        }

        async function processImageSlot(slot) {
            const slotState = state[slot];
            if (!slotState.img) return;
            const cfg = readSlotConfig(slot);
            const canvas = document.createElement('canvas');
            const clamped = clampCanvasSize(cfg.w, cfg.h);
            canvas.width = clamped.width;
            canvas.height = clamped.height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Center-cover crop into target aspect ratio cleanly
            const iw = slotState.img.naturalWidth || canvas.width;
            const ih = slotState.img.naturalHeight || canvas.height;
            const scale = Math.max(canvas.width / iw, canvas.height / ih);
            const dw = iw * scale;
            const dh = ih * scale;
            ctx.drawImage(slotState.img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);

            if (cfg.cleanBg) {
                const idata = ctx.getImageData(0, 0, canvas.width, canvas.height);
                ctx.putImageData(applyDocumentFilter(idata, 'signature-clean'), 0, 0);
            }

            const res = await fitCanvasToKbLimits(canvas, {
                mime: cfg.fmt,
                minKb: cfg.minKb,
                maxKb: cfg.maxKb,
                allowResizeOnOverflow: false
            });
            canvas.width = 0; canvas.height = 0;

            const ext = cfg.fmt === 'image/png' ? 'png' : cfg.fmt === 'image/webp' ? 'webp' : 'jpg';
            slotState.blob = res.blob;
            slotState.filename = `${slot}.${ext}`;
            slotState.ok = res.withinBounds;
            slotState.meta = `${res.width}x${res.height}px • ${(res.blob.size / 1024).toFixed(1)} KB`;

            const url = tracker.create(res.blob);
            const prefix = slot === 'photo' ? 'kit-ph' : 'kit-sg';
            const prevImg = document.getElementById(`${prefix}-preview`);
            const dlLink = document.getElementById(`${prefix}-dl`);
            const badge = document.getElementById(`${prefix}-badge`);
            if (prevImg) { prevImg.src = url; prevImg.classList.remove('hidden'); }
            if (dlLink) { dlLink.href = url; dlLink.download = slotState.filename; dlLink.classList.remove('hidden'); }
            if (badge) {
                badge.textContent = res.withinBounds
                    ? `PASS: ${slotState.meta} (fits ${cfg.minKb}–${cfg.maxKb} KB)`
                    : `CHECK: ${slotState.meta} vs target ${cfg.minKb}–${cfg.maxKb} KB`;
                badge.className = `text-xs font-bold mt-2 ${res.withinBounds ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`;
            }
            updateChecklist();
        }

        function bindSlotControls(slot) {
            const prefix = slot === 'photo' ? 'kit-ph' : 'kit-sg';
            const input = document.getElementById(`${prefix}-input`);
            if (input) {
                input.addEventListener('change', async (e) => {
                    const f = e.target.files && e.target.files[0];
                    if (!f) return;
                    try {
                        state[slot].img = await loadImageElement(f);
                        await processImageSlot(slot);
                    } catch (err) {
                        alert(err.message);
                    }
                    input.value = '';
                });
            }
            [`${prefix}-w`, `${prefix}-h`, `${prefix}-min`, `${prefix}-max`, `${prefix}-fmt`, `${prefix}-clean`].forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                el.addEventListener('change', () => processImageSlot(slot));
                el.addEventListener('input', () => processImageSlot(slot));
            });
        }

        bindSlotControls('photo');
        bindSlotControls('signature');

        // Certificates PDF assembler + size cap
        const certInput = document.getElementById('kit-cert-input');
        const certMaxIn = document.getElementById('kit-cert-max');
        const certBuildBtn = document.getElementById('btn-kit-cert-build');
        const certBadge = document.getElementById('kit-cert-badge');
        const certDl = document.getElementById('kit-cert-dl');
        const certList = document.getElementById('kit-cert-list');

        function renderCertFiles() {
            if (!certList) return;
            certList.innerHTML = state.certs.files.map((f, idx) => `
                <div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                    <span class="truncate">${idx + 1}. ${escapeHtml(f.name)} (${c.formatBytes(f.size)})</span>
                    <button type="button" data-cert-del="${idx}" class="text-red-500 font-bold">✕</button>
                </div>
            `).join('');
            certList.querySelectorAll('button[data-cert-del]').forEach(b => {
                b.addEventListener('click', () => {
                    state.certs.files.splice(parseInt(b.getAttribute('data-cert-del'), 10), 1);
                    renderCertFiles();
                });
            });
        }

        if (certInput) {
            certInput.addEventListener('change', (e) => {
                state.certs.files.push(...Array.from(e.target.files || []));
                certInput.value = '';
                renderCertFiles();
            });
        }

        if (certBuildBtn) {
            certBuildBtn.addEventListener('click', async () => {
                if (!state.certs.files.length) return alert('Add at least one certificate image or PDF first.');
                certBuildBtn.disabled = true;
                try {
                    const maxKb = Math.max(30, parseInt(certMaxIn?.value || '300', 10) || 300);
                    const PDFLib = await c.ensurePdfLib();

                    const buildWithScale = async (imgScale, jpgQ) => {
                        const outDoc = await PDFLib.PDFDocument.create();
                        for (const f of state.certs.files) {
                            if (/\.pdf$/i.test(f.name)) {
                                const { pdfDoc } = await c.loadPdfDocument(f);
                                const copied = await outDoc.copyPages(pdfDoc, pdfDoc.getPageIndices());
                                copied.forEach(p => outDoc.addPage(p));
                            } else {
                                const img = await loadImageElement(f);
                                const next = clampCanvasSize((img.naturalWidth || 1000) * imgScale, (img.naturalHeight || 1200) * imgScale);
                                const cv = document.createElement('canvas');
                                cv.width = next.width; cv.height = next.height;
                                const ctx = cv.getContext('2d');
                                ctx.fillStyle = '#ffffff';
                                ctx.fillRect(0, 0, cv.width, cv.height);
                                ctx.drawImage(img, 0, 0, cv.width, cv.height);
                                const jb = await canvasToBlob(cv, 'image/jpeg', jpgQ);
                                cv.width = 0; cv.height = 0;
                                const jpg = await outDoc.embedJpg(new Uint8Array(await jb.arrayBuffer()));
                                const pg = outDoc.addPage([595.28, 841.89]);
                                const ratio = Math.min((595.28 - 24) / jpg.width, (841.89 - 24) / jpg.height);
                                pg.drawImage(jpg, {
                                    x: (595.28 - jpg.width * ratio) / 2,
                                    y: (841.89 - jpg.height * ratio) / 2,
                                    width: jpg.width * ratio,
                                    height: jpg.height * ratio
                                });
                            }
                        }
                        return new Uint8Array(await outDoc.save({ useObjectStreams: true }));
                    };

                    let outBytes = await buildWithScale(1.0, 0.8);
                    const attempts = [[0.75, 0.65], [0.55, 0.52], [0.4, 0.42]];
                    for (const [sc, q] of attempts) {
                        if (outBytes.length <= maxKb * 1024) break;
                        const allImages = state.certs.files.every(f => !/\.pdf$/i.test(f.name));
                        if (!allImages) {
                            // Rasterize combined PDF gently to hit target MB limit
                            const { pdf } = await c.openPdfJsDocument(outBytes);
                            const rDoc = await PDFLib.PDFDocument.create();
                            for (let p = 1; p <= pdf.numPages; p++) {
                                const pg = await pdf.getPage(p);
                                const ptVp = pg.getViewport({ scale: 1.0 });
                                const rVp = pg.getViewport({ scale: Math.max(0.75, sc * 1.4) });
                                const cv = document.createElement('canvas');
                                cv.width = Math.max(1, Math.round(rVp.width));
                                cv.height = Math.max(1, Math.round(rVp.height));
                                const ctx = cv.getContext('2d');
                                ctx.fillStyle = '#ffffff';
                                ctx.fillRect(0, 0, cv.width, cv.height);
                                await pg.render({ canvasContext: ctx, viewport: rVp }).promise;
                                const jb = await canvasToBlob(cv, 'image/jpeg', q);
                                cv.width = 0; cv.height = 0;
                                const embedded = await rDoc.embedJpg(new Uint8Array(await jb.arrayBuffer()));
                                rDoc.addPage([ptVp.width, ptVp.height]).drawImage(embedded, { x: 0, y: 0, width: ptVp.width, height: ptVp.height });
                            }
                            try { await pdf.destroy(); } catch (_) {}
                            outBytes = new Uint8Array(await rDoc.save({ useObjectStreams: true }));
                        } else {
                            outBytes = await buildWithScale(sc, q);
                        }
                    }

                    const blob = new Blob([outBytes], { type: 'application/pdf' });
                    const url = tracker.create(blob);
                    const kb = blob.size / 1024;
                    const ok = kb <= maxKb;
                    state.certs.blob = blob;
                    state.certs.ok = ok;
                    state.certs.meta = `${kb.toFixed(1)} KB (limit ${maxKb} KB)`;

                    if (certBadge) {
                        certBadge.textContent = ok ? `PASS: ${state.certs.meta}` : `Above ${maxKb} KB (${kb.toFixed(1)} KB — inspect readability or split documents)`;
                        certBadge.className = `text-xs font-bold mt-2 ${ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`;
                    }
                    if (certDl) { certDl.href = url; certDl.download = 'certificates_articlarity.pdf'; certDl.classList.remove('hidden'); }
                    updateChecklist();
                } catch (err) {
                    alert(err.message || 'Certificate build failed.');
                } finally {
                    certBuildBtn.disabled = false;
                }
            });
        }

        if (presetSel) {
            presetSel.addEventListener('change', () => {
                const p = PRESETS[presetSel.value];
                if (!p) return;
                document.getElementById('kit-ph-w').value = p.photoW;
                document.getElementById('kit-ph-h').value = p.photoH;
                document.getElementById('kit-ph-min').value = p.photoMin;
                document.getElementById('kit-ph-max').value = p.photoMax;
                document.getElementById('kit-sg-w').value = p.signW;
                document.getElementById('kit-sg-h').value = p.signH;
                document.getElementById('kit-sg-min').value = p.signMin;
                document.getElementById('kit-sg-max').value = p.signMax;
                if (certMaxIn) certMaxIn.value = p.certMaxKb;
                processImageSlot('photo');
                processImageSlot('signature');
            });
        }

        if (zipBtn) {
            zipBtn.addEventListener('click', async () => {
                zipBtn.disabled = true;
                try {
                    const JSZip = await c.ensureJSZip();
                    const zip = new JSZip();
                    if (state.photo.blob) zip.file(state.photo.filename, state.photo.blob);
                    if (state.signature.blob) zip.file(state.signature.filename, state.signature.blob);
                    if (state.certs.blob) zip.file(state.certs.filename, state.certs.blob);
                    zip.file('CHECKLIST.txt', [
                        `Articlarity Application Kit Summary`,
                        `Photo: ${state.photo.ok ? 'PASS' : 'CHECK'} (${state.photo.meta})`,
                        `Signature: ${state.signature.ok ? 'PASS' : 'CHECK'} (${state.signature.meta})`,
                        `Certificates PDF: ${state.certs.ok ? 'PASS' : 'CHECK'} (${state.certs.meta})`,
                        `Note: Always verify dimensions and KB limits against your latest official application notice.`
                    ].join('\n'));
                    const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
                    c.downloadBlob(zipBlob, 'application_kit_bundle.zip');
                } catch (err) {
                    alert(err.message);
                } finally {
                    zipBtn.disabled = false;
                }
            });
        }

        updateChecklist();
        bindRelated('application-kit');
    }

    /* =========================================================================
       2. IMAGE RESIZE, CROP & FORMAT STUDIO (/image-studio/)
       ========================================================================= */
    function initImageStudio() {
        const input = document.getElementById('imgst-input');
        const dropzone = document.getElementById('imgst-dropzone');
        const workspace = document.getElementById('imgst-workspace');
        const canvas = document.getElementById('imgst-canvas');
        const aspectSel = document.getElementById('imgst-aspect');
        const wInput = document.getElementById('imgst-w');
        const hInput = document.getElementById('imgst-h');
        const lockCb = document.getElementById('imgst-lock');
        const rotBtn = document.getElementById('btn-imgst-rotate');
        const flipBtn = document.getElementById('btn-imgst-flip');
        const fmtSel = document.getElementById('imgst-format');
        const qualIn = document.getElementById('imgst-qual');
        const exportBtn = document.getElementById('btn-imgst-export');
        const dlLink = document.getElementById('btn-imgst-dl');
        const resultMeta = document.getElementById('imgst-meta');

        if (!input || !workspace || !canvas) return;
        if (input.dataset.bound === 'true') return;
        input.dataset.bound = 'true';

        const c = core();
        const tracker = c.createObjectUrlTracker();
        let srcImg = null;
        let fileName = 'edited_image';
        let rotation = 0;
        let flippedX = false;
        let cropNorm = { x: 0, y: 0, w: 1, h: 1 };
        let dragging = false;
        let dragStart = null;

        function getOrientedDims() {
            if (!srcImg) return { ow: 800, oh: 600 };
            const swap = rotation === 90 || rotation === 270;
            return {
                ow: swap ? srcImg.naturalHeight : srcImg.naturalWidth,
                oh: swap ? srcImg.naturalWidth : srcImg.naturalHeight
            };
        }

        function applyPresetAspect() {
            const val = aspectSel?.value || 'free';
            if (val === 'free') { cropNorm = { x: 0, y: 0, w: 1, h: 1 }; renderCanvas(); return; }
            const { ow, oh } = getOrientedDims();
            const ratioMap = { '1:1': 1, '3.5:4.5': 3.5 / 4.5, '4:3': 4 / 3, '16:9': 16 / 9, '140:60': 140 / 60 };
            const targetR = ratioMap[val] || 1;
            const srcR = ow / oh;
            let nw = 1, nh = 1;
            if (srcR > targetR) {
                nw = (oh * targetR) / ow;
            } else {
                nh = (ow / targetR) / oh;
            }
            cropNorm = { x: (1 - nw) / 2, y: (1 - nh) / 2, w: nw, h: nh };
            syncSizeInputsToCrop();
            renderCanvas();
        }

        function syncSizeInputsToCrop() {
            const { ow, oh } = getOrientedDims();
            const cw = Math.max(1, Math.round(ow * cropNorm.w));
            const ch = Math.max(1, Math.round(oh * cropNorm.h));
            if (wInput) wInput.value = cw;
            if (hInput) hInput.value = ch;
        }

        function renderCanvas() {
            if (!srcImg) return;
            const { ow, oh } = getOrientedDims();
            const previewMax = 720;
            const scale = Math.min(1, previewMax / Math.max(ow, oh));
            canvas.width = Math.max(1, Math.round(ow * scale));
            canvas.height = Math.max(1, Math.round(oh * scale));
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((rotation * Math.PI) / 180);
            if (flippedX) ctx.scale(-1, 1);
            const dw = srcImg.naturalWidth * scale;
            const dh = srcImg.naturalHeight * scale;
            ctx.drawImage(srcImg, -dw / 2, -dh / 2, dw, dh);
            ctx.restore();

            // Crop dimming overlay + crisp guide
            const rx = cropNorm.x * canvas.width;
            const ry = cropNorm.y * canvas.height;
            const rw = cropNorm.w * canvas.width;
            const rh = cropNorm.h * canvas.height;

            ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
            ctx.fillRect(0, 0, canvas.width, ry);
            ctx.fillRect(0, ry + rh, canvas.width, canvas.height - (ry + rh));
            ctx.fillRect(0, ry, rx, rh);
            ctx.fillRect(rx + rw, ry, canvas.width - (rx + rw), rh);

            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(rx, ry, rw, rh);
        }

        canvas.addEventListener('pointerdown', (e) => {
            if (!srcImg) return;
            const rect = canvas.getBoundingClientRect();
            dragging = true;
            dragStart = {
                x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
                y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
            };
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!dragging || !dragStart) return;
            const rect = canvas.getBoundingClientRect();
            const curX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const curY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
            const x = Math.min(dragStart.x, curX);
            const y = Math.min(dragStart.y, curY);
            const w = Math.max(0.05, Math.abs(curX - dragStart.x));
            const h = Math.max(0.05, Math.abs(curY - dragStart.y));
            cropNorm = { x, y, w: Math.min(1 - x, w), h: Math.min(1 - y, h) };
            syncSizeInputsToCrop();
            renderCanvas();
        });
        global.addEventListener('pointerup', () => { dragging = false; });

        if (aspectSel) aspectSel.addEventListener('change', applyPresetAspect);
        if (rotBtn) rotBtn.addEventListener('click', () => { rotation = (rotation + 90) % 360; applyPresetAspect(); });
        if (flipBtn) flipBtn.addEventListener('click', () => { flippedX = !flippedX; renderCanvas(); });

        if (wInput && hInput) {
            wInput.addEventListener('input', () => {
                if (!lockCb?.checked || !srcImg) return;
                const { ow, oh } = getOrientedDims();
                const ratio = (oh * cropNorm.h) / Math.max(1, ow * cropNorm.w);
                const w = parseInt(wInput.value, 10) || 1;
                hInput.value = Math.max(1, Math.round(w * ratio));
            });
            hInput.addEventListener('input', () => {
                if (!lockCb?.checked || !srcImg) return;
                const { ow, oh } = getOrientedDims();
                const ratio = (ow * cropNorm.w) / Math.max(1, oh * cropNorm.h);
                const h = parseInt(hInput.value, 10) || 1;
                wInput.value = Math.max(1, Math.round(h * ratio));
            });
        }

        async function loadFile(file) {
            try {
                srcImg = await loadImageElement(file);
                fileName = file.name.replace(/\.[a-z0-9]+$/i, '') || 'edited';
                rotation = 0; flippedX = false;
                cropNorm = { x: 0, y: 0, w: 1, h: 1 };
                if (aspectSel) aspectSel.value = 'free';
                syncSizeInputsToCrop();
                workspace.classList.remove('hidden');
                renderCanvas();
            } catch (err) {
                alert(err.message);
            }
        }

        if (global.ArticlarityPdfTools) {
            // Reuse file drop behavior
            input.addEventListener('change', (e) => { if (e.target.files?.[0]) loadFile(e.target.files[0]); input.value = ''; });
            if (dropzone) {
                ['dragenter', 'dragover'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('border-blue-600'); }));
                ['dragleave', 'drop'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('border-blue-600'); }));
                dropzone.addEventListener('drop', e => { if (e.dataTransfer?.files?.[0]) loadFile(e.dataTransfer.files[0]); });
            }
            const dropped = registry()?.consumeDroppedFile?.(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp']);
            if (dropped) setTimeout(() => loadFile(dropped), 50);
        }

        if (exportBtn) {
            exportBtn.addEventListener('click', async () => {
                if (!srcImg) return alert('Upload an image first.');
                const { ow, oh } = getOrientedDims();
                const fullCv = document.createElement('canvas');
                const orientedClamped = clampCanvasSize(ow, oh);
                fullCv.width = orientedClamped.width;
                fullCv.height = orientedClamped.height;
                const fctx = fullCv.getContext('2d');
                fctx.translate(fullCv.width / 2, fullCv.height / 2);
                fctx.rotate((rotation * Math.PI) / 180);
                if (flippedX) fctx.scale(-1, 1);
                const sScale = fullCv.width / ow;
                fctx.drawImage(srcImg, -(srcImg.naturalWidth * sScale) / 2, -(srcImg.naturalHeight * sScale) / 2, srcImg.naturalWidth * sScale, srcImg.naturalHeight * sScale);

                const sx = Math.round(cropNorm.x * fullCv.width);
                const sy = Math.round(cropNorm.y * fullCv.height);
                const sw = Math.max(1, Math.round(cropNorm.w * fullCv.width));
                const sh = Math.max(1, Math.round(cropNorm.h * fullCv.height));

                const targetW = parseInt(wInput?.value || String(sw), 10) || sw;
                const targetH = parseInt(hInput?.value || String(sh), 10) || sh;
                const outDims = clampCanvasSize(targetW, targetH);

                const outCv = document.createElement('canvas');
                outCv.width = outDims.width;
                outCv.height = outDims.height;
                const octx = outCv.getContext('2d');
                const mime = fmtSel?.value || 'image/jpeg';
                if (mime === 'image/jpeg') {
                    octx.fillStyle = '#ffffff';
                    octx.fillRect(0, 0, outCv.width, outCv.height);
                }
                octx.drawImage(fullCv, sx, sy, sw, sh, 0, 0, outCv.width, outCv.height);
                fullCv.width = 0; fullCv.height = 0;

                const q = Math.max(0.1, Math.min(1, (parseInt(qualIn?.value || '88', 10) || 88) / 100));
                const blob = await canvasToBlob(outCv, mime, q);
                outCv.width = 0; outCv.height = 0;

                const url = tracker.create(blob);
                const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
                const outName = `${fileName}_${outDims.width}x${outDims.height}.${ext}`;
                if (dlLink) { dlLink.href = url; dlLink.download = outName; dlLink.classList.remove('hidden'); }
                if (resultMeta) resultMeta.textContent = `${outDims.width}×${outDims.height} px • ${(blob.size / 1024).toFixed(1)} KB (${ext.toUpperCase()})`;
            });
        }

        bindRelated('image-studio');
    }

    /* =========================================================================
       3. SCAN TO PDF WITH ON-DEVICE OCR (/scan-to-pdf/)
       ========================================================================= */
    function initScanToPdf() {
        const camInput = document.getElementById('scan-cam-input');
        const galInput = document.getElementById('scan-gal-input');
        const pagesGrid = document.getElementById('scan-pages-grid');
        const workspace = document.getElementById('scan-workspace');
        const filterAllSel = document.getElementById('scan-filter-all');
        const buildPdfBtn = document.getElementById('btn-scan-pdf');
        const runOcrBtn = document.getElementById('btn-scan-ocr');
        const cancelOcrBtn = document.getElementById('btn-scan-ocr-cancel');
        const ocrLangSel = document.getElementById('scan-ocr-lang');
        const ocrStatus = document.getElementById('scan-ocr-status');
        const ocrTextArea = document.getElementById('scan-ocr-text');
        const dlTxtBtn = document.getElementById('btn-scan-txt');
        const dlPdfLink = document.getElementById('btn-scan-pdf-dl');
        const pdfMeta = document.getElementById('scan-pdf-meta');

        if (!workspace || !pagesGrid) return;
        if (workspace.dataset.bound === 'true') return;
        workspace.dataset.bound = 'true';

        const c = core();
        const tracker = c.createObjectUrlTracker();
        const scans = []; // { id, rawImg, rotation, filter, cropPct, dataUrl }
        let ocrCancelled = false;

        async function renderScanItem(item) {
            const swap = item.rotation === 90 || item.rotation === 270;
            const rawW = item.rawImg.naturalWidth || 1000;
            const rawH = item.rawImg.naturalHeight || 1400;
            const trim = Math.max(0, Math.min(0.2, (item.cropPct || 0) / 100));
            const sx = Math.round(rawW * trim);
            const sy = Math.round(rawH * trim);
            const sw = Math.max(20, Math.round(rawW * (1 - trim * 2)));
            const sh = Math.max(20, Math.round(rawH * (1 - trim * 2)));

            const dw = swap ? sh : sw;
            const dh = swap ? sw : sh;
            const scaled = clampCanvasSize(Math.min(1800, dw), Math.min(1800, dw) * (dh / dw));
            const cv = document.createElement('canvas');
            cv.width = scaled.width;
            cv.height = scaled.height;
            const ctx = cv.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, cv.width, cv.height);
            ctx.save();
            ctx.translate(cv.width / 2, cv.height / 2);
            ctx.rotate((item.rotation * Math.PI) / 180);
            const drawW = swap ? cv.height : cv.width;
            const drawH = swap ? cv.width : cv.height;
            ctx.drawImage(item.rawImg, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();

            if (item.filter !== 'original') {
                const idata = ctx.getImageData(0, 0, cv.width, cv.height);
                ctx.putImageData(applyDocumentFilter(idata, item.filter), 0, 0);
            }
            const blob = await canvasToBlob(cv, 'image/jpeg', 0.84);
            const url = tracker.create(blob);
            cv.width = 0; cv.height = 0;
            item.processedBlob = blob;
            item.thumbUrl = url;
        }

        function renderGrid() {
            workspace.classList.toggle('hidden', scans.length === 0);
            pagesGrid.innerHTML = '';
            scans.forEach((item, idx) => {
                const card = document.createElement('div');
                card.className = 'bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3 flex flex-col gap-2 shadow-sm';
                card.innerHTML = `
                    <div class="flex items-center justify-between text-xs font-bold">
                        <span>Scan #${idx + 1}</span>
                        <div class="flex gap-1">
                            <button type="button" data-sc-act="up" data-idx="${idx}" class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700">↑</button>
                            <button type="button" data-sc-act="down" data-idx="${idx}" class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700">↓</button>
                            <button type="button" data-sc-act="rot" data-idx="${idx}" class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700">↻</button>
                            <button type="button" data-sc-act="del" data-idx="${idx}" class="px-1.5 py-0.5 rounded bg-red-50 text-red-600">✕</button>
                        </div>
                    </div>
                    <div class="aspect-[3/4] bg-slate-100 dark:bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center">
                        <img src="${item.thumbUrl}" alt="Scan ${idx + 1}" class="max-w-full max-h-full object-contain">
                    </div>
                    <div class="flex items-center justify-between gap-2 text-[11px]">
                        <select data-sc-filter="${idx}" class="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs">
                            <option value="bw" ${item.filter === 'bw' ? 'selected' : ''}>Doc Clean B&amp;W</option>
                            <option value="high-contrast" ${item.filter === 'high-contrast' ? 'selected' : ''}>Crisp Contrast</option>
                            <option value="grayscale" ${item.filter === 'grayscale' ? 'selected' : ''}>Grayscale</option>
                            <option value="original" ${item.filter === 'original' ? 'selected' : ''}>Original</option>
                        </select>
                        <button type="button" data-sc-act="crop" data-idx="${idx}" class="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 font-semibold">Crop: ${item.cropPct}%</button>
                    </div>
                `;
                pagesGrid.appendChild(card);
            });
        }

        pagesGrid.addEventListener('click', async (e) => {
            const btn = e.target.closest('button[data-sc-act]');
            if (!btn) return;
            const idx = parseInt(btn.getAttribute('data-idx'), 10);
            const act = btn.getAttribute('data-sc-act');
            if (act === 'del') { scans.splice(idx, 1); renderGrid(); return; }
            if (act === 'up' && idx > 0) { [scans[idx - 1], scans[idx]] = [scans[idx], scans[idx - 1]]; renderGrid(); return; }
            if (act === 'down' && idx < scans.length - 1) { [scans[idx + 1], scans[idx]] = [scans[idx], scans[idx + 1]]; renderGrid(); return; }
            if (act === 'rot') { scans[idx].rotation = (scans[idx].rotation + 90) % 360; await renderScanItem(scans[idx]); renderGrid(); return; }
            if (act === 'crop') { scans[idx].cropPct = (scans[idx].cropPct + 4) % 16; await renderScanItem(scans[idx]); renderGrid(); }
        });

        pagesGrid.addEventListener('change', async (e) => {
            const sel = e.target.closest('select[data-sc-filter]');
            if (!sel) return;
            const idx = parseInt(sel.getAttribute('data-sc-filter'), 10);
            scans[idx].filter = sel.value;
            await renderScanItem(scans[idx]);
            renderGrid();
        });

        async function addScanFiles(files) {
            const defFilter = filterAllSel?.value || 'bw';
            for (const f of Array.from(files || [])) {
                try {
                    const img = await loadImageElement(f);
                    const item = { id: Math.random(), rawImg: img, rotation: 0, filter: defFilter, cropPct: 0 };
                    await renderScanItem(item);
                    scans.push(item);
                } catch (_) {}
            }
            renderGrid();
        }

        [camInput, galInput].forEach(inp => {
            if (inp) inp.addEventListener('change', (e) => { addScanFiles(e.target.files); inp.value = ''; });
        });

        const dropped = registry()?.consumeDroppedFile?.(['.png', '.jpg', '.jpeg', '.webp']);
        if (dropped) setTimeout(() => addScanFiles([dropped]), 50);

        if (runOcrBtn) {
            runOcrBtn.addEventListener('click', async () => {
                if (!scans.length) return alert('Capture or upload at least one page image first.');
                ocrCancelled = false;
                runOcrBtn.disabled = true;
                if (cancelOcrBtn) cancelOcrBtn.classList.remove('hidden');
                if (ocrStatus) ocrStatus.textContent = 'Loading Tesseract.js WASM OCR engine (single-threaded browser mode)...';

                let worker = null;
                try {
                    await loadScript(TESSERACT_CDN_URL);
                    if (!global.Tesseract?.createWorker) throw new Error('Tesseract.js failed to load.');
                    const lang = ocrLangSel?.value || 'eng';
                    worker = await global.Tesseract.createWorker(lang, 1, {
                        logger: (m) => {
                            if (ocrStatus && m.status) {
                                ocrStatus.textContent = `${m.status} ${m.progress ? Math.round(m.progress * 100) + '%' : ''}`;
                            }
                        }
                    });

                    const pageTexts = [];
                    for (let i = 0; i < scans.length; i++) {
                        if (ocrCancelled) throw new Error('OCR cancelled.');
                        if (ocrStatus) ocrStatus.textContent = `Reading text on scan ${i + 1} of ${scans.length}...`;
                        const res = await worker.recognize(scans[i].processedBlob);
                        const txt = (res?.data?.text || '').trim();
                        scans[i].ocrText = txt;
                        pageTexts.push(`--- Scan ${i + 1} ---\n${txt || '[No text recognized — try Brighter B&W or manual edit]'}`);
                    }
                    if (ocrTextArea) ocrTextArea.value = pageTexts.join('\n\n');
                    if (ocrStatus) ocrStatus.textContent = `OCR complete (${lang}). Review & edit any recognition mistakes below before building PDF.`;
                } catch (err) {
                    if (ocrStatus) ocrStatus.textContent = err.message || 'OCR stopped.';
                } finally {
                    if (worker) { try { await worker.terminate(); } catch (_) {} }
                    runOcrBtn.disabled = false;
                    if (cancelOcrBtn) cancelOcrBtn.classList.add('hidden');
                }
            });
        }
        if (cancelOcrBtn) cancelOcrBtn.addEventListener('click', () => { ocrCancelled = true; });

        if (dlTxtBtn && ocrTextArea) {
            dlTxtBtn.addEventListener('click', () => {
                c.downloadBlob(new Blob([ocrTextArea.value || ''], { type: 'text/plain;charset=utf-8' }), 'scanned_notes_ocr.txt');
            });
        }

        if (buildPdfBtn) {
            buildPdfBtn.addEventListener('click', async () => {
                if (!scans.length) return alert('Add at least one scan first.');
                buildPdfBtn.disabled = true;
                try {
                    const PDFLib = await c.ensurePdfLib();
                    const pdfDoc = await PDFLib.PDFDocument.create();
                    const font = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);

                    for (let i = 0; i < scans.length; i++) {
                        const s = scans[i];
                        const img = await pdfDoc.embedJpg(new Uint8Array(await s.processedBlob.arrayBuffer()));
                        const pg = pdfDoc.addPage([595.28, 841.89]);
                        const ratio = Math.min(595.28 / img.width, 841.89 / img.height);
                        const dw = img.width * ratio;
                        const dh = img.height * ratio;
                        const ox = (595.28 - dw) / 2;
                        const oy = (841.89 - dh) / 2;

                        // Embed invisible Latin/WinAnsi text layer behind scan image so PDF becomes searchable in viewers
                        const ocrStr = (s.ocrText || '').replace(/[^\x20-\x7e\n]/g, ' ').trim();
                        if (ocrStr) {
                            const lines = ocrStr.split(/\r?\n/).slice(0, 60);
                            lines.forEach((ln, li) => {
                                if (!ln) return;
                                try {
                                    pg.drawText(ln.slice(0, 120), {
                                        x: 20,
                                        y: Math.max(16, 815 - li * 13),
                                        size: 9,
                                        font,
                                        color: PDFLib.rgb(1, 1, 1),
                                        opacity: 0.01
                                    });
                                } catch (_) {}
                            });
                        }
                        pg.drawImage(img, { x: ox, y: oy, width: dw, height: dh });
                    }

                    const outBytes = new Uint8Array(await pdfDoc.save({ useObjectStreams: true }));
                    const blob = new Blob([outBytes], { type: 'application/pdf' });
                    const url = tracker.create(blob);
                    if (dlPdfLink) { dlPdfLink.href = url; dlPdfLink.download = 'scanned_document.pdf'; dlPdfLink.classList.remove('hidden'); }
                    if (pdfMeta) pdfMeta.textContent = `Built ${scans.length}-page PDF • ${c.formatBytes(blob.size)}`;
                } catch (err) {
                    alert(err.message);
                } finally {
                    buildPdfBtn.disabled = false;
                }
            });
        }

        bindRelated('scan-to-pdf');
    }

    /* =========================================================================
       4. ASSIGNMENT BUILDER (/assignment-builder/)
       ========================================================================= */
    function initAssignmentBuilder() {
        const input = document.getElementById('asg-input');
        const listEl = document.getElementById('asg-list');
        const buildBtn = document.getElementById('btn-asg-build');
        const saveProfileCb = document.getElementById('asg-save-profile');
        const dlLink = document.getElementById('btn-asg-dl');
        const prevBtn = document.getElementById('btn-asg-preview');
        const warnBox = document.getElementById('asg-warn');
        const metaOut = document.getElementById('asg-meta');

        if (!input || !buildBtn) return;
        if (input.dataset.bound === 'true') return;
        input.dataset.bound = 'true';

        const c = core();
        const tracker = c.createObjectUrlTracker();
        const files = [];
        const PROFILE_KEY = 'articlarity_asg_profile_v1';

        const FIELDS = ['asg-inst', 'asg-course', 'asg-title', 'asg-student', 'asg-roll', 'asg-prof'];
        try {
            const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
            if (saved) FIELDS.forEach(id => { if (saved[id] && document.getElementById(id)) document.getElementById(id).value = saved[id]; });
        } catch (_) {}

        function renderList() {
            if (!listEl) return;
            listEl.innerHTML = files.map((f, idx) => `
                <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                    <span class="font-semibold truncate">${idx + 1}. ${escapeHtml(f.name)} (${c.formatBytes(f.size)})</span>
                    <div class="flex gap-1 shrink-0">
                        <button type="button" data-asg-mv="${idx}:-1" class="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700">↑</button>
                        <button type="button" data-asg-mv="${idx}:1" class="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700">↓</button>
                        <button type="button" data-asg-del="${idx}" class="px-2 py-0.5 rounded bg-red-100 text-red-600">✕</button>
                    </div>
                </div>
            `).join('');
            listEl.querySelectorAll('button[data-asg-del]').forEach(b => {
                b.addEventListener('click', () => { files.splice(parseInt(b.getAttribute('data-asg-del'), 10), 1); renderList(); });
            });
            listEl.querySelectorAll('button[data-asg-mv]').forEach(b => {
                b.addEventListener('click', () => {
                    const [i, d] = b.getAttribute('data-asg-mv').split(':').map(Number);
                    const j = i + d;
                    if (j >= 0 && j < files.length) { [files[i], files[j]] = [files[j], files[i]]; renderList(); }
                });
            });
        }

        input.addEventListener('change', (e) => {
            files.push(...Array.from(e.target.files || []));
            input.value = '';
            renderList();
        });
        const dropped = registry()?.consumeDroppedFile?.(['.pdf', '.png', '.jpg', '.jpeg', '.webp']);
        if (dropped) { files.push(dropped); renderList(); }

        buildBtn.addEventListener('click', async () => {
            if (warnBox) warnBox.classList.add('hidden');
            if (!files.length) return alert('Add at least one PDF or photo of your assignment pages.');
            buildBtn.disabled = true;

            try {
                if (saveProfileCb?.checked) {
                    const data = {};
                    FIELDS.forEach(id => { data[id] = document.getElementById(id)?.value || ''; });
                    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(data)); } catch (_) {}
                }

                const inst = (document.getElementById('asg-inst')?.value || 'Department of Studies').trim();
                const course = (document.getElementById('asg-course')?.value || 'Course Assignment').trim();
                const title = (document.getElementById('asg-title')?.value || 'Assignment Submission').trim();
                const student = (document.getElementById('asg-student')?.value || 'Student Name').trim();
                const roll = (document.getElementById('asg-roll')?.value || 'Roll No').trim();
                const dateStr = document.getElementById('asg-date')?.value || new Date().toISOString().slice(0, 10);
                const addCover = Boolean(document.getElementById('asg-cover-cb')?.checked);
                const addNums = Boolean(document.getElementById('asg-nums-cb')?.checked);
                const maxMb = parseFloat(document.getElementById('asg-max-mb')?.value || '0') || 0;

                const PDFLib = await c.ensurePdfLib();
                const doc = await PDFLib.PDFDocument.create();
                const boldFont = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
                const regFont = await doc.embedFont(PDFLib.StandardFonts.Helvetica);

                if (addCover) {
                    // Render Unicode-safe cover page cleanly via high-DPI Canvas -> PNG so regional names/symbols work
                    const cv = document.createElement('canvas');
                    cv.width = 1190; cv.height = 1684;
                    const ctx = cv.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, cv.width, cv.height);
                    ctx.strokeStyle = '#1e40af';
                    ctx.lineWidth = 6;
                    ctx.strokeRect(64, 64, cv.width - 128, cv.height - 128);
                    ctx.fillStyle = '#1e3a8a';
                    ctx.textAlign = 'center';
                    ctx.font = 'bold 42px Inter, Arial, sans-serif';
                    ctx.fillText(inst.slice(0, 52), cv.width / 2, 260);
                    ctx.fillStyle = '#475569';
                    ctx.font = 'bold 28px Inter, Arial, sans-serif';
                    ctx.fillText(course.slice(0, 60), cv.width / 2, 340);
                    ctx.fillStyle = '#0f172a';
                    ctx.font = '800 54px Inter, Arial, sans-serif';
                    ctx.fillText(title.slice(0, 38), cv.width / 2, 620);

                    ctx.textAlign = 'left';
                    ctx.fillStyle = '#f8fafc';
                    ctx.fillRect(160, 860, cv.width - 320, 420);
                    ctx.strokeStyle = '#cbd5e1';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(160, 860, cv.width - 320, 420);
                    ctx.fillStyle = '#1e293b';
                    ctx.font = 'bold 30px Inter, Arial, sans-serif';
                    ctx.fillText(`Submitted by: ${student}`, 210, 960);
                    ctx.fillText(`Roll / ID No: ${roll}`, 210, 1040);
                    ctx.fillText(`Submission Date: ${dateStr}`, 210, 1120);

                    const coverBlob = await canvasToBlob(cv, 'image/jpeg', 0.9);
                    cv.width = 0; cv.height = 0;
                    const coverImg = await doc.embedJpg(new Uint8Array(await coverBlob.arrayBuffer()));
                    doc.addPage([595.28, 841.89]).drawImage(coverImg, { x: 0, y: 0, width: 595.28, height: 841.89 });
                }

                for (const f of files) {
                    if (/\.pdf$/i.test(f.name)) {
                        const { pdfDoc } = await c.loadPdfDocument(f);
                        const copied = await doc.copyPages(pdfDoc, pdfDoc.getPageIndices());
                        copied.forEach(p => doc.addPage(p));
                    } else {
                        const img = await loadImageElement(f);
                        const dims = clampCanvasSize(Math.min(1600, img.naturalWidth || 1200), (Math.min(1600, img.naturalWidth || 1200) * (img.naturalHeight || 1600)) / (img.naturalWidth || 1200));
                        const cv = document.createElement('canvas');
                        cv.width = dims.width; cv.height = dims.height;
                        const ctx = cv.getContext('2d');
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(0, 0, cv.width, cv.height);
                        ctx.drawImage(img, 0, 0, cv.width, cv.height);
                        const jb = await canvasToBlob(cv, 'image/jpeg', 0.82);
                        cv.width = 0; cv.height = 0;
                        const jpg = await doc.embedJpg(new Uint8Array(await jb.arrayBuffer()));
                        const pg = doc.addPage([595.28, 841.89]);
                        const ratio = Math.min((595.28 - 32) / jpg.width, (841.89 - 48) / jpg.height);
                        pg.drawImage(jpg, {
                            x: (595.28 - jpg.width * ratio) / 2,
                            y: (841.89 - jpg.height * ratio) / 2 + 6,
                            width: jpg.width * ratio,
                            height: jpg.height * ratio
                        });
                    }
                }

                let bytes = new Uint8Array(await doc.save({ useObjectStreams: true }));
                if (addNums) {
                    bytes = await c.addPageNumbersBytes(bytes, {
                        position: 'bottom-center',
                        format: 'pg_nb_of_total',
                        fontSize: 10,
                        skipFirst: addCover,
                        rangeSpec: 'all'
                    });
                }

                if (maxMb > 0 && bytes.length > maxMb * 1024 * 1024) {
                    if (warnBox) {
                        warnBox.textContent = `Output is ${c.formatBytes(bytes.length)} vs target ${maxMb} MB. Try running Compress PDF on the downloaded file — heavy compression may soften small handwritten text.`;
                        warnBox.classList.remove('hidden');
                    }
                }

                const blob = new Blob([bytes], { type: 'application/pdf' });
                const url = tracker.create(blob);
                const outName = c.sanitizeFilename(`${roll || 'student'}_${title.slice(0, 24)}.pdf`);
                if (dlLink) { dlLink.href = url; dlLink.download = outName; dlLink.classList.remove('hidden'); }
                if (prevBtn) {
                    prevBtn.classList.remove('hidden');
                    prevBtn.onclick = () => typeof global.showPreview === 'function' ? global.showPreview(url, outName) : window.open(url, '_blank');
                }
                if (metaOut) metaOut.textContent = `${outName} • ${c.formatBytes(blob.size)}`;
            } catch (err) {
                alert(err.message || 'Assignment build failed.');
            } finally {
                buildBtn.disabled = false;
            }
        });

        bindRelated('assignment-builder');
    }

    /* =========================================================================
       5. SECURE PDF REDACTOR (/redact-pdf/)
       ========================================================================= */
    function initSecureRedactor() {
        const input = document.getElementById('red-input');
        const workspace = document.getElementById('red-workspace');
        const stage = document.getElementById('red-stage');
        const pageCanvas = document.getElementById('red-canvas');
        const overlayCanvas = document.getElementById('red-overlay');
        const prevBtn = document.getElementById('btn-red-prev');
        const nextBtn = document.getElementById('btn-red-next');
        const undoBtn = document.getElementById('btn-red-undo');
        const findIn = document.getElementById('red-search');
        const findBtn = document.getElementById('btn-red-find');
        const applyBtn = document.getElementById('btn-red-apply');
        const verifyBox = document.getElementById('red-verify');
        const dlLink = document.getElementById('btn-red-dl');
        const pageLbl = document.getElementById('red-page-lbl');
        const errBox = document.getElementById('red-error');

        if (!input || !workspace || !pageCanvas || !overlayCanvas) return;
        if (input.dataset.bound === 'true') return;
        input.dataset.bound = 'true';

        const c = core();
        const tracker = c.createObjectUrlTracker();
        let currentBytes = null;
        let currentName = 'document.pdf';
        let pdfJsDoc = null;
        let totalPages = 0;
        let curPage = 1;
        let boxesByPage = new Map(); // pageNum -> Array<{x, y, w, h}> normalized 0..1
        let searchedTerms = [];
        let dragging = false;
        let startPt = null;

        function redrawOverlay(tempBox = null) {
            const ctx = overlayCanvas.getContext('2d');
            ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
            const boxes = boxesByPage.get(curPage) || [];
            ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
            boxes.forEach(b => {
                ctx.fillRect(b.x * overlayCanvas.width, b.y * overlayCanvas.height, b.w * overlayCanvas.width, b.h * overlayCanvas.height);
            });
            if (tempBox) {
                ctx.fillStyle = 'rgba(220, 38, 38, 0.45)';
                ctx.fillRect(tempBox.x * overlayCanvas.width, tempBox.y * overlayCanvas.height, tempBox.w * overlayCanvas.width, tempBox.h * overlayCanvas.height);
            }
        }

        async function renderPage(p) {
            const page = await pdfJsDoc.getPage(p);
            const vp = page.getViewport({ scale: 1.25 });
            pageCanvas.width = overlayCanvas.width = Math.max(1, Math.round(vp.width));
            pageCanvas.height = overlayCanvas.height = Math.max(1, Math.round(vp.height));
            await page.render({ canvasContext: pageCanvas.getContext('2d'), viewport: vp }).promise;
            if (pageLbl) pageLbl.textContent = `Page ${p} of ${totalPages}`;
            redrawOverlay();
        }

        overlayCanvas.addEventListener('pointerdown', (e) => {
            const r = overlayCanvas.getBoundingClientRect();
            dragging = true;
            startPt = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
        });
        overlayCanvas.addEventListener('pointermove', (e) => {
            if (!dragging || !startPt) return;
            const r = overlayCanvas.getBoundingClientRect();
            const cx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
            const cy = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
            redrawOverlay({
                x: Math.min(startPt.x, cx),
                y: Math.min(startPt.y, cy),
                w: Math.abs(cx - startPt.x),
                h: Math.abs(cy - startPt.y)
            });
        });
        global.addEventListener('pointerup', (e) => {
            if (!dragging || !startPt) return;
            dragging = false;
            const r = overlayCanvas.getBoundingClientRect();
            const cx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
            const cy = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
            const box = {
                x: Math.min(startPt.x, cx),
                y: Math.min(startPt.y, cy),
                w: Math.abs(cx - startPt.x),
                h: Math.abs(cy - startPt.y)
            };
            startPt = null;
            if (box.w > 0.01 && box.h > 0.01) {
                const list = boxesByPage.get(curPage) || [];
                list.push(box);
                boxesByPage.set(curPage, list);
            }
            redrawOverlay();
        });

        if (undoBtn) {
            undoBtn.addEventListener('click', () => {
                const list = boxesByPage.get(curPage) || [];
                list.pop();
                redrawOverlay();
            });
        }
        if (prevBtn) prevBtn.addEventListener('click', () => { if (curPage > 1) { curPage--; renderPage(curPage); } });
        if (nextBtn) nextBtn.addEventListener('click', () => { if (curPage < totalPages) { curPage++; renderPage(curPage); } });

        if (findBtn && findIn) {
            findBtn.addEventListener('click', async () => {
                if (!pdfJsDoc) return;
                const needle = (findIn.value || '').trim().toLowerCase();
                if (!needle) return alert('Enter a word, email, or number to locate & box.');
                searchedTerms.push(needle);
                let hits = 0;
                for (let p = 1; p <= totalPages; p++) {
                    const page = await pdfJsDoc.getPage(p);
                    const vp = page.getViewport({ scale: 1 });
                    const tc = await page.getTextContent();
                    const list = boxesByPage.get(p) || [];
                    for (const item of tc.items || []) {
                        if ((item.str || '').toLowerCase().includes(needle) && item.transform) {
                            const tx = item.transform[4];
                            const ty = item.transform[5];
                            const w = Math.max(12, item.width || needle.length * 6);
                            const h = Math.max(12, item.height || 12);
                            const [vx, vy] = vp.convertToViewportPoint(tx, ty + h);
                            list.push({
                                x: Math.max(0, vx / vp.width - 0.005),
                                y: Math.max(0, vy / vp.height - 0.005),
                                w: Math.min(1, w / vp.width + 0.015),
                                h: Math.min(1, (h * 1.35) / vp.height)
                            });
                            hits++;
                        }
                    }
                    boxesByPage.set(p, list);
                }
                redrawOverlay();
                alert(hits ? `Boxed ${hits} matching text occurrences across document.` : 'No embedded text matches found (if this is a scanned image PDF, draw black boxes manually).');
            });
        }

        async function loadFile(file) {
            if (errBox) errBox.classList.add('hidden');
            try {
                const { pdfDoc, bytes } = await c.loadPdfDocument(file);
                if (pdfJsDoc) { try { await pdfJsDoc.destroy(); } catch (_) {} }
                pdfJsDoc = (await c.openPdfJsDocument(bytes)).pdf;
                currentBytes = bytes;
                currentName = file.name;
                totalPages = pdfDoc.getPageCount();
                curPage = 1;
                boxesByPage = new Map();
                searchedTerms = [];
                workspace.classList.remove('hidden');
                if (verifyBox) verifyBox.classList.add('hidden');
                await renderPage(1);
            } catch (err) {
                if (errBox) { errBox.textContent = err.message; errBox.classList.remove('hidden'); }
            }
        }

        input.addEventListener('change', (e) => { if (e.target.files?.[0]) loadFile(e.target.files[0]); input.value = ''; });
        const dropped = registry()?.consumeDroppedFile?.(['.pdf']);
        if (dropped) setTimeout(() => loadFile(dropped), 50);

        if (applyBtn) {
            applyBtn.addEventListener('click', async () => {
                if (!pdfJsDoc) return;
                applyBtn.disabled = true;
                try {
                    const PDFLib = await c.ensurePdfLib();
                    const cleanDoc = await PDFLib.PDFDocument.create();

                    for (let p = 1; p <= totalPages; p++) {
                        const page = await pdfJsDoc.getPage(p);
                        const ptVp = page.getViewport({ scale: 1.0 });
                        const rVp = page.getViewport({ scale: 2.0 });
                        const dims = clampCanvasSize(rVp.width, rVp.height);
                        const cv = document.createElement('canvas');
                        cv.width = dims.width; cv.height = dims.height;
                        const ctx = cv.getContext('2d');
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(0, 0, cv.width, cv.height);
                        await page.render({ canvasContext: ctx, viewport: page.getViewport({ scale: (dims.width / ptVp.width) }) }).promise;

                        ctx.fillStyle = '#000000';
                        (boxesByPage.get(p) || []).forEach(b => {
                            ctx.fillRect(b.x * cv.width, b.y * cv.height, b.w * cv.width, b.h * cv.height);
                        });

                        const pngBlob = await canvasToBlob(cv, 'image/png');
                        cv.width = 0; cv.height = 0;
                        const img = await cleanDoc.embedPng(new Uint8Array(await pngBlob.arrayBuffer()));
                        cleanDoc.addPage([ptVp.width, ptVp.height]).drawImage(img, { x: 0, y: 0, width: ptVp.width, height: ptVp.height });
                    }

                    const flattenedBytes = new Uint8Array(await cleanDoc.save({ updateMetadata: false }));
                    const stripped = await c.stripPdfMetadata(flattenedBytes);

                    // Re-read exported PDF with PDF.js to verify 0 searchable text remains
                    let remainingTextLen = 0;
                    const { pdf: outPdf } = await c.openPdfJsDocument(stripped.bytes);
                    for (let p = 1; p <= outPdf.numPages; p++) {
                        const pg = await outPdf.getPage(p);
                        const tc = await pg.getTextContent();
                        remainingTextLen += (tc.items || []).reduce((acc, it) => acc + (it.str || '').trim().length, 0);
                    }
                    try { await outPdf.destroy(); } catch (_) {}

                    const blob = new Blob([stripped.bytes], { type: 'application/pdf' });
                    const url = tracker.create(blob);
                    if (dlLink) { dlLink.href = url; dlLink.download = `redacted_${c.sanitizeFilename(currentName)}`; dlLink.classList.remove('hidden'); }
                    if (verifyBox) {
                        verifyBox.textContent = `Verified Redaction: Rebuilt flat pages without bookmarks, annotations, form fields, Info/XMP metadata (${stripped.verifiedClean ? 'scrubbed' : 'check'}), and ${remainingTextLen} selectable characters remaining. Always visually inspect every page before sharing.`;
                        verifyBox.classList.remove('hidden');
                    }
                } catch (err) {
                    alert(err.message || 'Redaction failed.');
                } finally {
                    applyBtn.disabled = false;
                }
            });
        }

        bindRelated('redact-pdf');
    }

    /* =========================================================================
       6. WORKFLOW RECIPES (/recipes/) & CONVERTER HUB (/converter/)
       ========================================================================= */
    function initWorkflowRecipes() {
        const input = document.getElementById('rcp-input');
        const runBtn = document.getElementById('btn-rcp-run');
        const exportJsonBtn = document.getElementById('btn-rcp-export-json');
        const importJsonIn = document.getElementById('rcp-import-json');
        const dlLink = document.getElementById('btn-rcp-dl');
        const statusEl = document.getElementById('rcp-status');

        if (!input || !runBtn) return;
        if (input.dataset.bound === 'true') return;
        input.dataset.bound = 'true';

        const c = core();
        const tracker = c.createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;

        function readRecipe() {
            return {
                rotateDeg: parseInt(document.getElementById('rcp-rot')?.value || '0', 10) || 0,
                addNumbers: Boolean(document.getElementById('rcp-num-on')?.checked),
                watermarkText: (document.getElementById('rcp-wm-text')?.value || '').trim(),
                stripMeta: Boolean(document.getElementById('rcp-meta-on')?.checked),
                compressLossless: Boolean(document.getElementById('rcp-cmp-on')?.checked)
            };
        }

        document.querySelectorAll('button[data-rcp-preset]').forEach(btn => {
            btn.addEventListener('click', () => {
                const p = btn.getAttribute('data-rcp-preset');
                if (p === 'safe-share') {
                    document.getElementById('rcp-rot').value = '0';
                    document.getElementById('rcp-num-on').checked = false;
                    document.getElementById('rcp-wm-text').value = 'CONFIDENTIAL';
                    document.getElementById('rcp-meta-on').checked = true;
                    document.getElementById('rcp-cmp-on').checked = true;
                } else if (p === 'submission') {
                    document.getElementById('rcp-rot').value = '0';
                    document.getElementById('rcp-num-on').checked = true;
                    document.getElementById('rcp-wm-text').value = '';
                    document.getElementById('rcp-meta-on').checked = true;
                    document.getElementById('rcp-cmp-on').checked = true;
                }
            });
        });

        input.addEventListener('change', async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
                const { bytes } = await c.loadPdfDocument(f);
                currentFile = f; currentBytes = bytes;
                if (statusEl) statusEl.textContent = `Ready: ${f.name} (${c.formatBytes(bytes.length)})`;
            } catch (err) {
                alert(err.message);
            }
            input.value = '';
        });
        const dropped = registry()?.consumeDroppedFile?.(['.pdf']);
        if (dropped) {
            c.loadPdfDocument(dropped).then(({ bytes }) => {
                currentFile = dropped; currentBytes = bytes;
                if (statusEl) statusEl.textContent = `Ready: ${dropped.name}`;
            }).catch(() => {});
        }

        if (exportJsonBtn) {
            exportJsonBtn.addEventListener('click', () => {
                c.downloadBlob(new Blob([JSON.stringify(readRecipe(), null, 2)], { type: 'application/json' }), 'articlarity_recipe.json');
            });
        }
        if (importJsonIn) {
            importJsonIn.addEventListener('change', async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                    const obj = JSON.parse(await f.text());
                    if (obj.rotateDeg !== undefined) document.getElementById('rcp-rot').value = String(obj.rotateDeg);
                    if (obj.addNumbers !== undefined) document.getElementById('rcp-num-on').checked = Boolean(obj.addNumbers);
                    if (obj.watermarkText !== undefined) document.getElementById('rcp-wm-text').value = String(obj.watermarkText);
                    if (obj.stripMeta !== undefined) document.getElementById('rcp-meta-on').checked = Boolean(obj.stripMeta);
                    if (obj.compressLossless !== undefined) document.getElementById('rcp-cmp-on').checked = Boolean(obj.compressLossless);
                } catch (_) { alert('Invalid recipe JSON.'); }
            });
        }

        runBtn.addEventListener('click', async () => {
            if (!currentBytes || !currentFile) return alert('Select a PDF first.');
            runBtn.disabled = true;
            try {
                const cfg = readRecipe();
                let working = currentBytes;

                if (cfg.rotateDeg) {
                    if (statusEl) statusEl.textContent = `Step: Rotating ${cfg.rotateDeg}°...`;
                    working = await c.rotatePdfBytes(working, { angle: cfg.rotateDeg, mode: 'relative' });
                }
                if (cfg.addNumbers) {
                    if (statusEl) statusEl.textContent = 'Step: Stamping page numbers...';
                    working = await c.addPageNumbersBytes(working, { position: 'bottom-center', format: 'pg_nb_of_total' });
                }
                if (cfg.watermarkText) {
                    if (statusEl) statusEl.textContent = 'Step: Applying watermark...';
                    working = await c.addWatermarkBytes(working, { text: cfg.watermarkText, opacity: 0.35, rotation: 45 });
                }
                if (cfg.compressLossless) {
                    if (statusEl) statusEl.textContent = 'Step: Packing lossless object streams...';
                    const { PDFLib, pdfDoc } = await c.loadPdfDocument(working);
                    const fresh = await PDFLib.PDFDocument.create();
                    const copied = await fresh.copyPages(pdfDoc, pdfDoc.getPageIndices());
                    copied.forEach(p => fresh.addPage(p));
                    const packed = new Uint8Array(await fresh.save({ useObjectStreams: true }));
                    if (packed.length < working.length) working = packed;
                }
                if (cfg.stripMeta) {
                    if (statusEl) statusEl.textContent = 'Step: Scrubbing metadata & XMP...';
                    const res = await c.stripPdfMetadata(working);
                    working = res.bytes;
                }

                const blob = new Blob([working], { type: 'application/pdf' });
                const url = tracker.create(blob);
                if (dlLink) { dlLink.href = url; dlLink.download = `recipe_${c.sanitizeFilename(currentFile.name)}`; dlLink.classList.remove('hidden'); }
                if (statusEl) statusEl.textContent = `Recipe finished! Final size: ${c.formatBytes(blob.size)}`;
            } catch (err) {
                alert(err.message);
            } finally {
                runBtn.disabled = false;
            }
        });

        bindRelated('recipes');
    }

    function initConverterHub() {
        const input = document.getElementById('conv-input');
        const dropzone = document.getElementById('conv-dropzone');
        const actionsPanel = document.getElementById('conv-panel');
        const metaLbl = document.getElementById('conv-meta');
        const cardsWrap = document.getElementById('conv-actions');
        const docxPreview = document.getElementById('conv-docx-preview');
        const docxHtmlBox = document.getElementById('conv-docx-html');
        const docxPrintBtn = document.getElementById('btn-conv-docx-print');

        if (!input || !actionsPanel) return;
        if (input.dataset.bound === 'true') return;
        input.dataset.bound = 'true';

        const c = core();
        const reg = registry();

        async function handleAnyFile(file) {
            if (!file || !reg) return;
            docxPreview?.classList.add('hidden');
            const info = reg.resolveDropActions(file);
            if (metaLbl) metaLbl.textContent = `${file.name} • ${c.formatBytes(file.size)} • ${info.label}`;

            if (/\.docx$/i.test(file.name)) {
                try {
                    await loadScript(MAMMOTH_CDN_URL);
                    await loadScript(DOMPURIFY_CDN_URL);
                    const ab = await file.arrayBuffer();
                    const res = await global.mammoth.convertToHtml({ arrayBuffer: ab });
                    // Strictly sanitize Mammoth HTML output via DOMPurify before injecting into DOM
                    const cleanHtml = global.DOMPurify
                        ? global.DOMPurify.sanitize(res.value || '')
                        : (res.value || '').replace(/<script[\s\S]*?<\/script>/gi, '');
                    if (docxHtmlBox) docxHtmlBox.innerHTML = cleanHtml;
                    docxPreview?.classList.remove('hidden');
                } catch (_) {}
            }

            if (cardsWrap) {
                cardsWrap.innerHTML = info.recommendedIds
                    .map(id => reg.getToolById(id))
                    .filter(Boolean)
                    .map(t => `
                        <button type="button" data-conv-go="${escapeHtml(t.path)}"
                            class="flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left shadow-sm transition-all">
                            <span class="text-2xl">${t.icon}</span>
                            <div>
                                <div class="text-sm font-bold text-slate-900 dark:text-white">${escapeHtml(t.title)}</div>
                                <div class="text-xs text-slate-500 dark:text-slate-400">Open cleanly with this file</div>
                            </div>
                        </button>
                    `).join('');
                cardsWrap.querySelectorAll('button[data-conv-go]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        reg.stashDroppedFile(file);
                        const p = btn.getAttribute('data-conv-go');
                        if (typeof global.navigate === 'function') global.navigate(p);
                        else global.location.href = p;
                    });
                });
            }
            actionsPanel.classList.remove('hidden');
        }

        if (docxPrintBtn && docxHtmlBox) {
            docxPrintBtn.addEventListener('click', () => {
                const w = window.open('', '_blank', 'width=850,height=950');
                if (!w) return alert('Allow popups to print DOCX to PDF.');
                w.document.write(`<!DOCTYPE html><html><head><title>DOCX Print Preview</title><style>body{font-family:system-ui,sans-serif;padding:36px;line-height:1.5;max-width:780px;margin:auto;}table{border-collapse:collapse;width:100%;}td,th{border:1px solid #cbd5e1;padding:6px;}</style></head><body>${docxHtmlBox.innerHTML}</body></html>`);
                w.document.close();
                w.focus();
                w.print();
            });
        }

        input.addEventListener('change', (e) => { if (e.target.files?.[0]) handleAnyFile(e.target.files[0]); input.value = ''; });
        if (dropzone) {
            ['dragenter', 'dragover'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('border-blue-600'); }));
            ['dragleave', 'drop'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('border-blue-600'); }));
            dropzone.addEventListener('drop', e => { if (e.dataTransfer?.files?.[0]) handleAnyFile(e.dataTransfer.files[0]); });
        }
        const dropped = reg?.consumeDroppedFile?.();
        if (dropped) setTimeout(() => handleAnyFile(dropped), 50);

        bindRelated('converter');
    }

    function initCompressorPresetsHook() {
        const wrap = document.getElementById('img-exam-presets');
        const targetIn = document.getElementById('target-kb');
        const modeAuto = document.getElementById('mode-auto');
        const btnAuto = document.getElementById('btn-auto-compress');
        if (!wrap || wrap.dataset.bound === 'true') return;
        wrap.dataset.bound = 'true';

        wrap.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-preset-kb]');
            if (!btn || !targetIn) return;
            targetIn.value = btn.getAttribute('data-preset-kb');
            if (modeAuto) modeAuto.click();
            if (btnAuto && !btnAuto.disabled) btnAuto.click();
        });
    }

    global.ArticlarityStudentMedia = {
        initApplicationKit,
        initImageStudio,
        initScanToPdf,
        initAssignmentBuilder,
        initSecureRedactor,
        initWorkflowRecipes,
        initConverterHub,
        initCompressorPresetsHook,
        clampCanvasSize
    };
})(typeof window !== 'undefined' ? window : globalThis);
