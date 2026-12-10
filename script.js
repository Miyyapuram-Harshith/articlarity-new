

// handle redirect param (optional)
const params = new URLSearchParams(window.location.search);
const redirectPath = params.get("redirect");

if (redirectPath) {
    history.replaceState(null, "", redirectPath);
}
const appRoot = document.getElementById('app-root');
let geminiApiKey = localStorage.getItem('articlarity_api_key') || '';
// Globals
let PDFLib = null;
let jsPDF = null;

// Initialization
// Initialization
function initApp() {
    try {
        if (window.PDFLib) PDFLib = window.PDFLib;
        if (window.jspdf) jsPDF = window.jspdf.jsPDF;
    } catch (e) {
        console.error("Lib Init Error:", e);
    }
    render();
}


// --- TEMPLATES ---

// 1. DASHBOARD (Home) - UPDATED 
const dashboardPage = `
    <div class="max-w-6xl mx-auto space-y-16">
        
        <!-- Hero Section -->
        <div class="text-center py-16 px-4">
            <h1 class="text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-white mb-6 tracking-tight">
                Smart tools for every mind — <br class="hidden md:block">
                <span class="bg-gradient-to-r from-blue-600 to-indigo-600 text-transparent bg-clip-text">from students to creators</span>
            </h1>
            <p class="text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed mb-10">
                A complete suite of free, privacy-focused tools. Process files locally on your device—no uploads, no waiting.
            </p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
                <button onclick="document.getElementById('tools-section').scrollIntoView({behavior: 'smooth'})" 
                    class="bg-blue-600 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-blue-700 shadow-lg shadow-blue-600/30 transition-all hover:scale-105">
                    🚀 Explore Tools
                </button>
            </div>

            <!-- Popular Tools Links -->
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-8 animate-fade-in delay-100">
                <span class="font-semibold text-slate-700 dark:text-slate-300">Popular Tools:</span> 
                <a href="/file-merger/" class="text-blue-600 dark:text-blue-400 hover:underline hover:text-blue-700 dark:hover:text-blue-300 transition-colors mx-1">Universal Merger (PDF & PPTX)</a>, 
                <a href="/pdf-splitter/" class="text-blue-600 dark:text-blue-400 hover:underline hover:text-blue-700 dark:hover:text-blue-300 transition-colors mx-1">Universal & PDF Splitter</a>, 
                <a href="/pdf-arranger/" class="text-blue-600 dark:text-blue-400 hover:underline hover:text-blue-700 dark:hover:text-blue-300 transition-colors mx-1">PDF & PPTX Arranger</a>, 
                <a href="/img-to-pdf/" class="text-blue-600 dark:text-blue-400 hover:underline hover:text-blue-700 dark:hover:text-blue-300 transition-colors mx-1">Image to PDF</a>, 
                <a href="/pdf-tools/" class="text-blue-600 dark:text-blue-400 hover:underline hover:text-blue-700 dark:hover:text-blue-300 transition-colors mx-1">Compress PDF</a>, 
                <a href="/ipynb-to-pdf/" class="text-blue-600 dark:text-blue-400 hover:underline hover:text-blue-700 dark:hover:text-blue-300 transition-colors mx-1">IPYNB to PDF</a>
            </p>
        </div>
        
        <!-- Tools Grid -->
        <div id="tools-section" class="scroll-mt-24 space-y-12">
            
            <!-- Category: PDF Tools -->
            <div>
                <h3 class="text-2xl font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                    <span class="bg-red-100 text-red-600 dark:text-red-400 p-2 rounded-lg text-xl">📄</span> PDF Tools
                </h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    ${createToolCard('Universal Merger', 'Combine PDF, PPTX, PPT, Images & Text locally into PDF or PPTX.', '/file-merger/', '🧩', 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400', 'border-red-100 hover:border-red-300')}
                    ${createToolCard('Universal & PDF Splitter', 'Split PDF, PPTX/PPT slides, Images (grid), CSV/Text, ZIP & any binary file locally.', '/pdf-splitter/', '✂️', 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400', 'border-red-100 hover:border-red-300')}
                    ${createToolCard('Img to PDF', 'Convert JPG, PNG, etc., to a single PDF.', '/img-to-pdf', '📸', 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400', 'border-red-100 hover:border-red-300')}
                    ${createToolCard('PDF Compressor', 'Shrink PDF file size instantly.', '/pdf-tools', '🗜️', 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400', 'border-red-100 hover:border-red-300')}
                    ${createToolCard('PDF & PPTX Arranger', 'Reorder, rotate, duplicate & delete PDF pages or PPT/PPTX slides.', '/pdf-arranger/', '📑', 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400', 'border-red-100 hover:border-red-300')}
                    ${createToolCard('Watermark PDF', 'Add customized text watermarks.', '/watermark', '✒️', 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400', 'border-red-100 hover:border-red-300')}
                    ${createToolCard('Page Numberer', 'Add page numbers to PDF documents.', '/pagenumber', '🔢', 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400', 'border-red-100 hover:border-red-300')}
                    ${createToolCard('IPYNB to PDF', 'Convert Jupyter Notebooks to polished PDFs.', '/ipynb-to-pdf', '📓', 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400', 'border-orange-100 hover:border-orange-300')}
                </div>
            </div>

            <!-- Category: Image & Video -->
            <div>
                <h3 class="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                    <span class="bg-green-100 text-green-600 dark:text-green-400 p-2 rounded-lg text-xl">🖼️</span> Image & Video
                </h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    ${createToolCard('Smart Img Compressor', 'Compress to specific size (<100KB).', '/compressor', '📉', 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400', 'border-green-100 hover:border-green-300')}
                   
                    ${createToolCard('QR Generator', 'Create custom QR codes.', '/qr', '📱', 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400', 'border-green-100 hover:border-green-300')}
                </div>
            </div>

            <!-- Category: AI & Writing -->
            <div>
                <h3 class="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                    <span class="bg-purple-100 text-purple-600 dark:text-purple-400 p-2 rounded-lg text-xl">✍️</span> Writing &amp; Text Tools
                </h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    ${createToolCard('AI Humanizer', 'Polish AI drafts into clearer, natural writing (uses your Gemini key; text sent to Google).', '/humanizer/', '✨', 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400', 'border-purple-100 hover:border-purple-300')}
                    ${createToolCard('Case Converter', 'UPPER, lower, Title Case transformations locally.', '/case/', 'Aa', 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400', 'border-purple-100 hover:border-purple-300')}
                    ${createToolCard('Word Counter Pro', 'Count words, chars, and paragraphs offline.', '/counter/', '📊', 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400', 'border-purple-100 hover:border-purple-300')}
                </div>
            </div>

            <!-- Category: Student Utilities -->
            <div>
                <h3 class="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                    <span class="bg-yellow-100 text-yellow-600 dark:text-yellow-400 p-2 rounded-lg text-xl">🎓</span> Student &amp; Utility Kit
                </h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    ${createToolCard('Application Kit', 'Prepare exam photos, clean signatures &amp; certificates to exact KB limits.', '/application-kit/', '🪪', 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400', 'border-emerald-100 hover:border-emerald-300')}
                    ${createToolCard('Scan to PDF + OCR', 'Camera scans cleanly enhanced with optional EN/HI/TE OCR.', '/scan-to-pdf/', '📷', 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400', 'border-blue-100 hover:border-blue-300')}
                    ${createToolCard('Assignment Builder', 'Cover page + scans/PDFs + numbers in one pass.', '/assignment-builder/', '📚', 'bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400', 'border-violet-100 hover:border-violet-300')}
                    ${createToolCard('Attendance Calc', 'Check if you can skip or need to attend classes.', '/attendance/', '📅', 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400', 'border-yellow-100 hover:border-yellow-300')}
                </div>
            </div>

        </div>

        <!-- Features / Why Us Section -->
        <section class="grid md:grid-cols-3 gap-8 py-12 border-t border-slate-200 dark:border-slate-700">
            <div class="p-6 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl mb-4">🔒</div>
                <h3 class="text-xl font-bold text-slate-900 dark:text-white mb-2">Files Stay On Your Device</h3>
                <p class="text-slate-600 dark:text-slate-400">Your files in our PDF, image, and student tools are processed locally in your browser. (Exception: AI Humanizer sends pasted text directly to Google Gemini via your key; ads and code libraries load over the network.)</p>
            </div>
            <div class="p-6 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center text-2xl mb-4">⚡</div>
                <h3 class="text-xl font-bold text-slate-900 dark:text-white mb-2">Built for Phone &amp; Desktop</h3>
                <p class="text-slate-600 dark:text-slate-400">One page rendered at a time cleanly in memory — no slow cloud queues, logins, or uploads required.</p>
            </div>
            <div class="p-6 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                <div class="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center text-2xl mb-4">💎</div>
                <h3 class="text-xl font-bold text-slate-900 dark:text-white mb-2">Free &amp; Honest</h3>
                <p class="text-slate-600 dark:text-slate-400">Ad-supported free access with plain-language trade-off notes whenever rasterization or OCR caveats apply.</p>
            </div>
        </section>

        <!-- FAQ Section -->
        <section class="max-w-3xl mx-auto py-8">
            <h2 class="text-3xl font-bold text-slate-900 dark:text-white text-center mb-10">Frequently Asked Questions</h2>
            
            <div class="space-y-6">
                <div>
                    <h4 class="text-lg font-bold text-slate-900 dark:text-white mb-2">Is Articlarity free with no sign-up?</h4>
                    <p class="text-slate-600 dark:text-slate-400">Yes. No accounts or logins are required. We support hosting through Google AdSense ads.</p>
                </div>
                <div>
                    <h4 class="text-lg font-bold text-slate-900 dark:text-white mb-2">Do PDF and Image tools upload files to a server?</h4>
                    <p class="text-slate-600 dark:text-slate-400">No. Document, presentation, and image files stay on your device and process in-browser via JS, Canvas, and WebAssembly.</p>
                </div>
                <div>
                    <h4 class="text-lg font-bold text-slate-900 dark:text-white mb-2">How does the AI Humanizer handle my text?</h4>
                    <p class="text-slate-600 dark:text-slate-400">AI Humanizer uses your own Google Gemini API key stored locally in your browser and sends only the draft text you submit directly to Google’s Gemini API to improve clarity and natural flow.</p>
                </div>
            </div>
        </section>

    </div>
`;

function createToolCard(title, desc, link, icon, iconBg = 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400', borderClass = 'border-gray-200 dark:border-slate-700') {
    return `
    <a href="${link}" class="tool-card block bg-white dark:bg-slate-800 p-6 rounded-xl border ${borderClass} shadow-sm hover:shadow-md transition-all group">
        <div class="w-12 h-12 ${iconBg} rounded-lg flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">${icon}</div>
        <h3 class="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:text-blue-400 transition-colors">${title}</h3>
        <p class="text-gray-500 dark:text-slate-400 text-sm leading-relaxed">${desc}</p>
    </a>`;
}

// 2. UNIVERSAL MERGER (PDF, PPTX, PPT, IMAGES & TEXT - 100% CLIENT-SIDE)
const universalMergerPage = `
    <div class="max-w-7xl mx-auto bg-white dark:bg-slate-800 p-4 sm:p-6 lg:p-8 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700">
        
        <!-- Tool Header -->
        <div class="mb-6 sm:mb-8">
            <div class="flex flex-wrap items-center gap-2 mb-3">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    🔒 100% Client-Side JS • Zero Uploads
                </span>
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
                    ✨ Now Supports PPTX & PPT Slides
                </span>
            </div>
            <h1 class="text-2xl sm:text-3xl lg:text-4xl font-extrabold mb-3 text-slate-900 dark:text-white tracking-tight">
                Universal File Merger — Combine PDF, PPTX, PPT, Images & Text
            </h1>
            <p class="text-sm sm:text-base lg:text-lg text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                Merge PowerPoint presentations (<strong>.pptx</strong> &amp; <strong>.ppt</strong>), <strong>PDF</strong> documents, photos (<strong>JPG, PNG, WebP, SVG</strong>), and <strong>TXT/MD</strong> notes directly in your browser. Reorder, rotate, duplicate, and export as a searchable PDF or PPTX deck.
            </p>
        </div>

        <!-- Upload Dropzone -->
        <div class="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-3 sm:p-5 lg:p-6 border border-slate-200 dark:border-slate-700 mb-8">
            <label id="merger-dropzone" for="universal-merger-input"
                class="cursor-pointer bg-white dark:bg-slate-800 border-2 border-dashed border-blue-400 dark:border-blue-500/70 hover:bg-blue-50/70 dark:hover:bg-blue-900/20 rounded-2xl flex flex-col items-center justify-center p-6 sm:p-10 transition-all group shadow-sm hover:shadow-md min-h-[180px] sm:min-h-[210px] text-center">
                <span class="text-4xl sm:text-5xl mb-3 group-hover:scale-110 transition-transform">📂</span>
                <span class="font-extrabold text-lg sm:text-xl text-slate-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    Tap or Drag &amp; Drop Files Here
                </span>
                <span class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-lg">
                    Supports <strong>PDF</strong>, <strong>PPTX</strong>, <strong>PPT</strong>, <strong>JPG / PNG / WebP / GIF / SVG</strong>, and <strong>TXT / MD / CSV</strong>
                </span>
                <span class="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-bold shadow-sm group-hover:bg-blue-700 transition-colors">
                    + Choose Files from Device
                </span>
                <input type="file" id="universal-merger-input" accept=".pdf,.pptx,.ppt,.ppsx,image/*,.txt,.md,.csv,.log" multiple class="hidden">
            </label>

            <!-- Progress Indicator -->
            <div id="merger-status" class="hidden mt-5 p-4 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-xl">
                <div class="flex items-center justify-between text-xs sm:text-sm font-bold text-blue-800 dark:text-blue-200 mb-2">
                    <span id="merger-status-text">Processing files locally...</span>
                </div>
                <div class="w-full h-2.5 bg-blue-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div id="merger-progress-bar" class="h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-200" style="width: 10%;"></div>
                </div>
            </div>

            <!-- Interactive Workspace -->
            <div id="merger-ui" class="hidden mt-6 space-y-5">
                
                <!-- Top Stats + Add More -->
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                        <h2 class="font-extrabold text-slate-800 dark:text-white text-base sm:text-lg">
                            Workspace (<span id="merger-page-count" class="text-blue-600 dark:text-blue-400">0</span> items)
                        </h2>
                        <p id="merger-file-summary" class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">No pages loaded</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="document.getElementById('universal-merger-input').click()"
                            class="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-colors">
                            + Add More Files
                        </button>
                        <button type="button" id="btn-merger-clear"
                            class="px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 hover:bg-red-100 transition-colors">
                            Clear All
                        </button>
                    </div>
                </div>

                <!-- Filters & Quick Toolbar (Mobile-First Wrap) -->
                <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div id="merger-filters" class="flex flex-wrap items-center gap-1.5">
                        <button type="button" data-filter="all" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-sm">All</button>
                        <button type="button" data-filter="pdf" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">PDF</button>
                        <button type="button" data-filter="slides" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">PPT / PPTX</button>
                        <button type="button" data-filter="image" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">Images</button>
                        <button type="button" data-filter="text" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">Text</button>
                    </div>

                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" id="btn-merger-undo" disabled class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-600">↶ Undo</button>
                        <button type="button" id="btn-merger-redo" disabled class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-600">↷ Redo</button>
                        <button type="button" id="btn-merger-reverse" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600">⇅ Reverse</button>
                        <button type="button" id="btn-merger-blank" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600">+ Blank Page</button>
                    </div>
                </div>

                <!-- Batch Selection Bar -->
                <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-100/80 dark:bg-slate-800/70 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="font-bold text-slate-600 dark:text-slate-300 mr-1">Selected: <span id="merger-selected-count" class="text-blue-600 dark:text-blue-400">0</span></span>
                        <button type="button" id="btn-merger-sel-all" class="px-2.5 py-1 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-semibold hover:bg-blue-50 dark:hover:bg-slate-600">All</button>
                        <button type="button" id="btn-merger-sel-odd" class="px-2.5 py-1 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-semibold hover:bg-blue-50 dark:hover:bg-slate-600">Odd</button>
                        <button type="button" id="btn-merger-sel-even" class="px-2.5 py-1 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-semibold hover:bg-blue-50 dark:hover:bg-slate-600">Even</button>
                        <button type="button" id="btn-merger-sel-none" class="px-2.5 py-1 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-semibold hover:bg-blue-50 dark:hover:bg-slate-600">None</button>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" id="btn-merger-rot-sel" disabled class="px-3 py-1 rounded-md bg-blue-600 text-white font-bold disabled:opacity-40 hover:bg-blue-700">↻ Rotate Selected</button>
                        <button type="button" id="btn-merger-del-sel" disabled class="px-3 py-1 rounded-md bg-red-600 text-white font-bold disabled:opacity-40 hover:bg-red-700">🗑 Delete Selected</button>
                    </div>
                </div>

                <!-- Visual Page & Slide Grid -->
                <div id="merger-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 min-h-[140px]">
                    <!-- Thumbnails -->
                </div>

                <!-- Export Configuration Panel -->
                <div class="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                    <div class="flex items-center justify-between">
                        <h3 class="font-bold text-sm sm:text-base text-slate-800 dark:text-white flex items-center gap-2">⚙️ Output &amp; Quality Settings</h3>
                        <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input type="checkbox" id="merger-opt-hidden" checked class="rounded text-blue-600 focus:ring-blue-500">
                            Include hidden PPTX slides
                        </label>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div>
                            <label for="merger-opt-filename" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">File Name</label>
                            <input type="text" id="merger-opt-filename" value="merged_articlarity"
                                class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                        </div>
                        <div>
                            <label for="merger-opt-pagesize" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Page Size</label>
                            <select id="merger-opt-pagesize" class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="auto" selected>Auto (Original / Slide Ratio)</option>
                                <option value="a4-portrait">A4 Portrait</option>
                                <option value="a4-landscape">A4 Landscape</option>
                                <option value="letter-portrait">US Letter</option>
                                <option value="16-9">16:9 Widescreen</option>
                            </select>
                        </div>
                        <div>
                            <label for="merger-opt-fit" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Slide / Image Fit</label>
                            <select id="merger-opt-fit" class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="contain" selected>Fit Inside (No Crop)</option>
                                <option value="cover">Fill Page (Cover)</option>
                            </select>
                        </div>
                        <div>
                            <label for="merger-opt-quality" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Slide Render DPI</label>
                            <select id="merger-opt-quality" class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="1.5">Fast (1.5x)</option>
                                <option value="2" selected>High Definition (2x)</option>
                                <option value="3">Print Ultra (3x)</option>
                            </select>
                        </div>
                        <div>
                            <label for="merger-opt-numbers" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Page Numbers</label>
                            <select id="merger-opt-numbers" class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="none" selected>No Page Numbers</option>
                                <option value="simple">1, 2, 3...</option>
                                <option value="of_total">Page 1 of N</option>
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        <button type="button" id="btn-universal-merge"
                            class="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3.5 sm:py-4 rounded-xl font-extrabold text-base sm:text-lg hover:shadow-lg transition-all hover:scale-[1.01] shadow-blue-500/25 disabled:opacity-50">
                            Merge &amp; Download PDF 🚀
                        </button>
                        <button type="button" id="btn-universal-export-pptx"
                            class="w-full bg-slate-900 dark:bg-slate-700 text-white py-3.5 sm:py-4 rounded-xl font-bold text-base sm:text-lg hover:bg-slate-800 dark:hover:bg-slate-600 transition-all shadow-sm disabled:opacity-50">
                            <span data-pptx-label>Export as PPTX Deck</span> 📊
                        </button>
                    </div>
                </div>

                <!-- Ready Banner -->
                <div id="merger-download-box" class="hidden p-4 sm:p-5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                        <p class="font-extrabold text-emerald-800 dark:text-emerald-200 text-base">✅ Your merged file is ready!</p>
                        <p id="merger-download-meta" class="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 mt-0.5"></p>
                    </div>
                    <div class="flex w-full sm:w-auto gap-2">
                        <button type="button" id="btn-merger-preview" class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 font-bold text-sm hover:bg-emerald-100">👁️ Preview</button>
                        <a id="merger-download-link" href="#" download="merged_articlarity.pdf"
                            class="flex-1 sm:flex-none text-center px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 shadow-sm">
                            ⬇ Download
                        </a>
                    </div>
                </div>

                <!-- Mobile Sticky Action Bar -->
                <div class="sm:hidden sticky bottom-3 z-30">
                    <button type="button" id="btn-merger-sticky-export"
                        class="w-full bg-blue-600 text-white py-3.5 rounded-2xl font-extrabold text-base shadow-xl shadow-blue-600/30 active:scale-95 transition-transform">
                        Merge &amp; Download PDF 🚀
                    </button>
                </div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate dark:prose-invert max-w-none space-y-8">
            <section>
                <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-3">Merge PowerPoint (PPT / PPTX), PDF, Images &amp; Text in One Browser Studio</h2>
                <p class="text-slate-600 dark:text-slate-300 leading-relaxed">
                    Whether you are combining lecture slides with scanned handwritten PDF notes, uniting a PowerPoint pitch deck with financial appendices, or turning photos and text notes into one submission-ready file, Articlarity’s Universal Visual Merger runs 100% locally in JavaScript inside your browser. Your slides and documents never touch a remote server.
                </p>
            </section>

            <section class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                    <h3 class="font-bold text-slate-900 dark:text-white mb-1.5">📊 Native PPTX &amp; PPT Engine</h3>
                    <p class="text-sm text-slate-600 dark:text-slate-400">Parses PowerPoint OpenXML (.pptx) themes, masters, layouts, tables, charts, gradients, images, and legacy binary (.ppt) slides directly in JS.</p>
                </div>
                <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                    <h3 class="font-bold text-slate-900 dark:text-white mb-1.5">🔍 Searchable PDF Output</h3>
                    <p class="text-sm text-slate-600 dark:text-slate-400">Embeds slide text cleanly as a searchable layer inside exported PDFs while keeping PDF pages crisp and vector-accurate.</p>
                </div>
                <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                    <h3 class="font-bold text-slate-900 dark:text-white mb-1.5">📱 Mobile-First Visual Grid</h3>
                    <p class="text-sm text-slate-600 dark:text-slate-400">Touch-ready reorder, rotate, duplicate, multi-select batch actions, and undo/redo built for phones, tablets, and desktops.</p>
                </div>
            </section>

            <section>
                <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Frequently Asked Questions</h2>
                <div class="space-y-3">
                    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                            Can I merge PPTX or PPT slides with a PDF file without uploading?
                            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                        </summary>
                        <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                            Yes! All .pptx, .ppt, .pdf, image, and text files are processed entirely client-side inside your browser using JavaScript and Canvas/PDF engines. Nothing is sent to any server.
                        </div>
                    </details>
                    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                            What is the difference between .pptx and legacy .ppt support?
                            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                        </summary>
                        <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                            Modern .pptx (OpenXML) decks render with full visual slide fidelity including themes, shapes, gradients, tables, charts, and speaker notes. Legacy binary .ppt (97–2003) files are parsed client-side from their binary streams to reconstruct slide titles, bullet text, and embedded images into clean slides.
                        </div>
                    </details>
                    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                            Can I reorder, rotate, or delete individual slides before merging?
                            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                        </summary>
                        <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                            Yes. Every page and slide appears as a visual card that you can drag-and-drop, move with arrow buttons, rotate 90°, duplicate, inspect speaker notes, or batch delete.
                        </div>
                    </details>
                    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                            Does it work on iPhone, Android, and desktop browsers?
                            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                        </summary>
                        <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                            Yes. The interface is engineered mobile-first with touch-friendly controls, sticky export buttons, and chunked rendering so mobile devices handle multi-slide decks smoothly.
                        </div>
                    </details>
                </div>
            </section>
        </article>
    </div>
`;

