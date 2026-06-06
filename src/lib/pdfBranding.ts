/** Colores de marca ReparaTech (índigo + slate) para jsPDF — RGB 0–255 */
export const PDF_BRAND = {
  indigo: [79, 70, 229] as const,
  indigoDark: [49, 46, 129] as const,
  indigoLight: [238, 242, 255] as const,
  slate900: [15, 23, 42] as const,
  slate700: [51, 65, 85] as const,
  slate600: [71, 85, 105] as const,
  slate400: [148, 163, 184] as const,
  slate200: [226, 232, 240] as const,
  slate50: [248, 250, 252] as const,
  white: [255, 255, 255] as const,
};

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function fetchDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return blobToDataUrl(await res.blob());
  } catch {
    return null;
  }
}

/** Rasteriza SVG/PNG en canvas para incrustar en PDF. */
export function rasterizeImageToPng(sourceUrl: string, width: number, height: number): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
    img.src = sourceUrl;
  });
}

/** Logo ReparaTech: PNG de marca o favicon SVG como respaldo. */
export async function loadReparatechLogoForPdf(): Promise<string | null> {
  const png = await fetchDataUrl('/brand/logo4.png?v=20260606rt6');
  if (png) return png;
  return rasterizeImageToPng('/icons/favicon-64.png', 256, 256);
}

export function detectImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return 'PNG';
}
