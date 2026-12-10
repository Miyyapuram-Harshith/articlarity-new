/**
 * Articlarity Client-Side PDF Tools Suite
 * Powers:
 *  - Feature 1: PDF Hub (/pdf-tools/) search + Drop-Any-File smart router
 *  - Feature 2: Add Page Numbers (/pagenumber/), Watermark (/watermark/), Rotate PDF (/rotate-pdf/)
 *  - Feature 3: Remove Metadata (/remove-metadata/) Info + XMP scrub + verified audit
 *  - Feature 4: PDF to JPG/PNG (/pdf-to-images/) + PDF to Text (/pdf-to-text/)
 *  - Feature 5: Two-Mode PDF Compressor (/compress-pdf/) with never-larger guard
 *  - Feature 6: Protect PDF (/protect-pdf/) + Unlock PDF (/unlock-pdf/) via QPDF WASM
 *  - Feature 7: Visual Sign PDF (/sign-pdf/) (explicitly non-cryptographic visual stamp)
 */
(function (global) {
    'use strict';

    function core() {
        if (!global.ArticlarityPdfCore) throw new Error('ArticlarityPdfCore not loaded.');
        return global.ArticlarityPdfCore;
    }

    function registry() {
        return global.ArticlarityRegistry || null;
    }

    function mountRelatedTools(toolId) {
        const reg = registry();
        const container = document.getElementById('art-related-tools');
        if (!reg || !container) return;
        container.innerHTML = reg.renderRelatedToolsHtml(toolId, 4);
        container.querySelectorAll('a[data-route]').forEach(link => {
            if (link.dataset.bound === 'true') return;
            link.dataset.bound = 'true';
            link.addEventListener('click', (e) => {
                if (typeof global.navigate !== 'function') return;
                e.preventDefault();
                global.navigate(link.getAttribute('data-route'));
            });
        });
    }

    function showErrorBanner(el, msg) {
        if (!el) return alert(msg);
        el.textContent = msg;
        el.classList.remove('hidden');
    }

    function hideBanner(el) {
        if (el) el.classList.add('hidden');
    }

    function bindFileDrop({ input, dropzone, allowedExts, onFile }) {
        if (!input || input.dataset.bound === 'true') return;
        input.dataset.bound = 'true';

        input.addEventListener('change', (e) => {
            const f = e.target.files && e.target.files[0];
            if (f) onFile(f);
            input.value = '';
        });

        if (dropzone && dropzone.dataset.dropBound !== 'true') {
            dropzone.dataset.dropBound = 'true';
            ['dragenter', 'dragover'].forEach(evt => {
                dropzone.addEventListener(evt, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dropzone.classList.add('border-blue-600', 'bg-blue-50/70', 'dark:bg-blue-900/30');
                });
            });
            ['dragleave', 'drop'].forEach(evt => {
                dropzone.addEventListener(evt, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dropzone.classList.remove('border-blue-600', 'bg-blue-50/70', 'dark:bg-blue-900/30');
                });
            });
            dropzone.addEventListener('drop', (e) => {
                const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
                if (f) onFile(f);
            });
        }

        const dropped = registry()?.consumeDroppedFile?.(allowedExts);
        if (dropped) {
            setTimeout(() => onFile(dropped), 50);
        }
    }

    function navigateToToolWithFile(path, file) {
        const reg = registry();
        if (reg && file) reg.stashDroppedFile(file);
        if (typeof global.navigate === 'function') {
            global.navigate(path);
        } else {
            global.location.href = path;
        }
    }

    async function renderSinglePreviewPage(pdfBytes, canvas, placeholder, scale = 0.75) {
        const c = core();
        const { pdf } = await c.openPdfJsDocument(pdfBytes);
        const page = await pdf.getPage(1);
        const vp = page.getViewport({ scale });
        const ctx = canvas.getContext('2d');
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        canvas.classList.remove('hidden');
        if (placeholder) placeholder.classList.add('hidden');
        try { await pdf.destroy(); } catch (_) {}
    }

    /* =========================================================================
       1. PDF HUB (/pdf-tools/) + DROP-ANY-FILE SMART ROUTER
       ========================================================================= */
    function initPdfHub() {
        const grid = document.getElementById('hub-tools-grid');
        const searchInput = document.getElementById('hub-search');
        const countEl = document.getElementById('hub-count');
        const filterWrap = document.getElementById('hub-filters');
        const dropInput = document.getElementById('hub-drop-input');
        const dropzone = document.getElementById('hub-dropzone');
        const routePanel = document.getElementById('hub-drop-panel');
        const routeMeta = document.getElementById('hub-drop-meta');
        const routeActions = document.getElementById('hub-drop-actions');
        const routeClear = document.getElementById('hub-drop-clear');

        const reg = registry();
        if (!grid || !reg) return;
        if (grid.dataset.bound === 'true') return;
        grid.dataset.bound = 'true';

        let activeFilter = 'all';

        const SUB_GROUP = {
            organize: new Set(['file-merger', 'pdf-splitter', 'pdf-arranger', 'rotate-pdf']),
            edit: new Set(['pagenumber', 'watermark', 'remove-metadata', 'sign-pdf']),
            optimize: new Set(['compress-pdf']),
            convert: new Set(['pdf-to-word', 'pdf-to-images', 'pdf-to-text', 'img-to-pdf', 'ipynb-to-pdf']),
            security: new Set(['protect-pdf', 'unlock-pdf', 'remove-metadata', 'sign-pdf'])
        };

        function renderCards() {
            const q = searchInput ? searchInput.value : '';
            let list = reg.filterTools(q, 'pdf-tools');
            if (activeFilter !== 'all' && SUB_GROUP[activeFilter]) {
                list = list.filter(t => SUB_GROUP[activeFilter].has(t.id));
            }
            if (countEl) countEl.textContent = String(list.length);
            if (!list.length) {
                grid.innerHTML = `<div class="col-span-full text-center py-10 text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl">No matching PDF tools found. Try clearing your filter or search term.</div>`;
                return;
            }
            grid.innerHTML = list.map(reg.renderToolCardHtml).join('');
            grid.querySelectorAll('a[data-route]').forEach(link => {
                link.addEventListener('click', (e) => {
                    if (typeof global.navigate !== 'function') return;
                    e.preventDefault();
                    global.navigate(link.getAttribute('data-route'));
                });
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', renderCards);
        }

        if (filterWrap) {
            filterWrap.addEventListener('click', (e) => {
                const btn = e.target.closest('button[data-hub-filter]');
                if (!btn) return;
                activeFilter = btn.getAttribute('data-hub-filter') || 'all';
                filterWrap.querySelectorAll('button[data-hub-filter]').forEach(b => {
                    const active = b === btn;
                    b.className = active
                        ? 'px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-600 text-white shadow-sm'
                        : 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700';
                });
                renderCards();
            });
        }

        async function handleDroppedAnyFile(file) {
            if (!file || !routePanel || !routeMeta || !routeActions) return;
            const c = core();
            const info = reg.resolveDropActions(file);
            let extraBadge = '';
            let ids = info.recommendedIds.slice();

            if (/\.pdf$/i.test(file.name)) {
                try {
                    const { pdfDoc } = await c.loadPdfDocument(file);
                    extraBadge = `${pdfDoc.getPageCount()} pages`;
                } catch (err) {
                    if (err && err.code === 'PDF_ENCRYPTED') {
                        extraBadge = '🔒 Encrypted / Password Protected';
                        ids = ['unlock-pdf'];
                    } else {
                        extraBadge = '⚠️ Damaged or Non-Standard PDF';
                    }
                }
            }

            routeMeta.textContent = `${file.name} • ${c.formatBytes(file.size)} • ${info.label}${extraBadge ? ' • ' + extraBadge : ''}`;
            routeActions.innerHTML = ids
                .map(id => reg.getToolById(id))
                .filter(Boolean)
                .map(t => `
                    <button type="button" data-launch-path="${reg.escapeHtml(t.path)}"
                        class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-left shadow-sm transition-all">
                        <span class="text-xl">${t.icon}</span>
                        <div>
                            <div class="text-xs font-extrabold text-slate-900 dark:text-white">${reg.escapeHtml(t.shortTitle || t.title)}</div>
                            <div class="text-[11px] text-slate-500 dark:text-slate-400">Open with file</div>
                        </div>
                    </button>
                `).join('');

            routeActions.querySelectorAll('button[data-launch-path]').forEach(btn => {
                btn.addEventListener('click', () => {
                    navigateToToolWithFile(btn.getAttribute('data-launch-path'), file);
                });
            });
            routePanel.classList.remove('hidden');
        }

        if (routeClear && routePanel) {
            routeClear.addEventListener('click', () => routePanel.classList.add('hidden'));
        }

        bindFileDrop({
            input: dropInput,
            dropzone,
            allowedExts: null,
            onFile: handleDroppedAnyFile
        });

        renderCards();
    }

    /* =========================================================================
       2A. ADD PAGE NUMBERS (/pagenumber/)
       ========================================================================= */
    function initPageNumbers() {
        const input = document.getElementById('pagenum-input');
        const dropzone = document.getElementById('pagenum-dropzone');
        const btn = document.getElementById('btn-add-pagenums');
        const cancelBtn = document.getElementById('btn-pg-cancel');
        const canvas = document.getElementById('pg-preview-canvas');
        const placeholder = document.getElementById('pg-placeholder');
        const errBox = document.getElementById('pg-error');
        const statusWrap = document.getElementById('pg-status-wrap');
        const statusText = document.getElementById('pg-status-text');
        const progressBar = document.getElementById('pg-progress-bar');
        const resultActions = document.getElementById('pg-result-actions');
        const dlBtn = document.getElementById('btn-pg-download');
        const prevBtn = document.getElementById('btn-pg-preview');
        const fileLabel = document.getElementById('pg-file-label');

        if (!input || !btn) return;
        if (input.dataset.pgBound === 'true') return;
        input.dataset.pgBound = 'true';

        const urlTracker = core().createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;
        let singlePagePreviewBytes = null;
        let pageCount = 0;
        let activeJob = null;

        function readOpts() {
            return {
                position: document.getElementById('pg-pos')?.value || 'bottom-center',
                format: document.getElementById('pg-fmt')?.value || 'nb',
                fontSize: parseInt(document.getElementById('pg-size')?.value || '12', 10) || 12,
                startNumber: parseInt(document.getElementById('pg-start')?.value || '1', 10) || 1,
                margin: parseInt(document.getElementById('pg-margin')?.value || '24', 10) || 24,
                rangeSpec: document.getElementById('pg-range')?.value || 'all',
                skipFirst: Boolean(document.getElementById('pg-skip-first')?.checked),
                colorHex: document.getElementById('pg-color')?.value || '#111827',
                customTemplate: document.getElementById('pg-custom-tpl')?.value || 'Page {n} / {total}'
            };
        }

        const customWrap = document.getElementById('pg-custom-wrap');
        const fmtSelect = document.getElementById('pg-fmt');
        if (fmtSelect && customWrap) {
            fmtSelect.addEventListener('change', () => {
                customWrap.classList.toggle('hidden', fmtSelect.value !== 'custom');
            });
        }

        let debounceTimer;
        async function refreshPreview() {
            if (!singlePagePreviewBytes || !canvas) return;
            try {
                const c = core();
                const stamped = await c.addPageNumbersBytes(singlePagePreviewBytes, {
                    ...readOpts(),
                    rangeSpec: '1',
                    skipFirst: false
                });
                await renderSinglePreviewPage(stamped, canvas, placeholder, 0.72);
            } catch (e) {
                console.warn('Page number preview warning:', e);
            }
        }

        ['pg-pos', 'pg-fmt', 'pg-size', 'pg-start', 'pg-margin', 'pg-color', 'pg-custom-tpl'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('input', () => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(refreshPreview, 250);
            });
        });

        async function loadFile(file) {
            hideBanner(errBox);
            resultActions?.classList.add('hidden');
            try {
                const c = core();
                const { PDFLib, pdfDoc, bytes } = await c.loadPdfDocument(file);
                currentFile = file;
                currentBytes = bytes;
                pageCount = pdfDoc.getPageCount();
                if (fileLabel) fileLabel.textContent = `${file.name} (${pageCount} pages • ${c.formatBytes(file.size)})`;

                const onePage = await PDFLib.PDFDocument.create();
                const [copied] = await onePage.copyPages(pdfDoc, [0]);
                onePage.addPage(copied);
                singlePagePreviewBytes = new Uint8Array(await onePage.save());
                await refreshPreview();
            } catch (err) {
                currentFile = null;
                currentBytes = null;
                singlePagePreviewBytes = null;
                showErrorBanner(errBox, err.message || 'Unable to load PDF.');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: loadFile });

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                if (activeJob) activeJob.cancel();
            });
        }

        btn.addEventListener('click', async () => {
            hideBanner(errBox);
            if (!currentBytes || !currentFile) {
                return showErrorBanner(errBox, 'Please upload a valid PDF file first.');
            }
            const c = core();
            activeJob = c.createJobController();
            btn.disabled = true;
            statusWrap?.classList.remove('hidden');
            resultActions?.classList.add('hidden');
            if (statusText) statusText.textContent = `Numbering ${pageCount} pages...`;
            if (progressBar) progressBar.style.width = '10%';

            try {
                const outBytes = await c.addPageNumbersBytes(currentBytes, readOpts(), {
                    job: activeJob,
                    onProgress: (cur, tot) => {
                        if (statusText) statusText.textContent = `Stamped page ${cur} of ${tot}...`;
                        if (progressBar) progressBar.style.width = `${Math.round((cur / tot) * 100)}%`;
                    }
                });
                const blob = new Blob([outBytes], { type: 'application/pdf' });
                const url = urlTracker.create(blob);
                const outName = `numbered_${c.sanitizeFilename(currentFile.name)}`;

                if (dlBtn) {
                    dlBtn.href = url;
                    dlBtn.download = outName;
                    dlBtn.onclick = () => {
                        if (typeof global.showSuccessModal === 'function') setTimeout(global.showSuccessModal, 900);
                    };
                }
                if (prevBtn) {
                    prevBtn.onclick = () => typeof global.showPreview === 'function' ? global.showPreview(url, outName) : window.open(url, '_blank');
                }
                resultActions?.classList.remove('hidden');
            } catch (err) {
                if (err.code !== 'JOB_CANCELLED') {
                    showErrorBanner(errBox, err.message || 'Failed to add page numbers.');
                } else if (statusText) {
                    statusText.textContent = 'Cancelled.';
                }
            } finally {
                btn.disabled = false;
                activeJob = null;
                statusWrap?.classList.add('hidden');
            }
        });

        mountRelatedTools('pagenumber');
    }

    /* =========================================================================
       2B. WATERMARK PDF (/watermark/)
       ========================================================================= */
    function initWatermark() {
        const input = document.getElementById('watermark-input');
        const dropzone = document.getElementById('watermark-dropzone');
        const rotIn = document.getElementById('wm-rotation');
        const rotVal = document.getElementById('wm-rot-val');
        const btnApply = document.getElementById('btn-apply-watermark');
        const cancelBtn = document.getElementById('btn-wm-cancel');
        const canvas = document.getElementById('wm-preview-canvas');
        const placeholder = document.getElementById('wm-placeholder');
        const statusWrap = document.getElementById('wm-status-wrap');
        const statusText = document.getElementById('wm-status-text');
        const progressBar = document.getElementById('wm-progress-bar');
        const errBox = document.getElementById('wm-error');
        const resultActions = document.getElementById('wm-result-actions');
        const dlBtn = document.getElementById('btn-wm-download');
        const prevBtn = document.getElementById('btn-wm-preview');
        const fileLabel = document.getElementById('wm-file-label');
        const unicodeHint = document.getElementById('wm-unicode-hint');
        const fontFileInput = document.getElementById('wm-custom-font');

        if (!input || !btnApply) return;
        if (input.dataset.wmBound === 'true') return;
        input.dataset.wmBound = 'true';

        const urlTracker = core().createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;
        let singlePagePreviewBytes = null;
        let customFontBytes = null;
        let activeJob = null;

        if (fontFileInput) {
            fontFileInput.addEventListener('change', async (e) => {
                const f = e.target.files && e.target.files[0];
                customFontBytes = f ? new Uint8Array(await f.arrayBuffer()) : null;
                refreshPreview();
            });
        }

        function readOpts() {
            const text = document.getElementById('wm-text')?.value || 'CONFIDENTIAL';
            const hasNonLatin = /[^\x00-\xff]/.test(text);
            if (unicodeHint) unicodeHint.classList.toggle('hidden', !hasNonLatin);
            return {
                text,
                fontSize: parseInt(document.getElementById('wm-size')?.value || '48', 10) || 48,
                opacity: parseFloat(document.getElementById('wm-opacity')?.value || '0.35') || 0.35,
                rotation: parseInt(rotIn?.value || '45', 10) || 0,
                colorHex: document.getElementById('wm-color')?.value || '#dc2626',
                layout: document.getElementById('wm-layout')?.value || 'center',
                rangeSpec: document.getElementById('wm-range')?.value || 'all',
                customFontBytes
            };
        }

        let debounceTimer;
        async function refreshPreview() {
            if (!singlePagePreviewBytes || !canvas) return;
            try {
                const stamped = await core().addWatermarkBytes(singlePagePreviewBytes, {
                    ...readOpts(),
                    rangeSpec: '1'
                });
                await renderSinglePreviewPage(stamped, canvas, placeholder, 0.72);
            } catch (err) {
                console.warn('Watermark preview warning:', err);
            }
        }

        if (rotIn && rotVal) {
            rotIn.addEventListener('input', () => {
                rotVal.textContent = `${rotIn.value}°`;
            });
        }

        ['wm-text', 'wm-size', 'wm-opacity', 'wm-rotation', 'wm-color', 'wm-layout'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('input', () => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(refreshPreview, 250);
            });
        });

        async function loadFile(file) {
            hideBanner(errBox);
            resultActions?.classList.add('hidden');
            try {
                const c = core();
                const { PDFLib, pdfDoc, bytes } = await c.loadPdfDocument(file);
                currentFile = file;
                currentBytes = bytes;
                if (fileLabel) fileLabel.textContent = `${file.name} (${pdfDoc.getPageCount()} pages • ${c.formatBytes(file.size)})`;

                const onePage = await PDFLib.PDFDocument.create();
                const [copied] = await onePage.copyPages(pdfDoc, [0]);
                onePage.addPage(copied);
                singlePagePreviewBytes = new Uint8Array(await onePage.save());
                await refreshPreview();
            } catch (err) {
                currentFile = null;
                currentBytes = null;
                singlePagePreviewBytes = null;
                showErrorBanner(errBox, err.message || 'Unable to load PDF.');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: loadFile });

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                if (activeJob) activeJob.cancel();
            });
        }

        btnApply.addEventListener('click', async () => {
            hideBanner(errBox);
            if (!currentBytes || !currentFile) {
                return showErrorBanner(errBox, 'Please upload a valid PDF file first.');
            }
            const c = core();
            activeJob = c.createJobController();
            btnApply.disabled = true;
            statusWrap?.classList.remove('hidden');
            resultActions?.classList.add('hidden');
            if (statusText) statusText.textContent = 'Applying watermark...';
            if (progressBar) progressBar.style.width = '10%';

            try {
                const outBytes = await c.addWatermarkBytes(currentBytes, readOpts(), {
                    job: activeJob,
                    onProgress: (cur, tot) => {
                        if (statusText) statusText.textContent = `Watermarked page ${cur} of ${tot}...`;
                        if (progressBar) progressBar.style.width = `${Math.round((cur / tot) * 100)}%`;
                    }
                });
                const blob = new Blob([outBytes], { type: 'application/pdf' });
                const url = urlTracker.create(blob);
                const outName = `watermarked_${c.sanitizeFilename(currentFile.name)}`;

                if (dlBtn) {
                    dlBtn.href = url;
                    dlBtn.download = outName;
                    dlBtn.onclick = () => {
                        if (typeof global.showSuccessModal === 'function') setTimeout(global.showSuccessModal, 900);
                    };
                }
                if (prevBtn) {
                    prevBtn.onclick = () => typeof global.showPreview === 'function' ? global.showPreview(url, outName) : window.open(url, '_blank');
                }
                resultActions?.classList.remove('hidden');
            } catch (err) {
                if (err.code !== 'JOB_CANCELLED') {
                    showErrorBanner(errBox, err.message || 'Failed to apply watermark.');
                }
            } finally {
                btnApply.disabled = false;
                activeJob = null;
                statusWrap?.classList.add('hidden');
            }
        });

        mountRelatedTools('watermark');
    }

    /* =========================================================================
       2C. ROTATE PDF (/rotate-pdf/)
       ========================================================================= */
    function initRotatePdf() {
        const input = document.getElementById('rot-input');
        const dropzone = document.getElementById('rot-dropzone');
        const workspace = document.getElementById('rot-workspace');
        const grid = document.getElementById('rot-grid');
        const errBox = document.getElementById('rot-error');
        const metaLabel = document.getElementById('rot-file-meta');
        const rangeInput = document.getElementById('rot-range');
        const saveBtn = document.getElementById('btn-rot-save');
        const dlBox = document.getElementById('rot-result-actions');
        const dlLink = document.getElementById('btn-rot-download');
        const prevBtn = document.getElementById('btn-rot-preview');

        if (!input || !workspace) return;
        if (input.dataset.rotBound === 'true') return;
        input.dataset.rotBound = 'true';

        const urlTracker = core().createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;
        let totalPages = 0;
        let perPageDelta = [];
        let thumbUrls = [];

        function renderThumbnails() {
            if (!grid) return;
            grid.innerHTML = '';
            const maxVisible = Math.min(totalPages, 60);
            for (let i = 0; i < maxVisible; i++) {
                const delta = perPageDelta[i] || 0;
                const card = document.createElement('div');
                card.className = 'bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 flex flex-col items-center gap-2 shadow-sm';
                card.innerHTML = `
                    <div class="w-full flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span>Page ${i + 1}</span>
                        <span class="${delta ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}">${delta ? '+' + delta + '°' : '0°'}</span>
                    </div>
                    <div class="w-full h-36 bg-slate-100 dark:bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center p-1">
                        <img src="${thumbUrls[i] || ''}" alt="Page ${i + 1}" class="max-w-full max-h-full object-contain transition-transform duration-200" style="transform: rotate(${delta}deg);">
                    </div>
                    <div class="flex gap-1.5 w-full">
                        <button type="button" data-rot-idx="${i}" data-rot-step="270" class="flex-1 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-xs font-bold">↺ -90°</button>
                        <button type="button" data-rot-idx="${i}" data-rot-step="90" class="flex-1 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-xs font-bold">↻ +90°</button>
                    </div>
                `;
                grid.appendChild(card);
            }
            if (totalPages > 60) {
                const note = document.createElement('div');
                note.className = 'col-span-full text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700';
                note.textContent = `Showing thumbnails for pages 1–60 of ${totalPages}. Range and global rotation buttons apply across all ${totalPages} pages.`;
                grid.appendChild(note);
            }
        }

        if (grid) {
            grid.addEventListener('click', (e) => {
                const btn = e.target.closest('button[data-rot-idx]');
                if (!btn) return;
                const idx = parseInt(btn.getAttribute('data-rot-idx'), 10);
                const step = parseInt(btn.getAttribute('data-rot-step'), 10);
                perPageDelta[idx] = (perPageDelta[idx] + step) % 360;
                renderThumbnails();
            });
        }

        document.querySelectorAll('button[data-rot-batch]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (!totalPages) return;
                const step = btn.getAttribute('data-rot-batch');
                if (step === 'reset') {
                    perPageDelta = perPageDelta.map(() => 0);
                    renderThumbnails();
                    return;
                }
                const delta = parseInt(step, 10) || 0;
                try {
                    const targets = core().parsePageRanges(rangeInput?.value || 'all', totalPages);
                    targets.forEach(p => {
                        perPageDelta[p - 1] = (perPageDelta[p - 1] + delta + 360) % 360;
                    });
                    renderThumbnails();
                } catch (err) {
                    showErrorBanner(errBox, err.message);
                }
            });
        });

        async function loadFile(file) {
            hideBanner(errBox);
            dlBox?.classList.add('hidden');
            try {
                const c = core();
                const { pdfDoc, bytes } = await c.loadPdfDocument(file);
                currentFile = file;
                currentBytes = bytes;
                totalPages = pdfDoc.getPageCount();
                perPageDelta = Array(totalPages).fill(0);
                thumbUrls = [];

                if (metaLabel) metaLabel.textContent = `${file.name} • ${totalPages} pages • ${c.formatBytes(file.size)}`;
                workspace.classList.remove('hidden');

                const { pdf } = await c.openPdfJsDocument(bytes);
                const thumbLimit = Math.min(totalPages, 60);
                for (let p = 1; p <= thumbLimit; p++) {
                    const page = await pdf.getPage(p);
                    const vp = page.getViewport({ scale: 0.35 });
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(vp.width));
                    canvas.height = Math.max(1, Math.round(vp.height));
                    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
                    thumbUrls.push(canvas.toDataURL('image/png'));
                    canvas.width = 0;
                    canvas.height = 0;
                    if (p % 6 === 0) await c.yieldToUi();
                }
                try { await pdf.destroy(); } catch (_) {}
                renderThumbnails();
            } catch (err) {
                workspace.classList.add('hidden');
                showErrorBanner(errBox, err.message || 'Could not load PDF.');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: loadFile });

        if (saveBtn) {
            saveBtn.addEventListener('click', async () => {
                hideBanner(errBox);
                if (!currentBytes || !currentFile) return showErrorBanner(errBox, 'Please upload a PDF first.');
                saveBtn.disabled = true;
                try {
                    const c = core();
                    const perPageMap = {};
                    perPageDelta.forEach((d, idx) => { perPageMap[idx + 1] = d; });
                    const outBytes = await c.rotatePdfBytes(currentBytes, { perPageAngles: perPageMap });
                    const blob = new Blob([outBytes], { type: 'application/pdf' });
                    const url = urlTracker.create(blob);
                    const outName = `rotated_${c.sanitizeFilename(currentFile.name)}`;

                    if (dlLink) {
                        dlLink.href = url;
                        dlLink.download = outName;
                        dlLink.onclick = () => {
                            if (typeof global.showSuccessModal === 'function') setTimeout(global.showSuccessModal, 900);
                        };
                    }
                    if (prevBtn) {
                        prevBtn.onclick = () => typeof global.showPreview === 'function' ? global.showPreview(url, outName) : window.open(url, '_blank');
                    }
                    dlBox?.classList.remove('hidden');
                } catch (err) {
                    showErrorBanner(errBox, err.message || 'Failed to save rotated PDF.');
                } finally {
                    saveBtn.disabled = false;
                }
            });
        }

        mountRelatedTools('rotate-pdf');
    }

    /* =========================================================================
       3. REMOVE METADATA (/remove-metadata/)
       ========================================================================= */
    function initRemoveMetadata() {
        const input = document.getElementById('meta-input');
        const dropzone = document.getElementById('meta-dropzone');
        const workspace = document.getElementById('meta-workspace');
        const errBox = document.getElementById('meta-error');
        const fileMetaLabel = document.getElementById('meta-file-label');
        const beforeTable = document.getElementById('meta-before-body');
        const scrubBtn = document.getElementById('btn-meta-scrub');
        const afterPanel = document.getElementById('meta-after-panel');
        const afterBadge = document.getElementById('meta-verify-badge');
        const dlLink = document.getElementById('btn-meta-download');

        if (!input || !workspace) return;
        if (input.dataset.metaBound === 'true') return;
        input.dataset.metaBound = 'true';

        const urlTracker = core().createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;

        function renderSnapshotRows(snap, xmpAfter) {
            if (!beforeTable) return;
            const escape = registry()?.escapeHtml || (s => String(s));
            const rows = [
                ['Title', snap.fields.title || '(none)'],
                ['Author', snap.fields.author || '(none)'],
                ['Subject', snap.fields.subject || '(none)'],
                ['Keywords', snap.fields.keywords || '(none)'],
                ['Creator App', snap.fields.creator || '(none)'],
                ['PDF Producer', snap.fields.producer || '(none)'],
                ['Creation Date', snap.fields.creationDate || '(none)'],
                ['Modified Date', snap.fields.modificationDate || '(none)'],
                ['Info Dict Entries', `${snap.infoRawCount} keys`],
                ['Catalog XMP (/Metadata)', snap.hasXmp ? '⚠️ Present (XML metadata stream)' : '✅ Not present']
            ];
            beforeTable.innerHTML = rows.map(([k, v]) => `
                <tr class="border-b border-slate-100 dark:border-slate-700/70">
                    <td class="py-2 pr-4 font-semibold text-slate-700 dark:text-slate-300 text-xs sm:text-sm">${escape(k)}</td>
                    <td class="py-2 font-mono text-xs text-slate-600 dark:text-slate-400 break-all">${escape(v)}</td>
                    ${xmpAfter ? `<td class="py-2 pl-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">${k === 'Info Dict Entries' ? `${xmpAfter.infoRawCount} keys` : k === 'Catalog XMP (/Metadata)' ? (xmpAfter.hasXmp ? 'Still present' : '✅ Cleared') : '✅ Cleared'}</td>` : ''}
                </tr>
            `).join('');
        }

        async function loadFile(file) {
            hideBanner(errBox);
            afterPanel?.classList.add('hidden');
            try {
                const c = core();
                const { bytes } = await c.loadPdfDocument(file);
                currentFile = file;
                currentBytes = bytes;
                const snap = await c.inspectPdfMetadata(bytes);
                if (fileMetaLabel) fileMetaLabel.textContent = `${file.name} • ${snap.pageCount} pages • ${c.formatBytes(file.size)}`;
                renderSnapshotRows(snap, null);
                workspace.classList.remove('hidden');
            } catch (err) {
                workspace.classList.add('hidden');
                showErrorBanner(errBox, err.message || 'Unable to read PDF metadata.');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: loadFile });

        if (scrubBtn) {
            scrubBtn.addEventListener('click', async () => {
                hideBanner(errBox);
                if (!currentBytes || !currentFile) return showErrorBanner(errBox, 'Please load a PDF first.');
                scrubBtn.disabled = true;
                try {
                    const c = core();
                    const res = await c.stripPdfMetadata(currentBytes);
                    // Cross-check with PDF.js metadata parser as an independent second viewer check
                    let pdfjsMetaClean = true;
                    try {
                        const { pdf } = await c.openPdfJsDocument(res.bytes);
                        const meta = await pdf.getMetadata();
                        const infoVals = Object.entries(meta.info || {}).filter(([k, v]) => k !== 'PDFFormatVersion' && k !== 'IsLinearized' && k !== 'IsAcroFormPresent' && k !== 'IsXFAPresent' && k !== 'IsCollectionPresent' && Boolean(v));
                        pdfjsMetaClean = !meta.metadata && infoVals.length === 0;
                        await pdf.destroy();
                    } catch (_) {}

                    renderSnapshotRows(res.before, res.after);

                    const cleanOk = res.verifiedClean && pdfjsMetaClean;
                    if (afterBadge) {
                        afterBadge.textContent = cleanOk
                            ? 'Verified Clean: All Info fields, trailer /Info, and Catalog XMP /Metadata stream stripped and verified by re-parsing.'
                            : `Partial clean (${res.after.nonEmptyFields} fields / XMP=${res.after.hasXmp})`;
                    }
                    const blob = new Blob([res.bytes], { type: 'application/pdf' });
                    const url = urlTracker.create(blob);
                    if (dlLink) {
                        dlLink.href = url;
                        dlLink.download = `clean_${c.sanitizeFilename(currentFile.name)}`;
                        dlLink.onclick = () => {
                            if (typeof global.showSuccessModal === 'function') setTimeout(global.showSuccessModal, 900);
                        };
                    }
                    afterPanel?.classList.remove('hidden');
                } catch (err) {
                    showErrorBanner(errBox, err.message || 'Failed to remove metadata.');
                } finally {
                    scrubBtn.disabled = false;
                }
            });
        }

        mountRelatedTools('remove-metadata');
    }

    /* =========================================================================
       4A. PDF TO JPG / PNG (/pdf-to-images/)
       ========================================================================= */
    function initPdfToImages() {
        const input = document.getElementById('p2i-input');
        const dropzone = document.getElementById('p2i-dropzone');
        const workspace = document.getElementById('p2i-workspace');
        const errBox = document.getElementById('p2i-error');
        const metaLabel = document.getElementById('p2i-file-meta');
        const formatSel = document.getElementById('p2i-format');
        const scaleSel = document.getElementById('p2i-scale');
        const qualWrap = document.getElementById('p2i-qual-wrap');
        const qualIn = document.getElementById('p2i-quality');
        const rangeIn = document.getElementById('p2i-range');
        const startBtn = document.getElementById('btn-p2i-start');
        const cancelBtn = document.getElementById('btn-p2i-cancel');
        const statusWrap = document.getElementById('p2i-status-wrap');
        const statusText = document.getElementById('p2i-status-text');
        const progressBar = document.getElementById('p2i-progress-bar');
        const resultsWrap = document.getElementById('p2i-results');
        const gallery = document.getElementById('p2i-gallery');
        const zipBtn = document.getElementById('btn-p2i-zip');

        if (!input || !startBtn) return;
        if (input.dataset.p2iBound === 'true') return;
        input.dataset.p2iBound = 'true';

        const urlTracker = core().createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;
        let totalPages = 0;
        let renderedItems = [];
        let activeJob = null;

        if (formatSel && qualWrap) {
            formatSel.addEventListener('change', () => {
                qualWrap.classList.toggle('hidden', formatSel.value === 'png');
            });
        }

        async function loadFile(file) {
            hideBanner(errBox);
            resultsWrap?.classList.add('hidden');
            try {
                const c = core();
                const bytes = await c.readAsUint8Array(file);
                const { pdf } = await c.openPdfJsDocument(bytes);
                totalPages = pdf.numPages;
                currentFile = file;
                currentBytes = bytes;
                try { await pdf.destroy(); } catch (_) {}

                if (metaLabel) metaLabel.textContent = `${file.name} • ${totalPages} pages • ${c.formatBytes(file.size)}`;
                workspace?.classList.remove('hidden');
            } catch (err) {
                workspace?.classList.add('hidden');
                showErrorBanner(errBox, err.message || 'Unable to open PDF.');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: loadFile });

        if (cancelBtn) cancelBtn.addEventListener('click', () => { if (activeJob) activeJob.cancel(); });

        startBtn.addEventListener('click', async () => {
            hideBanner(errBox);
            if (!currentBytes || !currentFile) return showErrorBanner(errBox, 'Please upload a PDF first.');
            const c = core();
            const fmt = formatSel?.value || 'jpeg';
            const mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
            const ext = fmt === 'png' ? 'png' : 'jpg';
            const scale = parseFloat(scaleSel?.value || '2') || 2;
            const quality = Math.max(0.4, Math.min(1, (parseInt(qualIn?.value || '88', 10) || 88) / 100));

            let pageList;
            try {
                pageList = c.parsePageRanges(rangeIn?.value || 'all', totalPages);
            } catch (err) {
                return showErrorBanner(errBox, err.message);
            }

            activeJob = c.createJobController();
            urlTracker.revokeAll();
            renderedItems = [];
            if (gallery) gallery.innerHTML = '';
            startBtn.disabled = true;
            statusWrap?.classList.remove('hidden');
            resultsWrap?.classList.add('hidden');

            let pdf = null;
            try {
                const opened = await c.openPdfJsDocument(currentBytes);
                pdf = opened.pdf;
                const stem = c.baseNameWithoutPdf(currentFile.name);

                for (let idx = 0; idx < pageList.length; idx++) {
                    activeJob.throwIfCancelled();
                    const pNum = pageList[idx];
                    if (statusText) statusText.textContent = `Rendering page ${pNum} (${idx + 1} of ${pageList.length})...`;
                    if (progressBar) progressBar.style.width = `${Math.round(((idx + 1) / pageList.length) * 100)}%`;

                    // Render strictly one page at a time & release canvas backing memory right after encoding
                    const page = await pdf.getPage(pNum);
                    const vp = page.getViewport({ scale });
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(vp.width));
                    canvas.height = Math.max(1, Math.round(vp.height));
                    const ctx = canvas.getContext('2d');
                    if (fmt === 'jpeg') {
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                    }
                    await page.render({ canvasContext: ctx, viewport: vp }).promise;

                    const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, quality));
                    canvas.width = 0;
                    canvas.height = 0;

                    const filename = `${stem}_page_${String(pNum).padStart(3, '0')}.${ext}`;
                    const url = urlTracker.create(blob);
                    renderedItems.push({ pageNum: pNum, filename, blob, url });

                    if (gallery && idx < 40) {
                        const card = document.createElement('div');
                        card.className = 'bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 flex flex-col gap-2 shadow-sm';
                        card.innerHTML = `
                            <div class="aspect-[3/4] bg-slate-100 dark:bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center">
                                <img src="${url}" alt="Page ${pNum}" loading="lazy" class="max-w-full max-h-full object-contain">
                            </div>
                            <div class="flex items-center justify-between gap-2 text-xs">
                                <span class="font-bold text-slate-700 dark:text-slate-200">Page ${pNum}</span>
                                <span class="text-slate-400">${c.formatBytes(blob.size)}</span>
                            </div>
                            <a href="${url}" download="${registry()?.escapeHtml(filename) || filename}"
                                class="w-full text-center py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700">⬇ ${ext.toUpperCase()}</a>
                        `;
                        gallery.appendChild(card);
                    }

                    await c.yieldToUi();
                }

                if (gallery && pageList.length > 40) {
                    const note = document.createElement('p');
                    note.className = 'col-span-full text-xs text-slate-500 dark:text-slate-400 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700';
                    note.textContent = `Showing first 40 thumbnails above. All ${pageList.length} rendered images are ready inside the ZIP archive.`;
                    gallery.appendChild(note);
                }

                resultsWrap?.classList.remove('hidden');
            } catch (err) {
                if (err.code !== 'JOB_CANCELLED') {
                    showErrorBanner(errBox, err.message || 'Failed to render pages.');
                }
            } finally {
                if (pdf) { try { await pdf.destroy(); } catch (_) {} }
                startBtn.disabled = false;
                activeJob = null;
                statusWrap?.classList.add('hidden');
            }
        });

        if (zipBtn) {
            zipBtn.addEventListener('click', async () => {
                if (!renderedItems.length || !currentFile) return;
                const c = core();
                zipBtn.disabled = true;
                try {
                    const JSZip = await c.ensureJSZip();
                    const zip = new JSZip();
                    for (const item of renderedItems) {
                        zip.file(item.filename, item.blob);
                    }
                    const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
                    c.downloadBlob(zipBlob, `${c.baseNameWithoutPdf(currentFile.name)}_images.zip`);
                } catch (err) {
                    showErrorBanner(errBox, err.message || 'Could not package ZIP.');
                } finally {
                    zipBtn.disabled = false;
                }
            });
        }

        mountRelatedTools('pdf-to-images');
    }

    /* =========================================================================
       4B. PDF TO TEXT (/pdf-to-text/)
       ========================================================================= */
    function initPdfToText() {
        const input = document.getElementById('p2t-input');
        const dropzone = document.getElementById('p2t-dropzone');
        const errBox = document.getElementById('p2t-error');
        const workspace = document.getElementById('p2t-workspace');
        const metaLabel = document.getElementById('p2t-file-meta');
        const scanWarn = document.getElementById('p2t-scan-warn');
        const outArea = document.getElementById('p2t-output');
        const statusWrap = document.getElementById('p2t-status-wrap');
        const statusText = document.getElementById('p2t-status-text');
        const progressBar = document.getElementById('p2t-progress-bar');
        const cancelBtn = document.getElementById('btn-p2t-cancel');
        const copyBtn = document.getElementById('btn-p2t-copy');
        const dlTxtBtn = document.getElementById('btn-p2t-txt');
        const statsLabel = document.getElementById('p2t-stats');

        if (!input || !workspace) return;
        if (input.dataset.p2tBound === 'true') return;
        input.dataset.p2tBound = 'true';

        let activeJob = null;
        let lastFilename = 'extracted.txt';

        if (cancelBtn) cancelBtn.addEventListener('click', () => { if (activeJob) activeJob.cancel(); });

        async function extractFile(file) {
            hideBanner(errBox);
            scanWarn?.classList.add('hidden');
            const c = core();
            activeJob = c.createJobController();
            statusWrap?.classList.remove('hidden');
            let pdf = null;

            try {
                const bytes = await c.readAsUint8Array(file);
                const opened = await c.openPdfJsDocument(bytes);
                pdf = opened.pdf;
                const total = pdf.numPages;
                lastFilename = `${c.baseNameWithoutPdf(file.name)}.txt`;
                if (metaLabel) metaLabel.textContent = `${file.name} • ${total} pages • ${c.formatBytes(file.size)}`;

                const chunks = [];
                let emptyPages = 0;

                for (let p = 1; p <= total; p++) {
                    activeJob.throwIfCancelled();
                    if (statusText) statusText.textContent = `Extracting page ${p} of ${total}...`;
                    if (progressBar) progressBar.style.width = `${Math.round((p / total) * 100)}%`;

                    const page = await pdf.getPage(p);
                    const tc = await page.getTextContent();
                    const lines = [];
                    let lineBuf = '';
                    let prevY = null;

                    for (const item of tc.items || []) {
                        const str = item.str || '';
                        const curY = item.transform ? Math.round(item.transform[5]) : null;
                        if (prevY !== null && curY !== null && Math.abs(curY - prevY) > 4) {
                            if (lineBuf.trim()) lines.push(lineBuf.trimEnd());
                            lineBuf = str;
                        } else {
                            lineBuf += (lineBuf && str && !lineBuf.endsWith(' ') && !str.startsWith(' ') ? ' ' : '') + str;
                        }
                        if (item.hasEOL) {
                            if (lineBuf.trim()) lines.push(lineBuf.trimEnd());
                            lineBuf = '';
                        }
                        prevY = curY;
                    }
                    if (lineBuf.trim()) lines.push(lineBuf.trimEnd());

                    const pageText = lines.join('\n').trim();
                    if (!pageText) emptyPages++;
                    chunks.push(`=== Page ${p} ===\n${pageText || '[No embedded text layer found on this page]'}`);

                    if (p % 10 === 0 || p === total) await c.yieldToUi();
                }

                const finalText = chunks.join('\n\n');
                if (outArea) outArea.value = finalText;
                const words = finalText.trim() ? finalText.trim().split(/\s+/).length : 0;
                if (statsLabel) statsLabel.textContent = `${words.toLocaleString()} words • ${finalText.length.toLocaleString()} chars`;

                if (emptyPages > 0 && scanWarn) {
                    scanWarn.textContent = emptyPages === total
                        ? `No selectable text layer detected across all ${total} pages — this PDF is likely image-only/scanned. Exported text requires an existing text layer (OCR is not performed).`
                        : `${emptyPages} of ${total} pages had no embedded text layer (likely scanned images without OCR).`;
                    scanWarn.classList.remove('hidden');
                }
                workspace.classList.remove('hidden');
            } catch (err) {
                if (err.code !== 'JOB_CANCELLED') {
                    workspace.classList.add('hidden');
                    showErrorBanner(errBox, err.message || 'Unable to extract text from PDF.');
                }
            } finally {
                if (pdf) { try { await pdf.destroy(); } catch (_) {} }
                activeJob = null;
                statusWrap?.classList.add('hidden');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: extractFile });

        if (copyBtn && outArea) {
            copyBtn.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(outArea.value || '');
                    const old = copyBtn.textContent;
                    copyBtn.textContent = '✅ Copied!';
                    setTimeout(() => { copyBtn.textContent = old; }, 1500);
                } catch (_) {
                    outArea.select();
                    document.execCommand('copy');
                }
            });
        }

        if (dlTxtBtn && outArea) {
            dlTxtBtn.addEventListener('click', () => {
                const blob = new Blob([outArea.value || ''], { type: 'text/plain;charset=utf-8' });
                core().downloadBlob(blob, lastFilename);
            });
        }

        mountRelatedTools('pdf-to-text');
    }

    /* =========================================================================
       5. TWO-MODE PDF COMPRESSOR (/compress-pdf/)
       ========================================================================= */
    function initCompressPdf() {
        const input = document.getElementById('pdf-input');
        const dropzone = document.getElementById('cmp-dropzone');
        const errBox = document.getElementById('cmp-error');
        const modeRadios = document.querySelectorAll('input[name="cmp-mode"]');
        const visualSettings = document.getElementById('cmp-visual-settings');
        const presetSel = document.getElementById('cmp-preset');
        const qualSlider = document.getElementById('pdf-qual-slider');
        const qualVal = document.getElementById('pdf-qual-val');
        const scaleSel = document.getElementById('cmp-scale');
        const runBtn = document.getElementById('btn-cmp-run');
        const cancelBtn = document.getElementById('btn-cmp-cancel');
        const statusWrap = document.getElementById('pdf-status');
        const statusText = document.getElementById('pdf-status-text');
        const progressBar = document.getElementById('pdf-progress');
        const actions = document.getElementById('pdf-actions');
        const largerGuard = document.getElementById('cmp-larger-guard');
        const origSizeEl = document.getElementById('pdf-orig-size');
        const newSizeEl = document.getElementById('pdf-new-size');
        const savedPctEl = document.getElementById('cmp-saved-pct');
        const modeSummaryEl = document.getElementById('cmp-mode-summary');
        const dlBtn = document.getElementById('dl-pdf-btn');
        const prevBtn = document.getElementById('preview-pdf-btn');
        const fileLabel = document.getElementById('cmp-file-label');

        if (!input || !runBtn) return;
        if (input.dataset.cmpBound === 'true') return;
        input.dataset.cmpBound = 'true';

        const urlTracker = core().createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;
        let pageCount = 0;
        let activeJob = null;

        function getMode() {
            const checked = Array.from(modeRadios).find(r => r.checked);
            return checked ? checked.value : 'lossless';
        }

        modeRadios.forEach(r => {
            r.addEventListener('change', () => {
                visualSettings?.classList.toggle('hidden', getMode() !== 'visual');
            });
        });

        if (presetSel && qualSlider && qualVal && scaleSel) {
            presetSel.addEventListener('change', () => {
                if (presetSel.value === 'readable') { qualSlider.value = '74'; scaleSel.value = '1.5'; }
                else if (presetSel.value === 'balanced') { qualSlider.value = '58'; scaleSel.value = '1.2'; }
                else if (presetSel.value === 'max') { qualSlider.value = '40'; scaleSel.value = '1.0'; }
                qualVal.textContent = qualSlider.value;
            });
        }

        if (qualSlider && qualVal) {
            qualSlider.addEventListener('input', () => {
                qualVal.textContent = qualSlider.value;
            });
        }

        if (cancelBtn) cancelBtn.addEventListener('click', () => { if (activeJob) activeJob.cancel(); });

        async function loadFile(file) {
            hideBanner(errBox);
            hideBanner(largerGuard);
            actions?.classList.add('hidden');
            try {
                const c = core();
                const { pdfDoc, bytes } = await c.loadPdfDocument(file);
                currentFile = file;
                currentBytes = bytes;
                pageCount = pdfDoc.getPageCount();
                if (fileLabel) fileLabel.textContent = `${file.name} • ${pageCount} pages • ${c.formatBytes(bytes.length)}`;
                if (origSizeEl) origSizeEl.textContent = c.formatBytes(bytes.length);
                runBtn.disabled = false;
            } catch (err) {
                currentFile = null;
                currentBytes = null;
                runBtn.disabled = true;
                showErrorBanner(errBox, err.message || 'Unable to load PDF.');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: loadFile });

        runBtn.addEventListener('click', async () => {
            hideBanner(errBox);
            hideBanner(largerGuard);
            if (!currentBytes || !currentFile) return showErrorBanner(errBox, 'Please upload a valid PDF first.');

            const c = core();
            const mode = getMode();
            activeJob = c.createJobController();
            urlTracker.revokeAll();
            actions?.classList.add('hidden');
            statusWrap?.classList.remove('hidden');
            runBtn.disabled = true;
            if (statusText) statusText.textContent = 'Analyzing PDF...';
            if (progressBar) progressBar.style.width = '5%';

            let pdfJsHandle = null;
            try {
                let outBytes;

                if (mode === 'lossless') {
                    // Mode 1: Lossless Structural Optimization via fresh document copy + object streams
                    const { PDFLib, pdfDoc: srcDoc } = await c.loadPdfDocument(currentBytes);
                    const cleanDoc = await PDFLib.PDFDocument.create();
                    const total = srcDoc.getPageCount();
                    const indices = Array.from({ length: total }, (_, i) => i);

                    // Copy in chunks so large 500-page PDFs report progress and remain cancellable
                    for (let i = 0; i < indices.length; i += 25) {
                        activeJob.throwIfCancelled();
                        const chunk = indices.slice(i, i + 25);
                        const copied = await cleanDoc.copyPages(srcDoc, chunk);
                        copied.forEach(p => cleanDoc.addPage(p));
                        const done = Math.min(total, i + chunk.length);
                        if (statusText) statusText.textContent = `Rebuilding page streams ${done} of ${total}...`;
                        if (progressBar) progressBar.style.width = `${Math.round((done / total) * 85)}%`;
                        await c.yieldToUi();
                    }

                    activeJob.throwIfCancelled();
                    if (statusText) statusText.textContent = 'Packing compressed PDF streams...';
                    outBytes = new Uint8Array(await cleanDoc.save({ useObjectStreams: true }));
                } else {
                    // Mode 2: Visual Raster Compression (PDF.js -> JPEG -> pdf-lib)
                    const scale = parseFloat(scaleSel?.value || '1.2') || 1.2;
                    const jpegQuality = Math.max(0.25, Math.min(0.95, (parseInt(qualSlider?.value || '58', 10) || 58) / 100));
                    const PDFLib = await c.ensurePdfLib();
                    const opened = await c.openPdfJsDocument(currentBytes);
                    pdfJsHandle = opened.pdf;
                    const outDoc = await PDFLib.PDFDocument.create();
                    const total = pdfJsHandle.numPages;

                    for (let p = 1; p <= total; p++) {
                        activeJob.throwIfCancelled();
                        if (statusText) statusText.textContent = `Rasterizing page ${p} of ${total}...`;
                        if (progressBar) progressBar.style.width = `${Math.round((p / total) * 92)}%`;

                        const page = await pdfJsHandle.getPage(p);
                        // Respect PDF intrinsic point dimensions cleanly so physical page sizes stay intact
                        const pointVp = page.getViewport({ scale: 1.0 });
                        const renderVp = page.getViewport({ scale });

                        const canvas = document.createElement('canvas');
                        canvas.width = Math.max(1, Math.round(renderVp.width));
                        canvas.height = Math.max(1, Math.round(renderVp.height));
                        const ctx = canvas.getContext('2d');
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                        await page.render({ canvasContext: ctx, viewport: renderVp }).promise;

                        const jpegBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', jpegQuality));
                        canvas.width = 0;
                        canvas.height = 0;

                        const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
                        const jpgImg = await outDoc.embedJpg(jpegBytes);
                        const outPage = outDoc.addPage([pointVp.width, pointVp.height]);
                        outPage.drawImage(jpgImg, {
                            x: 0,
                            y: 0,
                            width: pointVp.width,
                            height: pointVp.height
                        });

                        await c.yieldToUi();
                    }

                    outBytes = new Uint8Array(await outDoc.save({ useObjectStreams: true }));
                }

                const origLen = currentBytes.length;
                const newLen = outBytes.length;
                if (origSizeEl) origSizeEl.textContent = c.formatBytes(origLen);

                // Strict Never-Return-A-Larger-File Guard
                if (newLen >= origLen) {
                    if (newSizeEl) newSizeEl.textContent = `${c.formatBytes(newLen)} (not smaller)`;
                    if (savedPctEl) savedPctEl.textContent = '0% saved';
                    const advice = mode === 'lossless'
                        ? `Lossless mode produced ${c.formatBytes(newLen)} vs original ${c.formatBytes(origLen)} (already compact). Switch to Visual Compression below if you need aggressive image downsampling, or keep your original file.`
                        : `At this quality setting the rasterized file (${c.formatBytes(newLen)}) is larger than your original (${c.formatBytes(origLen)}). Lower the JPEG quality or scale, or keep your original file.`;
                    showErrorBanner(largerGuard, advice);
                    return;
                }

                const savedBytes = origLen - newLen;
                const pct = ((savedBytes / origLen) * 100).toFixed(1);
                if (newSizeEl) newSizeEl.textContent = c.formatBytes(newLen);
                if (savedPctEl) savedPctEl.textContent = `${pct}% smaller (-${c.formatBytes(savedBytes)})`;
                if (modeSummaryEl) {
                    modeSummaryEl.textContent = mode === 'lossless'
                        ? 'Lossless structural optimization — selectable text, vectors, and hyperlinks preserved.'
                        : 'Visual JPEG raster compression — pages flattened into images (selectable text & links removed).';
                }

                const blob = new Blob([outBytes], { type: 'application/pdf' });
                const url = urlTracker.create(blob);
                const outName = `compressed_${c.sanitizeFilename(currentFile.name)}`;

                if (dlBtn) {
                    dlBtn.href = url;
                    dlBtn.download = outName;
                    dlBtn.onclick = () => {
                        if (typeof global.showSuccessModal === 'function') setTimeout(global.showSuccessModal, 900);
                    };
                }
                if (prevBtn) {
                    prevBtn.onclick = () => typeof global.showPreview === 'function' ? global.showPreview(url, outName) : window.open(url, '_blank');
                }
                actions?.classList.remove('hidden');
            } catch (err) {
                if (err.code !== 'JOB_CANCELLED') {
                    showErrorBanner(errBox, err.message || 'Compression failed.');
                }
            } finally {
                if (pdfJsHandle) { try { await pdfJsHandle.destroy(); } catch (_) {} }
                runBtn.disabled = false;
                activeJob = null;
                statusWrap?.classList.add('hidden');
            }
        });

        mountRelatedTools('compress-pdf');
    }

    /* =========================================================================
       6A. PROTECT PDF (/protect-pdf/) — QPDF WASM
       ========================================================================= */
    function initProtectPdf() {
        const input = document.getElementById('prot-input');
        const dropzone = document.getElementById('prot-dropzone');
        const errBox = document.getElementById('prot-error');
        const workspace = document.getElementById('prot-workspace');
        const fileLabel = document.getElementById('prot-file-meta');
        const pw1 = document.getElementById('prot-pw');
        const pw2 = document.getElementById('prot-pw-confirm');
        const ownerPwIn = document.getElementById('prot-owner-pw');
        const allowPrint = document.getElementById('prot-allow-print');
        const allowExtract = document.getElementById('prot-allow-copy');
        const runBtn = document.getElementById('btn-prot-run');
        const resultBox = document.getElementById('prot-result');
        const dlLink = document.getElementById('btn-prot-download');

        if (!input || !runBtn) return;
        if (input.dataset.protBound === 'true') return;
        input.dataset.protBound = 'true';

        const urlTracker = core().createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;

        async function loadFile(file) {
            hideBanner(errBox);
            resultBox?.classList.add('hidden');
            try {
                const c = core();
                const { pdfDoc, bytes } = await c.loadPdfDocument(file);
                currentFile = file;
                currentBytes = bytes;
                if (fileLabel) fileLabel.textContent = `${file.name} • ${pdfDoc.getPageCount()} pages • ${c.formatBytes(bytes.length)}`;
                workspace?.classList.remove('hidden');
            } catch (err) {
                workspace?.classList.add('hidden');
                showErrorBanner(errBox, err.message || 'Unable to load PDF.');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: loadFile });

        runBtn.addEventListener('click', async () => {
            hideBanner(errBox);
            if (!currentBytes || !currentFile) return showErrorBanner(errBox, 'Please upload a PDF first.');
            const userPw = pw1?.value || '';
            const confirmPw = pw2?.value || '';
            if (!userPw) return showErrorBanner(errBox, 'Enter an open password for the PDF.');
            if (userPw !== confirmPw) return showErrorBanner(errBox, 'Passwords do not match.');
            const ownerPw = (ownerPwIn?.value || '').trim() || `${userPw}_owner`;
            if (ownerPw === userPw) return showErrorBanner(errBox, 'Owner password must differ slightly from User open password (leave blank to auto-derive).');

            const c = core();
            runBtn.disabled = true;
            const prevText = runBtn.textContent;
            runBtn.textContent = 'Encrypting with QPDF WASM...';

            const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            const inPath = `/in_${uid}.pdf`;
            const outPath = `/out_${uid}.pdf`;
            let qpdf = null;

            try {
                let targetBytes = currentBytes;
                qpdf = await c.createQpdfInstance();
                qpdf.FS.writeFile(inPath, targetBytes);

                const args = [inPath, '--encrypt', userPw, ownerPw, '256'];
                if (allowPrint && !allowPrint.checked) args.push('--print=none');
                if (allowExtract && !allowExtract.checked) args.push('--extract=n');
                args.push('--', outPath);

                let exitCode = 2;
                try {
                    // Always pass a fresh array copy because Emscripten callMain unshifts thisProgram onto args
                    exitCode = qpdf.callMain([...args]);
                } catch (_) {
                    exitCode = 2;
                }

                // If input PDF has quirky xref/stream tables that strict QPDF rejects, repair cleanly via pdf-lib & retry
                if (exitCode !== 0 && exitCode !== 3) {
                    const { pdfDoc: cleanDoc } = await c.loadPdfDocument(currentBytes);
                    targetBytes = new Uint8Array(await cleanDoc.save({ useObjectStreams: true }));
                    qpdf = await c.createQpdfInstance();
                    qpdf.FS.writeFile(inPath, targetBytes);
                    exitCode = qpdf.callMain([...args]);
                }

                if (exitCode !== 0 && exitCode !== 3) {
                    throw new Error(qpdf._stderr?.join(' ') || `QPDF exited with code ${exitCode}`);
                }

                const protectedBytes = new Uint8Array(qpdf.FS.readFile(outPath));
                if (!protectedBytes.length) throw new Error('QPDF produced empty output.');

                const blob = new Blob([protectedBytes], { type: 'application/pdf' });
                const url = urlTracker.create(blob);
                const outName = `protected_${c.sanitizeFilename(currentFile.name)}`;

                if (dlLink) {
                    dlLink.href = url;
                    dlLink.download = outName;
                    dlLink.onclick = () => {
                        if (typeof global.showSuccessModal === 'function') setTimeout(global.showSuccessModal, 900);
                    };
                }
                resultBox?.classList.remove('hidden');
            } catch (err) {
                showErrorBanner(errBox, err.message || 'Encryption failed.');
            } finally {
                if (qpdf && qpdf.FS) {
                    try { qpdf.FS.unlink(inPath); } catch (_) {}
                    try { qpdf.FS.unlink(outPath); } catch (_) {}
                }
                runBtn.disabled = false;
                runBtn.textContent = prevText;
            }
        });

        mountRelatedTools('protect-pdf');
    }

    /* =========================================================================
       6B. UNLOCK PDF (/unlock-pdf/) — QPDF WASM (Strictly User Password)
       ========================================================================= */
    function initUnlockPdf() {
        const input = document.getElementById('unlk-input');
        const dropzone = document.getElementById('unlk-dropzone');
        const errBox = document.getElementById('unlk-error');
        const workspace = document.getElementById('unlk-workspace');
        const fileLabel = document.getElementById('unlk-file-meta');
        const pwInput = document.getElementById('unlk-pw');
        const runBtn = document.getElementById('btn-unlk-run');
        const resultBox = document.getElementById('unlk-result');
        const dlLink = document.getElementById('btn-unlk-download');
        const prevBtn = document.getElementById('btn-unlk-preview');

        if (!input || !runBtn) return;
        if (input.dataset.unlkBound === 'true') return;
        input.dataset.unlkBound = 'true';

        const urlTracker = core().createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;

        async function loadFile(file) {
            hideBanner(errBox);
            resultBox?.classList.add('hidden');
            try {
                const c = core();
                const bytes = await c.readAsUint8Array(file);
                if (!c.hasPdfHeader(bytes)) {
                    throw new Error('Selected file is not a valid PDF document.');
                }
                currentFile = file;
                currentBytes = bytes;
                if (fileLabel) fileLabel.textContent = `${file.name} • ${c.formatBytes(bytes.length)}`;
                workspace?.classList.remove('hidden');
            } catch (err) {
                workspace?.classList.add('hidden');
                showErrorBanner(errBox, err.message || 'Invalid file.');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: loadFile });

        runBtn.addEventListener('click', async () => {
            hideBanner(errBox);
            if (!currentBytes || !currentFile) return showErrorBanner(errBox, 'Please upload a PDF first.');
            const pw = pwInput?.value ?? '';
            if (!pw) return showErrorBanner(errBox, 'Enter the document password. This tool unlocks PDFs using your authorized password only.');

            const c = core();
            runBtn.disabled = true;
            const prevText = runBtn.textContent;
            runBtn.textContent = 'Unlocking via QPDF WASM...';

            const uid = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            const inPath = `/locked_${uid}.pdf`;
            const outPath = `/unlocked_${uid}.pdf`;
            let qpdf = null;

            try {
                qpdf = await c.createQpdfInstance();
                qpdf.FS.writeFile(inPath, currentBytes);

                let exitCode = 0;
                try {
                    exitCode = qpdf.callMain([`--password=${pw}`, '--decrypt', inPath, outPath]);
                } catch (callErr) {
                    throw new Error('Incorrect password or unsupported encryption.');
                }
                const errOut = (qpdf._stderr || []).join(' ');
                if (/invalid password|incorrect/i.test(errOut) || (exitCode !== 0 && exitCode !== 3)) {
                    throw new Error('Incorrect password. Please double-check capitalization and try again.');
                }

                const unlockedBytes = new Uint8Array(qpdf.FS.readFile(outPath));
                if (!unlockedBytes.length) throw new Error('Unlocked output was empty.');

                // Verify unlocked PDF opens cleanly without encryption
                await c.loadPdfDocument(unlockedBytes);

                const blob = new Blob([unlockedBytes], { type: 'application/pdf' });
                const url = urlTracker.create(blob);
                const outName = `unlocked_${c.sanitizeFilename(currentFile.name)}`;

                if (dlLink) {
                    dlLink.href = url;
                    dlLink.download = outName;
                    dlLink.onclick = () => {
                        if (typeof global.showSuccessModal === 'function') setTimeout(global.showSuccessModal, 900);
                    };
                }
                if (prevBtn) {
                    prevBtn.onclick = () => typeof global.showPreview === 'function' ? global.showPreview(url, outName) : window.open(url, '_blank');
                }
                resultBox?.classList.remove('hidden');
            } catch (err) {
                showErrorBanner(errBox, err.message || 'Unlock failed.');
            } finally {
                if (qpdf && qpdf.FS) {
                    try { qpdf.FS.unlink(inPath); } catch (_) {}
                    try { qpdf.FS.unlink(outPath); } catch (_) {}
                }
                runBtn.disabled = false;
                runBtn.textContent = prevText;
            }
        });

        mountRelatedTools('unlock-pdf');
    }

    /* =========================================================================
       7. VISUAL SIGN PDF (/sign-pdf/)
       ========================================================================= */
    function initSignPdf() {
        const input = document.getElementById('sign-input');
        const dropzone = document.getElementById('sign-dropzone');
        const errBox = document.getElementById('sign-error');
        const workspace = document.getElementById('sign-workspace');
        const metaLabel = document.getElementById('sign-file-meta');
        const padCanvas = document.getElementById('sign-pad');
        const padClear = document.getElementById('btn-sign-clear');
        const inkColorSel = document.getElementById('sign-ink');
        const modeBtns = document.querySelectorAll('button[data-sign-tab]');
        const tabDraw = document.getElementById('sign-tab-draw');
        const tabType = document.getElementById('sign-tab-type');
        const tabUpload = document.getElementById('sign-tab-upload');
        const typeInput = document.getElementById('sign-type-text');
        const uploadInput = document.getElementById('sign-upload-img');
        const pageCanvas = document.getElementById('sign-page-canvas');
        const stageWrap = document.getElementById('sign-stage');
        const markerBox = document.getElementById('sign-marker');
        const markerImg = document.getElementById('sign-marker-img');
        const prevPageBtn = document.getElementById('btn-sign-prev-page');
        const nextPageBtn = document.getElementById('btn-sign-next-page');
        const pageLabel = document.getElementById('sign-page-label');
        const sizeSlider = document.getElementById('sign-width-pct');
        const scopeSel = document.getElementById('sign-scope');
        const applyBtn = document.getElementById('btn-sign-apply');
        const resultBox = document.getElementById('sign-result');
        const dlLink = document.getElementById('btn-sign-download');
        const prevOutBtn = document.getElementById('btn-sign-preview');

        if (!input || !workspace) return;
        if (input.dataset.signBound === 'true') return;
        input.dataset.signBound = 'true';

        const urlTracker = core().createObjectUrlTracker();
        let currentFile = null;
        let currentBytes = null;
        let pdfJsDoc = null;
        let totalPages = 0;
        let currentPageNum = 1;
        let activeTab = 'draw';
        let hasDrawnInk = false;
        let uploadedPngBytes = null;
        // Center position in visual fractional coordinates (0..1 from left, 0..1 from bottom)
        let normCenterX = 0.72;
        let normCenterY = 0.16;

        // Signature drawing pad
        if (padCanvas) {
            const pctx = padCanvas.getContext('2d');
            let drawing = false;
            const getPt = (e) => {
                const rect = padCanvas.getBoundingClientRect();
                const sx = padCanvas.width / rect.width;
                const sy = padCanvas.height / rect.height;
                const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                const clientY = e.touches ? e.touches[0].clientY : e.clientY;
                return { x: (clientX - rect.left) * sx, y: (clientY - rect.top) * sy };
            };
            const startDraw = (e) => {
                e.preventDefault();
                drawing = true;
                hasDrawnInk = true;
                const pt = getPt(e);
                pctx.beginPath();
                pctx.moveTo(pt.x, pt.y);
                pctx.strokeStyle = inkColorSel?.value || '#0f172a';
                pctx.lineWidth = 3.2;
                pctx.lineCap = 'round';
                pctx.lineJoin = 'round';
            };
            const moveDraw = (e) => {
                if (!drawing) return;
                e.preventDefault();
                const pt = getPt(e);
                pctx.lineTo(pt.x, pt.y);
                pctx.stroke();
            };
            const endDraw = () => {
                if (drawing) {
                    drawing = false;
                    refreshMarkerPreview();
                }
            };
            padCanvas.addEventListener('pointerdown', startDraw);
            padCanvas.addEventListener('pointermove', moveDraw);
            global.addEventListener('pointerup', endDraw);
        }

        if (padClear && padCanvas) {
            padClear.addEventListener('click', () => {
                padCanvas.getContext('2d').clearRect(0, 0, padCanvas.width, padCanvas.height);
                hasDrawnInk = false;
                refreshMarkerPreview();
            });
        }

        modeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                activeTab = btn.getAttribute('data-sign-tab') || 'draw';
                modeBtns.forEach(b => {
                    const active = b === btn;
                    b.className = active
                        ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white'
                        : 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200';
                });
                tabDraw?.classList.toggle('hidden', activeTab !== 'draw');
                tabType?.classList.toggle('hidden', activeTab !== 'type');
                tabUpload?.classList.toggle('hidden', activeTab !== 'upload');
                refreshMarkerPreview();
            });
        });

        if (typeInput) typeInput.addEventListener('input', () => refreshMarkerPreview());
        if (inkColorSel) inkColorSel.addEventListener('change', () => refreshMarkerPreview());
        if (sizeSlider) sizeSlider.addEventListener('input', () => positionMarkerBox());

        if (uploadInput) {
            uploadInput.addEventListener('change', async (e) => {
                const imgFile = e.target.files && e.target.files[0];
                if (!imgFile) return;
                const dataUrl = await new Promise(res => {
                    const fr = new FileReader();
                    fr.onload = () => res(fr.result);
                    fr.readAsDataURL(imgFile);
                });
                const imgEl = await new Promise((resolve, reject) => {
                    const i = new Image();
                    i.onload = () => resolve(i);
                    i.onerror = reject;
                    i.src = dataUrl;
                });
                const c2 = document.createElement('canvas');
                c2.width = imgEl.naturalWidth || 400;
                c2.height = imgEl.naturalHeight || 160;
                c2.getContext('2d').drawImage(imgEl, 0, 0);
                const pngBlob = await new Promise(res => c2.toBlob(res, 'image/png'));
                uploadedPngBytes = new Uint8Array(await pngBlob.arrayBuffer());
                refreshMarkerPreview();
            });
        }

        async function buildSignaturePng() {
            const c = core();
            if (activeTab === 'draw') {
                if (!padCanvas || !hasDrawnInk) throw new Error('Draw your visual signature in the pad first.');
                // Crop tight bounding box around ink so placement is crisp
                const ctx = padCanvas.getContext('2d');
                const { width, height } = padCanvas;
                const data = ctx.getImageData(0, 0, width, height).data;
                let minX = width, minY = height, maxX = -1, maxY = -1;
                for (let y = 0; y < height; y++) {
                    for (let x = 0; x < width; x++) {
                        if (data[(y * width + x) * 4 + 3] > 12) {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }
                if (maxX < minX) throw new Error('Signature pad is empty.');
                const pad = 10;
                const sx = Math.max(0, minX - pad);
                const sy = Math.max(0, minY - pad);
                const sw = Math.min(width - sx, maxX - minX + pad * 2);
                const sh = Math.min(height - sy, maxY - minY + pad * 2);
                const crop = document.createElement('canvas');
                crop.width = sw;
                crop.height = sh;
                crop.getContext('2d').drawImage(padCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
                const blob = await new Promise(res => crop.toBlob(res, 'image/png'));
                return { bytes: new Uint8Array(await blob.arrayBuffer()), ratio: sh / Math.max(1, sw) };
            }

            if (activeTab === 'type') {
                const txt = (typeInput?.value || '').trim();
                if (!txt) throw new Error('Type your signature name first.');
                const rendered = await c.renderTextStampPngBytes(txt, {
                    fontSize: 44,
                    colorHex: inkColorSel?.value || '#0f172a',
                    bold: false,
                    fontFamily: 'Georgia, "Times New Roman", cursive, serif',
                    renderScale: 3
                });
                return { bytes: rendered.pngBytes, ratio: rendered.height / Math.max(1, rendered.width) };
            }

            if (!uploadedPngBytes) throw new Error('Upload a signature image first.');
            return { bytes: uploadedPngBytes, ratio: 0.4 };
        }

        function positionMarkerBox() {
            if (!markerBox || !pageCanvas) return;
            const wPct = Math.max(10, Math.min(50, parseInt(sizeSlider?.value || '24', 10) || 24));
            markerBox.style.width = `${wPct}%`;
            markerBox.style.left = `${(normCenterX * 100).toFixed(2)}%`;
            markerBox.style.bottom = `${(normCenterY * 100).toFixed(2)}%`;
            markerBox.style.transform = 'translate(-50%, 50%)';
        }

        async function refreshMarkerPreview() {
            if (!markerImg || !markerBox) return;
            try {
                const sig = await buildSignaturePng();
                const blob = new Blob([sig.bytes], { type: 'image/png' });
                const url = urlTracker.create(blob);
                markerImg.src = url;
                markerBox.classList.remove('hidden');
                positionMarkerBox();
            } catch (_) {
                if (markerImg && !markerImg.src) markerBox.classList.add('hidden');
            }
        }

        if (stageWrap && pageCanvas) {
            stageWrap.addEventListener('pointerdown', (e) => {
                if (!pageCanvas || pageCanvas.classList.contains('hidden')) return;
                const rect = pageCanvas.getBoundingClientRect();
                if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
                normCenterX = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width));
                normCenterY = Math.max(0.06, Math.min(0.94, 1 - (e.clientY - rect.top) / rect.height));
                positionMarkerBox();
            });
        }

        async function renderStagePage(pageNum) {
            if (!pdfJsDoc || !pageCanvas) return;
            const page = await pdfJsDoc.getPage(pageNum);
            const vp = page.getViewport({ scale: 1.05 });
            pageCanvas.width = Math.max(1, Math.round(vp.width));
            pageCanvas.height = Math.max(1, Math.round(vp.height));
            await page.render({ canvasContext: pageCanvas.getContext('2d'), viewport: vp }).promise;
            pageCanvas.classList.remove('hidden');
            if (pageLabel) pageLabel.textContent = `Page ${pageNum} of ${totalPages}`;
            positionMarkerBox();
        }

        if (prevPageBtn) {
            prevPageBtn.addEventListener('click', () => {
                if (currentPageNum > 1) {
                    currentPageNum--;
                    renderStagePage(currentPageNum);
                }
            });
        }
        if (nextPageBtn) {
            nextPageBtn.addEventListener('click', () => {
                if (currentPageNum < totalPages) {
                    currentPageNum++;
                    renderStagePage(currentPageNum);
                }
            });
        }

        async function loadFile(file) {
            hideBanner(errBox);
            resultBox?.classList.add('hidden');
            try {
                const c = core();
                const { pdfDoc, bytes } = await c.loadPdfDocument(file);
                if (pdfJsDoc) { try { await pdfJsDoc.destroy(); } catch (_) {} }
                pdfJsDoc = (await c.openPdfJsDocument(bytes)).pdf;
                currentFile = file;
                currentBytes = bytes;
                totalPages = pdfDoc.getPageCount();
                currentPageNum = 1;
                if (metaLabel) metaLabel.textContent = `${file.name} • ${totalPages} pages • ${c.formatBytes(bytes.length)}`;
                workspace.classList.remove('hidden');
                await renderStagePage(1);
                refreshMarkerPreview();
            } catch (err) {
                workspace.classList.add('hidden');
                showErrorBanner(errBox, err.message || 'Unable to load PDF.');
            }
        }

        bindFileDrop({ input, dropzone, allowedExts: ['.pdf'], onFile: loadFile });

        if (applyBtn) {
            applyBtn.addEventListener('click', async () => {
                hideBanner(errBox);
                if (!currentBytes || !currentFile) return showErrorBanner(errBox, 'Upload a PDF document first.');
                applyBtn.disabled = true;
                try {
                    const c = core();
                    const sig = await buildSignaturePng();
                    const { PDFLib, pdfDoc } = await c.loadPdfDocument(currentBytes);
                    const embeddedSig = await pdfDoc.embedPng(sig.bytes);
                    const natDims = embeddedSig.scale(1);
                    const aspect = natDims.height / Math.max(1, natDims.width);
                    const widthPct = Math.max(0.08, Math.min(0.6, (parseInt(sizeSlider?.value || '24', 10) || 24) / 100));
                    const scope = scopeSel?.value || 'current';
                    const pages = pdfDoc.getPages();
                    const indices = scope === 'all'
                        ? pages.map((_, idx) => idx)
                        : [currentPageNum - 1];

                    for (const idx of indices) {
                        const page = pages[idx];
                        const box = c.getVisualBox(page);
                        const drawW = box.visWidth * widthPct;
                        const drawH = drawW * aspect;
                        const cx = box.visWidth * normCenterX;
                        const cy = box.visHeight * normCenterY;
                        const origin = c.computeCenteredRotatedOrigin(cx, cy, drawW, drawH, 0);
                        const t = c.visualToPdfTransform(box, origin.vx, origin.vy, 0);

                        page.drawImage(embeddedSig, {
                            x: t.x,
                            y: t.y,
                            width: drawW,
                            height: drawH,
                            rotate: PDFLib.degrees(t.angle)
                        });
                    }

                    const outBytes = new Uint8Array(await pdfDoc.save());
                    const blob = new Blob([outBytes], { type: 'application/pdf' });
                    const url = urlTracker.create(blob);
                    const outName = `signed_${c.sanitizeFilename(currentFile.name)}`;

                    if (dlLink) {
                        dlLink.href = url;
                        dlLink.download = outName;
                        dlLink.onclick = () => {
                            if (typeof global.showSuccessModal === 'function') setTimeout(global.showSuccessModal, 900);
                        };
                    }
                    if (prevOutBtn) {
                        prevOutBtn.onclick = () => typeof global.showPreview === 'function' ? global.showPreview(url, outName) : window.open(url, '_blank');
                    }
                    resultBox?.classList.remove('hidden');
                } catch (err) {
                    showErrorBanner(errBox, err.message || 'Could not apply visual signature.');
                } finally {
                    applyBtn.disabled = false;
                }
            });
        }

        mountRelatedTools('sign-pdf');
    }

    global.ArticlarityPdfTools = {
        mountRelatedTools,
        initPdfHub,
        initPageNumbers,
        initWatermark,
        initRotatePdf,
        initRemoveMetadata,
        initPdfToImages,
        initPdfToText,
        initCompressPdf,
        initProtectPdf,
        initUnlockPdf,
        initSignPdf
    };
})(typeof window !== 'undefined' ? window : globalThis);
