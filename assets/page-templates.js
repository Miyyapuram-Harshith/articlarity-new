/**
 * Articlarity Shared Tool Page Templates
 * Provides responsive mobile-first (360px+) HTML shells with:
 *  - Honest local-processing notice & clear limitations
 *  - 44px+ touch controls & sticky/prominent primary action
 *  - 3-Step How-To, FAQ <details>, and #art-related-tools placeholder
 */
(function (global) {
    'use strict';

    function wrapToolShell({ badge, title, subtitle, accent = 'blue', bodyHtml, howToSteps = [], faqs = [], noteHtml = '' }) {
        const badgeStyles = {
            blue: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
            emerald: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
            rose: 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
            amber: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
            indigo: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
            violet: 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
            cyan: 'bg-cyan-50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800'
        };
        const bCls = badgeStyles[accent] || badgeStyles.blue;

        const stepsHtml = howToSteps.length ? `
            <section class="mt-10 pt-8 border-t border-slate-200 dark:border-slate-700">
                <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mb-4">How It Works</h2>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    ${howToSteps.map(([h, d], i) => `
                        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                            <span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-extrabold mb-2">${i + 1}</span>
                            <h3 class="font-bold text-slate-900 dark:text-white text-sm sm:text-base mb-1">${h}</h3>
                            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">${d}</p>
                        </div>
                    `).join('')}
                </div>
            </section>
        ` : '';

        const faqHtml = faqs.length ? `
            <section class="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
                <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mb-4">Frequently Asked Questions</h2>
                <div class="space-y-3">
                    ${faqs.map(([q, a]) => `
                        <details class="group bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                            <summary class="font-bold text-sm sm:text-base text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center gap-3">
                                <span>${q}</span>
                                <span class="text-slate-400 group-open:rotate-180 transition-transform text-xs">▼</span>
                            </summary>
                            <div class="px-4 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">${a}</div>
                        </details>
                    `).join('')}
                </div>
            </section>
        ` : '';

        return `
        <div class="max-w-6xl mx-auto bg-white dark:bg-slate-800 p-4 sm:p-6 lg:p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
            <div class="mb-6">
                <div class="flex flex-wrap items-center gap-2 mb-3">
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${bCls}">🔒 Your files stay on your device</span>
                    ${badge ? `<span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">${badge}</span>` : ''}
                </div>
                <h1 class="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-2">${title}</h1>
                <p class="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">${subtitle}</p>
                ${noteHtml}
            </div>
            ${bodyHtml}
            <div id="art-related-tools"></div>
            ${stepsHtml}
            ${faqHtml}
        </div>`;
    }

    const pdfHubPage = wrapToolShell({
        badge: '15+ Private PDF & Document Tools',
        title: 'PDF Tools Hub — Every Client-Side PDF Utility in One Place',
        subtitle: 'Search all local PDF tools below or drop any PDF, PowerPoint deck, image, Word file, or notebook into the smart router to open the matching tool with your file pre-loaded.',
        accent: 'blue',
        bodyHtml: `
            <div class="space-y-6">
                <div id="hub-dropzone" class="bg-blue-50/70 dark:bg-blue-950/30 border-2 border-dashed border-blue-400 dark:border-blue-600 rounded-2xl p-5 sm:p-7 text-center transition-all">
                    <p class="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white mb-1">📂 Drop Any File Here — Smart Router</p>
                    <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-4">PDF, PPTX/PPT, JPG/PNG/WebP, DOCX, or IPYNB — we detect the format (including encrypted PDFs) and recommend exact next tools.</p>
                    <label for="hub-drop-input" class="cursor-pointer inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm">Choose File from Device</label>
                    <input id="hub-drop-input" type="file" class="hidden" accept=".pdf,.ppt,.pptx,.ppsx,.png,.jpg,.jpeg,.webp,.docx,.ipynb,.txt,.md">
                </div>

                <div id="hub-drop-panel" class="hidden bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 sm:p-5 rounded-2xl">
                    <div class="flex items-center justify-between gap-3 mb-3">
                        <p id="hub-drop-meta" class="font-bold text-sm text-emerald-900 dark:text-emerald-200"></p>
                        <button id="hub-drop-clear" type="button" class="text-xs font-bold text-slate-500 hover:text-red-600">Dismiss ✕</button>
                    </div>
                    <div id="hub-drop-actions" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"></div>
                </div>

                <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <input id="hub-search" type="search" placeholder="Search PDF tools (e.g. compress, rotate, metadata, sign, unlock, ocr)..."
                        class="w-full md:max-w-md min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500">
                    <div id="hub-filters" class="flex flex-wrap items-center gap-1.5">
                        <button type="button" data-hub-filter="all" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-600 text-white">All (<span id="hub-count">0</span>)</button>
                        <button type="button" data-hub-filter="organize" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">Organize</button>
                        <button type="button" data-hub-filter="edit" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">Edit &amp; Sign</button>
                        <button type="button" data-hub-filter="optimize" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">Compress</button>
                        <button type="button" data-hub-filter="convert" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">Convert &amp; Scan</button>
                        <button type="button" data-hub-filter="security" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">Protect &amp; Redact</button>
                    </div>
                </div>

                <div id="hub-tools-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>
            </div>
        `,
        howToSteps: [
            ['Search or Drop Any File', 'Use the live search filter or drop your PDF/document directly onto the smart router.'],
            ['Process in Browser Memory', 'Every PDF tool runs strictly client-side with PDF.js 4.10.38, pdf-lib, Canvas, or QPDF WebAssembly.'],
            ['Chain Companion Tools', 'Use Related Tools on any output screen to compress, strip metadata, or sign without re-uploading anywhere.']
        ],
        faqs: [
            ['Where did the PDF Compressor move?', 'The dedicated two-mode PDF Compressor now lives at /compress-pdf/, while /pdf-tools/ serves as the central PDF Hub.'],
            ['Are encrypted PDFs rejected cleanly?', 'Yes. Non-unlock tools reject password-encrypted PDFs immediately instead of producing blank pages, pointing you to Unlock PDF (/unlock-pdf/) with your password.']
        ]
    });

    const compressPdfPage = wrapToolShell({
        badge: 'Two-Mode Compressor • Never-Larger Guard',
        title: 'Compress PDF — Lossless Cleanup or Visual Image Size Reducer',
        subtitle: 'Choose between lossless structural optimization (preserves selectable text & links) or controllable JPEG raster compression for aggressive MB reduction.',
        accent: 'rose',
        noteHtml: `<div class="mt-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <strong>Trade-off Disclosure:</strong> <em>Lossless Cleanup</em> keeps selectable text, fonts, and links intact with moderate savings on bloated PDFs. <em>Visual Raster Mode</em> flattens every page into JPEG images — reducing scan size dramatically, but <strong>removing selectable text, vector crispness, and clickable links</strong>. We never return a file larger than your original.
        </div>`,
        bodyHtml: `
            <div class="bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-5">
                <div id="cmp-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-rose-400 rounded-2xl p-6 text-center">
                    <label for="pdf-input" class="cursor-pointer block">
                        <span class="text-4xl block mb-2">📉</span>
                        <span class="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white block">Select or Drop PDF to Compress</span>
                        <span id="cmp-file-label" class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 block mt-1">PDF up to hundreds of pages • Progress + Cancel supported</span>
                        <input id="pdf-input" type="file" accept=".pdf" class="hidden">
                    </label>
                </div>

                <div id="cmp-error" class="hidden p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-700 dark:text-red-300 font-semibold"></div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label class="p-4 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 cursor-pointer flex items-start gap-3">
                        <input type="radio" name="cmp-mode" value="lossless" checked class="mt-1">
                        <div>
                            <div class="font-bold text-sm text-slate-900 dark:text-white">Mode 1: Lossless Structural Cleanup</div>
                            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Repacks object streams via pdf-lib with zero image degradation. Selectable text, forms, and vectors remain sharp.</p>
                        </div>
                    </label>
                    <label class="p-4 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 cursor-pointer flex items-start gap-3">
                        <input type="radio" name="cmp-mode" value="visual" class="mt-1">
                        <div>
                            <div class="font-bold text-sm text-slate-900 dark:text-white">Mode 2: Visual Raster Compression</div>
                            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Converts pages to compressed JPEG images (best for large scans). Selectable text &amp; hyperlinks are removed.</p>
                        </div>
                    </label>
                </div>

                <div id="cmp-visual-settings" class="hidden bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                        <label for="cmp-preset" class="block text-xs font-bold mb-1">Preset</label>
                        <select id="cmp-preset" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm">
                            <option value="readable">Readable (1.5x • 74%)</option>
                            <option value="balanced" selected>Balanced (1.2x • 58%)</option>
                            <option value="max">Maximum Shrink (1.0x • 40%)</option>
                        </select>
                    </div>
                    <div>
                        <label for="cmp-scale" class="block text-xs font-bold mb-1">Render Scale</label>
                        <select id="cmp-scale" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm">
                            <option value="1.0">1.0x (Smallest)</option>
                            <option value="1.2" selected>1.2x (Balanced)</option>
                            <option value="1.5">1.5x (Crisp)</option>
                        </select>
                    </div>
                    <div>
                        <label for="pdf-qual-slider" class="block text-xs font-bold mb-1">JPEG Quality: <span id="pdf-qual-val">58</span>%</label>
                        <input id="pdf-qual-slider" type="range" min="28" max="92" value="58" class="w-full mt-2 accent-rose-600">
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-center">
                    <div><div class="text-[11px] font-bold uppercase text-slate-400">Original Size</div><div id="pdf-orig-size" class="text-lg font-extrabold text-slate-900 dark:text-white">—</div></div>
                    <div><div class="text-[11px] font-bold uppercase text-slate-400">Compressed Size</div><div id="pdf-new-size" class="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">—</div></div>
                    <div><div class="text-[11px] font-bold uppercase text-slate-400">Reduction</div><div id="cmp-saved-pct" class="text-lg font-extrabold text-rose-600 dark:text-rose-400">—</div></div>
                </div>

                <div id="pdf-status" class="hidden p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-2">
                    <div class="flex items-center justify-between gap-2 text-xs font-bold text-blue-800 dark:text-blue-200">
                        <span id="pdf-status-text">Processing...</span>
                        <button id="btn-cmp-cancel" type="button" class="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-bold">Cancel</button>
                    </div>
                    <div class="w-full h-2.5 bg-blue-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div id="pdf-progress" class="h-full bg-rose-600 transition-all" style="width:0%"></div>
                    </div>
                </div>

                <div id="cmp-larger-guard" class="hidden p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200"></div>

                <div id="pdf-actions" class="hidden p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3">
                    <p id="cmp-mode-summary" class="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-200"></p>
                    <div class="flex flex-col sm:flex-row gap-3">
                        <a id="dl-pdf-btn" class="flex-1 min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer">⬇ Download Smaller PDF</a>
                        <button id="preview-pdf-btn" type="button" class="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-white font-bold text-sm">👁 Preview Output</button>
                    </div>
                </div>

                <button id="btn-cmp-run" type="button" disabled class="w-full min-h-[48px] rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold text-base shadow-md">Compress PDF Now</button>
            </div>
        `,
        howToSteps: [
            ['Choose Your File', 'Load any non-encrypted PDF directly in browser memory.'],
            ['Pick Lossless or Visual Mode', 'Use Lossless Cleanup for text/form PDFs or Visual Mode to shrink heavy scanned pages.'],
            ['Verify Before/After Size', 'If compression cannot reduce the byte size, our guard keeps your original rather than bloating the PDF.']
        ],
        faqs: [
            ['Why can Lossless mode sometimes not shrink an already compressed PDF?', 'PDFs exported cleanly by modern writers may already have packed streams; in those cases only downsampling images (Visual Mode) cuts megabytes further.'],
            ['Will Visual Mode keep selectable text?', 'No. Turning pages into compressed JPEGs removes text selection and links — keep a copy of the original if needed.']
        ]
    });

    const pageNumberPage = wrapToolShell({
        badge: 'Rotation-Aware • Custom Range & Unicode',
        title: 'Add Page Numbers to PDF',
        subtitle: 'Insert clean page numbers across all pages, odd/even pages, or specific ranges. Automatically aligns coordinates on 0°, 90°, 180°, and 270° rotated pages.',
        accent: 'blue',
        bodyHtml: `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div class="space-y-4">
                    <div id="pagenum-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-blue-400 rounded-xl p-5 text-center">
                        <label for="pagenum-input" class="cursor-pointer block">
                            <span class="font-bold text-sm sm:text-base text-slate-900 dark:text-white block">📄 Choose or Drop PDF</span>
                            <span id="pg-file-label" class="text-xs text-slate-500 dark:text-slate-400 block mt-1">All processing stays on-device</span>
                            <input id="pagenum-input" type="file" accept=".pdf" class="hidden">
                        </label>
                    </div>
                    <div id="pg-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label for="pg-pos" class="block text-xs font-bold mb-1">Position</label>
                            <select id="pg-pos" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm">
                                <option value="bottom-center">Bottom Center</option>
                                <option value="bottom-right">Bottom Right</option>
                                <option value="bottom-left">Bottom Left</option>
                                <option value="top-center">Top Center</option>
                                <option value="top-right">Top Right</option>
                                <option value="top-left">Top Left</option>
                            </select>
                        </div>
                        <div>
                            <label for="pg-fmt" class="block text-xs font-bold mb-1">Format</label>
                            <select id="pg-fmt" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm">
                                <option value="nb">1, 2, 3...</option>
                                <option value="pg_nb">Page 1</option>
                                <option value="nb_of_total">1 of N</option>
                                <option value="pg_nb_of_total" selected>Page 1 of N</option>
                                <option value="custom">Custom Template</option>
                            </select>
                        </div>
                        <div id="pg-custom-wrap" class="hidden sm:col-span-2">
                            <label for="pg-custom-tpl" class="block text-xs font-bold mb-1">Custom Template ({n} and {total})</label>
                            <input id="pg-custom-tpl" type="text" value="Page {n} / {total}" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm">
                        </div>
                        <div><label for="pg-size" class="block text-xs font-bold mb-1">Font Size (pt)</label><input id="pg-size" type="number" value="12" min="6" max="72" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        <div><label for="pg-start" class="block text-xs font-bold mb-1">Start Number</label><input id="pg-start" type="number" value="1" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        <div><label for="pg-margin" class="block text-xs font-bold mb-1">Margin (pt)</label><input id="pg-margin" type="number" value="24" min="8" max="120" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        <div><label for="pg-color" class="block text-xs font-bold mb-1">Text Color</label><input id="pg-color" type="color" value="#111827" class="w-full h-[44px] p-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                        <div class="sm:col-span-2"><label for="pg-range" class="block text-xs font-bold mb-1">Page Range (all, odd, even, or 2-10, 12-END)</label><input id="pg-range" type="text" value="all" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        <label class="sm:col-span-2 flex items-center gap-2 text-xs font-semibold cursor-pointer"><input id="pg-skip-first" type="checkbox"> Skip page 1 (cover page)</label>
                    </div>
                    <div id="pg-status-wrap" class="hidden p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 space-y-2">
                        <div class="flex justify-between text-xs font-bold"><span id="pg-status-text">Working...</span><button id="btn-pg-cancel" type="button" class="px-2.5 py-0.5 rounded bg-red-600 text-white">Cancel</button></div>
                        <div class="w-full h-2 bg-blue-100 rounded-full overflow-hidden"><div id="pg-progress-bar" class="h-full bg-blue-600" style="width:0%"></div></div>
                    </div>
                    <button id="btn-add-pagenums" type="button" class="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-base shadow-md">Add Page Numbers</button>
                    <div id="pg-result-actions" class="hidden flex flex-col sm:flex-row gap-3">
                        <a id="btn-pg-download" class="flex-1 min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Numbered PDF</a>
                        <button id="btn-pg-preview" type="button" class="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-white font-bold text-sm">👁 Preview</button>
                    </div>
                </div>
                <div class="bg-slate-200/80 dark:bg-slate-900 rounded-2xl p-4 flex items-center justify-center min-h-[340px] border-2 border-dashed border-slate-300 dark:border-slate-700">
                    <div id="pg-placeholder" class="text-slate-400 text-center text-sm">Page 1 live preview appears here</div>
                    <canvas id="pg-preview-canvas" class="hidden max-w-full max-h-[420px] rounded-lg shadow-lg bg-white"></canvas>
                </div>
            </div>
        `,
        howToSteps: [
            ['Load PDF & Pick Position', 'Choose top or bottom corners/center and number formatting such as Page 1 of N.'],
            ['Skip Cover or Set Range', 'Exclude title pages with Skip Page 1 or enter ranges like 2-END.'],
            ['Download Locally', 'Numbers stamp in correct orientation even on landscape or rotated scans.']
        ],
        faqs: [
            ['Does it work properly on sideways or 90°-rotated PDF pages?', 'Yes. Articlarity inspects each page’s CropBox and rotation metadata to place numbers visually in the true bottom/top margin.'],
            ['Can I start numbering at page 1 after a cover page?', 'Check "Skip page 1" and keep Start Number at 1, or adjust Start Number as desired.']
        ]
    });

    const watermarkPage = wrapToolShell({
        badge: 'Latin & Unicode (Telugu / Hindi)',
        title: 'Add Watermark to PDF — Diagonal, Centered, or Tiled Stamp',
        subtitle: 'Stamp confidential labels, draft notices, or regional-language watermarks onto any PDF in-browser with opacity, angle, custom .ttf fonts, and rotation awareness.',
        accent: 'cyan',
        bodyHtml: `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div class="space-y-4">
                    <div id="watermark-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-cyan-500 rounded-xl p-5 text-center">
                        <label for="watermark-input" class="cursor-pointer block">
                            <span class="font-bold text-sm sm:text-base text-slate-900 dark:text-white block">💧 Choose or Drop PDF</span>
                            <span id="wm-file-label" class="text-xs text-slate-500 dark:text-slate-400 block mt-1">Never leaves your browser</span>
                            <input id="watermark-input" type="file" accept=".pdf" class="hidden">
                        </label>
                    </div>
                    <div id="wm-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                        <div>
                            <label for="wm-text" class="block text-xs font-bold mb-1">Watermark Text (Latin, Hindi, Telugu, etc.)</label>
                            <input id="wm-text" type="text" value="CONFIDENTIAL" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm">
                            <p id="wm-unicode-hint" class="hidden text-[11px] text-cyan-700 dark:text-cyan-300 mt-1">Non-Latin script detected — using transparent high-DPI stamp (or upload a .ttf font below).</p>
                        </div>
                        <div class="grid grid-cols-2 gap-3">
                            <div><label for="wm-size" class="block text-xs font-bold mb-1">Size (pt)</label><input id="wm-size" type="number" value="48" min="8" max="180" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                            <div><label for="wm-opacity" class="block text-xs font-bold mb-1">Opacity (0.05–1)</label><input id="wm-opacity" type="number" value="0.35" step="0.05" min="0.05" max="1" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                            <div><label for="wm-layout" class="block text-xs font-bold mb-1">Layout</label><select id="wm-layout" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"><option value="center" selected>Center Diagonal</option><option value="tiled">Tiled 5x Grid</option></select></div>
                            <div><label for="wm-color" class="block text-xs font-bold mb-1">Color</label><input id="wm-color" type="color" value="#dc2626" class="w-full h-[44px] p-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                        </div>
                        <div>
                            <label for="wm-rotation" class="block text-xs font-bold mb-1">Angle: <span id="wm-rot-val">45°</span></label>
                            <input id="wm-rotation" type="range" min="0" max="360" value="45" class="w-full accent-cyan-600">
                        </div>
                        <div><label for="wm-range" class="block text-xs font-bold mb-1">Page Range</label><input id="wm-range" type="text" value="all" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        <div><label for="wm-custom-font" class="block text-xs font-bold mb-1">Optional Custom Vector Font (.ttf / .otf)</label><input id="wm-custom-font" type="file" accept=".ttf,.otf" class="text-xs w-full"></div>
                    </div>
                    <div id="wm-status-wrap" class="hidden p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 space-y-2">
                        <div class="flex justify-between text-xs font-bold"><span id="wm-status-text">Applying watermark...</span><button id="btn-wm-cancel" type="button" class="px-2.5 py-0.5 rounded bg-red-600 text-white">Cancel</button></div>
                        <div class="w-full h-2 bg-cyan-100 rounded-full overflow-hidden"><div id="wm-progress-bar" class="h-full bg-cyan-600" style="width:0%"></div></div>
                    </div>
                    <button id="btn-apply-watermark" type="button" class="w-full min-h-[48px] rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold text-base shadow-md">Apply Watermark</button>
                    <div id="wm-result-actions" class="hidden flex flex-col sm:flex-row gap-3">
                        <a id="btn-wm-download" class="flex-1 min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Watermarked PDF</a>
                        <button id="btn-wm-preview" type="button" class="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-white font-bold text-sm">👁 Preview</button>
                    </div>
                </div>
                <div class="bg-slate-200/80 dark:bg-slate-900 rounded-2xl p-4 flex items-center justify-center min-h-[360px] border-2 border-dashed border-slate-300 dark:border-slate-700">
                    <div id="wm-placeholder" class="text-slate-400 text-center text-sm">Watermark preview renders here</div>
                    <canvas id="wm-preview-canvas" class="hidden max-w-full max-h-[440px] rounded-lg shadow-lg bg-white"></canvas>
                </div>
            </div>
        `,
        howToSteps: [
            ['Type Watermark Text', 'Works with English or regional Unicode scripts like Telugu and Hindi.'],
            ['Adjust Angle & Transparency', 'Use Center Diagonal or Tiled 5x coverage and inspect the live preview.'],
            ['Save Directly in Browser', 'Export cleanly with progress tracking for up to 500+ page bundles.']
        ],
        faqs: [
            ['Can I watermark Hindi or Telugu text?', 'Yes! Non-Latin text automatically renders as a crisp high-DPI transparent stamp, or you can upload any .ttf/.otf font file.'],
            ['Why does tiled mode look cleaner on legal drafts?', 'Tiled watermarks repeat across 5 evenly spaced coordinates so screenshots cannot crop out the brand mark.']
        ]
    });

    const rotatePdfPage = wrapToolShell({
        badge: 'Lossless Orientation Fix',
        title: 'Rotate PDF Pages — 90°, 180°, or 270° Locally',
        subtitle: 'Fix sideways or upside-down PDF pages globally, by page range, or individually per thumbnail without re-encoding document quality.',
        accent: 'blue',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="rot-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-blue-400 rounded-xl p-6 text-center">
                    <label for="rot-input" class="cursor-pointer block">
                        <span class="text-4xl block mb-2">🔄</span>
                        <span class="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white block">Select or Drop PDF to Rotate</span>
                        <input id="rot-input" type="file" accept=".pdf" class="hidden">
                    </label>
                </div>
                <div id="rot-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                <div id="rot-workspace" class="hidden space-y-5">
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                            <p id="rot-file-meta" class="font-bold text-sm text-slate-900 dark:text-white"></p>
                            <div class="mt-2 flex items-center gap-2"><label for="rot-range" class="text-xs font-bold">Range:</label><input id="rot-range" type="text" value="all" class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs w-44"></div>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" data-rot-batch="270" class="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-700 font-bold text-xs">↺ Left (-90°)</button>
                            <button type="button" data-rot-batch="90" class="min-h-[40px] px-3 rounded-xl bg-blue-600 text-white font-bold text-xs">↻ Right (+90°)</button>
                            <button type="button" data-rot-batch="180" class="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-700 font-bold text-xs">⇅ 180°</button>
                            <button type="button" data-rot-batch="reset" class="min-h-[40px] px-3 rounded-xl bg-rose-50 text-rose-600 font-bold text-xs">Reset</button>
                        </div>
                    </div>
                    <div id="rot-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3"></div>
                    <button id="btn-rot-save" type="button" class="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-base shadow-md">Save Rotated PDF</button>
                    <div id="rot-result-actions" class="hidden flex flex-col sm:flex-row gap-3">
                        <a id="btn-rot-download" class="flex-1 min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Rotated PDF</a>
                        <button id="btn-rot-preview" type="button" class="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-white font-bold text-sm">👁 Preview</button>
                    </div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Load PDF', 'Thumbnails render locally right inside your browser tab.'],
            ['Rotate Globally or Per Page', 'Tap individual cards or enter ranges like odd, even, or 2-5.'],
            ['Download Lossless Output', 'Updates native PDF page /Rotate attributes without pixel blur.']
        ],
        faqs: [['Does Rotate PDF re-encode text or images?', 'No. Rotation updates each page’s orientation metadata cleanly with zero quality loss.']]
    });

    const removeMetadataPage = wrapToolShell({
        badge: 'Info Dictionary + XMP Audit',
        title: 'Remove PDF Metadata — Inspect & Scrub Hidden File Details',
        subtitle: 'Inspect Author, Creator App, Producer, Timestamps, and Catalog XMP XML metadata streams, strip every field completely, and verify clean by re-parsing.',
        accent: 'emerald',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="meta-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-emerald-500 rounded-xl p-6 text-center">
                    <label for="meta-input" class="cursor-pointer block">
                        <span class="text-4xl block mb-2">🧹</span>
                        <span class="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white block">Select or Drop PDF to Inspect &amp; Scrub Metadata</span>
                        <input id="meta-input" type="file" accept=".pdf" class="hidden">
                    </label>
                </div>
                <div id="meta-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                <div id="meta-workspace" class="hidden space-y-5">
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
                        <p id="meta-file-label" class="font-bold text-sm mb-3 text-slate-900 dark:text-white"></p>
                        <table class="w-full text-left border-collapse">
                            <thead><tr class="border-b border-slate-200 dark:border-slate-700 text-xs uppercase text-slate-400"><th class="py-2 pr-4">Property</th><th class="py-2">Detected Before</th><th class="py-2 pl-4">Status</th></tr></thead>
                            <tbody id="meta-before-body"></tbody>
                        </table>
                    </div>
                    <button id="btn-meta-scrub" type="button" class="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base shadow-md">Scrub All Info &amp; XMP Metadata</button>
                    <div id="meta-after-panel" class="hidden p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3">
                        <p id="meta-verify-badge" class="text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-200"></p>
                        <a id="btn-meta-download" class="w-full min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Clean PDF</a>
                    </div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Inspect Embedded Fields', 'View hidden creator software names, dates, and Catalog /Metadata XMP streams.'],
            ['Strip Info + XMP', 'Clears trailer /Info entries and deletes XML metadata streams using updateMetadata: false.'],
            ['Verified Clean Download', 'Re-parses the generated bytes with both pdf-lib and PDF.js before offering download.']
        ],
        faqs: [
            ['Does clearing metadata delete text or visuals on pages?', 'No — page visuals stay untouched. Only document header/trailer Info properties and Catalog XMP XML metadata are stripped.']
        ]
    });

    const pdfToImagesPage = wrapToolShell({
        badge: 'One Page At A Time • ZIP Bundle',
        title: 'PDF to JPG / PNG Converter',
        subtitle: 'Render PDF pages one by one via PDF.js 4.10.38 into sharp JPG or lossless PNG files with resolution control, cancellation, and one-click ZIP export.',
        accent: 'amber',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="p2i-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-amber-500 rounded-xl p-6 text-center">
                    <label for="p2i-input" class="cursor-pointer block">
                        <span class="text-4xl block mb-2">🖼️</span>
                        <span class="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white block">Select or Drop PDF to Export Images</span>
                        <input id="p2i-input" type="file" accept=".pdf" class="hidden">
                    </label>
                </div>
                <div id="p2i-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                <div id="p2i-workspace" class="hidden space-y-4">
                    <p id="p2i-file-meta" class="font-bold text-sm text-slate-900 dark:text-white"></p>
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div><label for="p2i-format" class="block text-xs font-bold mb-1">Format</label><select id="p2i-format" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"><option value="jpeg" selected>JPG Image</option><option value="png">PNG (Lossless)</option></select></div>
                        <div><label for="p2i-scale" class="block text-xs font-bold mb-1">Resolution</label><select id="p2i-scale" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"><option value="1">1x Fast</option><option value="1.5">1.5x Sharp</option><option value="2" selected>2x HD (Recommended)</option><option value="3">3x Print</option></select></div>
                        <div id="p2i-qual-wrap"><label for="p2i-quality" class="block text-xs font-bold mb-1">JPG Quality (%)</label><input id="p2i-quality" type="number" value="88" min="40" max="100" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        <div><label for="p2i-range" class="block text-xs font-bold mb-1">Pages</label><input id="p2i-range" type="text" value="all" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                    </div>
                    <div id="p2i-status-wrap" class="hidden p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 space-y-2">
                        <div class="flex justify-between text-xs font-bold"><span id="p2i-status-text">Rendering...</span><button id="btn-p2i-cancel" type="button" class="px-2.5 py-0.5 rounded bg-red-600 text-white">Cancel</button></div>
                        <div class="w-full h-2 bg-amber-100 rounded-full overflow-hidden"><div id="p2i-progress-bar" class="h-full bg-amber-500" style="width:0%"></div></div>
                    </div>
                    <button id="btn-p2i-start" type="button" class="w-full min-h-[48px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-base shadow-md">Export Pages to Images</button>
                    <div id="p2i-results" class="hidden space-y-4">
                        <button id="btn-p2i-zip" type="button" class="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm">📦 Download All as ZIP Archive</button>
                        <div id="p2i-gallery" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"></div>
                    </div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Choose JPG or PNG', 'Select JPG for smaller sharing files or PNG for razor-sharp diagrams.'],
            ['Optional Page Range', 'Convert specific pages (e.g. 1-4, 9) or the whole PDF one page at a time.'],
            ['Save Single or ZIP', 'Save individual images or bundle everything cleanly into one ZIP.']
        ],
        faqs: [
            ['Why does it render one page at a time?', 'Rendering page-by-page and releasing each canvas immediately prevents mobile browsers and low-RAM phones from crashing on large files.']
        ]
    });

    const pdfToTextPage = wrapToolShell({
        badge: 'PDF.js Text Layer Reader',
        title: 'PDF to Text Extractor — Extract Embedded Text Cleanly',
        subtitle: 'Extract selectable text page-by-page directly into copyable plain text or .txt download. Automatically warns when scanned pages contain no embedded text layer.',
        accent: 'blue',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="p2t-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-slate-400 rounded-xl p-6 text-center">
                    <label for="p2t-input" class="cursor-pointer block">
                        <span class="text-4xl block mb-2">📝</span>
                        <span class="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white block">Select or Drop PDF to Extract Text</span>
                        <input id="p2t-input" type="file" accept=".pdf" class="hidden">
                    </label>
                </div>
                <div id="p2t-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                <div id="p2t-status-wrap" class="hidden p-3 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
                    <div class="flex justify-between text-xs font-bold"><span id="p2t-status-text">Reading...</span><button id="btn-p2t-cancel" type="button" class="px-2.5 py-0.5 rounded bg-red-600 text-white">Cancel</button></div>
                    <div class="w-full h-2 bg-blue-100 rounded-full overflow-hidden"><div id="p2t-progress-bar" class="h-full bg-blue-600" style="width:0%"></div></div>
                </div>
                <div id="p2t-workspace" class="hidden space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <p id="p2t-file-meta" class="font-bold text-sm text-slate-900 dark:text-white"></p>
                        <p id="p2t-stats" class="text-xs font-semibold text-slate-500"></p>
                    </div>
                    <div id="p2t-scan-warn" class="hidden p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200 font-semibold"></div>
                    <textarea id="p2t-output" rows="12" readonly class="w-full p-4 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs sm:text-sm font-mono leading-relaxed"></textarea>
                    <div class="flex flex-col sm:flex-row gap-3">
                        <button id="btn-p2t-copy" type="button" class="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-white font-bold text-sm">📋 Copy All Text</button>
                        <button id="btn-p2t-txt" type="button" class="flex-1 min-h-[44px] rounded-xl bg-blue-600 text-white font-bold text-sm">⬇ Download .TXT</button>
                    </div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Load Any Digital PDF', 'PDF.js reads the internal text layer with isEvalSupported: false enabled.'],
            ['Review Scan Notices', 'If any page is an image scan with no text layer, we warn you honestly rather than outputting garbage.'],
            ['Copy or Save TXT', 'Copy straight to clipboard or export a UTF-8 .txt file.']
        ],
        faqs: [
            ['What if my PDF is scanned photos of pages?', 'PDF to Text reads embedded text layers only. For scanned documents or photos, use our Scan to PDF with OCR tool (/scan-to-pdf/).']
        ]
    });

    const protectPdfPage = wrapToolShell({
        badge: 'QPDF AES-256 WebAssembly',
        title: 'Protect PDF — Local AES-256 Password Encryption',
        subtitle: 'Lock sensitive PDFs with an open password and optional printing/copying restrictions directly in your browser using QPDF WebAssembly.',
        accent: 'indigo',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="prot-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-indigo-400 rounded-xl p-6 text-center">
                    <label for="prot-input" class="cursor-pointer block">
                        <span class="text-4xl block mb-2">🔐</span>
                        <span class="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white block">Select or Drop PDF to Encrypt</span>
                        <input id="prot-input" type="file" accept=".pdf" class="hidden">
                    </label>
                </div>
                <div id="prot-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                <div id="prot-workspace" class="hidden space-y-4">
                    <p id="prot-file-meta" class="font-bold text-sm text-slate-900 dark:text-white"></p>
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div><label for="prot-pw" class="block text-xs font-bold mb-1">Document Open Password</label><input id="prot-pw" type="password" placeholder="Enter strong password" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        <div><label for="prot-pw-confirm" class="block text-xs font-bold mb-1">Confirm Password</label><input id="prot-pw-confirm" type="password" placeholder="Re-enter password" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        <div class="sm:col-span-2"><label for="prot-owner-pw" class="block text-xs font-bold mb-1">Owner Permissions Password (optional, auto-derived if blank)</label><input id="prot-owner-pw" type="password" placeholder="Optional separate owner password" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        <label class="flex items-center gap-2 text-xs font-semibold"><input id="prot-allow-print" type="checkbox" checked> Allow Printing</label>
                        <label class="flex items-center gap-2 text-xs font-semibold"><input id="prot-allow-copy" type="checkbox"> Allow Copying Text</label>
                    </div>
                    <button id="btn-prot-run" type="button" class="w-full min-h-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base shadow-md">Encrypt PDF with AES-256</button>
                    <div id="prot-result" class="hidden p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200">
                        <a id="btn-prot-download" class="w-full min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Password-Protected PDF</a>
                    </div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Choose PDF', 'Loads locally without touching any external server.'],
            ['Set Passwords', 'Your password runs strictly inside local QPDF WebAssembly memory.'],
            ['Download AES-256 PDF', 'Open it immediately in any standard PDF viewer using your password.']
        ],
        faqs: [['Can Articlarity recover a lost password?', 'No. Your password never leaves your device, so store it safely.']]
    });

    const unlockPdfPage = wrapToolShell({
        badge: 'QPDF WASM • User Password Required',
        title: 'Unlock PDF — Save an Unencrypted Copy With Your Password',
        subtitle: 'Decrypt a password-protected PDF locally via QPDF WebAssembly using the password you already hold. Does not brute-force or bypass unknown passwords.',
        accent: 'emerald',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="unlk-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-emerald-500 rounded-xl p-6 text-center">
                    <label for="unlk-input" class="cursor-pointer block">
                        <span class="text-4xl block mb-2">🔓</span>
                        <span class="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white block">Select or Drop Protected PDF</span>
                        <input id="unlk-input" type="file" accept=".pdf" class="hidden">
                    </label>
                </div>
                <div id="unlk-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                <div id="unlk-workspace" class="hidden space-y-4">
                    <p id="unlk-file-meta" class="font-bold text-sm text-slate-900 dark:text-white"></p>
                    <div><label for="unlk-pw" class="block text-xs font-bold mb-1">Authorized Document Password</label><input id="unlk-pw" type="password" placeholder="Enter your PDF password" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm"></div>
                    <button id="btn-unlk-run" type="button" class="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base shadow-md">Unlock PDF</button>
                    <div id="unlk-result" class="hidden flex flex-col sm:flex-row gap-3">
                        <a id="btn-unlk-download" class="flex-1 min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Unlocked PDF</a>
                        <button id="btn-unlk-preview" type="button" class="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-white font-bold text-sm">👁 Preview</button>
                    </div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Load Locked PDF', 'Works locally even offline once cached.'],
            ['Enter Your Password', 'Unlocks strictly with your valid user/owner password via QPDF WASM.'],
            ['Save Decrypted Copy', 'Once unlocked, use any Merger, Splitter, or Compressor cleanly.']
        ],
        faqs: [['Can this unlock a PDF if I forgot the password?', 'No. This tool requires the authorized password and never attempts password cracking.']]
    });

    const signPdfPage = wrapToolShell({
        badge: 'Visual Graphical Signature Only (Not CA/PKI)',
        title: 'Sign PDF — Add a Visual Signature Stamp Visually',
        subtitle: 'Draw with touch/mouse, type a signature style, or upload a stamp PNG, tap where to place it on any page (even rotated 90°/180°/270°), and download.',
        accent: 'blue',
        noteHtml: `<div class="mt-3 p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs sm:text-sm text-blue-900 dark:text-blue-200">
            <strong>Important Notice:</strong> This places a <strong>Visual Signature</strong> graphic onto your PDF pages — it is <em>not</em> a cryptographic Certificate Authority (CA / DSC) digital signature.
        </div>`,
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="sign-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-blue-400 rounded-xl p-5 text-center">
                    <label for="sign-input" class="cursor-pointer block">
                        <span class="font-extrabold text-base text-slate-900 dark:text-white block">✍️ Select or Drop PDF to Visually Sign</span>
                        <input id="sign-input" type="file" accept=".pdf" class="hidden">
                    </label>
                </div>
                <div id="sign-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                <div id="sign-workspace" class="hidden grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div class="lg:col-span-5 space-y-4">
                        <p id="sign-file-meta" class="font-bold text-sm text-slate-900 dark:text-white"></p>
                        <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                            <div class="flex gap-2">
                                <button type="button" data-sign-tab="draw" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white">Draw</button>
                                <button type="button" data-sign-tab="type" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700">Type</button>
                                <button type="button" data-sign-tab="upload" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700">Upload PNG</button>
                            </div>
                            <div id="sign-tab-draw" class="space-y-2">
                                <canvas id="sign-pad" width="380" height="140" class="w-full h-36 bg-white border-2 border-dashed border-slate-300 rounded-xl touch-none cursor-crosshair"></canvas>
                                <button id="btn-sign-clear" type="button" class="text-xs font-bold text-rose-600">Clear Pad</button>
                            </div>
                            <div id="sign-tab-type" class="hidden"><input id="sign-type-text" type="text" placeholder="Type full name..." class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                            <div id="sign-tab-upload" class="hidden"><input id="sign-upload-img" type="file" accept="image/*" class="text-xs w-full"></div>
                            <div class="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700">
                                <div><label for="sign-ink" class="block text-xs font-bold mb-1">Ink Color</label><select id="sign-ink" class="w-full min-h-[40px] px-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs"><option value="#0f172a">Black</option><option value="#1d4ed8">Blue Ink</option><option value="#b91c1c">Red Ink</option></select></div>
                                <div><label for="sign-scope" class="block text-xs font-bold mb-1">Apply To</label><select id="sign-scope" class="w-full min-h-[40px] px-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs"><option value="current">Current Page Only</option><option value="all">Every Page</option></select></div>
                            </div>
                            <div><label for="sign-width-pct" class="block text-xs font-bold mb-1">Signature Width (% of Page)</label><input id="sign-width-pct" type="range" min="10" max="45" value="24" class="w-full accent-blue-600"></div>
                        </div>
                        <button id="btn-sign-apply" type="button" class="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-base shadow-md">Stamp Visual Signature &amp; Save</button>
                        <div id="sign-result" class="hidden flex flex-col sm:flex-row gap-3">
                            <a id="btn-sign-download" class="flex-1 min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Signed PDF</a>
                            <button id="btn-sign-preview" type="button" class="flex-1 min-h-[44px] rounded-xl bg-slate-800 text-white font-bold text-sm">👁 Preview</button>
                        </div>
                    </div>
                    <div class="lg:col-span-7 space-y-2">
                        <div class="flex items-center justify-between text-xs font-bold">
                            <span>Tap or click anywhere on the page below to position your stamp:</span>
                            <div class="flex items-center gap-2"><button id="btn-sign-prev-page" type="button" class="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-700">◀</button><span id="sign-page-label">Page 1</span><button id="btn-sign-next-page" type="button" class="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-700">▶</button></div>
                        </div>
                        <div id="sign-stage" class="relative inline-block max-w-full bg-slate-200 dark:bg-slate-900 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700">
                            <canvas id="sign-page-canvas" class="hidden max-w-full h-auto block"></canvas>
                            <div id="sign-marker" class="hidden absolute border-2 border-dashed border-blue-600 bg-blue-50/30 p-1 pointer-events-none"><img id="sign-marker-img" alt="Signature placement" class="w-full h-auto block"></div>
                        </div>
                    </div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Create Signature Stamp', 'Draw with your finger/mouse, type text, or upload an image.'],
            ['Tap Page Position', 'Select exact page placement — coordinates adjust automatically for rotated pages.'],
            ['Save Signed PDF', 'Download locally in one click.']
        ],
        faqs: [['Is this a legal DSC/cryptographic certificate signature?', 'No. This tool adds a visual signature graphic onto pages, ideal for consent forms, receipts, and routine paperwork that accept visual signatures.']]
    });

    const applicationKitPage = wrapToolShell({
        badge: 'Student & Job Form Prep • Photo, Sign & Certificates',
        title: 'Exam & Job Application Kit — Photo, Signature & Certificate Prep in One Screen',
        subtitle: 'Prepare passport photos, clean ink signatures, and merged certificate PDFs matching exact form dimensions and KB caps, with live PASS/FAIL checks and one-click ZIP download.',
        accent: 'emerald',
        noteHtml: `<div class="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            <strong>Verify Notice Requirements (2026 Defaults):</strong> Portal dimension &amp; KB limits change across exam cycles. Use presets as starting templates and adjust Width, Height, Min KB, and Max KB to match your official portal notice.
        </div>`,
        bodyHtml: `
            <div id="appkit-root" class="space-y-6 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <label for="kit-preset" class="block text-xs font-bold text-slate-500 uppercase">Load Editable Form Preset</label>
                        <select id="kit-preset" class="mt-1 min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm font-semibold">
                            <option value="general">Standard Exam (Photo 200x230 20-50KB • Sign 140x60 10-20KB)</option>
                            <option value="ssc">SSC Portal Style (Photo 276x354 20-50KB • Sign 151x76 10-20KB)</option>
                            <option value="upsc">UPSC / Civil Style (Photo &amp; Sign 350x350 20-300KB)</option>
                            <option value="gate">GATE Form Style (Photo 240x320 • Sign 280x80 • PDF 500KB)</option>
                            <option value="passport">Passport / Visa Print (Photo 413x531 ≤300KB)</option>
                        </select>
                    </div>
                    <button id="btn-kit-zip" type="button" disabled class="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm">📦 Download Ready ZIP Bundle</button>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <!-- Slot 1: Photo -->
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                        <h2 class="font-extrabold text-base text-slate-900 dark:text-white">1. Passport Photo</h2>
                        <label class="cursor-pointer min-h-[44px] flex items-center justify-center rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700">📷 Take / Choose Photo<input id="kit-ph-input" type="file" accept="image/*" class="hidden"></label>
                        <div class="grid grid-cols-2 gap-2 text-xs">
                            <div><label class="font-bold">W (px)</label><input id="kit-ph-w" type="number" value="200" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                            <div><label class="font-bold">H (px)</label><input id="kit-ph-h" type="number" value="230" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                            <div><label class="font-bold">Min KB</label><input id="kit-ph-min" type="number" value="20" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                            <div><label class="font-bold">Max KB</label><input id="kit-ph-max" type="number" value="50" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                            <div class="col-span-2"><select id="kit-ph-fmt" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option><option value="image/png">PNG</option></select></div>
                        </div>
                        <img id="kit-ph-preview" alt="Processed photo" class="hidden max-h-40 mx-auto rounded-lg border">
                        <p id="kit-ph-badge" class="text-xs font-semibold text-slate-400"></p>
                        <a id="kit-ph-dl" class="hidden min-h-[40px] flex items-center justify-center rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">⬇ Download Photo</a>
                    </div>

                    <!-- Slot 2: Signature -->
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                        <h2 class="font-extrabold text-base text-slate-900 dark:text-white">2. Signature Stamp</h2>
                        <label class="cursor-pointer min-h-[44px] flex items-center justify-center rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700">✍️ Choose Signature Image<input id="kit-sg-input" type="file" accept="image/*" class="hidden"></label>
                        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer"><input id="kit-sg-clean" type="checkbox" checked> Auto clean paper background to pure white</label>
                        <div class="grid grid-cols-2 gap-2 text-xs">
                            <div><label class="font-bold">W (px)</label><input id="kit-sg-w" type="number" value="140" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                            <div><label class="font-bold">H (px)</label><input id="kit-sg-h" type="number" value="60" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                            <div><label class="font-bold">Min KB</label><input id="kit-sg-min" type="number" value="10" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                            <div><label class="font-bold">Max KB</label><input id="kit-sg-max" type="number" value="20" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                            <div class="col-span-2"><select id="kit-sg-fmt" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option><option value="image/png">PNG</option></select></div>
                        </div>
                        <img id="kit-sg-preview" alt="Processed signature" class="hidden max-h-24 mx-auto rounded border bg-white">
                        <p id="kit-sg-badge" class="text-xs font-semibold text-slate-400"></p>
                        <a id="kit-sg-dl" class="hidden min-h-[40px] flex items-center justify-center rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">⬇ Download Signature</a>
                    </div>

                    <!-- Slot 3: Certificates PDF -->
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                        <h2 class="font-extrabold text-base text-slate-900 dark:text-white">3. Certificates PDF</h2>
                        <label class="cursor-pointer min-h-[44px] flex items-center justify-center rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700">+ Add Marksheets / PDFs<input id="kit-cert-input" type="file" multiple accept=".pdf,image/*" class="hidden"></label>
                        <div><label class="block text-xs font-bold mb-1">Max PDF Size (KB)</label><input id="kit-cert-max" type="number" value="300" class="w-full min-h-[38px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs"></div>
                        <div id="kit-cert-list" class="space-y-1.5 max-h-36 overflow-y-auto"></div>
                        <button id="btn-kit-cert-build" type="button" class="w-full min-h-[42px] rounded-xl bg-emerald-600 text-white text-xs font-extrabold">Build &amp; Fit Certificates PDF</button>
                        <p id="kit-cert-badge" class="text-xs font-semibold text-slate-400"></p>
                        <a id="kit-cert-dl" class="hidden min-h-[40px] flex items-center justify-center rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">⬇ Download Certificates PDF</a>
                    </div>
                </div>

                <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Form Upload Readiness Checklist</h3>
                    <div id="kit-checklist" class="grid grid-cols-1 md:grid-cols-3 gap-2"></div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Pick Preset or Enter Limits', 'Select an exam style preset or type exact Width, Height, Min KB, and Max KB from your official notice.'],
            ['Prepare Photo, Sign & Docs', 'Clean signature backgrounds onto crisp white paper and bundle marksheets into one capped PDF.'],
            ['Verify PASS Checklist & ZIP', 'Confirm every item reads PASS, then download individually or as a single ZIP bundle.']
        ],
        faqs: [
            ['Why can a minimum KB rule show CHECK instead of PASS?', 'Small pixel dimensions like 200x230 may naturally compress smaller than a portal’s minimum KB threshold. Raising max quality or slightly larger scale solves this honestly without corrupt file padding.']
        ]
    });

    const scanToPdfPage = wrapToolShell({
        badge: 'Phone Camera + EN / HI / TE OCR (Tesseract.js)',
        title: 'Scan to PDF with On-Device OCR — English, Hindi & Telugu',
        subtitle: 'Snap or upload note photos on your phone, crop margins, switch between Clean Document B&W or Color, extract & edit OCR text locally, and export a searchable PDF.',
        accent: 'blue',
        noteHtml: `<div class="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            <strong>OCR Honesty Check:</strong> Handwritten notes, dim lighting, or skewed pages lower recognition accuracy. Run OCR on demand (loads ~2–6 MB Tesseract language data once), review and fix mistakes in the editable text box, and check Hindi/Telugu search results directly in your viewer.
        </div>`,
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label class="cursor-pointer min-h-[52px] flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm shadow-sm">
                        📸 Take Camera Scan<input id="scan-cam-input" type="file" accept="image/*" capture="environment" class="hidden">
                    </label>
                    <label class="cursor-pointer min-h-[52px] flex items-center justify-center gap-2 rounded-2xl bg-white dark:bg-slate-800 border-2 border-dashed border-blue-400 text-slate-900 dark:text-white font-bold text-sm">
                        🖼️ Pick Multiple Photos<input id="scan-gal-input" type="file" accept="image/*" multiple class="hidden">
                    </label>
                </div>
                <div id="scan-workspace" class="hidden space-y-5">
                    <div class="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                        <span class="text-xs font-bold">Default Scan Clean-up Filter:</span>
                        <select id="scan-filter-all" class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-semibold">
                            <option value="bw" selected>Document Clean B&amp;W</option>
                            <option value="high-contrast">Crisp Contrast</option>
                            <option value="grayscale">Grayscale</option>
                            <option value="original">Original Color</option>
                        </select>
                    </div>
                    <div id="scan-pages-grid" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"></div>
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div class="flex items-center gap-2">
                                <label for="scan-ocr-lang" class="text-xs font-bold">OCR Language:</label>
                                <select id="scan-ocr-lang" class="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-semibold">
                                    <option value="eng">English (eng)</option>
                                    <option value="hin">Hindi (hin)</option>
                                    <option value="tel">Telugu (tel)</option>
                                </select>
                            </div>
                            <div class="flex gap-2">
                                <button id="btn-scan-ocr" type="button" class="min-h-[40px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold">🔍 Run On-Device OCR</button>
                                <button id="btn-scan-ocr-cancel" type="button" class="hidden min-h-[40px] px-3 rounded-xl bg-red-600 text-white text-xs font-bold">Cancel</button>
                                <button id="btn-scan-txt" type="button" class="min-h-[40px] px-3 rounded-xl bg-slate-700 text-white text-xs font-bold">⬇ .TXT</button>
                            </div>
                        </div>
                        <p id="scan-ocr-status" class="text-xs text-slate-500 dark:text-slate-400">OCR runs only when clicked (single-threaded Tesseract WASM).</p>
                        <textarea id="scan-ocr-text" rows="5" placeholder="Extracted OCR text appears here — edit mistakes before generating searchable PDF..." class="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs"></textarea>
                    </div>
                    <button id="btn-scan-pdf" type="button" class="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-base shadow-md">Build Multi-Page Scanned PDF</button>
                    <p id="scan-pdf-meta" class="text-xs font-bold text-center text-emerald-700 dark:text-emerald-300"></p>
                    <a id="btn-scan-pdf-dl" class="hidden w-full min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Scanned PDF</a>
                </div>
            </div>
        `,
        howToSteps: [
            ['Capture or Import Pages', 'Use your phone camera or pick gallery scans. Rotate, trim borders, and reorder pages.'],
            ['Apply Document Clean-up', 'Flatten shadows with Doc Clean B&W and optionally run on-device Tesseract OCR (EN/HI/TE).'],
            ['Review & Build PDF', 'Fix any handwritten OCR typos, then assemble a clean multi-page PDF.']
        ],
        faqs: [['Does OCR run before I ask for it?', 'No. Tesseract WASM and language traineddata files download only when you click Run On-Device OCR.']]
    });

    const imageStudioPage = wrapToolShell({
        badge: 'Crop • Resize • Rotate • Format Convert',
        title: 'Image Resize, Crop & Format Studio — JPG, PNG & WebP',
        subtitle: 'Drag a crop region or choose 1:1 / 3.5:4.5 passport / signature aspect ratios, resize to exact pixel width/height, rotate, and convert locally.',
        accent: 'amber',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="imgst-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-amber-500 rounded-xl p-6 text-center">
                    <label for="imgst-input" class="cursor-pointer block">
                        <span class="text-4xl block mb-2">📐</span>
                        <span class="font-extrabold text-base text-slate-900 dark:text-white block">Select or Drop Image (JPG, PNG, WebP)</span>
                        <input id="imgst-input" type="file" accept="image/*" class="hidden">
                    </label>
                </div>
                <div id="imgst-workspace" class="hidden grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div class="lg:col-span-7 flex flex-col items-center bg-slate-200/70 dark:bg-slate-900 p-4 rounded-xl">
                        <p class="text-xs text-slate-500 mb-2">Drag across image to customize crop rectangle</p>
                        <canvas id="imgst-canvas" class="max-w-full rounded-lg shadow bg-white touch-none cursor-crosshair"></canvas>
                    </div>
                    <div class="lg:col-span-5 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                        <div>
                            <label for="imgst-aspect" class="block text-xs font-bold mb-1">Crop Preset</label>
                            <select id="imgst-aspect" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm">
                                <option value="free">Full / Free Drag</option>
                                <option value="1:1">1:1 Square</option>
                                <option value="3.5:4.5">3.5:4.5 Passport Photo</option>
                                <option value="140:60">140:60 Signature Box</option>
                                <option value="4:3">4:3 Standard</option>
                                <option value="16:9">16:9 Widescreen</option>
                            </select>
                        </div>
                        <div class="grid grid-cols-2 gap-3">
                            <div><label for="imgst-w" class="block text-xs font-bold mb-1">Width (px)</label><input id="imgst-w" type="number" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                            <div><label for="imgst-h" class="block text-xs font-bold mb-1">Height (px)</label><input id="imgst-h" type="number" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        </div>
                        <label class="flex items-center gap-2 text-xs font-semibold"><input id="imgst-lock" type="checkbox" checked> Lock Aspect Ratio</label>
                        <div class="flex gap-2">
                            <button id="btn-imgst-rotate" type="button" class="flex-1 min-h-[40px] rounded-lg bg-slate-100 dark:bg-slate-700 text-xs font-bold">↻ Rotate 90°</button>
                            <button id="btn-imgst-flip" type="button" class="flex-1 min-h-[40px] rounded-lg bg-slate-100 dark:bg-slate-700 text-xs font-bold">⇄ Flip H</button>
                        </div>
                        <div class="grid grid-cols-2 gap-3">
                            <div><label for="imgst-format" class="block text-xs font-bold mb-1">Output Format</label><select id="imgst-format" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></div>
                            <div><label for="imgst-qual" class="block text-xs font-bold mb-1">Quality %</label><input id="imgst-qual" type="number" value="88" min="10" max="100" class="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm"></div>
                        </div>
                        <button id="btn-imgst-export" type="button" class="w-full min-h-[48px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-sm">Apply Resize &amp; Convert</button>
                        <p id="imgst-meta" class="text-xs font-bold text-slate-600 dark:text-slate-300"></p>
                        <a id="btn-imgst-dl" class="hidden w-full min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Edited Image</a>
                    </div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Crop Visually', 'Pick a preset or drag on the image to frame faces, signatures, or slides cleanly.'],
            ['Resize & Orient', 'Set exact pixel dimensions with Safari-safe canvas clamping (under 16.7M px).'],
            ['Convert Format', 'Export seamlessly as JPG, PNG, or WebP.']
        ],
        faqs: [['Why is output clamped under 16.7 million pixels?', 'Mobile Safari caps HTML canvas area at 16,777,216 pixels; guarding dimensions keeps large exports from failing silently on iPhones.']]
    });

    const assignmentBuilderPage = wrapToolShell({
        badge: 'Cover Page + Mixed Scans + Page Numbers',
        title: 'Assignment Builder — Submission-Ready PDF in One Pass',
        subtitle: 'Combine photos, scanned pages, and PDFs with a formatted academic cover page, automatic page numbers, saved student template, and file-size cap check.',
        accent: 'violet',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                        <h2 class="font-extrabold text-sm uppercase tracking-wider text-slate-400">1. Cover Page Details</h2>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <input id="asg-inst" type="text" placeholder="College / University Name" class="sm:col-span-2 min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                            <input id="asg-course" type="text" placeholder="Course / Subject Code" class="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                            <input id="asg-date" type="date" class="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                            <input id="asg-title" type="text" placeholder="Assignment Title" class="sm:col-span-2 min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                            <input id="asg-student" type="text" placeholder="Student Full Name" class="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                            <input id="asg-roll" type="text" placeholder="Roll / ID Number" class="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                        </div>
                        <div class="space-y-2 pt-2 text-xs font-semibold">
                            <label class="flex items-center gap-2"><input id="asg-cover-cb" type="checkbox" checked> Include Formatted Cover Page</label>
                            <label class="flex items-center gap-2"><input id="asg-nums-cb" type="checkbox" checked> Add Page Numbers (skipping cover page)</label>
                            <label class="flex items-center gap-2"><input id="asg-save-profile" type="checkbox"> Save name &amp; institution locally for future submissions</label>
                        </div>
                    </div>
                    <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                        <h2 class="font-extrabold text-sm uppercase tracking-wider text-slate-400">2. Pages, Scans &amp; PDFs</h2>
                        <label class="cursor-pointer min-h-[44px] flex items-center justify-center rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold">+ Add Photos or PDF Files<input id="asg-input" type="file" multiple accept=".pdf,image/*" class="hidden"></label>
                        <div id="asg-list" class="space-y-2 max-h-44 overflow-y-auto"></div>
                        <div><label for="asg-max-mb" class="block text-xs font-bold mb-1">Portal Max MB Warning Threshold (optional)</label><input id="asg-max-mb" type="number" step="0.5" placeholder="e.g. 5" class="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs"></div>
                    </div>
                </div>
                <div id="asg-warn" class="hidden p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900"></div>
                <button id="btn-asg-build" type="button" class="w-full min-h-[48px] rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-base shadow-md">Build Assignment PDF</button>
                <p id="asg-meta" class="text-xs font-bold text-center text-slate-600 dark:text-slate-300"></p>
                <div class="flex flex-col sm:flex-row gap-3">
                    <a id="btn-asg-dl" class="hidden flex-1 min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Assignment PDF</a>
                    <button id="btn-asg-preview" type="button" class="hidden flex-1 min-h-[44px] rounded-xl bg-slate-800 text-white font-bold text-sm">👁 Preview Output</button>
                </div>
            </div>
        `,
        howToSteps: [
            ['Fill Cover Details', 'Optionally save your college & roll number locally in localStorage so future homework builds in seconds.'],
            ['Drop Photos & PDFs', 'Mix lab photos with typed PDF sections and arrange order cleanly.'],
            ['Export Ready PDF', 'Generates cover page, appends pages, stamps page numbers, and checks size limits.']
        ],
        faqs: [['Does saving my student profile send anything to a server?', 'No — it saves solely inside your browser’s localStorage on this device.']]
    });

    const redactPdfPage = wrapToolShell({
        badge: 'True Permanent Flattening + Verification',
        title: 'Secure PDF Redactor — Permanently Remove Sensitive Information',
        subtitle: 'Drag opaque black boxes over private info or highlight matching emails/IDs, rebuild every page as flattened imagery without bookmarks/annotations/XMP, and verify zero text remains.',
        accent: 'rose',
        noteHtml: `<div class="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            <strong>Important Limits:</strong> Permanent redaction flattens pages into images (removing selectable text). Automated keyword/pattern search inspects embedded text only — it cannot detect words inside scanned photos, so inspect every page visually.
        </div>`,
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <label class="cursor-pointer block bg-white dark:bg-slate-800 border-2 border-dashed border-rose-400 rounded-xl p-5 text-center">
                    <span class="font-extrabold text-base text-slate-900 dark:text-white block">🕶️ Select PDF to Redact</span>
                    <input id="red-input" type="file" accept=".pdf" class="hidden">
                </label>
                <div id="red-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold"></div>
                <div id="red-workspace" class="hidden space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                        <div class="flex items-center gap-2">
                            <input id="red-search" type="text" placeholder="Auto-box keyword/email/phone..." class="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs">
                            <button id="btn-red-find" type="button" class="min-h-[40px] px-3 rounded-lg bg-slate-800 text-white text-xs font-bold">Auto-Box Text</button>
                            <button id="btn-red-undo" type="button" class="min-h-[40px] px-3 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold">Undo Box</button>
                        </div>
                        <div class="flex items-center gap-2 text-xs font-bold">
                            <button id="btn-red-prev" type="button" class="px-2.5 py-1.5 rounded bg-slate-200 dark:bg-slate-700">◀</button>
                            <span id="red-page-lbl">Page 1</span>
                            <button id="btn-red-next" type="button" class="px-2.5 py-1.5 rounded bg-slate-200 dark:bg-slate-700">▶</button>
                        </div>
                    </div>
                    <div id="red-stage" class="relative inline-block max-w-full border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-200">
                        <canvas id="red-canvas" class="max-w-full h-auto block"></canvas>
                        <canvas id="red-overlay" class="absolute inset-0 w-full h-full touch-none cursor-crosshair"></canvas>
                    </div>
                    <button id="btn-red-apply" type="button" class="w-full min-h-[48px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-base shadow-md">Apply Permanent Redaction, Scrub XMP &amp; Verify</button>
                    <div id="red-verify" class="hidden p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs font-bold text-emerald-800 dark:text-emerald-200"></div>
                    <a id="btn-red-dl" class="hidden w-full min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Permanently Redacted PDF</a>
                </div>
            </div>
        `,
        howToSteps: [
            ['Mark Sensitive Regions', 'Drag black boxes on any page or search text strings directly.'],
            ['Flatten & Strip Clean', 'Converts pages into flattened imagery with zero hidden text, form data, or XMP metadata.'],
            ['Verify Output', 'Tool re-reads the output PDF to confirm 0 extractable characters remain.']
        ],
        faqs: [['Why does simply drawing black shapes with standard PDF editors leak secrets?', 'Drawing a vector rectangle leaves the underlying selectable text intact in the PDF stream. Flattening guarantees nothing remains under the black boxes.']]
    });

    const recipesPage = wrapToolShell({
        badge: 'Multi-Step Automation + JSON Save',
        title: 'PDF Workflow Recipes — Chain Common Tasks in One Click',
        subtitle: 'Run repeated multi-step pipelines (Rotate -> Number -> Watermark -> Lossless Compress -> Strip Metadata) locally and export/import recipes cleanly.',
        accent: 'indigo',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap gap-2">
                        <button type="button" data-rcp-preset="safe-share" class="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">Preset: Safe Share (Watermark + Scrub + Pack)</button>
                        <button type="button" data-rcp-preset="submission" class="px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold">Preset: Clean Thesis (Number + Scrub + Pack)</button>
                    </div>
                    <div class="flex gap-2">
                        <button id="btn-rcp-export-json" type="button" class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-bold">Export Recipe .JSON</button>
                        <label class="cursor-pointer px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-bold">Import .JSON<input id="rcp-import-json" type="file" accept=".json" class="hidden"></label>
                    </div>
                </div>
                <label class="cursor-pointer block bg-white dark:bg-slate-800 border-2 border-dashed border-indigo-400 rounded-xl p-5 text-center">
                    <span class="font-extrabold text-base text-slate-900 dark:text-white block">⚡ Choose PDF to Run Pipeline On</span>
                    <input id="rcp-input" type="file" accept=".pdf" class="hidden">
                </label>
                <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div><label class="font-bold block mb-1">1. Rotate Pages</label><select id="rcp-rot" class="w-full min-h-[40px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"><option value="0">No rotation</option><option value="90">+90° CW</option><option value="180">180°</option><option value="270">+270°</option></select></div>
                    <label class="flex items-center gap-2 font-bold"><input id="rcp-num-on" type="checkbox"> 2. Add Bottom-Center Page Numbers</label>
                    <div><label class="font-bold block mb-1">3. Watermark Text (blank = skip)</label><input id="rcp-wm-text" type="text" placeholder="e.g. DRAFT" class="w-full min-h-[40px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"></div>
                    <label class="flex items-center gap-2 font-bold"><input id="rcp-cmp-on" type="checkbox" checked> 4. Lossless Stream Compression</label>
                    <label class="flex items-center gap-2 font-bold"><input id="rcp-meta-on" type="checkbox" checked> 5. Scrub Info + XMP Metadata</label>
                </div>
                <p id="rcp-status" class="text-xs font-bold text-slate-600 dark:text-slate-300"></p>
                <button id="btn-rcp-run" type="button" class="w-full min-h-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base shadow-md">Run Workflow Recipe</button>
                <a id="btn-rcp-dl" class="hidden w-full min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">⬇ Download Processed PDF</a>
            </div>
        `,
        howToSteps: [
            ['Pick or Customize Pipeline', 'Enable the exact sequence you repeat regularly or load a preset.'],
            ['Drop Your File', 'One local run executes every step sequentially without downloading/re-uploading.'],
            ['Save JSON Recipe', 'Export a tiny config JSON to reuse identical settings next week.']
        ],
        faqs: [['Why save recipes as JSON?', 'Exported recipes contain your configuration rules only (no document bytes) so you can replay consistent workflows effortlessly.']]
    });

    const converterHubPage = wrapToolShell({
        badge: 'Drop Any File • Sanitized DOCX Preview',
        title: 'Universal Converter Hub — Drop a File, See Instant Matching Conversions',
        subtitle: 'Drop any PDF, PowerPoint deck, image, Word (.docx), or Jupyter notebook (.ipynb) to view only the client-side conversions tailored for that file.',
        accent: 'cyan',
        bodyHtml: `
            <div class="space-y-5 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="conv-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-cyan-500 rounded-2xl p-7 text-center">
                    <label for="conv-input" class="cursor-pointer block">
                        <span class="text-4xl block mb-2">🔀</span>
                        <span class="font-extrabold text-lg text-slate-900 dark:text-white block">Drop or Pick Any Supported File</span>
                        <span class="text-xs text-slate-500 dark:text-slate-400 block mt-1">PDF, DOCX, PPT/PPTX, JPG, PNG, WebP, IPYNB</span>
                        <input id="conv-input" type="file" class="hidden" accept=".pdf,.docx,.ppt,.pptx,.ppsx,.png,.jpg,.jpeg,.webp,.ipynb,.txt">
                    </label>
                </div>
                <div id="conv-panel" class="hidden space-y-4">
                    <p id="conv-meta" class="font-bold text-sm text-slate-900 dark:text-white"></p>
                    <div id="conv-docx-preview" class="hidden bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-xs font-bold text-amber-700 dark:text-amber-300">Word (.docx) Safe Sanitized HTML Preview (Complex tables/borders may differ when printed to PDF)</span>
                            <button id="btn-conv-docx-print" type="button" class="min-h-[38px] px-4 rounded-lg bg-cyan-600 text-white text-xs font-bold">🖨 Print / Save as PDF</button>
                        </div>
                        <div id="conv-docx-html" class="max-h-72 overflow-y-auto p-3 rounded-lg bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm prose dark:prose-invert max-w-none"></div>
                    </div>
                    <div id="conv-actions" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"></div>
                </div>
            </div>
        `,
        howToSteps: [
            ['Drop Any File', 'Our local router inspects your file extension and byte header without any server upload.'],
            ['See Only Relevant Actions', 'Avoid sifting through menus — open the matching converter with your file pre-loaded.'],
            ['Sanitized Word Output', 'DOCX conversion sanitizes Mammoth HTML with DOMPurify before browser rendering or PDF print.']
        ],
        faqs: [['Why does Word to PDF note that table borders may vary?', 'Browser DOCX rendering converts via sanitized HTML via Mammoth, so fixed page breaks or complex Excel tables can differ slightly from desktop Word.']]
    });

    const pdfToWordPage = wrapToolShell({
        badge: 'Web Worker • Tesseract OCR • Free Client-Side .DOCX',
        title: 'PDF to Word Converter (.DOCX) — Free, Editable Layout & Scanned OCR',
        subtitle: 'Convert PDF files to editable Microsoft Word (.docx) documents directly inside your browser using background Web Workers. Keeps paragraphs, headings, bold/italic formatting, merged tables, images, clickable links, portrait/landscape orientation, and scanned pages via private on-device OCR — with no login, no server upload, and no file-size queue.',
        accent: 'blue',
        noteHtml: `<nav aria-label="Breadcrumb" class="mt-2 mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
            <a href="/" data-route="/" class="hover:text-blue-600 dark:hover:text-blue-400">Home</a>
            <span aria-hidden="true">/</span>
            <a href="/pdf-tools/" data-route="/pdf-tools/" class="hover:text-blue-600 dark:hover:text-blue-400">PDF Tools Hub</a>
            <span aria-hidden="true">/</span>
            <span class="text-slate-800 dark:text-slate-200 font-bold" aria-current="page">PDF to Word (.docx)</span>
        </nav>
        <div class="mt-2 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <strong>Honest Output Advisory:</strong> PDFs store characters by fixed coordinates rather than flowing word-processor paragraphs. Multi-column magazine spreads, complex mathematical formulas, or blurry handwritten notes may need light adjustments inside Word or Google Docs. Everything runs 100% locally in your browser with zero uploads.
        </div>`,
        bodyHtml: `
            <style>
                @keyframes p2w-shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
                .p2w-progress-anim {
                    background: linear-gradient(90deg, #2563eb 0%, #60a5fa 50%, #2563eb 100%);
                    background-size: 200% 100%;
                    animation: p2w-shimmer 1.8s linear infinite;
                }
                .ad_unit_p2w {
                    display: inline-block;
                    width: 250px;
                    height: 250px;
                    min-height: 250px;
                }
                @media (min-width: 360px) {
                    .ad_unit_p2w { width: 300px; height: 250px; min-height: 250px; }
                }
                @media (min-width: 400px) {
                    .ad_unit_p2w { width: 336px; height: 280px; min-height: 280px; }
                }
                @media (min-width: 800px) {
                    .ad_unit_p2w { width: 728px; height: 90px; min-height: 90px; }
                }
                @media (prefers-reduced-motion: reduce) { .p2w-progress-anim { animation: none; } }
            </style>

            <div class="space-y-6 bg-slate-50 dark:bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div id="p2w-dropzone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-blue-400 dark:border-blue-600 rounded-2xl p-6 sm:p-8 text-center transition-all duration-200">
                    <label for="p2w-input" class="cursor-pointer block">
                        <span class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-3xl mb-3 shadow-sm">📝</span>
                        <span class="font-extrabold text-base sm:text-xl text-slate-900 dark:text-white block">Drop PDF Files Here or Tap to Select</span>
                        <span class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 block mt-1.5">Single or multi-file batch • Digital &amp; scanned PDFs • Non-blocking Web Worker</span>
                        <input id="p2w-input" type="file" accept=".pdf,application/pdf" multiple class="hidden">
                    </label>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div class="lg:col-span-2 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                        <div>
                            <span class="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2">Conversion Engine Mode</span>
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <label class="cursor-pointer p-3 rounded-xl border border-slate-200 dark:border-slate-700 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50/70 dark:has-[:checked]:bg-blue-950/30 min-h-[44px] flex items-start gap-2.5">
                                    <input type="radio" name="p2w-mode" value="auto" checked class="mt-1 accent-blue-600">
                                    <span>
                                        <strong class="block text-xs sm:text-sm text-slate-900 dark:text-white">Smart Hybrid</strong>
                                        <span class="block text-[11px] text-slate-500 dark:text-slate-400">Digital layout + auto OCR on scans</span>
                                    </span>
                                </label>
                                <label class="cursor-pointer p-3 rounded-xl border border-slate-200 dark:border-slate-700 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50/70 dark:has-[:checked]:bg-blue-950/30 min-h-[44px] flex items-start gap-2.5">
                                    <input type="radio" name="p2w-mode" value="digital" class="mt-1 accent-blue-600">
                                    <span>
                                        <strong class="block text-xs sm:text-sm text-slate-900 dark:text-white">Editable Flow</strong>
                                        <span class="block text-[11px] text-slate-500 dark:text-slate-400">Fast native text &amp; formatting only</span>
                                    </span>
                                </label>
                                <label class="cursor-pointer p-3 rounded-xl border border-slate-200 dark:border-slate-700 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50/70 dark:has-[:checked]:bg-blue-950/30 min-h-[44px] flex items-start gap-2.5">
                                    <input type="radio" name="p2w-mode" value="ocr" class="mt-1 accent-blue-600">
                                    <span>
                                        <strong class="block text-xs sm:text-sm text-slate-900 dark:text-white">Force Scan OCR</strong>
                                        <span class="block text-[11px] text-slate-500 dark:text-slate-400">Tesseract OCR on every page</span>
                                    </span>
                                </label>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div>
                                <label for="p2w-ocr-lang" class="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">OCR Language (Scanned Pages)</label>
                                <select id="p2w-ocr-lang" class="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm font-semibold">
                                    <option value="eng">English (eng)</option>
                                    <option value="eng+hin">English + Hindi (eng+hin)</option>
                                    <option value="eng+tel">English + Telugu (eng+tel)</option>
                                    <option value="hin">Hindi (hin)</option>
                                    <option value="tel">Telugu (tel)</option>
                                </select>
                            </div>
                            <div>
                                <label for="p2w-page-range" class="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">Page Range</label>
                                <input id="p2w-page-range" type="text" value="all" placeholder="all, odd, even, or 1-5, 8" class="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm font-mono">
                            </div>
                        </div>
                    </div>

                    <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                        <span class="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">Reconstruction &amp; Cleanup</span>
                        <label class="flex items-center gap-2.5 min-h-[36px] cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                            <input id="p2w-opt-images" type="checkbox" checked class="w-4 h-4 accent-blue-600">
                            <span>Preserve embedded images</span>
                        </label>
                        <label class="flex items-center gap-2.5 min-h-[36px] cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                            <input id="p2w-opt-tables" type="checkbox" checked class="w-4 h-4 accent-blue-600">
                            <span>Rebuild tables (colspan/rowspan)</span>
                        </label>
                        <label class="flex items-center gap-2.5 min-h-[36px] cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                            <input id="p2w-opt-watermarks" type="checkbox" checked class="w-4 h-4 accent-blue-600">
                            <span>Strip diagonal watermarks (e.g. DRAFT)</span>
                        </label>
                        <label class="flex items-center gap-2.5 min-h-[36px] cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                            <input id="p2w-opt-highlight" type="checkbox" checked class="w-4 h-4 accent-blue-600">
                            <span>Highlight uncertain OCR words yellow</span>
                        </label>
                        <label class="flex items-center gap-2.5 min-h-[36px] cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                            <input id="p2w-opt-autoclean" type="checkbox" checked class="w-4 h-4 accent-blue-600">
                            <span>Auto-purge source PDF after download</span>
                        </label>
                    </div>
                </div>

                <p id="p2w-error" class="hidden p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-200"></p>

                <div id="p2w-queue-wrap" class="hidden space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <p id="p2w-queue-summary" class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white"></p>
                        <div class="flex flex-wrap gap-2">
                            <button id="btn-p2w-add-more" type="button" class="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-xs font-bold">+ Add PDFs</button>
                            <button id="btn-p2w-clear-all" type="button" class="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-xs font-bold">Purge All Memory</button>
                        </div>
                    </div>

                    <div id="p2w-queue-list" class="space-y-2.5"></div>

                    <div id="p2w-progress-wrap" class="hidden p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                        <div class="flex justify-between items-center text-xs font-bold">
                            <span id="p2w-progress-text" class="text-slate-700 dark:text-slate-200">Preparing worker…</span>
                            <span id="p2w-progress-pct" class="font-mono text-blue-600 dark:text-blue-400">0%</span>
                        </div>
                        <div class="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div id="p2w-progress-bar" class="h-full p2w-progress-anim transition-all duration-200" style="width:0%"></div>
                        </div>
                    </div>

                    <div class="flex flex-col sm:flex-row gap-3">
                        <button id="btn-p2w-convert" type="button" class="flex-1 min-h-[48px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-extrabold text-sm sm:text-base shadow-md transition-all">Convert to Editable Word (.docx)</button>
                        <button id="btn-p2w-cancel" type="button" class="hidden min-h-[48px] px-6 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm shadow-md">Cancel Worker</button>
                        <button id="btn-p2w-dl-zip" type="button" class="hidden min-h-[48px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md">⬇ Download Batch (.ZIP)</button>
                    </div>
                </div>

                <div class="flex items-center justify-between gap-2 pt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>🛡️ Local cleanup status: <span id="p2w-cleanup-badge" class="text-slate-700 dark:text-slate-200">0 B source buffer held in memory</span></span>
                </div>

                <div id="p2w-preview-panel" class="hidden bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
                        <div class="flex gap-2" role="tablist" aria-label="Document Preview Tabs">
                            <button id="p2w-tab-original" type="button" role="tab" aria-selected="true" class="px-3.5 py-2 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-sm">Original PDF Preview</button>
                            <button id="p2w-tab-docx" type="button" role="tab" aria-selected="false" class="px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">Converted Word Preview</button>
                        </div>
                        <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Inspect before downloading</span>
                    </div>

                    <div id="p2w-pane-original" class="space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span id="p2w-orig-meta" class="text-xs font-bold text-slate-700 dark:text-slate-200"></span>
                            <div class="flex items-center gap-2">
                                <button id="p2w-orig-prev" type="button" class="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs font-bold disabled:opacity-40">← Prev</button>
                                <span id="p2w-orig-page-lbl" class="text-xs font-mono text-slate-600 dark:text-slate-300">Page 1</span>
                                <button id="p2w-orig-next" type="button" class="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs font-bold disabled:opacity-40">Next →</button>
                            </div>
                        </div>
                        <div class="flex justify-center bg-slate-100 dark:bg-slate-900 rounded-xl p-3 overflow-auto max-h-[540px]">
                            <canvas id="p2w-orig-canvas" class="max-w-full h-auto shadow-md rounded bg-white"></canvas>
                        </div>
                    </div>

                    <div id="p2w-pane-docx" class="hidden space-y-4">
                        <div id="p2w-report-box" class="grid grid-cols-3 sm:grid-cols-6 gap-2"></div>
                        <div id="p2w-warnings-box" class="hidden space-y-2"></div>
                        <div id="p2w-docx-preview-body" class="p-4 sm:p-6 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 max-h-[520px] overflow-y-auto shadow-inner"></div>
                    </div>
                </div>
            </div>

            <aside id="p2w-ad-slot-1" class="p2w-ad-slot my-12 py-4 border-y border-slate-200 dark:border-slate-700 flex flex-col items-center text-center" aria-label="Advertisements">
                <p class="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">Advertisements</p>
                <div class="p2w-ad-box ad_unit_p2w flex items-center justify-center rounded-xl overflow-hidden">
                    <ins class="adsbygoogle ad_unit_p2w"
                         data-ad-client="ca-pub-1901141379807985"
                         data-ad-slot="6114829581"></ins>
                </div>
            </aside>

            <section class="mt-8 space-y-8" aria-label="PDF to Word Conversion Guide">
                <div>
                    <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Why Convert PDF to Editable Word (.DOCX) Without Uploading Files?</h2>
                    <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        Conventional online PDF to Word converters upload resumes, contracts, academic manuscripts, and tax forms to remote cloud servers before mailing back a download link. Articlarity processes the entire conversion locally inside your browser using a dedicated <strong>Web Worker</strong>, <strong>PDF.js</strong>, optional <strong>Tesseract.js WebAssembly OCR</strong>, and a native <strong>OpenXML (.docx) packager</strong>. Sensitive student assignments, HR resumes, bank statements, and client agreements remain strictly inside your device memory and can be cleared in one click right after downloading.
                    </p>
                </div>

                <div>
                    <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mb-3">Popular Workflows &amp; Real-World Uses</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-sm">
                        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                            <h3 class="font-bold text-slate-900 dark:text-white mb-1">Resume &amp; CV Updating</h3>
                            <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Converts right-aligned employment dates and company titles cleanly using Word tab stops instead of broken spaces, keeping bold headings editable.</p>
                        </div>
                        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                            <h3 class="font-bold text-slate-900 dark:text-white mb-1">Scanned Lecture Notes (OCR)</h3>
                            <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Turns photographed textbooks, printed handouts, and image-only PDFs into editable Word files in English, Hindi, or Telugu with uncertain words highlighted yellow.</p>
                        </div>
                        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                            <h3 class="font-bold text-slate-900 dark:text-white mb-1">Invoices, Reports &amp; Data Tables</h3>
                            <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Detects bordered rows, columns, colspan headers, and rowspan tall cells to rebuild native Word tables ready for Microsoft Word or Google Docs editing.</p>
                        </div>
                        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                            <h3 class="font-bold text-slate-900 dark:text-white mb-1">Research Papers &amp; Equations</h3>
                            <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Preserves inline superscript citations, subscripts like H<sub>2</sub>O and E=mc<sup>2</sup>, external HTTPS/mailto links, and UTF-8 scientific or multilingual glyphs.</p>
                        </div>
                        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                            <h3 class="font-bold text-slate-900 dark:text-white mb-1">Contracts &amp; Watermarked Drafts</h3>
                            <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Optionally omits tilted diagonal stamp text such as <em>DRAFT</em> or <em>CONFIDENTIAL</em> so clauses convert cleanly without overlapping overlay characters.</p>
                        </div>
                        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                            <h3 class="font-bold text-slate-900 dark:text-white mb-1">Batch Archive Conversion</h3>
                            <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Select multiple PDF files together, preview each document on canvas, convert sequentially in the background worker, and download all .docx files in one .ZIP.</p>
                        </div>
                    </div>
                </div>

                <div>
                    <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mb-3">What Elements Transfer Into Microsoft Word (.DOCX)?</h2>
                    <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                        <table class="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                                <tr class="bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700">
                                    <th class="p-3 font-extrabold">PDF Element</th>
                                    <th class="p-3 font-extrabold">How Articlarity Rebuilds It</th>
                                    <th class="p-3 font-extrabold">Word / Docs Compatibility Notes</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-200 dark:divide-slate-700 text-slate-600 dark:text-slate-300">
                                <tr><td class="p-3 font-bold text-slate-900 dark:text-white">Headings &amp; Paragraphs</td><td class="p-3">Infers document body font size and assigns Heading 1–3, Normal, Justified, Center, and Right alignment.</td><td class="p-3">Compatible with Word Navigation Pane and auto Table of Contents.</td></tr>
                                <tr><td class="p-3 font-bold text-slate-900 dark:text-white">Tables &amp; Merged Cells</td><td class="p-3">Detects vector grid borders (plus aligned OCR columns) and emits native Word <code>w:gridSpan</code> and <code>w:vMerge</code> cells.</td><td class="p-3">Borderless multi-line complex grids may need manual column width tweaks.</td></tr>
                                <tr><td class="p-3 font-bold text-slate-900 dark:text-white">Split Lines &amp; Resumes</td><td class="p-3">Converts wide single-baseline horizontal gaps into right-aligned Word <code>&lt;w:tab/&gt;</code> stops.</td><td class="p-3">Keeps dates and titles aligned cleanly as you edit role text.</td></tr>
                                <tr><td class="p-3 font-bold text-slate-900 dark:text-white">Images &amp; Diagrams</td><td class="p-3">Extracts inline raster figures into <code>word/media/*.png</code> scaled to printable width.</td><td class="p-3">Full-page scanner backdrops are omitted in OCR mode to avoid duplicate photos.</td></tr>
                                <tr><td class="p-3 font-bold text-slate-900 dark:text-white">Links &amp; Inline Formatting</td><td class="p-3">Transfers clickable HTTPS/mailto URLs, bold, italic, monospace, superscripts, and subscripts.</td><td class="p-3">External links remain clickable in Word, LibreOffice Writer, and Google Docs.</td></tr>
                                <tr><td class="p-3 font-bold text-slate-900 dark:text-white">Scanned PDF Pages</td><td class="p-3">Runs client-side Tesseract OCR with speck filtering, baseline font sizing, and optional yellow highlights under 65% confidence.</td><td class="p-3">Use Force Scan OCR for PDFs with garbled custom font encodings.</td></tr>
                                <tr><td class="p-3 font-bold text-slate-900 dark:text-white">Portrait &amp; Landscape Mix</td><td class="p-3">Emits per-page geometry sections (<code>w:orient="landscape"</code>) whenever orientation changes.</td><td class="p-3">Preserves wide spreadsheets and wide charts inside upright packets.</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
                        <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Choosing Smart Hybrid vs. Editable Flow vs. OCR</h2>
                        <ul class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-1.5 list-disc pl-5">
                            <li><strong>Smart Hybrid (Default):</strong> Uses clean digital text extraction whenever selectable characters exist, and invokes Tesseract OCR automatically only on image-only scanned pages.</li>
                            <li><strong>Editable Flow:</strong> Skips OCR entirely for fastest conversion on native Word-exported, browser-printed, or LaTeX PDFs.</li>
                            <li><strong>Force Scan OCR:</strong> Rasterizes every page first inside Safari memory caps and runs OCR — ideal if copying text from a PDF gives scrambled symbols due to missing Unicode ToUnicode maps.</li>
                        </ul>
                    </div>
                    <div class="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
                        <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Troubleshooting Quick Fixes</h2>
                        <ul class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-1.5 list-disc pl-5">
                            <li><strong>Password-Locked PDF:</strong> Encrypted files are rejected safely instead of outputting blank pages; unlock your file first on <a href="/unlock-pdf/" data-route="/unlock-pdf/" class="text-blue-600 dark:text-blue-400 font-semibold hover:underline">Unlock PDF</a> using your known password.</li>
                            <li><strong>Need Specific Pages Only:</strong> Enter ranges like <code>1-4, 8</code> or extract subsets beforehand with <a href="/pdf-splitter/" data-route="/pdf-splitter/" class="text-blue-600 dark:text-blue-400 font-semibold hover:underline">Split Files</a>.</li>
                            <li><strong>Wrong-Way Rotated Scans:</strong> Rotate sideways pages upright using <a href="/rotate-pdf/" data-route="/rotate-pdf/" class="text-blue-600 dark:text-blue-400 font-semibold hover:underline">Rotate PDF</a> before running OCR for highest accuracy.</li>
                        </ul>
                    </div>
                </div>
            </section>

            <aside id="p2w-ad-slot-2" class="p2w-ad-slot my-12 py-4 border-y border-slate-200 dark:border-slate-700 flex flex-col items-center text-center" aria-label="Advertisements">
                <p class="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">Advertisements</p>
                <div class="p2w-ad-box ad_unit_p2w flex items-center justify-center rounded-xl overflow-hidden">
                    <ins class="adsbygoogle ad_unit_p2w"
                         data-ad-client="ca-pub-1901141379807985"
                         data-ad-slot="8886277242"></ins>
                </div>
            </aside>
        `,
        howToSteps: [
            ['Drop Single or Multiple PDFs', 'Add one PDF or a batch folder, inspect any page live on the PDF canvas previewer, and optionally enter custom page ranges.'],
            ['Web Worker Layout + Local OCR Pass', 'Our background worker reconstructs headings, merged tables, images, hyperlinks, and runs Tesseract OCR on scanned pages without lagging your device.'],
            ['Review & Download Editable .DOCX', 'Inspect the Word preview and 11-metric audit, download individual .docx files or a batch .zip, and auto-purge source PDF bytes from memory.']
        ],
        faqs: [
            ['Is this PDF to Word converter completely free without file limits or login?', 'Yes. Articlarity is 100% free with no account, daily quota, or branded watermark stamped onto your output .docx files. AdSense supports free hosting.'],
            ['Are my PDF documents uploaded to an external server during conversion?', 'Never. All PDF extraction, OpenXML (.docx) building, and Tesseract OCR run inside a local Web Worker on your own browser memory with zero document uploads.'],
            ['Can I open the converted .docx in Microsoft Word, Google Docs, and LibreOffice?', 'Yes. The converter generates a standards-compliant ECMA-376 OpenXML (.docx) package containing valid relationships, document XML, styles, numbering lists, and PNG media assets.'],
            ['Does it work on scanned PDFs with zero selectable text?', 'Yes. In Smart Hybrid (default) or Force Scan OCR mode, scanned pages are enhanced for contrast and read locally by Tesseract OCR in English, Hindi, or Telugu.'],
            ['Why are some OCR words highlighted in yellow inside my Word file?', 'Tokens recognized below 65% OCR confidence are highlighted yellow so you can proofread and correct uncertain spellings quickly rather than missing silent typos.'],
            ['How are diagonal watermarks like DRAFT handled?', 'Diagonal rotated watermark text (over 12 degrees) is omitted by default so stamps do not break reading flow, and the conversion audit reports any stripped watermark items clearly.'],
            ['Can it preserve tables with merged cells, hyperlinks, and landscape pages?', 'Yes. Vector table borders with colspan and rowspan reconstruct as Word tables with gridSpan and vMerge, web/mailto annotations transfer cleanly, and landscape pages emit distinct Word orientation sections.'],
            ['How do I convert multiple large PDFs safely on a phone?', 'Processing runs page-by-page inside a worker with Safari pixel caps, cancellation support, and auto-cleanup after download. Use Page Range (e.g. 1-10) on multi-hundred-page scans on low-RAM phones.']
        ]
    });

    global.ArticlarityPageTemplates = {
        pdfHubPage,
        compressPdfPage,
        pageNumberPage,
        watermarkPage,
        rotatePdfPage,
        removeMetadataPage,
        pdfToImagesPage,
        pdfToTextPage,
        pdfToWordPage,
        protectPdfPage,
        unlockPdfPage,
        signPdfPage,
        applicationKitPage,
        scanToPdfPage,
        imageStudioPage,
        assignmentBuilderPage,
        redactPdfPage,
        recipesPage,
        converterHubPage
    };
})(typeof window !== 'undefined' ? window : globalThis);
