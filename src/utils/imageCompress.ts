import { UploadedSource } from '../types/malzama';

export const MAX_IMAGES_LIMIT = 300; // Allows > 200 images comfortably
export const MAX_PDFS_LIMIT = 80; // Allows > 50 PDFs comfortably

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Downscales large phone camera photos (e.g. 12MP–48MP) to a crisp max 1650px JPEG
 * so uploading 200+ images is fast, reliable, and retains sharp handwriting legibility.
 */
export async function compressImageForOcr(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size < 450 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1650;
      let { width, height } = img;

      if (width <= maxDim && height <= maxDim && file.size < 1.2 * 1024 * 1024) {
        resolve(file);
        return;
      }

      if (width > height && width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else if (height >= width && height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const safeName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
          resolve(new File([blob], safeName, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.84
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };

    img.src = url;
  });
}

/**
 * Groups uploaded sources into balanced batches for Gemini multimodal processing:
 * - Up to 5 images per batch (fast & accurate verbatim OCR)
 * - 1 PDF per batch (since a single PDF may already contain dozens of pages)
 */
export function buildUploadBatches(sources: UploadedSource[]): UploadedSource[][] {
  const batches: UploadedSource[][] = [];
  let currentImageBatch: UploadedSource[] = [];

  for (const src of sources) {
    if (src.kind === 'pdf') {
      if (currentImageBatch.length > 0) {
        batches.push(currentImageBatch);
        currentImageBatch = [];
      }
      batches.push([src]);
    } else {
      currentImageBatch.push(src);
      if (currentImageBatch.length >= 3) {
        batches.push(currentImageBatch);
        currentImageBatch = [];
      }
    }
  }

  if (currentImageBatch.length > 0) {
    batches.push(currentImageBatch);
  }

  return batches;
}
