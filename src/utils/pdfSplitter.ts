import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface RenderedPdfPage {
  file: File;
  pageNumber: number;
  totalPages: number;
}

/**
 * Renders a PDF file lazily into small chunks of crisp JPEG page Files so even huge
 * 50MB / 100-page PDFs never exceed HTTP payload limits or gateway timeouts.
 */
export async function* iteratePdfAsImageBatches(
  pdfFile: File,
  pagesPerBatch = 3,
  signal?: AbortSignal
): AsyncGenerator<RenderedPdfPage[], void, unknown> {
  const arrayBuffer = await pdfFile.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    useSystemFonts: true,
  });

  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;
  const baseName = pdfFile.name.replace(/\.pdf$/i, '');

  let currentBatch: RenderedPdfPage[] = [];

  try {
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      if (signal?.aborted) {
        return;
      }

      const page = await pdfDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const maxDim = 1650;
      const longestSide = Math.max(baseViewport.width, baseViewport.height);
      const scale = Math.min(2.2, Math.max(1.25, maxDim / Math.max(longestSide, 1)));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        page.cleanup();
        continue;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      }).promise;

      page.cleanup();

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.85)
      );

      // Help mobile browsers reclaim canvas RAM immediately
      canvas.width = 0;
      canvas.height = 0;

      if (blob) {
        const pageFile = new File([blob], `${baseName}_p${pageNum}.jpg`, {
          type: 'image/jpeg',
        });
        currentBatch.push({
          file: pageFile,
          pageNumber: pageNum,
          totalPages,
        });
      }

      if (currentBatch.length >= pagesPerBatch) {
        yield currentBatch;
        currentBatch = [];
      }
    }

    if (currentBatch.length > 0) {
      yield currentBatch;
    }
  } finally {
    await loadingTask.destroy();
  }
}
