/**
 * Articlarity Dedicated Module Web Worker for PDF-to-DOCX Conversion
 * Keeps heavy PDF parsing, vector/table analysis, OCR, and OpenXML ZIP generation
 * off the UI main thread cleanly.
 */
import './pdf2docx-engine.js';

let cancelled = false;

self.addEventListener('message', async (event) => {
    const msg = event.data || {};
    if (msg.type === 'cancel') {
        cancelled = true;
        return;
    }
    if (msg.type !== 'convert') return;

    cancelled = false;
    const jobId = msg.jobId;
    const engine = self.ArticlarityPdf2Docx;

    if (!engine || typeof engine.convertPdfToDocx !== 'function') {
        self.postMessage({ type: 'error', jobId, error: 'PDF-to-Word worker engine failed to initialize.' });
        return;
    }

    try {
        const bytes = msg.bytes instanceof ArrayBuffer
            ? new Uint8Array(msg.bytes)
            : new Uint8Array(msg.bytes || []);

        const result = await engine.convertPdfToDocx(bytes, msg.opts || {}, {
            isCancelled: () => cancelled,
            onProgress: (info) => {
                self.postMessage({ type: 'progress', jobId, ...info });
            }
        });

        const outBuf = result.docxBytes.buffer.slice(
            result.docxBytes.byteOffset,
            result.docxBytes.byteOffset + result.docxBytes.byteLength
        );
        self.postMessage(
            {
                type: 'done',
                jobId,
                docxBuffer: outBuf,
                report: result.report,
                previewHtml: result.previewHtml
            },
            [outBuf]
        );
    } catch (err) {
        self.postMessage({
            type: 'error',
            jobId,
            error: err && err.message ? err.message : 'PDF conversion failed inside worker.'
        });
    }
});
