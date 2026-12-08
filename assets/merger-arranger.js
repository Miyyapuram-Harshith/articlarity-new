/**
 * Articlarity Universal Merger & PDF/PPTX Arranger Studio Controller
 * 100% Client-Side JS (zero server uploads)
 */
(function (global) {
    'use strict';

    const TEXT_EXT_RE = /\.(txt|md|csv|log|json)$/i;
    const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|svg)$/i;
    const PPT_EXT_RE = /\.(pptx?|ppsx?)$/i;
    const PDF_EXT_RE = /\.pdf$/i;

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

    function getExt(name) {
        const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
        return m ? m[1] : '';
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    async function ensurePptEngine() {
        if (global.ArticlarityPptEngine) return global.ArticlarityPptEngine;
        const src = global.location.protocol === 'file:'
            ? ((document.querySelector('script[src*="../script.js"]') ? '../' : '') + 'assets/ppt-engine.js')
            : '/assets/ppt-engine.js';
        await new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = resolve;
            s.onerror = () => reject(new Error('Could not load client-side PPT/PPTX engine.'));
            document.head.appendChild(s);
        });
        return global.ArticlarityPptEngine;
    }

    function ensureItemPreviewModal() {
        let modal = document.getElementById('studio-item-modal');
        if (modal) return modal;
        modal = document.createElement('div');
        modal.id = 'studio-item-modal';
        modal.className = 'hidden fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[75] p-3 sm:p-6';
        modal.innerHTML = `
            <div class="bg-white dark:bg-slate-800 w-full max-w-4xl max-h-[92vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700">
                <div class="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 gap-3">
                    <h3 id="studio-item-title" class="font-bold text-sm sm:text-base text-slate-800 dark:text-slate-100 truncate">Slide / Page Preview</h3>
                    <button id="studio-item-close" type="button" class="w-8 h-8 rounded-full hover:bg-red-100 dark:hover:bg-red-900/40 text-slate-500 hover:text-red-600 dark:text-slate-300 font-bold text-xl flex items-center justify-center">&times;</button>
                </div>
                <div class="flex-1 overflow-auto bg-slate-100 dark:bg-slate-950 p-4 flex items-center justify-center">
                    <img id="studio-item-img" alt="High-resolution slide or page preview" class="max-w-full max-h-[65vh] rounded-lg shadow-md object-contain bg-white">
                </div>
                <div id="studio-item-notes-wrap" class="hidden px-4 py-3 bg-amber-50 dark:bg-amber-950/30 border-t border-amber-200 dark:border-amber-800/50 max-h-36 overflow-y-auto">
                    <p class="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">Speaker Notes</p>
                    <p id="studio-item-notes" class="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap"></p>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.add('hidden');
        });
        return modal;
    }

    function renderTextThumbnail(text, fileName, pageNum, totalPages) {
        const canvas = document.createElement('canvas');
        canvas.width = 300;
        canvas.height = 400;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, 0, canvas.width, 36);
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 12px Inter, Arial, sans-serif';
        ctx.fillText(fileName.slice(0, 26), 14, 23);

        ctx.fillStyle = '#1e293b';
        ctx.font = '11px monospace';
        const lines = String(text || '').split(/\r?\n/);
        let y = 58;
        for (const l of lines.slice(0, 20)) {
            ctx.fillText(l.slice(0, 38), 14, y);
            y += 16;
        }
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px Inter, Arial, sans-serif';
        ctx.fillText(`Text Page ${pageNum}/${totalPages}`, 14, 386);
        return canvas.toDataURL('image/png');
    }

    function renderBlankThumbnail() {
        const canvas = document.createElement('canvas');
        canvas.width = 300;
        canvas.height = 210;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#cbd5e1';
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 13px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Blank Page / Slide', canvas.width / 2, canvas.height / 2 + 4);
        return canvas.toDataURL('image/png');
    }

    async function imageFileToPdfCompatible(file, dataUrl) {
        const mime = (file.type || '').toLowerCase();
        if (mime === 'image/jpeg' || mime === 'image/jpg') {
            return { kind: 'jpg', bytes: await file.arrayBuffer() };
        }
        if (mime === 'image/png') {
            return { kind: 'png', bytes: await file.arrayBuffer() };
        }
        // WebP, GIF, BMP, SVG -> normalize cleanly to PNG via offscreen Canvas2D
        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error(`Unable to decode image "${file.name}".`));
            el.src = dataUrl;
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 1200;
        canvas.height = img.naturalHeight || 900;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const pngBlob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
        return { kind: 'png', bytes: await pngBlob.arrayBuffer() };
    }

    function paginateTextLines(text, maxCharsPerLine = 84, linesPerPage = 48) {
        const rawLines = String(text || '').replace(/\r\n/g, '\n').split('\n');
        const wrapped = [];
        for (const rl of rawLines) {
            if (rl.length <= maxCharsPerLine) {
                wrapped.push(rl);
            } else {
                let rem = rl;
                while (rem.length > maxCharsPerLine) {
                    let cut = rem.lastIndexOf(' ', maxCharsPerLine);
                    if (cut < Math.floor(maxCharsPerLine * 0.4)) cut = maxCharsPerLine;
                    wrapped.push(rem.slice(0, cut));
                    rem = rem.slice(cut).trimStart();
                }
                if (rem) wrapped.push(rem);
            }
        }
        if (!wrapped.length) wrapped.push('');
        const pages = [];
        for (let i = 0; i < wrapped.length; i += linesPerPage) {
            pages.push(wrapped.slice(i, i + linesPerPage).join('\n'));
        }
        return pages;
    }

    function getTargetPdfSize(pageSizeOpt, naturalW, naturalH) {
        switch (pageSizeOpt) {
            case 'a4-portrait': return [595.28, 841.89];
            case 'a4-landscape': return [841.89, 595.28];
            case 'letter-portrait': return [612, 792];
            case '16-9': return [960, 540];
            case 'auto':
            default:
                return [naturalW, naturalH];
        }
    }

    function createStudioWorkspace(config) {
        const {
            mode, // 'merger' | 'arranger'
            rootIds
        } = config;

        const input = document.getElementById(rootIds.input);
        if (!input || input.dataset.bound === 'true') return;
        input.dataset.bound = 'true';
        const dropzone = document.getElementById(rootIds.dropzone);
        const statusBox = document.getElementById(rootIds.status);
        const statusText = document.getElementById(rootIds.statusText);
        const progressBar = document.getElementById(rootIds.progressBar);
        const workspace = document.getElementById(rootIds.workspace);
        const grid = document.getElementById(rootIds.grid);
        const countLabel = document.getElementById(rootIds.countLabel);
        const selectedCountLabel = document.getElementById(rootIds.selectedCountLabel);
        const fileSummaryLabel = document.getElementById(rootIds.fileSummaryLabel);
        const filterContainer = document.getElementById(rootIds.filterContainer);
        const exportPdfBtn = document.getElementById(rootIds.exportPdfBtn);
        const exportPptxBtn = document.getElementById(rootIds.exportPptxBtn);
        const downloadBox = document.getElementById(rootIds.downloadBox);
        const downloadLink = document.getElementById(rootIds.downloadLink);
        const downloadMeta = document.getElementById(rootIds.downloadMeta);
        const btnPreviewOutput = document.getElementById(rootIds.btnPreviewOutput);
        const mobileStickyBtn = document.getElementById(rootIds.mobileStickyBtn);

        // Toolbar buttons
        const btnUndo = document.getElementById(rootIds.btnUndo);
        const btnRedo = document.getElementById(rootIds.btnRedo);
        const btnReverse = document.getElementById(rootIds.btnReverse);
        const btnInsertBlank = document.getElementById(rootIds.btnInsertBlank);
        const btnClearAll = document.getElementById(rootIds.btnClearAll);
        const btnSelectAll = document.getElementById(rootIds.btnSelectAll);
        const btnSelectOdd = document.getElementById(rootIds.btnSelectOdd);
        const btnSelectEven = document.getElementById(rootIds.btnSelectEven);
        const btnClearSel = document.getElementById(rootIds.btnClearSel);
        const btnRotateSel = document.getElementById(rootIds.btnRotateSel);
        const btnDeleteSel = document.getElementById(rootIds.btnDeleteSel);

        // Options
        const optFilename = document.getElementById(rootIds.optFilename);
        const optPageSize = document.getElementById(rootIds.optPageSize);
        const optFitMode = document.getElementById(rootIds.optFitMode);
        const optQuality = document.getElementById(rootIds.optQuality);
        const optPageNumbers = document.getElementById(rootIds.optPageNumbers);
        const optIncludeHidden = document.getElementById(rootIds.optIncludeHidden);

        // Item preview modal (created dynamically if absent in DOM)
        const itemPreviewModal = ensureItemPreviewModal();
        const itemPreviewImg = document.getElementById('studio-item-img');
        const itemPreviewTitle = document.getElementById('studio-item-title');
        const itemPreviewNotes = document.getElementById('studio-item-notes');
        const itemPreviewNotesWrap = document.getElementById('studio-item-notes-wrap');
        const itemPreviewClose = document.getElementById('studio-item-close');

        if (!input || !grid || !workspace) return;

        let items = [];
        let historyUndo = [];
        let historyRedo = [];
        let activeFilter = 'all';
        let loadedFilesCount = 0;
        let sourceDecks = [];
        let lastOutputUrl = null;
        let dragSrcIdx = null;
        let activeKeyHandler = null;

        const pdfLibDocCache = new WeakMap();
        const fileBufferCache = new WeakMap();

        function cloneStateSnapshot() {
            return items.map((it) => ({ ...it }));
        }

        function pushHistory() {
            historyUndo.push(cloneStateSnapshot());
            if (historyUndo.length > 35) historyUndo.shift();
            historyRedo = [];
            syncUndoRedoButtons();
        }

        function syncUndoRedoButtons() {
            if (btnUndo) btnUndo.disabled = historyUndo.length === 0;
            if (btnRedo) btnRedo.disabled = historyRedo.length === 0;
        }

        function setProgress(pct, msg) {
            if (statusBox) statusBox.classList.remove('hidden');
            if (statusText && msg) statusText.textContent = msg;
            if (progressBar) progressBar.style.width = `${Math.max(4, Math.min(100, pct))}%`;
        }

        function hideProgress() {
            if (statusBox) statusBox.classList.add('hidden');
            if (progressBar) progressBar.style.width = '0%';
        }

        function updateSummaryAndActions() {
            const total = items.length;
            const selectedCount = items.filter((it) => it.selected).length;

            if (countLabel) countLabel.textContent = String(total);
            if (selectedCountLabel) selectedCountLabel.textContent = String(selectedCount);

            if (fileSummaryLabel) {
                const counts = { pdf: 0, slides: 0, image: 0, text: 0 };
                for (const it of items) {
                    if (it.type === 'pdf') counts.pdf++;
                    else if (it.type === 'pptx' || it.type === 'ppt') counts.slides++;
                    else if (it.type === 'image') counts.image++;
                    else if (it.type === 'text') counts.text++;
                }
                const parts = [];
                if (counts.pdf) parts.push(`${counts.pdf} PDF`);
                if (counts.slides) parts.push(`${counts.slides} Slides`);
                if (counts.image) parts.push(`${counts.image} Images`);
                if (counts.text) parts.push(`${counts.text} Text`);
                fileSummaryLabel.textContent = parts.length ? parts.join(' • ') : 'No pages loaded';
            }

            if (btnRotateSel) btnRotateSel.disabled = selectedCount === 0;
            if (btnDeleteSel) btnDeleteSel.disabled = selectedCount === 0;
            if (exportPdfBtn) exportPdfBtn.disabled = total === 0;
            if (mobileStickyBtn) mobileStickyBtn.disabled = total === 0;

            if (exportPptxBtn) {
                exportPptxBtn.disabled = total === 0;
                const hasSinglePptx = sourceDecks.length === 1 && sourceDecks[0].format === 'pptx' &&
                    items.every((it) => it.type === 'blank' || (it.type === 'pptx' && it.deck === sourceDecks[0]));
                const span = exportPptxBtn.querySelector('[data-pptx-label]');
                if (span) {
                    span.textContent = hasSinglePptx
                        ? 'Save Lossless PPTX'
                        : 'Export as PPTX Deck';
                }
            }

            if (total === 0) {
                workspace.classList.add('hidden');
            } else {
                workspace.classList.remove('hidden');
            }
            syncUndoRedoButtons();
        }

        function matchesFilter(item) {
            if (activeFilter === 'all') return true;
            if (activeFilter === 'slides') return item.type === 'pptx' || item.type === 'ppt';
            return item.type === activeFilter;
        }

        function renderGrid() {
            grid.innerHTML = '';
            const visibleItems = items
                .map((item, idx) => ({ item, idx }))
                .filter(({ item }) => matchesFilter(item));

            for (const { item, idx } of visibleItems) {
                const card = document.createElement('div');
                card.className = `relative bg-white dark:bg-slate-800/95 p-2.5 border rounded-2xl shadow-sm hover:shadow-md transition-all group select-none ${
                    item.selected
                        ? 'border-blue-500 ring-2 ring-blue-500/30 bg-blue-50/40 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-700'
                }`;
                card.draggable = true;
                card.dataset.index = String(idx);

                card.addEventListener('dragstart', (e) => {
                    dragSrcIdx = idx;
                    card.classList.add('opacity-50', 'scale-95');
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(idx));
                });
                card.addEventListener('dragend', () => {
                    dragSrcIdx = null;
                    card.classList.remove('opacity-50', 'scale-95');
                    grid.querySelectorAll('[data-drop-highlight]').forEach((el) => {
                        el.classList.remove('ring-2', 'ring-indigo-500');
                        el.removeAttribute('data-drop-highlight');
                    });
                });
                card.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    card.classList.add('ring-2', 'ring-indigo-500');
                    card.setAttribute('data-drop-highlight', '1');
                });
                card.addEventListener('dragleave', () => {
                    card.classList.remove('ring-2', 'ring-indigo-500');
                    card.removeAttribute('data-drop-highlight');
                });
                card.addEventListener('drop', (e) => {
                    e.preventDefault();
                    card.classList.remove('ring-2', 'ring-indigo-500');
                    const fromIdx = dragSrcIdx !== null ? dragSrcIdx : parseInt(e.dataTransfer.getData('text/plain'), 10);
                    if (!Number.isNaN(fromIdx) && fromIdx !== idx && fromIdx >= 0 && fromIdx < items.length) {
                        pushHistory();
                        const [moved] = items.splice(fromIdx, 1);
                        items.splice(idx, 0, moved);
                        renderGrid();
                    }
                });

                const badgeColors = {
                    pdf: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
                    pptx: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
                    ppt: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
                    image: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
                    text: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
                    blank: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                };
                const typeBadge = item.type === 'pptx' ? 'PPTX' : item.type.toUpperCase();
                const badgeCls = badgeColors[item.type] || badgeColors.blank;
                const rot = ((item.rotation || 0) % 360 + 360) % 360;

                card.innerHTML = `
                    <div class="flex items-center justify-between gap-1 mb-2">
                        <label class="inline-flex items-center gap-1.5 cursor-pointer p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                            <input type="checkbox" data-action="select" ${item.selected ? 'checked' : ''}
                                class="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer">
                            <span class="text-[11px] font-bold px-1.5 py-0.5 rounded ${badgeCls}">${typeBadge}</span>
                        </label>
                        <div class="flex items-center gap-1">
                            <button type="button" data-action="preview" title="Inspect & Notes"
                                class="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-900/40 flex items-center justify-center text-xs transition-colors">🔍</button>
                            <button type="button" data-action="delete" title="Remove Page"
                                class="w-7 h-7 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 hover:bg-red-500 hover:text-white flex items-center justify-center text-sm font-bold transition-colors">&times;</button>
                        </div>
                    </div>

                    <div class="relative aspect-[4/3] w-full bg-slate-100 dark:bg-slate-900 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-grab active:cursor-grabbing" data-action="preview-area">
                        <img src="${item.thumbData}" alt="${escapeHtml(item.label)}" loading="lazy"
                            style="transform: rotate(${rot}deg);"
                            class="max-w-full max-h-full object-contain transition-transform duration-200 pointer-events-none">
                        ${item.hidden ? '<span class="absolute bottom-1.5 left-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900/80 text-white">Hidden</span>' : ''}
                        ${rot !== 0 ? `<span class="absolute top-1.5 right-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-600 text-white">${rot}°</span>` : ''}
                    </div>

                    <div class="mt-2 px-0.5">
                        <p class="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate" title="${escapeHtml(item.label)}">${escapeHtml(item.label)}</p>
                        <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(item.sourceName)}</p>
                    </div>

                    <div class="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-between gap-1">
                        <button type="button" data-action="move-left" ${idx === 0 ? 'disabled' : ''} title="Move Left"
                            class="flex-1 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/70 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-slate-700 dark:text-slate-200 text-xs font-bold disabled:opacity-30 transition-colors">&larr;</button>
                        <button type="button" data-action="rotate" title="Rotate 90° CW"
                            class="flex-1 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/70 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors">↻</button>
                        <button type="button" data-action="duplicate" title="Duplicate"
                            class="flex-1 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/70 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors">⧉</button>
                        <button type="button" data-action="move-right" ${idx === items.length - 1 ? 'disabled' : ''} title="Move Right"
                            class="flex-1 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/70 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-slate-700 dark:text-slate-200 text-xs font-bold disabled:opacity-30 transition-colors">&rarr;</button>
                    </div>
                    <div class="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 px-0.5">
                        <span class="font-mono font-bold text-slate-500 dark:text-slate-400">#${idx + 1}</span>
                        ${item.notes ? '<span class="text-blue-600 dark:text-blue-400 font-medium">📝 Notes</span>' : ''}
                    </div>
                `;

                card.querySelector('[data-action="select"]').addEventListener('change', (e) => {
                    items[idx].selected = e.target.checked;
                    renderGrid();
                });
                card.querySelector('[data-action="delete"]').addEventListener('click', () => {
                    pushHistory();
                    items.splice(idx, 1);
                    renderGrid();
                });
                card.querySelector('[data-action="move-left"]').addEventListener('click', () => {
                    if (idx === 0) return;
                    pushHistory();
                    [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
                    renderGrid();
                });
                card.querySelector('[data-action="move-right"]').addEventListener('click', () => {
                    if (idx >= items.length - 1) return;
                    pushHistory();
                    [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
                    renderGrid();
                });
                card.querySelector('[data-action="rotate"]').addEventListener('click', () => {
                    pushHistory();
                    items[idx].rotation = ((items[idx].rotation || 0) + 90) % 360;
                    renderGrid();
                });
                card.querySelector('[data-action="duplicate"]').addEventListener('click', () => {
                    pushHistory();
                    const copy = { ...items[idx], id: `${Date.now()}_${Math.random()}`, selected: false };
                    items.splice(idx + 1, 0, copy);
                    renderGrid();
                });
                card.querySelector('[data-action="preview"]').addEventListener('click', () => openItemInspector(items[idx]));

                grid.appendChild(card);
            }

            if (visibleItems.length === 0 && items.length > 0) {
                grid.innerHTML = `<div class="col-span-full py-12 text-center text-slate-500 dark:text-slate-400 text-sm">No pages match the selected filter.</div>`;
            }

            updateSummaryAndActions();
        }

        async function openItemInspector(item) {
            if (!itemPreviewModal || !itemPreviewImg) return;
            itemPreviewTitle.textContent = `${item.label} — ${item.sourceName}`;
            itemPreviewImg.src = item.thumbData;
            if (item.notes && itemPreviewNotesWrap && itemPreviewNotes) {
                itemPreviewNotes.textContent = item.notes;
                itemPreviewNotesWrap.classList.remove('hidden');
            } else if (itemPreviewNotesWrap) {
                itemPreviewNotesWrap.classList.add('hidden');
            }
            itemPreviewModal.classList.remove('hidden');

            try {
                const engine = await ensurePptEngine();
                const hiRes = await engine.renderItemToHighResCanvas(item, 1280);
                itemPreviewImg.src = hiRes.toDataURL('image/png');
            } catch (_) {
                // Keep thumbnail fallback
            }
        }

        if (itemPreviewClose && itemPreviewModal) {
            itemPreviewClose.onclick = () => itemPreviewModal.classList.add('hidden');
        }

        async function ingestFiles(fileList) {
            const files = Array.from(fileList || []);
            if (!files.length) return;

            if (downloadBox) downloadBox.classList.add('hidden');
            const includeHidden = optIncludeHidden ? optIncludeHidden.checked : true;
            const initialPushDone = { done: false };
            const ensureSnapshotBeforeAdd = () => {
                if (!initialPushDone.done && items.length > 0) {
                    pushHistory();
                    initialPushDone.done = true;
                }
            };

            const errors = [];
            try {
                for (let fIdx = 0; fIdx < files.length; fIdx++) {
                    const file = files[fIdx];
                    const basePct = (fIdx / files.length) * 100;
                    setProgress(basePct + 2, `Reading ${file.name} (${formatBytes(file.size)})...`);

                    const mime = (file.type || '').toLowerCase();
                    const isPdf = mime === 'application/pdf' || PDF_EXT_RE.test(file.name);
                    const isPpt = PPT_EXT_RE.test(file.name) ||
                        mime.includes('presentationml') ||
                        mime.includes('ms-powerpoint');
                    const isImg = mime.startsWith('image/') || IMAGE_EXT_RE.test(file.name);
                    const isTxt = mime.startsWith('text/') || TEXT_EXT_RE.test(file.name);

                    try {
                        if (isPdf) {
                            const arrayBuffer = await file.arrayBuffer();
                            const core = global.ArticlarityPdfCore;
                            if (core) {
                                await core.loadPdfDocument(arrayBuffer);
                            }
                            fileBufferCache.set(file, arrayBuffer);
                            const pdfDoc = core
                                ? (await core.openPdfJsDocument(arrayBuffer)).pdf
                                : await pdfjsLib.getDocument({ data: arrayBuffer.slice(0), isEvalSupported: false }).promise;
                            ensureSnapshotBeforeAdd();

                            for (let p = 1; p <= pdfDoc.numPages; p++) {
                                setProgress(basePct + (p / pdfDoc.numPages) * (90 / files.length),
                                    `Rendering ${file.name}: page ${p} of ${pdfDoc.numPages}...`);
                                const page = await pdfDoc.getPage(p);
                                const vp = page.getViewport({ scale: 0.36 });
                                const canvas = document.createElement('canvas');
                                canvas.width = Math.max(1, Math.round(vp.width));
                                canvas.height = Math.max(1, Math.round(vp.height));
                                await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;

                                items.push({
                                    id: `${Date.now()}_${Math.random()}`,
                                    type: 'pdf',
                                    file,
                                    pdfDoc,
                                    pageIndex: p - 1,
                                    rotation: 0,
                                    selected: false,
                                    label: `Page ${p}`,
                                    sourceName: file.name,
                                    thumbData: canvas.toDataURL('image/png')
                                });
                                if (p % 3 === 0) await yieldToUI();
                            }
                            loadedFilesCount++;
                        } else if (isPpt) {
                            setProgress(basePct + 5, `Parsing PowerPoint slides in ${file.name}...`);
                            const engine = await ensurePptEngine();
                            const deck = await engine.loadPresentation(file);
                            sourceDecks.push(deck);
                            ensureSnapshotBeforeAdd();

                            const slides = includeHidden ? deck.slides : deck.slides.filter((s) => !s.hidden);
                            if (!slides.length) {
                                errors.push(`${file.name}: All slides are marked hidden.`);
                                continue;
                            }
                            for (let s = 0; s < slides.length; s++) {
                                const slideObj = slides[s];
                                setProgress(basePct + ((s + 1) / slides.length) * (90 / files.length),
                                    `Rendering ${file.name}: slide ${s + 1} of ${slides.length}...`);
                                const canvas = await deck.renderSlideToCanvas(slideObj.index, 400);
                                items.push({
                                    id: `${Date.now()}_${Math.random()}`,
                                    type: deck.format, // 'pptx' or 'ppt'
                                    file,
                                    deck,
                                    slideIndex: slideObj.index,
                                    rotation: 0,
                                    selected: false,
                                    hidden: slideObj.hidden,
                                    notes: slideObj.notes,
                                    textLines: slideObj.textLines,
                                    label: `Slide ${slideObj.slideNumber}`,
                                    sourceName: file.name,
                                    thumbData: canvas.toDataURL('image/png')
                                });
                                if ((s + 1) % 2 === 0) await yieldToUI();
                            }
                            loadedFilesCount++;
                        } else if (isImg) {
                            ensureSnapshotBeforeAdd();
                            const dataUrl = await new Promise((resolve, reject) => {
                                const reader = new FileReader();
                                reader.onload = (ev) => resolve(ev.target.result);
                                reader.onerror = reject;
                                reader.readAsDataURL(file);
                            });
                            items.push({
                                id: `${Date.now()}_${Math.random()}`,
                                type: 'image',
                                file,
                                rotation: 0,
                                selected: false,
                                label: file.name,
                                sourceName: formatBytes(file.size),
                                thumbData: dataUrl
                            });
                            loadedFilesCount++;
                        } else if (isTxt) {
                            ensureSnapshotBeforeAdd();
                            const text = await file.text();
                            const pages = paginateTextLines(text);
                            pages.forEach((pageContent, pIdx) => {
                                items.push({
                                    id: `${Date.now()}_${Math.random()}`,
                                    type: 'text',
                                    file,
                                    textContent: pageContent,
                                    rotation: 0,
                                    selected: false,
                                    label: pages.length > 1 ? `${file.name} (${pIdx + 1}/${pages.length})` : file.name,
                                    sourceName: formatBytes(file.size),
                                    thumbData: renderTextThumbnail(pageContent, file.name, pIdx + 1, pages.length)
                                });
                            });
                            loadedFilesCount++;
                        } else {
                            errors.push(`Unsupported format: ${file.name}`);
                        }
                    } catch (fileErr) {
                        console.error(fileErr);
                        errors.push(`${file.name}: ${fileErr.message || 'Failed to parse file'}`);
                    }
                }

                // Suggest smart output filename
                if (optFilename && !optFilename.dataset.userEdited && files[0]) {
                    const stem = files[0].name.replace(/\.[^.]+$/, '');
                    optFilename.value = mode === 'arranger' ? `arranged_${stem}` : `merged_${stem}`;
                }

                setProgress(100, 'Ready!');
                renderGrid();
                hideProgress();

                if (errors.length) {
                    alert(errors.join('\n\n'));
                }
            } catch (err) {
                console.error(err);
                hideProgress();
                alert('Error processing files: ' + (err.message || err));
            } finally {
                input.value = '';
            }
        }

        // Input & Drag-and-Drop bindings
        input.addEventListener('change', (e) => ingestFiles(e.target.files));

        if (dropzone) {
            ['dragenter', 'dragover'].forEach((evt) => {
                dropzone.addEventListener(evt, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dropzone.classList.add('border-blue-600', 'bg-blue-100/70', 'dark:bg-blue-900/40', 'scale-[1.01]');
                });
            });
            ['dragleave', 'drop'].forEach((evt) => {
                dropzone.addEventListener(evt, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    dropzone.classList.remove('border-blue-600', 'bg-blue-100/70', 'dark:bg-blue-900/40', 'scale-[1.01]');
                });
            });
            dropzone.addEventListener('drop', (e) => {
                if (e.dataTransfer?.files?.length) ingestFiles(e.dataTransfer.files);
            });
        }

        const droppedFromHub = global.ArticlarityRegistry?.consumeDroppedFile?.(
            mode === 'arranger' ? ['.pdf', '.ppt', '.pptx', '.ppsx'] : null
        );
        if (droppedFromHub) {
            setTimeout(() => ingestFiles([droppedFromHub]), 50);
        }

        if (optFilename) {
            optFilename.addEventListener('input', () => {
                optFilename.dataset.userEdited = '1';
            });
        }

        // Filter buttons
        if (filterContainer) {
            filterContainer.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-filter]');
                if (!btn) return;
                activeFilter = btn.getAttribute('data-filter') || 'all';
                filterContainer.querySelectorAll('[data-filter]').forEach((b) => {
                    const isActive = b === btn;
                    b.className = isActive
                        ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-sm transition-colors'
                        : 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors';
                });
                renderGrid();
            });
        }

        // History & Batch Controls
        if (btnUndo) {
            btnUndo.addEventListener('click', () => {
                if (!historyUndo.length) return;
                historyRedo.push(cloneStateSnapshot());
                items = historyUndo.pop();
                renderGrid();
            });
        }
        if (btnRedo) {
            btnRedo.addEventListener('click', () => {
                if (!historyRedo.length) return;
                historyUndo.push(cloneStateSnapshot());
                items = historyRedo.pop();
                renderGrid();
            });
        }
        if (btnReverse) {
            btnReverse.addEventListener('click', () => {
                if (items.length < 2) return;
                pushHistory();
                items.reverse();
                renderGrid();
            });
        }
        if (btnInsertBlank) {
            btnInsertBlank.addEventListener('click', () => {
                pushHistory();
                items.push({
                    id: `${Date.now()}_${Math.random()}`,
                    type: 'blank',
                    rotation: 0,
                    selected: false,
                    label: 'Blank Page',
                    sourceName: 'Inserted',
                    thumbData: renderBlankThumbnail()
                });
                renderGrid();
            });
        }
        if (btnClearAll) {
            btnClearAll.addEventListener('click', () => {
                if (!items.length) return;
                pushHistory();
                items = [];
                sourceDecks = [];
                loadedFilesCount = 0;
                if (downloadBox) downloadBox.classList.add('hidden');
                renderGrid();
            });
        }
        if (btnSelectAll) {
            btnSelectAll.addEventListener('click', () => {
                items.forEach((it) => { if (matchesFilter(it)) it.selected = true; });
                renderGrid();
            });
        }
        if (btnSelectOdd) {
            btnSelectOdd.addEventListener('click', () => {
                items.forEach((it, idx) => { it.selected = idx % 2 === 0; });
                renderGrid();
            });
        }
        if (btnSelectEven) {
            btnSelectEven.addEventListener('click', () => {
                items.forEach((it, idx) => { it.selected = idx % 2 === 1; });
                renderGrid();
            });
        }
        if (btnClearSel) {
            btnClearSel.addEventListener('click', () => {
                items.forEach((it) => { it.selected = false; });
                renderGrid();
            });
        }
        if (btnRotateSel) {
            btnRotateSel.addEventListener('click', () => {
                if (!items.some((it) => it.selected)) return;
                pushHistory();
                items.forEach((it) => {
                    if (it.selected) it.rotation = ((it.rotation || 0) + 90) % 360;
                });
                renderGrid();
            });
        }
        if (btnDeleteSel) {
            btnDeleteSel.addEventListener('click', () => {
                if (!items.some((it) => it.selected)) return;
                pushHistory();
                items = items.filter((it) => !it.selected);
                renderGrid();
            });
        }

        // Keyboard Undo/Redo shortcuts
        if (activeKeyHandler) document.removeEventListener('keydown', activeKeyHandler);
        activeKeyHandler = (e) => {
            if (!document.getElementById(rootIds.grid)) return;
            const mod = e.metaKey || e.ctrlKey;
            if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
                if (btnUndo && !btnUndo.disabled) {
                    e.preventDefault();
                    btnUndo.click();
                }
            } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
                if (btnRedo && !btnRedo.disabled) {
                    e.preventDefault();
                    btnRedo.click();
                }
            }
        };
        document.addEventListener('keydown', activeKeyHandler);

        // --- PDF Export ---
        async function exportAsPdf() {
            if (!items.length) return alert('Add at least one file first.');

            const pageSizeOpt = optPageSize ? optPageSize.value : 'auto';
            const fitMode = optFitMode ? optFitMode.value : 'contain';
            const dpiScale = parseFloat(optQuality ? optQuality.value : '2') || 2;
            const pageNumMode = optPageNumbers ? optPageNumbers.value : 'none';
            const rawOutName = (optFilename?.value || '').trim() || (mode === 'arranger' ? 'arranged_articlarity' : 'merged_articlarity');
            const outFileName = rawOutName.toLowerCase().endsWith('.pdf') ? rawOutName : `${rawOutName}.pdf`;

            if (exportPdfBtn) exportPdfBtn.disabled = true;
            if (mobileStickyBtn) mobileStickyBtn.disabled = true;
            if (exportPptxBtn) exportPptxBtn.disabled = true;

            try {
                const engine = await ensurePptEngine();
                const mergedPdf = await PDFLib.PDFDocument.create();
                mergedPdf.setCreator('Articlarity Client-Side Engine');
                mergedPdf.setProducer('Articlarity');
                const font = await mergedPdf.embedFont(PDFLib.StandardFonts.Helvetica);

                const total = items.length;
                for (let i = 0; i < total; i++) {
                    const item = items[i];
                    setProgress(((i + 1) / total) * 95, `Building PDF page ${i + 1} of ${total}...`);

                    if (item.type === 'pdf') {
                        let srcDoc = pdfLibDocCache.get(item.file);
                        if (!srcDoc) {
                            const buf = fileBufferCache.get(item.file) || await item.file.arrayBuffer();
                            srcDoc = global.ArticlarityPdfCore
                                ? (await global.ArticlarityPdfCore.loadPdfDocument(buf)).pdfDoc
                                : await PDFLib.PDFDocument.load(buf);
                            pdfLibDocCache.set(item.file, srcDoc);
                        }
                        if (pageSizeOpt === 'auto') {
                            const [copied] = await mergedPdf.copyPages(srcDoc, [item.pageIndex]);
                            if (item.rotation) {
                                const curRot = copied.getRotation()?.angle || 0;
                                copied.setRotation(PDFLib.degrees((curRot + item.rotation) % 360));
                            }
                            mergedPdf.addPage(copied);
                        } else {
                            // Fit copied PDF page onto target paper size
                            const [embedded] = await mergedPdf.embedPages([srcDoc.getPage(item.pageIndex)]);
                            const [tw, th] = getTargetPdfSize(pageSizeOpt, embedded.width, embedded.height);
                            const page = mergedPdf.addPage([tw, th]);
                            const ratio = fitMode === 'cover'
                                ? Math.max(tw / embedded.width, th / embedded.height)
                                : Math.min((tw - 16) / embedded.width, (th - 16) / embedded.height);
                            const dw = embedded.width * ratio;
                            const dh = embedded.height * ratio;
                            page.drawPage(embedded, {
                                x: (tw - dw) / 2,
                                y: (th - dh) / 2,
                                width: dw,
                                height: dh
                            });
                            if (item.rotation) {
                                page.setRotation(PDFLib.degrees(item.rotation % 360));
                            }
                        }
                    } else if (item.type === 'pptx' || item.type === 'ppt') {
                        const targetWidthPx = Math.round(960 * dpiScale);
                        const rawCanvas = await item.deck.renderSlideToCanvas(item.slideIndex, targetWidthPx);
                        const rotatedCanvas = engine.rotateCanvas(rawCanvas, item.rotation || 0);
                        const jpgBlob = await new Promise((res) => rotatedCanvas.toBlob(res, 'image/jpeg', 0.92));
                        const jpgImg = await mergedPdf.embedJpg(await jpgBlob.arrayBuffer());

                        const natW = (rotatedCanvas.width / dpiScale) * 0.75; // px -> pt
                        const natH = (rotatedCanvas.height / dpiScale) * 0.75;
                        const [pw, ph] = getTargetPdfSize(pageSizeOpt, natW, natH);
                        const page = mergedPdf.addPage([pw, ph]);

                        const margin = pageSizeOpt === 'auto' ? 0 : 18;
                        const availW = pw - margin * 2;
                        const availH = ph - margin * 2;
                        const ratio = fitMode === 'cover'
                            ? Math.max(pw / jpgImg.width, ph / jpgImg.height)
                            : Math.min(availW / jpgImg.width, availH / jpgImg.height);
                        const dw = jpgImg.width * ratio;
                        const dh = jpgImg.height * ratio;

                        // Searchable invisible text layer behind slide image
                        await engine.drawSearchableSlideTextLayer(page, font, item.textLines, pw, ph);
                        page.drawImage(jpgImg, {
                            x: (pw - dw) / 2,
                            y: (ph - dh) / 2,
                            width: dw,
                            height: dh
                        });
                    } else if (item.type === 'image') {
                        let img;
                        if (item.rotation && item.rotation % 360 !== 0) {
                            const rotatedCanvas = await engine.renderItemToHighResCanvas(item, 1920);
                            const mime = (item.file.type || '').toLowerCase() === 'image/jpeg' ? 'image/jpeg' : 'image/png';
                            const blob = await new Promise((res) => rotatedCanvas.toBlob(res, mime, 0.94));
                            const bytes = await blob.arrayBuffer();
                            img = mime === 'image/jpeg' ? await mergedPdf.embedJpg(bytes) : await mergedPdf.embedPng(bytes);
                        } else {
                            const compat = await imageFileToPdfCompatible(item.file, item.thumbData);
                            img = compat.kind === 'jpg'
                                ? await mergedPdf.embedJpg(compat.bytes)
                                : await mergedPdf.embedPng(compat.bytes);
                        }

                        const [pw, ph] = getTargetPdfSize(pageSizeOpt, img.width, img.height);
                        const page = mergedPdf.addPage([pw, ph]);
                        const margin = pageSizeOpt === 'auto' ? 0 : 20;
                        const ratio = fitMode === 'cover'
                            ? Math.max(pw / img.width, ph / img.height)
                            : Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height);
                        const dw = img.width * ratio;
                        const dh = img.height * ratio;

                        page.drawImage(img, {
                            x: (pw - dw) / 2,
                            y: (ph - dh) / 2,
                            width: dw,
                            height: dh
                        });
                    } else if (item.type === 'text') {
                        const [pw, ph] = getTargetPdfSize(pageSizeOpt === 'auto' ? 'a4-portrait' : pageSizeOpt, 595.28, 841.89);
                        const page = mergedPdf.addPage([pw, ph]);
                        const safeTxt = engine.sanitizeWinAnsi(item.textContent || '');
                        if (safeTxt) {
                            page.drawText(safeTxt, {
                                x: 42,
                                y: ph - 52,
                                size: 10.5,
                                font,
                                maxWidth: pw - 84,
                                lineHeight: 15,
                                color: PDFLib.rgb(0.08, 0.1, 0.14)
                            });
                        }
                        if (item.rotation) page.setRotation(PDFLib.degrees(item.rotation % 360));
                    } else if (item.type === 'blank') {
                        const [pw, ph] = getTargetPdfSize(pageSizeOpt === 'auto' ? '16-9' : pageSizeOpt, 960, 540);
                        mergedPdf.addPage([pw, ph]);
                    }

                    if ((i + 1) % 3 === 0) await yieldToUI();
                }

                // Optional page numbers
                if (pageNumMode !== 'none') {
                    const pages = mergedPdf.getPages();
                    const totalPages = pages.length;
                    pages.forEach((p, idx) => {
                        const label = pageNumMode === 'of_total'
                            ? `Page ${idx + 1} of ${totalPages}`
                            : `${idx + 1}`;
                        const { width } = p.getSize();
                        const tw = font.widthOfTextAtSize(label, 9);
                        p.drawText(label, {
                            x: width - tw - 18,
                            y: 14,
                            size: 9,
                            font,
                            color: PDFLib.rgb(0.35, 0.4, 0.48)
                        });
                    });
                }

                setProgress(98, 'Finalizing PDF...');
                const pdfBytes = await mergedPdf.save();
                const blob = new Blob([pdfBytes], { type: 'application/pdf' });
                if (lastOutputUrl) URL.revokeObjectURL(lastOutputUrl);
                lastOutputUrl = URL.createObjectURL(blob);

                if (downloadLink) {
                    downloadLink.href = lastOutputUrl;
                    downloadLink.download = outFileName;
                }
                if (downloadMeta) {
                    downloadMeta.textContent = `${outFileName} • ${items.length} pages • ${formatBytes(blob.size)}`;
                }
                if (downloadBox) downloadBox.classList.remove('hidden');

                // Auto-trigger download + preview
                const tempA = document.createElement('a');
                tempA.href = lastOutputUrl;
                tempA.download = outFileName;
                document.body.appendChild(tempA);
                tempA.click();
                tempA.remove();

                if (typeof global.showPreview === 'function') {
                    global.showPreview(lastOutputUrl);
                }
                if (typeof global.showSuccessModal === 'function') {
                    setTimeout(global.showSuccessModal, 1200);
                }
                hideProgress();
            } catch (err) {
                console.error(err);
                hideProgress();
                alert('Error generating PDF: ' + (err.message || err));
            } finally {
                updateSummaryAndActions();
            }
        }

        // --- PPTX Export ---
        async function exportAsPptx() {
            if (!items.length) return alert('Add at least one file first.');

            const rawOutName = (optFilename?.value || '').trim() || (mode === 'arranger' ? 'arranged_articlarity' : 'merged_articlarity');
            const outFileName = rawOutName.toLowerCase().endsWith('.pptx')
                ? rawOutName
                : rawOutName.replace(/\.pdf$/i, '') + '.pptx';

            if (exportPdfBtn) exportPdfBtn.disabled = true;
            if (mobileStickyBtn) mobileStickyBtn.disabled = true;
            if (exportPptxBtn) exportPptxBtn.disabled = true;

            try {
                setProgress(30, 'Packaging PPTX presentation locally in browser...');
                const engine = await ensurePptEngine();
                const singleDeck = sourceDecks.length === 1 && sourceDecks[0].format === 'pptx' ? sourceDecks[0] : null;
                const blob = await engine.exportArrangedPptx(items, singleDeck);

                setProgress(100, 'PPTX Ready!');
                if (lastOutputUrl) URL.revokeObjectURL(lastOutputUrl);
                lastOutputUrl = URL.createObjectURL(blob);

                if (downloadLink) {
                    downloadLink.href = lastOutputUrl;
                    downloadLink.download = outFileName;
                }
                if (downloadMeta) {
                    downloadMeta.textContent = `${outFileName} • ${items.length} slides • ${formatBytes(blob.size)}`;
                }
                if (downloadBox) downloadBox.classList.remove('hidden');

                const tempA = document.createElement('a');
                tempA.href = lastOutputUrl;
                tempA.download = outFileName;
                document.body.appendChild(tempA);
                tempA.click();
                tempA.remove();

                if (typeof global.showSuccessModal === 'function') {
                    setTimeout(global.showSuccessModal, 900);
                }
                hideProgress();
            } catch (err) {
                console.error(err);
                hideProgress();
                alert('Error generating PPTX: ' + (err.message || err));
            } finally {
                updateSummaryAndActions();
            }
        }

        if (exportPdfBtn) exportPdfBtn.addEventListener('click', exportAsPdf);
        if (mobileStickyBtn) mobileStickyBtn.addEventListener('click', exportAsPdf);
        if (exportPptxBtn) exportPptxBtn.addEventListener('click', exportAsPptx);
        if (btnPreviewOutput) {
            btnPreviewOutput.addEventListener('click', () => {
                if (lastOutputUrl && typeof global.showPreview === 'function') {
                    global.showPreview(lastOutputUrl);
                }
            });
        }

        updateSummaryAndActions();
    }

    global.ArticlarityStudio = {
        initUniversalMerger() {
            createStudioWorkspace({
                mode: 'merger',
                rootIds: {
                    input: 'universal-merger-input',
                    dropzone: 'merger-dropzone',
                    status: 'merger-status',
                    statusText: 'merger-status-text',
                    progressBar: 'merger-progress-bar',
                    workspace: 'merger-ui',
                    grid: 'merger-grid',
                    countLabel: 'merger-page-count',
                    selectedCountLabel: 'merger-selected-count',
                    fileSummaryLabel: 'merger-file-summary',
                    filterContainer: 'merger-filters',
                    exportPdfBtn: 'btn-universal-merge',
                    exportPptxBtn: 'btn-universal-export-pptx',
                    downloadBox: 'merger-download-box',
                    downloadLink: 'merger-download-link',
                    downloadMeta: 'merger-download-meta',
                    btnPreviewOutput: 'btn-merger-preview',
                    mobileStickyBtn: 'btn-merger-sticky-export',
                    btnUndo: 'btn-merger-undo',
                    btnRedo: 'btn-merger-redo',
                    btnReverse: 'btn-merger-reverse',
                    btnInsertBlank: 'btn-merger-blank',
                    btnClearAll: 'btn-merger-clear',
                    btnSelectAll: 'btn-merger-sel-all',
                    btnSelectOdd: 'btn-merger-sel-odd',
                    btnSelectEven: 'btn-merger-sel-even',
                    btnClearSel: 'btn-merger-sel-none',
                    btnRotateSel: 'btn-merger-rot-sel',
                    btnDeleteSel: 'btn-merger-del-sel',
                    optFilename: 'merger-opt-filename',
                    optPageSize: 'merger-opt-pagesize',
                    optFitMode: 'merger-opt-fit',
                    optQuality: 'merger-opt-quality',
                    optPageNumbers: 'merger-opt-numbers',
                    optIncludeHidden: 'merger-opt-hidden'
                }
            });
        },

        initPdfArranger() {
            createStudioWorkspace({
                mode: 'arranger',
                rootIds: {
                    input: 'arranger-input',
                    dropzone: 'arranger-dropzone',
                    status: 'arranger-status',
                    statusText: 'arranger-status-text',
                    progressBar: 'arranger-progress-bar',
                    workspace: 'arranger-ui',
                    grid: 'arranger-grid',
                    countLabel: 'arranger-page-count',
                    selectedCountLabel: 'arranger-selected-count',
                    fileSummaryLabel: 'arranger-file-summary',
                    filterContainer: 'arranger-filters',
                    exportPdfBtn: 'btn-save-arranger',
                    exportPptxBtn: 'btn-arranger-export-pptx',
                    downloadBox: 'arranger-download-box',
                    downloadLink: 'arranger-download-link',
                    downloadMeta: 'arranger-download-meta',
                    btnPreviewOutput: 'btn-arranger-preview',
                    mobileStickyBtn: 'btn-arranger-sticky-export',
                    btnUndo: 'btn-arranger-undo',
                    btnRedo: 'btn-arranger-redo',
                    btnReverse: 'btn-arranger-reverse',
                    btnInsertBlank: 'btn-arranger-blank',
                    btnClearAll: 'btn-arranger-clear',
                    btnSelectAll: 'btn-arranger-sel-all',
                    btnSelectOdd: 'btn-arranger-sel-odd',
                    btnSelectEven: 'btn-arranger-sel-even',
                    btnClearSel: 'btn-arranger-sel-none',
                    btnRotateSel: 'btn-arranger-rot-sel',
                    btnDeleteSel: 'btn-arranger-del-sel',
                    optFilename: 'arranger-opt-filename',
                    optPageSize: 'arranger-opt-pagesize',
                    optFitMode: 'arranger-opt-fit',
                    optQuality: 'arranger-opt-quality',
                    optPageNumbers: 'arranger-opt-numbers',
                    optIncludeHidden: 'arranger-opt-hidden'
                }
            });
        }
    };
})(window);
