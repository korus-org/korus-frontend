import { describe, expect, it } from 'vitest';
import { getEnvironmentDiagnostics, mapCameraError } from '@/lib/cameraDiagnostics';

describe('cameraDiagnostics', () => {
  it('HTTPS 미적용 시 한국어 보안 연결 오류를 반환한다', () => {
    expect(mapCameraError(new Error('blocked'), false)).toContain('HTTPS 보안 연결');
  });

  it('카메라 권한 거부 오류를 한국어 안내로 변환한다', () => {
    const error = new DOMException('Permission denied', 'NotAllowedError');
    expect(mapCameraError(error, true)).toContain('카메라 권한이 거부되었습니다');
  });

  it('카메라 장치 미감지 및 사용 중 오류를 구분해 안내한다', () => {
    const notFound = new DOMException('No camera', 'NotFoundError');
    const inUse = new DOMException('Busy', 'NotReadableError');
    expect(mapCameraError(notFound, true)).toContain('사용 가능한 카메라 장치를 찾지 못했습니다');
    expect(mapCameraError(inUse, true)).toContain('다른 앱이나 브라우저 탭에서 카메라를 사용 중');
  });

  it('현재 실행 환경 진단 필드를 반환한다', () => {
    const diag = getEnvironmentDiagnostics();
    expect(typeof diag.isSecureContext).toBe('boolean');
    expect(typeof diag.isStandalonePwa).toBe('boolean');
    expect(typeof diag.hasMediaDevices).toBe('boolean');
    expect(typeof diag.hasIndexedDb).toBe('boolean');
  });
});
