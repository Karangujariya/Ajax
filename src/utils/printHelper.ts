import { exportElementToPdf, PdfExportOptions } from './pdfExport';

export interface SmartPrintOptions {
  title: string;
  fileName: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'letter';
  onStart?: () => void;
  onEnd?: () => void;
}

/**
 * Universal Print & PDF Exporter.
 * 
 * Solves iframe sandbox restrictions in AI Studio preview environments:
 * 1. Checks if the app is embedded in an iframe preview.
 * 2. If inside an iframe, attempts to open a clean print pop-up window with styles.
 * 3. If popups/modals are blocked by iframe sandbox policies, seamlessly falls back
 *    to direct High-Definition (300 DPI) PDF generation and download.
 * 4. Ensures the user NEVER experiences "nothing happened".
 */
export async function smartPrintDocument(
  element: HTMLElement | null,
  options: SmartPrintOptions
): Promise<void> {
  if (options.onStart) options.onStart();

  try {
    const inIframe = window.self !== window.top;

    if (inIframe) {
      // Attempt opening clean print window with document clone and stylesheets
      let printWindow: Window | null = null;
      try {
        printWindow = window.open('', '_blank', 'width=920,height=1000,scrollbars=yes');
      } catch (e) {
        printWindow = null;
      }

      if (printWindow) {
        const styleTags = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
          .map((s) => s.outerHTML)
          .join('\n');

        const contentHtml = element ? element.outerHTML : document.body.innerHTML;

        printWindow.document.open();
        printWindow.document.write(`
          <!DOCTYPE html>
          <html lang="en">
            <head>
              <title>${options.title}</title>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              ${styleTags}
              <style>
                @media print {
                  @page { margin: 8mm 10mm 8mm 10mm; }
                  body { background: white !important; color: black !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                  .print\\:hidden, header, footer, .no-print { display: none !important; }
                }
                body { background: #ffffff !important; color: #020617 !important; margin: 0; padding: 20px; font-family: system-ui, -apple-system, sans-serif; }
                .a4-paper-sheet { margin: 0 auto !important; box-shadow: none !important; border: none !important; }
              </style>
            </head>
            <body>
              ${contentHtml}
              <script>
                window.onload = function() {
                  setTimeout(function() {
                    window.focus();
                    window.print();
                  }, 400);
                };
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
        if (options.onEnd) options.onEnd();
        return;
      }

      // If popups are blocked in iframe, fallback directly to Ultra-HD PDF download
      console.log('Iframe sandbox popups restricted: Exporting High-Res PDF directly...');
      if (element) {
        await exportElementToPdf(element, {
          fileName: options.fileName,
          documentTitle: options.title,
          orientation: options.orientation || 'portrait',
          format: options.format || 'a4',
          scale: 3,
        });
      }
      if (options.onEnd) options.onEnd();
      return;
    }

    // Direct window print in top-level browser window
    window.focus();
    window.print();
  } catch (err) {
    console.warn('Native window print failed, falling back to PDF download:', err);
    if (element) {
      await exportElementToPdf(element, {
        fileName: options.fileName,
        documentTitle: options.title,
        orientation: options.orientation || 'portrait',
        format: options.format || 'a4',
        scale: 3,
      });
    }
  } finally {
    if (options.onEnd) options.onEnd();
  }
}
