import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

/**
 * Exports all rendered A4 sheet DOM nodes inside `.malzama-sheet` into one clean multi-page PDF file.
 * Uses html2canvas-pro so Arabic RTL ligatures, Google Fonts, and custom hex/CSS colors render accurately.
 */
export async function exportMalzamaToPdf(
  containerEl: HTMLElement,
  fileName: string,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const sheetNodes = Array.from(containerEl.querySelectorAll<HTMLElement>('.malzama-sheet'));
  const targets = sheetNodes.length > 0 ? sheetNodes : [containerEl];

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  let isFirstPage = true;

  for (let i = 0; i < targets.length; i++) {
    onProgress?.(i + 1, targets.length);
    const node = targets[i];

    const canvas = await html2canvas(node, {
      scale: 2,
      useCORS: true,
      backgroundColor: node.style.backgroundColor || '#FFFFFF',
      logging: false,
      windowWidth: 820,
    });

    const imgWidthMm = pdfWidth;
    const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;

    // If a single topic sheet is taller than one A4 page, slice it cleanly across consecutive pages
    if (imgHeightMm <= pdfHeight + 1.5) {
      if (!isFirstPage) pdf.addPage();
      isFirstPage = false;
      const imgData = canvas.toDataURL('image/jpeg', 0.94);
      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidthMm, Math.min(imgHeightMm, pdfHeight));
    } else {
      const pageHeightPx = Math.floor((canvas.width * pdfHeight) / pdfWidth);
      let offsetY = 0;

      while (offsetY < canvas.height) {
        const sliceHeight = Math.min(pageHeightPx, canvas.height - offsetY);
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = sliceHeight;
        const ctx = sliceCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = node.style.backgroundColor || '#FFFFFF';
          ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          ctx.drawImage(
            canvas,
            0,
            offsetY,
            canvas.width,
            sliceHeight,
            0,
            0,
            canvas.width,
            sliceHeight
          );
          if (!isFirstPage) pdf.addPage();
          isFirstPage = false;
          const sliceImg = sliceCanvas.toDataURL('image/jpeg', 0.94);
          const sliceHeightMm = (sliceHeight * imgWidthMm) / canvas.width;
          pdf.addImage(sliceImg, 'JPEG', 0, 0, imgWidthMm, sliceHeightMm);
        }
        offsetY += sliceHeight;
      }
    }
  }

  const safeFileName = (fileName.trim() || 'ملزمتي').replace(/[\\/:*?"<>|]/g, '-') + '.pdf';
  pdf.save(safeFileName);
}
