import { isIndexedDbSupported } from '@/lib/photoStorage';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface EnvironmentDiagnostics {
  isSecureContext: boolean;
  isStandalonePwa: boolean;
  hasMediaDevices: boolean;
  hasIndexedDb: boolean;
  hasServiceWorker: boolean;
  isIos: boolean;
  isAndroid: boolean;
  protocol: string;
  origin: string;
}

export function getErrorName(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'name' in error) {
    const { name } = error as { name?: unknown };
    if (typeof name === 'string') return name;
  }
  return '';
}

export function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const { message } = error as { message?: unknown };
    if (typeof message === 'string') return message;
  }
  return '';
}

export function getEnvironmentDiagnostics(): EnvironmentDiagnostics {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isSecureContext: false,
      isStandalonePwa: false,
      hasMediaDevices: false,
      hasIndexedDb: false,
      hasServiceWorker: false,
      isIos: false,
      isAndroid: false,
      protocol: '',
      origin: '',
    };
  }

  const ua = navigator.userAgent || '';
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);

  const displayModeStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return {
    isSecureContext: Boolean(window.isSecureContext),
    isStandalonePwa: displayModeStandalone || iosStandalone,
    hasMediaDevices: Boolean(navigator.mediaDevices?.getUserMedia),
    hasIndexedDb: isIndexedDbSupported(),
    hasServiceWorker: 'serviceWorker' in navigator,
    isIos,
    isAndroid,
    protocol: window.location.protocol,
    origin: window.location.origin,
  };
}

export function mapCameraError(error: unknown, isSecureContext = true): string {
  if (!isSecureContext) {
    return 'HTTPS 보안 연결이 아니어서 인앱 카메라를 열 수 없습니다. https:// 주소로 접속한 뒤 다시 시도해 주세요.';
  }

  const name = getErrorName(error);
  const message = getErrorMessage(error);

  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return '카메라 권한이 거부되었습니다. 브라우저 주소창 또는 기기 설정에서 이 사이트의 카메라 권한을 허용한 뒤 다시 시도해 주세요.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return '사용 가능한 카메라 장치를 찾지 못했습니다. 기기에 카메라가 있는지 확인하거나 아래 "기본 카메라로 촬영 (폴백)" 기능을 사용해 주세요.';
    case 'NotReadableError':
    case 'TrackStartError':
      return '다른 앱이나 브라우저 탭에서 카메라를 사용 중이어서 열 수 없습니다. 다른 앱을 닫은 뒤 다시 시도해 주세요.';
    case 'OverconstrainedError':
    case 'ConstraintNotSatisfiedError':
      return '선택한 카메라 방향(전/후면)을 이 기기에서 지원하지 않습니다. 다른 카메라로 다시 시도해 주세요.';
    case 'SecurityError':
      return '보안 정책(HTTPS 또는 PWA 권한 설정)으로 인해 카메라 접근이 차단되었습니다. HTTPS 도메인에서 실행 중인지 확인해 주세요.';
    case 'AbortError':
      return '카메라 시작이 중단되었습니다. 다시 시도해 주세요.';
    default:
      if (message) {
        return `카메라를 열지 못했습니다 (${name || '오류'}: ${message}). 아래 "기본 카메라로 촬영 (폴백)"을 이용해 보세요.`;
      }
      return '카메라를 열지 못했습니다. 아래 "기본 카메라로 촬영 (폴백)" 기능을 사용해 주세요.';
  }
}
