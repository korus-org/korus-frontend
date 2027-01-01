import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  type BeforeInstallPromptEvent,
  getEnvironmentDiagnostics,
  getErrorMessage,
  getErrorName,
  mapCameraError,
} from '@/lib/cameraDiagnostics';
import { captureVideoFrame, processImageFile } from '@/lib/imageCapture';
import {
  clearPhotos,
  deletePhoto,
  estimateStorage,
  formatBytes,
  formatCapturedAt,
  listPhotos,
  savePhoto,
  type StorageEstimateInfo,
  type StoredPhoto,
} from '@/lib/photoStorage';

type FacingMode = 'environment' | 'user';
type CameraState = 'idle' | 'starting' | 'active';

interface PhotoPreviewItem {
  photo: StoredPhoto;
  objectUrl: string;
}

function revokePreviewList(items: PhotoPreviewItem[]): void {
  for (const item of items) {
    URL.revokeObjectURL(item.objectUrl);
  }
}

function createPreviewItem(photo: StoredPhoto): PhotoPreviewItem {
  return {
    photo,
    objectUrl: URL.createObjectURL(photo.blob),
  };
}

export function CameraTestPage() {
  const diagnostics = useMemo(() => getEnvironmentDiagnostics(), []);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const photoItemsRef = useRef<PhotoPreviewItem[]>([]);

  const [cameraState, setCameraState] = useState<CameraState>('idle');
  const [facingMode, setFacingMode] = useState<FacingMode>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const [photoItems, setPhotoItems] = useState<PhotoPreviewItem[]>([]);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(true);
  const [storageEstimate, setStorageEstimate] = useState<StorageEstimateInfo | null>(null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const stopCameraStream = () => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      video.srcObject = null;
    }
    setCameraState('idle');
  };

  const replacePhotoItems = (nextPhotos: StoredPhoto[]) => {
    const previous = photoItemsRef.current;
    const nextItems = nextPhotos.map(createPreviewItem);
    photoItemsRef.current = nextItems;
    setPhotoItems(nextItems);
    revokePreviewList(previous);
  };

  const refreshStorageEstimate = async () => {
    const info = await estimateStorage();
    setStorageEstimate(info);
  };

  const reloadStoredPhotos = async () => {
    setIsLoadingPhotos(true);
    setStorageError(null);
    try {
      const items = await listPhotos();
      replacePhotoItems(items);
      await refreshStorageEstimate();
    } catch (error) {
      setStorageError(getErrorMessage(error) || '임시 저장된 사진을 불러오지 못했습니다.');
    } finally {
      setIsLoadingPhotos(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const items = await listPhotos();
        if (cancelled) return;
        const nextItems = items.map(createPreviewItem);
        const previous = photoItemsRef.current;
        photoItemsRef.current = nextItems;
        setPhotoItems(nextItems);
        revokePreviewList(previous);

        const info = await estimateStorage();
        if (!cancelled) {
          setStorageEstimate(info);
        }
      } catch (error) {
        if (!cancelled) {
          setStorageError(getErrorMessage(error) || '임시 저장된 사진을 불러오지 못했습니다.');
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPhotos(false);
        }
      }
    };

    void loadInitial();

    return () => {
      cancelled = true;
      revokePreviewList(photoItemsRef.current);
      photoItemsRef.current = [];
    };
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  useEffect(() => {
    const releaseActiveStream = () => {
      const stream = streamRef.current;
      if (stream) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
      const video = videoRef.current;
      if (video) {
        video.srcObject = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden && streamRef.current) {
        releaseActiveStream();
        setCameraState('idle');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseActiveStream();
    };
  }, []);

  const selectedPhotoItem = useMemo(
    () => photoItems.find((item) => item.photo.id === selectedPhotoId) ?? null,
    [photoItems, selectedPhotoId],
  );

  useEffect(() => {
    if (!selectedPhotoItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedPhotoId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPhotoItem]);

  const startCamera = async (targetFacing: FacingMode) => {
    setCameraError(null);
    setStatusMessage(null);

    if (!diagnostics.isSecureContext) {
      setCameraError(mapCameraError(null, false));
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        '현재 브라우저에서는 인앱 라이브 카메라(getUserMedia)를 지원하지 않습니다. 아래 "기본 카메라로 촬영 (폴백)" 기능을 사용해 주세요.',
      );
      return;
    }

    stopCameraStream();
    setCameraState('starting');

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: targetFacing } },
          audio: false,
        });
      } catch (err) {
        if (getErrorName(err) === 'OverconstrainedError') {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else {
          throw err;
        }
      }

      streamRef.current = stream;
      setFacingMode(targetFacing);
      setCameraState('active');

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        try {
          await video.play();
        } catch {
          // 일부 모바일 브라우저는 autoPlay 속성만으로 재생되며 play() promise가 중단될 수 있습니다.
        }
      }
    } catch (error) {
      stopCameraStream();
      setCameraError(mapCameraError(error, diagnostics.isSecureContext));
    }
  };

  // Ensure video element receives active stream if it mounted right as state transitioned.
  useEffect(() => {
    if (cameraState !== 'active') return;
    const video = videoRef.current;
    const stream = streamRef.current;
    if (video && stream && video.srcObject !== stream) {
      video.srcObject = stream;
      void video.play().catch(() => {});
    }
  }, [cameraState]);

  const handleToggleFacing = async () => {
    const nextFacing: FacingMode = facingMode === 'environment' ? 'user' : 'environment';
    await startCamera(nextFacing);
  };

  const prependPhoto = (saved: StoredPhoto) => {
    const item = createPreviewItem(saved);
    const next = [item, ...photoItemsRef.current];
    photoItemsRef.current = next;
    setPhotoItems(next);
  };

  const handleLiveCapture = async () => {
    const video = videoRef.current;
    if (!video || cameraState !== 'active') return;

    setIsBusy(true);
    setCameraError(null);
    setStorageError(null);
    setStatusMessage(null);

    try {
      const processed = await captureVideoFrame(video);
      const saved = await savePhoto({
        blob: processed.blob,
        mimeType: processed.mimeType,
        width: processed.width,
        height: processed.height,
        source: 'live-camera',
      });
      prependPhoto(saved);
      await refreshStorageEstimate();
      setStatusMessage(
        `인앱 카메라로 촬영한 사진을 브라우저에 임시 저장했습니다 (${formatBytes(saved.sizeBytes)}).`,
      );
    } catch (error) {
      setCameraError(getErrorMessage(error) || '사진 촬영 또는 저장에 실패했습니다.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleFileInputChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsBusy(true);
    setStorageError(null);
    setStatusMessage(null);

    try {
      const processed = await processImageFile(file);
      const saved = await savePhoto({
        blob: processed.blob,
        mimeType: processed.mimeType,
        width: processed.width,
        height: processed.height,
        source: 'native-input',
        fileName: file.name,
      });
      prependPhoto(saved);
      await refreshStorageEstimate();
      setStatusMessage(
        `선택/촬영한 사진을 브라우저에 임시 저장했습니다 (${formatBytes(saved.sizeBytes)}).`,
      );
    } catch (error) {
      setStorageError(getErrorMessage(error) || '사진을 임시 저장하지 못했습니다.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeletePhoto = async (id: string) => {
    setStorageError(null);
    try {
      await deletePhoto(id);
      const target = photoItemsRef.current.find((item) => item.photo.id === id);
      const next = photoItemsRef.current.filter((item) => item.photo.id !== id);
      photoItemsRef.current = next;
      setPhotoItems(next);
      if (target) {
        URL.revokeObjectURL(target.objectUrl);
      }
      if (selectedPhotoId === id) {
        setSelectedPhotoId(null);
      }
      await refreshStorageEstimate();
      setStatusMessage('선택한 임시 저장 사진을 삭제했습니다.');
    } catch (error) {
      setStorageError(getErrorMessage(error) || '사진 삭제에 실패했습니다.');
    }
  };

  const handleClearAll = async () => {
    setStorageError(null);
    try {
      await clearPhotos();
      const previous = photoItemsRef.current;
      photoItemsRef.current = [];
      setPhotoItems([]);
      revokePreviewList(previous);
      setSelectedPhotoId(null);
      setConfirmClearAll(false);
      await refreshStorageEstimate();
      setStatusMessage('브라우저에 임시 저장된 사진을 모두 삭제했습니다.');
    } catch (error) {
      setStorageError(getErrorMessage(error) || '전체 삭제에 실패했습니다.');
    }
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setStatusMessage('홈 화면에 KORUS PWA 설치를 요청했습니다.');
    }
    setInstallPrompt(null);
  };

  const totalSavedBytes = useMemo(
    () => photoItems.reduce((sum, item) => sum + item.photo.sizeBytes, 0),
    [photoItems],
  );

  return (
    <main
      aria-label="KORUS 카메라 테스트"
      className="min-h-dvh bg-[#f5f8ff] pb-[max(2rem,env(safe-area-inset-bottom))] text-slate-900"
    >
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/"
              className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              ← 시연 화면
            </Link>
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
              카메라 테스트 (임시 저장)
            </h1>
          </div>
          {installPrompt && (
            <button
              type="button"
              onClick={() => void handleInstallPwa()}
              className="shrink-0 rounded-full bg-[#2456e0] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1d46b8]"
            >
              앱 설치 (PWA)
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pt-4">
        {/* Local-only storage notice */}
        <section
          aria-label="임시 저장 안내"
          className="rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-xs leading-relaxed text-blue-950 sm:text-sm"
        >
          <p className="font-semibold text-[#132f7a]">
            백엔드 없이 이 기기 브라우저에만 임시 저장됩니다.
          </p>
          <p className="mt-1 text-blue-900/90">
            촬영하거나 선택한 사진은 외부 서버로 전송되지 않고 이 기기의 브라우저
            저장소(IndexedDB)에 저장됩니다. 페이지를 새로고침하거나 PWA를 닫았다가 다시 열어도
            목록이 유지되는지 확인할 수 있습니다.
          </p>
        </section>

        {/* Status feedback */}
        {statusMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900 sm:text-sm"
          >
            {statusMessage}
          </div>
        )}

        {/* Environment diagnostics */}
        <section
          aria-label="실행 환경 진단"
          className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">실행 환경 진단</h2>
            <span className="text-xs text-slate-500">{diagnostics.origin || '로컬 환경'}</span>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-2.5">
              <dt className="text-slate-500">HTTPS 보안 연결</dt>
              <dd
                className={`mt-1 font-semibold ${
                  diagnostics.isSecureContext ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {diagnostics.isSecureContext ? '적용됨' : '미적용'}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <dt className="text-slate-500">PWA 실행 모드</dt>
              <dd
                className={`mt-1 font-semibold ${
                  diagnostics.isStandalonePwa ? 'text-[#2456e0]' : 'text-slate-700'
                }`}
              >
                {diagnostics.isStandalonePwa ? 'PWA (standalone)' : '일반 브라우저'}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <dt className="text-slate-500">라이브 카메라 API</dt>
              <dd
                className={`mt-1 font-semibold ${
                  diagnostics.hasMediaDevices ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {diagnostics.hasMediaDevices ? '지원됨' : '미지원'}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <dt className="text-slate-500">IndexedDB 저장소</dt>
              <dd
                className={`mt-1 font-semibold ${
                  diagnostics.hasIndexedDb ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {diagnostics.hasIndexedDb ? '지원됨' : '미지원'}
              </dd>
            </div>
          </dl>

          {!diagnostics.isSecureContext && (
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              HTTPS 환경이 아니어서 인앱 카메라 API가 차단될 수 있습니다. <code>https://</code>{' '}
              주소에서 테스트해 주세요.
            </p>
          )}

          {!diagnostics.isStandalonePwa && (
            <p className="mt-3 text-xs text-slate-600">
              {diagnostics.isIos
                ? 'iOS Safari 안내: 하단 공유(↑) 버튼 → "홈 화면에 추가"를 누른 뒤 홈 화면 아이콘으로 실행하면 PWA standalone 모드를 테스트할 수 있습니다.'
                : 'PWA 안내: 브라우저 메뉴에서 "홈 화면에 추가" 또는 "앱 설치"로 설치한 뒤 홈 화면 아이콘에서 열어 테스트해 보세요.'}
            </p>
          )}

          {storageEstimate?.usageBytes !== undefined &&
            storageEstimate?.quotaBytes !== undefined && (
              <p className="mt-2 text-xs text-slate-500">
                브라우저 저장소 추정 사용량: {formatBytes(storageEstimate.usageBytes)} /{' '}
                {formatBytes(storageEstimate.quotaBytes)}
              </p>
            )}
        </section>

        {/* Camera capture section */}
        <section
          aria-label="사진 촬영"
          className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">1. 인앱 라이브 카메라</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                <code>getUserMedia</code>로 앱 화면 안에서 바로 미리보기 후 촬영합니다.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              {facingMode === 'environment' ? '후면 카메라 우선' : '전면 카메라'}
            </span>
          </div>

          {/* Live video preview box */}
          <div className="relative mt-3 aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-950">
            <video
              ref={videoRef}
              playsInline
              autoPlay
              muted
              className={`h-full w-full object-cover ${cameraState === 'active' ? 'block' : 'hidden'}`}
            />
            {cameraState !== 'active' && (
              <div className="flex h-full flex-col items-center justify-center px-4 text-center text-slate-300">
                <span aria-hidden="true" className="text-3xl">
                  📷
                </span>
                <p className="mt-2 text-xs sm:text-sm">
                  {cameraState === 'starting'
                    ? '카메라 권한을 확인하고 영상을 불러오는 중입니다...'
                    : '아래 "카메라 켜기" 버튼을 눌러 인앱 카메라 미리보기를 시작하세요.'}
                </p>
              </div>
            )}
          </div>

          {cameraError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-900"
            >
              {cameraError}
            </div>
          )}

          {/* Live camera controls */}
          <div className="mt-3 flex flex-wrap gap-2">
            {cameraState === 'idle' ? (
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                disabled={isBusy}
                className="flex-1 rounded-xl bg-[#2456e0] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1d46b8] disabled:opacity-50"
              >
                카메라 켜기
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void handleLiveCapture()}
                  disabled={cameraState !== 'active' || isBusy}
                  className="flex-1 rounded-xl bg-[#2456e0] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1d46b8] disabled:opacity-50"
                >
                  {isBusy ? '저장 중...' : '사진 촬영 및 임시 저장'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleFacing()}
                  disabled={cameraState !== 'active' || isBusy}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
                >
                  전/후면 전환
                </button>
                <button
                  type="button"
                  onClick={stopCameraStream}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 sm:text-sm"
                >
                  카메라 끄기
                </button>
              </>
            )}
          </div>

          {/* Native file input fallback */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="text-sm font-bold text-slate-900">
              2. 기본 카메라 입력 폴백 (OS 카메라 앱)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              인앱 카메라가 제한되거나 OS 기본 카메라를 테스트하고 싶을 때{' '}
              <code>capture=&quot;environment&quot;</code> 입력으로 사진을 바로 가져옵니다.
            </p>

            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              aria-label="기본 카메라로 촬영 (폴백)"
              onChange={(event) => void handleFileInputChange(event)}
              className="sr-only"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              aria-label="사진첩에서 이미지 선택"
              onChange={(event) => void handleFileInputChange(event)}
              className="sr-only"
            />

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                disabled={isBusy}
                className="flex-1 rounded-xl border border-[#2456e0] bg-blue-50/60 px-4 py-2.5 text-xs font-semibold text-[#132f7a] transition hover:bg-blue-100/70 disabled:opacity-50 sm:text-sm"
              >
                기본 카메라로 촬영 (폴백)
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={isBusy}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
              >
                앨범에서 선택
              </button>
            </div>
          </div>
        </section>

        {/* Temporary saved gallery */}
        <section
          aria-label="임시 저장된 사진 목록"
          className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                임시 저장된 사진 ({photoItems.length}장)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                총 {formatBytes(totalSavedBytes)} · IndexedDB에 보관 중
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void reloadStoredPhotos()}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                저장소 다시 읽기
              </button>
              {photoItems.length > 0 && !confirmClearAll && (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                  전체 삭제
                </button>
              )}
            </div>
          </div>

          {confirmClearAll && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-900">
              <span>임시 저장된 사진 {photoItems.length}장을 모두 삭제할까요?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleClearAll()}
                  className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-700"
                >
                  예, 전체 삭제
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-50"
                >
                  취소
                </button>
              </div>
            </div>
          )}

          {storageError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
            >
              {storageError}
            </div>
          )}

          {isLoadingPhotos ? (
            <p className="py-8 text-center text-xs text-slate-500">
              브라우저 저장소에서 사진 목록을 불러오는 중입니다...
            </p>
          ) : photoItems.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-500">
              아직 임시 저장된 사진이 없습니다. 위에서 사진을 촬영하거나 선택하면 여기에 표시됩니다.
            </div>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {photoItems.map(({ photo, objectUrl }) => (
                <li
                  key={photo.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPhotoId(photo.id)}
                    aria-label={`${formatCapturedAt(photo.createdAt)} 촬영 사진 크게 보기`}
                    className="block aspect-[4/3] w-full overflow-hidden bg-slate-900/5"
                  >
                    <img
                      src={objectUrl}
                      alt={`임시 저장 사진 (${formatCapturedAt(photo.createdAt)})`}
                      className="h-full w-full object-cover transition hover:scale-[1.02]"
                    />
                  </button>
                  <div className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#132f7a]">
                        {photo.source === 'live-camera' ? '인앱 카메라' : '기본 카메라·파일'}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {formatBytes(photo.sizeBytes)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-slate-800">
                      {formatCapturedAt(photo.createdAt)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      해상도:{' '}
                      {photo.width > 0 && photo.height > 0
                        ? `${photo.width} × ${photo.height}`
                        : '정보 없음'}
                    </p>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPhotoId(photo.id)}
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        크게 보기
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeletePhoto(photo.id)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Fullscreen lightbox modal */}
      {selectedPhotoItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="임시 저장 사진 크게 보기"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setSelectedPhotoId(null)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {formatCapturedAt(selectedPhotoItem.photo.createdAt)}
                </p>
                <p className="text-xs text-slate-500">
                  {selectedPhotoItem.photo.width > 0 && selectedPhotoItem.photo.height > 0
                    ? `${selectedPhotoItem.photo.width} × ${selectedPhotoItem.photo.height} · `
                    : ''}
                  {formatBytes(selectedPhotoItem.photo.sizeBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPhotoId(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                닫기
              </button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-slate-950 p-2">
              <img
                src={selectedPhotoItem.objectUrl}
                alt={`임시 저장 사진 원본 (${formatCapturedAt(selectedPhotoItem.photo.createdAt)})`}
                className="max-h-[70dvh] max-w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-4 py-3">
              <span className="text-xs text-slate-500">
                이 기기 브라우저(IndexedDB)에만 임시 저장됨
              </span>
              <button
                type="button"
                onClick={() => void handleDeletePhoto(selectedPhotoItem.photo.id)}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                이 사진 삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
