export interface ProcessedImage {
  blob: Blob;
  width: number;
  height: number;
  mimeType: string;
}

export interface ImageCompressionOptions {
  maxDimension?: number;
  quality?: number;
}

const DEFAULT_MAX_DIMENSION = 1600;
const DEFAULT_JPEG_QUALITY = 0.85;
const IMAGE_LOAD_TIMEOUT_MS = 5000;

export function calculateResizedDimensions(
  width: number,
  height: number,
  maxDimension = DEFAULT_MAX_DIMENSION,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: 0, height: 0 };
  }
  const longest = Math.max(width, height);
  if (longest <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const ratio = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('이미지 인코딩에 실패했습니다.'));
        }
      },
      mimeType,
      quality,
    );
  });
}

export async function captureVideoFrame(
  video: HTMLVideoElement,
  options: ImageCompressionOptions = {},
): Promise<ProcessedImage> {
  const srcWidth = video.videoWidth;
  const srcHeight = video.videoHeight;
  if (!srcWidth || !srcHeight) {
    throw new Error('카메라 영상이 아직 준비되지 않았습니다. 잠시 후 다시 촬영해 주세요.');
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_JPEG_QUALITY;
  const target = calculateResizedDimensions(srcWidth, srcHeight, maxDimension);

  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('브라우저 캔버스 컨텍스트를 초기화하지 못했습니다.');
  }

  ctx.drawImage(video, 0, 0, target.width, target.height);
  const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  return {
    blob,
    width: target.width,
    height: target.height,
    mimeType: blob.type || 'image/jpeg',
  };
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    const timer = setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('이미지 로드 시간이 초과되었습니다.'));
    }, IMAGE_LOAD_TIMEOUT_MS);

    img.onload = () => {
      clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
      reject(new Error('선택한 이미지를 불러오지 못했습니다.'));
    };
    img.src = objectUrl;
  });
}

export async function processImageFile(
  file: File,
  options: ImageCompressionOptions = {},
): Promise<ProcessedImage> {
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_JPEG_QUALITY;

  try {
    let source: CanvasImageSource;
    let srcWidth = 0;
    let srcHeight = 0;
    let cleanup: (() => void) | undefined;

    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file);
      source = bitmap;
      srcWidth = bitmap.width;
      srcHeight = bitmap.height;
      cleanup = () => bitmap.close();
    } else {
      const img = await loadImageElement(file);
      source = img;
      srcWidth = img.naturalWidth || img.width;
      srcHeight = img.naturalHeight || img.height;
    }

    try {
      const target = calculateResizedDimensions(srcWidth, srcHeight, maxDimension);
      if (target.width <= 0 || target.height <= 0) {
        return {
          blob: file,
          width: 0,
          height: 0,
          mimeType: file.type || 'image/jpeg',
        };
      }

      const canvas = document.createElement('canvas');
      canvas.width = target.width;
      canvas.height = target.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return {
          blob: file,
          width: srcWidth,
          height: srcHeight,
          mimeType: file.type || 'image/jpeg',
        };
      }

      ctx.drawImage(source, 0, 0, target.width, target.height);
      const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      return {
        blob,
        width: target.width,
        height: target.height,
        mimeType: blob.type || 'image/jpeg',
      };
    } finally {
      cleanup?.();
    }
  } catch {
    // 일부 모바일 브라우저/테스트 환경에서 캔버스 변환이 불가하면 원본 파일로 폴백 저장합니다.
    return {
      blob: file,
      width: 0,
      height: 0,
      mimeType: file.type || 'image/jpeg',
    };
  }
}