// 3. IMAGE TO PDF CONVERTER
const imgToPdfPage = `
    <div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">
        
        <div class="mb-12">
            <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">Image to PDF Converter</h1>
            <p class="text-lg text-gray-600 dark:text-slate-300 mb-8 max-w-2xl">
                Convert your photos (JPG, PNG, GIF, BMP, WebP) into a high-quality PDF document. 
                Great for creating portfolios, sharing photo albums, or submitting scanned assignments.
            </p>
            
            <div class="bg-gray-50 dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-700">
                <div class="flex gap-4 mb-6">
                    <label class="flex-1 cursor-pointer bg-white dark:bg-slate-800 border-2 border-dashed border-blue-400 hover:bg-blue-50 dark:bg-blue-900/20 rounded-xl flex flex-col items-center justify-center p-8 transition-all shadow-sm hover:shadow-md h-48">
                        <span class="text-4xl mb-4 group-hover:scale-110 transition-transform">📸</span>
                        <span class="font-bold text-blue-700 dark:text-blue-300 text-lg">Add Images</span>
                        <span class="text-sm text-blue-400 mt-1">JPG, PNG, GIF, WEBP</span>
                        <input type="file" id="img-to-pdf-input" accept="image/*" multiple class="hidden">
                    </label>
                </div>

                <div id="img-to-pdf-ui" class="hidden">
                    <div class="flex flex-col sm:flex-row justify-between items-center mb-6 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 gap-4">
                         <div class="flex items-center gap-4">
                            <span class="font-bold text-gray-700 dark:text-slate-200 bg-gray-100 px-3 py-1 rounded-full text-sm">Images: <span id="img-count" class="text-blue-600 dark:text-blue-400">0</span></span>
                            <select id="pdf-size" class="border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 border p-2 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none">
                                <option value="a4">PDF Format: A4</option>
                                <option value="letter">PDF Format: US Letter</option>
                                <option value="fit">Fit to Image Size</option>
                            </select>
                         </div>
                         <button onclick="document.getElementById('img-to-pdf-input').click()" class="text-sm bg-blue-100 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-lg font-bold hover:bg-blue-200 transition-colors">
                            + Add More
                         </button>
                    </div>

                    <div id="img-grid" class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <!-- Thumbnails -->
                    </div>
                    
                    <button id="btn-convert-to-pdf" class="w-full bg-green-600 text-white py-4 rounded-xl font-bold text-xl hover:bg-green-700 transition-colors shadow-lg shadow-green-600/20">
                        Convert to PDF & Download
                    </button>
                </div>
                
                <div id="img-to-pdf-status" class="hidden mt-4 text-center font-bold text-gray-600 dark:text-slate-300 p-3 bg-gray-100 rounded-lg animate-pulse"></div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate max-w-none">
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Features</h3>
            <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>Multiple Files:</strong> Select 100+ images at once.</li>
                <li><strong>Auto-Fit:</strong> Automatically adjusts image to fit A4 page size nicely.</li>
                <li><strong>Visual Order:</strong> Images are added in the order you select them.</li>
            </ul>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Supported Formats</h3>
             <div class="flex gap-2 flex-wrap mb-8">
                <span class="bg-gray-100 px-3 py-1 rounded text-sm font-bold text-gray-600 dark:text-slate-300">JPG</span>
                <span class="bg-gray-100 px-3 py-1 rounded text-sm font-bold text-gray-600 dark:text-slate-300">PNG</span>
                <span class="bg-gray-100 px-3 py-1 rounded text-sm font-bold text-gray-600 dark:text-slate-300">WEBP</span>
                <span class="bg-gray-100 px-3 py-1 rounded text-sm font-bold text-gray-600 dark:text-slate-300">GIF</span>
            </div>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">FAQ</h3>
            <div class="space-y-4">
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Does it reduce image quality?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            No by default. It embeds images at their original quality. If you need a smaller file, you can use our PDF Compressor tool afterward.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            What image formats are supported?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            We support all common formats including JPG, PNG, WEBP, GIF, and BMP.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I combine multiple images?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. You can select or drag-and-drop hundreds of images at once and convert them into a single scrolled PDF.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            How do I rearrange the images?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Simply drag the image thumbnails into your preferred sequence before clicking 'Convert'.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Does it work offline?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. Once the page is loaded, you can disconnect from the internet and convert files securely.
        </div>
    </details>
            </div>
            <div class="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                <p>This tool is optimized for students, teachers, professionals, and daily computer users. It works on laptops, mobile browsers, and tablets without installation. All processing happens inside your browser for maximum speed and privacy.</p>
            </div>
        </article>
    </div>
`;

// 4. UNIVERSAL FILE & PDF SPLITTER (100% CLIENT-SIDE)
const pdfSplitterPage = `
    <div class="max-w-7xl mx-auto bg-white dark:bg-slate-800 p-4 sm:p-6 lg:p-8 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700">
        
        <div class="mb-6 sm:mb-8">
            <div class="flex flex-wrap items-center gap-2 mb-3">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
                    🔒 100% Client-Side JS • Zero Server Uploads
                </span>
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    ✨ PDF • PPTX/PPT • Images • CSV/Text • ZIP • Any File
                </span>
            </div>
            <h1 class="text-2xl sm:text-3xl lg:text-4xl font-extrabold mb-3 text-slate-900 dark:text-white tracking-tight">
                Universal File &amp; PDF Splitter — Split PDF, PPTX Slides, Images, CSV &amp; Any File
            </h1>
            <p class="text-sm sm:text-base lg:text-lg text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                Visually extract PDF pages or PowerPoint slides, split by max MB size, slice high-res images into grids or posters, split massive CSV/text logs while keeping headers, or split and rejoin any large binary file privately in your browser.
            </p>
        </div>

        <div class="bg-slate-50 dark:bg-slate-900/60 p-3 sm:p-5 lg:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 mb-10 space-y-5">
            
            <!-- Dropzone -->
            <label id="split-dropzone" for="split-input"
                class="cursor-pointer bg-white dark:bg-slate-800 border-2 border-dashed border-red-400 dark:border-red-500/70 hover:bg-red-50/60 dark:hover:bg-red-900/20 rounded-2xl flex flex-col items-center justify-center p-6 sm:p-10 transition-all group shadow-sm hover:shadow-md min-h-[175px] text-center">
                <span class="text-4xl sm:text-5xl mb-3 group-hover:scale-110 transition-transform">✂️</span>
                <span class="font-extrabold text-lg sm:text-xl text-slate-800 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400">
                    Tap or Drag &amp; Drop Any File to Split
                </span>
                <span class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-xl">
                    <strong>PDF</strong> • <strong>PPTX / PPT</strong> • <strong>JPG / PNG / WebP</strong> • <strong>TXT / CSV / MD / JSON / LOG</strong> • <strong>ZIP</strong> • <strong>Any Binary File</strong>
                </span>
                <span class="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 text-white text-xs sm:text-sm font-bold shadow-sm group-hover:bg-red-700 transition-colors">
                    + Select File from Device
                </span>
                <input type="file" id="split-input" accept="*/*" class="hidden">
            </label>

            <!-- Rejoin Binary Parts Bar -->
            <div class="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-800 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm">
                <span class="text-slate-600 dark:text-slate-300 font-medium">
                    🧩 Have <code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 font-mono">.part001</code> chunks from a binary split? Rejoin them locally:
                </span>
                <label class="cursor-pointer shrink-0 px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white font-bold text-xs hover:bg-slate-800 transition-colors">
                    Select Parts to Rejoin
                    <input type="file" id="split-rejoin-input" multiple class="hidden">
                </label>
            </div>

            <!-- Progress Indicator -->
            <div id="split-status" class="hidden p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl">
                <div class="flex items-center justify-between text-xs sm:text-sm font-bold text-red-800 dark:text-red-200 mb-2">
                    <span id="split-status-text">Analyzing file locally...</span>
                </div>
                <div class="w-full h-2.5 bg-red-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div id="split-progress-bar" class="h-full bg-gradient-to-r from-red-600 to-orange-500 transition-all duration-200" style="width: 10%;"></div>
                </div>
            </div>

            <!-- Workspace -->
            <div id="split-workspace" class="hidden space-y-5">
                
                <!-- File Info Header -->
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div class="min-w-0">
                        <h2 id="split-file-name" class="font-extrabold text-slate-800 dark:text-white text-base sm:text-lg truncate">document.pdf</h2>
                        <p id="split-file-meta" class="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5"></p>
                    </div>
                    <button type="button" id="btn-split-reset"
                        class="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-red-50 hover:text-red-600 text-xs font-bold transition-colors">
                        ↺ Choose Another File
                    </button>
                </div>

                <!-- PANEL 1: PDF / PPTX / PPT VISUAL SPLITTER -->
                <div id="split-panel-visual" class="hidden space-y-5">
                    <div class="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div>
                                <label for="split-visual-mode" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Split Method</label>
                                <select id="split-visual-mode" class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-semibold outline-none focus:ring-2 focus:ring-red-500">
                                    <option value="range">Extract Custom Pages / Ranges</option>
                                    <option value="all">Explode Every Page / Slide (ZIP)</option>
                                    <option value="chunk">Split into Equal N-Page Parts (ZIP)</option>
                                    <option value="maxsize">Split Under Max Size (MB) [PDF]</option>
                                    <option value="delete">Remove Specific Pages &amp; Keep Rest</option>
                                    <option value="odd_even">Separate Odd &amp; Even Pages (ZIP)</option>
                                </select>
                            </div>

                            <div id="split-range-wrap">
                                <label for="split-range" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Pages / Ranges (e.g. 1-3, 5, 8-END)</label>
                                <input id="split-range" type="text" placeholder="e.g. 1-3, 5, 8-END"
                                    class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-red-500">
                            </div>

                            <div id="split-chunk-wrap" class="hidden">
                                <label for="split-chunk-size" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Pages / Slides per File</label>
                                <input id="split-chunk-size" type="number" min="1" value="2"
                                    class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-red-500">
                            </div>

                            <div id="split-max-mb-wrap" class="hidden">
                                <label for="split-max-mb" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Max Size per PDF (MB)</label>
                                <input id="split-max-mb" type="number" min="0.1" step="0.5" value="2"
                                    class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-red-500">
                            </div>

                            <div>
                                <label for="split-output-format" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Output Format</label>
                                <select id="split-output-format" class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-semibold outline-none focus:ring-2 focus:ring-red-500">
                                    <option value="pdf">PDF Document (.pdf)</option>
                                </select>
                            </div>
                        </div>

                        <div id="split-group-range-wrap" class="pt-1">
                            <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                                <input type="checkbox" id="split-range-separate" class="rounded text-red-600 focus:ring-red-500">
                                Save each comma-separated range as its own separate file inside a ZIP
                            </label>
                        </div>
                    </div>

                    <!-- Quick Selection Presets -->
                    <div class="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-800 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                        <span class="font-bold text-slate-700 dark:text-slate-200">
                            Tap thumbnails to select: <span id="split-visual-sel-count" class="text-red-600 dark:text-red-400">0</span> / <span id="split-visual-total-count">0</span>
                        </span>
                        <div class="flex flex-wrap gap-1.5">
                            <button type="button" id="btn-split-sel-all" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50 dark:hover:bg-slate-600">All</button>
                            <button type="button" id="btn-split-sel-odd" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50 dark:hover:bg-slate-600">Odd</button>
                            <button type="button" id="btn-split-sel-even" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50 dark:hover:bg-slate-600">Even</button>
                            <button type="button" id="btn-split-sel-half1" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50 dark:hover:bg-slate-600">1st Half</button>
                            <button type="button" id="btn-split-sel-half2" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50 dark:hover:bg-slate-600">2nd Half</button>
                            <button type="button" id="btn-split-sel-none" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50 dark:hover:bg-slate-600">Clear</button>
                        </div>
                    </div>

                    <!-- Visual Grid -->
                    <div id="split-visual-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                        <!-- Page / Slide Thumbnails -->
                    </div>
                </div>

                <!-- PANEL 2: IMAGE GRID / POSTER SLICER -->
                <div id="split-panel-image" class="hidden bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <h3 class="font-bold text-slate-800 dark:text-white text-sm sm:text-base">🖼️ Image Grid, Carousel &amp; Poster Tile Slicer</h3>
                        <div class="flex flex-wrap gap-1.5 text-xs">
                            <button type="button" data-img-preset="1x3" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50">1×3 Carousel</button>
                            <button type="button" data-img-preset="2x2" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50">2×2 Grid</button>
                            <button type="button" data-img-preset="3x3" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50">3×3 Instagram</button>
                            <button type="button" data-img-preset="4x4" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 font-semibold hover:bg-red-50">4×4 Poster</button>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                            <label for="split-img-rows" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Rows</label>
                            <input id="split-img-rows" type="number" min="1" max="12" value="2" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                        </div>
                        <div>
                            <label for="split-img-cols" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Columns</label>
                            <input id="split-img-cols" type="number" min="1" max="12" value="2" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                        </div>
                        <div>
                            <label for="split-img-overlap" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Print Overlap (%)</label>
                            <input id="split-img-overlap" type="number" min="0" max="20" value="0" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                        </div>
                        <div>
                            <label for="split-img-format" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Export As</label>
                            <select id="split-img-format" class="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-semibold">
                                <option value="png">PNG Tiles (ZIP)</option>
                                <option value="jpg">JPG Tiles (ZIP)</option>
                                <option value="pdf">Printable Poster PDF</option>
                            </select>
                        </div>
                    </div>
                    <div class="bg-slate-100 dark:bg-slate-900 p-3 rounded-xl flex justify-center overflow-auto">
                        <canvas id="split-image-canvas" class="max-w-full rounded-lg shadow"></canvas>
                    </div>
                </div>

                <!-- PANEL 3: TEXT / CSV / MARKDOWN / LOG SPLITTER -->
                <div id="split-panel-text" class="hidden bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <h3 class="font-bold text-slate-800 dark:text-white text-sm sm:text-base">📝 Text, CSV &amp; Log File Splitter</h3>
                        <span id="split-text-stats" class="text-xs font-bold text-blue-600 dark:text-blue-400"></span>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label for="split-text-mode" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Split Rule</label>
                            <select id="split-text-mode" class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-semibold">
                                <option value="lines">Every N Lines / Rows</option>
                                <option value="parts">Split into N Equal Files</option>
                                <option value="size">Max File Size (KB)</option>
                                <option value="delimiter">Split by Pattern / Regex / Heading</option>
                            </select>
                        </div>
                        <div>
                            <label id="split-text-param-label" for="split-text-param" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Lines / Rows per File</label>
                            <input id="split-text-param" type="number" value="500" class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                        </div>
                    </div>
                    <div id="split-text-csv-wrap" class="hidden">
                        <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                            <input type="checkbox" id="split-text-csv-header" checked class="rounded text-red-600">
                            Repeat CSV/TSV header row at the top of every split file
                        </label>
                    </div>
                    <pre id="split-text-preview" class="text-xs font-mono bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 max-h-40 overflow-auto text-slate-700 dark:text-slate-300"></pre>
                </div>

                <!-- PANEL 4: ZIP ARCHIVE & UNIVERSAL BINARY CHUNKER -->
                <div id="split-panel-binary" class="hidden bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <h3 class="font-bold text-slate-800 dark:text-white text-sm sm:text-base">📦 Universal Binary &amp; Archive Splitter</h3>
                        <span id="split-binary-stats" class="text-xs font-semibold text-slate-500 dark:text-slate-400"></span>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label for="split-binary-mode" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Split Action</label>
                            <select id="split-binary-mode" class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-semibold">
                                <option value="size">Split by Max Part Size (MB)</option>
                                <option value="parts">Split into N Equal Binary Parts</option>
                            </select>
                        </div>
                        <div id="split-binary-param-wrap">
                            <label id="split-binary-param-label" for="split-binary-param" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Max Part Size (MB)</label>
                            <input id="split-binary-param" type="number" min="0.01" step="0.5" value="5" class="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900">
                        </div>
                    </div>
                    <div id="split-zip-list-wrap" class="hidden space-y-2">
                        <p class="text-xs font-bold text-slate-600 dark:text-slate-300">Select ZIP entries to keep when extracting:</p>
                        <div id="split-zip-list" class="max-h-52 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl p-2 bg-slate-50 dark:bg-slate-900 space-y-1"></div>
                    </div>
                </div>

                <!-- Primary Action Button -->
                <button type="button" id="btn-split"
                    class="w-full bg-gradient-to-r from-red-600 to-orange-600 text-white py-3.5 sm:py-4 rounded-xl font-extrabold text-base sm:text-lg hover:shadow-lg transition-all shadow-red-600/25 disabled:opacity-50">
                    Split &amp; Download ✂️
                </button>

                <!-- Download Ready Banner -->
                <div id="split-download-box" class="hidden p-4 sm:p-5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                        <p class="font-extrabold text-emerald-800 dark:text-emerald-200 text-base">✅ Split complete!</p>
                        <p id="split-download-meta" class="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 mt-0.5"></p>
                    </div>
                    <div class="flex w-full sm:w-auto gap-2">
                        <button type="button" id="btn-split-preview" class="hidden flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 font-bold text-sm hover:bg-emerald-100">👁️ Preview</button>
                        <a id="split-download-link" href="#" download="split_output"
                            class="flex-1 sm:flex-none text-center px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 shadow-sm">
                            ⬇ Download
                        </a>
                    </div>
                </div>

                <!-- Mobile Sticky Split CTA -->
                <div class="sm:hidden sticky bottom-3 z-30">
                    <button type="button" id="btn-split-sticky"
                        class="w-full bg-red-600 text-white py-3.5 rounded-2xl font-extrabold text-base shadow-xl shadow-red-600/30 active:scale-95 transition-transform">
                        Split &amp; Download ✂️
                    </button>
                </div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate dark:prose-invert max-w-none space-y-8">
            <section>
                <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-3">Why Use Articlarity’s Universal &amp; PDF Splitter?</h2>
                <p class="text-slate-600 dark:text-slate-300 leading-relaxed">
                    Unlike basic PDF splitters that only cut pages blindly by number, Articlarity lets you visually inspect thumbnails, split PDFs under strict portal MB size limits, extract PowerPoint (.pptx and .ppt) slides losslessly, slice high-resolution banners or panoramas into printable tiles or social carousels, break huge CSV files while preserving column headers, and chunk any binary file with SHA-256 integrity checks—all 100% locally in JavaScript.
                </p>
            </section>

            <section class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                    <h3 class="font-bold text-slate-900 dark:text-white mb-1.5">📄 Visual &amp; Target-MB PDF Split</h3>
                    <p class="text-sm text-slate-600 dark:text-slate-400">Pick thumbnails by tap, extract custom ranges, separate odd/even pages, or automatically split oversized PDFs under 2 MB or 5 MB limits.</p>
                </div>
                <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                    <h3 class="font-bold text-slate-900 dark:text-white mb-1.5">📊 PPTX, Images &amp; CSV Ready</h3>
                    <p class="text-sm text-slate-600 dark:text-slate-400">Split PowerPoint presentations into standalone .pptx decks or PDFs, slice images into NxM grids, and split CSVs keeping headers intact.</p>
                </div>
                <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                    <h3 class="font-bold text-slate-900 dark:text-white mb-1.5">📦 Any File Chunker &amp; Rejoiner</h3>
                    <p class="text-sm text-slate-600 dark:text-slate-400">Split ZIPs by selected entries or slice any large binary file into verified chunks—and rejoin .part files offline anytime.</p>
                </div>
            </section>

            <section>
                <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Frequently Asked Questions</h2>
                <div class="space-y-3">
                    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                            Can I split PowerPoint (PPTX/PPT), CSV, Images, and ZIP files too?
                            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                        </summary>
                        <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                            Yes! Upload any file type—PDFs, PPTX/PPT presentations, JPG/PNG/WebP images, TXT/CSV/JSON/MD logs, ZIP archives, or binary files—and the splitter automatically opens the dedicated client-side splitting workspace for that format.
                        </div>
                    </details>
                    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                            How does Split Under Max Size (MB) work for PDFs?
                            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                        </summary>
                        <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                            Our client-side binary-search packer measures exact serialized page weights and groups consecutive pages into parts strictly below your chosen MB target (great for email and portal upload caps).
                        </div>
                    </details>
                    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                            When splitting a CSV file, does it keep the header row?
                            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                        </summary>
                        <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                            Yes. For .csv and .tsv files, the "Repeat CSV/TSV header row" option is enabled automatically so every split file remains a valid spreadsheet.
                        </div>
                    </details>
                    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                            Are any files uploaded to a server?
                            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                        </summary>
                        <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                            Never. All reading, rendering, splitting, and ZIP packaging run 100% locally inside your browser memory using JavaScript.
                        </div>
                    </details>
                </div>
            </section>
        </article>
    </div>
`;

