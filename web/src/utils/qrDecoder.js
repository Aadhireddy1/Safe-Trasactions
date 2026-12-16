import jsQR from 'jsqr';

export function decodeQrImageFile(file) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith('image/')) {
      resolve({ ok: false, error: 'Please select a valid QR image file (PNG, JPG, WEBP).' });
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => resolve({ ok: false, error: 'Unable to read image file.' });
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve({ ok: false, error: 'Unable to load image dimensions.' });
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ ok: false, error: 'Canvas context unavailable.' });
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (!decoded?.data) {
          resolve({
            ok: false,
            previewUrl: dataUrl,
            error: 'No readable QR code found in this image. Ensure the QR is clear and centered.'
          });
          return;
        }
        resolve({
          ok: true,
          decodedText: decoded.data.trim(),
          previewUrl: dataUrl,
          fileName: file.name,
          fileSize: file.size
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
