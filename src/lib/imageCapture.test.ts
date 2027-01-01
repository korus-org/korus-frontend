import { describe, expect, it } from 'vitest';
import { calculateResizedDimensions, processImageFile } from '@/lib/imageCapture';

describe('imageCapture', () => {
  it('최대 크기보다 큰 가로/세로 이미지를 비율을 유지해 축소한다', () => {
    expect(calculateResizedDimensions(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(calculateResizedDimensions(2000, 4000, 1600)).toEqual({ width: 800, height: 1600 });
  });

  it('최대 크기 이하 이미지는 크기를 유지한다', () => {
    expect(calculateResizedDimensions(1280, 720, 1600)).toEqual({ width: 1280, height: 720 });
  });

  it('유효하지 않은 치수는 0으로 안전하게 처리한다', () => {
    expect(calculateResizedDimensions(0, 100, 1600)).toEqual({ width: 0, height: 0 });
  });

  it('캔버스 디코딩이 불가능한 환경에서는 원본 파일을 폴백으로 반환한다', async () => {
    const file = new File(['mock-image-bytes'], 'sample.jpg', { type: 'image/jpeg' });
    const processed = await processImageFile(file);
    expect(processed.blob).toBe(file);
    expect(processed.mimeType).toBe('image/jpeg');
  });
});
