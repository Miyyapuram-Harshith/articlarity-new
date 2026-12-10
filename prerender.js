/**
 * Articlarity Unified Static Generator (prerender.js)
 * Generates and synchronizes every tool subdirectory page + sitemap.xml with:
 *  - Exact trailing-slash canonical URLs matching og:url and twitter:url
 *  - Shared unified header & footer (© 2026, assets/logo.png, About Us)
 *  - Zero API Key button or modal on local tool pages (shown strictly on /humanizer/)
 *  - Google AdSense tag (ca-pub-1901141379807985)
 *  - Distinct JSON-LD schema & unique pre-rendered body content per tool
 *  - Zero legacy PDF.js 3.11.174 CDN tags (PDF.js >= 4.10.38 loads safely via pdf-core.js)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const TODAY = '2026-12-10';

function loadTemplatesFromAssets() {
    const sandbox = { window: {}, globalThis: {} };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    const tplCode = fs.readFileSync(path.join(ROOT, 'assets/page-templates.js'), 'utf8');
    vm.runInContext(tplCode, sandbox);
    return sandbox.ArticlarityPageTemplates || {};
}

function loadLegacyTemplateFromScript(varName) {
    const script = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
    const re = new RegExp(`const\\s+${varName}\\s*=\\s*\`([\\s\\S]*?)\\n\`;`);
    const m = script.match(re);
    return m ? m[1] : '';
}

const templates = loadTemplatesFromAssets();

const PAGES = [
    {
        slug: 'pdf-tools',
        title: 'PDF Tools Hub — Every Private Client-Side PDF Tool | Articlarity',
        description: 'Browse 15+ local client-side PDF tools: Merge, Split, Arrange, Compress, Rotate, Watermark, Page Numbers, Metadata Cleaner, Redact, OCR, Protect & Sign — zero file uploads.',
        keywords: 'pdf tools hub, offline pdf tools, browser pdf editor, private pdf utilities',
        bodyHtml: templates.pdfHubPage
    },
    {
        slug: 'compress-pdf',
        title: 'Compress PDF Online Free — Lossless & Visual Reducer | Articlarity',
        description: 'Reduce PDF size privately in your browser with Lossless structural cleanup or Visual JPEG compression. Displays exact before/after size and never returns a larger file.',
        keywords: 'compress pdf, reduce pdf size, lossless pdf compression, shrink pdf under 1mb',
        bodyHtml: templates.compressPdfPage
    },
    {
        slug: 'rotate-pdf',
        title: 'Rotate PDF Pages Free — Lossless 90, 180 & 270 Degree Rotation | Articlarity',
        description: 'Rotate individual PDF pages, page ranges, or entire documents by 90°, 180°, or 270° right in your browser with live thumbnail previews.',
        keywords: 'rotate pdf, flip upside down pdf, fix sideways pdf pages',
        bodyHtml: templates.rotatePdfPage
    },
    {
        slug: 'pagenumber',
        title: 'Add Page Numbers to PDF — Rotation-Aware Pagination | Articlarity',
        description: 'Stamp customizable page numbers (1 of N, Page 1, custom range, skip cover page) onto PDFs including sideways 90/180/270 degree rotated scans.',
        keywords: 'add page numbers to pdf, paginate pdf, number pdf pages',
        bodyHtml: templates.pageNumberPage
    },
    {
        slug: 'watermark',
        title: 'Watermark PDF Free — Latin, Telugu, Hindi & Custom Fonts | Articlarity',
        description: 'Add semi-transparent diagonal, centered, or tiled watermarks to PDFs locally. Supports Telugu, Hindi, Unicode scripts, custom .ttf fonts, and rotated pages.',
        keywords: 'watermark pdf, add draft stamp pdf, confidential watermark pdf',
        bodyHtml: templates.watermarkPage
    },
    {
        slug: 'remove-metadata',
        title: 'Remove PDF Metadata — Scrub Author, Title, Dates & XMP Stream | Articlarity',
        description: 'Inspect and completely strip hidden Info dictionary fields and Catalog XMP XML metadata streams from PDFs, then verify by re-parsing.',
        keywords: 'remove pdf metadata, strip xmp metadata pdf, clean pdf author creator',
        bodyHtml: templates.removeMetadataPage
    },
    {
        slug: 'pdf-to-images',
        title: 'PDF to JPG / PNG Converter — HD Page Export & ZIP | Articlarity',
        description: 'Convert PDF pages one by one to high-resolution JPG or lossless PNG images locally via PDF.js 4.10.38 with batch ZIP download.',
        keywords: 'pdf to jpg, pdf to png, pdf pages to images, export pdf as jpg',
        bodyHtml: templates.pdfToImagesPage
    },
    {
        slug: 'pdf-to-text',
        title: 'PDF to Text Extractor — Extract Embedded Text Layer Free | Articlarity',
        description: 'Extract clean selectable text page-by-page from digital PDFs into TXT locally, with honest scan warnings when a PDF contains image-only pages.',
        keywords: 'pdf to text, extract text from pdf, copy text from pdf, pdf to txt',
        bodyHtml: templates.pdfToTextPage
    },
    {
        slug: 'pdf-to-word',
        title: 'Free PDF to Word Converter (.DOCX) — Editable Layout & OCR | Articlarity',
        description: 'Convert PDF to editable Word (.docx) online free directly in your browser with zero uploads. Keeps paragraphs, merged tables, images, links, landscape pages, and scanned OCR.',
        keywords: 'pdf to word converter, convert pdf to docx online free, pdf to editable word without uploading, scanned pdf to word ocr, pdf to docx preserve formatting tables images, batch pdf to word converter, resume pdf to word, offline pdf to word browser',
        extraScripts: ['../assets/pdf2docx-engine.js', '../assets/pdf2docx-ui.js'],
        extraJsonLd: [
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://articlarity.com/' },
                    { '@type': 'ListItem', position: 2, name: 'PDF Tools Hub', item: 'https://articlarity.com/pdf-tools/' },
                    { '@type': 'ListItem', position: 3, name: 'PDF to Word (.docx)', item: 'https://articlarity.com/pdf-to-word/' }
                ]
            },
            {
                '@type': 'HowTo',
                name: 'How to Convert PDF to Editable Word (.docx) in Your Browser',
                step: [
                    { '@type': 'HowToStep', position: 1, name: 'Drop Single or Multiple PDFs', text: 'Select one PDF or a batch folder and preview pages locally on canvas.' },
                    { '@type': 'HowToStep', position: 2, name: 'Run Background Worker & Optional OCR', text: 'Extract headings, merged tables, links, embedded images, and run Tesseract OCR on scanned pages.' },
                    { '@type': 'HowToStep', position: 3, name: 'Review & Download Clean .DOCX', text: 'Inspect the live Word structure preview, download your .docx or batch .zip, and purge source memory.' }
                ]
            }
        ],
        bodyHtml: templates.pdfToWordPage
    },
    {
        slug: 'protect-pdf',
        title: 'Protect PDF with Password — Client-Side AES-256 QPDF Encryption | Articlarity',
        description: 'Encrypt PDFs with AES-256 open and permission passwords completely offline inside your browser using QPDF WebAssembly.',
        keywords: 'protect pdf, password lock pdf, encrypt pdf offline aes-256',
        bodyHtml: templates.protectPdfPage
    },
    {
        slug: 'unlock-pdf',
        title: 'Unlock PDF With Password — Save Unencrypted Copy Locally | Articlarity',
        description: 'Remove password protection from an authorized PDF using your known password via QPDF WebAssembly directly in your browser.',
        keywords: 'unlock pdf, decrypt pdf with password, remove pdf open password',
        bodyHtml: templates.unlockPdfPage
    },
    {
        slug: 'sign-pdf',
        title: 'Sign PDF Visually — Draw, Type or Stamp Signature Offline | Articlarity',
        description: 'Add a visual graphical signature (draw, type, or upload PNG) onto any page of a PDF locally with rotation-aware positioning. Visual stamp only.',
        keywords: 'sign pdf visually, draw signature on pdf, stamp signature pdf',
        bodyHtml: templates.signPdfPage
    },
    {
        slug: 'application-kit',
        title: 'Exam & Job Application Kit — Photo, Signature & Certificate Prep | Articlarity',
        description: 'Prepare exam photos, white-background signatures, and marksheet PDFs matching exact pixel, Min/Max KB limits, and ZIP checklist offline on mobile or PC.',
        keywords: 'exam photo size 20kb 50kb, signature resizer 10kb 20kb, application kit student form upload',
        bodyHtml: templates.applicationKitPage
    },
    {
        slug: 'scan-to-pdf',
        title: 'Scan to PDF with OCR — English, Hindi & Telugu Searchable PDF | Articlarity',
        description: 'Photograph documents or notes on your phone, crop & clean shadows to crisp B&W, run optional Tesseract OCR (EN/HI/TE), and save a searchable multi-page PDF.',
        keywords: 'scan to pdf, camera document scanner browser, ocr pdf hindi telugu english',
        bodyHtml: templates.scanToPdfPage
    },
    {
        slug: 'image-studio',
        title: 'Image Resize, Crop & Format Converter — JPG, PNG & WebP | Articlarity',
        description: 'Crop photos with passport and signature guides, resize exact pixel dimensions safely on mobile & desktop, rotate, and convert JPG, PNG, and WebP locally.',
        keywords: 'resize image pixels, crop passport photo, jpg png webp converter',
        bodyHtml: templates.imageStudioPage
    },
    {
        slug: 'assignment-builder',
        title: 'Assignment Builder — Cover Page, Scans, Page Numbers & MB Limit | Articlarity',
        description: 'Build submission-ready assignment PDFs from photos and PDFs with a formatted academic cover page, auto page numbers, and size cap verification.',
        keywords: 'assignment pdf maker, academic cover page generator pdf, merge photos homework pdf',
        bodyHtml: templates.assignmentBuilderPage
    },
    {
        slug: 'redact-pdf',
        title: 'Secure PDF Redactor — Permanent Blackout, Flatten & Verify | Articlarity',
        description: 'Permanently redact sensitive words or boxes in PDFs by flattening pages, stripping annotations and XMP metadata, and re-verifying 0 text matches remain.',
        keywords: 'redact pdf permanently, flatten redact pdf, remove sensitive text pdf',
        bodyHtml: templates.redactPdfPage
    },
    {
        slug: 'recipes',
        title: 'PDF Workflow Recipes — One-Click Multi-Step Automation | Articlarity',
        description: 'Chain PDF rotation, page numbers, watermarks, lossless compression, and metadata scrubbing into one reusable workflow locally with JSON export/import.',
        keywords: 'pdf workflow automation, chain pdf tools, batch pdf recipe',
        bodyHtml: templates.recipesPage
    },
    {
        slug: 'converter',
        title: 'Universal File Converter Hub — PDF, DOCX, PPTX & Images | Articlarity',
        description: 'Drop any PDF, Word (.docx), PowerPoint (.pptx/.ppt), image, or notebook to preview sanitized conversions and launch matching local converters.',
        keywords: 'universal file converter, docx to pdf browser, pdf pptx converter hub',
        bodyHtml: templates.converterHubPage
    },
    {
        slug: 'compressor',
        title: 'Smart Image Compressor — Target KB Size & Exam Presets | Articlarity',
        description: 'Compress JPG, PNG, and WebP images by quality percentage or target KB size (20 KB signature, 50 KB exam photo, 100 KB portal) privately on-device.',
        keywords: 'image compressor kb, compress jpg under 50kb, exam photo compressor',
        bodyHtml: loadLegacyTemplateFromScript('compressorPage')
    },
    {
        slug: 'img-to-pdf',
        title: 'Images to PDF Converter — JPG, PNG & WebP to PDF | Articlarity',
        description: 'Convert photos, receipts, and scanned pages into cleanly formatted A4, Letter, or original-size PDF documents directly in your browser.',
        keywords: 'images to pdf, jpg to pdf free, png to pdf browser',
        bodyHtml: loadLegacyTemplateFromScript('imgToPdfPage')
    },
    {
        slug: 'file-merger',
        title: 'Universal File Merger — Merge PDF, PPTX, PPT, Images & Text | Articlarity',
        description: 'Combine PDFs, PowerPoint presentations (.pptx/.ppt), images, and text files natively into one PDF or PPTX deck right inside your browser.',
        keywords: 'merge pdf pptx, universal file merger, combine ppt and pdf client side',
        preserveExistingMain: true
    },
    {
        slug: 'pdf-arranger',
        title: 'PDF & PPTX Arranger — Reorder, Rotate & Delete Pages or Slides | Articlarity',
        description: 'Visually reorder, rotate, duplicate, or delete PDF pages and PowerPoint slides with undo/redo and lossless native PPTX export.',
        keywords: 'arrange pdf pages, reorder pptx slides, lossless pptx organizer',
        preserveExistingMain: true
    },
    {
        slug: 'pdf-splitter',
        title: 'Universal & PDF Splitter — Split PDF, PPTX, Images & Files | Articlarity',
        description: 'Extract specific pages, split every N pages, split by target MB size, slice sprite grids, or extract PPT/PPTX slides directly in your browser.',
        keywords: 'split pdf online free, extract pdf pages, split pptx slides browser',
        preserveExistingMain: true
    },
    {
        slug: 'attendance',
        title: 'College Attendance Calculator — 75% Target & Bunk Planner | Articlarity',
        description: 'Calculate current attendance percentage and see exact classes required to hit or maintain 75% or custom attendance rules privately offline.',
        keywords: 'attendance calculator 75 percent, classes needed calculator student',
        bodyHtml: loadLegacyTemplateFromScript('attendancePage')
    },
    {
        slug: 'case',
        title: 'Case Converter — Uppercase, Lowercase, Title & Sentence Case | Articlarity',
        description: 'Convert text effortlessly between UPPERCASE, lowercase, Title Case, Sentence case, aLtErNaTiNg, and inverse case offline.',
        keywords: 'case converter, title case converter, uppercase lowercase online',
        bodyHtml: loadLegacyTemplateFromScript('caseConverterPage')
    },
    {
        slug: 'counter',
        title: 'Word & Character Counter — Live Text Statistics | Articlarity',
        description: 'Count words, characters (with and without spaces), sentences, and paragraphs instantaneously inside your browser.',
        keywords: 'word counter, character count online, sentence paragraph counter',
        bodyHtml: loadLegacyTemplateFromScript('wordCounterPage')
    },
    {
        slug: 'qr',
        title: 'QR Code Generator — High-Contrast Static PNG Free | Articlarity',
        description: 'Generate non-expiring static QR codes for URLs, Wi-Fi passwords, and text cleanly inside your browser and download crisp PNGs.',
        keywords: 'qr code generator free, wifi qr generator, static qr png',
        extraScripts: ['https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'],
        bodyHtml: loadLegacyTemplateFromScript('qrGeneratorPage')
    },
    {
        slug: 'ipynb-to-pdf',
        title: 'Jupyter IPYNB to PDF Converter — Free Browser Exporter | Articlarity',
        description: 'Convert .ipynb Jupyter Notebook files with code, markdown, outputs, and MathJax equations cleanly to PDF in your browser.',
        keywords: 'ipynb to pdf, jupyter notebook to pdf online, convert ipynb browser',
        preserveExistingHeadExtras: true,
        bodyHtml: loadLegacyTemplateFromScript('ipynbToPdfPage')
    },
    {
        slug: 'humanizer',
        title: 'AI Text Humanizer — Clearer, More Natural Writing | Articlarity',
        description: 'Refine stiff AI drafts into clearer, more natural human prose using your own Google Gemini API key. Clear privacy notice: text sends to Google Gemini.',
        keywords: 'ai text humanizer, clearer natural writing, polish ai drafts, gemini byok',
        isHumanizer: true,
        bodyHtml: loadLegacyTemplateFromScript('humanizerPage')
    }
];

function extractAppRootHtml(existingHtml) {
    const startMarker = '<div id="app-root"';
    const idx = existingHtml.indexOf(startMarker);
    if (idx === -1) return null;
    const tagEnd = existingHtml.indexOf('>', idx);
    if (tagEnd === -1) return null;
    const afterStart = existingHtml.slice(tagEnd + 1);
    const endMarker = '\n    </main>';
    const endIdx = afterStart.lastIndexOf(endMarker);
    if (endIdx === -1) return null;
    // Strip trailing </div> closing #app-root cleanly
    let block = afterStart.slice(0, endIdx);
    const lastDiv = block.lastIndexOf('</div>');
    return lastDiv !== -1 ? block.slice(0, lastDiv) : block;
}

function buildPageHtml(cfg) {
    const canonical = `https://articlarity.com/${cfg.slug}/`;
    const isHum = Boolean(cfg.isHumanizer);

    const extraHeadLibs = (cfg.extraScripts || [])
        .map(src => `<script src="${src}" defer></script>`)
        .join('\n    ');

    const ipynbHeadLibs = cfg.preserveExistingHeadExtras ? `
    <script src="https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.0.6/purify.min.js" defer></script>
    <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js" defer></script>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/themes/prism.min.css" rel="stylesheet" />
    <script src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/prism.min.js" defer></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/components/prism-python.min.js" defer></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js" defer></script>
    <script id="MathJax-script" async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>` : '';

    let appRootInner = cfg.bodyHtml || '';
    const outFile = path.join(ROOT, cfg.slug, 'index.html');
    if (cfg.preserveExistingMain && fs.existsSync(outFile)) {
        const extracted = extractAppRootHtml(fs.readFileSync(outFile, 'utf8'));
        if (extracted) appRootInner = extracted;
    }

    const apiKeyBtnHtml = isHum
        ? `<button id="add-api-key" type="button" class="text-xs sm:text-sm font-semibold text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 px-3 py-1.5 rounded-lg">🔑 API Key</button>`
        : '';

    const apiModalHtml = isHum ? `
    <div id="api-modal" data-keep="true" class="hidden fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
        <div class="bg-white dark:bg-slate-800 dark:text-slate-100 p-6 rounded-2xl shadow-2xl max-w-md w-full mx-4 border border-slate-200 dark:border-slate-700">
            <h3 class="text-xl font-bold mb-2">Google Gemini API Key</h3>
            <p class="text-sm text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
                Used exclusively on AI Text Humanizer. Stored in localStorage and sent straight to Google.
                <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">Get key here</a>.
            </p>
            <input type="password" id="global-api-key" class="w-full border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl mb-4" placeholder="AIzaSy...">
            <div class="flex justify-end gap-3">
                <button type="button" onclick="document.getElementById('api-modal').classList.add('hidden')" class="px-4 py-2 rounded-xl font-semibold">Close</button>
                <button type="button" id="save-api-key" class="px-5 py-2 bg-purple-600 text-white rounded-xl font-bold">Save Key</button>
            </div>
        </div>
    </div>` : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${cfg.title}</title>
    <meta name="description" content="${cfg.description}">
    <meta name="keywords" content="${cfg.keywords}">
    <meta name="author" content="Articlarity">
    <meta name="robots" content="index, follow">
    <meta name="theme-color" content="#2563eb">
    <link rel="canonical" href="${canonical}">

    <meta property="og:type" content="website">
    <meta property="og:url" content="${canonical}">
    <meta property="og:title" content="${cfg.title}">
    <meta property="og:description" content="${cfg.description}">
    <meta property="og:image" content="https://articlarity.com/assets/og-home.png">
    <meta property="og:site_name" content="Articlarity">

    <meta property="twitter:card" content="summary_large_image">
    <meta property="twitter:url" content="${canonical}">
    <meta property="twitter:title" content="${cfg.title}">
    <meta property="twitter:description" content="${cfg.description}">
    <meta property="twitter:image" content="https://articlarity.com/assets/og-home.png">

    <script type="application/ld+json">
    ${JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                name: cfg.title.split(' — ')[0].split(' | ')[0],
                applicationCategory: 'UtilitiesApplication',
                operatingSystem: 'Web Browser',
                url: canonical,
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                description: cfg.description
            },
            ...(Array.isArray(cfg.extraJsonLd) ? cfg.extraJsonLd : [])
        ]
    }, null, 2)}
    </script>

    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        if (window.tailwind) {
            tailwind.config = {
                darkMode: 'class',
                theme: { extend: { colors: { slate: { 850: '#151e2e' } } } }
            };
        }
    </script>
    <script src="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js" defer></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js" defer></script>
    ${extraHeadLibs}
    ${ipynbHeadLibs}

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="../theme.css">
    <script src="../theme.js" defer></script>

    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1901141379807985" crossorigin="anonymous"></script>

    <style>
        body { font-family: 'Inter', sans-serif; }
        html { scroll-behavior: smooth; }
    </style>
</head>
<body class="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans flex flex-col min-h-screen transition-colors duration-300">

    <header class="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40">
        <nav class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <a href="/" class="flex items-center gap-2.5"><img src="../assets/logo.png" alt="Articlarity Logo" class="h-9 sm:h-10 w-auto rounded-lg"></a>
            <div class="hidden md:flex items-center gap-5 text-sm font-semibold text-slate-600 dark:text-slate-300">
                <a href="/pdf-tools/">PDF Hub</a>
                <a href="/application-kit/">Application Kit</a>
                <a href="/scan-to-pdf/">Scan PDF</a>
                <a href="/#tools">All Tools</a>
                <a href="/about.html">About Us</a>
                <a href="/contact.html">Contact</a>
            </div>
            <div class="flex items-center gap-2">${apiKeyBtnHtml}</div>
        </nav>
    </header>

    <main class="flex-grow container mx-auto px-3 sm:px-4 py-6 sm:py-8 relative">
        <button id="back-to-tools" class="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600">
            <span>←</span> All Tools
        </button>

        <div id="app-root" class="min-h-[50vh]">
${appRootInner}
        </div>
    </main>

    <footer class="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-16 py-10">
        <div class="max-w-7xl mx-auto px-4 text-center text-sm text-slate-500">&copy; 2026 Articlarity. All rights reserved.</div>
    </footer>
${apiModalHtml}
    <div id="success-modal" class="hidden fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-[70] p-4 opacity-0 transition-opacity duration-300">
        <div class="bg-white dark:bg-slate-800 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden p-6 text-center space-y-4">
            <h3 class="text-xl font-extrabold text-slate-900 dark:text-white">Your File Is Ready!</h3>
            <p class="text-sm text-slate-600 dark:text-slate-300">Explore our PDF Hub or Application Kit to run your next task privately.</p>
            <div class="flex gap-2 justify-center">
                <a href="/pdf-tools/" class="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">Explore PDF Hub</a>
                <button type="button" onclick="closeSuccessModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold">Done</button>
            </div>
        </div>
    </div>

    <div id="preview-modal" class="hidden fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
        <div class="bg-white dark:bg-slate-800 w-full h-full md:w-[90%] md:h-[90%] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div class="flex justify-between items-center bg-slate-50 dark:bg-slate-900 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                <h3 class="font-bold text-slate-800 dark:text-slate-100">👁️ Output Preview</h3>
                <div class="flex items-center gap-2">
                    <a id="preview-open-tab" href="#" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold">Open Tab</a>
                    <button type="button" onclick="zoomOut()" class="w-8 h-8 rounded-lg font-bold">➖</button>
                    <span id="zoom-level" class="text-xs font-mono w-12 text-center">100%</span>
                    <button type="button" onclick="zoomIn()" class="w-8 h-8 rounded-lg font-bold">➕</button>
                    <button type="button" onclick="closePreview()" class="w-8 h-8 rounded-full font-bold text-xl">×</button>
                </div>
            </div>
            <div class="flex-grow w-full h-full bg-slate-100 overflow-auto">
                <iframe id="preview-frame" class="w-full h-full"></iframe>
            </div>
        </div>
    </div>

    <script src="../assets/tools-registry.js" defer></script>
    <script src="../assets/pdf-core.js" defer></script>
    <script src="../assets/site-shell.js" defer></script>
    <script src="../assets/page-templates.js" defer></script>
    <script src="../assets/pdf-tools-suite.js" defer></script>
    <script src="../assets/student-media-tools.js" defer></script>
    <script src="../assets/ppt-engine.js" defer></script>
    <script src="../assets/merger-arranger.js" defer></script>
    <script src="../assets/splitter-studio.js" defer></script>
    <script src="../script.js" defer></script>
</body>
</html>
`;
}

function buildSitemap() {
    const urls = [
        { loc: 'https://articlarity.com/', prio: '1.0' },
        ...PAGES.map(p => ({ loc: `https://articlarity.com/${p.slug}/`, prio: p.slug === 'pdf-tools' || p.slug === 'pdf-to-word' || p.slug === 'application-kit' || p.slug === 'scan-to-pdf' || p.slug === 'compress-pdf' ? '0.9' : '0.8' })),
        { loc: 'https://articlarity.com/about.html', prio: '0.6' },
        { loc: 'https://articlarity.com/contact.html', prio: '0.6' },
        { loc: 'https://articlarity.com/privacy-policy.html', prio: '0.5' },
        { loc: 'https://articlarity.com/terms.html', prio: '0.5' },
        { loc: 'https://articlarity.com/disclaimer.html', prio: '0.5' }
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <priority>${u.prio}</priority>
  </url>`).join('\n')}
</urlset>
`;
    fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml, 'utf8');
}

function run() {
    for (const cfg of PAGES) {
        const dir = path.join(ROOT, cfg.slug);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), buildPageHtml(cfg), 'utf8');
    }
    buildSitemap();
    console.log(`Generated ${PAGES.length} static tool pages and updated sitemap.xml.`);
}

run();