async function loadSplitterModule() {
    if (window.ArticlaritySplitter) return window.ArticlaritySplitter;
    const isFile = window.location.protocol === 'file:';
    const prefix = isFile && document.querySelector('script[src*="../script.js"]') ? '../' : (isFile ? '' : '/');
    const load = (src) => new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('Failed to load ' + src));
        document.head.appendChild(s);
    });
    if (!window.ArticlarityPptEngine) await load(prefix + 'assets/ppt-engine.js');
    if (!window.ArticlaritySplitter) await load(prefix + 'assets/splitter-studio.js');
    return window.ArticlaritySplitter;
}

function initPdfSplitter() {
    if (window.ArticlaritySplitter) {
        window.ArticlaritySplitter.init();
        return;
    }
    loadSplitterModule()
        .then((splitter) => splitter.init())
        .catch((err) => console.error('Splitter init error:', err));
}
// ... (Attendance, Compressor, PDF Compressor, Humanizer, Password, etc. pages are unchanged) ...
const attendancePage = `
    <div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">
        
        <div class="mb-12">
            <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">Attendance Calculator</h1>
            <p class="text-lg text-gray-600 dark:text-slate-300 mb-8 max-w-2xl">
                Attendance Calc is a smart, browser-based attendance calculator that helps students check whether they need to attend or can safely skip classes. 
                Just enter your attended classes and total classes, and the tool instantly tells you your percentage.
            </p>
            
            <div class="bg-yellow-50 dark:bg-yellow-900/20 p-6 rounded-2xl border border-yellow-100 max-w-lg mx-auto">
                <div class="space-y-6">
                    <div>
                        <label class="block text-sm font-bold text-gray-700 dark:text-slate-200 mb-2">Total Classes Conducted</label>
                        <input type="number" id="att-total" class="w-full bg-white dark:bg-slate-900 text-gray-900 dark:text-white border-2 border-gray-200 dark:border-slate-700 p-4 rounded-xl text-xl font-bold focus:border-yellow-500 outline-none" placeholder="e.g. 50">
                    </div>
                    <div>
                        <label class="block text-sm font-bold text-gray-700 dark:text-slate-200 mb-2">Classes Attended</label>
                        <input type="number" id="att-present" class="w-full bg-white dark:bg-slate-900 text-gray-900 dark:text-white border-2 border-gray-200 dark:border-slate-700 p-4 rounded-xl text-xl font-bold focus:border-yellow-500 outline-none" placeholder="e.g. 40">
                    </div>
                    <div>
                         <label class="block text-sm font-bold text-gray-700 dark:text-slate-200 mb-2">Target Percentage</label>
                        <input type="number" id="att-target" class="w-full bg-white dark:bg-slate-900 text-gray-900 dark:text-white border-2 border-gray-200 dark:border-slate-700 p-4 rounded-xl text-xl font-bold focus:border-yellow-500 outline-none" value="75">
                    </div>
                </div>

                <div class="mt-8 space-y-4">
                    <button id="btn-calc-attendance" class="w-full bg-yellow-50 dark:bg-yellow-900/200 text-white py-4 rounded-xl font-bold text-xl hover:bg-yellow-600 shadow-lg shadow-yellow-500/20 transition-all hover:scale-[1.01]">
                        Calculate Status 📊
                    </button>
                    <div id="att-result" class="hidden p-6 bg-white dark:bg-slate-800 rounded-xl border border-yellow-200 text-center shadow-sm">
                         <p class="text-sm text-gray-500 dark:text-slate-400 uppercase tracking-wide font-semibold">Current Attendance</p>
                         <h3 id="att-percentage" class="text-4xl font-extrabold text-blue-600 dark:text-blue-400 my-2">0%</h3>
                        <div id="att-message" class="text-lg font-medium mt-4 p-3 rounded-lg"></div>
                    </div>
                </div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate max-w-none">
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Why use Attendance Calculator?</h3>
            <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-6">
                <li><strong>Avoid Shortages:</strong> Avoid attendance shortages and detentions.</li>
                <li><strong>Plan Leaves:</strong> Plan whether you can miss tomorrow’s class safely.</li>
                <li><strong>Meet Criteria:</strong> Helps maintain above 75% attendance rule mandated by most universities.</li>
            </ul>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Key Features</h3>
            <div class="grid md:grid-cols-3 gap-4 mb-8">
                 <div class="bg-gray-50 dark:bg-slate-900 p-4 rounded-lg border border-gray-100 dark:border-slate-800">
                    <h4 class="font-bold text-slate-800 dark:text-slate-100">Instant</h4>
                    <p class="text-sm text-slate-600 dark:text-slate-400">Calculates percentage instantly.</p>
                </div>
                <div class="bg-gray-50 dark:bg-slate-900 p-4 rounded-lg border border-gray-100 dark:border-slate-800">
                    <h4 class="font-bold text-slate-800 dark:text-slate-100">Predictive</h4>
                    <p class="text-sm text-slate-600 dark:text-slate-400">tells you how many classes to attend.</p>
                </div>
                <div class="bg-gray-50 dark:bg-slate-900 p-4 rounded-lg border border-gray-100 dark:border-slate-800">
                    <h4 class="font-bold text-slate-800 dark:text-slate-100">Private</h4>
                    <p class="text-sm text-slate-600 dark:text-slate-400">No login required, works offline.</p>
                </div>
            </div>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">FAQ</h3>
            <div class="space-y-4">
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Is this calculation accurate?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes, it uses the standard formula: (Presented / Total) * 100. It works for all universities and schools.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Does it save my data?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Your data is stored locally in your browser so you don't have to re-enter it next time. It is never sent to us.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            What if my target is 80%?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            You can adjust the 'Target Percentage' field to any number (e.g., 60, 75, 80, 85) to see how many classes you need.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Does it account for future classes?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            The 'Predictive' mode tells you exactly how many upcoming classes you must attend to hit your target.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Do I need to sign up?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            No account is required. The tool is free and open for everyone.
        </div>
    </details>
            </div>
            <div class="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                <p>This tool is optimized for students, teachers, professionals, and daily computer users. It works on laptops, mobile browsers, and tablets without installation. All processing happens inside your browser for maximum speed and privacy.</p>
            </div>
        </article>
    </div>
`;
const compressorPage = `
    <div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">
        
        <div class="mb-12">
            <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">Smart Image Compressor</h1>
            <p class="text-lg text-gray-600 dark:text-slate-300 mb-8 max-w-2xl">
                Smart Image Compressor reduces image file size to a specific target — including under 100KB — while preserving clarity. 
                Perfect for uploading documents, college forms, job portals, and online submissions.
            </p>
            
            <div class="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-2xl border border-green-100">
                <div id="drop-zone" class="bg-white dark:bg-slate-800 border-2 border-dashed border-green-400 rounded-xl p-10 text-center cursor-pointer hover:bg-green-50 dark:bg-green-900/20 transition-colors shadow-sm">
                    <span class="text-5xl block mb-2">📉</span>
                    <p class="text-xl font-bold text-green-700">Click or Drag Image</p>
                    <p class="text-sm text-green-500 mt-1">JPG, PNG, WEBP supported</p>
                    <input type="file" id="img-input" class="hidden" accept="image/*">
                </div>

                <div id="img-controls" class="hidden mt-8 space-y-6 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm">
                    <div class="flex gap-2 p-1 bg-gray-100 rounded-lg">
                        <button id="mode-manual" class="flex-1 py-2 rounded-md bg-white dark:bg-slate-800 shadow-sm text-sm font-bold text-gray-800 dark:text-slate-100 transition-all">Manual Control</button>
                        <button id="mode-auto" class="flex-1 py-2 rounded-md text-gray-500 dark:text-slate-400 text-sm font-bold hover:bg-gray-200 transition-all">Target Size (KB)</button>
                    </div>

                    <!-- Manual UI -->
                    <div id="manual-ui">
                        <div class="flex justify-between mb-2">
                            <label class="font-bold text-gray-700 dark:text-slate-200">Quality Level</label>
                            <span class="font-mono bg-blue-100 text-blue-800 dark:text-blue-200 px-2 rounded"><span id="qual-val">80</span>%</span>
                        </div>
                        <input type="range" id="qual-slider" min="1" max="100" value="80" class="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600">
                        <p class="text-xs text-gray-400 mt-2 text-right">Lower % = Smaller Size</p>
                    </div>

                    <!-- Auto UI -->
                    <div id="auto-ui" class="hidden space-y-3">
                        <label class="block text-sm font-bold text-gray-700 dark:text-slate-200">Target File Size (KB)</label>
                        <div class="flex gap-2">
                            <input type="number" id="target-kb" value="100" class="w-full min-h-[44px] border-2 border-gray-200 dark:border-slate-700 p-3 rounded-lg focus:border-green-500 outline-none bg-white dark:bg-slate-900" placeholder="e.g. 50">
                            <button id="btn-auto-compress" class="min-h-[44px] bg-green-600 text-white px-6 rounded-lg font-bold hover:bg-green-700">Go</button>
                        </div>
                        <div id="img-exam-presets" class="flex flex-wrap gap-2 pt-1">
                            <button type="button" data-preset-kb="20" class="px-2.5 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold">Signature ≤20 KB</button>
                            <button type="button" data-preset-kb="50" class="px-2.5 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold">Exam Photo ≤50 KB</button>
                            <button type="button" data-preset-kb="100" class="px-2.5 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold">Portal ≤100 KB</button>
                            <button type="button" data-preset-kb="300" class="px-2.5 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold">Document ≤300 KB</button>
                            <a href="/application-kit/" class="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold">Need exact px dimensions? Open Application Kit →</a>
                        </div>
                        <p class="text-xs text-gray-500 dark:text-slate-400">Exam portal rules change by notice — verify exact KB &amp; pixel requirements before uploading.</p>
                    </div>

                    <div class="grid grid-cols-2 gap-4 text-center bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <div>
                            <p class="text-xs text-gray-500 dark:text-slate-400 uppercase font-bold tracking-wider">Original</p>
                            <p id="orig-size" class="text-lg font-bold text-slate-700 dark:text-slate-300">0 KB</p>
                        </div>
                        <div class="border-l border-slate-200 dark:border-slate-700">
                            <p class="text-xs text-gray-500 dark:text-slate-400 uppercase font-bold tracking-wider">Compressed</p>
                            <p id="new-size" class="text-lg font-bold text-green-600 dark:text-green-400">0 KB</p>
                        </div>
                    </div>
                    
                    <div class="flex flex-col sm:flex-row gap-4">
                        <a id="dl-img-btn" class="flex-1 block bg-green-600 text-white text-center py-4 rounded-xl font-bold hover:bg-green-700 shadow-lg shadow-green-600/20 transition-transform hover:scale-[1.02] cursor-pointer">
                            Download Image 💾
                        </a>
                        <button id="preview-img-btn" class="flex-1 bg-gray-800 text-white text-center py-4 rounded-xl font-bold hover:bg-gray-900 shadow-lg transition-transform hover:scale-[1.02]">
                            Compare Preview 👁️
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate max-w-none">
             <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Why is this useful?</h3>
             <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-6">
                <li><strong>Portals:</strong> Many portals demand under 100KB photos.</li>
                <li><strong>Speed:</strong> Faster uploads on slow networks.</li>
                <li><strong>Storage:</strong> Save space on your device.</li>
            </ul>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Key Features</h3>
            <div class="grid md:grid-cols-2 gap-6 mb-8">
                <div class="flex gap-4">
                    <span class="text-2xl">🎯</span>
                    <div>
                        <h4 class="font-bold text-slate-800 dark:text-slate-100">Target Size Mode</h4>
                        <p class="text-sm text-slate-600 dark:text-slate-400">Compress specific KB size (e.g. 50KB) magically.</p>
                    </div>
                </div>
                <div class="flex gap-4">
                     <span class="text-2xl">⚡</span>
                    <div>
                        <h4 class="font-bold text-slate-800 dark:text-slate-100">Instant Preview</h4>
                        <p class="text-sm text-slate-600 dark:text-slate-400">Compare before and after side-by-side.</p>
                    </div>
                </div>
            </div>
            
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">FAQ</h3>
            <div class="space-y-4">
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Does it overwrite my original image?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            No. The compressed image is saved as a new file, leaving your original photo untouched.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I specify an exact file size?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. Use the 'Target Size' mode to request a specific limit, like 50KB or 100KB, and we will adjust quality to fit.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Which formats can be compressed?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            It works best with JPG, PNG, and WEBP files.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Is the compression lossy?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes, it intelligently reduces data while maintaining visual clarity. You can control the aggressiveness using the slider.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Is it safe for personal photos?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. Processing is local. Your photos never leave your device.
        </div>
    </details>
            </div>
            <div class="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                <p>This tool is optimized for students, teachers, professionals, and daily computer users. It works on laptops, mobile browsers, and tablets without installation. All processing happens inside your browser for maximum speed and privacy.</p>
            </div>
        </article>
    </div>
`;
const pdfPage = `
    <div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">
        
        <div class="mb-12">
            <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">PDF Compressor</h1>
            <p class="text-lg text-gray-600 dark:text-slate-300 mb-8 max-w-2xl">
                PDF Compressor reduces the size of heavy PDF documents without ruining text clarity or image quality. 
                Perfect for job portals, online submissions, academic work, and email attachments that demand specific size limits.
            </p>
            
            <div class="bg-red-50 dark:bg-red-900/20 p-6 rounded-2xl border border-red-100">
                <input type="file" id="pdf-input" accept=".pdf" class="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-white dark:bg-slate-800 file:text-red-700 hover:file:bg-red-100 mb-6 cursor-pointer">
                
                <div id="pdf-status" class="hidden">
                    <div class="w-full bg-gray-200 rounded-full h-2.5 mb-2">
                        <div id="pdf-progress" class="bg-red-600 h-2.5 rounded-full" style="width: 0%"></div>
                    </div>
                    <p id="pdf-status-text" class="text-sm text-center text-gray-600 dark:text-slate-300">Processing...</p>
                </div>

                <!-- Quality Slider -->
                <div class="mb-6 mt-4 p-4 bg-white dark:bg-slate-800 rounded-xl border border-red-100">
                    <label class="block text-sm font-bold text-gray-700 dark:text-slate-200 mb-2">
                        Compression Aggressiveness: <span id="pdf-qual-val" class="text-red-600 dark:text-red-400">70</span>%
                    </label>
                    <input type="range" id="pdf-qual-slider" min="10" max="100" value="70" class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-red-600">
                    <p class="text-xs text-gray-500 dark:text-slate-400 mt-2">Lower % = Smaller File Size. 70% is recommended for balanced quality.</p>
                </div>

                <!-- Size Comparison UI -->
                <div class="grid grid-cols-2 gap-4 text-center bg-white dark:bg-slate-800 p-4 rounded-lg mt-4 mb-4 border border-red-100">
                    <div><p class="text-xs text-gray-500 dark:text-slate-400 uppercase tracking-widest">Original Size</p><p id="pdf-orig-size" class="font-bold text-gray-800 dark:text-slate-100">0 KB</p></div>
                    <div class="border-l border-red-100"><p class="text-xs text-green-600 dark:text-green-400 uppercase tracking-widest">Compressed</p><p id="pdf-new-size" class="font-bold text-green-600 dark:text-green-400">0 KB</p></div>
                </div>

                <div id="pdf-actions" class="hidden flex flex-col sm:flex-row gap-4 mt-6">
                    <a id="dl-pdf-btn" class="flex-1 block bg-gradient-to-r from-red-600 to-red-700 text-white text-center py-4 rounded-xl font-bold shadow-lg shadow-red-600/30 hover:scale-[1.01] transition-all cursor-pointer" download>Download PDF 💾</a>
                    <button id="preview-pdf-btn" class="flex-1 bg-gray-800 text-white text-center py-4 rounded-xl font-bold hover:bg-gray-900 shadow-lg">Preview 👀</button>
                </div>
                
                <div id="pdf-computing" class="hidden text-center mt-4">
                    <p class="text-sm font-semibold text-red-600 dark:text-red-400 animate-pulse">Calculating Size...</p>
                </div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate max-w-none">
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Advantages</h3>
            <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>Resolution:</strong> Keeps resolution readable while discarding unused data.</li>
                <li><strong>Privacy:</strong> Works offline inside browser.</li>
                <li><strong>Engine:</strong> Fast compression engine suitable for large multi-page documents.</li>
            </ul>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">How to Operate</h3>
            <ol class="list-decimal pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>Upload PDF:</strong> Select your file.</li>
                <li><strong>Select Level:</strong> Use the slider to choose how much to compress.</li>
                <li><strong>Save:</strong> Download the compressed file instantly.</li>
            </ol>
            
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">FAQ</h3>
            <div class="space-y-4">
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            How much can it reduce file size?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Typically 40-90%, depending on the content. Scanned documents with images compress the best.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Does it make text blurry?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            We use smart vector compression which keeps text sharp while optimizing images. Readability is preserved.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Does it work on scanned PDFs?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. It is highly effective at shrinking scanned documents by optimizing the embedded page images.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Is there a page limit?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            There is no hard limit, but very large files (e.g., 200MB+) might require a device with more RAM.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I use this for official uploads?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. It creates standard compatible PDFs perfect for portals like government sites or job applications.
        </div>
    </details>
            </div>
            <div class="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                <p>This tool is optimized for students, teachers, professionals, and daily computer users. It works on laptops, mobile browsers, and tablets without installation. All processing happens inside your browser for maximum speed and privacy.</p>
            </div>
        </article>
    </div>
`;
const humanizerPage = `
    <div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-5 sm:p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
        
        <div class="mb-10">
            <h1 class="text-2xl sm:text-3xl font-extrabold mb-3 text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-4">AI Text Humanizer — Clearer, More Natural Writing</h1>
            <p class="text-base sm:text-lg text-slate-600 dark:text-slate-300 mb-5 max-w-2xl">
                Turn stiff, repetitive, or overly formal AI drafts into clearer, natural-sounding prose with smoother transitions and readability — using your own Google Gemini API key.
            </p>
            <div class="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200 mb-6">
                <strong>Clear Privacy Disclosure:</strong> Unlike our local PDF, image, and student tools where files stay strictly on your device, AI Text Humanizer sends the draft text you paste directly from your browser to <strong>Google Gemini</strong> (<code class="text-xs">generativelanguage.googleapis.com</code>) using your locally saved API key. Avoid pasting confidential personal or medical secrets.
            </div>
            
            <div class="bg-purple-50 dark:bg-purple-900/20 p-4 sm:p-6 rounded-2xl border border-purple-100 dark:border-purple-800">
                <div class="mb-6">
                    <label for="api-key" class="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">Enter your Google Gemini API Key <span class="text-slate-400 font-normal">(saved only in browser localStorage)</span></label>
                    <div class="flex gap-2">
                         <input type="password" id="api-key" class="flex-1 min-h-[44px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-3 rounded-xl focus:border-purple-500 outline-none" placeholder="AIzaSy...">
                         <button type="button" onclick="saveKey()" class="min-h-[44px] bg-slate-800 text-white px-5 rounded-xl font-bold hover:bg-slate-900">Save</button>
                    </div>
                </div>

                <div class="grid md:grid-cols-2 gap-6">
                    <div>
                        <label for="human-input" class="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">Input Rough Draft</label>
                        <textarea id="human-input" class="w-full h-64 p-4 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 rounded-xl focus:border-purple-500 outline-none resize-none" placeholder="Paste draft text here..."></textarea>
                    </div>
                    <div>
                        <label class="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">Clearer Version</label>
                        <div id="human-result" class="w-full h-64 p-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl overflow-y-auto text-slate-700 dark:text-slate-200 whitespace-pre-wrap text-sm">Refined text will appear here...</div>
                    </div>
                </div>

                <button id="btn-humanize" class="w-full min-h-[48px] mt-6 bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3.5 rounded-xl font-bold text-lg hover:shadow-lg transition-all">
                    ✨ Polish Writing for Clarity
                </button>
            </div>
        </div>

        <article class="prose prose-slate dark:prose-invert max-w-none space-y-6">
            <h2 class="text-2xl font-bold text-slate-900 dark:text-white">How AI Humanizer Helps Your Writing</h2>
            <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300">
                <li><strong>Natural Rhythm:</strong> Smooths stiff phrasing and varies monotonous sentence structure.</li>
                <li><strong>Cleaner Clarity:</strong> Simplifies jargon while preserving your intended meaning — always review edits carefully.</li>
                <li><strong>Bring Your Own Key (BYOK):</strong> You control your own Gemini quota directly without creating an Articlarity account.</li>
            </ul>

            <div id="art-related-tools"></div>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white">FAQ</h3>
            <div class="space-y-3">
                <details class="group bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Does my text stay offline like the PDF tools?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-sm text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
                        No. Generating rewritten suggestions requires calling Google’s Gemini API from your browser with your API key, so submitted text is processed by Google’s servers.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Does this guarantee passing AI detectors?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-sm text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
                        No tool can reliably guarantee AI detector scores, and we do not position this tool to circumvent academic policies. Use it to clarify tone, readability, and flow, then verify accuracy in your own voice.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Is my Gemini API key safe?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-sm text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
                        Your API key is saved only inside your browser’s localStorage and sent straight to Google when you click Polish. We never log or store it on an Articlarity server.
                    </div>
                </details>
            </div>
        </article>
    </div>
`;

