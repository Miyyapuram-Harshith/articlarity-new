/**
 * Articlarity Universal File & PDF Splitter Studio
 * 100% Client-Side JS (zero server uploads)
 *
 * Supports:
 * - PDF (.pdf): visual thumbnail selector, range extraction, multi-range ZIP,
 *   explode all pages, equal chunks, target max file size (KB/MB), remove pages,
 *   odd/even split, plus PDF or PNG/JPG image export.
 * - PowerPoint (.pptx, .ppt, .ppsx): slide thumbnail selector, extract/chunk/remove,
 *   output as lossless native .pptx (for .pptx), PDF (with searchable text), or PNG images.
 * - Images (.jpg, .png, .webp, .gif, .bmp): live NxM poster/carousel grid slicer
 *   exporting PNG/JPG ZIP or multi-page Printable Poster PDF.
 * - Text/CSV/Code/Logs (.txt, .csv, .tsv, .md, .json, .log, .xml):
 *   split by line count (preserving CSV header!), equal parts, max KB/MB, or regex/delimiter.
 * - ZIP & Any Binary File (.zip, .bin, .docx, .mp4, etc.):
 *   ZIP selective extractor/re-packer OR byte-level binary part splitter with SHA-256 manifest.
 */
(function (global) {
    'use strict';

    const TEXT_EXT_RE = /\.(txt|csv|tsv|md|markdown|json|jsonl|log|xml|html|yml|yaml|sql|py|js|ts|css)$/i;
    const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
    const PPT_EXT_RE = /\.(pptx?|ppsx?)$/i;
    const PDF_EXT_RE = /\.pdf$/i;
    const ZIP_EXT_RE = /\.zip$/i;

    function yieldToUI() {
        return new Promise((resolve) => setTimeout(resolve, 0));
    }

    function formatBytes(bytes) {
        if (!bytes) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
        return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function stemAndExt(fileName) {
        const idx = fileName.lastIndexOf('.');
        if (idx <= 0) return { stem: fileName, ext: '' };
        return { stem: fileName.slice(0, idx), ext: fileName.slice(idx) };
    }

    function assetUrl(relPath) {
        if (global.location.protocol !== 'file:') return '/' + relPath.replace(/^\/+/, '');
        const prefix = document.querySelector('script[src*="../script.js"]') ? '../' : '';
        return prefix + relPath.replace(/^\/+/, '');
    }

    async function loadScriptOnce(urls, checkFn) {
        if (checkFn()) return;
        for (const url of urls) {
            try {
                await new Promise((resolve, reject) => {
                    const s = document.createElement('script');
                    s.src = url;
                    s.async = true;
                    s.onload = resolve;
                    s.onerror = () => reject(new Error('Failed to load ' + url));
                    document.head.appendChild(s);
                });
                if (checkFn()) return;
            } catch (_) {}
        }
        if (!checkFn()) throw new Error('Required client-side library failed to load.');
    }

    async function ensureJSZip() {
        await loadScriptOnce([
            'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
            'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'
        ], () => typeof global.JSZip !== 'undefined');
        return global.JSZip;
    }

    async function ensurePDFLib() {
        await loadScriptOnce([
            'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
            'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js',
            'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js'
        ], () => typeof global.PDFLib !== 'undefined');
        return global.PDFLib;
    }

    async function ensurePdfJs() {
        if (global.ArticlarityPdfCore && typeof global.ArticlarityPdfCore.ensurePdfJs === 'function') {
            return await global.ArticlarityPdfCore.ensurePdfJs();
        }
        const mod = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
        if (mod.GlobalWorkerOptions) {
            mod.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
        }
        return mod;
    }

    async function ensurePptEngine() {
        if (global.ArticlarityPptEngine) return global.ArticlarityPptEngine;
        await loadScriptOnce([assetUrl('assets/ppt-engine.js')], () => typeof global.ArticlarityPptEngine !== 'undefined');
        return global.ArticlarityPptEngine;
    }

    function parsePageSpec(spec, maxCount) {
        const parts = String(spec || '').split(',').map((s) => s.trim()).filter(Boolean);
        if (!parts.length) throw new Error('Enter at least one page/slide number or range (e.g., 1-3, 5, 8-END).');
        const result = [];
        const seen = new Set();

        for (const part of parts) {
            const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+|END)$/i);
            if (rangeMatch) {
                let start = parseInt(rangeMatch[1], 10);
                let end = rangeMatch[2].toUpperCase() === 'END' ? maxCount : parseInt(rangeMatch[2], 10);
                if (start < 1 || end < 1) throw new Error(`Invalid range "${part}". Page numbers start at 1.`);
                if (start > end) [start, end] = [end, start];
                for (let p = start; p <= end; p++) {
                    if (p <= maxCount && !seen.has(p - 1)) {
                        seen.add(p - 1);
                        result.push(p - 1);
                    }
                }
            } else if (/^\d+$/.test(part)) {
                const p = parseInt(part, 10);
                if (p < 1 || p > maxCount) throw new Error(`Page ${p} is out of range (1–${maxCount}).`);
                if (!seen.has(p - 1)) {
                    seen.add(p - 1);
                    result.push(p - 1);
                }
            } else {
                throw new Error(`Invalid range syntax "${part}". Use formats like 1-5, 8, 10-END.`);
            }
        }
        if (!result.length) throw new Error('No matching pages found in range.');
        return result;
    }

    function parseRangeGroups(spec, maxCount) {
        const parts = String(spec || '').split(',').map((s) => s.trim()).filter(Boolean);
        if (!parts.length) throw new Error('Enter ranges separated by commas (e.g., 1-3, 4-6, 7-END).');
        return parts.map((part) => parsePageSpec(part, maxCount));
    }

    async function sha256Hex(uint8) {
        if (!global.crypto?.subtle) return 'unavailable';
        const hash = await global.crypto.subtle.digest('SHA-256', uint8);
        return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }

    function initSplitterStudio() {
        const input = document.getElementById('split-input');
        const dropzone = document.getElementById('split-dropzone');
        const statusBox = document.getElementById('split-status');
        const statusText = document.getElementById('split-status-text');
        const progressBar = document.getElementById('split-progress-bar');

        const workspace = document.getElementById('split-workspace');
        const fileMetaBadge = document.getElementById('split-file-meta');
        const fileNameLabel = document.getElementById('split-file-name');
        const resetBtn = document.getElementById('btn-split-reset');

        // Type-specific panels
        const visualPanel = document.getElementById('split-panel-visual');
        const visualGrid = document.getElementById('split-visual-grid');
        const visualSelCount = document.getElementById('split-visual-sel-count');
        const visualTotalCount = document.getElementById('split-visual-total-count');
        const visualModeSelect = document.getElementById('split-visual-mode');
        const visualRangeInput = document.getElementById('split-range');
        const visualChunkInput = document.getElementById('split-chunk-size');
        const visualMaxMbInput = document.getElementById('split-max-mb');
        const visualOutputFormat = document.getElementById('split-output-format');
        const visualGroupRangeWrap = document.getElementById('split-group-range-wrap');
        const visualRangeWrap = document.getElementById('split-range-wrap');
        const visualChunkWrap = document.getElementById('split-chunk-wrap');
        const visualMaxMbWrap = document.getElementById('split-max-mb-wrap');
        const visualMultiRangeCb = document.getElementById('split-range-separate');

        const imagePanel = document.getElementById('split-panel-image');
        const imgPreviewCanvas = document.getElementById('split-image-canvas');
        const imgRowsInput = document.getElementById('split-img-rows');
        const imgColsInput = document.getElementById('split-img-cols');
        const imgFormatSelect = document.getElementById('split-img-format');
        const imgOverlapInput = document.getElementById('split-img-overlap');

        const textPanel = document.getElementById('split-panel-text');
        const textStatsLabel = document.getElementById('split-text-stats');
        const textPreviewPre = document.getElementById('split-text-preview');
        const textModeSelect = document.getElementById('split-text-mode');
        const textParamInput = document.getElementById('split-text-param');
        const textParamLabel = document.getElementById('split-text-param-label');
        const textHeaderCb = document.getElementById('split-text-csv-header');
        const textHeaderWrap = document.getElementById('split-text-csv-wrap');

        const archivePanel = document.getElementById('split-panel-binary');
        const binaryStatsLabel = document.getElementById('split-binary-stats');
        const binaryZipListWrap = document.getElementById('split-zip-list-wrap');
        const binaryZipList = document.getElementById('split-zip-list');
        const binaryModeSelect = document.getElementById('split-binary-mode');
        const binaryParamInput = document.getElementById('split-binary-param');
        const binaryParamLabel = document.getElementById('split-binary-param-label');
        const binaryParamWrap = document.getElementById('split-binary-param-wrap');
        const rejoinInput = document.getElementById('split-rejoin-input');

        const executeBtn = document.getElementById('btn-split');
        const executeStickyBtn = document.getElementById('btn-split-sticky');
        const downloadBox = document.getElementById('split-download-box');
        const downloadLink = document.getElementById('split-download-link');
        const downloadMeta = document.getElementById('split-download-meta');
        const previewBtn = document.getElementById('btn-split-preview');

        if (!input || !workspace || !executeBtn) return;
        if (input.dataset.bound === 'true') return;
        input.dataset.bound = 'true';

        let state = null;
        let lastOutputUrl = null;
        let lastOutputIsPdf = false;

        function setProgress(pct, msg) {
            if (statusBox) statusBox.classList.remove('hidden');
            if (statusText && msg) statusText.textContent = msg;
            if (progressBar) progressBar.style.width = `${Math.max(5, Math.min(100, pct))}%`;
        }

        function hideProgress() {
            if (statusBox) statusBox.classList.add('hidden');
            if (progressBar) progressBar.style.width = '0%';
        }

        function hideAllPanels() {
            [visualPanel, imagePanel, textPanel, archivePanel].forEach((p) => p && p.classList.add('hidden'));
            if (downloadBox) downloadBox.classList.add('hidden');
        }

        function updateVisualModeControls() {
            if (!visualModeSelect) return;
            const m = visualModeSelect.value;
            if (visualRangeWrap) visualRangeWrap.classList.toggle('hidden', m !== 'range' && m !== 'delete');
            if (visualGroupRangeWrap) visualGroupRangeWrap.classList.toggle('hidden', m !== 'range');
            if (visualChunkWrap) visualChunkWrap.classList.toggle('hidden', m !== 'chunk');
            if (visualMaxMbWrap) visualMaxMbWrap.classList.toggle('hidden', m !== 'maxsize');
        }

        if (visualModeSelect) {
            visualModeSelect.addEventListener('change', updateVisualModeControls);
            updateVisualModeControls();
        }

        function updateVisualSelectionStats() {
            if (!state || !visualGrid) return;
            const sel = state.items.filter((it) => it.selected);
            if (visualSelCount) visualSelCount.textContent = String(sel.length);
            if (visualTotalCount) visualTotalCount.textContent = String(state.items.length);

            if (visualRangeInput && document.activeElement !== visualRangeInput && sel.length > 0 &&
                (visualModeSelect?.value === 'range' || visualModeSelect?.value === 'delete')) {
                visualRangeInput.value = compressIndicesToRangeStr(sel.map((s) => s.index + 1));
            }
        }

        function compressIndicesToRangeStr(nums) {
            const sorted = [...new Set(nums)].sort((a, b) => a - b);
            if (!sorted.length) return '';
            const ranges = [];
            let start = sorted[0], prev = sorted[0];
            for (let i = 1; i < sorted.length; i++) {
                if (sorted[i] === prev + 1) {
                    prev = sorted[i];
                } else {
                    ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
                    start = prev = sorted[i];
                }
            }
            ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
            return ranges.join(', ');
        }

        function renderVisualGrid() {
            if (!visualGrid || !state?.items) return;
            visualGrid.innerHTML = '';
            state.items.forEach((item, idx) => {
                const card = document.createElement('button');
                card.type = 'button';
                card.className = `text-left relative bg-white dark:bg-slate-800 p-2 rounded-xl border transition-all group ${
                    item.selected
                        ? 'border-red-500 ring-2 ring-red-500/30 bg-red-50/40 dark:bg-red-950/30'
                        : 'border-slate-200 dark:border-slate-700 hover:border-red-300'
                }`;
                card.innerHTML = `
                    <div class="flex items-center justify-between mb-1.5">
                        <span class="text-[11px] font-bold px-1.5 py-0.5 rounded ${item.selected ? 'bg-red-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}">
                            #${idx + 1}
                        </span>
                        <span class="text-xs font-bold ${item.selected ? 'text-red-600 dark:text-red-400' : 'text-slate-300 dark:text-slate-600'}">
                            ${item.selected ? '✔' : '○'}
                        </span>
                    </div>
                    <div class="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-900 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                        <img src="${item.thumbData}" alt="${escapeHtml(item.label)}" loading="lazy" class="max-w-full max-h-full object-contain">
                    </div>
                    <p class="mt-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate">${escapeHtml(item.label)}</p>
                `;
                card.addEventListener('click', () => {
                    item.selected = !item.selected;
                    renderVisualGrid();
                    if (visualModeSelect && visualModeSelect.value === 'all') {
                        visualModeSelect.value = 'range';
                        updateVisualModeControls();
                    }
                });
                visualGrid.appendChild(card);
            });
            updateVisualSelectionStats();
        }

        // Visual quick selection buttons
        const bindSelBtn = (id, fn) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('click', () => {
                if (!state?.items) return;
                state.items.forEach((it, idx) => { it.selected = fn(it, idx); });
                renderVisualGrid();
                if (visualModeSelect && (visualModeSelect.value === 'all' || visualModeSelect.value === 'chunk')) {
                    visualModeSelect.value = 'range';
                    updateVisualModeControls();
                }
            });
        };
        bindSelBtn('btn-split-sel-all', () => true);
        bindSelBtn('btn-split-sel-none', () => false);
        bindSelBtn('btn-split-sel-odd', (_it, idx) => idx % 2 === 0);
        bindSelBtn('btn-split-sel-even', (_it, idx) => idx % 2 === 1);
        bindSelBtn('btn-split-sel-half1', (_it, idx) => idx < Math.ceil(state.items.length / 2));
        bindSelBtn('btn-split-sel-half2', (_it, idx) => idx >= Math.ceil(state.items.length / 2));

        // Image Grid Preview Renderer
        function drawImageGridPreview() {
            if (!state || state.kind !== 'image' || !imgPreviewCanvas) return;
            const img = state.img;
            const rows = Math.max(1, Math.min(12, parseInt(imgRowsInput?.value || '2', 10) || 2));
            const cols = Math.max(1, Math.min(12, parseInt(imgColsInput?.value || '2', 10) || 2));

            const maxPreviewW = 680;
            const scale = Math.min(1, maxPreviewW / img.width);
            imgPreviewCanvas.width = Math.max(1, Math.round(img.width * scale));
            imgPreviewCanvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = imgPreviewCanvas.getContext('2d');
            ctx.clearRect(0, 0, imgPreviewCanvas.width, imgPreviewCanvas.height);
            ctx.drawImage(img, 0, 0, imgPreviewCanvas.width, imgPreviewCanvas.height);

            // Overlay cut grid
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.92)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            for (let c = 1; c < cols; c++) {
                const x = (imgPreviewCanvas.width / cols) * c;
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, imgPreviewCanvas.height); ctx.stroke();
            }
            for (let r = 1; r < rows; r++) {
                const y = (imgPreviewCanvas.height / rows) * r;
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(imgPreviewCanvas.width, y); ctx.stroke();
            }
            ctx.setLineDash([]);
            ctx.font = 'bold 13px Inter, Arial, sans-serif';
            let num = 1;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const bx = (imgPreviewCanvas.width / cols) * c + 8;
                    const by = (imgPreviewCanvas.height / rows) * r + 8;
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
                    ctx.fillRect(bx, by, 28, 22);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(String(num++), bx + 7, by + 16);
                }
            }
        }

        [imgRowsInput, imgColsInput].forEach((el) => {
            if (el) el.addEventListener('input', drawImageGridPreview);
        });
        document.querySelectorAll('[data-img-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const [r, c] = btn.getAttribute('data-img-preset').split('x');
                if (imgRowsInput) imgRowsInput.value = r;
                if (imgColsInput) imgColsInput.value = c;
                drawImageGridPreview();
            });
        });

        // Text Mode labels
        if (textModeSelect) {
            textModeSelect.addEventListener('change', () => {
                const m = textModeSelect.value;
                if (m === 'lines') {
                    if (textParamLabel) textParamLabel.textContent = 'Lines / Rows per File';
                    if (textParamInput) { textParamInput.type = 'number'; textParamInput.value = '500'; }
                } else if (m === 'parts') {
                    if (textParamLabel) textParamLabel.textContent = 'Number of Equal Parts';
                    if (textParamInput) { textParamInput.type = 'number'; textParamInput.value = '4'; }
                } else if (m === 'size') {
                    if (textParamLabel) textParamLabel.textContent = 'Max Size per File (KB)';
                    if (textParamInput) { textParamInput.type = 'number'; textParamInput.value = '256'; }
                } else if (m === 'delimiter') {
                    if (textParamLabel) textParamLabel.textContent = 'Split Pattern / Delimiter (Regex or text)';
                    if (textParamInput) { textParamInput.type = 'text'; textParamInput.value = '^# '; }
                }
            });
        }

        function updateBinaryParamUI() {
            if (!binaryModeSelect) return;
            const m = binaryModeSelect.value;
            if (binaryParamWrap) binaryParamWrap.classList.toggle('hidden', m === 'zip-extract');
            if (m === 'size') {
                if (binaryParamLabel) binaryParamLabel.textContent = 'Max Part Size (MB)';
                if (binaryParamInput) binaryParamInput.value = '5';
            } else if (m === 'parts') {
                if (binaryParamLabel) binaryParamLabel.textContent = 'Number of Equal Parts';
                if (binaryParamInput) binaryParamInput.value = '3';
            }
        }
        if (binaryModeSelect) {
            binaryModeSelect.addEventListener('change', updateBinaryParamUI);
            updateBinaryParamUI();
        }

        // --- Load Any File ---
        async function loadFile(file) {
            if (!file) return;
            hideAllPanels();
            workspace.classList.add('hidden');
            state = null;

            const mime = (file.type || '').toLowerCase();
            const isPdf = mime === 'application/pdf' || PDF_EXT_RE.test(file.name);
            const isPpt = PPT_EXT_RE.test(file.name) || mime.includes('presentationml') || mime.includes('ms-powerpoint');
            const isImg = mime.startsWith('image/') || IMAGE_EXT_RE.test(file.name);
            const isZip = mime.includes('zip') || ZIP_EXT_RE.test(file.name);
            const isText = mime.startsWith('text/') || mime === 'application/json' || TEXT_EXT_RE.test(file.name);

            if (fileNameLabel) fileNameLabel.textContent = file.name;

            try {
                if (isPdf) {
                    setProgress(15, `Validating and reading PDF (${formatBytes(file.size)})...`);
                    const buf = await file.arrayBuffer();
                    const core = global.ArticlarityPdfCore;
                    let pdfDocLib;
                    let pdfJsDoc;
                    if (core) {
                        const loaded = await core.loadPdfDocument(buf);
                        pdfDocLib = loaded.pdfDoc;
                        pdfJsDoc = (await core.openPdfJsDocument(buf)).pdf;
                    } else {
                        await ensurePDFLib();
                        const pdfjsMod = await ensurePdfJs();
                        pdfDocLib = await PDFLib.PDFDocument.load(buf);
                        pdfJsDoc = await pdfjsMod.getDocument({ data: buf.slice(0), isEvalSupported: false }).promise;
                    }
                    const count = pdfDocLib.getPageCount();

                    const items = [];
                    for (let i = 1; i <= count; i++) {
                        setProgress(15 + (i / count) * 80, `Rendering page ${i} of ${count}...`);
                        const page = await pdfJsDoc.getPage(i);
                        const vp = page.getViewport({ scale: 0.34 });
                        const canvas = document.createElement('canvas');
                        canvas.width = Math.max(1, Math.round(vp.width));
                        canvas.height = Math.max(1, Math.round(vp.height));
                        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
                        items.push({
                            index: i - 1,
                            label: `Page ${i}`,
                            selected: false,
                            thumbData: canvas.toDataURL('image/png')
                        });
                        if (i % 4 === 0) await yieldToUI();
                    }

                    state = { kind: 'pdf', file, buffer: buf, pdfDocLib, pdfJsDoc, items };
                    if (fileMetaBadge) fileMetaBadge.textContent = `PDF • ${count} pages • ${formatBytes(file.size)}`;
                    populateOutputFormats(['pdf', 'png', 'jpg']);
                    visualPanel.classList.remove('hidden');
                    renderVisualGrid();
                } else if (isPpt) {
                    setProgress(15, `Parsing PowerPoint deck ${file.name}...`);
                    const engine = await ensurePptEngine();
                    const deck = await engine.loadPresentation(file);
                    const items = [];
                    for (let i = 0; i < deck.slides.length; i++) {
                        setProgress(20 + ((i + 1) / deck.slides.length) * 75, `Rendering slide ${i + 1} of ${deck.slides.length}...`);
                        const s = deck.slides[i];
                        const canvas = await deck.renderSlideToCanvas(s.index, 380);
                        items.push({
                            index: i,
                            slideIndex: s.index,
                            label: s.title || `Slide ${s.slideNumber}`,
                            textLines: s.textLines,
                            type: deck.format,
                            deck,
                            selected: false,
                            thumbData: canvas.toDataURL('image/png')
                        });
                        if ((i + 1) % 2 === 0) await yieldToUI();
                    }
                    state = { kind: deck.format, file, deck, items };
                    if (fileMetaBadge) fileMetaBadge.textContent = `${deck.format.toUpperCase()} • ${items.length} slides • ${formatBytes(file.size)}`;
                    populateOutputFormats(['pptx', 'pdf', 'png', 'jpg']);
                    visualPanel.classList.remove('hidden');
                    renderVisualGrid();
                } else if (isImg) {
                    setProgress(40, `Loading image ${file.name}...`);
                    const url = URL.createObjectURL(file);
                    const img = await new Promise((resolve, reject) => {
                        const el = new Image();
                        el.onload = () => resolve(el);
                        el.onerror = () => reject(new Error(`Unable to decode image "${file.name}".`));
                        el.src = url;
                    });
                    URL.revokeObjectURL(url);
                    state = { kind: 'image', file, img };
                    if (fileMetaBadge) fileMetaBadge.textContent = `IMAGE • ${img.width}×${img.height}px • ${formatBytes(file.size)}`;
                    imagePanel.classList.remove('hidden');
                    drawImageGridPreview();
                } else if (isText) {
                    setProgress(40, `Analyzing text lines in ${file.name}...`);
                    const text = await file.text();
                    const lines = text.replace(/\r\n/g, '\n').split('\n');
                    state = { kind: 'text', file, text, lines };
                    const isCsv = /\.(csv|tsv)$/i.test(file.name);
                    if (textHeaderWrap) textHeaderWrap.classList.toggle('hidden', !isCsv);
                    if (textHeaderCb) textHeaderCb.checked = isCsv;
                    if (textStatsLabel) textStatsLabel.textContent = `${lines.length.toLocaleString()} lines • ${formatBytes(file.size)}`;
                    if (textPreviewPre) textPreviewPre.textContent = lines.slice(0, 12).join('\n');
                    if (fileMetaBadge) fileMetaBadge.textContent = `TEXT / DATA • ${lines.length} lines • ${formatBytes(file.size)}`;
                    textPanel.classList.remove('hidden');
                } else if (isZip) {
                    setProgress(30, `Inspecting ZIP archive ${file.name}...`);
                    const JSZip = await ensureJSZip();
                    const buf = await file.arrayBuffer();
                    const zip = await JSZip.loadAsync(buf);
                    const entries = Object.values(zip.files).filter((f) => !f.dir);
                    state = { kind: 'zip', file, buffer: buf, zip, entries };
                    if (binaryStatsLabel) binaryStatsLabel.textContent = `ZIP Archive containing ${entries.length} files (${formatBytes(file.size)})`;
                    if (binaryZipListWrap && binaryZipList) {
                        binaryZipListWrap.classList.remove('hidden');
                        binaryZipList.innerHTML = entries.map((e, i) => `
                            <label class="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-xs">
                                <span class="flex items-center gap-2 truncate">
                                    <input type="checkbox" data-zip-idx="${i}" checked class="rounded text-red-600">
                                    <span class="truncate font-mono text-slate-700 dark:text-slate-200">${escapeHtml(e.name)}</span>
                                </span>
                            </label>
                        `).join('');
                    }
                    if (binaryModeSelect) {
                        binaryModeSelect.innerHTML = `
                            <option value="zip-extract">Extract Checked Files into Clean ZIP</option>
                            <option value="size">Split ZIP by Max Part Size (MB)</option>
                            <option value="parts">Split ZIP into Equal Binary Parts</option>
                        `;
                        updateBinaryParamUI();
                    }
                    if (fileMetaBadge) fileMetaBadge.textContent = `ZIP ARCHIVE • ${entries.length} entries • ${formatBytes(file.size)}`;
                    archivePanel.classList.remove('hidden');
                } else {
                    setProgress(40, `Reading binary file ${file.name}...`);
                    const buf = await file.arrayBuffer();
                    state = { kind: 'binary', file, buffer: buf };
                    if (binaryZipListWrap) binaryZipListWrap.classList.add('hidden');
                    if (binaryModeSelect) {
                        binaryModeSelect.innerHTML = `
                            <option value="size">Split by Max Part Size (MB)</option>
                            <option value="parts">Split into N Equal Binary Parts</option>
                        `;
                        updateBinaryParamUI();
                    }
                    if (binaryStatsLabel) binaryStatsLabel.textContent = `Universal Binary File • ${formatBytes(file.size)} • Byte-level splitter with SHA-256 checksums`;
                    if (fileMetaBadge) fileMetaBadge.textContent = `FILE • ${formatBytes(file.size)}`;
                    archivePanel.classList.remove('hidden');
                }

                workspace.classList.remove('hidden');
                hideProgress();
            } catch (err) {
                console.error(err);
                hideProgress();
                alert('Error loading file: ' + (err.message || err));
            } finally {
                input.value = '';
            }
        }

        function populateOutputFormats(fmts) {
            if (!visualOutputFormat) return;
            const labels = {
                pdf: 'PDF Document (.pdf)',
                pptx: 'PowerPoint Deck (.pptx)',
                png: 'PNG Images (ZIP)',
                jpg: 'JPEG Images (ZIP)'
            };
            visualOutputFormat.innerHTML = fmts.map((f) => `<option value="${f}">${labels[f]}</option>`).join('');
        }

        input.addEventListener('change', (e) => loadFile(e.target.files?.[0]));
        if (dropzone) {
            ['dragenter', 'dragover'].forEach((evt) => {
                dropzone.addEventListener(evt, (e) => {
                    e.preventDefault();
                    dropzone.classList.add('border-red-600', 'bg-red-50/70', 'dark:bg-red-900/30', 'scale-[1.01]');
                });
            });
            ['dragleave', 'drop'].forEach((evt) => {
                dropzone.addEventListener(evt, (e) => {
                    e.preventDefault();
                    dropzone.classList.remove('border-red-600', 'bg-red-50/70', 'dark:bg-red-900/30', 'scale-[1.01]');
                });
            });
            dropzone.addEventListener('drop', (e) => {
                if (e.dataTransfer?.files?.[0]) loadFile(e.dataTransfer.files[0]);
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                state = null;
                hideAllPanels();
                workspace.classList.add('hidden');
            });
        }

        // --- Rejoin Binary Parts Feature ---
        if (rejoinInput) {
            rejoinInput.addEventListener('change', async (e) => {
                const parts = Array.from(e.target.files || []).filter((f) => !/checksums/i.test(f.name));
                if (!parts.length) return;
                parts.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
                setProgress(30, `Rejoining ${parts.length} parts locally...`);
                const blobs = parts;
                const combined = new Blob(blobs);
                const outName = parts[0].name.replace(/\.part\d+$/i, '') || 'rejoined_file.bin';
                finishDownload(combined, outName, `${outName} • Rejoined from ${parts.length} parts • ${formatBytes(combined.size)}`, false);
                hideProgress();
                rejoinInput.value = '';
            });
        }

        function finishDownload(blob, filename, metaText, isPdf) {
            if (lastOutputUrl) URL.revokeObjectURL(lastOutputUrl);
            lastOutputUrl = URL.createObjectURL(blob);
            lastOutputIsPdf = !!isPdf;

            if (downloadLink) {
                downloadLink.href = lastOutputUrl;
                downloadLink.download = filename;
            }
            if (downloadMeta) downloadMeta.textContent = metaText;
            if (downloadBox) downloadBox.classList.remove('hidden');
            if (previewBtn) previewBtn.classList.toggle('hidden', !isPdf);

            const a = document.createElement('a');
            a.href = lastOutputUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();

            if (isPdf && typeof global.showPreview === 'function') {
                global.showPreview(lastOutputUrl);
            }
            if (typeof global.showSuccessModal === 'function') {
                setTimeout(global.showSuccessModal, 1100);
            }
        }

        if (previewBtn) {
            previewBtn.addEventListener('click', () => {
                if (lastOutputUrl && lastOutputIsPdf && typeof global.showPreview === 'function') {
                    global.showPreview(lastOutputUrl);
                }
            });
        }

        // --- Execute Split ---
        async function buildVisualGroupBlob(indices, outFmt, nameLabel) {
            if (state.kind === 'pdf' && outFmt === 'pdf') {
                const newDoc = await PDFLib.PDFDocument.create();
                const copied = await newDoc.copyPages(state.pdfDocLib, indices);
                copied.forEach((p) => newDoc.addPage(p));
                const bytes = await newDoc.save();
                return { blob: new Blob([bytes], { type: 'application/pdf' }), ext: 'pdf', isPdf: true };
            }
            if ((state.kind === 'pptx' || state.kind === 'ppt') && outFmt === 'pptx') {
                const engine = await ensurePptEngine();
                const groupItems = indices.map((idx) => state.items[idx]);
                const singleDeck = state.kind === 'pptx' ? state.deck : null;
                const blob = await engine.exportArrangedPptx(groupItems, singleDeck);
                return { blob, ext: 'pptx', isPdf: false };
            }
            if ((state.kind === 'pptx' || state.kind === 'ppt') && outFmt === 'pdf') {
                const engine = await ensurePptEngine();
                await ensurePDFLib();
                const doc = await PDFLib.PDFDocument.create();
                const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
                for (const idx of indices) {
                    const item = state.items[idx];
                    const canvas = await state.deck.renderSlideToCanvas(item.slideIndex, 1920);
                    const jpgBlob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
                    const img = await doc.embedJpg(await jpgBlob.arrayBuffer());
                    const pw = canvas.width * 0.5;
                    const ph = canvas.height * 0.5;
                    const page = doc.addPage([pw, ph]);
                    await engine.drawSearchableSlideTextLayer(page, font, item.textLines, pw, ph);
                    page.drawImage(img, { x: 0, y: 0, width: pw, height: ph });
                }
                const bytes = await doc.save();
                return { blob: new Blob([bytes], { type: 'application/pdf' }), ext: 'pdf', isPdf: true };
            }
            // Image output (png/jpg) -> ZIP of images
            const JSZip = await ensureJSZip();
            const zip = new JSZip();
            const mime = outFmt === 'jpg' ? 'image/jpeg' : 'image/png';
            for (let k = 0; k < indices.length; k++) {
                const idx = indices[k];
                let canvas;
                if (state.kind === 'pdf') {
                    const page = await state.pdfJsDoc.getPage(idx + 1);
                    const vp = page.getViewport({ scale: 2.0 });
                    canvas = document.createElement('canvas');
                    canvas.width = Math.round(vp.width);
                    canvas.height = Math.round(vp.height);
                    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
                } else {
                    canvas = await state.deck.renderSlideToCanvas(state.items[idx].slideIndex, 1920);
                }
                const imgBlob = await new Promise((r) => canvas.toBlob(r, mime, 0.92));
                zip.file(`${nameLabel}_p${idx + 1}.${outFmt}`, imgBlob);
            }
            const zBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
            return { blob: zBlob, ext: 'zip', isPdf: false };
        }

        async function executeSplit() {
            if (!state) return alert('Upload a file first.');
            executeBtn.disabled = true;
            if (executeStickyBtn) executeStickyBtn.disabled = true;

            const { stem, ext } = stemAndExt(state.file.name);

            try {
                if (state.kind === 'pdf' || state.kind === 'pptx' || state.kind === 'ppt') {
                    const mode = visualModeSelect?.value || 'all';
                    const outFmt = visualOutputFormat?.value || (state.kind === 'pdf' ? 'pdf' : 'pptx');
                    const count = state.items.length;

                    let groups = []; // Array of { name, indices }
                    if (mode === 'all') {
                        for (let i = 0; i < count; i++) {
                            groups.push({ name: `${stem}_part_${String(i + 1).padStart(2, '0')}`, indices: [i] });
                        }
                    } else if (mode === 'range') {
                        const raw = (visualRangeInput?.value || '').trim();
                        if (visualMultiRangeCb?.checked) {
                            const list = parseRangeGroups(raw, count);
                            groups = list.map((idxs, gIdx) => ({ name: `${stem}_range_${gIdx + 1}`, indices: idxs }));
                        } else {
                            const idxs = parsePageSpec(raw, count);
                            groups = [{ name: `${stem}_extracted`, indices: idxs }];
                        }
                    } else if (mode === 'delete') {
                        const delSet = new Set(parsePageSpec(visualRangeInput?.value || '', count));
                        const keep = [];
                        for (let i = 0; i < count; i++) if (!delSet.has(i)) keep.push(i);
                        if (!keep.length) throw new Error('Cannot remove every single page/slide.');
                        groups = [{ name: `${stem}_cleaned`, indices: keep }];
                    } else if (mode === 'chunk') {
                        const chunkSize = Math.max(1, parseInt(visualChunkInput?.value || '1', 10) || 1);
                        for (let s = 0, part = 1; s < count; s += chunkSize, part++) {
                            const idxs = [];
                            for (let k = s; k < Math.min(s + chunkSize, count); k++) idxs.push(k);
                            groups.push({ name: `${stem}_part_${part}`, indices: idxs });
                        }
                    } else if (mode === 'odd_even') {
                        const odds = [], evens = [];
                        for (let i = 0; i < count; i++) (i % 2 === 0 ? odds : evens).push(i);
                        if (odds.length) groups.push({ name: `${stem}_odd_pages`, indices: odds });
                        if (evens.length) groups.push({ name: `${stem}_even_pages`, indices: evens });
                    } else if (mode === 'maxsize') {
                        if (state.kind !== 'pdf') throw new Error('Target MB split is optimized for PDF files.');
                        const maxBytes = Math.max(50 * 1024, (parseFloat(visualMaxMbInput?.value || '2') || 2) * 1024 * 1024);
                        const measureRangeBytes = async (startIdx, endIdx) => {
                            const idxs = [];
                            for (let k = startIdx; k <= endIdx; k++) idxs.push(k);
                            const testDoc = await PDFLib.PDFDocument.create();
                            const copied = await testDoc.copyPages(state.pdfDocLib, idxs);
                            copied.forEach((p) => testDoc.addPage(p));
                            return (await testDoc.save()).byteLength;
                        };
                        let startIdx = 0;
                        let partNum = 1;
                        while (startIdx < count) {
                            setProgress(15 + (startIdx / count) * 70, `Packing part ${partNum} under ${(maxBytes / (1024 * 1024)).toFixed(2)} MB...`);
                            // Binary search largest endIdx >= startIdx whose PDF fits within maxBytes
                            let lo = startIdx;
                            let hi = count - 1;
                            let best = startIdx;
                            if (await measureRangeBytes(startIdx, hi) <= maxBytes) {
                                best = hi;
                            } else {
                                while (lo <= hi) {
                                    const mid = Math.floor((lo + hi) / 2);
                                    const sz = await measureRangeBytes(startIdx, mid);
                                    if (sz <= maxBytes) {
                                        best = mid;
                                        lo = mid + 1;
                                    } else {
                                        hi = mid - 1;
                                    }
                                }
                            }
                            const partIdxs = [];
                            for (let k = startIdx; k <= best; k++) partIdxs.push(k);
                            groups.push({ name: `${stem}_part_${partNum++}`, indices: partIdxs });
                            startIdx = best + 1;
                            await yieldToUI();
                        }
                    }

                    if (groups.length === 1 && (outFmt === 'pdf' || outFmt === 'pptx')) {
                        setProgress(65, 'Building output file...');
                        const res = await buildVisualGroupBlob(groups[0].indices, outFmt, groups[0].name);
                        const outName = `${groups[0].name}.${res.ext}`;
                        finishDownload(res.blob, outName, `${outName} • ${groups[0].indices.length} pages/slides • ${formatBytes(res.blob.size)}`, res.isPdf);
                    } else {
                        const JSZip = await ensureJSZip();
                        const zip = new JSZip();
                        for (let g = 0; g < groups.length; g++) {
                            setProgress(15 + ((g + 1) / groups.length) * 75, `Building part ${g + 1} of ${groups.length}...`);
                            const res = await buildVisualGroupBlob(groups[g].indices, outFmt, groups[g].name);
                            if (res.ext === 'zip') {
                                // Merge sub-zip entries directly
                                const innerZip = await JSZip.loadAsync(res.blob);
                                for (const [k, f] of Object.entries(innerZip.files)) {
                                    if (!f.dir) zip.file(k, await f.async('uint8array'));
                                }
                            } else {
                                zip.file(`${groups[g].name}.${res.ext}`, res.blob);
                            }
                            if (g % 2 === 0) await yieldToUI();
                        }
                        setProgress(95, 'Creating ZIP archive...');
                        const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
                        const outName = `${stem}_split_${groups.length}_parts.zip`;
                        finishDownload(zipBlob, outName, `${outName} • ${groups.length} parts • ${formatBytes(zipBlob.size)}`, false);
                    }
                } else if (state.kind === 'image') {
                    const rows = Math.max(1, Math.min(12, parseInt(imgRowsInput?.value || '2', 10) || 2));
                    const cols = Math.max(1, Math.min(12, parseInt(imgColsInput?.value || '2', 10) || 2));
                    const outMode = imgFormatSelect?.value || 'png';
                    const overlapPct = Math.max(0, Math.min(20, parseFloat(imgOverlapInput?.value || '0') || 0)) / 100;

                    const img = state.img;
                    const tileW = img.width / cols;
                    const tileH = img.height / rows;
                    const tiles = [];

                    for (let r = 0; r < rows; r++) {
                        for (let c = 0; c < cols; c++) {
                            setProgress(((r * cols + c + 1) / (rows * cols)) * 85, `Slicing tile ${r + 1},${c + 1}...`);
                            const sx = Math.max(0, c * tileW - (c > 0 ? tileW * overlapPct : 0));
                            const sy = Math.max(0, r * tileH - (r > 0 ? tileH * overlapPct : 0));
                            const ex = Math.min(img.width, (c + 1) * tileW + (c < cols - 1 ? tileW * overlapPct : 0));
                            const ey = Math.min(img.height, (r + 1) * tileH + (r < rows - 1 ? tileH * overlapPct : 0));
                            const sw = Math.max(1, Math.round(ex - sx));
                            const sh = Math.max(1, Math.round(ey - sy));

                            const canvas = document.createElement('canvas');
                            canvas.width = sw;
                            canvas.height = sh;
                            canvas.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
                            tiles.push({ r: r + 1, c: c + 1, canvas });
                        }
                    }

                    if (outMode === 'pdf') {
                        await ensurePDFLib();
                        const doc = await PDFLib.PDFDocument.create();
                        for (const t of tiles) {
                            const pngBlob = await new Promise((res) => t.canvas.toBlob(res, 'image/png'));
                            const embedded = await doc.embedPng(await pngBlob.arrayBuffer());
                            const page = doc.addPage([embedded.width, embedded.height]);
                            page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
                        }
                        const bytes = await doc.save();
                        const outName = `${stem}_poster_${rows}x${cols}.pdf`;
                        finishDownload(new Blob([bytes], { type: 'application/pdf' }), outName, `${outName} • ${tiles.length} printable tile pages • ${formatBytes(bytes.byteLength)}`, true);
                    } else {
                        const JSZip = await ensureJSZip();
                        const zip = new JSZip();
                        const mime = outMode === 'jpg' ? 'image/jpeg' : 'image/png';
                        for (const t of tiles) {
                            const blob = await new Promise((res) => t.canvas.toBlob(res, mime, 0.94));
                            zip.file(`${stem}_r${t.r}_c${t.c}.${outMode}`, blob);
                        }
                        const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
                        const outName = `${stem}_tiles_${rows}x${cols}.zip`;
                        finishDownload(zipBlob, outName, `${outName} • ${tiles.length} image tiles • ${formatBytes(zipBlob.size)}`, false);
                    }
                } else if (state.kind === 'text') {
                    const mode = textModeSelect?.value || 'lines';
                    const rawLines = state.lines;
                    const keepCsvHeader = !!(textHeaderCb && textHeaderCb.checked && rawLines.length > 1);
                    const headerLine = keepCsvHeader ? rawLines[0] : null;
                    const bodyLines = keepCsvHeader ? rawLines.slice(1) : rawLines;
                    const chunks = [];

                    if (mode === 'lines') {
                        const n = Math.max(1, parseInt(textParamInput?.value || '500', 10) || 500);
                        for (let i = 0; i < bodyLines.length; i += n) {
                            const slice = bodyLines.slice(i, i + n);
                            chunks.push(headerLine !== null ? [headerLine, ...slice].join('\n') : slice.join('\n'));
                        }
                    } else if (mode === 'parts') {
                        const parts = Math.max(1, parseInt(textParamInput?.value || '4', 10) || 4);
                        const perPart = Math.max(1, Math.ceil(bodyLines.length / parts));
                        for (let i = 0; i < bodyLines.length; i += perPart) {
                            const slice = bodyLines.slice(i, i + perPart);
                            chunks.push(headerLine !== null ? [headerLine, ...slice].join('\n') : slice.join('\n'));
                        }
                    } else if (mode === 'size') {
                        const maxBytes = Math.max(1024, (parseFloat(textParamInput?.value || '256') || 256) * 1024);
                        let cur = headerLine !== null ? [headerLine] : [];
                        let curLen = headerLine ? headerLine.length + 1 : 0;
                        for (const line of bodyLines) {
                            if (curLen + line.length + 1 > maxBytes && cur.length > (headerLine ? 1 : 0)) {
                                chunks.push(cur.join('\n'));
                                cur = headerLine !== null ? [headerLine, line] : [line];
                                curLen = cur.join('\n').length;
                            } else {
                                cur.push(line);
                                curLen += line.length + 1;
                            }
                        }
                        if (cur.length) chunks.push(cur.join('\n'));
                    } else if (mode === 'delimiter') {
                        const pat = textParamInput?.value || '^# ';
                        const re = new RegExp(pat, 'm');
                        let cur = [];
                        for (const line of rawLines) {
                            if (re.test(line) && cur.length > 0) {
                                chunks.push(cur.join('\n'));
                                cur = [line];
                            } else {
                                cur.push(line);
                            }
                        }
                        if (cur.length) chunks.push(cur.join('\n'));
                    }

                    const JSZip = await ensureJSZip();
                    const zip = new JSZip();
                    const fileExt = ext || '.txt';
                    chunks.forEach((txt, i) => {
                        zip.file(`${stem}_part_${i + 1}${fileExt}`, txt);
                    });
                    const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
                    const outName = `${stem}_split_${chunks.length}_files.zip`;
                    finishDownload(zipBlob, outName, `${outName} • ${chunks.length} split files • ${formatBytes(zipBlob.size)}`, false);
                } else if (state.kind === 'zip' || state.kind === 'binary') {
                    const JSZip = await ensureJSZip();
                    const mode = binaryModeSelect?.value || 'size';

                    if (state.kind === 'zip' && binaryZipList && binaryZipList.querySelectorAll('input:checked').length > 0 && mode === 'zip-extract') {
                        const selected = new Set(
                            Array.from(binaryZipList.querySelectorAll('input:checked')).map((el) => parseInt(el.getAttribute('data-zip-idx'), 10))
                        );
                        const newZip = new JSZip();
                        let count = 0;
                        for (const idx of selected) {
                            const entry = state.entries[idx];
                            if (entry) {
                                newZip.file(entry.name, await entry.async('uint8array'));
                                count++;
                            }
                        }
                        const outBlob = await newZip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
                        const outName = `${stem}_filtered_${count}.zip`;
                        finishDownload(outBlob, outName, `${outName} • ${count} extracted files • ${formatBytes(outBlob.size)}`, false);
                    } else {
                        const u8 = new Uint8Array(state.buffer);
                        let chunkBytes;
                        if (mode === 'parts') {
                            const numParts = Math.max(2, parseInt(binaryParamInput?.value || '3', 10) || 3);
                            chunkBytes = Math.max(1024, Math.ceil(u8.length / numParts));
                        } else {
                            chunkBytes = Math.max(1024, Math.round((parseFloat(binaryParamInput?.value || '5') || 5) * 1024 * 1024));
                        }

                        const zip = new JSZip();
                        const fullSha = await sha256Hex(u8);
                        const checksumLines = [`Original: ${state.file.name} (${u8.length} bytes)`, `SHA-256: ${fullSha}`, ''];
                        let partIdx = 1;
                        for (let offset = 0; offset < u8.length; offset += chunkBytes) {
                            const slice = u8.subarray(offset, Math.min(u8.length, offset + chunkBytes));
                            const partName = `${state.file.name}.part${String(partIdx).padStart(3, '0')}`;
                            setProgress(20 + (offset / u8.length) * 70, `Creating ${partName}...`);
                            zip.file(partName, slice);
                            checksumLines.push(`${partName}: ${slice.length} bytes | SHA-256 ${await sha256Hex(slice)}`);
                            partIdx++;
                        }
                        zip.file('SHA256_CHECKSUMS.txt', checksumLines.join('\n'));
                        const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
                        const outName = `${stem}_parts.zip`;
                        finishDownload(zipBlob, outName, `${outName} • ${partIdx - 1} binary parts + SHA-256 manifest • ${formatBytes(zipBlob.size)}`, false);
                    }
                }

                hideProgress();
            } catch (err) {
                console.error(err);
                hideProgress();
                alert('Split error: ' + (err.message || err));
            } finally {
                executeBtn.disabled = false;
                if (executeStickyBtn) executeStickyBtn.disabled = false;
            }
        }

        executeBtn.addEventListener('click', executeSplit);
        if (executeStickyBtn) executeStickyBtn.addEventListener('click', executeSplit);

        const droppedFromHub = global.ArticlarityRegistry?.consumeDroppedFile?.();
        if (droppedFromHub) {
            setTimeout(() => loadFile(droppedFromHub), 50);
        }
    }

    global.ArticlaritySplitter = {
        init: initSplitterStudio,
        parsePageSpec,
        parseRangeGroups
    };
})(window);
