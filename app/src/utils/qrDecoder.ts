import jsQR from 'jsqr';

export interface QrDecodeResult {
  ok: boolean;
  decodedText?: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  width: number;
  height: number;
  previewDataUrl: string;
  error?: string;
}

export async function decodeQrFromImageFile(file: File): Promise<QrDecodeResult> {
  const previewDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Selected file is not a valid image.'));
    image.src = previewDataUrl;
  });

  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  const maxDim = 1200;
  const scale = Math.min(1, maxDim / Math.max(1, naturalWidth, naturalHeight));
  const targetW = Math.max(1, Math.round(naturalWidth * scale));
  const targetH = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      ok: false,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      width: naturalWidth,
      height: naturalHeight,
      previewDataUrl,
      error: 'Browser canvas context is unavailable.'
    };
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const imageData = ctx.getImageData(0, 0, targetW, targetH);
  const code = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth'
  });

  if (!code || !code.data) {
    return {
      ok: false,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      width: naturalWidth,
      height: naturalHeight,
      previewDataUrl,
      error: 'No readable QR code found in this image. You can still paste the UPI ID, phone number, or link manually.'
    };
  }

  return {
    ok: true,
    decodedText: code.data.trim(),
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type,
    width: naturalWidth,
    height: naturalHeight,
    previewDataUrl
  };
}