const pdfArrangerPage = `
    <div class="max-w-7xl mx-auto bg-white dark:bg-slate-800 p-4 sm:p-6 lg:p-8 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700">
        
        <div class="mb-8">
            <div class="flex flex-wrap items-center gap-2 mb-3">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    🔒 100% Client-Side JS • No Upload
                </span>
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    📊 Lossless PPTX &amp; PDF Reordering
                </span>
            </div>
            <h1 class="text-2xl sm:text-3xl lg:text-4xl font-extrabold mb-3 text-slate-900 dark:text-white tracking-tight">
                PDF &amp; PPTX Arranger — Reorder, Rotate, Duplicate &amp; Delete Pages or Slides
            </h1>
            <p class="text-sm sm:text-base lg:text-lg text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                Visually rearrange <strong>PDF</strong> pages and PowerPoint (<strong>.pptx / .ppt</strong>) slides directly in your browser. Rotate, duplicate, insert blank slides, inspect speaker notes, undo/redo edits, and export as <strong>PDF</strong> or lossless native <strong>PPTX</strong>.
            </p>
        </div>

        <div class="bg-slate-50 dark:bg-slate-900/60 p-3 sm:p-5 lg:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 mb-10">
            <label id="arranger-dropzone" for="arranger-input"
                class="cursor-pointer bg-white dark:bg-slate-800 border-2 border-dashed border-blue-400 dark:border-blue-500/70 hover:bg-blue-50/70 dark:hover:bg-blue-900/20 rounded-2xl flex flex-col items-center justify-center p-6 sm:p-10 transition-all group shadow-sm hover:shadow-md min-h-[175px] text-center">
                <span class="text-4xl sm:text-5xl mb-3 group-hover:scale-110 transition-transform">📑</span>
                <span class="font-extrabold text-lg sm:text-xl text-slate-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    Tap or Drop PDF / PPTX / PPT Files
                </span>
                <span class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2">
                    Upload one or multiple <strong>.pdf</strong>, <strong>.pptx</strong>, or <strong>.ppt</strong> files to arrange together
                </span>
                <span class="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-bold shadow-sm group-hover:bg-blue-700 transition-colors">
                    + Select Document or Deck
                </span>
                <input type="file" id="arranger-input" accept=".pdf,.pptx,.ppt,.ppsx" multiple class="hidden">
            </label>

            <div id="arranger-status" class="hidden mt-5 p-4 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-xl">
                <div class="flex items-center justify-between text-xs sm:text-sm font-bold text-blue-800 dark:text-blue-200 mb-2">
                    <span id="arranger-status-text">Loading pages and slides...</span>
                </div>
                <div class="w-full h-2.5 bg-blue-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div id="arranger-progress-bar" class="h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-200" style="width: 10%;"></div>
                </div>
            </div>

            <div id="arranger-ui" class="hidden mt-6 space-y-5">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                        <h2 class="font-extrabold text-slate-800 dark:text-white text-base sm:text-lg">
                            Pages &amp; Slides (<span id="arranger-page-count" class="text-blue-600 dark:text-blue-400">0</span>)
                        </h2>
                        <p id="arranger-file-summary" class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">No pages loaded</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="document.getElementById('arranger-input').click()"
                            class="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-colors">
                            + Add Another File
                        </button>
                        <button type="button" id="btn-arranger-clear"
                            class="px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 hover:bg-red-100 transition-colors">
                            Clear
                        </button>
                    </div>
                </div>

                <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div id="arranger-filters" class="flex flex-wrap items-center gap-1.5">
                        <button type="button" data-filter="all" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-sm">All</button>
                        <button type="button" data-filter="pdf" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">PDF Pages</button>
                        <button type="button" data-filter="slides" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">PPT / PPTX Slides</button>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" id="btn-arranger-undo" disabled class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-600">↶ Undo</button>
                        <button type="button" id="btn-arranger-redo" disabled class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-200 dark:hover:bg-slate-600">↷ Redo</button>
                        <button type="button" id="btn-arranger-reverse" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600">⇅ Reverse Order</button>
                        <button type="button" id="btn-arranger-blank" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600">+ Blank Slide</button>
                    </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-100/80 dark:bg-slate-800/70 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="font-bold text-slate-600 dark:text-slate-300 mr-1">Selected: <span id="arranger-selected-count" class="text-blue-600 dark:text-blue-400">0</span></span>
                        <button type="button" id="btn-arranger-sel-all" class="px-2.5 py-1 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-semibold">All</button>
                        <button type="button" id="btn-arranger-sel-odd" class="px-2.5 py-1 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-semibold">Odd</button>
                        <button type="button" id="btn-arranger-sel-even" class="px-2.5 py-1 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-semibold">Even</button>
                        <button type="button" id="btn-arranger-sel-none" class="px-2.5 py-1 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-semibold">None</button>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" id="btn-arranger-rot-sel" disabled class="px-3 py-1 rounded-md bg-blue-600 text-white font-bold disabled:opacity-40 hover:bg-blue-700">↻ Rotate Selected</button>
                        <button type="button" id="btn-arranger-del-sel" disabled class="px-3 py-1 rounded-md bg-red-600 text-white font-bold disabled:opacity-40 hover:bg-red-700">🗑 Delete Selected</button>
                    </div>
                </div>

                <div id="arranger-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 min-h-[160px]">
                    <!-- Thumbnails go here -->
                </div>

                <!-- Export Options & Save Buttons -->
                <div class="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                    <div class="flex items-center justify-between">
                        <h3 class="font-bold text-sm sm:text-base text-slate-800 dark:text-white">⚙️ Export Configuration</h3>
                        <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input type="checkbox" id="arranger-opt-hidden" checked class="rounded text-blue-600 focus:ring-blue-500">
                            Include hidden slides
                        </label>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div>
                            <label for="arranger-opt-filename" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Output Name</label>
                            <input type="text" id="arranger-opt-filename" value="arranged_articlarity"
                                class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                        </div>
                        <div>
                            <label for="arranger-opt-pagesize" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">PDF Page Size</label>
                            <select id="arranger-opt-pagesize" class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="auto" selected>Auto (Original Size)</option>
                                <option value="a4-portrait">A4 Portrait</option>
                                <option value="a4-landscape">A4 Landscape</option>
                                <option value="letter-portrait">US Letter</option>
                                <option value="16-9">16:9 Presentation</option>
                            </select>
                        </div>
                        <div>
                            <label for="arranger-opt-fit" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Fit Mode</label>
                            <select id="arranger-opt-fit" class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="contain" selected>Fit Inside</option>
                                <option value="cover">Cover / Fill</option>
                            </select>
                        </div>
                        <div>
                            <label for="arranger-opt-quality" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Slide Render DPI</label>
                            <select id="arranger-opt-quality" class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="1.5">Fast (1.5x)</option>
                                <option value="2" selected>High Definition (2x)</option>
                                <option value="3">Print Ultra (3x)</option>
                            </select>
                        </div>
                        <div>
                            <label for="arranger-opt-numbers" class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Page Numbers</label>
                            <select id="arranger-opt-numbers" class="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="none" selected>None</option>
                                <option value="simple">1, 2, 3...</option>
                                <option value="of_total">Page 1 of N</option>
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        <button type="button" id="btn-save-arranger"
                            class="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3.5 sm:py-4 rounded-xl font-extrabold text-base sm:text-lg hover:shadow-lg transition-all shadow-blue-500/25 disabled:opacity-50">
                            Save &amp; Download PDF 📄
                        </button>
                        <button type="button" id="btn-arranger-export-pptx"
                            class="w-full bg-slate-900 dark:bg-slate-700 text-white py-3.5 sm:py-4 rounded-xl font-bold text-base sm:text-lg hover:bg-slate-800 dark:hover:bg-slate-600 transition-all shadow-sm disabled:opacity-50">
                            <span data-pptx-label>Save Lossless PPTX</span> 📊
                        </button>
                    </div>
                </div>

                <div id="arranger-download-box" class="hidden p-4 sm:p-5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                        <p class="font-extrabold text-emerald-800 dark:text-emerald-200 text-base">✅ Arranged file ready!</p>
                        <p id="arranger-download-meta" class="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 mt-0.5"></p>
                    </div>
                    <div class="flex w-full sm:w-auto gap-2">
                        <button type="button" id="btn-arranger-preview" class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 font-bold text-sm hover:bg-emerald-100">👁️ Preview</button>
                        <a id="arranger-download-link" href="#" download="arranged_articlarity.pdf"
                            class="flex-1 sm:flex-none text-center px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 shadow-sm">
                            ⬇ Download
                        </a>
                    </div>
                </div>

                <div class="sm:hidden sticky bottom-3 z-30">
                    <button type="button" id="btn-arranger-sticky-export"
                        class="w-full bg-blue-600 text-white py-3.5 rounded-2xl font-extrabold text-base shadow-xl shadow-blue-600/30 active:scale-95 transition-transform">
                        Save &amp; Download PDF 📄
                    </button>
                </div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate dark:prose-invert max-w-none space-y-6">
            <h2 class="text-2xl font-bold text-slate-900 dark:text-white">Organize PDF Pages &amp; PowerPoint Slides Visually</h2>
            <p class="text-slate-600 dark:text-slate-300 leading-relaxed">
                Rearranging slides or PDF pages shouldn’t require desktop software or uploading confidential decks to cloud servers. With Articlarity’s PDF &amp; PPTX Arranger, you can drag-and-drop pages, rotate sideways scans, duplicate template slides, undo mistakes instantly, and export either as a PDF or as a lossless native .pptx deck.
            </p>
            <h3 class="text-xl font-bold text-slate-900 dark:text-white">FAQ</h3>
            <div class="space-y-3">
                <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Does rearranging a .pptx keep my original PowerPoint formatting?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                        Yes! When you rearrange, duplicate, or delete slides in a .pptx file and click "Save Lossless PPTX", our client-side OOXML engine preserves your original shapes, animations, themes, fonts, and speaker notes natively.
                    </div>
                </details>
                <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Can I undo or redo changes while arranging?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                        Yes! Use the Undo/Redo toolbar buttons or press Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z at any time.
                    </div>
                </details>
                <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Can I mix PDF and PPT/PPTX files in the Arranger?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 pt-0 text-sm text-slate-600 dark:text-slate-400">
                        Yes. You can load PDFs, .pptx, and .ppt presentations together, organize all pages and slides visually, and export the combined result as a PDF or PPTX deck.
                    </div>
                </details>
            </div>
        </article>
    </div>
`;

const watermarkPage = `
    <div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">
        
        <div class="mb-12">
            <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">Add Watermark to PDF</h1>
            <p class="text-lg text-gray-600 dark:text-slate-300 mb-8 max-w-2xl">
                Watermark PDF helps you add custom text watermarks to documents. 
                Ideal for branding, copyright protection, draft labels, and secure sharing.
            </p>
            
            <div class="grid md:grid-cols-2 gap-8 bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100">
                <div>
                     <input type="file" id="watermark-input" accept=".pdf" class="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-white dark:bg-slate-800 file:text-blue-700 dark:text-blue-300 hover:file:bg-blue-100 mb-6 cursor-pointer shadow-sm">
                     
                     <div class="space-y-4 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-blue-100">
                        <div>
                            <label class="block font-bold mb-1 text-gray-700 dark:text-slate-200 text-sm">Watermark Text</label>
                            <input id="wm-text" type="text" value="CONFIDENTIAL" class="w-full border-2 border-gray-200 dark:border-slate-700 p-2 rounded-lg focus:border-blue-500 outline-none">
                        </div>
                        <div class="flex gap-4">
                            <div class="flex-1">
                                <label class="block font-bold mb-1 text-gray-700 dark:text-slate-200 text-sm">Size</label>
                                <input id="wm-size" type="number" value="50" class="w-full border-2 border-gray-200 dark:border-slate-700 p-2 rounded-lg focus:border-blue-500 outline-none">
                            </div>
                            <div class="flex-1">
                                <label class="block font-bold mb-1 text-gray-700 dark:text-slate-200 text-sm">Opacity (0-1)</label>
                                <input id="wm-opacity" type="number" value="0.5" step="0.1" max="1" class="w-full border-2 border-gray-200 dark:border-slate-700 p-2 rounded-lg focus:border-blue-500 outline-none">
                            </div>
                        </div>
                        <div>
                             <label class="block font-bold mb-1 text-gray-700 dark:text-slate-200 text-sm">Rotation: <span id="wm-rot-val">45 deg</span></label>
                             <input id="wm-rotation" type="range" min="0" max="360" value="45" class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600">
                        </div>
                        <div>
                            <label class="block font-bold mb-1 text-gray-700 dark:text-slate-200 text-sm">Color</label>
                            <input id="wm-color" type="color" value="#ff0000" class="w-full border p-1 rounded h-10 cursor-pointer">
                        </div>
                     </div>

                     <button id="btn-apply-watermark" class="w-full bg-blue-600 text-white py-4 rounded-xl font-bold mt-6 hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition-all hover:scale-[1.01]">Apply Watermark</button>
                </div>
                
                <div class="flex flex-col gap-4">
                    <div class="bg-gray-200 rounded-xl flex items-center justify-center p-4 relative overflow-hidden h-[400px] border-2 border-dashed border-gray-300 dark:border-slate-600">
                         <div id="wm-placeholder" class="text-gray-400 text-center absolute z-0">
                            <div class="text-4xl mb-2">👁️</div>
                            <p class="font-bold">Preview Area</p>
                         </div>
                         <canvas id="wm-preview-canvas" class="border shadow-lg relative z-10 hidden max-h-full max-w-full bg-white dark:bg-slate-800"></canvas>
                         <div id="wm-status" class="hidden absolute top-2 right-2 bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-bold shadow-md animate-pulse">Processing...</div>
                    </div>
                    
                    <div id="wm-result-actions" class="hidden w-full flex gap-4">
                        <button id="btn-wm-preview" class="flex-1 bg-gray-700 text-white py-3 rounded-lg font-bold hover:bg-gray-800 shadow">Full Screen</button>
                        <a id="btn-wm-download" class="flex-1 block bg-gradient-to-r from-green-600 to-emerald-600 text-white text-center py-3 rounded-lg font-bold hover:shadow-lg transition-all" download>Download PDF</a>
                    </div>
                </div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate max-w-none">
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Main Highlights</h3>
            <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>Custom:</strong> Custom input, font size, and color.</li>
                <li><strong>Privacy:</strong> Offline processing means no one sees your confidential files.</li>
                <li><strong>Free:</strong> Unlimited document usage.</li>
            </ul>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">How to Apply</h3>
             <ol class="list-decimal pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>Load PDF:</strong> Upload the document securely.</li>
                <li><strong>Customize:</strong> Type your text (e.g. DRAFT), choose opacity and rotation.</li>
                <li><strong>Download:</strong> Get your protected file instantly.</li>
            </ol>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">FAQ</h3>
            <div class="space-y-4">
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I change the watermark angle?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. Use the rotation slider to place text diagonally (45°), vertically (90°), or horizontally.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Is the watermark permanent?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. Once applied and downloaded, the watermark becomes a permanent part of the PDF page content.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I adjust transparency?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. You can control the opacity (0.0 to 1.0) to make the watermark subtle or bold.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I use an image as a watermark?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Currently this tool supports Text watermarks only. Image watermarking is coming soon.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Does it cover all pages?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes, the watermark is applied to every page of the document automatically.
        </div>
    </details>
            </div>
            <div class="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                <p>This tool is optimized for students, teachers, professionals, and daily computer users. It works on laptops, mobile browsers, and tablets without installation. All processing happens inside your browser for maximum speed and privacy.</p>
            </div>
        </article>
    </div>
`;



