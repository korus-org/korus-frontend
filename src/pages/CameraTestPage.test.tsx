import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as imageCapture from '@/lib/imageCapture';
import * as photoStorage from '@/lib/photoStorage';
import { CameraTestPage } from '@/pages/CameraTestPage';

describe('CameraTestPage', () => {
  const originalMediaDevices = navigator.mediaDevices;
  const originalIsSecureContext = window.isSecureContext;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: true,
    });
    URL.createObjectURL = vi.fn(() => 'blob:mock-preview-url');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: originalIsSecureContext,
    });
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it('브라우저 임시 저장 안내, 환경 진단, 네이티브 카메라 폴백 입력을 표시한다', async () => {
    vi.spyOn(photoStorage, 'listPhotos').mockResolvedValue([]);

    render(
      <MemoryRouter>
        <CameraTestPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByText('백엔드 없이 이 기기 브라우저에만 임시 저장됩니다.'),
    ).toBeInTheDocument();
    expect(screen.getByText('실행 환경 진단')).toBeInTheDocument();

    const nativeInput = screen.getByLabelText('기본 카메라로 촬영 (폴백)');
    expect(nativeInput).toHaveAttribute('accept', 'image/*');
    expect(nativeInput).toHaveAttribute('capture', 'environment');

    await waitFor(() => {
      expect(screen.getByText(/아직 임시 저장된 사진이 없습니다/)).toBeInTheDocument();
    });
  });

  it('인앱 카메라를 켜고 끌 때 후면 카메라 옵션으로 요청하고 MediaStream 트랙을 정리한다', async () => {
    vi.spyOn(photoStorage, 'listPhotos').mockResolvedValue([]);

    const stopTrack = vi.fn();
    const mockStream = {
      getTracks: () => [{ stop: stopTrack }],
    } as unknown as MediaStream;
    const getUserMedia = vi.fn().mockResolvedValue(mockStream);

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();

    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter>
        <CameraTestPage />
      </MemoryRouter>,
    );

    const video = container.querySelector('video');
    expect(video).not.toBeNull();
    expect(video).toHaveAttribute('playsinline');
    expect(video).toHaveAttribute('autoplay');
    expect(video?.muted).toBe(true);

    await user.click(screen.getByRole('button', { name: '카메라 켜기' }));

    await waitFor(() => {
      expect(getUserMedia).toHaveBeenCalledWith({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
    });

    await user.click(screen.getByRole('button', { name: '카메라 끄기' }));
    expect(stopTrack).toHaveBeenCalledTimes(1);
  });

  it('카메라 권한이 거부되면 한국어 오류 메시지를 표시한다', async () => {
    vi.spyOn(photoStorage, 'listPhotos').mockResolvedValue([]);

    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'));

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CameraTestPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: '카메라 켜기' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('카메라 권한이 거부되었습니다');
    });
  });

  it('네이티브 카메라 입력으로 사진을 임시 저장하고 크게 보기·삭제·전체 삭제가 동작한다', async () => {
    const savedPhoto: photoStorage.StoredPhoto = {
      id: 'saved-1',
      blob: new Blob(['jpeg-data'], { type: 'image/jpeg' }),
      mimeType: 'image/jpeg',
      width: 1280,
      height: 960,
      sizeBytes: 9,
      createdAt: 1_700_000_000_000,
      source: 'native-input',
      fileName: 'mobile-photo.jpg',
    };

    vi.spyOn(photoStorage, 'listPhotos').mockResolvedValue([]);
    vi.spyOn(imageCapture, 'processImageFile').mockResolvedValue({
      blob: savedPhoto.blob,
      width: savedPhoto.width,
      height: savedPhoto.height,
      mimeType: savedPhoto.mimeType,
    });
    const saveSpy = vi.spyOn(photoStorage, 'savePhoto').mockResolvedValue(savedPhoto);
    const deleteSpy = vi.spyOn(photoStorage, 'deletePhoto').mockResolvedValue();
    const clearSpy = vi.spyOn(photoStorage, 'clearPhotos').mockResolvedValue();

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CameraTestPage />
      </MemoryRouter>,
    );

    const fileInput = screen.getByLabelText('기본 카메라로 촬영 (폴백)');
    const mockFile = new File(['jpeg-data'], 'mobile-photo.jpg', { type: 'image/jpeg' });
    await user.upload(fileInput, mockFile);

    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText('임시 저장된 사진 (1장)')).toBeInTheDocument();
    });

    // 크게 보기 모달 열기 및 닫기
    await user.click(screen.getByRole('button', { name: '크게 보기' }));
    expect(screen.getByRole('dialog', { name: '임시 저장 사진 크게 보기' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // 전체 삭제 확인 단계 테스트
    await user.click(screen.getByRole('button', { name: '전체 삭제' }));
    await user.click(screen.getByRole('button', { name: '예, 전체 삭제' }));
    await waitFor(() => {
      expect(clearSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText('임시 저장된 사진 (0장)')).toBeInTheDocument();
    });

    // 다시 한 장 추가 후 개별 삭제 테스트
    await user.upload(fileInput, mockFile);
    await waitFor(() => {
      expect(screen.getByText('임시 저장된 사진 (1장)')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: '삭제' }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('saved-1');
      expect(screen.getByText('임시 저장된 사진 (0장)')).toBeInTheDocument();
    });
  });
});
