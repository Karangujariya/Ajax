/**
 * Utility to process, optimize, and read files as Base64 Data URLs.
 * Automatically compresses large image files (using HTML5 Canvas) so that
 * vouchers/receipts take minimal storage while maintaining crisp readability
 * of invoices, dates, and amounts.
 */

export interface ProcessedFile {
  dataUrl: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  isImage: boolean;
  isPdf: boolean;
}

export async function processVoucherFile(file: File): Promise<ProcessedFile> {
  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  // If it's a PDF or text/document, read directly as Data URL
  if (!isImage) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        resolve({
          dataUrl: result,
          fileName: file.name,
          fileType: file.type || 'application/pdf',
          fileSize: file.size,
          isImage: false,
          isPdf,
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // If it's an image, optimize and compress to prevent filling localStorage
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1400; // 1400px is super crisp for invoices and receipts
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Compress as JPEG with 0.82 quality
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
            // Calculate approximate size from base64
            const approxSize = Math.round((compressedDataUrl.length * 3) / 4);
            resolve({
              dataUrl: compressedDataUrl,
              fileName: file.name.replace(/\.[^/.]+$/, '.jpg'),
              fileType: 'image/jpeg',
              fileSize: approxSize,
              isImage: true,
              isPdf: false,
            });
            return;
          }
        } catch (err) {
          console.warn('Canvas compression error, falling back to original file:', err);
        }

        // Fallback
        resolve({
          dataUrl: rawDataUrl,
          fileName: file.name,
          fileType: file.type || 'image/jpeg',
          fileSize: file.size,
          isImage: true,
          isPdf: false,
        });
      };
      img.onerror = () => {
        resolve({
          dataUrl: rawDataUrl,
          fileName: file.name,
          fileType: file.type || 'image/jpeg',
          fileSize: file.size,
          isImage: true,
          isPdf: false,
        });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function formatFileSize(bytes: number = 0): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