const qrGeneratorPage = `
    <div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">
        
        <div class="mb-12">
            <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">QR Code Generator</h1>
            <p class="text-lg text-gray-600 dark:text-slate-300 mb-8 max-w-2xl">
                Create instant QR codes for URLs, text, Wi-Fi passwords, or emails. 
                Customizable, fast, and secure. Download in high resolution.
            </p>
            
            <div class="bg-gray-50 dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-700 text-center">
                 <input id="qr-in" class="w-full border-2 border-gray-200 dark:border-slate-700 p-4 rounded-xl mb-6 outline-none focus:border-green-500 text-lg" placeholder="Enter link or text here (e.g. https://google.com)">
                
                <button onclick="genQR()" class="w-full sm:w-auto bg-green-600 text-white px-10 py-3 rounded-xl font-bold text-lg hover:bg-green-700 shadow-lg shadow-green-600/20 transition-all hover:scale-[1.05]">
                    Generate QR Code 📱
                </button>

                <div id="qr-out" class="mt-8 flex justify-center min-h-[200px] items-center">
                    <p class="text-gray-400 italic">QR Code will appear here...</p>
                </div>
                
                <a id="qr-download" class="hidden inline-block mt-6 text-green-600 dark:text-green-400 font-bold border-2 border-green-600 px-6 py-2 rounded-lg hover:bg-green-50 dark:bg-green-900/20 transition-colors cursor-pointer" download="qrcode.png">
                    Download PNG ⬇️
                </a>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate max-w-none">
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Uses</h3>
            <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>Business:</strong> Website links on business cards.</li>
                <li><strong>Wi-Fi:</strong> Share network login easily.</li>
                <li><strong>Events:</strong> Ticket scanning or info sheets.</li>
            </ul>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">FAQ</h3>
            <div class="space-y-4">
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Do these QR codes expire?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            No. They are static QR codes containing the text/link directly. They work forever.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I generate WiFi codes?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. Format your text like <code>WIFI:S:MyNetwork;T:WPA;P:MyPassword;;</code> and it will work.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            What format is the download?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            We provide high-quality PNG images compatible with all design software.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I change the color?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Currently we output standard high-contrast black and white for maximum scan reliability.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Is there a scan limit?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            No. Since it's a direct static code, you can scan it a billion times.
        </div>
    </details>
            </div>
            <div class="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                <p>This tool is optimized for students, teachers, professionals, and daily computer users. It works on laptops, mobile browsers, and tablets without installation. All processing happens inside your browser for maximum speed and privacy.</p>
            </div>
        </article>
    </div>
`;

const pageNumberPage = `
    <div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">
        
        <div class="mb-12">
            <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">Add Page Numbers to PDF</h1>
            <p class="text-lg text-gray-600 dark:text-slate-300 mb-8 max-w-2xl">
                Insert page numbers into your PDF document instantly. 
                Choose position, style, and font size. Essential for legal bundles and thesis submissions.
            </p>
            
            <div class="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100">
                <input type="file" id="pagenum-input" accept=".pdf" class="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-white dark:bg-slate-800 file:text-blue-700 dark:text-blue-300 hover:file:bg-blue-100 mb-6 cursor-pointer shadow-sm">
                
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-blue-100 mb-6">
                    <div>
                        <label class="block font-bold mb-2 text-sm text-gray-700 dark:text-slate-200">Position</label>
                        <select id="pg-pos" class="w-full border-2 border-gray-200 dark:border-slate-700 p-2 rounded-lg focus:border-blue-500 outline-none">
                            <option value="bottom-center">Bottom Center</option>
                            <option value="bottom-right">Bottom Right</option>
                            <option value="bottom-left">Bottom Left</option>
                            <option value="top-center">Top Center</option>
                            <option value="top-right">Top Right</option>
                            <option value="top-left">Top Left</option>
                        </select>
                    </div>
                    <div>
                        <label class="block font-bold mb-2 text-sm text-gray-700 dark:text-slate-200">Format</label>
                        <select id="pg-fmt" class="w-full border-2 border-gray-200 dark:border-slate-700 p-2 rounded-lg focus:border-blue-500 outline-none">
                            <option value="nb">1</option>
                            <option value="pg_nb">Page 1</option>
                            <option value="nb_of_total">1 of n</option>
                            <option value="pg_nb_of_total">Page 1 of n</option>
                        </select>
                    </div>
                     <div>
                        <label class="block font-bold mb-2 text-sm text-gray-700 dark:text-slate-200">Font Size</label>
                        <input type="number" id="pg-size" value="12" class="w-full border-2 border-gray-200 dark:border-slate-700 p-2 rounded-lg focus:border-blue-500 outline-none">
                    </div>
                    <div>
                         <label class="block font-bold mb-2 text-sm text-gray-700 dark:text-slate-200">Start Number</label>
                        <input type="number" id="pg-start" value="1" class="w-full border-2 border-gray-200 dark:border-slate-700 p-2 rounded-lg focus:border-blue-500 outline-none">
                    </div>
                </div>
        
                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                         <button id="btn-add-pagenums" class="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700 mb-4 shadow-lg shadow-blue-600/20 transition-all hover:scale-[1.01]">
                            Insert Numbers 🔢
                         </button>
                         <div id="pg-result-actions" class="hidden flex gap-4">
                             <a id="btn-pg-download" class="flex-1 block bg-green-600 text-white text-center py-3 rounded-xl font-bold hover:bg-green-700 shadow cursor-pointer" download>Download PDF</a>
                             <button id="btn-pg-preview" class="flex-1 bg-gray-700 text-white text-center py-3 rounded-xl font-bold hover:bg-gray-800 shadow">Preview</button>
                        </div>
                    </div>
                    <div class="bg-gray-200 rounded-xl flex items-center justify-center p-4 h-[250px] relative border-2 border-dashed border-gray-300 dark:border-slate-600">
                        <div id="pg-placeholder" class="text-gray-400 text-center absolute z-0 flex flex-col items-center">
                            <span class="text-4xl mb-2">👁️</span>
                            <span>Preview</span>
                        </div>
                        <canvas id="pg-preview-canvas" class="border shadow-lg hidden max-h-full max-w-full relative z-10 bg-white dark:bg-slate-800"></canvas>
                    </div>
                </div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate max-w-none">
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Features</h3>
            <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>Customizable:</strong> Choose font size and starting number.</li>
                <li><strong>Flexible:</strong> Formats like "Page 1 of 50" supported.</li>
                <li><strong>Secure:</strong> Does not upload your document anywhere.</li>
            </ul>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">FAQ</h3>
            <div class="space-y-4">
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I start numbering from page 5?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Yes. Set the 'Start Number' to 5 (or any number) to customize the sequence.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I skip the first page?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            Currently it applies to all pages, but you can remove the first page using our Splitter tool first if needed.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            What format should I use?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            'Page 1 of N' is best for formal documents, while simple numbers work for drafts.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Can I change the font?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            It uses a standard Helvetica/Arial font for maximum compatibility.
        </div>
    </details>
            
    <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
        <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
            Does it cover text?
            <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
            It places the number in the margin. If your text has no margins, it might overlap.
        </div>
    </details>
            </div>
            <div class="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                <p>This tool is optimized for students, teachers, professionals, and daily computer users. It works on laptops, mobile browsers, and tablets without installation. All processing happens inside your browser for maximum speed and privacy.</p>
            </div>
        </article>
    </div>
`;

const caseConverterPage = `
<div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">

    <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">
        Case Converter
    </h1>

    <p class="text-lg text-gray-600 dark:text-slate-300 mb-6">
        Convert text between Uppercase, Lowercase, Title Case, Sentence Case and more instantly.
    </p>

    <div class="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-2xl border border-purple-200 dark:border-purple-800">

        <textarea id="case-input"
            class="w-full h-48 p-4 border-2 border-purple-200 dark:border-purple-800 rounded-xl focus:border-purple-500 outline-none mb-4 text-lg bg-white dark:bg-slate-800 dark:text-white"
            placeholder="Type or paste your text here..."></textarea>

        <div class="flex justify-between text-sm mb-4 text-slate-600 dark:text-slate-300">
            <span>Characters: <strong id="char-count">0</strong></span>
            <span>Words: <strong id="word-count">0</strong></span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            <button onclick="convertCase('upper')" class="btn-case">UPPERCASE</button>
            <button onclick="convertCase('lower')" class="btn-case">lowercase</button>
            <button onclick="convertCase('title')" class="btn-case">Title Case</button>
            <button onclick="convertCase('sentence')" class="btn-case">Sentence case</button>
            <button onclick="convertCase('alternating')" class="btn-case">aLtErNaTiNg</button>
            <button onclick="convertCase('inverse')" class="btn-case">iNVERSE</button>
            <button onclick="copyCase()" class="col-span-2 bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700">
                Copy Result 📋
            </button>
        </div>
    </div>
</div>
`;
const wordCounterPage = `
<div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">

    <div class="mb-12">
        <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">
            Word Counter Pro
        </h1>

        <p class="text-lg text-gray-600 dark:text-slate-300 mb-8">
            Count words, characters (with and without spaces), sentences, and paragraphs in real-time.
            Perfect for essays, assignments, blog posts, LinkedIn captions, and social media writing.
        </p>

        <div class="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100">

            <textarea 
                id="wc-input"
                class="w-full h-64 p-4 border-2 border-blue-200 rounded-xl 
                       focus:border-blue-500 outline-none mb-6 text-lg 
                       bg-white dark:bg-slate-900 
                       text-slate-900 dark:text-white"
                placeholder="Start typing or paste your document here..."
            ></textarea>

            <div class="grid grid-cols-2 md:grid-cols-5 gap-4">

                <div class="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm text-center">
                    <span id="wc-words" class="block text-3xl font-bold text-blue-600 dark:text-blue-400">0</span>
                    <span class="text-xs text-gray-400 uppercase">Words</span>
                </div>

                <div class="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm text-center">
                    <span id="wc-chars" class="block text-3xl font-bold text-blue-600 dark:text-blue-400">0</span>
                    <span class="text-xs text-gray-400 uppercase">Characters</span>
                </div>

                <div class="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm text-center">
                    <span id="wc-spaces" class="block text-2xl font-bold text-gray-700 dark:text-slate-200">0</span>
                    <span class="text-xs text-gray-400">No Spaces</span>
                </div>

                <div class="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm text-center">
                    <span id="wc-sentences" class="block text-2xl font-bold text-gray-700 dark:text-slate-200">0</span>
                    <span class="text-xs text-gray-400">Sentences</span>
                </div>

                <div class="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm text-center">
                    <span id="wc-paragraphs" class="block text-2xl font-bold text-gray-700 dark:text-slate-200">0</span>
                    <span class="text-xs text-gray-400">Paragraphs</span>
                </div>

            </div>
        </div>
    </div>

    <article class="mt-12 space-y-8">

        <h2 class="text-2xl font-bold text-slate-900 dark:text-white">
            About This Word Counter Tool
        </h2>

        <p class="text-slate-700 dark:text-slate-300 leading-relaxed">
            This online Word Counter tool provides instant word count, character count, sentence detection,
            and paragraph tracking directly inside your browser. It is designed for students,
            content creators, bloggers, marketers, and professionals who need accurate writing metrics
            in real-time without installing any software.
        </p>

        <h2 class="text-2xl font-bold text-slate-900 dark:text-white">
            How to Use
        </h2>

        <p class="text-slate-700 dark:text-slate-300 leading-relaxed">
            Simply type or paste your content into the text area above. The tool automatically updates
            all statistics including total words, characters (with and without spaces), sentences,
            and paragraphs as you type.
        </p>

        <h2 class="text-2xl font-bold text-slate-900 dark:text-white">
            Key Benefits
        </h2>

        <ul class="list-disc pl-6 space-y-2 text-slate-700 dark:text-slate-300">
            <li>Real-time word tracking</li>
            <li>Counts characters with and without spaces</li>
            <li>Automatic sentence detection</li>
            <li>Paragraph identification</li>
            <li>No registration required</li>
            <li>100% privacy – text never leaves your device</li>
        </ul>

    </article>

</div>
`;
const privacyModePage = `
    <div class="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">
        
        <div class="mb-12">
            <h1 class="text-3xl font-bold mb-4 text-gray-900 dark:text-white border-b pb-4">Maximum Privacy Mode</h1>
            <p class="text-lg text-gray-600 dark:text-slate-300 mb-8 max-w-2xl">
                Articlarity is designed with a "Privacy First" architecture. 
                Learn how we process files securely without ever uploading them to a cloud server.
            </p>
            
            <div class="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100 mb-8">
                 <div class="flex items-start gap-4">
                    <span class="text-4xl">🛡️</span>
                    <div>
                        <h3 class="text-xl font-bold text-blue-900 mb-2">Offline Processing</h3>
                         <p class="text-blue-800 dark:text-blue-200 leading-relaxed">
                            Unlike most online tools, we do not have a backend server that sees your files. 
                            When you select a PDF or Image, it stays in your browser's memory (RAM). 
                            Our algorithms (WebAssembly) run directly on your device to process the data.
                        </p>
                    </div>
                </div>
            </div>

             <div class="grid md:grid-cols-2 gap-6">
                <div class="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 p-6 rounded-xl shadow-sm">
                    <div class="text-3xl mb-3">⚡</div>
                    <h4 class="font-bold text-gray-800 dark:text-slate-100 mb-2">Zero Latency</h4>
                    <p class="text-sm text-gray-600 dark:text-slate-300">Since there is no upload, there is no waiting time. Processing is instant.</p>
                </div>
                 <div class="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 p-6 rounded-xl shadow-sm">
                    <div class="text-3xl mb-3">🔐</div>
                    <h4 class="font-bold text-gray-800 dark:text-slate-100 mb-2">GDPR Compliant</h4>
                    <p class="text-sm text-gray-600 dark:text-slate-300">Your data never leaves your control, making it inherently compliant with data privacy laws.</p>
                </div>
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate max-w-none">
            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Technical Details</h3>
            <p class="text-slate-700 dark:text-slate-300 mb-6">
                We utilize technologies like <strong>WebAssembly (WASM)</strong> and <strong>PDF.js</strong> to bring desktop-class performance to the web.
            </p>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">FAQ</h3>
             <details class="group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center group-open:bg-slate-50 dark:group-open:bg-slate-800">
                    Does it work without internet?
                    <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                </summary>
                <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
                    Yes! Once the page loads, you can disconnect from WiFi and still use all tools fully.
                </div>
            </details>
            
            <div class="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                <p>This tool is optimized for students, teachers, professionals, and daily computer users. It works on laptops, mobile browsers, and tablets without installation. All processing happens inside your browser for maximum speed and privacy.</p>
            </div>
        </article>
    </div>
`;

const ipynbToPdfPage = `
    <style>
        /* Jupyter Notebook Styling Mimicry */
        .notebook-container {
            font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
            font-size: 14px;
            line-height: 1.5;
        }

        .cell {
            margin-bottom: 2rem;
            page-break-inside: avoid;
            overflow-wrap: break-word;
        }

        pre {
            overflow-wrap: break-word;
            word-wrap: break-word;
            white-space: pre-wrap;
        }

        .input-area {
            display: flex;
            flex-direction: column;
            margin-bottom: 0.5rem;
            background: #f7f7f7;
            border: 1px solid #cfcfcf;
            border-radius: 4px;
            overflow: hidden;
        }

        .dark .input-area {
            background: #1e293b;
            border-color: #334155;
        }

        .prompt {
            font-family: monospace;
            font-size: 12px;
            color: #303f9f;
            padding: 0.5rem;
            background: #e0e0e0;
            border-bottom: 1px solid #cfcfcf;
            user-select: none;
        }

        .dark .prompt {
            color: #93c5fd;
            background: #334155;
            border-color: #475569;
        }

        .input_area_code {
            padding: 0.5rem;
            font-family: monospace;
            overflow-x: auto;
        }

        .output_wrapper {
            margin-top: 0.5rem;
            padding-left: 0.5rem;
        }

        .output_subarea {
            padding: 0.5rem;
        }

        .output_text pre {
            margin: 0;
            white-space: pre-wrap;
            font-family: monospace;
            font-size: 13px;
        }

        .output_png img {
            max-width: 100%;
            height: auto;
            display: block;
        }

        /* Markdown Styles within Notebook */
        .markdown-cell {
            padding: 0.5rem 1rem;
            margin-bottom: 1rem;
        }

        .markdown-cell h1 {
            font-size: 2em;
            font-weight: bold;
            margin-bottom: 0.5em;
            border-bottom: 1px solid #eaecef;
            padding-bottom: 0.3em;
        }

        .markdown-cell h2 {
            font-size: 1.5em;
            font-weight: bold;
            margin-top: 1em;
            margin-bottom: 0.5em;
            border-bottom: 1px solid #eaecef;
            padding-bottom: 0.3em;
        }

        .markdown-cell h3 {
            font-size: 1.25em;
            font-weight: bold;
            margin-top: 1em;
            margin-bottom: 0.5em;
        }

        .markdown-cell p {
            margin-bottom: 1em;
        }

        .markdown-cell ul {
            list-style-type: disc;
            padding-left: 2em;
            margin-bottom: 1em;
        }

        .markdown-cell ol {
            list-style-type: decimal;
            padding-left: 2em;
            margin-bottom: 1em;
        }

        .markdown-cell blockquote {
            border-left: 4px solid #dfe2e5;
            color: #6a737d;
            padding-left: 1em;
            margin-left: 0;
        }

        .markdown-cell code {
            background-color: rgba(27, 31, 35, 0.05);
            border-radius: 3px;
            padding: 0.2em 0.4em;
            font-family: monospace;
        }

        .dark .markdown-cell code {
            background-color: rgba(255, 255, 255, 0.1);
        }

        .markdown-cell pre {
            background-color: #f6f8fa;
            border-radius: 3px;
            padding: 16px;
            overflow: auto;
            margin-bottom: 1em;
        }

        .dark .markdown-cell pre {
            background-color: #1e293b;
        }

        .markdown-cell table {
            border-collapse: collapse;
            width: 100%;
            margin-bottom: 1em;
        }

        .markdown-cell th,
        .markdown-cell td {
            border: 1px solid #dfe2e5;
            padding: 6px 13px;
        }

        .dark .markdown-cell th,
        .dark .markdown-cell td {
            border-color: #475569;
        }

        .markdown-cell tr:nth-child(2n) {
            background-color: #f6f8fa;
        }

        .dark .markdown-cell tr:nth-child(2n) {
            background-color: #1e293b;
        }

        .output_subarea table {
            border-collapse: collapse;
            width: 100%;
            margin-bottom: 1em;
            font-size: 14px;
        }

        .output_subarea th {
            background-color: #f3f4f6;
            font-weight: 600;
        }

        .output_subarea th,
        .output_subarea td {
            border: 1px solid #dfe2e5;
            padding: 6px 13px;
        }

        .dark .output_subarea th,
        .dark .output_subarea td {
            border-color: #475569;
        }

        .output_subarea tr:nth-child(2n) {
            background-color: #f6f8fa;
        }

        .dark .output_subarea tr:nth-child(2n) {
            background-color: #1e293b;
        }
    </style>

    <div class="max-w-5xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg">

        <div class="mb-10 text-center">
            <h1 class="text-4xl font-extrabold mb-4 text-slate-900 dark:text-white pb-2 flex items-center justify-center gap-3">
                <span class="text-orange-500">📓</span> IPYNB to PDF Converter – Convert Jupyter Notebook to PDF Online Free
            </h1>
            <p class="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
                Convert Jupyter Notebooks (.ipynb) to clean, professional PDFs.
                Process runs 100% locally in your browser.
            </p>
        </div>

        <!-- Upload Zone -->
        <div class="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 mb-8 transition-all" id="upload-container">
            <label id="drop-zone" class="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-orange-300 rounded-xl cursor-pointer bg-white dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-900/10 transition-colors group">
                <div class="flex flex-col items-center justify-center pt-5 pb-6">
                    <span class="text-5xl mb-4 group-hover:scale-110 transition-transform">📂</span>
                    <p class="mb-2 text-xl font-bold text-slate-700 dark:text-slate-200">Click to upload or drag .ipynb file</p>
                    <p class="text-sm text-slate-500 dark:text-slate-400">Supported: Jupyter Notebook (.ipynb)</p>
                </div>
                <input type="file" id="file-input" class="hidden" accept=".ipynb">
            </label>
        </div>

        <!-- Settings & Preview (Hidden Initially) -->
        <div id="workspace" class="hidden space-y-6">

            <!-- Toolbar -->
            <div class="flex flex-col md:flex-row justify-between items-center bg-slate-100 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 gap-4 sticky top-20 z-30 shadow-sm">
                <div class="flex items-center gap-4 flex-wrap">
                    <label class="flex items-center gap-2 cursor-pointer select-none text-sm font-semibold text-slate-700 dark:text-slate-300">
                        <input type="checkbox" id="toggle-code" checked class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500">
                        Show Code
                    </label>
                    <label class="flex items-center gap-2 cursor-pointer select-none text-sm font-semibold text-slate-700 dark:text-slate-300">
                        <input type="checkbox" id="toggle-output" checked class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500">
                        Show Output
                    </label>
                    <label class="flex items-center gap-2 cursor-pointer select-none text-sm font-semibold text-slate-700 dark:text-slate-300">
                        <input type="checkbox" id="toggle-markdown" checked class="w-4 h-4 text-blue-600 rounded focus:ring-blue-500">
                        Show Markdown
                    </label>
                </div>

                <div class="flex gap-2 w-full md:w-auto">
                    <button id="btn-reset" class="px-4 py-2 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg font-bold transition-colors">
                        Reset
                    </button>
                    <button id="btn-download" class="flex-1 md:flex-none px-6 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-bold shadow-lg shadow-orange-500/30 transition-transform hover:scale-105 flex items-center gap-2 justify-center">
                        <span>Download PDF</span> ⬇️
                    </button>
                </div>
            </div>

            <!-- Preview Area -->
            <div id="notebook-preview" class="notebook-container bg-white text-black p-8 md:p-16 border border-gray-200 shadow-xl min-h-[800px] mx-auto w-full max-w-[210mm]">
                <!-- Canvas Content will be injected here -->
            </div>
        </div>

        <!-- SEO Content -->
        <article class="prose prose-slate max-w-none mt-12 border-t border-slate-200 dark:border-slate-700 pt-8">
            <h2 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Free Online IPYNB to PDF Converter</h2>
            <p class="text-slate-700 dark:text-slate-300 mb-8 leading-relaxed">
                Transform your Jupyter Notebook (.ipynb) files into high-quality, professional PDF documents instantly with our reliable IPYNB to PDF converter. Whether you are a Data Science student submitting assignments, a Machine Learning learner sharing code analysis, or a developer presenting Kaggle results, this free online tool ensures your charts, Markdown formatting, and code snippets are perfectly preserved in a standalone PDF format. There is no need to install Python, LaTeX, or any complex command-line utilities.
            </p>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">How to Use the IPYNB Converter</h3>
            <ol class="list-decimal pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>Upload Notebook:</strong> Drag and drop your target .ipynb file into the upload zone above, or click to browse your device.</li>
                <li><strong>Review Output:</strong> Instantly preview how the rendered notebook will look. </li>
                <li><strong>Customize Formatting:</strong> Toggle visibility for Code, Markdown, and Output blocks to tailor the final document to your needs.</li>
                <li><strong>Download PDF:</strong> Click the "Download PDF" button to generate and save your formatted PDF locally.</li>
            </ol>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Key Features</h3>
            <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>Rich Rendering:</strong> Maintains accurate syntax highlighting, Markdown tables, mathematical equations (via MathJax), and inline plots.</li>
                <li><strong>Custom Toggles:</strong> Easily hide raw code cells and only show outputs, or vice versa.</li>
                <li><strong>Client-Side Processing:</strong> Your code never leaves your computer, ensuring total privacy.</li>
                <li><strong>Zero Installation:</strong> Completely browser-based, eliminating the need for strict dependency management or command-line setups.</li>
            </ul>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Common Use Cases</h3>
            <ul class="list-disc pl-5 space-y-2 text-slate-700 dark:text-slate-300 mb-8">
                <li><strong>B.Tech & University Students:</strong> Submit coursework and lab manuals cleanly.</li>
                <li><strong>Kaggle Users & ML Practitioners:</strong> Share exploratory data analysis (EDA) results with non-technical stakeholders safely.</li>
                <li><strong>Hackathon Participants:</strong> Export beautifully styled projects for quick judging.</li>
            </ul>

            <h3 class="text-2xl font-bold text-slate-900 dark:text-white mb-4">Frequently Asked Questions</h3>
            <div class="space-y-4 mb-10">
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Is it safe to convert my code?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        Yes! All file reading, rendering, and PDF generation processes happen entirely inside your web browser. No data is stored on or transmitted to external servers.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Do I need Python installed to use this?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        Not at all. This tool requires no local environments, pip packages, or Jupyter installations to convert your files.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Are embedded charts and data visualizations supported?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        Yes, standard visual outputs like line graphs, bar charts, and plot images are directly rendered into the final PDF.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Can I hide the raw Python code?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        Yes. Use the "Show Code" toggle at the top of the workspace to hide all input cells, leaving only the markdown and output blocks visible.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Will MathJax or LaTeX formulas render properly?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        Absolutely. The converter supports MathJax text-rendering, meaning all equation syntax remains clean and readable.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Why is this better than Jupyter's native export?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        Jupyter often requires pandoc, XeLaTeX, or nbconvert configurations which can break easily. Our service is simpler and just works out of the box.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Is there a file size limit for converting?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        The only limit is your browser's local memory. The majority of assignment and project notebooks upload and convert within seconds.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Do I have to pay to use this platform?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        No. The IPYNB to PDF converter is 100% free with no hidden charges, watermarks, or subscription tiers.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Can I use this on a mobile device or tablet?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        Yes, the tool is fully responsive and supports downloading PDF files directly to iPads, iPhones, and Android devices.
                    </div>
                </details>
                <details class="group bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer">
                    <summary class="font-semibold text-slate-800 dark:text-slate-100 p-4 list-none flex justify-between items-center">
                        Does the generated PDF include page numbers?
                        <span class="text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                    </summary>
                    <div class="p-4 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-3">
                        By default, the layout resembles an infinite scroll notebook. However, you can use our separate "Page Numberer" tool afterward to neatly add numbers.
                    </div>
                </details>
            </div>

            <div class="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
                <p class="text-sm text-slate-500 dark:text-slate-400 italic font-medium">
                    This IPYNB to PDF tool is optimized for students and developers who need fast, secure notebook conversion without installing additional software. All processing happens locally in your browser, ensuring complete data privacy.
                </p>
            </div>
        </article>
`;

