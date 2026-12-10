/**
 * Articlarity Single Tool Registry
 * One shared catalog powering:
 *  1. Home Page tool cards
 *  2. PDF Hub (/pdf-tools/) search, filters, and Drop-Any-File smart router
 *  3. Related Tools strips across every tool page
 *  4. Privacy classification (local client-side vs user-key Gemini API)
 */
(function (global) {
    'use strict';

    const ARTICLARITY_TOOLS = [
        {
            id: 'pdf-tools',
            path: '/pdf-tools/',
            category: 'pdf',
            isHub: true,
            title: 'PDF Tools Hub',
            shortTitle: 'PDF Hub',
            icon: '🧭',
            badge: 'All-in-One Hub',
            badgeTone: 'blue',
            processingType: 'local',
            shortDesc: 'Search every private, client-side PDF tool or drop any PDF, PPT/PPTX, image, or DOCX to route straight to the right workspace.',
            keywords: ['pdf hub', 'all pdf tools', 'pdf suite', 'offline pdf', 'drop file'],
            accepts: ['.pdf', '.ppt', '.pptx', '.ppsx', '.png', '.jpg', '.jpeg', '.webp', '.docx'],
            relatedIds: ['file-merger', 'compress-pdf', 'pdf-splitter', 'pdf-arranger']
        },
        {
            id: 'file-merger',
            path: '/file-merger/',
            category: 'pdf',
            title: 'Universal File Merger',
            shortTitle: 'Merge PDF & PPTX',
            icon: '🗂️',
            badge: 'PDF, PPT/PPTX, DOCX',
            badgeTone: 'blue',
            processingType: 'local',
            shortDesc: 'Combine PDFs, PowerPoint decks (.pptx/.ppt), Word (.docx), and images locally into one unified PDF or PPTX.',
            keywords: ['merge pdf', 'combine pdf', 'ppt to pdf', 'pptx merger', 'docx to pdf', 'join files'],
            accepts: ['.pdf', '.pptx', '.ppt', '.ppsx', '.docx', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.txt', '.md'],
            relatedIds: ['pdf-splitter', 'pdf-arranger', 'compress-pdf', 'img-to-pdf']
        },
        {
            id: 'pdf-splitter',
            path: '/pdf-splitter/',
            category: 'pdf',
            title: 'PDF & File Splitter',
            shortTitle: 'Split PDF & Decks',
            icon: '✂️',
            badge: 'Ranges & Batch ZIP',
            badgeTone: 'indigo',
            processingType: 'local',
            shortDesc: 'Extract page ranges, split every N pages, hit target MB limits, or split PPTX/PPT decks cleanly in your browser.',
            keywords: ['split pdf', 'extract pages', 'cut pdf', 'split pptx', 'separate pages', 'zip export'],
            accepts: ['.pdf', '.pptx', '.ppt', '.ppsx', '.docx', '.png', '.jpg', '.jpeg', '.webp'],
            relatedIds: ['file-merger', 'pdf-arranger', 'rotate-pdf', 'compress-pdf']
        },
        {
            id: 'pdf-arranger',
            path: '/pdf-arranger/',
            category: 'pdf',
            title: 'PDF & PPTX Arranger',
            shortTitle: 'Arrange & Reorder',
            icon: '📑',
            badge: 'Lossless PPTX',
            badgeTone: 'emerald',
            processingType: 'local',
            shortDesc: 'Drag, reorder, rotate, duplicate, or delete PDF pages and PowerPoint slides visually with undo/redo and lossless PPTX export.',
            keywords: ['arrange pdf', 'reorder pages', 'delete pages', 'reorder slides', 'pptx arranger', 'rotate pages'],
            accepts: ['.pdf', '.pptx', '.ppt', '.ppsx'],
            relatedIds: ['file-merger', 'pdf-splitter', 'rotate-pdf', 'pagenumber']
        },
        {
            id: 'compress-pdf',
            path: '/compress-pdf/',
            category: 'pdf',
            title: 'Compress PDF',
            shortTitle: 'Compress PDF',
            icon: '📉',
            badge: '2-Mode Size Reducer',
            badgeTone: 'rose',
            processingType: 'local',
            shortDesc: 'Reduce PDF size locally with lossless cleanup or controllable visual raster compression. Shows exact before/after MB and never returns a larger file.',
            keywords: ['compress pdf', 'reduce pdf size', 'shrink pdf', 'pdf optimizer', 'small pdf'],
            accepts: ['.pdf'],
            relatedIds: ['pdf-splitter', 'file-merger', 'compressor', 'remove-metadata']
        },
        {
            id: 'rotate-pdf',
            path: '/rotate-pdf/',
            category: 'pdf',
            title: 'Rotate PDF Pages',
            shortTitle: 'Rotate PDF',
            icon: '🔄',
            badge: 'Per-Page & Range',
            badgeTone: 'blue',
            processingType: 'local',
            shortDesc: 'Rotate all pages or specific page ranges by 90°, 180°, or 270° with live thumbnail previews — completely lossless and offline.',
            keywords: ['rotate pdf', 'fix upside down pdf', 'turn pdf pages', 'landscape portrait pdf'],
            accepts: ['.pdf'],
            relatedIds: ['pdf-arranger', 'pagenumber', 'watermark', 'sign-pdf']
        },
        {
            id: 'pagenumber',
            path: '/pagenumber/',
            category: 'pdf',
            title: 'Add Page Numbers to PDF',
            shortTitle: 'Page Numbers',
            icon: '🔢',
            badge: 'Rotation-Aware',
            badgeTone: 'blue',
            processingType: 'local',
            shortDesc: 'Stamp customizable page numbers ("1 of N", "Page 1") across all pages or custom ranges with rotation-aware positioning and Unicode support.',
            keywords: ['page numbers pdf', 'number pdf pages', 'paginate pdf', 'bates numbering'],
            accepts: ['.pdf'],
            relatedIds: ['watermark', 'rotate-pdf', 'pdf-arranger', 'file-merger']
        },
        {
            id: 'watermark',
            path: '/watermark/',
            category: 'pdf',
            title: 'Add Watermark to PDF',
            shortTitle: 'Watermark PDF',
            icon: '💧',
            badge: 'Latin & Unicode',
            badgeTone: 'cyan',
            processingType: 'local',
            shortDesc: 'Stamp semi-transparent diagonal, centered, or tiled text watermarks onto PDFs. Supports English, Hindi, Telugu, custom .ttf fonts, and rotated pages.',
            keywords: ['watermark pdf', 'stamp pdf', 'confidential watermark', 'draft stamp', 'telugu hindi watermark'],
            accepts: ['.pdf'],
            relatedIds: ['pagenumber', 'sign-pdf', 'protect-pdf', 'rotate-pdf']
        },
        {
            id: 'remove-metadata',
            path: '/remove-metadata/',
            category: 'pdf',
            title: 'Remove PDF Metadata',
            shortTitle: 'Scrub Metadata',
            icon: '🧹',
            badge: 'Info + XMP Scrub',
            badgeTone: 'emerald',
            processingType: 'local',
            shortDesc: 'Inspect and strip author, title, creator software, timestamps, and catalog XMP metadata streams from PDFs, with verified before/after audit.',
            keywords: ['remove pdf metadata', 'strip xmp', 'pdf exif cleaner', 'anonymous pdf', 'clear pdf author'],
            accepts: ['.pdf'],
            relatedIds: ['compress-pdf', 'protect-pdf', 'watermark', 'unlock-pdf']
        },
        {
            id: 'pdf-to-images',
            path: '/pdf-to-images/',
            category: 'pdf',
            title: 'PDF to JPG / PNG',
            shortTitle: 'PDF to Images',
            icon: '🖼️',
            badge: 'HD Render & ZIP',
            badgeTone: 'amber',
            processingType: 'local',
            shortDesc: 'Export PDF pages one-by-one as crisp JPG or lossless PNG images at 1x–3x resolution, with progress controls and one-click ZIP download.',
            keywords: ['pdf to jpg', 'pdf to png', 'pdf to image', 'render pdf pages', 'export pdf images'],
            accepts: ['.pdf'],
            relatedIds: ['img-to-pdf', 'pdf-to-text', 'pdf-splitter', 'compressor']
        },
        {
            id: 'pdf-to-text',
            path: '/pdf-to-text/',
            category: 'pdf',
            title: 'PDF to Text Extractor',
            shortTitle: 'PDF to Text',
            icon: '📝',
            badge: 'Text Layer Export',
            badgeTone: 'slate',
            processingType: 'local',
            shortDesc: 'Extract embedded text cleanly from digital PDFs page-by-page into TXT, Markdown, or copyable output. Flags image-only scanned PDFs clearly.',
            keywords: ['pdf to text', 'extract text from pdf', 'pdf to txt', 'copy pdf text'],
            accepts: ['.pdf'],
            relatedIds: ['pdf-to-word', 'pdf-to-images', 'counter', 'remove-metadata']
        },
        {
            id: 'pdf-to-word',
            path: '/pdf-to-word/',
            category: 'pdf',
            featured: true,
            title: 'PDF to Word (.docx) Converter',
            shortTitle: 'PDF to Word',
            icon: '📄',
            badge: 'Worker + Scanned OCR',
            badgeTone: 'blue',
            processingType: 'local',
            shortDesc: 'Convert digital and scanned PDFs into editable Word (.docx) files in a background Web Worker — preserving tables, images, links, headings, landscape sections, and OCR highlights.',
            keywords: ['pdf to word', 'pdf to docx', 'convert pdf to word offline', 'ocr pdf to docx', 'editable docx browser'],
            accepts: ['.pdf'],
            relatedIds: ['file-merger', 'pdf-to-text', 'scan-to-pdf', 'compress-pdf']
        },
        {
            id: 'img-to-pdf',
            path: '/img-to-pdf/',
            category: 'pdf',
            title: 'Images to PDF Converter',
            shortTitle: 'Images to PDF',
            icon: '📸',
            badge: 'JPG / PNG / WebP',
            badgeTone: 'violet',
            processingType: 'local',
            shortDesc: 'Convert photos, receipts, and scanned pages (JPG, PNG, WebP) into a cleanly sized A4, Letter, or auto-fit PDF directly in your browser.',
            keywords: ['image to pdf', 'jpg to pdf', 'png to pdf', 'photos to pdf', 'scans to pdf'],
            accepts: ['.png', '.jpg', '.jpeg', '.webp'],
            relatedIds: ['application-kit', 'scan-to-pdf', 'compressor', 'file-merger']
        },
        {
            id: 'application-kit',
            path: '/application-kit/',
            category: 'image',
            featured: true,
            title: 'Exam & Job Application Kit',
            shortTitle: 'Application Kit',
            icon: '🪪',
            badge: 'Photo, Sign & Docs KB',
            badgeTone: 'emerald',
            processingType: 'local',
            shortDesc: 'Prepare passport photo, clean signature, and certificates to exact exam or job-form pixel, KB limits, and ZIP bundle — all offline on your phone or PC.',
            keywords: ['application kit', 'exam photo resizer', 'upsc ssc gate photo signature', 'passport photo kb size', 'form upload prep'],
            accepts: ['.png', '.jpg', '.jpeg', '.webp', '.pdf'],
            relatedIds: ['compressor', 'image-studio', 'scan-to-pdf', 'compress-pdf']
        },
        {
            id: 'scan-to-pdf',
            path: '/scan-to-pdf/',
            category: 'student',
            featured: true,
            title: 'Scan to PDF with OCR',
            shortTitle: 'Scan & OCR PDF',
            icon: '📷',
            badge: 'EN / HI / TE OCR',
            badgeTone: 'blue',
            processingType: 'local',
            shortDesc: 'Capture or import note photos, crop edges, enhance contrast/B&W, build multi-page PDFs, and run optional on-device Tesseract OCR (English, Hindi, Telugu).',
            keywords: ['scan to pdf', 'camera to pdf', 'ocr pdf hindi telugu', 'document scanner browser', 'notes scanner'],
            accepts: ['.png', '.jpg', '.jpeg', '.webp'],
            relatedIds: ['assignment-builder', 'compress-pdf', 'pdf-to-text', 'img-to-pdf']
        },
        {
            id: 'assignment-builder',
            path: '/assignment-builder/',
            category: 'student',
            featured: true,
            title: 'Assignment Builder',
            shortTitle: 'Assignment Builder',
            icon: '📚',
            badge: 'Cover Page + MB Cap',
            badgeTone: 'violet',
            processingType: 'local',
            shortDesc: 'Turn scattered scans, photos, and PDFs into one submission-ready PDF with a formatted cover page, page numbers, saved student template, and size target.',
            keywords: ['assignment pdf builder', 'cover page generator pdf', 'homework pdf maker', 'student submission pdf'],
            accepts: ['.pdf', '.png', '.jpg', '.jpeg', '.webp'],
            relatedIds: ['scan-to-pdf', 'pagenumber', 'compress-pdf', 'file-merger']
        },
        {
            id: 'image-studio',
            path: '/image-studio/',
            category: 'image',
            title: 'Image Resize, Crop & Convert',
            shortTitle: 'Image Studio',
            icon: '📐',
            badge: 'Resize • Crop • WebP',
            badgeTone: 'amber',
            processingType: 'local',
            shortDesc: 'Crop images with passport/signature aspect guides, resize exact pixel dimensions, rotate/flip, and convert between JPG, PNG, and WebP locally.',
            keywords: ['resize image', 'crop image', 'jpg to webp', 'png to jpg', 'passport crop', 'signature crop'],
            accepts: ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'],
            relatedIds: ['compressor', 'application-kit', 'img-to-pdf', 'qr']
        },
        {
            id: 'redact-pdf',
            path: '/redact-pdf/',
            category: 'pdf',
            title: 'Secure PDF Redactor',
            shortTitle: 'Redact PDF',
            icon: '🕶️',
            badge: 'Flatten & Verify',
            badgeTone: 'rose',
            processingType: 'local',
            shortDesc: 'Draw black redaction boxes or search sensitive patterns, export permanently flattened pages without hidden text layers, strip metadata, and verify clean.',
            keywords: ['redact pdf', 'remove sensitive text pdf', 'blackout pdf permanently', 'sanitize pdf'],
            accepts: ['.pdf'],
            relatedIds: ['remove-metadata', 'protect-pdf', 'compress-pdf', 'watermark']
        },
        {
            id: 'recipes',
            path: '/recipes/',
            category: 'pdf',
            title: 'PDF Workflow Recipes',
            shortTitle: 'Workflow Recipes',
            icon: '⚡',
            badge: '1-Click Pipelines',
            badgeTone: 'indigo',
            processingType: 'local',
            shortDesc: 'Chain multi-step PDF tasks (Rotate -> Number -> Watermark -> Strip Metadata -> Compress) in one click and save/import reusable JSON recipes.',
            keywords: ['pdf workflow', 'batch pdf automation', 'pdf pipeline', 'pdf recipes'],
            accepts: ['.pdf'],
            relatedIds: ['compress-pdf', 'watermark', 'remove-metadata', 'pagenumber']
        },
        {
            id: 'converter',
            path: '/converter/',
            category: 'pdf',
            title: 'Universal Converter Hub',
            shortTitle: 'Converter Hub',
            icon: '🔀',
            badge: 'Drop Any File',
            badgeTone: 'cyan',
            processingType: 'local',
            shortDesc: 'Drop a PDF, image, Word (.docx), presentation (.pptx/.ppt), or notebook (.ipynb) to view instant in-browser conversions tailored to that format.',
            keywords: ['file converter', 'docx to pdf', 'pdf converter hub', 'image format converter', 'ppt converter'],
            accepts: ['.pdf', '.docx', '.pptx', '.ppt', '.png', '.jpg', '.jpeg', '.webp', '.ipynb'],
            relatedIds: ['pdf-tools', 'image-studio', 'pdf-to-images', 'file-merger']
        },
        {
            id: 'protect-pdf',
            path: '/protect-pdf/',
            category: 'pdf',
            title: 'Protect PDF (Password Encrypt)',
            shortTitle: 'Protect PDF',
            icon: '🔐',
            badge: 'QPDF AES-256 WASM',
            badgeTone: 'indigo',
            processingType: 'local',
            shortDesc: 'Lock sensitive PDFs with strong AES-256 open/owner password encryption locally using QPDF WebAssembly — no password or file ever leaves your device.',
            keywords: ['protect pdf', 'encrypt pdf', 'password lock pdf', 'add password to pdf'],
            accepts: ['.pdf'],
            relatedIds: ['unlock-pdf', 'remove-metadata', 'watermark', 'sign-pdf']
        },
        {
            id: 'unlock-pdf',
            path: '/unlock-pdf/',
            category: 'pdf',
            title: 'Unlock PDF (With Password)',
            shortTitle: 'Unlock PDF',
            icon: '🔓',
            badge: 'Authorized Decrypt',
            badgeTone: 'emerald',
            processingType: 'local',
            shortDesc: 'Save an unencrypted copy of a password-protected PDF using your known password via QPDF WebAssembly. Does not crack unknown passwords.',
            keywords: ['unlock pdf', 'remove pdf password', 'decrypt pdf', 'open protected pdf'],
            accepts: ['.pdf'],
            relatedIds: ['protect-pdf', 'pdf-splitter', 'file-merger', 'compress-pdf']
        },
        {
            id: 'sign-pdf',
            path: '/sign-pdf/',
            category: 'pdf',
            title: 'Sign PDF (Visual Signature)',
            shortTitle: 'Visual Sign PDF',
            icon: '✍️',
            badge: 'Visual Stamp Only',
            badgeTone: 'blue',
            processingType: 'local',
            shortDesc: 'Draw, type, or upload a transparent signature stamp, position it visually on any page (including rotated pages), and save cleanly. Not a CA certificate signature.',
            keywords: ['sign pdf', 'visual signature pdf', 'draw signature', 'esign pdf', 'stamp signature'],
            accepts: ['.pdf'],
            relatedIds: ['watermark', 'pagenumber', 'protect-pdf', 'rotate-pdf']
        },
        {
            id: 'ipynb-to-pdf',
            path: '/ipynb-to-pdf/',
            category: 'pdf',
            title: 'Jupyter IPYNB to PDF',
            shortTitle: 'IPYNB to PDF',
            icon: '📓',
            badge: 'Notebook Exporter',
            badgeTone: 'orange',
            processingType: 'local',
            shortDesc: 'Render .ipynb Jupyter Notebook code cells, markdown, math, and outputs directly into clean PDFs inside your browser.',
            keywords: ['ipynb to pdf', 'jupyter notebook to pdf', 'python notebook pdf'],
            accepts: ['.ipynb'],
            relatedIds: ['file-merger', 'compress-pdf', 'pagenumber', 'pdf-tools']
        },
        {
            id: 'compressor',
            path: '/compressor/',
            category: 'image',
            title: 'Image Compressor',
            shortTitle: 'Compress Images',
            icon: '🗜️',
            badge: 'Target KB Mode',
            badgeTone: 'rose',
            processingType: 'local',
            shortDesc: 'Shrink JPG, PNG, and WebP photos by quality percentage or exact KB file size limit (e.g., 50 KB / 100 KB for portals) privately.',
            keywords: ['image compressor', 'compress jpg', 'reduce image kb', 'photo size reducer'],
            accepts: ['.png', '.jpg', '.jpeg', '.webp'],
            relatedIds: ['img-to-pdf', 'pdf-to-images', 'compress-pdf', 'file-merger']
        },
        {
            id: 'humanizer',
            path: '/humanizer/',
            category: 'writing',
            title: 'AI Text Humanizer',
            shortTitle: 'AI Humanizer',
            icon: '✨',
            badge: 'Natural Writing • BYOK',
            badgeTone: 'purple',
            processingType: 'gemini-byok',
            shortDesc: 'Refine stiff AI drafts into clearer, more natural human writing directly from your browser using your own Google Gemini API key (text sent to Google).',
            keywords: ['ai text humanizer', 'clearer natural writing', 'rewrite robotic text', 'gemini byok', 'polish ai draft'],
            accepts: [],
            relatedIds: ['counter', 'case', 'pdf-to-text', 'qr']
        },
        {
            id: 'attendance',
            path: '/attendance/',
            category: 'student',
            title: 'Attendance Calculator',
            shortTitle: 'Attendance Calc',
            icon: '🎓',
            badge: '75% Target Planner',
            badgeTone: 'emerald',
            processingType: 'local',
            shortDesc: 'Track college attendance percentage and see exact classes you must attend or can safely miss to maintain 75% or custom goals.',
            keywords: ['attendance calculator', '75 percent attendance', 'bunk calculator'],
            accepts: [],
            relatedIds: ['ipynb-to-pdf', 'counter', 'pagenumber', 'pdf-tools']
        },
        {
            id: 'case',
            path: '/case/',
            category: 'writing',
            title: 'Text Case Converter',
            shortTitle: 'Case Converter',
            icon: 'Aa',
            badge: 'Instant Transform',
            badgeTone: 'purple',
            processingType: 'local',
            shortDesc: 'Convert text effortlessly between UPPERCASE, lowercase, Title Case, Sentence case, aLtErNaTiNg, and inverse case.',
            keywords: ['case converter', 'uppercase', 'title case', 'sentence case'],
            accepts: [],
            relatedIds: ['counter', 'pdf-to-text', 'humanizer', 'qr']
        },
        {
            id: 'counter',
            path: '/counter/',
            category: 'writing',
            title: 'Word & Character Counter',
            shortTitle: 'Word Counter',
            icon: '📊',
            badge: 'Live Metrics',
            badgeTone: 'blue',
            processingType: 'local',
            shortDesc: 'Real-time words, characters, non-space counts, sentences, and paragraphs tracker for essays, SEO drafts, and extracted PDF text.',
            keywords: ['word counter', 'character count', 'sentence counter', 'essay word count'],
            accepts: [],
            relatedIds: ['case', 'pdf-to-text', 'humanizer', 'attendance']
        },
        {
            id: 'qr',
            path: '/qr/',
            category: 'utility',
            title: 'QR Code Generator',
            shortTitle: 'QR Generator',
            icon: '📱',
            badge: 'High-Contrast PNG',
            badgeTone: 'emerald',
            processingType: 'local',
            shortDesc: 'Generate static, permanent QR codes for URLs, Wi-Fi credentials, and plain text locally with instant PNG download.',
            keywords: ['qr code generator', 'wifi qr', 'url to qr', 'static qr code'],
            accepts: [],
            relatedIds: ['img-to-pdf', 'compressor', 'pdf-tools', 'counter']
        }
    ];

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getToolById(id) {
        return ARTICLARITY_TOOLS.find(t => t.id === id) || null;
    }

    function getToolByPath(pathname) {
        const norm = (pathname || '/').replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
        return ARTICLARITY_TOOLS.find(t => t.path.replace(/\/+$/, '') === norm) || null;
    }

    function getPdfTools(includeHub = false) {
        return ARTICLARITY_TOOLS.filter(t => t.category === 'pdf' && (includeHub || !t.isHub));
    }

    function filterTools(query, category = 'all') {
        const q = (query || '').trim().toLowerCase();
        return ARTICLARITY_TOOLS.filter(t => {
            if (category === 'pdf' && t.category !== 'pdf') return false;
            if (category === 'pdf-tools' && (t.category !== 'pdf' || t.isHub)) return false;
            if (category !== 'all' && category !== 'pdf' && category !== 'pdf-tools' && t.category !== category) return false;
            if (!q) return true;
            const hay = `${t.title} ${t.shortTitle} ${t.shortDesc} ${t.badge} ${(t.keywords || []).join(' ')}`.toLowerCase();
            return q.split(/\s+/).every(tok => hay.includes(tok));
        });
    }

    function badgeClasses(tone) {
        const map = {
            blue: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
            indigo: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
            emerald: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
            rose: 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
            amber: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
            cyan: 'bg-cyan-50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
            violet: 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
            purple: 'bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
            orange: 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
            slate: 'bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-600'
        };
        return map[tone] || map.blue;
    }

    function renderToolCardHtml(tool) {
        const privacyPill = tool.processingType === 'gemini-byok'
            ? '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 dark:text-purple-300">🔑 Gemini API Key</span>'
            : '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">🔒 100% Local Browser</span>';

        return `
            <a href="${escapeHtml(tool.path)}" data-tool-id="${escapeHtml(tool.id)}" data-route="${escapeHtml(tool.path)}"
               class="art-tool-card group flex flex-col justify-between bg-white dark:bg-slate-800/95 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all text-left h-full">
                <div>
                    <div class="flex items-start justify-between gap-2 mb-3">
                        <span class="w-11 h-11 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-2xl shrink-0 group-hover:scale-110 transition-transform">${tool.icon}</span>
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeClasses(tool.badgeTone)}">${escapeHtml(tool.badge)}</span>
                    </div>
                    <h3 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors mb-1.5">
                        ${escapeHtml(tool.title)}
                    </h3>
                    <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        ${escapeHtml(tool.shortDesc)}
                    </p>
                </div>
                <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between gap-2">
                    ${privacyPill}
                    <span class="text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:translate-x-0.5 transition-transform">Open →</span>
                </div>
            </a>
        `;
    }

    function renderRelatedToolsHtml(currentId, limit = 4) {
        const current = getToolById(currentId);
        let related = [];
        if (current && Array.isArray(current.relatedIds)) {
            related = current.relatedIds.map(getToolById).filter(Boolean);
        }
        if (related.length < limit) {
            const seen = new Set([currentId, ...related.map(t => t.id)]);
            for (const t of ARTICLARITY_TOOLS) {
                if (!seen.has(t.id) && !t.isHub) {
                    related.push(t);
                    seen.add(t.id);
                    if (related.length >= limit) break;
                }
            }
        }
        related = related.slice(0, limit);
        if (!related.length) return '';

        const cards = related.map(t => `
            <a href="${escapeHtml(t.path)}" data-route="${escapeHtml(t.path)}"
               class="group flex items-start gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 transition-all">
                <span class="text-2xl shrink-0">${t.icon}</span>
                <div class="min-w-0">
                    <div class="font-bold text-sm text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">${escapeHtml(t.shortTitle || t.title)}</div>
                    <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">${escapeHtml(t.shortDesc)}</p>
                </div>
            </a>
        `).join('');

        return `
            <section class="mt-10 pt-8 border-t border-slate-200 dark:border-slate-700" aria-label="Related Tools">
                <div class="flex items-center justify-between gap-4 mb-4">
                    <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">Related Local Tools</h2>
                    <a href="/pdf-tools/" data-route="/pdf-tools/" class="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline">Browse All PDF Tools →</a>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    ${cards}
                </div>
            </section>
        `;
    }

    function resolveDropActions(file) {
        const name = (file && file.name ? file.name : '').toLowerCase();
        const ext = name.includes('.') ? '.' + name.split('.').pop() : '';
        if (ext === '.pdf') {
            return {
                label: 'PDF Document',
                recommendedIds: ['pdf-to-word', 'compress-pdf', 'pdf-arranger', 'pdf-splitter', 'file-merger', 'rotate-pdf', 'pagenumber', 'watermark', 'remove-metadata', 'redact-pdf', 'pdf-to-images', 'pdf-to-text', 'protect-pdf', 'unlock-pdf', 'sign-pdf', 'recipes', 'assignment-builder']
            };
        }
        if (ext === '.ppt' || ext === '.pptx' || ext === '.ppsx') {
            return {
                label: 'PowerPoint Presentation',
                recommendedIds: ['pdf-arranger', 'file-merger', 'pdf-splitter']
            };
        }
        if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'].includes(ext)) {
            return {
                label: 'Image File',
                recommendedIds: ['application-kit', 'image-studio', 'compressor', 'scan-to-pdf', 'img-to-pdf', 'assignment-builder', 'file-merger']
            };
        }
        if (ext === '.docx') {
            return {
                label: 'Word Document',
                recommendedIds: ['converter', 'file-merger', 'pdf-splitter']
            };
        }
        if (ext === '.ipynb') {
            return {
                label: 'Jupyter Notebook',
                recommendedIds: ['ipynb-to-pdf']
            };
        }
        if (ext === '.txt' || ext === '.md') {
            return {
                label: 'Text / Markdown File',
                recommendedIds: ['file-merger', 'counter', 'case']
            };
        }
        return {
            label: 'Document',
            recommendedIds: ['file-merger', 'pdf-splitter', 'pdf-tools']
        };
    }

    function stashDroppedFile(file) {
        if (!file) return;
        global.__ARTICLARITY_DROPPED_FILE = {
            file,
            name: file.name,
            size: file.size,
            type: file.type,
            timestamp: Date.now()
        };
    }

    function consumeDroppedFile(allowedExts) {
        const entry = global.__ARTICLARITY_DROPPED_FILE;
        if (!entry || !entry.file) return null;
        if (Date.now() - entry.timestamp > 5 * 60 * 1000) {
            global.__ARTICLARITY_DROPPED_FILE = null;
            return null;
        }
        const name = (entry.name || '').toLowerCase();
        if (Array.isArray(allowedExts) && allowedExts.length) {
            const ok = allowedExts.some(ext => name.endsWith(ext.toLowerCase()));
            if (!ok) return null;
        }
        global.__ARTICLARITY_DROPPED_FILE = null;
        return entry.file;
    }

    global.ArticlarityRegistry = {
        TOOLS: ARTICLARITY_TOOLS,
        getToolById,
        getToolByPath,
        getPdfTools,
        filterTools,
        renderToolCardHtml,
        renderRelatedToolsHtml,
        resolveDropActions,
        stashDroppedFile,
        consumeDroppedFile,
        escapeHtml
    };
})(typeof window !== 'undefined' ? window : globalThis);
