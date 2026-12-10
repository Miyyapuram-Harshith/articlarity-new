/**
 * Articlarity Interactive PDF-to-Word (.docx) UI Controller
 * Manages multi-file PDF queue, live canvas PDF preview, Web Worker orchestration
 * with graceful fallback, progress + cancel, batch ZIP download, live DOCX preview,
 * conversion audit report, AdSense safe init, and automatic memory cleanup.
 */
(function (global) {
    'use strict';

    function core() {
        return global.ArticlarityPdfCore;
    }

    function escapeHtml(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function baseNameWithoutPdf(filename) {
        return String(filename || 'document').replace(/\.pdf$/i, '') || 'document';
    }

    function formatBytes(n) {
        const coreApi = core();
        if (coreApi && typeof coreApi.formatBytes === 'function') return coreApi.formatBytes(n);
        if (!n) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(n) / Math.log(k));
        return `${(n / Math.pow(k, i)).toFixed(i ? 1 : 0)} ${sizes[i]}`;
    }

    function sanitizeDownloadName(name) {
        const coreApi = core();
        const cleaned = coreApi && typeof coreApi.sanitizeFilename === 'function'
            ? coreApi.sanitizeFilename(name)
            : String(name || 'document').replace(/[^a-zA-Z0-9._-]+/g, '_');
        return `${baseNameWithoutPdf(cleaned)}.docx`;
    }

    function initSubpageAds(rootEl) {
        const host = (global.location && global.location.hostname) || '';
        const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]' ||
            (global.location && global.location.protocol === 'file:');

        const containers = (rootEl || document).querySelectorAll('.p2w-ad-slot');
        containers.forEach((container) => {
            const ins = container.querySelector('ins.adsbygoogle');
            if (!ins) return;
            const frame = container.querySelector('.p2w-ad-box') || container;
            if (isLocal) {
                frame.classList.add('border', 'border-dashed', 'border-slate-300', 'dark:border-slate-600');
                return;
            }
            if (ins.dataset.adPushed === 'true') return;
            ins.dataset.adPushed = 'true';
            try {
                (global.adsbygoogle = global.adsbygoogle || []).push({});
            } catch (_) {}
        });
    }

    function initPdfToWord() {
        const dropzone = document.getElementById('p2w-dropzone');
        const fileInput = document.getElementById('p2w-input');
        if (!dropzone || !fileInput) return;

        // Idempotent SPA mount guard
        if (fileInput.dataset.bound === 'true') return;
        fileInput.dataset.bound = 'true';

        const queueWrap = document.getElementById('p2w-queue-wrap');
        const queueList = document.getElementById('p2w-queue-list');
        const queueSummary = document.getElementById('p2w-queue-summary');
        const btnAddMore = document.getElementById('btn-p2w-add-more');
        const btnConvert = document.getElementById('btn-p2w-convert');
        const btnCancel = document.getElementById('btn-p2w-cancel');
        const btnDlAllZip = document.getElementById('btn-p2w-dl-zip');
        const btnClearAll = document.getElementById('btn-p2w-clear-all');

        const progressWrap = document.getElementById('p2w-progress-wrap');
        const progressBar = document.getElementById('p2w-progress-bar');
        const progressText = document.getElementById('p2w-progress-text');
        const progressPct = document.getElementById('p2w-progress-pct');
        const errorBanner = document.getElementById('p2w-error');
        const cleanupBadge = document.getElementById('p2w-cleanup-badge');

        // Options
        const modeInputs = Array.from(document.querySelectorAll('input[name="p2w-mode"]'));
        const optLang = document.getElementById('p2w-ocr-lang');
        const optRange = document.getElementById('p2w-page-range');
        const optImages = document.getElementById('p2w-opt-images');
        const optTables = document.getElementById('p2w-opt-tables');
        const optWatermarks = document.getElementById('p2w-opt-watermarks');
        const optHighlight = document.getElementById('p2w-opt-highlight');
        const optAutoClean = document.getElementById('p2w-opt-autoclean');

        // Preview pane (Original PDF vs Converted DOCX)
        const previewPanel = document.getElementById('p2w-preview-panel');
        const tabOriginal = document.getElementById('p2w-tab-original');
        const tabDocx = document.getElementById('p2w-tab-docx');
        const paneOriginal = document.getElementById('p2w-pane-original');
        const paneDocx = document.getElementById('p2w-pane-docx');
        const origCanvas = document.getElementById('p2w-orig-canvas');
        const origMeta = document.getElementById('p2w-orig-meta');
        const origPrevBtn = document.getElementById('p2w-orig-prev');
        const origNextBtn = document.getElementById('p2w-orig-next');
        const origPageLbl = document.getElementById('p2w-orig-page-lbl');
        const docxPreviewBody = document.getElementById('p2w-docx-preview-body');
        const reportBox = document.getElementById('p2w-report-box');
        const warningsBox = document.getElementById('p2w-warnings-box');

        const tracker = core()?.createObjectUrlTracker?.() || {
            urls: new Set(),
            create(blob) {
                const u = URL.createObjectURL(blob);
                this.urls.add(u);
                return u;
            },
            revokeAll() {
                this.urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (_) {} });
                this.urls.clear();
            }
        };

        let items = []; // Queue entries
        let activeItemId = null;
        let activeWorker = null;
        let isRunning = false;
        let cancelRequested = false;
        let previewPdfDoc = null;
        let previewLoadingTask = null;
        let previewPageNum = 1;
        let activePreviewFileId = null;
        let zipBundleUrl = null;

        function setError(msg) {
            if (!errorBanner) return;
            if (!msg) {
                errorBanner.textContent = '';
                errorBanner.classList.add('hidden');
            } else {
                errorBanner.textContent = msg;
                errorBanner.classList.remove('hidden');
            }
        }

        function updateMemoryStatus(note) {
            if (!cleanupBadge) return;
            const heldBytes = items.reduce((s, it) => s + (it.rawCleared ? 0 : (it.size || 0)), 0);
            cleanupBadge.textContent = note || (
                heldBytes === 0 && items.length === 0
                    ? '0 B source buffer held in memory'
                    : heldBytes === 0
                        ? 'Source PDFs purged from memory • outputs ready'
                        : `${formatBytes(heldBytes)} source PDF held locally`
            );
        }

        function releaseOrigPreviewDoc() {
            if (previewPdfDoc) {
                try { previewPdfDoc.destroy(); } catch (_) {}
                previewPdfDoc = null;
            }
            if (previewLoadingTask) {
                try { previewLoadingTask.destroy(); } catch (_) {}
                previewLoadingTask = null;
            }
            activePreviewFileId = null;
            if (origCanvas) {
                origCanvas.width = 0;
                origCanvas.height = 0;
            }
        }

        function switchPreviewTab(which) {
            const isDocx = which === 'docx';
            if (tabOriginal) {
                tabOriginal.setAttribute('aria-selected', String(!isDocx));
                tabOriginal.className = !isDocx
                    ? 'px-3.5 py-2 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-sm'
                    : 'px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200';
            }
            if (tabDocx) {
                tabDocx.setAttribute('aria-selected', String(isDocx));
                tabDocx.className = isDocx
                    ? 'px-3.5 py-2 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-sm'
                    : 'px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200';
            }
            paneOriginal?.classList.toggle('hidden', isDocx);
            paneDocx?.classList.toggle('hidden', !isDocx);
        }

        async function renderOriginalPreview(item) {
            if (!item || !item.file || !origCanvas) return;
            try {
                previewPanel?.classList.remove('hidden');
                if (activePreviewFileId !== item.id || !previewPdfDoc) {
                    releaseOrigPreviewDoc();
                    if (origMeta) origMeta.textContent = `Loading "${item.name}" preview…`;
                    const coreApi = core();
                    let opened;
                    if (coreApi && typeof coreApi.openPdfJsDocument === 'function') {
                        opened = await coreApi.openPdfJsDocument(item.file);
                    } else {
                        const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
                        pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
                        const ab = await item.file.arrayBuffer();
                        const task = pdfjs.getDocument({ data: new Uint8Array(ab), isEvalSupported: false });
                        opened = { pdf: await task.promise, loadingTask: task };
                    }
                    previewPdfDoc = opened.pdf;
                    previewLoadingTask = opened.loadingTask;
                    activePreviewFileId = item.id;
                    item.pageCount = previewPdfDoc.numPages || 0;
                    previewPageNum = 1;
                    renderQueue();
                }

                const total = previewPdfDoc.numPages || 1;
                previewPageNum = Math.max(1, Math.min(previewPageNum, total));
                const page = await previewPdfDoc.getPage(previewPageNum);
                try {
                    const baseVp = page.getViewport({ scale: 1 });
                    const maxW = Math.max(260, Math.min(540, (origCanvas.parentElement?.clientWidth || 360) - 24));
                    const scale = Math.min(2, maxW / Math.max(1, baseVp.width));
                    const vp = page.getViewport({ scale });
                    origCanvas.width = Math.round(vp.width);
                    origCanvas.height = Math.round(vp.height);
                    const ctx = origCanvas.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, origCanvas.width, origCanvas.height);
                    await page.render({ canvasContext: ctx, viewport: vp }).promise;
                } finally {
                    try { page.cleanup(); } catch (_) {}
                }

                if (origMeta) origMeta.textContent = `${item.name} • ${formatBytes(item.size)}`;
                if (origPageLbl) origPageLbl.textContent = `Page ${previewPageNum} / ${total}`;
                if (origPrevBtn) origPrevBtn.disabled = previewPageNum <= 1;
                if (origNextBtn) origNextBtn.disabled = previewPageNum >= total;
            } catch (err) {
                if (origMeta) origMeta.textContent = err && err.message ? err.message : 'Unable to preview PDF page.';
            }
        }

        function renderReportAndDocxPreview(item) {
            if (!item) return;
            previewPanel?.classList.remove('hidden');

            if (docxPreviewBody) {
                docxPreviewBody.innerHTML = item.previewHtml || '<p class="text-xs text-slate-500">Convert this PDF to inspect the structured Word preview.</p>';
            }

            if (reportBox && item.report) {
                const r = item.report;
                const metrics = [
                    ['Pages', `${r.pages} / ${r.totalPages}`],
                    ['Words', String(r.words)],
                    ['Paragraphs', String(r.paragraphs)],
                    ['Headings', String(r.headings)],
                    ['Lists', String(r.lists)],
                    ['Tables', String(r.tables)],
                    ['Images', String(r.images)],
                    ['Links', String(r.links)],
                    ['OCR Pages', String(r.ocrPages)],
                    ['Body Size', `${r.bodyFontSize} pt`],
                    ['Time', `${r.ms} ms`]
                ];
                reportBox.innerHTML = metrics.map(([k, v]) => `
                    <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-center">
                        <div class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(k)}</div>
                        <div class="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">${escapeHtml(v)}</div>
                    </div>
                `).join('');
            } else if (reportBox) {
                reportBox.innerHTML = '';
            }

            if (warningsBox) {
                if (item.report && item.report.warnings && item.report.warnings.length) {
                    warningsBox.innerHTML = item.report.warnings.map(w => `
                        <div class="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-200">
                            <span aria-hidden="true">⚠️</span>
                            <span>${escapeHtml(w)}</span>
                        </div>
                    `).join('');
                    warningsBox.classList.remove('hidden');
                } else {
                    warningsBox.innerHTML = '';
                    warningsBox.classList.add('hidden');
                }
            }
        }

        function renderQueue() {
            if (!queueWrap || !queueList) return;
            queueWrap.classList.toggle('hidden', items.length === 0);

            const doneCount = items.filter(i => i.status === 'done').length;
            const totalBytes = items.reduce((s, i) => s + (i.size || 0), 0);
            if (queueSummary) {
                queueSummary.textContent = `${items.length} file${items.length === 1 ? '' : 's'} (${formatBytes(totalBytes)}) • ${doneCount} converted`;
            }

            if (btnConvert) {
                btnConvert.disabled = isRunning || items.length === 0;
            }
            if (btnDlAllZip) {
                btnDlAllZip.classList.toggle('hidden', doneCount < 2);
            }

            queueList.innerHTML = items.map((it) => {
                const isActive = it.id === activeItemId;
                const badgeCls = it.status === 'done'
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                    : it.status === 'error'
                        ? 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300'
                        : it.status === 'running'
                            ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 animate-pulse'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300';

                const statusText = it.status === 'done' && it.report
                    ? `Converted • ${it.report.words} words • ${formatBytes(it.docxSize)}`
                    : it.status === 'error'
                        ? (it.errorMsg || 'Failed')
                        : it.status === 'running'
                            ? `${it.progressPct || 0}% converting…`
                            : 'Ready in browser';

                const pagesTag = it.pageCount ? `<span class="text-[11px] text-slate-400">(${it.pageCount}p)</span>` : '';

                return `
                <div class="p-3.5 rounded-xl bg-white dark:bg-slate-800 border ${isActive ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-slate-700'} transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="font-bold text-sm text-slate-900 dark:text-white truncate">${escapeHtml(it.name)}</span>
                            <span class="text-xs text-slate-500">${formatBytes(it.size)}</span>
                            ${pagesTag}
                            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeCls}">${escapeHtml(statusText)}</span>
                        </div>
                        ${it.status === 'running' ? `
                        <div class="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mt-2">
                            <div class="h-full bg-blue-600 transition-all duration-200" style="width:${it.progressPct || 5}%"></div>
                        </div>` : ''}
                    </div>
                    <div class="flex flex-wrap items-center gap-2 shrink-0">
                        ${!it.rawCleared && it.file ? `<button type="button" data-p2w-preview="${escapeHtml(it.id)}" class="min-h-[38px] px-3 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-xs font-bold text-slate-700 dark:text-slate-100">👁️ Preview</button>` : ''}
                        ${it.status === 'done' ? `
                            <button type="button" data-p2w-inspect="${escapeHtml(it.id)}" class="min-h-[38px] px-3 rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-200 text-xs font-bold">Inspect Word</button>
                            <a href="${escapeHtml(it.docxUrl)}" download="${escapeHtml(it.downloadName)}" data-p2w-dl="${escapeHtml(it.id)}" class="min-h-[38px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-sm">⬇ .DOCX</a>
                        ` : ''}
                        <button type="button" data-p2w-remove="${escapeHtml(it.id)}" ${isRunning && it.status === 'running' ? 'disabled' : ''} class="min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-600 text-xs font-bold text-slate-500 hover:text-rose-600">✕</button>
                    </div>
                </div>`;
            }).join('');

            queueList.querySelectorAll('[data-p2w-dl]').forEach(link => {
                link.addEventListener('click', () => {
                    const id = link.getAttribute('data-p2w-dl');
                    const it = items.find(x => x.id === id);
                    if (it) setTimeout(() => scheduleDownloadCleanup(it), 800);
                });
            });

            queueList.querySelectorAll('[data-p2w-preview]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-p2w-preview');
                    const it = items.find(x => x.id === id);
                    if (!it) return;
                    activeItemId = id;
                    renderQueue();
                    switchPreviewTab('original');
                    renderOriginalPreview(it);
                });
            });

            queueList.querySelectorAll('[data-p2w-inspect]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-p2w-inspect');
                    const it = items.find(x => x.id === id);
                    if (!it) return;
                    activeItemId = id;
                    renderQueue();
                    renderReportAndDocxPreview(it);
                    switchPreviewTab('docx');
                });
            });

            queueList.querySelectorAll('[data-p2w-remove]').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (isRunning) return;
                    const id = btn.getAttribute('data-p2w-remove');
                    items = items.filter(x => x.id !== id);
                    if (activePreviewFileId === id) releaseOrigPreviewDoc();
                    if (activeItemId === id) {
                        activeItemId = items[0]?.id || null;
                    }
                    if (!items.length) previewPanel?.classList.add('hidden');
                    renderQueue();
                    updateMemoryStatus();
                });
            });
        }

        async function runWorkerConversion(bytes, opts, item) {
            if (typeof Worker !== 'function') {
                return global.ArticlarityPdf2Docx.convertPdfToDocx(bytes, opts, {
                    isCancelled: () => cancelRequested,
                    onProgress: (info) => updateItemProgress(item, info)
                });
            }

            return new Promise((resolve, reject) => {
                let worker;
                try {
                    worker = new Worker('/assets/pdf2docx-worker.js', { type: 'module' });
                } catch (_) {
                    // Graceful fallback (e.g. file:// origin restricting module workers)
                    global.ArticlarityPdf2Docx.convertPdfToDocx(bytes, opts, {
                        isCancelled: () => cancelRequested,
                        onProgress: (info) => updateItemProgress(item, info)
                    }).then(resolve, reject);
                    return;
                }

                activeWorker = worker;
                const jobId = item.id;

                worker.onmessage = (ev) => {
                    const msg = ev.data || {};
                    if (msg.jobId && msg.jobId !== jobId) return;
                    if (msg.type === 'progress') {
                        updateItemProgress(item, msg);
                    } else if (msg.type === 'done') {
                        activeWorker = null;
                        try { worker.terminate(); } catch (_) {}
                        resolve({
                            docxBytes: new Uint8Array(msg.docxBuffer),
                            report: msg.report,
                            previewHtml: msg.previewHtml
                        });
                    } else if (msg.type === 'error') {
                        activeWorker = null;
                        try { worker.terminate(); } catch (_) {}
                        reject(new Error(msg.error || 'Worker conversion error.'));
                    }
                };

                worker.onerror = (err) => {
                    activeWorker = null;
                    try { worker.terminate(); } catch (_) {}
                    // Retry cleanly on main thread if CDN/worker bootstrap hit strict worker restriction
                    global.ArticlarityPdf2Docx.convertPdfToDocx(bytes, opts, {
                        isCancelled: () => cancelRequested,
                        onProgress: (info) => updateItemProgress(item, info)
                    }).then(resolve, () => reject(new Error(err?.message || 'Worker execution failed.')));
                };

                const transferable = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
                worker.postMessage({ type: 'convert', jobId, bytes: transferable, opts }, [transferable]);
            });
        }

        function updateItemProgress(item, info) {
            const pct = Math.max(0, Math.min(100, Math.round(info.pct || 0)));
            item.progressPct = pct;
            if (progressBar) progressBar.style.width = `${pct}%`;
            if (progressPct) progressPct.textContent = `${pct}%`;
            if (progressText && info.stage) progressText.textContent = `${item.name}: ${info.stage}`;
            renderQueue();
        }

        async function readOptions() {
            const selectedMode = modeInputs.find(r => r.checked)?.value || 'auto';
            return {
                ocrMode: selectedMode,
                ocrLang: optLang ? optLang.value : 'eng',
                pageRange: optRange ? (optRange.value.trim() || 'all') : 'all',
                includeImages: optImages ? optImages.checked : true,
                detectTables: optTables ? optTables.checked : true,
                dropWatermarks: optWatermarks ? optWatermarks.checked : true,
                highlightOcrLowConf: optHighlight ? optHighlight.checked : true
            };
        }

        async function addFiles(fileList) {
            setError('');
            const incoming = Array.from(fileList || []).filter(f => f && (/\.pdf$/i.test(f.name) || f.type === 'application/pdf'));
            if (!incoming.length) {
                setError('Please drop valid .pdf files.');
                return;
            }
            for (const f of incoming) {
                items.push({
                    id: `p2w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                    file: f,
                    name: f.name,
                    size: f.size,
                    pageCount: null,
                    status: 'queued',
                    progressPct: 0,
                    rawCleared: false,
                    downloadName: sanitizeDownloadName(f.name)
                });
            }
            if (!activeItemId && items.length) activeItemId = items[0].id;
            renderQueue();
            updateMemoryStatus();

            // Auto-load first newly added file preview if nothing is open
            const firstItem = items.find(x => x.id === activeItemId) || items[0];
            if (firstItem && !firstItem.rawCleared && activePreviewFileId !== firstItem.id) {
                switchPreviewTab('original');
                renderOriginalPreview(firstItem);
            }
        }

        function scheduleDownloadCleanup(item) {
            if (!optAutoClean || !optAutoClean.checked || !item) return;
            item.file = null;
            item.rawCleared = true;
            if (activePreviewFileId === item.id) releaseOrigPreviewDoc();
            updateMemoryStatus('Converted • source PDF automatically released');
            renderQueue();
        }
        function purgeMemory({ clearDoneOutputs = false } = {}) {
            releaseOrigPreviewDoc();
            if (clearDoneOutputs) {
                tracker.revokeAll();
                zipBundleUrl = null;
                items = [];
                activeItemId = null;
                previewPanel?.classList.add('hidden');
                if (docxPreviewBody) docxPreviewBody.innerHTML = '';
                if (reportBox) reportBox.innerHTML = '';
                if (warningsBox) { warningsBox.innerHTML = ''; warningsBox.classList.add('hidden'); }
            } else {
                // Keep converted .docx ObjectURLs so user can download, drop source PDF File references
                for (const it of items) {
                    if (it.status === 'done') {
                        it.file = null;
                        it.rawCleared = true;
                    }
                }
            }
            renderQueue();
            updateMemoryStatus();
        }

        async function runBatchConversion() {
            if (isRunning || !items.length) return;
            setError('');
            isRunning = true;
            cancelRequested = false;
            zipBundleUrl = null;

            btnConvert?.classList.add('hidden');
            btnCancel?.classList.remove('hidden');
            progressWrap?.classList.remove('hidden');

            const opts = await readOptions();

            try {
                for (const item of items) {
                    if (cancelRequested) break;
                    if (item.status === 'done' && item.docxBytes && !item.needsReconvert) continue;
                    if (!item.file) {
                        item.status = 'error';
                        item.errorMsg = 'Source file cleared from memory; add file again to reconvert.';
                        continue;
                    }

                    item.status = 'running';
                    item.progressPct = 4;
                    activeItemId = item.id;
                    renderQueue();

                    const rawBytes = new Uint8Array(await item.file.arrayBuffer());
                    const result = await runWorkerConversion(rawBytes, { ...opts, title: baseNameWithoutPdf(item.name) }, item);

                    const blob = new Blob([result.docxBytes], {
                        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                    });
                    item.docxBytes = result.docxBytes;
                    item.docxSize = result.docxBytes.length;
                    item.docxUrl = tracker.create(blob);
                    item.report = result.report;
                    item.previewHtml = result.previewHtml;
                    item.pageCount = result.report.totalPages;
                    item.status = 'done';
                    item.progressPct = 100;

                    if (optAutoClean && optAutoClean.checked) {
                        updateMemoryStatus('Converted • temporary worker & canvas buffers released');
                    }

                    renderReportAndDocxPreview(item);
                    switchPreviewTab('docx');
                    renderQueue();
                    updateMemoryStatus();
                }

                // Auto-trigger single download neatly if only 1 file converted
                const completed = items.filter(i => i.status === 'done');
                if (!cancelRequested && completed.length === 1 && completed[0].docxUrl) {
                    const a = document.createElement('a');
                    a.href = completed[0].docxUrl;
                    a.download = completed[0].downloadName;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    scheduleDownloadCleanup(completed[0]);
                }
            } catch (err) {
                if (!cancelRequested) {
                    setError(err && err.message ? err.message : 'PDF conversion failed.');
                    const cur = items.find(i => i.status === 'running');
                    if (cur) {
                        cur.status = 'error';
                        cur.errorMsg = err && err.message ? err.message : 'Failed';
                    }
                }
            } finally {
                isRunning = false;
                activeWorker = null;
                btnCancel?.classList.add('hidden');
                btnConvert?.classList.remove('hidden');
                if (cancelRequested) {
                    items.forEach(it => { if (it.status === 'running') { it.status = 'queued'; it.progressPct = 0; } });
                    if (progressText) progressText.textContent = 'Conversion cancelled cleanly.';
                }
                renderQueue();
                updateMemoryStatus();
            }
        }

        // Bind events
        fileInput.addEventListener('change', (e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            fileInput.value = '';
        });

        btnAddMore?.addEventListener('click', () => fileInput.click());

        ['dragenter', 'dragover'].forEach(evt => {
            dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.add('border-blue-600', 'bg-blue-50/70', 'dark:bg-blue-900/30', 'scale-[1.01]');
            });
        });
        ['dragleave', 'drop'].forEach(evt => {
            dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove('border-blue-600', 'bg-blue-50/70', 'dark:bg-blue-900/30', 'scale-[1.01]');
                if (evt === 'drop' && e.dataTransfer?.files?.length) {
                    addFiles(e.dataTransfer.files);
                }
            });
        });

        btnConvert?.addEventListener('click', runBatchConversion);

        btnCancel?.addEventListener('click', () => {
            cancelRequested = true;
            if (activeWorker) {
                try { activeWorker.postMessage({ type: 'cancel' }); } catch (_) {}
                try { activeWorker.terminate(); } catch (_) {}
                activeWorker = null;
            }
        });

        btnDlAllZip?.addEventListener('click', async () => {
            const done = items.filter(i => i.status === 'done' && i.docxBytes);
            if (!done.length) return;
            try {
                if (!zipBundleUrl) {
                    const entries = [];
                    const used = new Set();
                    for (const it of done) {
                        let nm = it.downloadName;
                        let n = 1;
                        while (used.has(nm)) {
                            nm = `${baseNameWithoutPdf(it.downloadName)}_${++n}.docx`;
                        }
                        used.add(nm);
                        entries.push({ name: nm, data: it.docxBytes });
                    }
                    const zipBytes = await global.ArticlarityPdf2Docx.buildZipBytes(entries);
                    const blob = new Blob([zipBytes], { type: 'application/zip' });
                    zipBundleUrl = tracker.create(blob);
                }
                const a = document.createElement('a');
                a.href = zipBundleUrl;
                a.download = `articlarity_word_docs_${done.length}.zip`;
                document.body.appendChild(a);
                a.click();
                a.remove();
            } catch (err) {
                setError(err && err.message ? err.message : 'Failed to package ZIP archive.');
            }
        });

        btnClearAll?.addEventListener('click', () => {
            if (isRunning) return;
            purgeMemory({ clearDoneOutputs: true });
            progressWrap?.classList.add('hidden');
            setError('');
        });

        tabOriginal?.addEventListener('click', () => switchPreviewTab('original'));
        tabDocx?.addEventListener('click', () => switchPreviewTab('docx'));

        origPrevBtn?.addEventListener('click', () => {
            const it = items.find(x => x.id === activeItemId);
            if (it && previewPageNum > 1) {
                previewPageNum -= 1;
                renderOriginalPreview(it);
            }
        });
        origNextBtn?.addEventListener('click', () => {
            const it = items.find(x => x.id === activeItemId);
            if (it && previewPdfDoc && previewPageNum < previewPdfDoc.numPages) {
                previewPageNum += 1;
                renderOriginalPreview(it);
            }
        });

        // Re-converting when options change resets 'done' flag if raw file still present
        [optLang, optRange, optImages, optTables, optWatermarks, optHighlight, ...modeInputs].forEach(ctrl => {
            if (!ctrl) return;
            ctrl.addEventListener('change', () => {
                items.forEach(it => {
                    if (it.status === 'done' && it.file) it.needsReconvert = true;
                });
            });
        });

        // Pick up any file pre-dropped on Home / Converter Hub / PDF Hub
        const dropped = global.ArticlarityRegistry?.consumeDroppedFile?.(['.pdf']);
        if (dropped) addFiles([dropped]);

        // Related tools + AdSense subpage slots init
        global.ArticlarityPdfTools?.mountRelatedTools?.('pdf-to-word');
        initSubpageAds(document);
        updateMemoryStatus();
    }

    global.ArticlarityPdf2DocxUI = { init: initPdfToWord };
})(typeof window !== 'undefined' ? window : globalThis);