function initIpynbToPdf() {
    const fileInput = document.getElementById('file-input');
    const dropZone = document.getElementById('drop-zone');
    const workspace = document.getElementById('workspace');
    const uploadContainer = document.getElementById('upload-container');
    const preview = document.getElementById('notebook-preview');
    const btnDownload = document.getElementById('btn-download');
    const btnReset = document.getElementById('btn-reset');

    const toggleCode = document.getElementById('toggle-code');
    const toggleOutput = document.getElementById('toggle-output');
    const toggleMarkdown = document.getElementById('toggle-markdown');

    let currentNotebookData = null;

    // Helper Functions
    function renderNotebook() {
        if (!currentNotebookData) return;

        preview.innerHTML = ''; // Clear existing
        const cells = currentNotebookData.cells;

        cells.forEach(cell => {
            const cellDiv = document.createElement('div');
            cellDiv.className = 'cell';

            // MARKDOWN CELLS
            if (cell.cell_type === 'markdown' && toggleMarkdown.checked) {
                const mdDiv = document.createElement('div');
                mdDiv.className = 'markdown-cell';
                const sourceText = Array.isArray(cell.source) ? cell.source.join('') : cell.source;
                if (window.marked) {
                    let htmlContent = marked.parse(sourceText);
                    if (window.DOMPurify) htmlContent = DOMPurify.sanitize(htmlContent);
                    mdDiv.innerHTML = htmlContent;
                } else {
                    mdDiv.textContent = sourceText; // Fallback
                }
                cellDiv.appendChild(mdDiv);
            }

            // CODE CELLS
            else if (cell.cell_type === 'code') {
                // Input (Code)
                if (toggleCode.checked) {
                    const inputDiv = document.createElement('div');
                    inputDiv.className = 'input-area';

                    const promptDiv = document.createElement('div');
                    promptDiv.className = 'prompt';
                    promptDiv.innerText = `In [${cell.execution_count || ' '}]:`;

                    const codePre = document.createElement('pre');
                    codePre.className = 'input_area_code language-python';
                    const sourceCode = Array.isArray(cell.source) ? cell.source.join('') : cell.source;
                    codePre.textContent = sourceCode;

                    inputDiv.appendChild(promptDiv);
                    inputDiv.appendChild(codePre);
                    cellDiv.appendChild(inputDiv);
                }

                // Output
                if (toggleOutput.checked && cell.outputs && cell.outputs.length > 0) {
                    const outputWrapper = document.createElement('div');
                    outputWrapper.className = 'output_wrapper';

                    cell.outputs.forEach(output => {
                        const subArea = document.createElement('div');
                        subArea.className = 'output_subarea';

                        // Text Output / Stream
                        if (output.output_type === 'stream') {
                            const pre = document.createElement('pre');
                            pre.className = 'output_text';
                            pre.textContent = Array.isArray(output.text) ? output.text.join('') : output.text;
                            subArea.appendChild(pre);
                        }
                        // Execute Result (Text)
                        else if (output.output_type === 'execute_result' || output.output_type === 'display_data') {
                            const data = output.data;

                            // Image (PNG/JPEG)
                            if (data['image/png']) {
                                const img = document.createElement('img');
                                const b64 = Array.isArray(data['image/png']) ? data['image/png'].join('') : data['image/png'];
                                img.src = 'data:image/png;base64,' + b64;
                                img.className = 'output_png';
                                subArea.appendChild(img);
                            }
                            else if (data['image/jpeg']) {
                                const img = document.createElement('img');
                                const b64 = Array.isArray(data['image/jpeg']) ? data['image/jpeg'].join('') : data['image/jpeg'];
                                img.src = 'data:image/jpeg;base64,' + b64;
                                img.className = 'output_jpeg';
                                subArea.appendChild(img);
                            }
                            // HTML Output
                            else if (data['text/html']) {
                                const div = document.createElement('div');
                                let htmlOutput = Array.isArray(data['text/html']) ? data['text/html'].join('') : data['text/html'];
                                if (window.DOMPurify) htmlOutput = DOMPurify.sanitize(htmlOutput);
                                div.innerHTML = htmlOutput;
                                subArea.appendChild(div);
                            }
                            // Plain Text Fallback
                            else if (data['text/plain']) {
                                const pre = document.createElement('pre');
                                pre.className = 'output_text';
                                pre.textContent = Array.isArray(data['text/plain']) ? data['text/plain'].join('') : data['text/plain'];
                                subArea.appendChild(pre);
                            }
                        }
                        // Error
                        else if (output.output_type === 'error') {
                            const pre = document.createElement('pre');
                            pre.className = 'output_text text-red-600 bg-red-50 p-2 rounded';
                            pre.textContent = output.traceback.join('\n');
                            subArea.appendChild(pre);
                        }

                        outputWrapper.appendChild(subArea);
                    });
                    cellDiv.appendChild(outputWrapper);
                }
            }

            // Add to preview if it has content
            if (cellDiv.hasChildNodes()) {
                preview.appendChild(cellDiv);
            }
        });

        // Trigger Syntax Highlight
        if (window.Prism) Prism.highlightAllUnder(preview);

        // Trigger MathJax
        if (window.MathJax) {
            MathJax.typesetPromise([preview]);
        }
    }

    function processFile(file) {
        if (!file.name.endsWith('.ipynb')) {
            alert('Please upload a valid .ipynb file');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const json = JSON.parse(e.target.result);
                currentNotebookData = json;
                uploadContainer.classList.add('hidden');
                workspace.classList.remove('hidden');
                renderNotebook();
            } catch (error) {
                console.error("JSON Parse Error:", error);
                alert('Error parsing the file. Please ensure it is a valid .ipynb (JSON) file.\n\nDetails: ' + error.message);
            }
        };
        reader.onerror = (e) => {
            console.error("File Read Error:", e);
            alert('Error reading file.');
        };
        reader.readAsText(file);
    }

    function handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) processFile(file);
    }

    // Bind Events
    fileInput.addEventListener('change', handleFileSelect);

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('bg-orange-50', 'dark:bg-slate-700');
    });
    dropZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dropZone.classList.remove('bg-orange-50', 'dark:bg-slate-700');
    });
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('bg-orange-50', 'dark:bg-slate-700');
        const files = e.dataTransfer.files;
        if (files.length) processFile(files[0]);
    });

    btnReset.addEventListener('click', () => {
        fileInput.value = '';
        preview.innerHTML = '';
        workspace.classList.add('hidden');
        uploadContainer.classList.remove('hidden');
        currentNotebookData = null;
    });

    toggleCode.addEventListener('change', renderNotebook);
    toggleOutput.addEventListener('change', renderNotebook);
    toggleMarkdown.addEventListener('change', renderNotebook);

    btnDownload.addEventListener('click', () => {
        const element = document.getElementById('notebook-preview');
        const opt = {
            margin: [10, 10],
            filename: 'notebook.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        };

        btnDownload.innerText = 'Generating...';
        btnDownload.disabled = true;

        html2pdf().set(opt).from(element).save().then(() => {
            btnDownload.innerHTML = '<span>Download PDF</span> ⬇️';
            btnDownload.disabled = false;
        });
    });
}

const routes = {
    '/': dashboardPage,
    '/attendance': attendancePage,
    '/humanizer': humanizerPage,
    '/compressor': compressorPage,
    '/pdf': () => window.ArticlarityPageTemplates?.compressPdfPage || pdfPage,
    '/pdf-tools': () => window.ArticlarityPageTemplates?.pdfHubPage || pdfPage,
    '/compress-pdf': () => window.ArticlarityPageTemplates?.compressPdfPage || pdfPage,
    '/rotate-pdf': () => window.ArticlarityPageTemplates?.rotatePdfPage || dashboardPage,
    '/remove-metadata': () => window.ArticlarityPageTemplates?.removeMetadataPage || dashboardPage,
    '/pdf-to-images': () => window.ArticlarityPageTemplates?.pdfToImagesPage || dashboardPage,
    '/pdf-to-text': () => window.ArticlarityPageTemplates?.pdfToTextPage || dashboardPage,
    '/pdf-to-word': () => window.ArticlarityPageTemplates?.pdfToWordPage || dashboardPage,
    '/protect-pdf': () => window.ArticlarityPageTemplates?.protectPdfPage || dashboardPage,
    '/unlock-pdf': () => window.ArticlarityPageTemplates?.unlockPdfPage || dashboardPage,
    '/sign-pdf': () => window.ArticlarityPageTemplates?.signPdfPage || dashboardPage,
    '/application-kit': () => window.ArticlarityPageTemplates?.applicationKitPage || dashboardPage,
    '/scan-to-pdf': () => window.ArticlarityPageTemplates?.scanToPdfPage || dashboardPage,
    '/image-studio': () => window.ArticlarityPageTemplates?.imageStudioPage || dashboardPage,
    '/assignment-builder': () => window.ArticlarityPageTemplates?.assignmentBuilderPage || dashboardPage,
    '/redact-pdf': () => window.ArticlarityPageTemplates?.redactPdfPage || dashboardPage,
    '/recipes': () => window.ArticlarityPageTemplates?.recipesPage || dashboardPage,
    '/converter': () => window.ArticlarityPageTemplates?.converterHubPage || dashboardPage,
    '/file-merger': universalMergerPage,
    '/pdf-splitter': pdfSplitterPage,
    '/img-to-pdf': imgToPdfPage,
    '/qr': qrGeneratorPage,
    '/pdf-arranger': pdfArrangerPage,
    '/watermark': () => window.ArticlarityPageTemplates?.watermarkPage || watermarkPage,
    '/pagenumber': () => window.ArticlarityPageTemplates?.pageNumberPage || pageNumberPage,
    '/case': caseConverterPage,
    '/counter': wordCounterPage,
    '/ipynb-to-pdf': ipynbToPdfPage,
    '/privacy-mode': privacyModePage,
};

