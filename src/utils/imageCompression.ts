export interface CompressedImageResult {
  dataUrl: string;
  mimeType: 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
  sizeBytes: number;
}

/**
 * Validates that a user-supplied external image URL uses http: or https: only
 * (blocks javascript:, data:, vbscript:, file:, etc.).
 */
export function validateExternalImageUrl(rawUrl: string): {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, normalizedUrl: '', error: 'Introduza o endereço URL da imagem.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Apenas endereços HTTP ou HTTPS são permitidos.',
      };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'URL inválido. Exemplo: https://exemplo.com/produto.jpg',
    };
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Falha ao ler ficheiro de imagem.'));
      }
    };
    reader.onerror = () => reject(new Error('Falha ao ler ficheiro de imagem.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses and resizes a File or image data URL on the client using Canvas
 * before persisting to storage, reducing bandwidth and storage costs.
 */
export async function compressImageForStorage(
  source: File | string,
  maxDimension = 1024,
  quality = 0.82
): Promise<CompressedImageResult> {
  const srcDataUrl = typeof source === 'string' ? source : await readFileAsDataUrl(source);
  const img = await loadImageElement(srcDataUrl);

  let targetWidth = img.naturalWidth || img.width || 800;
  let targetHeight = img.naturalHeight || img.height || 800;

  if (targetWidth > maxDimension || targetHeight > maxDimension) {
    if (targetWidth >= targetHeight) {
      targetHeight = Math.max(1, Math.round((targetHeight * maxDimension) / targetWidth));
      targetWidth = maxDimension;
    } else {
      targetWidth = Math.max(1, Math.round((targetWidth * maxDimension) / targetHeight));
      targetHeight = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto gráfico indisponível para otimização da imagem.');
  }

  // Clean white canvas fill so transparent PNGs compress cleanly even in JPEG fallback
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
  let dataUrl = canvas.toDataURL('image/webp', quality);

  // Fallback to JPEG if browser does not support WebP canvas encoding
  if (!dataUrl.startsWith('data:image/webp')) {
    mimeType = 'image/jpeg';
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  const base64Body = dataUrl.split(',')[1] || '';
  const sizeBytes = Math.ceil((base64Body.length * 3) / 4);

  return {
    dataUrl,
    mimeType,
    width: targetWidth,
    height: targetHeight,
    sizeBytes,
  };
}