function initDashboardHome() {
    const root = document.getElementById('app-root');
    const reg = window.ArticlarityRegistry;
    if (!root || !reg || document.getElementById('home-smart-finder')) return;

    const finder = document.createElement('section');
    finder.id = 'home-smart-finder';
    finder.className = 'mb-10 bg-slate-50 dark:bg-slate-900/70 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4';
    finder.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div class="flex-1">
                <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mb-1">Find the Right Tool Fast</h2>
                <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400">22+ client-side tools with zero sign-up. Search or drop any file to jump right in.</p>
            </div>
            <label class="cursor-pointer inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold shadow-sm shrink-0">
                📂 Quick-Drop Any File
                <input id="home-drop-input" type="file" class="hidden" accept=".pdf,.ppt,.pptx,.ppsx,.png,.jpg,.jpeg,.webp,.docx,.ipynb,.txt,.md">
            </label>
        </div>
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <input id="home-search-input" type="search" placeholder="Search tools (e.g. application kit, scan ocr, compress, metadata, redact, pptx)..."
                class="w-full md:max-w-lg min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-500">
            <div id="home-cat-tabs" class="flex flex-wrap gap-1.5">
                <button type="button" data-cat="all" class="px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-600 text-white">All Tools</button>
                <button type="button" data-cat="pdf" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">PDF &amp; Docs</button>
                <button type="button" data-cat="image" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">Images &amp; Exam Kit</button>
                <button type="button" data-cat="student" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">Student Studio</button>
                <button type="button" data-cat="writing" class="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">Writing</button>
            </div>
        </div>
        <div id="home-drop-panel" class="hidden bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5 rounded-xl space-y-2">
            <p id="home-drop-meta" class="text-xs font-bold text-emerald-900 dark:text-emerald-200"></p>
            <div id="home-drop-actions" class="flex flex-wrap gap-2"></div>
        </div>
        <div id="home-finder-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>
    `;

    const container = root.querySelector('.space-y-16') || root;
    container.insertBefore(finder, container.firstChild);

    const searchEl = document.getElementById('home-search-input');
    const gridEl = document.getElementById('home-finder-grid');
    const tabsEl = document.getElementById('home-cat-tabs');
    const dropIn = document.getElementById('home-drop-input');
    const dropPanel = document.getElementById('home-drop-panel');
    const dropMeta = document.getElementById('home-drop-meta');
    const dropActions = document.getElementById('home-drop-actions');
    let activeCat = 'all';

    const drawFinder = () => {
        const items = reg.filterTools(searchEl?.value || '', activeCat).filter(t => !t.isHub || !searchEl?.value ? true : true);
        if (!items.length) {
            gridEl.innerHTML = '<div class="col-span-full text-center py-6 text-sm text-slate-500">No matching tools found.</div>';
            return;
        }
        gridEl.innerHTML = items.map(reg.renderToolCardHtml).join('');
        gridEl.querySelectorAll('a[data-route]').forEach(a => {
            a.addEventListener('click', (e) => {
                e.preventDefault();
                navigateTo(a.getAttribute('data-route'));
            });
        });
    };

    searchEl?.addEventListener('input', drawFinder);
    tabsEl?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-cat]');
        if (!btn) return;
        activeCat = btn.getAttribute('data-cat') || 'all';
        tabsEl.querySelectorAll('button[data-cat]').forEach(b => {
            b.className = b === btn
                ? 'px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-600 text-white'
                : 'px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700';
        });
        drawFinder();
    });

    dropIn?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const info = reg.resolveDropActions(f);
        dropMeta.textContent = `${f.name} (${info.label}) — pick a workspace to open directly:`;
        dropActions.innerHTML = info.recommendedIds.slice(0, 6).map(id => reg.getToolById(id)).filter(Boolean).map(t => `
            <button type="button" data-hd-path="${reg.escapeHtml(t.path)}" class="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-blue-500">
                ${t.icon} ${reg.escapeHtml(t.shortTitle || t.title)}
            </button>
        `).join('');
        dropActions.querySelectorAll('button[data-hd-path]').forEach(b => {
            b.addEventListener('click', () => {
                reg.stashDroppedFile(f);
                navigateTo(b.getAttribute('data-hd-path'));
            });
        });
        dropPanel.classList.remove('hidden');
        dropIn.value = '';
    });

    drawFinder();
}

function render(pathOverride) {
    const path = pathOverride || window.location.pathname;
    let cleanPath = (path.length > 1 && path.endsWith('/')) ? path.slice(0, -1) : path;

    if (cleanPath.endsWith('/index.html')) cleanPath = cleanPath.replace('/index.html', '');
    if (cleanPath === '' || cleanPath === '/index.html') cleanPath = '/';

    if (window.location.protocol === 'file:' || !routes[cleanPath]) {
        const knownRoutes = Object.keys(routes);
        for (const route of knownRoutes) {
            if (cleanPath.endsWith(route) && route !== '/') {
                cleanPath = route;
                break;
            }
        }
        if (window.location.protocol === 'file:' && !routes[cleanPath]) cleanPath = '/';
    }

    const entry = routes[cleanPath];
    if (!entry && cleanPath !== '/') {
        appRoot.innerHTML = `
            <div class="text-center py-20">
                <h2 class="text-4xl font-bold text-gray-800 dark:text-slate-100 mb-4">404</h2>
                <p class="text-gray-600 dark:text-slate-300 mb-6">Tool not found or page missing.</p>
                <p class="text-sm text-gray-400 mb-8 font-mono bg-gray-100 dark:bg-slate-800 inline-block px-3 py-1 rounded">Path: ${cleanPath}</p>
                <div><a href="/" class="text-blue-600 dark:text-blue-400 font-bold hover:underline">Go Home</a></div>
            </div>
        `;
        return;
    }

    const raw = typeof entry === 'function' ? entry() : entry;
    appRoot.innerHTML = raw || dashboardPage;
    window.scrollTo(0, 0);

    if (window.ArticlarityShell?.syncShell) {
        window.ArticlarityShell.syncShell();
    }

    const backBtn = document.getElementById('back-to-tools');
    if (backBtn) {
        if (cleanPath === '/') {
            backBtn.classList.add('hidden');
        } else {
            backBtn.classList.remove('hidden');
            backBtn.onclick = (e) => {
                e.preventDefault();
                navigateTo('/');
            };
        }
    }

    const relatedContainer = document.getElementById('art-related-tools');
    const mountFallbackRelated = (toolId) => {
        if (relatedContainer && !relatedContainer.innerHTML.trim()) {
            window.ArticlarityPdfTools?.mountRelatedTools?.(toolId);
        }
    };

    if (cleanPath === '/') initDashboardHome();
    else if (cleanPath === '/attendance') { initAttendance(); mountFallbackRelated('attendance'); }
    else if (cleanPath === '/compressor') {
        initCompressor();
        window.ArticlarityStudentMedia?.initCompressorPresetsHook?.();
        mountFallbackRelated('compressor');
    }
    else if (cleanPath === '/pdf-tools') window.ArticlarityPdfTools?.initPdfHub?.();
    else if (cleanPath === '/compress-pdf' || cleanPath === '/pdf') window.ArticlarityPdfTools?.initCompressPdf?.();
    else if (cleanPath === '/rotate-pdf') window.ArticlarityPdfTools?.initRotatePdf?.();
    else if (cleanPath === '/remove-metadata') window.ArticlarityPdfTools?.initRemoveMetadata?.();
    else if (cleanPath === '/pdf-to-images') window.ArticlarityPdfTools?.initPdfToImages?.();
    else if (cleanPath === '/pdf-to-text') window.ArticlarityPdfTools?.initPdfToText?.();
    else if (cleanPath === '/pdf-to-word') initPdfToWord();
    else if (cleanPath === '/protect-pdf') window.ArticlarityPdfTools?.initProtectPdf?.();
    else if (cleanPath === '/unlock-pdf') window.ArticlarityPdfTools?.initUnlockPdf?.();
    else if (cleanPath === '/sign-pdf') window.ArticlarityPdfTools?.initSignPdf?.();
    else if (cleanPath === '/application-kit') window.ArticlarityStudentMedia?.initApplicationKit?.();
    else if (cleanPath === '/scan-to-pdf') window.ArticlarityStudentMedia?.initScanToPdf?.();
    else if (cleanPath === '/image-studio') window.ArticlarityStudentMedia?.initImageStudio?.();
    else if (cleanPath === '/assignment-builder') window.ArticlarityStudentMedia?.initAssignmentBuilder?.();
    else if (cleanPath === '/redact-pdf') window.ArticlarityStudentMedia?.initSecureRedactor?.();
    else if (cleanPath === '/recipes') window.ArticlarityStudentMedia?.initWorkflowRecipes?.();
    else if (cleanPath === '/converter') window.ArticlarityStudentMedia?.initConverterHub?.();
    else if (cleanPath === '/file-merger') { initUniversalMerger(); mountFallbackRelated('file-merger'); }
    else if (cleanPath === '/pdf-splitter') { initPdfSplitter(); mountFallbackRelated('pdf-splitter'); }
    else if (cleanPath === '/img-to-pdf') { initImgToPdf(); mountFallbackRelated('img-to-pdf'); }
    else if (cleanPath === '/humanizer') initHumanizer();
    else if (cleanPath === '/pdf-arranger') { initPdfArranger(); mountFallbackRelated('pdf-arranger'); }
    else if (cleanPath === '/watermark') initWatermark();
    else if (cleanPath === '/pagenumber') initPageNumber();
    else if (cleanPath === '/counter') { startWordCounterWatcher(); mountFallbackRelated('counter'); }
    else if (cleanPath === '/case') { initCaseConverter(); mountFallbackRelated('case'); }
    else if (cleanPath === '/qr') mountFallbackRelated('qr');
    else if (cleanPath === '/ipynb-to-pdf') { initIpynbToPdf(); mountFallbackRelated('ipynb-to-pdf'); }
}

function navigateTo(url) {
    if (window.location.protocol === 'file:') {
        render(url);
        try { history.pushState(null, null, url); } catch (e) { }
    } else {
        history.pushState(null, null, url);
        render();
    }
}
window.navigate = navigateTo;

// Intercept clicks for SPA navigation
document.addEventListener('click', (e) => {
    // Find closest anchor tag
    const link = e.target.closest('a');
    if (link) {
        let href = link.getAttribute('href');
        const isFileProtocol = window.location.protocol === 'file:';

        // Fix for local file system navigation
        // Fix for local file system navigation
        // We defer to standard SPA navigation (below) to avoid ERR_FILE_NOT_FOUND
        // when prerendered folders are missing.
        /* 
        if (isFileProtocol && href && href.startsWith('/') && !href.startsWith('//')) {
             // ... Code removed to enable SPA mode ...
        } 
        */

        // Standard SPA Navigation (only intercept known SPA tool routes, let .html pages navigate normally)
        if (href && href.startsWith('/') && !href.startsWith('//') && !href.endsWith('.html')) {
            const normalizedHref = (href.length > 1 && href.endsWith('/')) ? href.slice(0, -1) : href;
            if (routes[normalizedHref]) {
                e.preventDefault();
                navigateTo(href);
            }
        }
    }
});

// Handle Back/Forward buttons
window.addEventListener('popstate', render);

if (document.readyState !== 'loading') {
    initApp();
} else {
    document.addEventListener('DOMContentLoaded', initApp);
}

function showPreview(url) {
    const modal = document.getElementById('preview-modal');
    const frame = document.getElementById('preview-frame');
    if (!modal || !frame) return;
    frame.src = url;
    const openNewBtn = document.getElementById('preview-open-tab');
    if (openNewBtn) openNewBtn.href = url;
    modal.classList.remove('hidden');

    // Reset Zoom
    currentZoom = 1.0;
    applyZoom();
}

// --- ZOOM LOGIC ---
let currentZoom = 1.0;

window.zoomIn = function () {
    currentZoom += 0.25;
    applyZoom();
};

window.zoomOut = function () {
    if (currentZoom > 0.25) {
        currentZoom -= 0.25;
        applyZoom();
    }
};

window.closePreview = function () {
    const modal = document.getElementById('preview-modal');
    const frame = document.getElementById('preview-frame');
    modal.classList.add('hidden');
    frame.src = '';
};

function applyZoom() {
    const frame = document.getElementById('preview-frame');
    const label = document.getElementById('zoom-level');

    // For iframe, scaling might affect scroll functionality. 
    // Best approach for generic iframe (often PDF viewer or image):
    frame.style.transform = `scale(${currentZoom})`;
    frame.style.transformOrigin = 'top center';

    // If it's a PDF.js viewer inside (which handles its own zoom), this CSS transform might conflict or degrade quality.
    // However, since we are using `src=blobUrl`, browser's native PDF viewer usually loads.
    // Browser native viewers often consume key events for zoom, but CSS transform is a "brute force" UI way to do it.

    if (label) label.innerText = Math.round(currentZoom * 100) + '%';
}

// --- ENGAGEMENT / SUCCESS MODAL LOGIC ---
window.closeSuccessModal = function () {
    const modal = document.getElementById('success-modal');
    const content = document.getElementById('success-modal-content');
    if (!modal || !content) return;
    modal.classList.remove('opacity-100');
    modal.classList.add('opacity-0');
    content.classList.remove('scale-100');
    content.classList.add('scale-95');
    setTimeout(() => modal.classList.add('hidden'), 500);
};

function showSuccessModal() {
    const modal = document.getElementById('success-modal');
    const content = document.getElementById('success-modal-content');
    if (!modal || !content) return;
    modal.classList.remove('hidden');
    // Small delay to allow display:block to apply before opacity transition
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        modal.classList.add('opacity-100');
        content.classList.remove('scale-95');
        content.classList.add('scale-100');
    }, 10);
}

// --- UNIVERSAL MERGER HELPER FUNCTIONS ---

/**
 * Converts a text file to a PDF ArrayBuffer using jspdf.
 * @param {File} file - The text file object.
 * @returns {Promise<ArrayBuffer>} The PDF content as an ArrayBuffer.
 */
async function convertTxtToPdf(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function (e) {
            try {
                const text = e.target.result;
                const doc = new jsPDF('p', 'mm', 'a4');
                doc.setFontSize(10);

                // jspdf's text function handles wrapping (splitTextToSize) automatically
                const textLines = doc.splitTextToSize(text, doc.internal.pageSize.getWidth() - 20); // 10mm margins
                let y = 10;

                doc.text(textLines, 10, y);

                // Output the PDF as ArrayBuffer
                resolve(doc.output('arraybuffer'));
            } catch (error) {
                reject(error);
            }
        };
        reader.onerror = reject;
        reader.readAsText(file);
    });
}

/**
 * Converts an image file to a PDF ArrayBuffer using jspdf.
 * @param {File} file - The image file object.
 * @returns {Promise<ArrayBuffer>} The PDF content as an ArrayBuffer.
 */
async function convertImgToPdfBuffer(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function (e) {
            try {
                const img = new Image();
                img.onload = function () {
                    const doc = new jsPDF('p', 'mm', 'a4');
                    const imgDataUrl = e.target.result;
                    const imgProps = doc.getImageProperties(imgDataUrl);

                    // Standard page size in mm
                    const pdfW = doc.internal.pageSize.getWidth();
                    const pdfH = doc.internal.pageSize.getHeight();

                    // Calculate image scaling to fit page while maintaining aspect ratio
                    const ratio = Math.min(pdfW / imgProps.width, pdfH / imgProps.height);
                    const pageW = imgProps.width * ratio;
                    const pageH = imgProps.height * ratio;

                    // Center the image on the page
                    const x = (pdfW - pageW) / 2;
                    const y = (pdfH - pageH) / 2;

                    doc.addImage(imgDataUrl, imgProps.fileType, x, y, pageW, pageH);
                    resolve(doc.output('arraybuffer'));
                };
                img.src = e.target.result;
            } catch (error) {
                reject(error);
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}


async function loadPdfToWordModule() {
    if (window.ArticlarityPdf2DocxUI && window.ArticlarityPdf2Docx) return window.ArticlarityPdf2DocxUI;
    const isFile = window.location.protocol === 'file:';
    const prefix = isFile && document.querySelector('script[src*="../script.js"]') ? '../' : (isFile ? '' : '/');
    const load = (src) => new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) return resolve();
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('Failed to load ' + src));
        document.head.appendChild(s);
    });
    if (!window.ArticlarityPdf2Docx) await load(prefix + 'assets/pdf2docx-engine.js');
    if (!window.ArticlarityPdf2DocxUI) await load(prefix + 'assets/pdf2docx-ui.js');
    return window.ArticlarityPdf2DocxUI;
}

function initPdfToWord() {
    if (window.ArticlarityPdf2DocxUI && window.ArticlarityPdf2Docx) {
        window.ArticlarityPdf2DocxUI.init();
        return;
    }
    loadPdfToWordModule()
        .then((ui) => ui?.init?.())
        .catch((err) => console.error('PDF to Word init error:', err));
}

async function loadStudioModule() {
    if (window.ArticlarityStudio) return window.ArticlarityStudio;
    const isFile = window.location.protocol === 'file:';
    const prefix = isFile && document.querySelector('script[src*="../script.js"]') ? '../' : (isFile ? '' : '/');
    const load = (src) => new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('Failed to load ' + src));
        document.head.appendChild(s);
    });
    if (!window.ArticlarityPptEngine) await load(prefix + 'assets/ppt-engine.js');
    if (!window.ArticlarityStudio) await load(prefix + 'assets/merger-arranger.js');
    return window.ArticlarityStudio;
}

// --- LOGIC: UNIVERSAL MERGER (CLIENT-SIDE PDF + PPTX/PPT + IMAGES + TEXT) ---
function initUniversalMerger() {
    if (window.ArticlarityStudio) {
        window.ArticlarityStudio.initUniversalMerger();
        return;
    }
    loadStudioModule()
        .then((studio) => studio.initUniversalMerger())
        .catch((err) => console.error('Studio init error:', err));
}


// --- LOGIC: IMAGE TO PDF CONVERTER (UPDATED VISUAL) ---
/**
 * Initializes the Image to PDF Converter functionality.
 */
function initImgToPdf() {
    const input = document.getElementById('img-to-pdf-input');
    const ui = document.getElementById('img-to-pdf-ui');
    const grid = document.getElementById('img-grid');
    const convertBtn = document.getElementById('btn-convert-to-pdf');
    const statusDiv = document.getElementById('img-to-pdf-status');
    const imgCountEl = document.getElementById('img-count');
    const pdfSizeEl = document.getElementById('pdf-size');

    let allImages = []; // { id, file, thumbData }

    // Utility to load an image
    function loadImage(file) {
        return new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(file);
        });
    }

    input.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files).filter(file => file.type.startsWith('image/'));
        if (files.length === 0) return;

        statusDiv.textContent = "Loading thumbnails...";
        statusDiv.classList.remove('hidden');

        for (const file of files) {
            const thumbData = await loadImage(file);
            allImages.push({
                id: Date.now() + Math.random(),
                file: file,
                thumbData: thumbData
            });
        }

        renderGrid();
        statusDiv.classList.add('hidden');
        ui.classList.remove('hidden');

        // Reset input
        input.value = '';
    });

    function renderGrid() {
        grid.innerHTML = '';
        imgCountEl.textContent = allImages.length;

        allImages.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = "relative bg-gray-100 border rounded-xl overflow-hidden group aspect-square flex items-center justify-center";

            card.innerHTML = `
                <img src="${item.thumbData}" class="w-full h-full object-cover">
                <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                    <div class="flex justify-end">
                         <button class="bg-red-50 dark:bg-red-900/200 text-white w-6 h-6 rounded-full flex items-center justify-center hover:bg-red-600 shadow" onclick="window.delImg(${index})">&times;</button>
                    </div>
                    <div class="flex justify-between items-center text-white text-xs font-bold">
                        <button class="bg-white dark:bg-slate-800/20 hover:bg-white dark:bg-slate-800/40 p-1 rounded" onclick="window.moveImg(${index}, -1)" ${index === 0 ? 'disabled' : ''}>&larr;</button>
                        <span>${index + 1}</span>
                        <button class="bg-white dark:bg-slate-800/20 hover:bg-white dark:bg-slate-800/40 p-1 rounded" onclick="window.moveImg(${index}, 1)" ${index === allImages.length - 1 ? 'disabled' : ''}>&rarr;</button>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    // Window helpers for inline onclicks
    window.delImg = (index) => {
        allImages.splice(index, 1);
        renderGrid();
    };
    window.moveImg = (index, dir) => {
        if (dir === -1 && index > 0) {
            [allImages[index], allImages[index - 1]] = [allImages[index - 1], allImages[index]];
        } else if (dir === 1 && index < allImages.length - 1) {
            [allImages[index], allImages[index + 1]] = [allImages[index + 1], allImages[index]];
        }
        renderGrid();
    };

    convertBtn.addEventListener('click', async () => {
        if (allImages.length === 0) return alert("Add some images first!");

        convertBtn.disabled = true;
        convertBtn.innerText = "Generating PDF...";
        statusDiv.textContent = `Processing ${allImages.length} images...`;
        statusDiv.classList.remove('hidden');

        const pdfSize = pdfSizeEl.value;
        // Check if jsPDF exists
        if (!window.jspdf) return alert("jsPDF library missing.");

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', pdfSize !== 'fit' ? pdfSize : 'a4');
        const stdW = pdf.internal.pageSize.getWidth();
        const stdH = pdf.internal.pageSize.getHeight();
        pdf.deletePage(1); // Start blank

        try {
            for (let i = 0; i < allImages.length; i++) {
                const imgDataUrl = allImages[i].thumbData;
                const imgProps = pdf.getImageProperties(imgDataUrl);
                const imgFmt = imgDataUrl.startsWith('data:image/png')
                    ? 'PNG'
                    : (imgDataUrl.startsWith('data:image/webp') ? 'WEBP' : 'JPEG');

                let pdfW, pdfH, pageW, pageH;

                if (pdfSize !== 'fit') {
                    // Standard sizes
                    pdfW = stdW;
                    pdfH = stdH;
                    pdf.addPage([pdfW, pdfH], 'p');

                    const ratio = Math.min(pdfW / imgProps.width, pdfH / imgProps.height);
                    pageW = imgProps.width * ratio;
                    pageH = imgProps.height * ratio;
                } else {
                    // Fit to Image
                    pdfW = 210;
                    pdfH = (imgProps.height * pdfW) / imgProps.width;
                    pdf.addPage([pdfW, pdfH], 'p');
                    pageW = pdfW;
                    pageH = pdfH;
                }

                // Center
                const x = (pdfW - pageW) / 2;
                const y = (pdfH - pageH) / 2;
                pdf.addImage(imgDataUrl, imgFmt, x, y, pageW, pageH);
            }

            const pdfBlob = pdf.output('blob');
            const url = URL.createObjectURL(pdfBlob);

            // Allow download
            const a = document.createElement('a');
            a.href = url;
            a.download = `images_combined_${Date.now()}.pdf`;
            a.click();

            // Show preview
            showPreview(url);

            // Trigger Success Modal
            setTimeout(showSuccessModal, 1500);

            convertBtn.innerText = "Done! Download started.";
            setTimeout(() => convertBtn.innerText = "Convert to PDF & Download", 3000);

        } catch (e) {
            console.error(e);
            alert("Error converting images.");
        } finally {
            convertBtn.disabled = false;
            statusDiv.classList.add('hidden');
        }
    });
}

// Duplicate legacy initPdfSplitter removed — handled cleanly by ArticlaritySplitter above.
// ... (All other init functions remain the same) ...
function initAttendance() {
    document.getElementById('btn-calc-attendance').addEventListener('click', () => {
        const total = parseFloat(document.getElementById('att-total').value);
        const present = parseFloat(document.getElementById('att-present').value);
        const target = parseFloat(document.getElementById('att-target').value);
        const resultDiv = document.getElementById('att-result');
        const pctDisplay = document.getElementById('att-percentage');
        const msgDisplay = document.getElementById('att-message');

        // Validation
        if (isNaN(total) || isNaN(present) || isNaN(target) || total <= 0) {
            alert("Please enter valid numbers. Total classes must be greater than 0.");
            return;
        }
        if (present > total) {
            alert("Classes attended cannot be greater than classes held!");
            return;
        }

        const currentPct = (present / total) * 100;
        pctDisplay.innerText = currentPct.toFixed(2) + "%";
        resultDiv.classList.remove('hidden');

        // Logic: Need to attend more?
        if (currentPct < target) {
            const needed = Math.ceil((target * total - 100 * present) / (100 - target));

            if (needed <= 0) {
                // This handles edge cases where rounding might be tricky close to the target
                msgDisplay.className = "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 p-3 rounded-lg";
                msgDisplay.innerHTML = `You are practically at the target! Just attend the next class to be safe.`;
            } else {
                msgDisplay.className = "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 p-3 rounded-lg";
                msgDisplay.innerHTML = `⚠️ You are Short!<br>You need to attend <strong>${needed}</strong> more classes consecutively to reach ${target}%.`;
            }
        }
        // Logic: Can skip?
        else {
            // Calculate how many can be bunked: (Present / (Total + Bunk)) >= Target/100
            const bunkable = Math.floor((100 * present - target * total) / target);

            if (bunkable > 0) {
                msgDisplay.className = "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 p-3 rounded-lg";
                msgDisplay.innerHTML = `✅ Safe Zone!<br>You can bunk <strong>${bunkable}</strong> classes and still stay above ${target}%.`;
            } else {
                msgDisplay.className = "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 p-3 rounded-lg";
                msgDisplay.innerHTML = `✅ You are on target, but don't bunk any classes right now!`;
            }

            // Trigger Engagement
            setTimeout(showSuccessModal, 3000);
        }
    });
}
function initCompressor() {
    const input = document.getElementById('img-input');
    const drop = document.getElementById('drop-zone');
    const slider = document.getElementById('qual-slider');
    let currentFile = null;

    drop.addEventListener('click', () => input.click());
    input.addEventListener('change', (e) => {
        currentFile = e.target.files[0];
        if (currentFile) setupCompressor();
    });

    function setupCompressor() {
        document.getElementById('drop-zone').classList.add('hidden');
        document.getElementById('img-controls').classList.remove('hidden');
        document.getElementById('orig-size').innerText = (currentFile.size / 1024).toFixed(1) + ' KB';

        slider.addEventListener('input', () => {
            document.getElementById('qual-val').innerText = slider.value;
            runCompression(slider.value / 100);
        });

        document.getElementById('btn-auto-compress').addEventListener('click', async () => {
            const targetKB = parseInt(document.getElementById('target-kb').value);
            let quality = 1.0;
            let blob = null;
            document.getElementById('btn-auto-compress').innerText = "Compressing...";
            while (quality > 0.1) {
                blob = await getCompressedBlob(currentFile, quality);
                if ((blob.size / 1024) < targetKB) break;
                quality -= 0.1;
            }
            updateResultUI(blob);
            document.getElementById('btn-auto-compress').innerText = "Go";
        });

        runCompression(0.8);
    }

    async function runCompression(quality) {
        const blob = await getCompressedBlob(currentFile, quality);
        updateResultUI(blob);
    }

    function getCompressedBlob(file, quality) {
        return new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    canvas.toBlob(resolve, 'image/jpeg', quality);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    function updateResultUI(blob) {
        const url = URL.createObjectURL(blob);
        document.getElementById('new-size').innerText = (blob.size / 1024).toFixed(1) + ' KB';
        const dlBtn = document.getElementById('dl-img-btn');
        const prevBtn = document.getElementById('preview-img-btn');

        dlBtn.href = url;
        dlBtn.download = `compressed_${currentFile.name}`; // Re-added download attribute
        prevBtn.onclick = () => showPreview(url);

        // Trigger Success Modal
        dlBtn.onclick = () => setTimeout(showSuccessModal, 1000);
    }

    document.getElementById('mode-manual').onclick = () => {
        document.getElementById('manual-ui').classList.remove('hidden');
        document.getElementById('auto-ui').classList.add('hidden');
    };
    document.getElementById('mode-auto').onclick = () => {
        document.getElementById('manual-ui').classList.add('hidden');
        document.getElementById('auto-ui').classList.remove('hidden');
    };
}
function initPDF() {
    if (window.ArticlarityPdfTools?.initCompressPdf) {
        window.ArticlarityPdfTools.initCompressPdf();
    }
}
function initHumanizer() {
    window.ArticlarityPdfTools?.mountRelatedTools?.('humanizer');
    const btn = document.getElementById('btn-humanize');
    if (!btn || btn.dataset.bound === 'true') return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', async () => {
        const text = document.getElementById('human-input')?.value || '';
        const keyInput = document.getElementById('api-key');
        const activeKey = (keyInput?.value || geminiApiKey || '').trim();
        if (!activeKey) return alert('Please save your Gemini API key first.');

        const resDiv = document.getElementById('human-result');
        resDiv.innerText = 'Refining text for clarity...';

        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(activeKey)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: 'Rewrite the following draft to read clearly, concisely, and naturally while preserving its original meaning:\n\n' + text }] }] })
            });
            const data = await res.json();
            if (!res.ok || !data?.candidates?.[0]?.content?.parts?.[0]?.text) {
                throw new Error(data?.error?.message || 'Unexpected response from Gemini API.');
            }
            resDiv.innerText = data.candidates[0].content.parts[0].text;
            setTimeout(showSuccessModal, 2500);
        } catch (e) {
            resDiv.innerText = 'Error: ' + (e.message || e);
        }
    });
}
window.toCase = function (type) {
    const el = document.getElementById('case-in');
    if (type === 'upper') el.value = el.value.toUpperCase();
    if (type === 'lower') el.value = el.value.toLowerCase();
    if (type === 'title') el.value = el.value.toLowerCase().replace(/\b\w/g, s => s.toUpperCase());
};
window.countWords = function () {
    const val = document.getElementById('count-in').value;
    document.getElementById('w-count').innerText = val.trim() === '' ? 0 : val.trim().split(/\s+/).length;
    document.getElementById('c-count').innerText = val.length;
}
window.genQR = function () {
    const txt = document.getElementById('qr-in').value;
    const div = document.getElementById('qr-out');
    const dlBtn = document.getElementById('qr-download');

    // Trigger success on download
    dlBtn.onclick = () => setTimeout(showSuccessModal, 1000);

    if (!txt) return alert("Please enter some text!");

    div.innerHTML = '';
    dlBtn.classList.add('hidden'); // Hide until ready

    const performGen = () => {
        new QRCode(div, {
            text: txt,
            width: 200,
            height: 200,
            correctLevel: QRCode.CorrectLevel.H
        });

        // Wait for canvas/img to be generated
        setTimeout(() => {
            const img = div.querySelector('img');
            if (img && img.src) {
                dlBtn.href = img.src;
                dlBtn.classList.remove('hidden');
            } else {
                // Fallback if it renders as canvas (rare in this lib but possible)
                const canvas = div.querySelector('canvas');
                if (canvas) {
                    dlBtn.href = canvas.toDataURL("image/png");
                    dlBtn.classList.remove('hidden');
                }
            }
        }, 100);
    };

    if (window.QRCode) {
        performGen();
    } else {
        const sc = document.createElement('script');
        sc.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
        sc.onload = performGen;
        document.body.appendChild(sc);
    }
};

window.saveKey = function () {
    const inp = document.getElementById('api-key');
    const key = inp ? inp.value.trim() : '';
    if (!key) return alert('Please paste a valid Google Gemini API key.');
    localStorage.setItem('articlarity_api_key', key);
    geminiApiKey = key;
    const modalInp = document.getElementById('global-api-key');
    if (modalInp) modalInp.value = key;
    alert('Gemini API key saved locally in browser storage.');
};

const saveBtn = document.getElementById('save-api-key');
if (saveBtn) {
    saveBtn.addEventListener('click', () => {
        const key = document.getElementById('global-api-key').value.trim();
        if (key) {
            localStorage.setItem('articlarity_api_key', key);
            geminiApiKey = key;
            const inlineInp = document.getElementById('api-key');
            if (inlineInp) inlineInp.value = key;
            document.getElementById('api-modal').classList.add('hidden');
            alert("Key Saved!");
        }
    });
}

// --- NEW TOOLS LOGIC ---

function initPdfArranger() {
    if (window.ArticlarityStudio) {
        window.ArticlarityStudio.initPdfArranger();
        return;
    }
    loadStudioModule()
        .then((studio) => studio.initPdfArranger())
        .catch((err) => console.error('Studio arranger init error:', err));
}

function initWatermark() {
    if (window.ArticlarityPdfTools?.initWatermark) {
        return window.ArticlarityPdfTools.initWatermark();
    }
    const input = document.getElementById('watermark-input');
    const rotIn = document.getElementById('wm-rotation');
    const rotVal = document.getElementById('wm-rot-val');
    const btnApply = document.getElementById('btn-apply-watermark');
    const canvas = document.getElementById('wm-preview-canvas');
    const placeholder = document.getElementById('wm-placeholder');
    const status = document.getElementById('wm-status');

    // Inputs for live preview
    const inputs = [
        document.getElementById('wm-text'),
        document.getElementById('wm-size'),
        document.getElementById('wm-opacity'),
        rotIn,
        document.getElementById('wm-color')
    ];

    rotIn.oninput = () => {
        rotVal.innerText = rotIn.value + ' deg';
        updatePreview();
    };

    inputs.forEach(el => el.addEventListener('input', debounce(updatePreview, 500)));

    let currentFile = null;
    let pdfDoc = null; // Loaded PDFLib document

    input.addEventListener('change', async (e) => {
        currentFile = e.target.files[0];
        if (currentFile) {
            const arrayBuffer = await currentFile.arrayBuffer();
            pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
            updatePreview();
        }
    });

    let debounceTimer;
    function debounce(func, wait) {
        return function (...args) {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => func.apply(this, args), wait);
        };
    }

    async function updatePreview() {
        if (!currentFile || !pdfDoc) return;

        status.classList.remove('hidden');

        try {
            // Clone the first page to a temporary document
            const singlePageDoc = await PDFLib.PDFDocument.create();
            const [copiedPage] = await singlePageDoc.copyPages(pdfDoc, [0]);
            singlePageDoc.addPage(copiedPage);

            // Apply Watermark to this single page
            const text = document.getElementById('wm-text').value;
            const size = parseInt(document.getElementById('wm-size').value) || 50;
            const opacity = parseFloat(document.getElementById('wm-opacity').value) || 0.5;
            // ... (rest of watermark logic implied, tool edit point is safe)

            const rotation = parseInt(rotIn.value) || 0;
            const colorHex = document.getElementById('wm-color').value;

            const r = parseInt(colorHex.substr(1, 2), 16) / 255;
            const g = parseInt(colorHex.substr(3, 2), 16) / 255;
            const b = parseInt(colorHex.substr(5, 2), 16) / 255;

            const font = await singlePageDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
            const page = singlePageDoc.getPages()[0];
            const { width, height } = page.getSize();

            page.drawText(text, {
                x: width / 2 - (text.length * size * 0.25),
                y: height / 2,
                size: size,
                font: font,
                color: PDFLib.rgb(r, g, b),
                opacity: opacity,
                rotate: PDFLib.degrees(rotation)
            });

            // Save and render to canvas
            const pdfBytes = await singlePageDoc.save();
            const { pdf } = await window.ArticlarityPdfCore.openPdfJsDocument(pdfBytes);
            const pdfPage = await pdf.getPage(1);

            const viewport = pdfPage.getViewport({ scale: 0.6 }); // Scale for preview
            const ctx = canvas.getContext('2d');
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            await pdfPage.render({ canvasContext: ctx, viewport: viewport }).promise;

            canvas.classList.remove('hidden');
            placeholder.classList.add('hidden');
        } catch (e) {
            console.error(e);
        } finally {
            status.classList.add('hidden');
        }
    }

    btnApply.addEventListener('click', async () => {
        if (!currentFile) return alert("Upload a PDF first.");

        const text = document.getElementById('wm-text').value;
        const size = parseInt(document.getElementById('wm-size').value);
        const opacity = parseFloat(document.getElementById('wm-opacity').value);
        const rotation = parseInt(rotIn.value);
        const colorHex = document.getElementById('wm-color').value;
        const r = parseInt(colorHex.substr(1, 2), 16) / 255;
        const g = parseInt(colorHex.substr(3, 2), 16) / 255;
        const b = parseInt(colorHex.substr(5, 2), 16) / 255;

        try {
            document.getElementById('wm-status').classList.remove('hidden');
            // Reload original to apply to ALL pages
            const arrayBuffer = await currentFile.arrayBuffer();
            const docToSave = await PDFLib.PDFDocument.load(arrayBuffer);
            const font = await docToSave.embedFont(PDFLib.StandardFonts.HelveticaBold);
            const pages = docToSave.getPages();

            pages.forEach(page => {
                const { width, height } = page.getSize();
                page.drawText(text, {
                    x: width / 2 - (text.length * size * 0.25),
                    y: height / 2,
                    size, font, opacity,
                    color: PDFLib.rgb(r, g, b),
                    rotate: PDFLib.degrees(rotation)
                });
            });

            const pdfBytes = await docToSave.save();
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);

            document.getElementById('wm-status').classList.add('hidden');
            document.getElementById('wm-result-actions').classList.remove('hidden');

            const dlBtn = document.getElementById('btn-wm-download');
            dlBtn.href = url;
            dlBtn.download = "watermarked_" + currentFile.name;

            document.getElementById('btn-wm-preview').onclick = () => showPreview(url);
            document.getElementById('btn-wm-download').onclick = () => setTimeout(showSuccessModal, 1000);

        } catch (e) {
            console.error(e);
            alert("Error applying watermark.");
            document.getElementById('wm-status').classList.add('hidden');
        }
    });
}

function initPageNumber() {
    if (window.ArticlarityPdfTools?.initPageNumbers) {
        return window.ArticlarityPdfTools.initPageNumbers();
    }
    const input = document.getElementById('pagenum-input');
    const btn = document.getElementById('btn-add-pagenums');
    const canvas = document.getElementById('pg-preview-canvas');
    const placeholder = document.getElementById('pg-placeholder');

    let currentFile = null;
    let pdfDoc = null;

    // Inputs
    const inputs = [
        document.getElementById('pg-pos'),
        document.getElementById('pg-fmt'),
        document.getElementById('pg-size'),
        document.getElementById('pg-start')
    ];
    inputs.forEach(el => el.addEventListener('input', debounce(updatePreview, 500)));


    input.addEventListener('change', async (e) => {
        currentFile = e.target.files[0];
        if (currentFile) {
            const arrayBuffer = await currentFile.arrayBuffer();
            pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
            updatePreview();
        }
    });

    let debounceTimer;
    function debounce(func, wait) {
        return function (...args) {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => func.apply(this, args), wait);
        };
    }

    async function updatePreview() {
        if (!currentFile || !pdfDoc) return;

        try {
            // Clone first page
            const singlePageDoc = await PDFLib.PDFDocument.create();
            const [copiedPage] = await singlePageDoc.copyPages(pdfDoc, [0]);
            singlePageDoc.addPage(copiedPage);

            const pos = document.getElementById('pg-pos').value;
            const fmt = document.getElementById('pg-fmt').value;
            const fontSize = parseInt(document.getElementById('pg-size').value) || 12;
            const startNum = parseInt(document.getElementById('pg-start').value) || 1;

            const font = await singlePageDoc.embedFont(PDFLib.StandardFonts.Helvetica);
            const page = singlePageDoc.getPages()[0];
            const { width, height } = page.getSize();
            const total = pdfDoc.getPageCount();

            // Calculate Text
            let text = "";
            const num = startNum; // Page 1 + offset
            if (fmt === 'nb') text = `${num}`;
            if (fmt === 'pg_nb') text = `Page ${num}`;
            if (fmt === 'nb_of_total') text = `${num} of ${total}`;
            if (fmt === 'pg_nb_of_total') text = `Page ${num} of ${total}`;

            const textWidth = font.widthOfTextAtSize(text, fontSize);
            let x = 0, y = 0;
            const margin = 20;

            if (pos.includes('top')) y = height - margin - fontSize;
            else y = margin;
            if (pos.includes('left')) x = margin;
            else if (pos.includes('center')) x = (width - textWidth) / 2;
            else x = width - margin - textWidth;

            page.drawText(text, { x, y, size: fontSize, font, color: PDFLib.rgb(0, 0, 0) });

            // Render
            const pdfBytes = await singlePageDoc.save();
            const { pdf } = await window.ArticlarityPdfCore.openPdfJsDocument(pdfBytes);
            const pdfPage = await pdf.getPage(1);

            const viewport = pdfPage.getViewport({ scale: 0.6 });
            const ctx = canvas.getContext('2d');
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            await pdfPage.render({ canvasContext: ctx, viewport: viewport }).promise;

            canvas.classList.remove('hidden');
            placeholder.classList.add('hidden');
        } catch (e) { console.error("Preview Error", e); }
    }


    btn.addEventListener('click', async () => {
        if (!currentFile) return alert("Please select a PDF file.");

        btn.innerText = "Processing...";
        btn.disabled = true;

        try {
            const pos = document.getElementById('pg-pos').value;
            const fmt = document.getElementById('pg-fmt').value;
            const fontSize = parseInt(document.getElementById('pg-size').value);
            const startNum = parseInt(document.getElementById('pg-start').value);

            const arrayBuffer = await currentFile.arrayBuffer();
            const docToSave = await PDFLib.PDFDocument.load(arrayBuffer);
            const font = await docToSave.embedFont(PDFLib.StandardFonts.Helvetica);
            const pages = docToSave.getPages();
            const total = pages.length;

            pages.forEach((page, idx) => {
                const num = startNum + idx;
                let text = "";
                if (fmt === 'nb') text = `${num}`;
                if (fmt === 'pg_nb') text = `Page ${num}`;
                if (fmt === 'nb_of_total') text = `${num} of ${total}`;
                if (fmt === 'pg_nb_of_total') text = `Page ${num} of ${total}`;

                const textWidth = font.widthOfTextAtSize(text, fontSize);
                const { width, height } = page.getSize();

                let x = 0, y = 0;
                const margin = 20;

                // Y Position
                if (pos.includes('top')) y = height - margin - fontSize;
                else y = margin; // Bottom

                // X Position
                if (pos.includes('left')) x = margin;
                else if (pos.includes('center')) x = (width - textWidth) / 2;
                else x = width - margin - textWidth; // Right

                page.drawText(text, { x, y, size: fontSize, font, color: PDFLib.rgb(0, 0, 0) });
            });

            const pdfBytes = await docToSave.save();
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);

            document.getElementById('pg-result-actions').classList.remove('hidden');

            const dl = document.getElementById('btn-pg-download');
            dl.href = url;
            dl.download = "numbered_" + currentFile.name;

            const prev = document.getElementById('btn-pg-preview');
            prev.onclick = () => showPreview(url);
            dl.onclick = () => setTimeout(showSuccessModal, 1000);

            btn.innerText = "Page Numbers Added!";

        } catch (e) {
            console.error(e);
            alert("Error adding page numbers.");
        } finally {
            btn.disabled = false;
        }
    });
}
function convertCase(type) {
    const textarea = document.getElementById("case-input");
    let text = textarea.value;

    if (!text) return;

    switch(type) {
        case "upper":
            text = text.toUpperCase();
            break;

        case "lower":
            text = text.toLowerCase();
            break;

        case "title":
            text = text.replace(/\w\S*/g,
                txt => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
            );
            break;

        case "sentence":
            text = text.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g,
                c => c.toUpperCase()
            );
            break;

        case "alternating":
            text = text.split("").map((c,i) =>
                i % 2 === 0 ? c.toLowerCase() : c.toUpperCase()
            ).join("");
            break;

        case "inverse":
            text = text.split("").map(c =>
                c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()
            ).join("");
            break;
    }

    textarea.value = text;
    updateCaseCount();
}

function updateCaseCount() {
    const textarea = document.getElementById("case-input");
    const charEl = document.getElementById("char-count");
    const wordEl = document.getElementById("word-count");
    if (!textarea) return;
    const text = textarea.value;
    if (charEl) charEl.textContent = String(text.length);
    if (wordEl) wordEl.textContent = String(text.trim() ? text.trim().split(/\s+/).length : 0);
}

function initCaseConverter() {
    const textarea = document.getElementById("case-input");
    if (!textarea || textarea.dataset.bound === "true") return;
    textarea.dataset.bound = "true";
    textarea.addEventListener("input", updateCaseCount);
    updateCaseCount();
}

function copyCase() {
    const textarea = document.getElementById("case-input");
    if (!textarea) return;
    const text = textarea.value;
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {
            textarea.select();
            try { document.execCommand("copy"); } catch (_) {}
        });
    } else {
        textarea.select();
        try { document.execCommand("copy"); } catch (_) {}
    }
}


function startWordCounterWatcher() {

    const input = document.getElementById("wc-input");
    if (!input) return;

    if (input.dataset.active === "true") return;
    input.dataset.active = "true";

    const wordsEl = document.getElementById("wc-words");
    const charsEl = document.getElementById("wc-chars");
    const noSpacesEl = document.getElementById("wc-spaces");
    const sentencesEl = document.getElementById("wc-sentences");
    const paragraphsEl = document.getElementById("wc-paragraphs");

    function updateCounts() {

        const text = input.value;

        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const chars = text.length;
        const noSpaces = text.replace(/\s/g, "").length;
        const sentences = text.split(/[.!?]+/).filter(s => s.trim()).length;
        const paragraphs = text.split(/\n+/).filter(p => p.trim()).length;

        wordsEl.textContent = words;
        charsEl.textContent = chars;
        noSpacesEl.textContent = noSpaces;
        sentencesEl.textContent = sentences;
        paragraphsEl.textContent = paragraphs;
    }

    input.addEventListener("input", updateCounts);
    updateCounts();
}
